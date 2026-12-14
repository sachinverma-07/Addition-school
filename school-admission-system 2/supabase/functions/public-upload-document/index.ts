import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const formData = await req.formData();
    const applicationNumber = String(formData.get('application_number') ?? '').trim();
    const dateOfBirth = String(formData.get('date_of_birth') ?? '').trim();
    const documentType = String(formData.get('document_type') ?? '').trim() || 'Supporting Document';
    const file = formData.get('file');

    if (!applicationNumber || !dateOfBirth || !(file instanceof File)) {
      return jsonResponse({ error: 'application_number, date_of_birth, and file are required' }, 400);
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return jsonResponse({ error: 'Unsupported file type. Allowed: PDF, JPEG, PNG, WEBP' }, 400);
    }
    if (file.size > MAX_SIZE_BYTES) {
      return jsonResponse({ error: 'File exceeds 5 MB limit' }, 400);
    }

    // Verify application ownership via application_number + date_of_birth
    const { data: app, error: appErr } = await adminClient
      .from('admission_applications')
      .select('id, status')
      .ilike('application_number', applicationNumber)
      .eq('date_of_birth', dateOfBirth)
      .single();

    if (appErr || !app) {
      return jsonResponse({ error: 'Application not found or verification failed' }, 404);
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `public/${app.id}/${crypto.randomUUID()}-${safeName}`;

    const fileBuffer = await file.arrayBuffer();
    const { error: uploadErr } = await adminClient.storage
      .from('admission-documents')
      .upload(storagePath, fileBuffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadErr) {
      return jsonResponse({ error: uploadErr.message }, 400);
    }

    const { data: docRow, error: docErr } = await adminClient
      .from('admission_documents')
      .insert({
        application_id: app.id,
        document_type: documentType,
        file_name: safeName,
        storage_path: storagePath,
        mime_type: file.type,
        file_size: file.size,
        uploaded_by: null,
      })
      .select('id, document_type, file_name, created_at')
      .single();

    if (docErr) {
      await adminClient.storage.from('admission-documents').remove([storagePath]);
      return jsonResponse({ error: docErr.message }, 400);
    }

    return jsonResponse({ document: docRow }, 201);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Internal server error' }, 500);
  }
});
