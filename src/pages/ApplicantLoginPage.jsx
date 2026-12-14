import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Lock, Mail, User, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ApplicantLoginPage() {
  const [tab, setTab] = useState('login'); // 'login' | 'otp' | 'signup'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const {
    loginApplicant,
    signupApplicant,
    loginWithGoogle,
    sendApplicantOtp,
    verifyApplicantOtp,
  } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const routeAfterAuth = (prof) => {
    if (prof?.role === 'admin') navigate('/admin', { replace: true });
    else if (prof?.role === 'employee') navigate('/employee', { replace: true });
    else navigate('/my-applications', { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      if (tab === 'login') {
        const prof = await loginApplicant(email, password);
        toast.success('Signed in successfully.');
        routeAfterAuth(prof);
      } else if (tab === 'signup') {
        const res = await signupApplicant(fullName, email, password);
        if (res.session) {
          toast.success('Account created! Welcome to the Admission Portal.');
          navigate('/my-applications', { replace: true });
        } else {
          toast.success('Registered! Check your Gmail to confirm, then sign in with password.');
          setTab('login');
        }
      } else if (tab === 'otp') {
        if (!otpSent) {
          await sendApplicantOtp(email);
          setOtpSent(true);
          toast.success('OTP sent to your Gmail! Enter the 6-digit code below.');
        } else {
          const prof = await verifyApplicantOtp(email, otpCode);
          toast.success('OTP verified! Signed in.');
          routeAfterAuth(prof);
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg('');
    try {
      await loginWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed';
      setErrorMsg(msg);
      toast.error(msg);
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
          Back to Admission Portal
        </Link>

        <div className="card mt-4 p-7 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2563A6] text-white">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#142B4A]">
                Parent / Applicant Account
              </h1>
              <p className="text-xs text-slate-500">
                Register with Gmail &amp; Password, or sign in with Password, OTP, or Google
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            className="btn-outline mt-6 w-full justify-center py-2.5 font-semibold"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.5 14.5 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-semibold uppercase text-slate-400">
              or with gmail / email
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          {/* 3 Mode Tabs */}
          <div className="grid grid-cols-3 rounded-lg bg-[#F3F6FA] p-1">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setOtpSent(false);
                setErrorMsg('');
              }}
              className={`rounded-md py-2 text-xs font-bold transition-colors ${
                tab === 'login' ? 'bg-white text-[#142B4A] shadow-sm' : 'text-slate-500'
              }`}
            >
              Password Login
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('otp');
                setOtpSent(false);
                setErrorMsg('');
              }}
              className={`rounded-md py-2 text-xs font-bold transition-colors ${
                tab === 'otp' ? 'bg-white text-[#142B4A] shadow-sm' : 'text-slate-500'
              }`}
            >
              OTP Login
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('signup');
                setOtpSent(false);
                setErrorMsg('');
              }}
              className={`rounded-md py-2 text-xs font-bold transition-colors ${
                tab === 'signup' ? 'bg-white text-[#142B4A] shadow-sm' : 'text-slate-500'
              }`}
            >
              Register
            </button>
          </div>

          {errorMsg && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {tab === 'signup' && (
              <div>
                <label className="label-text">Full Name</label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Parent / Guardian Name"
                    className="input-field pl-10"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="label-text">Gmail / Email Address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="parent@gmail.com"
                  className="input-field pl-10"
                />
              </div>
            </div>

            {tab !== 'otp' && (
              <div>
                <label className="label-text">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-field pl-10"
                  />
                </div>
              </div>
            )}

            {tab === 'otp' && otpSent && (
              <div>
                <label className="label-text">6-Digit Email OTP</label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Enter OTP from Gmail"
                    className="input-field pl-10 tracking-widest"
                  />
                </div>
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
              {submitting
                ? 'Please wait...'
                : tab === 'login'
                ? 'Sign In with Password'
                : tab === 'signup'
                ? 'Register with Gmail & Password'
                : otpSent
                ? 'Verify OTP & Sign In'
                : 'Send OTP to Gmail'}
            </button>
          </form>

          <p className="mt-5 text-center text-[11px] text-slate-500">
            Public, OTP &amp; Google signups create Applicant accounts only. You can also{' '}
            <Link to="/apply" className="font-semibold text-[#2563A6] hover:underline">
              apply without an account
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
