-- ============================================================================
-- 001_schema.sql
-- School Admission Management System - Core Database Schema
-- ============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Custom Enums
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('admin', 'employee', 'applicant');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.application_status AS ENUM (
    'pending',
    'under_review',
    'approved',
    'rejected',
    'waitlisted'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- ----------------------------------------------------------------------------
-- 2. Profiles (Linked 1:1 with auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.user_role NOT NULL DEFAULT 'employee',
  is_super_admin boolean NOT NULL DEFAULT false,
  full_name text NOT NULL,
  email text NOT NULL UNIQUE,
  employee_id text UNIQUE,
  department text,
  phone text,
  is_active boolean NOT NULL DEFAULT true,
  must_reset_password boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT employee_id_required_for_employee CHECK (
    role <> 'employee' OR (employee_id IS NOT NULL AND length(trim(employee_id)) >= 3)
  )
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_employee_id ON public.profiles(employee_id);
CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON public.profiles(is_active);

-- ----------------------------------------------------------------------------
-- 3. Academic Sessions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.academic_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE, -- e.g. '2026-2027'
  start_date date NOT NULL,
  end_date date NOT NULL,
  is_current boolean NOT NULL DEFAULT false,
  is_admission_open boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT valid_session_dates CHECK (end_date > start_date)
);

-- Ensure at most one current session at a time
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_current_session
  ON public.academic_sessions(is_current)
  WHERE is_current = true;

-- ----------------------------------------------------------------------------
-- 4. Classes
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE, -- e.g. 'Grade 1', 'Nursery'
  section text,
  capacity integer NOT NULL DEFAULT 40 CHECK (capacity > 0),
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_classes_active_order ON public.classes(is_active, display_order);

-- ----------------------------------------------------------------------------
-- 5. System Settings (Singleton row id = 1)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.system_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  school_name text NOT NULL DEFAULT 'Greenfield International School',
  school_email text NOT NULL DEFAULT 'admissions@greenfieldschool.edu',
  school_phone text NOT NULL DEFAULT '+91-9876543210',
  school_address text NOT NULL DEFAULT '123 Knowledge Park, Sector 14',
  admissions_open boolean NOT NULL DEFAULT true,
  application_instructions text NOT NULL DEFAULT 'Please upload birth certificate, previous marksheet, and passport-size photograph.',
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 6. Admission Applications
-- ----------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.application_number_seq START 1001;

CREATE TABLE IF NOT EXISTS public.admission_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_number text NOT NULL UNIQUE,
  session_id uuid NOT NULL REFERENCES public.academic_sessions(id) ON DELETE RESTRICT,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE RESTRICT,
  student_name text NOT NULL,
  date_of_birth date NOT NULL,
  gender text NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
  blood_group text,
  previous_school text,
  parent_name text NOT NULL,
  parent_phone text NOT NULL,
  parent_email text,
  address text NOT NULL,
  status public.application_status NOT NULL DEFAULT 'pending',
  admin_remarks text,
  submitted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL, -- NULL for public applicants
  submission_source text NOT NULL DEFAULT 'public' CHECK (submission_source IN ('public', 'employee', 'admin')),
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_applications_number ON public.admission_applications(application_number);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.admission_applications(status);
CREATE INDEX IF NOT EXISTS idx_applications_session ON public.admission_applications(session_id);
CREATE INDEX IF NOT EXISTS idx_applications_class ON public.admission_applications(class_id);
CREATE INDEX IF NOT EXISTS idx_applications_submitted_by ON public.admission_applications(submitted_by);

-- ----------------------------------------------------------------------------
-- 7. Enrolled Students (Created when application is approved or added by Admin)
-- ----------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.student_roll_seq START 1001;

CREATE TABLE IF NOT EXISTS public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admission_no text NOT NULL UNIQUE,
  application_id uuid UNIQUE REFERENCES public.admission_applications(id) ON DELETE SET NULL,
  session_id uuid NOT NULL REFERENCES public.academic_sessions(id) ON DELETE RESTRICT,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE RESTRICT,
  student_name text NOT NULL,
  date_of_birth date NOT NULL,
  gender text NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
  parent_name text NOT NULL,
  parent_phone text NOT NULL,
  parent_email text,
  address text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'graduated', 'transferred')),
  enrolled_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_students_session_class ON public.students(session_id, class_id);

-- ----------------------------------------------------------------------------
-- 8. Admission Documents (Metadata linked to Private Storage)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admission_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES public.admission_applications(id) ON DELETE CASCADE,
  document_type text NOT NULL, -- e.g. 'Birth Certificate', 'Photo', 'Transfer Certificate'
  file_name text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  mime_type text,
  file_size bigint,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_documents_application ON public.admission_documents(application_id);
CREATE INDEX IF NOT EXISTS idx_documents_uploaded_by ON public.admission_documents(uploaded_by);

-- ----------------------------------------------------------------------------
-- 9. Audit Logs (Admin visibility into security & status changes)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

-- ----------------------------------------------------------------------------
-- 10. Triggers & Helper Functions
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_application_number()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.application_number IS NULL OR length(trim(NEW.application_number)) = 0 THEN
    NEW.application_number := 'ADM-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.application_number_seq')::text, 5, '0');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_admission_no()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.admission_no IS NULL OR length(trim(NEW.admission_no)) = 0 THEN
    NEW.admission_no := 'STU-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.student_roll_seq')::text, 5, '0');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_sessions_updated_at ON public.academic_sessions;
CREATE TRIGGER trg_sessions_updated_at
  BEFORE UPDATE ON public.academic_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_classes_updated_at ON public.classes;
CREATE TRIGGER trg_classes_updated_at
  BEFORE UPDATE ON public.classes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_applications_updated_at ON public.admission_applications;
CREATE TRIGGER trg_applications_updated_at
  BEFORE UPDATE ON public.admission_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_applications_number ON public.admission_applications;
CREATE TRIGGER trg_applications_number
  BEFORE INSERT ON public.admission_applications
  FOR EACH ROW EXECUTE FUNCTION public.generate_application_number();

DROP TRIGGER IF EXISTS trg_students_updated_at ON public.students;
CREATE TRIGGER trg_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_students_admission_no ON public.students;
CREATE TRIGGER trg_students_admission_no
  BEFORE INSERT ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.generate_admission_no();
