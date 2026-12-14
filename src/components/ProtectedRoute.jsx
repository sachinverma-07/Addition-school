import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  canAccessAdminRoute,
  canAccessApplicantRoute,
  canAccessEmployeeRoute,
} from '../lib/permissions';

export default function ProtectedRoute({ allowedRole, children }) {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F3F6FA]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#142B4A] border-t-transparent" />
          <p className="text-sm font-medium text-slate-600">Verifying credentials...</p>
        </div>
      </div>
    );
  }

  if (allowedRole === 'admin') {
    if (!canAccessAdminRoute(profile)) {
      return <Navigate to={profile?.role === 'employee' ? '/employee' : '/admin/login'} replace />;
    }
    return children;
  }

  if (allowedRole === 'employee') {
    if (!canAccessEmployeeRoute(profile)) {
      return <Navigate to={profile?.role === 'admin' ? '/admin' : '/employee/login'} replace />;
    }
    return children;
  }

  if (allowedRole === 'applicant') {
    if (!canAccessApplicantRoute(profile)) {
      return <Navigate to="/login" replace />;
    }
    return children;
  }

  return <Navigate to="/" replace />;
}
