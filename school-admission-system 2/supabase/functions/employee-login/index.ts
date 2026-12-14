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

    const { employee_id, password } = await req.json();
    if (!employee_id || !password) {
      return jsonResponse({ error: 'Employee ID and password are required' }, 400);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: profile, error: lookupError } = await adminClient
      .from('profiles')
      .select('id, email, role, is_active')
      .ilike('employee_id', employee_id.trim())
      .single();

    if (lookupError || !profile || profile.role !== 'employee') {
      return jsonResponse({ error: 'Invalid Employee ID or password' }, 401);
    }

    if (!profile.is_active) {
      return jsonResponse({ error: 'Your employee account has been disabled. Contact an administrator.' }, 403);
    }

    const authClient = createClient(supabaseUrl, anonKey);
    const { data: signInData, error: signInError } = await authClient.auth.signInWithPassword({
      email: profile.email,
      password,
    });

    if (signInError || !signInData.session) {
      return jsonResponse({ error: 'Invalid Employee ID or password' }, 401);
    }

    return jsonResponse({
      session: signInData.session,
      user: signInData.user,
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Internal server error' }, 500);
  }
});
