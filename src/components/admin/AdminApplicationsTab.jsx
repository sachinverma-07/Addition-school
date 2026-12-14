import { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  FileText,
  Search,
  Trash2,
  X,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../StatusBadge';
import ConfirmDialog from '../ConfirmDialog';

export default function AdminApplicationsTab({ applications, classes, sessions, onRefresh }) {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [sessionFilter, setSessionFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [selectedApp, setSelectedApp] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = applications.filter((app) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      app.application_number.toLowerCase().includes(q) ||
      app.student_name.toLowerCase().includes(q) ||
      app.parent_name.toLowerCase().includes(q) ||
      app.parent_phone.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
    const matchesClass = classFilter === 'all' || app.class_id === classFilter;
    const matchesSession = sessionFilter === 'all' || app.session_id === sessionFilter;
    return matchesSearch && matchesStatus && matchesClass && matchesSession;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openDrawer = (app) => {
    setSelectedApp(app);
    setRemarks(app.admin_remarks || '');
  };

  const handleReview = async (newStatus) => {
    if (!selectedApp || !supabase) return;
    setReviewing(true);
    const { error } = await supabase.rpc('admin_review_application', {
      p_application_id: selectedApp.id,
      p_status: newStatus,
      p_remarks: remarks.trim() || null,
      p_enroll_student: newStatus === 'approved',
    });
    setReviewing(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(`Application ${selectedApp.application_number} marked as ${newStatus}.`);
    setSelectedApp(null);
    onRefresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget || !supabase) return;
    setDeleting(true);
    const { error } = await supabase
      .from('admission_applications')
      .delete()
      .eq('id', deleteTarget.id);
    setDeleting(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(`Deleted application ${deleteTarget.application_number}.`);
    setDeleteTarget(null);
    if (selectedApp?.id === deleteTarget.id) setSelectedApp(null);
    onRefresh();
  };

  const openDocument = async (storagePath) => {
    if (!supabase) return;
    const { data, error } = await supabase.storage
      .from('admission-documents')
      .createSignedUrl(storagePath, 120);

    if (error || !data?.signedUrl) {
      toast.error(error?.message || 'Unable to generate document preview link.');
      return;
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4">
      {/* Filters Bar */}
      <div className="card p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, App #, phone..."
              className="input-field pl-9"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="under_review">Under Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="waitlisted">Waitlisted</option>
          </select>

          <select
            value={classFilter}
            onChange={(e) => {
              setClassFilter(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="all">All Classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={sessionFilter}
            onChange={(e) => {
              setSessionFilter(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="all">All Sessions</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table (Desktop) */}
      <div className="card hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3.5">App #</th>
              <th className="px-5 py-3.5">Student &amp; Parent</th>
              <th className="px-5 py-3.5">Class / Session</th>
              <th className="px-5 py-3.5">Source</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginated.map((app) => (
              <tr key={app.id} className="hover:bg-slate-50/70">
                <td className="px-5 py-4 font-bold text-[#2563A6]">{app.application_number}</td>
                <td className="px-5 py-4">
                  <p className="font-semibold text-[#142B4A]">{app.student_name}</p>
                  <p className="text-xs text-slate-500">
                    {app.parent_name} • {app.parent_phone}
                  </p>
                </td>
                <td className="px-5 py-4 text-slate-700">
                  {app.classes?.name} • {app.academic_sessions?.name}
                </td>
                <td className="px-5 py-4 capitalize text-slate-600">{app.submission_source}</td>
                <td className="px-5 py-4">
                  <StatusBadge status={app.status} />
                </td>
                <td className="px-5 py-4 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openDrawer(app)}
                      className="btn-outline px-3 py-1.5 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Review
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(app)}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                      aria-label="Delete application"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {paginated.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                  No applications match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {paginated.map((app) => (
          <div key={app.id} className="card p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#2563A6]">{app.application_number}</p>
                <p className="text-base font-bold text-[#142B4A]">{app.student_name}</p>
                <p className="text-xs text-slate-500">
                  {app.parent_name} • {app.parent_phone}
                </p>
              </div>
              <StatusBadge status={app.status} />
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => openDrawer(app)}
                className="btn-primary flex-1 py-2 text-xs"
              >
                Review Application
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(app)}
                className="btn-outline px-3 py-2 text-xs text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs font-semibold text-slate-600">
          <span>
            Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filtered.length)} of{' '}
            {filtered.length}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              className="btn-outline px-3 py-1.5 text-xs"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="btn-outline px-3 py-1.5 text-xs"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Application Detail & Review Drawer */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#142B4A]/40 backdrop-blur-[1px]">
          <div className="animate-fade-in flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <p className="text-xs font-bold text-[#2563A6]">{selectedApp.application_number}</p>
                <h3 className="text-lg font-extrabold text-[#142B4A]">
                  {selectedApp.student_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              <div className="flex items-center justify-between">
                <StatusBadge status={selectedApp.status} />
                <span className="text-xs text-slate-500">
                  Submitted {new Date(selectedApp.created_at).toLocaleString()}
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-4 rounded-xl bg-[#F3F6FA] p-4 text-sm">
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">DOB / Gender</dt>
                  <dd className="font-semibold text-[#142B4A]">
                    {selectedApp.date_of_birth} ({selectedApp.gender})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">Class &amp; Session</dt>
                  <dd className="font-semibold text-[#142B4A]">
                    {selectedApp.classes?.name} • {selectedApp.academic_sessions?.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">Parent Name</dt>
                  <dd className="font-semibold text-[#142B4A]">{selectedApp.parent_name}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">Phone</dt>
                  <dd className="font-semibold text-[#142B4A]">{selectedApp.parent_phone}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs font-semibold uppercase text-slate-500">Address</dt>
                  <dd className="text-slate-700">{selectedApp.address}</dd>
                </div>
              </dl>

              {/* Uploaded Documents */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Uploaded Documents ({selectedApp.admission_documents?.length || 0})
                </h4>
                <div className="mt-2 space-y-2">
                  {selectedApp.admission_documents?.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <FileText className="h-4 w-4 text-[#16A6A0]" />
                        <div>
                          <p className="text-xs font-bold text-[#142B4A]">{doc.document_type}</p>
                          <p className="text-[11px] text-slate-500">{doc.file_name}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openDocument(doc.storage_path)}
                        className="btn-outline px-2.5 py-1 text-xs"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Preview
                      </button>
                    </div>
                  ))}
                  {(!selectedApp.admission_documents ||
                    selectedApp.admission_documents.length === 0) && (
                    <p className="text-xs text-slate-500">No documents uploaded.</p>
                  )}
                </div>
              </div>

              {/* Admin Decision Controls */}
              <div className="border-t border-slate-200 pt-4">
                <label className="label-text">Administrator Remarks</label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional remarks for the applicant or records..."
                  className="input-field"
                />

                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={reviewing}
                    onClick={() => handleReview('approved')}
                    className="btn-accent"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve &amp; Enroll
                  </button>
                  <button
                    type="button"
                    disabled={reviewing}
                    onClick={() => handleReview('rejected')}
                    className="btn-danger"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={reviewing}
                    onClick={() => handleReview('under_review')}
                    className="btn-secondary"
                  >
                    Mark Under Review
                  </button>
                  <button
                    type="button"
                    disabled={reviewing}
                    onClick={() => handleReview('waitlisted')}
                    className="btn-outline"
                  >
                    Waitlist
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Application?"
        message={`Are you sure you want to permanently delete application ${deleteTarget?.application_number} for ${deleteTarget?.student_name}?`}
        confirmLabel="Delete Permanently"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
