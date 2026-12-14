import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Missing Authorization header' }, 401);
    }

    // 1. Verify caller identity with their JWT
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user: caller },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !caller) {
      return jsonResponse({ error: 'Invalid or expired session' }, 401);
    }

    // 2. Verify caller is an active admin in database
    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: callerProfile, error: profileError } = await adminClient
      .from('profiles')
      .select('id, role, is_active, is_super_admin')
      .eq('id', caller.id)
      .single();

    if (profileError || !callerProfile || callerProfile.role !== 'admin' || !callerProfile.is_active) {
      return jsonResponse({ error: 'Forbidden: active administrator privileges required' }, 403);
    }

    const body = await req.json();
    const { action } = body;

    if (action === 'create_employee' || action === 'create_admin') {
      if (action === 'create_admin' && !callerProfile.is_super_admin) {
        return jsonResponse({ error: 'Forbidden: only super administrators can create admin accounts' }, 403);
      }

      const { full_name, email, employee_id, department, phone, password } = body;
      if (!full_name || !password || password.length < 8) {
        return jsonResponse({ error: 'Full name and password (min 8 characters) are required' }, 400);
      }

      const role = action === 'create_admin' ? 'admin' : 'employee';
      if (role === 'employee' && (!employee_id || employee_id.trim().length < 3)) {
        return jsonResponse({ error: 'Unique Employee ID (min 3 chars) is required' }, 400);
      }

      const normalizedEmployeeId = employee_id ? employee_id.trim().toUpperCase() : null;
      const targetEmail = email?.trim()
        ? email.trim().toLowerCase()
        : `${normalizedEmployeeId!.toLowerCase()}@staff.school.local`;

      // Create user in Supabase Auth
      const { data: createdAuth, error: createAuthError } = await adminClient.auth.admin.createUser({
        email: targetEmail,
        password,
        email_confirm: true,
        app_metadata: { role },
        user_metadata: { full_name: full_name.trim(), employee_id: normalizedEmployeeId },
      });

      if (createAuthError || !createdAuth.user) {
        return jsonResponse({ error: createAuthError?.message ?? 'Failed to create auth user' }, 400);
      }

      // Insert profile row
      const { data: profile, error: insertProfileError } = await adminClient
        .from('profiles')
        .insert({
          id: createdAuth.user.id,
          role,
          is_super_admin: false,
          full_name: full_name.trim(),
          email: targetEmail,
          employee_id: normalizedEmployeeId,
          department: department?.trim() || null,
          phone: phone?.trim() || null,
          is_active: true,
          must_reset_password: true,
          created_by: caller.id,
        })
        .select()
        .single();

      if (insertProfileError) {
        await adminClient.auth.admin.deleteUser(createdAuth.user.id);
        return jsonResponse({ error: insertProfileError.message }, 400);
      }

      await adminClient.from('audit_logs').insert({
        actor_id: caller.id,
        action: `create_${role}`,
        entity_type: 'profiles',
        entity_id: profile.id,
        details: { employee_id: normalizedEmployeeId, email: targetEmail },
      });

      return jsonResponse({ profile }, 201);
    }

    if (action === 'toggle_active') {
      const { user_id, is_active } = body;
      if (!user_id || typeof is_active !== 'boolean') {
        return jsonResponse({ error: 'user_id and boolean is_active are required' }, 400);
      }
      if (user_id === caller.id) {
        return jsonResponse({ error: 'You cannot disable your own account' }, 400);
      }

      const { data: target, error: targetErr } = await adminClient
        .from('profiles')
        .select('id, role, is_super_admin')
        .eq('id', user_id)
        .single();

      if (targetErr || !target) {
        return jsonResponse({ error: 'Target user not found' }, 404);
      }
      if (target.role === 'admin' && !callerProfile.is_super_admin) {
        return jsonResponse({ error: 'Forbidden: only super administrators can modify admin accounts' }, 403);
      }

      const { error: banError } = await adminClient.auth.admin.updateUserById(user_id, {
        ban_duration: is_active ? 'none' : '876000h',
      });
      if (banError) {
        return jsonResponse({ error: banError.message }, 400);
      }

      const { data: updated, error: updErr } = await adminClient
        .from('profiles')
        .update({ is_active })
        .eq('id', user_id)
        .select()
        .single();

      if (updErr) {
        return jsonResponse({ error: updErr.message }, 400);
      }

      await adminClient.from('audit_logs').insert({
        actor_id: caller.id,
        action: is_active ? 'reactivate_account' : 'disable_account',
        entity_type: 'profiles',
        entity_id: user_id,
        details: { is_active },
      });

      return jsonResponse({ profile: updated });
    }

    if (action === 'reset_password') {
      const { user_id, new_password } = body;
      if (!user_id || !new_password || new_password.length < 8) {
        return jsonResponse({ error: 'user_id and new_password (min 8 chars) are required' }, 400);
      }

      const { data: target, error: targetErr } = await adminClient
        .from('profiles')
        .select('id, role')
        .eq('id', user_id)
        .single();

      if (targetErr || !target) {
        return jsonResponse({ error: 'Target user not found' }, 404);
      }
      if (target.role === 'admin' && target.id !== caller.id && !callerProfile.is_super_admin) {
        return jsonResponse({ error: 'Forbidden: cannot reset another admin password' }, 403);
      }

      const { error: resetErr } = await adminClient.auth.admin.updateUserById(user_id, {
        password: new_password,
      });
      if (resetErr) {
        return jsonResponse({ error: resetErr.message }, 400);
      }

      await adminClient
        .from('profiles')
        .update({ must_reset_password: true })
        .eq('id', user_id);

      await adminClient.from('audit_logs').insert({
        actor_id: caller.id,
        action: 'reset_password',
        entity_type: 'profiles',
        entity_id: user_id,
        details: {},
      });

      return jsonResponse({ success: true });
    }

    return jsonResponse({ error: `Unknown action: ${action}` }, 400);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Internal server error' }, 500);
  }
});
