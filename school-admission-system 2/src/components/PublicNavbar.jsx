import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  FilePlus2,
  GraduationCap,
  LogIn,
  Menu,
  Search,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function PublicNavbar({ schoolName = 'Admission Management Portal' }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const { profile } = useAuth();

  const navLinks = [
    { label: 'Portal Home', to: '/' },
    { label: 'Admission Form', to: '/apply', icon: FilePlus2 },
    { label: 'Track Status', to: '/track', icon: Search },
    profile?.role === 'applicant'
      ? { label: 'My Applications', to: '/my-applications', icon: UserCheck }
      : { label: 'Parent Login / Sign Up', to: '/login', icon: LogIn },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#142B4A] text-white shadow-sm">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <p className="text-base font-bold leading-tight text-[#142B4A] sm:text-lg">
              {schoolName}
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#16A6A0]">
              Role-Based Admissions System
            </p>
          </div>
        </Link>

        {/* Desktop Nav — Every link opens its own dedicated page */}
        <nav className="hidden items-center gap-5 lg:flex">
          {navLinks.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`text-sm font-semibold transition-colors ${
                  active ? 'text-[#2563A6]' : 'text-slate-600 hover:text-[#142B4A]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="h-5 w-px bg-slate-200" />
          <Link
            to="/employee/login"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#142B4A]"
          >
            <UserCheck className="h-4 w-4 text-[#16A6A0]" />
            Employee Portal
          </Link>
          <Link to="/admin/login" className="btn-primary py-2">
            <ShieldCheck className="h-4 w-4" />
            Admin Portal
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg p-2 text-[#142B4A] hover:bg-slate-100 lg:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="animate-fade-in border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1.5">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                  pathname === item.to
                    ? 'bg-[#EEF2F7] text-[#142B4A]'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <hr className="my-2 border-slate-200" />
            <Link
              to="/employee/login"
              onClick={() => setMobileOpen(false)}
              className="btn-outline w-full justify-start"
            >
              <UserCheck className="h-4 w-4 text-[#16A6A0]" />
              Employee Login
            </Link>
            <Link
              to="/admin/login"
              onClick={() => setMobileOpen(false)}
              className="btn-primary w-full justify-start"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Login
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
