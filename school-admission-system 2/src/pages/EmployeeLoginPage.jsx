import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Lock, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function EmployeeLoginPage() {
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const { loginEmployee } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await loginEmployee(employeeId, password);
      toast.success('Signed in to Employee Portal.');
      navigate('/employee', { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login failed';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F3F6FA] px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563A6] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to School Portal
        </Link>

        <div className="card mt-4 p-7 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#16A6A0] text-white">
              <UserCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#142B4A]">Teacher / Employee Login</h1>
              <p className="text-xs text-slate-500">
                Use your assigned Employee ID and password
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="emp-id" className="label-text">
                Employee ID
              </label>
              <div className="relative">
                <BadgeCheck className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="emp-id"
                  type="text"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  placeholder="e.g. EMP-2026-001"
                  className="input-field pl-10 uppercase"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="emp-password" className="label-text">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="emp-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-field pl-10"
                  required
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-accent w-full py-3">
              {submitting ? 'Signing in...' : 'Sign In to Employee Dashboard'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            Forgot your password or need an Employee ID? Contact your school administrator.
          </p>
        </div>
      </div>
    </div>
  );
}
