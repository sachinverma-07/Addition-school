import { useEffect, useState } from 'react';
import { Download, Save, Settings, ShieldAlert } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminSettingsReportsTab({ applications, classes, auditLogs, onRefresh }) {
  const { profile } = useAuth();
  const toast = useToast();

  const [settings, setSettings] = useState({
    school_name: '',
    school_email: '',
    school_phone: '',
    school_address: '',
    admissions_open: true,
    application_instructions: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase
      .from('system_settings')
      .select('*')
      .eq('id', 1)
      .single()
      .then(({ data }) => {
        if (data) setSettings(data);
      });
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setSaving(true);
    const { error } = await supabase
      .from('system_settings')
      .update({
        school_name: settings.school_name,
        school_email: settings.school_email,
        school_phone: settings.school_phone,
        school_address: settings.school_address,
        admissions_open: settings.admissions_open,
        application_instructions: settings.application_instructions,
        updated_by: profile?.id,
      })
      .eq('id', 1);
    setSaving(false);

    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('System settings saved.');
    onRefresh();
  };

  const exportCsv = () => {
    const headers = [
      'Application Number',
      'Student Name',
      'Parent Name',
      'Phone',
      'Class',
      'Session',
      'Source',
      'Status',
      'Submitted At',
    ];
    const rows = applications.map((a) => [
      a.application_number,
      `"${a.student_name}"`,
      `"${a.parent_name}"`,
      a.parent_phone,
      `"${a.classes?.name || ''}"`,
      `"${a.academic_sessions?.name || ''}"`,
      a.submission_source,
      a.status,
      a.created_at,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `admissions-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const reportRows = classes.map((c) => {
    const classApps = applications.filter((a) => a.class_id === c.id);
    const approved = classApps.filter((a) => a.status === 'approved').length;
    return {
      id: c.id,
      name: c.name,
      capacity: c.capacity,
      total: classApps.length,
      pending: classApps.filter((a) => a.status === 'pending').length,
      underReview: classApps.filter((a) => a.status === 'under_review').length,
      approved,
      rejected: classApps.filter((a) => a.status === 'rejected').length,
      waitlisted: classApps.filter((a) => a.status === 'waitlisted').length,
      remaining: Math.max(0, c.capacity - approved),
    };
  });

  return (
    <div className="space-y-6">
      {/* Live Admin Report Table */}
      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-[#142B4A]">
              Admission Reports Table (Live Class-Wise Summary)
            </h3>
            <p className="text-xs text-slate-500">
              Real-time application counts, approvals, rejections, and seat availability per class
            </p>
          </div>
          <button type="button" onClick={exportCsv} className="btn-secondary py-2 text-xs">
            <Download className="h-4 w-4" />
            Export CSV Report
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3">Capacity</th>
                <th className="px-4 py-3">Total Apps</th>
                <th className="px-4 py-3">Pending</th>
                <th className="px-4 py-3">Review</th>
                <th className="px-4 py-3">Approved</th>
                <th className="px-4 py-3">Rejected</th>
                <th className="px-4 py-3">Seats Left</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reportRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-bold text-[#142B4A]">{row.name}</td>
                  <td className="px-4 py-3 text-slate-600">{row.capacity}</td>
                  <td className="px-4 py-3 font-bold text-[#2563A6]">{row.total}</td>
                  <td className="px-4 py-3 text-amber-600">{row.pending}</td>
                  <td className="px-4 py-3 text-blue-600">{row.underReview}</td>
                  <td className="px-4 py-3 font-semibold text-emerald-600">{row.approved}</td>
                  <td className="px-4 py-3 text-red-600">{row.rejected}</td>
                  <td className="px-4 py-3 font-bold text-[#16A6A0]">{row.remaining}</td>
                </tr>
              ))}
              {reportRows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-xs text-slate-500">
                    No classes configured yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* System Settings & Audit Logs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={handleSaveSettings} className="card space-y-4 p-6">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-[#142B4A]" />
            <h3 className="text-base font-extrabold text-[#142B4A]">System Settings</h3>
          </div>

          <div>
            <label className="label-text">School Name</label>
            <input
              type="text"
              value={settings.school_name}
              onChange={(e) => setSettings({ ...settings, school_name: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="label-text">Contact Email</label>
              <input
                type="email"
                value={settings.school_email}
                onChange={(e) => setSettings({ ...settings, school_email: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Contact Phone</label>
              <input
                type="text"
                value={settings.school_phone}
                onChange={(e) => setSettings({ ...settings, school_phone: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label-text">School Address</label>
            <input
              type="text"
              value={settings.school_address}
              onChange={(e) => setSettings({ ...settings, school_address: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="flex items-center justify-between rounded-lg bg-[#F3F6FA] p-3">
            <span className="text-sm font-semibold text-[#142B4A]">
              Public Online Admissions Open
            </span>
            <input
              type="checkbox"
              checked={settings.admissions_open}
              onChange={(e) => setSettings({ ...settings, admissions_open: e.target.checked })}
              className="h-4 w-4 accent-[#16A6A0]"
            />
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>

        {/* Security Audit Logs */}
        <div className="card p-6">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#16A6A0]" />
            <h3 className="text-base font-extrabold text-[#142B4A]">Recent Security Audit Logs</h3>
          </div>
          <div className="mt-4 max-h-80 divide-y divide-slate-100 overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold uppercase text-[#2563A6]">{log.action}</span>
                  <span className="text-slate-400">
                    {new Date(log.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="mt-0.5 text-slate-600">
                  {log.entity_type} • {log.entity_id}
                </p>
              </div>
            ))}
            {auditLogs.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-500">No audit events recorded yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
