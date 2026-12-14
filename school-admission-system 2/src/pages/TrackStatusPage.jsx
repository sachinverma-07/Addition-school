import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, FileSearch, Search, ArrowLeft, CheckCircle2, Clock } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import StatusBadge from '../components/StatusBadge';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useToast } from '../context/ToastContext';

export default function TrackStatusPage() {
  const [applicationNumber, setApplicationNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [searched, setSearched] = useState(false);
  const toast = useToast();

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!applicationNumber.trim() || !dateOfBirth) {
      toast.warning('Please enter both Application Number and Date of Birth.');
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      toast.error('Supabase is not configured. Check your .env.local file.');
      return;
    }

    setLoading(true);
    setSearched(true);
    setResult(null);

    const { data, error } = await supabase.rpc('public_track_application', {
      p_application_number: applicationNumber.trim(),
      p_date_of_birth: dateOfBirth,
    });

    setLoading(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    if (data && data.length > 0) {
      setResult(data[0]);
    } else {
      toast.info('No matching application found. Check your Application Number and Date of Birth.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F6FA]">
      <PublicNavbar />

      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563A6] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        <div className="card mt-4 p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF2F7] text-[#142B4A]">
              <FileSearch className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#142B4A] sm:text-2xl">
                Track Admission Status
              </h1>
              <p className="text-sm text-slate-600">
                Enter your unique Application Number and student Date of Birth.
              </p>
            </div>
          </div>

          <form onSubmit={handleTrack} className="mt-6 space-y-4">
            <div>
              <label htmlFor="app-num" className="label-text">
                Application Number
              </label>
              <input
                id="app-num"
                type="text"
                value={applicationNumber}
                onChange={(e) => setApplicationNumber(e.target.value)}
                placeholder="e.g. ADM-2026-01001"
                className="input-field uppercase"
                required
              />
            </div>

            <div>
              <label htmlFor="dob" className="label-text">
                Student Date of Birth
              </label>
              <div className="relative">
                <input
                  id="dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              <Search className="h-4 w-4" />
              {loading ? 'Checking Status...' : 'Check Application Status'}
            </button>
          </form>

          {searched && !loading && !result && (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5 text-center">
              <Clock className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2 text-sm font-semibold text-[#142B4A]">No Record Found</p>
              <p className="mt-1 text-xs text-slate-500">
                Please verify your Application Number and Date of Birth and try again.
              </p>
            </div>
          )}

          {result && (
            <div className="animate-fade-in mt-6 rounded-xl border border-slate-200 bg-[#F3F6FA] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Application Number
                  </p>
                  <p className="text-lg font-extrabold text-[#142B4A]">
                    {result.application_number}
                  </p>
                </div>
                <StatusBadge status={result.status} />
              </div>

              <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">Student Name</dt>
                  <dd className="mt-0.5 font-semibold text-[#142B4A]">{result.student_name}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">Applying Class</dt>
                  <dd className="mt-0.5 font-semibold text-[#142B4A]">{result.class_name}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">
                    Academic Session
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#142B4A]">{result.session_name}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">Submitted On</dt>
                  <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-slate-700">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    {new Date(result.submitted_at).toLocaleDateString()}
                  </dd>
                </div>
              </dl>

              {result.admin_remarks && (
                <div className="mt-4 rounded-lg border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-bold uppercase text-slate-500">Admissions Remarks</p>
                  <p className="mt-1 text-sm text-[#142B4A]">{result.admin_remarks}</p>
                </div>
              )}

              {result.status === 'approved' && (
                <div className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  Congratulations! Your admission has been approved. Please contact the school office
                  for fee &amp; orientation details.
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
