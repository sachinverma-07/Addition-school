# School Admission Management System

A role-based School Admission Management System built with **React**, **Vite**, **Tailwind CSS**, and **Supabase** (Authentication, PostgreSQL Row-Level Security, Private Storage, and Edge Functions).

## User Roles & Security Model

1. **Administrator (`admin`)**
   - Email + password login (`/admin/login`). Public signup is completely disabled.
   - Full management of admission applications (approve, reject, waitlist, review, delete), enrolled students, documents (signed URLs), academic sessions, classes, reports (CSV export), system settings, and security audit logs.
   - Create Teacher/Employee accounts with unique Employee IDs, disable/reactivate accounts, and reset passwords via the `admin-users` Edge Function.
2. **Teacher / Employee (`employee`)**
   - Unique Employee ID + password login (`/employee/login`) via the `employee-login` Edge Function.
   - Separate staff dashboard (`/employee`) with zero admin controls.
   - Can submit new student admission forms, view only applications they submitted, upload supporting documents, and track status.
   - Blocked by Postgres RLS & triggers from approving/rejecting applications, viewing other employees' records, or escalating their own role.
3. **Public Admission Applicant**
   - No login required (`/apply` & `/track`).
   - Guided 5-step admission form with inline validation, document uploads, and unique Application Number generation (`ADM-YYYY-XXXXX`).
   - Status tracking requires both Application Number and Date of Birth via `public_track_application` RPC, without exposing other applicants' personal information.

---

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Supabase Database, RLS & Storage
In your Supabase project **SQL Editor**, run the migration files in order:
1. `supabase/migrations/001_schema.sql`
2. `supabase/migrations/002_rls_policies.sql`
3. `supabase/migrations/003_storage.sql`
4. `supabase/migrations/004_seed.sql`

### 3. Create Your First Super Administrator
1. Go to **Supabase Dashboard → Authentication → Users → Add User** and create your admin email + password (check **Auto Confirm User**).
2. Copy the created user's UUID and run this in **SQL Editor**:
   ```sql
   INSERT INTO public.profiles (id, role, is_super_admin, full_name, email, is_active)
   VALUES (
     '<ADMIN_USER_UUID>',
     'admin',
     true,
     'Principal Admin',
     'admin@school.edu',
     true
   );
   ```

### 4. Deploy Edge Functions
```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase functions deploy admin-users
npx supabase functions deploy employee-login
npx supabase functions deploy public-upload-document
```

### 5. Configure Environment Variables
Copy `.env.example` to `.env.local` and add your Supabase Project URL and Anon/Publishable Key:
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
```

### 6. Run Locally & Test
```bash
npm run dev
npm test
npm run build
```

To verify database-level RLS isolation for all three roles, run `supabase/tests/rls_verification.sql` inside the Supabase SQL Editor (wrapped in `BEGIN ... ROLLBACK` so it leaves no test data behind).
