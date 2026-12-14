-- ============================================================================
-- 004_seed.sql
-- Initial System Settings, Academic Sessions, and Classes
-- NOTE: Do NOT hardcode admin passwords here. Create the first admin via
--       Supabase Auth Dashboard or the setup script, then promote via SQL.
-- ============================================================================

INSERT INTO public.system_settings (
  id,
  school_name,
  school_email,
  school_phone,
  school_address,
  admissions_open,
  application_instructions
) VALUES (
  1,
  'Greenfield International School',
  'admissions@greenfieldschool.edu',
  '+91-9876543210',
  '123 Knowledge Park, Sector 14',
  true,
  'Please ensure all student details match the official Birth Certificate. Upload Birth Certificate, Passport Photo, and Previous School Report Card (if applicable).'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.academic_sessions (name, start_date, end_date, is_current, is_admission_open)
VALUES
  ('2026-2027', '2026-04-01', '2027-03-31', true, true),
  ('2027-2028', '2027-04-01', '2028-03-31', false, false)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.classes (name, section, capacity, display_order, is_active)
VALUES
  ('Nursery', 'A', 30, 1, true),
  ('LKG', 'A', 35, 2, true),
  ('UKG', 'A', 35, 3, true),
  ('Grade 1', 'A', 40, 4, true),
  ('Grade 2', 'A', 40, 5, true),
  ('Grade 3', 'A', 40, 6, true),
  ('Grade 4', 'A', 40, 7, true),
  ('Grade 5', 'A', 40, 8, true),
  ('Grade 6', 'A', 40, 9, true),
  ('Grade 7', 'A', 40, 10, true),
  ('Grade 8', 'A', 40, 11, true),
  ('Grade 9', 'A', 40, 12, true),
  ('Grade 10', 'A', 40, 13, true)
ON CONFLICT (name) DO NOTHING;
