import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Upload,
  User,
  Users,
  BookOpen,
  MapPin,
  ClipboardCheck,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useToast } from '../context/ToastContext';

const STEPS = [
  { id: 1, title: 'Student Info', icon: User },
  { id: 2, title: 'Parent / Guardian', icon: Users },
  { id: 3, title: 'Academic Info', icon: BookOpen },
  { id: 4, title: 'Address & Docs', icon: MapPin },
  { id: 5, title: 'Final Review', icon: ClipboardCheck },
];

const INITIAL_FORM = {
  student_name: '',
  date_of_birth: '',
  gender: 'Male',
  blood_group: '',
  parent_name: '',
  parent_phone: '',
  parent_email: '',
  session_id: '',
  class_id: '',
  previous_school: '',
  address: '',
};

export default function AdmissionWizardForm({
  mode = 'public',
  submittedByUserId = null,
  onSubmitted,
}) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [sessions, setSessions] = useState([]);
  const [classes, setClasses] = useState([]);
  const [admissionsOpen, setAdmissionsOpen] = useState(true);
  const [docs, setDocs] = useState({
    'Birth Certificate': null,
    'Passport Photo': null,
    'Previous Marksheet': null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);
  const toast = useToast();

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    supabase
      .from('system_settings')
      .select('admissions_open')
      .eq('id', 1)
      .single()
      .then(({ data }) => {
        if (data) setAdmissionsOpen(data.admissions_open);
      });

    supabase
      .from('academic_sessions')
      .select('id, name, is_current, is_admission_open')
      .eq('is_admission_open', true)
      .order('start_date', { ascending: false })
      .then(({ data }) => {
        if (data && data.length > 0) {
          setSessions(data);
          const current = data.find((s) => s.is_current) || data[0];
          setForm((prev) => ({ ...prev, session_id: prev.session_id || current.id }));
        }
      });

    supabase
      .from('classes')
      .select('id, name')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .then(({ data }) => {
        if (data && data.length > 0) {
          setClasses(data);
          setForm((prev) => ({ ...prev, class_id: prev.class_id || data[0].id }));
        }
      });
  }, []);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const validateStep = (targetStep) => {
    const nextErrors = {};
    if (targetStep === 1) {
      if (!form.student_name.trim()) nextErrors.student_name = 'Student full name is required.';
      if (!form.date_of_birth) nextErrors.date_of_birth = 'Date of birth is required.';
      if (!form.gender) nextErrors.gender = 'Please select gender.';
    }
    if (targetStep === 2) {
      if (!form.parent_name.trim()) nextErrors.parent_name = 'Parent/Guardian name is required.';
      if (!form.parent_phone.trim() || form.parent_phone.trim().length < 8) {
        nextErrors.parent_phone = 'Valid contact phone number is required.';
      }
      if (form.parent_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.parent_email.trim())) {
        nextErrors.parent_email = 'Enter a valid email address.';
      }
    }
    if (targetStep === 3) {
      if (!form.session_id) nextErrors.session_id = 'Please select an academic session.';
      if (!form.class_id) nextErrors.class_id = 'Please select the class applying for.';
    }
    if (targetStep === 4) {
      if (!form.address.trim() || form.address.trim().length < 8) {
        nextErrors.address = 'Complete residential address is required.';
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((prev) => Math.min(prev + 1, 5));
    }
  };

  const handleFileChange = (docType, file) => {
    if (!file) {
      setDocs((prev) => ({ ...prev, [docType]: null }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(`${file.name} exceeds the 5 MB file limit.`);
      return;
    }
    setDocs((prev) => ({ ...prev, [docType]: file }));
  };

  const handleSubmit = async () => {
    if (!isSupabaseConfigured || !supabase) {
      toast.error('Supabase is not configured. Check your .env.local file.');
      return;
    }

    setSubmitting(true);
    try {
      let createdApp = null;

      if (mode === 'employee' && submittedByUserId) {
        const { data, error } = await supabase
          .from('admission_applications')
          .insert({
            session_id: form.session_id,
            class_id: form.class_id,
            student_name: form.student_name.trim(),
            date_of_birth: form.date_of_birth,
            gender: form.gender,
            blood_group: form.blood_group.trim() || null,
            previous_school: form.previous_school.trim() || null,
            parent_name: form.parent_name.trim(),
            parent_phone: form.parent_phone.trim(),
            parent_email: form.parent_email.trim() || null,
            address: form.address.trim(),
            status: 'pending',
            submitted_by: submittedByUserId,
            submission_source: 'employee',
          })
          .select('id, application_number, status, created_at')
          .single();

        if (error) throw error;
        createdApp = data;

        // Upload documents directly to private bucket under <employee_uid>/
        for (const [docType, file] of Object.entries(docs)) {
          if (!file) continue;
          const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
          const storagePath = `${submittedByUserId}/${createdApp.id}/${crypto.randomUUID()}-${safeName}`;
          const { error: upErr } = await supabase.storage
            .from('admission-documents')
            .upload(storagePath, file, { contentType: file.type, upsert: false });

          if (!upErr) {
            await supabase.from('admission_documents').insert({
              application_id: createdApp.id,
              document_type: docType,
              file_name: safeName,
              storage_path: storagePath,
              mime_type: file.type,
              file_size: file.size,
              uploaded_by: submittedByUserId,
            });
          }
        }
      } else {
        // Public Applicant submission via SECURITY DEFINER RPC
        const { data, error } = await supabase.rpc('public_submit_application', {
          p_session_id: form.session_id,
          p_class_id: form.class_id,
          p_student_name: form.student_name.trim(),
          p_date_of_birth: form.date_of_birth,
          p_gender: form.gender,
          p_blood_group: form.blood_group.trim() || null,
          p_previous_school: form.previous_school.trim() || null,
          p_parent_name: form.parent_name.trim(),
          p_parent_phone: form.parent_phone.trim(),
          p_parent_email: form.parent_email.trim() || null,
          p_address: form.address.trim(),
        });

        if (error) throw error;
        createdApp = data;

        // Upload any selected documents via public-upload-document Edge Function
        for (const [docType, file] of Object.entries(docs)) {
          if (!file) continue;
          const fd = new FormData();
          fd.append('application_number', createdApp.application_number);
          fd.append('date_of_birth', form.date_of_birth);
          fd.append('document_type', docType);
          fd.append('file', file);
          await supabase.functions.invoke('public-upload-document', { body: fd });
        }
      }

      setSubmittedResult(createdApp);
      toast.success(`Application submitted! Number: ${createdApp.application_number}`);
      if (onSubmitted) onSubmitted(createdApp);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  if (!admissionsOpen && mode === 'public') {
    return (
      <div className="card p-8 text-center">
        <h2 className="text-xl font-bold text-[#142B4A]">Admissions Currently Closed</h2>
        <p className="mt-2 text-sm text-slate-600">
          Online applications are not open at this time. Please check back later or contact the
          school office.
        </p>
      </div>
    );
  }

  if (submittedResult) {
    return (
      <div className="card animate-fade-in p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h2 className="mt-4 text-2xl font-extrabold text-[#142B4A]">
          Application Submitted Successfully!
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Save your unique Application Number below to track your admission status.
        </p>

        <div className="mx-auto mt-6 flex max-w-sm items-center justify-between rounded-xl border border-slate-200 bg-[#F3F6FA] px-5 py-4">
          <div className="text-left">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Application Number
            </p>
            <p className="text-xl font-extrabold text-[#142B4A]">
              {submittedResult.application_number}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(submittedResult.application_number);
              toast.success('Application number copied!');
            }}
            className="btn-outline px-3 py-2 text-xs"
          >
            <Copy className="h-4 w-4" />
            Copy
          </button>
        </div>

        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          {mode === 'public' && (
            <Link to="/track" className="btn-primary">
              Track Application Status
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              setSubmittedResult(null);
              setForm({
                ...INITIAL_FORM,
                session_id: sessions[0]?.id || '',
                class_id: classes[0]?.id || '',
              });
              setDocs({
                'Birth Certificate': null,
                'Passport Photo': null,
                'Previous Marksheet': null,
              });
              setStep(1);
            }}
            className="btn-outline"
          >
            Submit Another Application
          </button>
        </div>
      </div>
    );
  }

  const selectedSessionName = sessions.find((s) => s.id === form.session_id)?.name || '—';
  const selectedClassName = classes.find((c) => c.id === form.class_id)?.name || '—';

  return (
    <div className="card p-5 sm:p-8">
      {/* Progress Indicator */}
      <div className="mb-8">
        <div className="flex items-center justify-between gap-2 overflow-x-auto pb-2">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isDone = step > s.id;
            const isCurrent = step === s.id;
            return (
              <div key={s.id} className="flex min-w-[78px] flex-1 flex-col items-center text-center">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                    isDone
                      ? 'bg-[#16A6A0] text-white'
                      : isCurrent
                      ? 'bg-[#142B4A] text-white ring-4 ring-[#142B4A]/15'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </div>
                <span
                  className={`mt-1.5 text-[11px] font-semibold ${
                    isCurrent ? 'text-[#142B4A]' : 'text-slate-500'
                  }`}
                >
                  {s.title}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-[#16A6A0] transition-all duration-300"
            style={{ width: `${(step / STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Step 1: Student Information */}
      {step === 1 && (
        <div className="animate-fade-in space-y-4">
          <h2 className="text-lg font-bold text-[#142B4A]">1. Student Information</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-text">Student Full Name *</label>
              <input
                type="text"
                value={form.student_name}
                onChange={(e) => updateField('student_name', e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="input-field"
              />
              {errors.student_name && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.student_name}</p>
              )}
            </div>

            <div>
              <label className="label-text">Date of Birth *</label>
              <input
                type="date"
                value={form.date_of_birth}
                onChange={(e) => updateField('date_of_birth', e.target.value)}
                className="input-field"
              />
              {errors.date_of_birth && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.date_of_birth}</p>
              )}
            </div>

            <div>
              <label className="label-text">Gender *</label>
              <select
                value={form.gender}
                onChange={(e) => updateField('gender', e.target.value)}
                className="input-field"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="label-text">Blood Group (Optional)</label>
              <input
                type="text"
                value={form.blood_group}
                onChange={(e) => updateField('blood_group', e.target.value)}
                placeholder="e.g. O+"
                className="input-field"
              />
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Parent / Guardian Information */}
      {step === 2 && (
        <div className="animate-fade-in space-y-4">
          <h2 className="text-lg font-bold text-[#142B4A]">2. Parent / Guardian Information</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-text">Parent / Guardian Full Name *</label>
              <input
                type="text"
                value={form.parent_name}
                onChange={(e) => updateField('parent_name', e.target.value)}
                placeholder="e.g. Rajesh Sharma"
                className="input-field"
              />
              {errors.parent_name && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.parent_name}</p>
              )}
            </div>

            <div>
              <label className="label-text">Contact Phone *</label>
              <input
                type="tel"
                value={form.parent_phone}
                onChange={(e) => updateField('parent_phone', e.target.value)}
                placeholder="+91-9876543210"
                className="input-field"
              />
              {errors.parent_phone && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.parent_phone}</p>
              )}
            </div>

            <div>
              <label className="label-text">Parent Email (Optional)</label>
              <input
                type="email"
                value={form.parent_email}
                onChange={(e) => updateField('parent_email', e.target.value)}
                placeholder="parent@example.com"
                className="input-field"
              />
              {errors.parent_email && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.parent_email}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Academic Information */}
      {step === 3 && (
        <div className="animate-fade-in space-y-4">
          <h2 className="text-lg font-bold text-[#142B4A]">3. Academic Information</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Academic Session *</label>
              <select
                value={form.session_id}
                onChange={(e) => updateField('session_id', e.target.value)}
                className="input-field"
              >
                <option value="">Select Session</option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              {errors.session_id && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.session_id}</p>
              )}
            </div>

            <div>
              <label className="label-text">Applying for Class *</label>
              <select
                value={form.class_id}
                onChange={(e) => updateField('class_id', e.target.value)}
                className="input-field"
              >
                <option value="">Select Class</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {errors.class_id && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.class_id}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="label-text">Previous School Name (If applicable)</label>
              <input
                type="text"
                value={form.previous_school}
                onChange={(e) => updateField('previous_school', e.target.value)}
                placeholder="e.g. Sunshine Public School"
                className="input-field"
              />
            </div>
          </div>
        </div>
      )}

      {/* Step 4: Address & Document Uploads */}
      {step === 4 && (
        <div className="animate-fade-in space-y-5">
          <h2 className="text-lg font-bold text-[#142B4A]">4. Address &amp; Document Uploads</h2>
          <div>
            <label className="label-text">Residential Address *</label>
            <textarea
              rows={3}
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              placeholder="House No, Street, Locality, City, PIN Code"
              className="input-field"
            />
            {errors.address && (
              <p className="mt-1 text-xs font-medium text-red-600">{errors.address}</p>
            )}
          </div>

          <div>
            <p className="label-text">Supporting Documents (PDF, JPG, PNG — Max 5 MB each)</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {Object.keys(docs).map((docType) => (
                <label
                  key={docType}
                  className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-[#F3F6FA] p-4 text-center transition-colors hover:border-[#2563A6] hover:bg-blue-50/40"
                >
                  <Upload className="h-5 w-5 text-[#2563A6]" />
                  <span className="mt-2 text-xs font-bold text-[#142B4A]">{docType}</span>
                  <span className="mt-1 max-w-full truncate text-[11px] text-slate-500">
                    {docs[docType] ? docs[docType].name : 'Choose file'}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    className="hidden"
                    onChange={(e) => handleFileChange(docType, e.target.files?.[0] || null)}
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Step 5: Final Review */}
      {step === 5 && (
        <div className="animate-fade-in space-y-5">
          <h2 className="text-lg font-bold text-[#142B4A]">5. Final Review Before Submission</h2>
          <div className="rounded-xl border border-slate-200 bg-[#F3F6FA] p-5">
            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Student Name</dt>
                <dd className="font-bold text-[#142B4A]">{form.student_name}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">
                  Date of Birth &amp; Gender
                </dt>
                <dd className="font-semibold text-[#142B4A]">
                  {form.date_of_birth} ({form.gender})
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Parent / Guardian</dt>
                <dd className="font-semibold text-[#142B4A]">{form.parent_name}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Contact Phone</dt>
                <dd className="font-semibold text-[#142B4A]">{form.parent_phone}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Session &amp; Class</dt>
                <dd className="font-semibold text-[#142B4A]">
                  {selectedSessionName} • {selectedClassName}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Address</dt>
                <dd className="font-medium text-slate-700">{form.address}</dd>
              </div>
            </dl>

            <div className="mt-4 border-t border-slate-200 pt-3">
              <p className="text-xs font-semibold uppercase text-slate-500">Attached Documents</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {Object.entries(docs)
                  .filter(([, file]) => Boolean(file))
                  .map(([docType, file]) => (
                    <span
                      key={docType}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#142B4A] ring-1 ring-slate-200"
                    >
                      <FileText className="h-3.5 w-3.5 text-[#16A6A0]" />
                      {docType}: {file.name}
                    </span>
                  ))}
                {Object.values(docs).every((v) => !v) && (
                  <span className="text-xs text-slate-500">No documents attached</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-5">
        <button
          type="button"
          onClick={() => setStep((prev) => Math.max(prev - 1, 1))}
          disabled={step === 1 || submitting}
          className="btn-outline"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </button>

        {step < 5 ? (
          <button type="button" onClick={handleNext} className="btn-primary">
            Next Step
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="btn-accent px-6"
          >
            {submitting ? 'Submitting Application...' : 'Confirm & Submit Application'}
          </button>
        )}
      </div>
    </div>
  );
}
