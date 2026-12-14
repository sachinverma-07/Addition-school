import { useState } from 'react';
import { Calendar, Plus, BookOpen } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';

export default function AdminAcademicsTab({ sessions, classes, onRefresh }) {
  const toast = useToast();

  const [sessionForm, setSessionForm] = useState({
    name: '',
    start_date: '',
    end_date: '',
    is_admission_open: true,
  });
  const [savingSession, setSavingSession] = useState(false);

  const [classForm, setClassForm] = useState({
    name: '',
    section: 'A',
    capacity: 40,
    display_order: 10,
  });
  const [savingClass, setSavingClass] = useState(false);

  const handleAddSession = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setSavingSession(true);
    const { error } = await supabase.from('academic_sessions').insert({
      name: sessionForm.name.trim(),
      start_date: sessionForm.start_date,
      end_date: sessionForm.end_date,
      is_admission_open: sessionForm.is_admission_open,
      is_current: false,
    });
    setSavingSession(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Session ${sessionForm.name} added.`);
    setSessionForm({ name: '', start_date: '', end_date: '', is_admission_open: true });
    onRefresh();
  };

  const toggleSessionOpen = async (session) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('academic_sessions')
      .update({ is_admission_open: !session.is_admission_open })
      .eq('id', session.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Updated ${session.name}.`);
    onRefresh();
  };

  const setAsCurrentSession = async (session) => {
    if (!supabase) return;
    await supabase.from('academic_sessions').update({ is_current: false }).neq('id', session.id);
    const { error } = await supabase
      .from('academic_sessions')
      .update({ is_current: true })
      .eq('id', session.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`${session.name} is now the current academic session.`);
    onRefresh();
  };

  const handleAddClass = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setSavingClass(true);
    const { error } = await supabase.from('classes').insert({
      name: classForm.name.trim(),
      section: classForm.section.trim() || null,
      capacity: Number(classForm.capacity) || 40,
      display_order: Number(classForm.display_order) || 0,
      is_active: true,
    });
    setSavingClass(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Class ${classForm.name} added.`);
    setClassForm({ name: '', section: 'A', capacity: 40, display_order: 10 });
    onRefresh();
  };

  const toggleClassActive = async (cls) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('classes')
      .update({ is_active: !cls.is_active })
      .eq('id', cls.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Class ${cls.name} ${cls.is_active ? 'deactivated' : 'activated'}.`);
    onRefresh();
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Academic Sessions */}
      <div className="card p-6">
        <div className="flex items-center gap-2.5">
          <Calendar className="h-5 w-5 text-[#2563A6]" />
          <h3 className="text-base font-extrabold text-[#142B4A]">Academic Sessions</h3>
        </div>

        <form onSubmit={handleAddSession} className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F3F6FA] p-4">
          <div className="col-span-2">
            <label className="label-text">Session Name</label>
            <input
              type="text"
              required
              value={sessionForm.name}
              onChange={(e) => setSessionForm({ ...sessionForm, name: e.target.value })}
              placeholder="e.g. 2027-2028"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Start Date</label>
            <input
              type="date"
              required
              value={sessionForm.start_date}
              onChange={(e) => setSessionForm({ ...sessionForm, start_date: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">End Date</label>
            <input
              type="date"
              required
              value={sessionForm.end_date}
              onChange={(e) => setSessionForm({ ...sessionForm, end_date: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="col-span-2 flex justify-end">
            <button type="submit" disabled={savingSession} className="btn-primary py-2 text-xs">
              <Plus className="h-4 w-4" />
              {savingSession ? 'Saving...' : 'Add Session'}
            </button>
          </div>
        </form>

        <div className="mt-4 divide-y divide-slate-100">
          {sessions.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div>
                <p className="font-bold text-[#142B4A]">
                  {s.name}{' '}
                  {s.is_current && (
                    <span className="ml-1.5 rounded-full bg-[#E8F8F7] px-2 py-0.5 text-[11px] font-bold text-[#118580]">
                      Current
                    </span>
                  )}
                </p>
                <p className="text-xs text-slate-500">
                  {s.start_date} to {s.end_date}
                </p>
              </div>
              <div className="flex gap-2">
                {!s.is_current && (
                  <button
                    type="button"
                    onClick={() => setAsCurrentSession(s)}
                    className="btn-outline px-2.5 py-1 text-xs"
                  >
                    Set Current
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => toggleSessionOpen(s)}
                  className={`btn-outline px-2.5 py-1 text-xs ${
                    s.is_admission_open ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {s.is_admission_open ? 'Admissions Open' : 'Closed'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Classes */}
      <div className="card p-6">
        <div className="flex items-center gap-2.5">
          <BookOpen className="h-5 w-5 text-[#16A6A0]" />
          <h3 className="text-base font-extrabold text-[#142B4A]">Classes &amp; Capacity</h3>
        </div>

        <form onSubmit={handleAddClass} className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-[#F3F6FA] p-4">
          <div className="col-span-3 sm:col-span-1">
            <label className="label-text">Class Name</label>
            <input
              type="text"
              required
              value={classForm.name}
              onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
              placeholder="Grade 11"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Section</label>
            <input
              type="text"
              value={classForm.section}
              onChange={(e) => setClassForm({ ...classForm, section: e.target.value })}
              placeholder="A"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Capacity</label>
            <input
              type="number"
              min={1}
              value={classForm.capacity}
              onChange={(e) => setClassForm({ ...classForm, capacity: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="col-span-3 flex justify-end">
            <button type="submit" disabled={savingClass} className="btn-accent py-2 text-xs">
              <Plus className="h-4 w-4" />
              {savingClass ? 'Saving...' : 'Add Class'}
            </button>
          </div>
        </form>

        <div className="mt-4 max-h-80 divide-y divide-slate-100 overflow-y-auto">
          {classes.map((c) => (
            <div key={c.id} className="flex items-center justify-between py-2.5 text-sm">
              <div>
                <p className="font-bold text-[#142B4A]">
                  {c.name} {c.section ? `(${c.section})` : ''}
                </p>
                <p className="text-xs text-slate-500">Capacity: {c.capacity} seats</p>
              </div>
              <button
                type="button"
                onClick={() => toggleClassActive(c)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  c.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {c.is_active ? 'Active' : 'Inactive'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
