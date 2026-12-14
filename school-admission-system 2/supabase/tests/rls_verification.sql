-- ============================================================================
-- supabase/tests/rls_verification.sql
-- Run inside a transaction in Supabase SQL Editor to verify RLS & Role Isolation
-- ============================================================================

BEGIN;

-- Create test users in auth.users & profiles
DO $$
DECLARE
  v_admin_id uuid := '11111111-1111-1111-1111-111111111111';
  v_emp1_id  uuid := '22222222-2222-2222-2222-222222222222';
  v_emp2_id  uuid := '33333333-3333-3333-3333-333333333333';
  v_session_id uuid;
  v_class_id uuid;
  v_app_emp1 uuid;
  v_app_emp2 uuid;
  v_count integer;
BEGIN
  SELECT id INTO v_session_id FROM public.academic_sessions LIMIT 1;
  SELECT id INTO v_class_id FROM public.classes LIMIT 1;

  INSERT INTO auth.users (id, email) VALUES
    (v_admin_id, 'test-admin@school.local'),
    (v_emp1_id, 'emp-test-1@staff.school.local'),
    (v_emp2_id, 'emp-test-2@staff.school.local')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, role, is_super_admin, full_name, email, employee_id, is_active) VALUES
    (v_admin_id, 'admin', true, 'Test Admin', 'test-admin@school.local', NULL, true),
    (v_emp1_id, 'employee', false, 'Test Emp 1', 'emp-test-1@staff.school.local', 'EMP-TEST-1', true),
    (v_emp2_id, 'employee', false, 'Test Emp 2', 'emp-test-2@staff.school.local', 'EMP-TEST-2', true)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.admission_applications (
    session_id, class_id, student_name, date_of_birth, gender,
    parent_name, parent_phone, address, status, submitted_by, submission_source
  ) VALUES
    (v_session_id, v_class_id, 'Student One', '2018-05-10', 'Male', 'Parent One', '9999999991', 'Addr 1', 'pending', v_emp1_id, 'employee')
  RETURNING id INTO v_app_emp1;

  INSERT INTO public.admission_applications (
    session_id, class_id, student_name, date_of_birth, gender,
    parent_name, parent_phone, address, status, submitted_by, submission_source
  ) VALUES
    (v_session_id, v_class_id, 'Student Two', '2018-06-12', 'Female', 'Parent Two', '9999999992', 'Addr 2', 'pending', v_emp2_id, 'employee')
  RETURNING id INTO v_app_emp2;

  -- TEST 1: Employee 1 can ONLY see their own application (1 row, not 2)
  PERFORM set_config('request.jwt.claim.sub', v_emp1_id::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  SET LOCAL ROLE authenticated;

  SELECT count(*) INTO v_count FROM public.admission_applications;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'RLS FAIL: Employee 1 saw % applications instead of 1', v_count;
  END IF;

  -- TEST 2: Employee 1 CANNOT escalate their own role
  BEGIN
    UPDATE public.profiles SET role = 'admin' WHERE id = v_emp1_id;
    RAISE EXCEPTION 'RLS FAIL: Employee 1 was able to escalate role to admin!';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    RAISE NOTICE 'PASS: Employee role escalation blocked.';
  END;

  -- TEST 3: Employee 1 CANNOT approve an application via admin_review_application
  BEGIN
    PERFORM public.admin_review_application(v_app_emp1, 'approved', 'hacked', true);
    RAISE EXCEPTION 'RLS FAIL: Employee 1 was able to call admin_review_application!';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    RAISE NOTICE 'PASS: Employee admin_review_application blocked.';
  END;

  -- TEST 4: Employee 1 CANNOT read students table
  SELECT count(*) INTO v_count FROM public.students;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'RLS FAIL: Employee 1 saw % students', v_count;
  END IF;

  -- TEST 5: Anon CANNOT read admission_applications directly
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', '', true);
  SET LOCAL ROLE anon;
  SELECT count(*) INTO v_count FROM public.admission_applications;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'RLS FAIL: Anon user saw % admission_applications', v_count;
  END IF;

  -- TEST 6: Admin CAN approve application and auto-enroll student
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_admin_id::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  SET LOCAL ROLE authenticated;
  PERFORM public.admin_review_application(v_app_emp1, 'approved', 'Verified', true);
  RAISE NOTICE 'PASS: Admin approved application and enrolled student.';
END $$;

ROLLBACK;
