import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import LandingPage from '../pages/LandingPage';
import TrackStatusPage from '../pages/TrackStatusPage';
import ApplicantLoginPage from '../pages/ApplicantLoginPage';

describe('Admission Portal Pages', () => {
  it('renders LandingPage with separate page navigation links', () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <LandingPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/Online Admission Form/i)).toBeInTheDocument();
    expect(screen.getByText(/Track Application Status/i)).toBeInTheDocument();
    expect(screen.getByText(/Parent \/ Applicant Login/i)).toBeInTheDocument();
    expect(screen.getByText(/Teacher \/ Employee Portal/i)).toBeInTheDocument();
    expect(screen.getByText(/Administrator Console/i)).toBeInTheDocument();
  });

  it('renders ApplicantLoginPage with Google Sign Up and Email Sign In', () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <ApplicantLoginPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: /Continue with Google/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /OTP Login/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Register/i })).toBeInTheDocument();
  });

  it('renders TrackStatusPage with Application Number and DOB fields', () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <TrackStatusPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/Track Admission Status/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Application Number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Student Date of Birth/i)).toBeInTheDocument();
  });
});
