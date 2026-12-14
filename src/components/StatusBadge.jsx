import { APPLICATION_STATUS_META } from '../lib/permissions';

export default function StatusBadge({ status }) {
  const meta = APPLICATION_STATUS_META[status] || {
    label: status || 'Unknown',
    classes: 'bg-slate-100 text-slate-700 border border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.classes}`}
    >
      {meta.label}
    </span>
  );
}
