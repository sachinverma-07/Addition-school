import { Link } from 'react-router-dom';
import { ArrowLeft, Info } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import AdmissionWizardForm from '../components/AdmissionWizardForm';

export default function ApplyPage() {
  return (
    <div className="min-h-screen bg-[#F3F6FA]">
      <PublicNavbar />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563A6] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        <div className="mt-4 mb-6">
          <h1 className="text-2xl font-extrabold text-[#142B4A] sm:text-3xl">
            Online Admission Application
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Complete all sections below to submit your child&apos;s admission request.
          </p>
        </div>

        <div className="mb-6 flex items-start gap-3 rounded-xl border border-[#2563A6]/20 bg-white p-4 text-xs text-slate-600 shadow-card">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563A6]" />
          <p>
            No account login is required for parents. After submission, you will receive a unique{' '}
            <strong className="text-[#142B4A]">Application Number</strong> to track your status.
          </p>
        </div>

        <AdmissionWizardForm mode="public" />
      </main>
    </div>
  );
}
