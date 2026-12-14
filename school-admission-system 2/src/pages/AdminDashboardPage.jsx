import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase } from '../lib/supabase';
import StatusBadge from '../components/StatusBadge';
import { StatCardsSkeleton, TableSkeleton } from '../components/SkeletonLoader';
import AdminApplicationsTab from '../components/admin/AdminApplicationsTab';
import AdminUsersTab from '../components/admin/AdminUsersTab';
import AdminAcademicsTab from '../components/admin/AdminAcademicsTab';
import AdminSettingsReportsTab from '../components/admin/AdminSettingsReportsTab';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'applications', label: 'Applications', icon: FileSpreadsheet },
  { id: 'students', label: 'Enrolled Students', icon: GraduationCap },
  { id: 'users', label: 'Employees & Staff', icon: Users },
  { id: 'documents', label: 'Documents', icon: FolderOpen },
  { id: 'academics', label: 'Sessions & Classes', icon: BookOpen },
  { id: 'reports', label: 'Reports & Settings', icon: BarChart3 },
];

export default function AdminDashboardPage() {
  const { profile, logout } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [applications, setApplications] = useState([]);
  const [students, setStudents] = useState([]);
  const [staffProfiles, setStaffProfiles] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [classes, setClasses] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const loadAll = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);

    const [appsRes, stuRes, profRes, docRes, sessRes, clsRes, logRes] = await Promise.all([
      supabase
        .from('admission_applications')
        .select(
          '*, classes(name), academic_sessions(name), admission_documents(id, document_type, file_name, storage_path)'
        )
        .order('created_at', { ascending: false }),
      supabase
        .from('students')
        .select('*, classes(name), academic_sessions(name)')
        .order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase
        .from('admission_documents')
        .select('*, admission_applications(application_number, student_name)')
        .order('created_at', { ascending: false }),
      supabase.from('academic_sessions').select('*').order('start_date', { ascending: false }),
      supabase.from('classes').select('*').order('display_order', { ascending: true }),
      supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(40),
    ]);

    setLoading(false);
    if (appsRes.error) toast.error(appsRes.error.message);

    setApplications(appsRes.data || []);
    setStudents(stuRes.data || []);
    setStaffProfiles(profRes.data || []);
    setDocuments(docRes.data || []);
    setSessions(sessRes.data || []);
    setClasses(clsRes.data || []);
    setAuditLogs(logRes.data || []);
  }, [toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const stats = {
    total: applications.length,
    pending: applications.filter((a) => a.status === 'pending' || a.status === 'under_review').length,
    approved: applications.filter((a) => a.status === 'approved').length,
    rejected: applications.filter((a) => a.status === 'rejected').length,
  };

  const openDocument = async (storagePath) => {
    if (!supabase) return;
    const { data, error } = await supabase.storage
      .from('admission-documents')
      .createSignedUrl(storagePath, 120);
    if (error || !data?.signedUrl) {
      toast.error(error?.message || 'Unable to generate signed link');
      return;
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  const activeNav = NAV_ITEMS.find((i) => i.id === activeTab);

  return (
    <div className="flex min-h-screen bg-[#F3F6FA]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#142B4A]/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Fixed Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#142B4A] text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#16A6A0] text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold leading-tight">Admin Console</p>
              <p className="text-[11px] text-slate-300">Admissions &amp; RBAC</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-slate-300 hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[#2563A6] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3">
            <p className="truncate text-sm font-bold text-white">{profile?.full_name}</p>
            <p className="truncate text-xs text-slate-400">{profile?.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-[#142B4A] hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Admin Dashboard
              </p>
              <h1 className="text-lg font-extrabold text-[#142B4A]">{activeNav?.label}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-full bg-[#EEF2F7] px-3 py-1 text-xs font-bold text-[#142B4A] sm:inline-flex">
              {profile?.is_super_admin ? 'Super Administrator' : 'Administrator'}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {loading ? (
                <StatCardsSkeleton count={4} />
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="card p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-slate-500">
                        Total Applications
                      </span>
                      <FileSpreadsheet className="h-5 w-5 text-[#2563A6]" />
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-[#142B4A]">{stats.total}</p>
                    <p className="mt-1 text-xs text-slate-500">All sources combined</p>
                  </div>

                  <div className="card p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-slate-500">
                        Pending Review
                      </span>
                      <Clock className="h-5 w-5 text-amber-500" />
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-amber-600">{stats.pending}</p>
                    <p className="mt-1 text-xs text-slate-500">Awaiting decision</p>
                  </div>

                  <div className="card p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-slate-500">Approved</span>
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-emerald-600">
                      {stats.approved}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{students.length} enrolled</p>
                  </div>

                  <div className="card p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-slate-500">Rejected</span>
                      <XCircle className="h-5 w-5 text-red-500" />
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-red-600">{stats.rejected}</p>
                    <p className="mt-1 text-xs text-slate-500">Declined applications</p>
                  </div>
                </div>
              )}

              {/* Recent Applications */}
              <div className="card p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-[#142B4A]">
                    Recent Admission Applications
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('applications')}
                    className="text-xs font-semibold text-[#2563A6] hover:underline"
                  >
                    View all →
                  </button>
                </div>

                {loading ? (
                  <div className="mt-4">
                    <TableSkeleton rows={4} />
                  </div>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                        <tr>
                          <th className="py-2.5 pr-4">App #</th>
                          <th className="py-2.5 pr-4">Student</th>
                          <th className="py-2.5 pr-4">Class</th>
                          <th className="py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {applications.slice(0, 6).map((a) => (
                          <tr key={a.id}>
                            <td className="py-3 pr-4 font-bold text-[#2563A6]">
                              {a.application_number}
                            </td>
                            <td className="py-3 pr-4 font-semibold text-[#142B4A]">
                              {a.student_name}
                            </td>
                            <td className="py-3 pr-4 text-slate-600">{a.classes?.name}</td>
                            <td className="py-3">
                              <StatusBadge status={a.status} />
                            </td>
                          </tr>
                        ))}
                        {applications.length === 0 && (
                          <tr>
                            <td colSpan={4} className="py-6 text-center text-xs text-slate-500">
                              No applications submitted yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'applications' && (
            <AdminApplicationsTab
              applications={applications}
              classes={classes}
              sessions={sessions}
              onRefresh={loadAll}
            />
          )}

          {activeTab === 'students' && (
            <div className="card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Admission No</th>
                    <th className="px-5 py-3.5">Student Name</th>
                    <th className="px-5 py-3.5">Class / Session</th>
                    <th className="px-5 py-3.5">Parent Contact</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((st) => (
                    <tr key={st.id}>
                      <td className="px-5 py-4 font-bold text-[#142B4A]">{st.admission_no}</td>
                      <td className="px-5 py-4 font-semibold text-[#142B4A]">{st.student_name}</td>
                      <td className="px-5 py-4 text-slate-600">
                        {st.classes?.name} • {st.academic_sessions?.name}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {st.parent_name} ({st.parent_phone})
                      </td>
                      <td className="px-5 py-4 capitalize">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          {st.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {students.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-500">
                        No enrolled students yet. Approve an application to enroll automatically.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'users' && (
            <AdminUsersTab staffProfiles={staffProfiles} onRefresh={loadAll} />
          )}

          {activeTab === 'documents' && (
            <div className="card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Document Type</th>
                    <th className="px-5 py-3.5">File Name</th>
                    <th className="px-5 py-3.5">Application</th>
                    <th className="px-5 py-3.5 text-right">Preview</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {documents.map((doc) => (
                    <tr key={doc.id}>
                      <td className="px-5 py-4 font-semibold text-[#142B4A]">
                        <span className="inline-flex items-center gap-2">
                          <FileText className="h-4 w-4 text-[#16A6A0]" />
                          {doc.document_type}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-600">{doc.file_name}</td>
                      <td className="px-5 py-4 text-slate-700">
                        {doc.admission_applications?.application_number} —{' '}
                        {doc.admission_applications?.student_name}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openDocument(doc.storage_path)}
                          className="btn-outline px-3 py-1.5 text-xs"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Open Signed URL
                        </button>
                      </td>
                    </tr>
                  ))}
                  {documents.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-10 text-center text-sm text-slate-500">
                        No documents uploaded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'academics' && (
            <AdminAcademicsTab sessions={sessions} classes={classes} onRefresh={loadAll} />
          )}

          {activeTab === 'reports' && (
            <AdminSettingsReportsTab
              applications={applications}
              classes={classes}
              auditLogs={auditLogs}
              onRefresh={loadAll}
            />
          )}
        </main>
      </div>
    </div>
  );
}
