import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  FilePlus2,
  LogIn,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export default function LandingPage() {
  const [settings, setSettings] = useState({
    school_name: 'Greenfield International School',
    admissions_open: true,
  });
  const [currentSession, setCurrentSession] = useState('2026-2027');

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    supabase
      .from('system_settings')
      .select('school_name, admissions_open')
      .eq('id', 1)
      .single()
      .then(({ data }) => {
        if (data) setSettings(data);
      });

    supabase
      .from('academic_sessions')
      .select('name')
      .eq('is_current', true)
      .single()
      .then(({ data }) => {
        if (data?.name) setCurrentSession(data.name);
      });
  }, []);

  const portals = [
    {
      title: 'Online Admission Form',
      desc: 'Submit a new student admission application in 5 guided steps with document uploads.',
      to: '/apply',
      cta: 'Open Admission Form',
      icon: FilePlus2,
      accent: 'bg-[#16A6A0] text-white',
    },
    {
      title: 'Track Application Status',
      desc: 'Check live review status and remarks using your Application Number and Date of Birth.',
      to: '/track',
      cta: 'Track Status',
      icon: Search,
      accent: 'bg-[#2563A6] text-white',
    },
    {
      title: 'Parent / Applicant Login',
      desc: 'Sign up or sign in with Google or Email to manage and view all your submitted forms.',
      to: '/login',
      cta: 'Sign In / Google Sign Up',
      icon: LogIn,
      accent: 'bg-[#EEF2F7] text-[#142B4A]',
    },
    {
      title: 'Teacher / Employee Portal',
      desc: 'Log in with your assigned Employee ID to submit student forms and upload documents.',
      to: '/employee/login',
      cta: 'Employee Login',
      icon: UserCheck,
      accent: 'bg-[#E8F8F7] text-[#118580]',
    },
    {
      title: 'Administrator Console',
      desc: 'Full management of applications, students, employees, reports table, and settings.',
      to: '/admin/login',
      cta: 'Admin Login',
      icon: ShieldCheck,
      accent: 'bg-[#142B4A] text-white',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F3F6FA]">
      <PublicNavbar schoolName={settings.school_name} />

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Clean Portal Header */}
        <div className="card bg-[#142B4A] p-8 text-white sm:p-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#16A6A0]/40 bg-[#16A6A0]/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#5EEAD4]">
            <span className="h-2 w-2 rounded-full bg-[#16A6A0]" />
            {settings.admissions_open
              ? `Admissions Open — Session ${currentSession}`
              : `Admissions Closed — Session ${currentSession}`}
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            {settings.school_name} — Admission Portal
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
            Select a module below to open its dedicated page. All submissions, accounts, documents,
            and reports are powered live by Supabase Authentication &amp; Row-Level Security.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/apply" className="btn-accent px-5 py-3">
              <FilePlus2 className="h-4 w-4" />
              New Admission Form
            </Link>
            <Link
              to="/track"
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20"
            >
              <Search className="h-4 w-4" />
              Track Status
            </Link>
          </div>
        </div>

        {/* Dedicated Pages Directory */}
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {portals.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="card group flex flex-col justify-between p-6 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-elevated"
              >
                <div>
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-extrabold text-[#142B4A]">{item.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#2563A6] group-hover:gap-2.5">
                  {item.cta}
                  <ArrowRight className="h-4 w-4 transition-all" />
                </span>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}
