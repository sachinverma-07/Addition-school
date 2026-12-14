import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, FileText, LogOut } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase } from '../lib/supabase';

export default function MyApplicationsPage() {
  const { profile, logout } = useAuth();
  const toast = useToast();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchMine = useCallback(async () => {
    if (!supabase || !profile?.id) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('admission_applications')
      .select('id, application_number, student_name, status, admin_remarks, created_at, classes(name), academic_sessions(name)')
      .eq('submitted_by', profile.id)
      .order('created_at', { ascending: false });

    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setApplications(data || []);
  }, [profile?.id, toast]);

  useEffect(() => {
    fetchMine();
  }, [fetchMine]);

  return (
    <div className="min-h-screen bg-[#F3F6FA]">
      <PublicNavbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#16A6A0]">
              Applicant Portal
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-[#142B4A]">
              Welcome, {profile?.full_name}
            </h1>
            <p className="text-xs text-slate-500">{profile?.email}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/apply" className="btn-accent">
              <FilePlus2 className="h-4 w-4" />
              New Admission Form
            </Link>
            <button type="button" onClick={logout} className="btn-outline">
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>

        <div className="mt-6">
          <h2 className="text-lg font-extrabold text-[#142B4A]">My Submitted Applications</h2>
          {loading ? (
            <div className="card mt-4 p-8 text-center text-sm text-slate-500">Loading...</div>
          ) : applications.length === 0 ? (
            <div className="card mt-4 p-10 text-center">
              <FileText className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-base font-bold text-[#142B4A]">No Applications Yet</p>
              <p className="mt-1 text-sm text-slate-500">
                Click &ldquo;New Admission Form&rdquo; to submit your child&apos;s admission request.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {applications.map((app) => (
                <div key={app.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="text-xs font-bold text-[#2563A6]">{app.application_number}</p>
                    <p className="text-base font-bold text-[#142B4A]">{app.student_name}</p>
                    <p className="text-xs text-slate-500">
                      {app.classes?.name} • {app.academic_sessions?.name}
                    </p>
                    {app.admin_remarks && (
                      <p className="mt-1.5 text-xs text-slate-700">
                        <strong>Remarks:</strong> {app.admin_remarks}
                      </p>
                    )}
                  </div>
                  <StatusBadge status={app.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
