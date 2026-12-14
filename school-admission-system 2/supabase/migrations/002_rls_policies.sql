-- ============================================================================
-- 002_rls_policies.sql
-- Row-Level Security Policies, Role Helpers & Secure RPC Functions
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Role Verification Helper Functions (Server-Side Truth)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_employee()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'employee'
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = true
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. Triggers Preventing Privilege Escalation
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_profile_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- Allow service_role (auth.uid() IS NULL in SQL editor/Edge admin) or active admin
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.is_super_admin IS DISTINCT FROM OLD.is_super_admin
       OR NEW.is_active IS DISTINCT FROM OLD.is_active
       OR NEW.employee_id IS DISTINCT FROM OLD.employee_id
       OR NEW.created_by IS DISTINCT FROM OLD.created_by THEN
      RAISE EXCEPTION 'Insufficient privileges: cannot modify role or account status'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_escalation();

CREATE OR REPLACE FUNCTION public.prevent_employee_status_tampering()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.status IS DISTINCT FROM OLD.status
       OR NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
       OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
       OR NEW.admin_remarks IS DISTINCT FROM OLD.admin_remarks
       OR NEW.submitted_by IS DISTINCT FROM OLD.submitted_by
       OR NEW.submission_source IS DISTINCT FROM OLD.submission_source THEN
      RAISE EXCEPTION 'Insufficient privileges: only administrators can review or change application status'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_employee_status_tampering ON public.admission_applications;
CREATE TRIGGER trg_prevent_employee_status_tampering
  BEFORE UPDATE ON public.admission_applications
  FOR EACH ROW EXECUTE FUNCTION public.prevent_employee_status_tampering();

-- ----------------------------------------------------------------------------
-- 3. Enable RLS on All Tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admission_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admission_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 4. Profiles Policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "profiles_insert_admin_only" ON public.profiles;
CREATE POLICY "profiles_insert_admin_only"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "profiles_update_own_safe_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_safe_or_admin"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "profiles_delete_admin_only" ON public.profiles;
CREATE POLICY "profiles_delete_admin_only"
  ON public.profiles FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 5. Academic Sessions Policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "sessions_select_all" ON public.academic_sessions;
CREATE POLICY "sessions_select_all"
  ON public.academic_sessions FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "sessions_admin_insert" ON public.academic_sessions;
CREATE POLICY "sessions_admin_insert"
  ON public.academic_sessions FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "sessions_admin_update" ON public.academic_sessions;
CREATE POLICY "sessions_admin_update"
  ON public.academic_sessions FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "sessions_admin_delete" ON public.academic_sessions;
CREATE POLICY "sessions_admin_delete"
  ON public.academic_sessions FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. Classes Policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "classes_select_all" ON public.classes;
CREATE POLICY "classes_select_all"
  ON public.classes FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "classes_admin_insert" ON public.classes;
CREATE POLICY "classes_admin_insert"
  ON public.classes FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "classes_admin_update" ON public.classes;
CREATE POLICY "classes_admin_update"
  ON public.classes FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "classes_admin_delete" ON public.classes;
CREATE POLICY "classes_admin_delete"
  ON public.classes FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 7. System Settings Policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "settings_select_all" ON public.system_settings;
CREATE POLICY "settings_select_all"
  ON public.system_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "settings_admin_update" ON public.system_settings;
CREATE POLICY "settings_admin_update"
  ON public.system_settings FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 8. Admission Applications Policies
-- ----------------------------------------------------------------------------
-- Admin: full access
DROP POLICY IF EXISTS "applications_admin_all" ON public.admission_applications;
CREATE POLICY "applications_admin_all"
  ON public.admission_applications FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Employee: view ONLY applications they submitted
DROP POLICY IF EXISTS "applications_employee_select_own" ON public.admission_applications;
CREATE POLICY "applications_employee_select_own"
  ON public.admission_applications FOR SELECT
  TO authenticated
  USING (public.is_active_employee() AND submitted_by = auth.uid());

-- Applicant (Google / Email signup): view ONLY applications they submitted
DROP POLICY IF EXISTS "applications_applicant_select_own" ON public.admission_applications;
CREATE POLICY "applications_applicant_select_own"
  ON public.admission_applications FOR SELECT
  TO authenticated
  USING (submitted_by = auth.uid());

-- Employee: insert ONLY as pending with submitted_by = auth.uid()
DROP POLICY IF EXISTS "applications_employee_insert_own" ON public.admission_applications;
CREATE POLICY "applications_employee_insert_own"
  ON public.admission_applications FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_employee()
    AND submitted_by = auth.uid()
    AND submission_source = 'employee'
    AND status = 'pending'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
    AND admin_remarks IS NULL
  );

-- Employee: update ONLY their own pending application (trigger blocks status/review changes)
DROP POLICY IF EXISTS "applications_employee_update_own_pending" ON public.admission_applications;
CREATE POLICY "applications_employee_update_own_pending"
  ON public.admission_applications FOR UPDATE
  TO authenticated
  USING (
    public.is_active_employee()
    AND submitted_by = auth.uid()
    AND status = 'pending'
  )
  WITH CHECK (
    public.is_active_employee()
    AND submitted_by = auth.uid()
    AND status = 'pending'
  );

-- Note: Public (anon) has NO direct SELECT/UPDATE/DELETE on admission_applications.
-- Public submission and tracking go through the secure RPC functions below.

-- ----------------------------------------------------------------------------
-- 9. Students Policies (Admin Only)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "students_admin_all" ON public.students;
CREATE POLICY "students_admin_all"
  ON public.students FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 10. Admission Documents Policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "documents_admin_all" ON public.admission_documents;
CREATE POLICY "documents_admin_all"
  ON public.admission_documents FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "documents_employee_select_own" ON public.admission_documents;
CREATE POLICY "documents_employee_select_own"
  ON public.admission_documents FOR SELECT
  TO authenticated
  USING (
    public.is_active_employee()
    AND EXISTS (
      SELECT 1 FROM public.admission_applications a
      WHERE a.id = admission_documents.application_id
        AND a.submitted_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "documents_employee_insert_own" ON public.admission_documents;
CREATE POLICY "documents_employee_insert_own"
  ON public.admission_documents FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_employee()
    AND uploaded_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.admission_applications a
      WHERE a.id = admission_documents.application_id
        AND a.submitted_by = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 11. Audit Logs Policies (Admin Read-Only)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "audit_logs_admin_select" ON public.audit_logs;
CREATE POLICY "audit_logs_admin_select"
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "audit_logs_staff_insert" ON public.audit_logs;
CREATE POLICY "audit_logs_staff_insert"
  ON public.audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_staff() AND actor_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 12. Secure RPCs for Public Admission Form, Tracking, and Admin Review
-- ----------------------------------------------------------------------------

-- Public: Submit admission application without login
CREATE OR REPLACE FUNCTION public.public_submit_application(
  p_session_id uuid,
  p_class_id uuid,
  p_student_name text,
  p_date_of_birth date,
  p_gender text,
  p_blood_group text,
  p_previous_school text,
  p_parent_name text,
  p_parent_phone text,
  p_parent_email text,
  p_address text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admissions_open boolean;
  v_session_open boolean;
  v_inserted public.admission_applications;
BEGIN
  SELECT admissions_open INTO v_admissions_open
  FROM public.system_settings
  WHERE id = 1;

  IF COALESCE(v_admissions_open, false) = false THEN
    RAISE EXCEPTION 'Admissions are currently closed.' USING ERRCODE = 'P0001';
  END IF;

  SELECT is_admission_open INTO v_session_open
  FROM public.academic_sessions
  WHERE id = p_session_id;

  IF COALESCE(v_session_open, false) = false THEN
    RAISE EXCEPTION 'Selected academic session is not open for admission.' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.admission_applications (
    session_id,
    class_id,
    student_name,
    date_of_birth,
    gender,
    blood_group,
    previous_school,
    parent_name,
    parent_phone,
    parent_email,
    address,
    status,
    submitted_by,
    submission_source
  ) VALUES (
    p_session_id,
    p_class_id,
    trim(p_student_name),
    p_date_of_birth,
    p_gender,
    NULLIF(trim(COALESCE(p_blood_group, '')), ''),
    NULLIF(trim(COALESCE(p_previous_school, '')), ''),
    trim(p_parent_name),
    trim(p_parent_phone),
    NULLIF(trim(COALESCE(p_parent_email, '')), ''),
    trim(p_address),
    'pending',
    auth.uid(),
    'public'
  )
  RETURNING * INTO v_inserted;

  RETURN jsonb_build_object(
    'id', v_inserted.id,
    'application_number', v_inserted.application_number,
    'status', v_inserted.status,
    'created_at', v_inserted.created_at
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.public_submit_application(
  uuid, uuid, text, date, text, text, text, text, text, text, text
) TO anon, authenticated;

-- Public: Track application status using Application Number + Date of Birth
CREATE OR REPLACE FUNCTION public.public_track_application(
  p_application_number text,
  p_date_of_birth date
)
RETURNS TABLE (
  application_number text,
  student_name text,
  class_name text,
  session_name text,
  status public.application_status,
  admin_remarks text,
  submitted_at timestamptz,
  reviewed_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    a.application_number,
    a.student_name,
    c.name AS class_name,
    s.name AS session_name,
    a.status,
    a.admin_remarks,
    a.created_at AS submitted_at,
    a.reviewed_at
  FROM public.admission_applications a
  JOIN public.classes c ON c.id = a.class_id
  JOIN public.academic_sessions s ON s.id = a.session_id
  WHERE upper(trim(a.application_number)) = upper(trim(p_application_number))
    AND a.date_of_birth = p_date_of_birth
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.public_track_application(text, date) TO anon, authenticated;

-- Admin: Review application (approve/reject/waitlist/under_review) & optionally enroll student
CREATE OR REPLACE FUNCTION public.admin_review_application(
  p_application_id uuid,
  p_status public.application_status,
  p_remarks text DEFAULT NULL,
  p_enroll_student boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_app public.admission_applications;
  v_student_id uuid;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Insufficient privileges: admin access required'
      USING ERRCODE = '42501';
  END IF;

  UPDATE public.admission_applications
  SET
    status = p_status,
    admin_remarks = p_remarks,
    reviewed_by = auth.uid(),
    reviewed_at = now()
  WHERE id = p_application_id
  RETURNING * INTO v_app;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found' USING ERRCODE = 'P0002';
  END IF;

  IF p_status = 'approved' AND p_enroll_student THEN
    INSERT INTO public.students (
      application_id,
      session_id,
      class_id,
      student_name,
      date_of_birth,
      gender,
      parent_name,
      parent_phone,
      parent_email,
      address,
      enrolled_by
    ) VALUES (
      v_app.id,
      v_app.session_id,
      v_app.class_id,
      v_app.student_name,
      v_app.date_of_birth,
      v_app.gender,
      v_app.parent_name,
      v_app.parent_phone,
      v_app.parent_email,
      v_app.address,
      auth.uid()
    )
    ON CONFLICT (application_id) DO UPDATE
      SET class_id = EXCLUDED.class_id,
          session_id = EXCLUDED.session_id
    RETURNING id INTO v_student_id;
  END IF;

  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, details)
  VALUES (
    auth.uid(),
    'application_reviewed',
    'admission_applications',
    v_app.id::text,
    jsonb_build_object(
      'application_number', v_app.application_number,
      'new_status', p_status,
      'enrolled_student_id', v_student_id
    )
  );

  RETURN jsonb_build_object(
    'application_id', v_app.id,
    'application_number', v_app.application_number,
    'status', v_app.status,
    'student_id', v_student_id
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_review_application(uuid, public.application_status, text, boolean) TO authenticated;

-- ----------------------------------------------------------------------------
-- 13. Auto-create Applicant Profile on Public / Google OAuth Signup
--     NEVER assigns 'admin' or 'employee' on public signup.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_app_role text;
BEGIN
  v_app_role := COALESCE(NEW.raw_app_meta_data->>'role', '');

  -- Staff accounts created via admin-users Edge Function insert their own profile
  IF v_app_role IN ('admin', 'employee') THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.profiles (
    id,
    role,
    is_super_admin,
    full_name,
    email,
    is_active
  ) VALUES (
    NEW.id,
    'applicant',
    false,
    COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
      NULLIF(trim(NEW.raw_user_meta_data->>'name'), ''),
      split_part(COALESCE(NEW.email, 'applicant'), '@', 1)
    ),
    COALESCE(NEW.email, NEW.id::text || '@applicant.local'),
    true
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
