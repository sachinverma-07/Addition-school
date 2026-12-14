import { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  FilePlus2,
  FileText,
  GraduationCap,
  LogOut,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase } from '../lib/supabase';
import AdmissionWizardForm from '../components/AdmissionWizardForm';
import StatusBadge from '../components/StatusBadge';
import { StatCardsSkeleton, TableSkeleton } from '../components/SkeletonLoader';

export default function EmployeeDashboardPage() {
  const { profile, logout } = useAuth();
  const toast = useToast();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewForm, setShowNewForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Document upload modal state
  const [uploadTargetApp, setUploadTargetApp] = useState(null);
  const [docType, setDocType] = useState('Birth Certificate');
  const [docFile, setDocFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const fetchMyApplications = useCallback(async () => {
    if (!supabase || !profile?.id) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('admission_applications')
      .select(
        `
        id, application_number, student_name, parent_name, parent_phone,
        status, admin_remarks, created_at,
        classes ( name ),
        academic_sessions ( name ),
        admission_documents ( id, document_type, file_name )
      `
      )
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
    fetchMyApplications();
  }, [fetchMyApplications]);

  const handleUploadDoc = async (e) => {
    e.preventDefault();
    if (!docFile || !uploadTargetApp || !supabase || !profile?.id) return;

    if (docFile.size > 5 * 1024 * 1024) {
      toast.error('File exceeds 5 MB limit.');
      return;
    }

    setUploading(true);
    try {
      const safeName = docFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `${profile.id}/${uploadTargetApp.id}/${crypto.randomUUID()}-${safeName}`;

      const { error: upErr } = await supabase.storage
        .from('admission-documents')
        .upload(storagePath, docFile, { contentType: docFile.type, upsert: false });

      if (upErr) throw upErr;

      const { error: dbErr } = await supabase.from('admission_documents').insert({
        application_id: uploadTargetApp.id,
        document_type: docType,
        file_name: safeName,
        storage_path: storagePath,
        mime_type: docFile.type,
        file_size: docFile.size,
        uploaded_by: profile.id,
      });

      if (dbErr) throw dbErr;

      toast.success('Document uploaded securely.');
      setUploadTargetApp(null);
      setDocFile(null);
      fetchMyApplications();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const filtered = applications.filter((app) => {
    const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchesQuery =
      !q ||
      app.student_name.toLowerCase().includes(q) ||
      app.application_number.toLowerCase().includes(q) ||
      app.parent_name.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const stats = {
    total: applications.length,
    pending: applications.filter((a) => a.status === 'pending' || a.status === 'under_review').length,
    approved: applications.filter((a) => a.status === 'approved').length,
    rejected: applications.filter((a) => a.status === 'rejected').length,
  };

  return (
    <div className="min-h-screen bg-[#F3F6FA]">
      {/* Employee Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16A6A0] text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#142B4A] sm:text-base">
                Staff Admissions Desk
              </p>
              <p className="text-xs text-slate-500">Teacher / Employee Portal</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-bold text-[#142B4A]">{profile?.full_name}</p>
              <p className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A6A0]">
                <BadgeCheck className="h-3.5 w-3.5" />
                {profile?.employee_id}
              </p>
            </div>
            <button type="button" onClick={logout} className="btn-outline px-3 py-2 text-xs">
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Welcome Banner */}
        <div className="card flex flex-col justify-between gap-4 bg-[#142B4A] p-6 text-white sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#5EEAD4]">
              Employee ID: {profile?.employee_id} {profile?.department ? `• ${profile.department}` : ''}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold">
              Welcome, {profile?.full_name}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Submit new student admission forms, upload supporting documents, and track your
              submissions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewForm((prev) => !prev)}
            className="btn-accent shrink-0 px-5 py-3"
          >
            <FilePlus2 className="h-5 w-5" />
            {showNewForm ? 'Back to My Submissions' : 'New Admission Form'}
          </button>
        </div>

        {/* New Admission Form View */}
        {showNewForm ? (
          <div className="mt-8">
            <AdmissionWizardForm
              mode="employee"
              submittedByUserId={profile?.id}
              onSubmitted={() => {
                fetchMyApplications();
              }}
            />
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="mt-6">
              {loading ? (
                <StatCardsSkeleton count={4} />
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="card p-5">
                    <p className="text-xs font-bold uppercase text-slate-500">Submitted By Me</p>
                    <p className="mt-2 text-3xl font-extrabold text-[#142B4A]">{stats.total}</p>
                    <p className="mt-1 text-xs text-slate-500">Total admission forms</p>
                  </div>
                  <div className="card p-5">
                    <p className="text-xs font-bold uppercase text-slate-500">Pending Review</p>
                    <p className="mt-2 text-3xl font-extrabold text-amber-600">{stats.pending}</p>
                    <p className="mt-1 text-xs text-slate-500">Awaiting admin decision</p>
                  </div>
                  <div className="card p-5">
                    <p className="text-xs font-bold uppercase text-slate-500">Approved</p>
                    <p className="mt-2 text-3xl font-extrabold text-emerald-600">{stats.approved}</p>
                    <p className="mt-1 text-xs text-slate-500">Confirmed admissions</p>
                  </div>
                  <div className="card p-5">
                    <p className="text-xs font-bold uppercase text-slate-500">Rejected</p>
                    <p className="mt-2 text-3xl font-extrabold text-red-600">{stats.rejected}</p>
                    <p className="mt-1 text-xs text-slate-500">Declined applications</p>
                  </div>
                </div>
              )}
            </div>

            {/* Filters */}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-lg font-extrabold text-[#142B4A]">My Submitted Applications</h2>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search student or App ID..."
                    className="input-field pl-9 sm:w-64"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="input-field sm:w-44"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="under_review">Under Review</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="waitlisted">Waitlisted</option>
                </select>
              </div>
            </div>

            {/* Applications List */}
            <div className="mt-4">
              {loading ? (
                <TableSkeleton rows={5} />
              ) : filtered.length === 0 ? (
                <div className="card p-10 text-center">
                  <FileText className="mx-auto h-10 w-10 text-slate-300" />
                  <p className="mt-3 text-base font-bold text-[#142B4A]">
                    No Applications Found
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Click &ldquo;New Admission Form&rdquo; to submit your first student application.
                  </p>
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="card hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                        <tr>
                          <th className="px-5 py-3.5">App Number</th>
                          <th className="px-5 py-3.5">Student</th>
                          <th className="px-5 py-3.5">Class / Session</th>
                          <th className="px-5 py-3.5">Docs</th>
                          <th className="px-5 py-3.5">Status</th>
                          <th className="px-5 py-3.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filtered.map((app) => (
                          <tr key={app.id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-4 font-bold text-[#2563A6]">
                              {app.application_number}
                            </td>
                            <td className="px-5 py-4">
                              <p className="font-semibold text-[#142B4A]">{app.student_name}</p>
                              <p className="text-xs text-slate-500">{app.parent_name}</p>
                            </td>
                            <td className="px-5 py-4 text-slate-700">
                              {app.classes?.name} • {app.academic_sessions?.name}
                            </td>
                            <td className="px-5 py-4 text-xs font-semibold text-slate-600">
                              {app.admission_documents?.length || 0} file(s)
                            </td>
                            <td className="px-5 py-4">
                              <StatusBadge status={app.status} />
                            </td>
                            <td className="px-5 py-4 text-right">
                              <button
                                type="button"
                                onClick={() => setUploadTargetApp(app)}
                                className="btn-outline px-3 py-1.5 text-xs"
                              >
                                <Upload className="h-3.5 w-3.5" />
                                Upload Doc
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="space-y-3 md:hidden">
                    {filtered.map((app) => (
                      <div key={app.id} className="card p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-[#2563A6]">
                              {app.application_number}
                            </p>
                            <p className="text-base font-bold text-[#142B4A]">
                              {app.student_name}
                            </p>
                          </div>
                          <StatusBadge status={app.status} />
                        </div>
                        <p className="mt-2 text-xs text-slate-600">
                          {app.classes?.name} • {app.academic_sessions?.name} •{' '}
                          {app.admission_documents?.length || 0} doc(s)
                        </p>
                        <button
                          type="button"
                          onClick={() => setUploadTargetApp(app)}
                          className="btn-outline mt-3 w-full py-2 text-xs"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          Upload Document
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </main>

      {/* Document Upload Modal */}
      {uploadTargetApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#142B4A]/50 p-4">
          <div className="card animate-fade-in w-full max-w-md p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#142B4A]">
                Upload Document — {uploadTargetApp.application_number}
              </h3>
              <button
                type="button"
                onClick={() => setUploadTargetApp(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleUploadDoc} className="mt-4 space-y-4">
              <div>
                <label className="label-text">Document Type</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="input-field"
                >
                  <option value="Birth Certificate">Birth Certificate</option>
                  <option value="Passport Photo">Passport Photo</option>
                  <option value="Previous Marksheet">Previous Marksheet</option>
                  <option value="Transfer Certificate">Transfer Certificate</option>
                  <option value="Address Proof">Address Proof</option>
                </select>
              </div>
              <div>
                <label className="label-text">Select File (PDF, JPG, PNG — Max 5 MB)</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                  className="input-field"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUploadTargetApp(null)}
                  className="btn-outline"
                >
                  Cancel
                </button>
                <button type="submit" disabled={uploading} className="btn-accent">
                  {uploading ? 'Uploading...' : 'Upload Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
