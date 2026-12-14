-- ============================================================================
-- 003_storage.sql
-- Private Storage Bucket & RLS Policies for Admission Documents
-- ============================================================================

-- Create private bucket 'admission-documents' (public = false)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'admission-documents',
  'admission-documents',
  false,
  5242880, -- 5 MB max per file
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

-- Admin: full access to all objects in 'admission-documents'
DROP POLICY IF EXISTS "storage_admin_all" ON storage.objects;
CREATE POLICY "storage_admin_all"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'admission-documents' AND public.is_admin())
  WITH CHECK (bucket_id = 'admission-documents' AND public.is_admin());

-- Employee: upload ONLY into their own folder (<auth.uid()>/...)
DROP POLICY IF EXISTS "storage_employee_insert_own" ON storage.objects;
CREATE POLICY "storage_employee_insert_own"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'admission-documents'
    AND public.is_active_employee()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Employee: read ONLY files inside their own folder (<auth.uid()>/...)
DROP POLICY IF EXISTS "storage_employee_select_own" ON storage.objects;
CREATE POLICY "storage_employee_select_own"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'admission-documents'
    AND public.is_active_employee()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Note: Public (anon) has NO direct read/list/delete access to 'admission-documents'.
-- Public applicants upload documents through the 'public-upload-document' Edge Function,
-- which validates the application_number + date_of_birth and uses service_role to store safely.
