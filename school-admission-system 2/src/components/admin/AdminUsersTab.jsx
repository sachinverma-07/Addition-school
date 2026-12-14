import { useState } from 'react';
import { KeyRound, ShieldCheck, UserCheck, UserPlus, Power, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../ConfirmDialog';

export default function AdminUsersTab({ staffProfiles, onRefresh }) {
  const { profile: currentAdmin } = useAuth();
  const toast = useToast();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createType, setCreateType] = useState('employee');
  const [form, setForm] = useState({
    full_name: '',
    employee_id: '',
    email: '',
    department: '',
    phone: '',
    password: '',
  });
  const [creating, setCreating] = useState(false);

  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!supabase) return;

    setCreating(true);
    const { data, error } = await supabase.functions.invoke('admin-users', {
      body: {
        action: createType === 'admin' ? 'create_admin' : 'create_employee',
        ...form,
      },
    });
    setCreating(false);

    if (error || data?.error) {
      toast.error(data?.error || error?.message || 'Failed to create account');
      return;
    }

    toast.success(`${createType === 'admin' ? 'Administrator' : 'Employee'} account created.`);
    setShowCreateModal(false);
    setForm({ full_name: '', employee_id: '', email: '', department: '', phone: '', password: '' });
    onRefresh();
  };

  const handleToggleActive = async () => {
    if (!toggleTarget || !supabase) return;
    setToggling(true);
    const { data, error } = await supabase.functions.invoke('admin-users', {
      body: {
        action: 'toggle_active',
        user_id: toggleTarget.id,
        is_active: !toggleTarget.is_active,
      },
    });
    setToggling(false);

    if (error || data?.error) {
      toast.error(data?.error || error?.message || 'Failed to update status');
      return;
    }

    toast.success(
      `${toggleTarget.full_name} has been ${toggleTarget.is_active ? 'disabled' : 'reactivated'}.`
    );
    setToggleTarget(null);
    onRefresh();
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget || !supabase) return;

    setResetting(true);
    const { data, error } = await supabase.functions.invoke('admin-users', {
      body: {
        action: 'reset_password',
        user_id: resetTarget.id,
        new_password: newPassword,
      },
    });
    setResetting(false);

    if (error || data?.error) {
      toast.error(data?.error || error?.message || 'Failed to reset password');
      return;
    }

    toast.success(`Password reset for ${resetTarget.full_name}.`);
    setResetTarget(null);
    setNewPassword('');
  };

  const admins = staffProfiles.filter((u) => u.role === 'admin');
  const employees = staffProfiles.filter((u) => u.role === 'employee');

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-extrabold text-[#142B4A]">
            Admin Table &amp; Employee Management
          </h2>
          <p className="text-xs text-slate-500">
            Create staff accounts, assign Employee IDs, reset passwords, or disable access.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setCreateType('employee');
              setShowCreateModal(true);
            }}
            className="btn-accent"
          >
            <UserPlus className="h-4 w-4" />
            Add Employee / Teacher
          </button>
          {currentAdmin?.is_super_admin && (
            <button
              type="button"
              onClick={() => {
                setCreateType('admin');
                setShowCreateModal(true);
              }}
              className="btn-primary"
            >
              <ShieldCheck className="h-4 w-4" />
              Add Admin
            </button>
          )}
        </div>
      </div>

      {/* Dedicated Admin Table */}
      <div className="card overflow-x-auto">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h3 className="text-sm font-extrabold text-[#142B4A]">
            Administrators Table ({admins.length})
          </h3>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Admin Name &amp; Email</th>
              <th className="px-5 py-3">Privilege</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {admins.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/70">
                <td className="px-5 py-3.5">
                  <p className="font-semibold text-[#142B4A]">{u.full_name}</p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </td>
                <td className="px-5 py-3.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2F7] px-2.5 py-0.5 text-xs font-semibold text-[#142B4A]">
                    <ShieldCheck className="h-3 w-3" />
                    {u.is_super_admin ? 'Super Admin' : 'Admin'}
                  </span>
                </td>
                <td className="px-5 py-3.5">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {u.is_active ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setResetTarget(u)}
                      className="btn-outline px-2.5 py-1.5 text-xs"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Reset Password
                    </button>
                    {u.id !== currentAdmin?.id && (
                      <button
                        type="button"
                        onClick={() => setToggleTarget(u)}
                        className={`btn-outline px-2.5 py-1.5 text-xs ${
                          u.is_active ? 'text-red-600' : 'text-emerald-700'
                        }`}
                      >
                        <Power className="h-3.5 w-3.5" />
                        {u.is_active ? 'Disable' : 'Reactivate'}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Employees / Teachers Table */}
      <div className="card overflow-x-auto">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h3 className="text-sm font-extrabold text-[#142B4A]">
            Employees &amp; Teachers Table ({employees.length})
          </h3>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Name &amp; Email</th>
              <th className="px-5 py-3">Employee ID</th>
              <th className="px-5 py-3">Department</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {employees.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/70">
                <td className="px-5 py-3.5">
                  <p className="font-semibold text-[#142B4A]">{u.full_name}</p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </td>
                <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#142B4A]">
                  {u.employee_id || '—'}
                </td>
                <td className="px-5 py-3.5 text-slate-600">{u.department || '—'}</td>
                <td className="px-5 py-3.5">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {u.is_active ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setResetTarget(u)}
                      className="btn-outline px-2.5 py-1.5 text-xs"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Reset Password
                    </button>
                    <button
                      type="button"
                      onClick={() => setToggleTarget(u)}
                      className={`btn-outline px-2.5 py-1.5 text-xs ${
                        u.is_active ? 'text-red-600' : 'text-emerald-700'
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" />
                      {u.is_active ? 'Disable' : 'Reactivate'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {employees.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-xs text-slate-500">
                  No employees created yet. Click &ldquo;Add Employee / Teacher&rdquo; above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create Staff Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#142B4A]/50 p-4">
          <div className="card animate-fade-in w-full max-w-md p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#142B4A]">
                Create {createType === 'admin' ? 'Administrator' : 'Employee / Teacher'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="mt-4 space-y-3.5">
              <div>
                <label className="label-text">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="e.g. Priya Verma"
                  className="input-field"
                />
              </div>
              {createType === 'employee' && (
                <div>
                  <label className="label-text">Unique Employee ID *</label>
                  <input
                    type="text"
                    required
                    value={form.employee_id}
                    onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
                    placeholder="e.g. EMP-2026-001"
                    className="input-field uppercase"
                  />
                </div>
              )}
              <div>
                <label className="label-text">
                  Email {createType === 'admin' ? '*' : '(Optional)'}
                </label>
                <input
                  type="email"
                  required={createType === 'admin'}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="staff@school.edu"
                  className="input-field"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-text">Department</label>
                  <input
                    type="text"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    placeholder="Admissions"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Phone</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91-98..."
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label className="label-text">Initial Password (Min 8 chars) *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-outline"
                >
                  Cancel
                </button>
                <button type="submit" disabled={creating} className="btn-primary">
                  {creating ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#142B4A]/50 p-4">
          <div className="card animate-fade-in w-full max-w-sm p-6">
            <h3 className="text-base font-bold text-[#142B4A]">
              Reset Password — {resetTarget.full_name}
            </h3>
            <form onSubmit={handleResetPassword} className="mt-4 space-y-4">
              <div>
                <label className="label-text">New Password (Min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input-field"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="btn-outline"
                >
                  Cancel
                </button>
                <button type="submit" disabled={resetting} className="btn-primary">
                  {resetting ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.is_active ? 'Disable Account?' : 'Reactivate Account?'}
        message={
          toggleTarget?.is_active
            ? `${toggleTarget?.full_name} will immediately lose access to the portal.`
            : `${toggleTarget?.full_name} will regain access to the portal.`
        }
        confirmLabel={toggleTarget?.is_active ? 'Disable Account' : 'Reactivate'}
        variant={toggleTarget?.is_active ? 'danger' : 'primary'}
        loading={toggling}
        onConfirm={handleToggleActive}
        onCancel={() => setToggleTarget(null)}
      />
    </div>
  );
}
