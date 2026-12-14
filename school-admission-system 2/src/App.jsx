import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import ApplyPage from './pages/ApplyPage';
import TrackStatusPage from './pages/TrackStatusPage';
import ApplicantLoginPage from './pages/ApplicantLoginPage';
import MyApplicationsPage from './pages/MyApplicationsPage';
import AdminLoginPage from './pages/AdminLoginPage';
import EmployeeLoginPage from './pages/EmployeeLoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import EmployeeDashboardPage from './pages/EmployeeDashboardPage';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public & Applicant Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/apply" element={<ApplyPage />} />
            <Route path="/track" element={<TrackStatusPage />} />
            <Route path="/login" element={<ApplicantLoginPage />} />
            <Route
              path="/my-applications"
              element={
                <ProtectedRoute allowedRole="applicant">
                  <MyApplicationsPage />
                </ProtectedRoute>
              }
            />

            {/* Staff Auth Routes */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/employee/login" element={<EmployeeLoginPage />} />

            {/* Protected Admin Dashboard */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRole="admin">
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />

            {/* Protected Teacher / Employee Dashboard */}
            <Route
              path="/employee"
              element={
                <ProtectedRoute allowedRole="employee">
                  <EmployeeDashboardPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
