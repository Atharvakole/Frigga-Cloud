export default function StatusBadge({ status }) {
  const styles = {
    HEALTHY: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    DEGRADED: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    DOWN: 'bg-red-50 text-red-700 ring-red-600/20',
    UNKNOWN: 'bg-slate-100 text-slate-600 ring-slate-500/20',
    OPEN: 'bg-red-50 text-red-700 ring-red-600/20',
    RESOLVED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles[status] || 'bg-slate-100 text-slate-700'}`}>
      {status}
    </span>
  );
}
