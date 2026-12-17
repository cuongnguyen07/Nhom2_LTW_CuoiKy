const STATUS_STYLES = {
  active: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20',
  terminated: 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20',
  Trống: 'bg-sky-50 text-sky-700 ring-1 ring-sky-600/20',
  'Đang thuê': 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20',
  'Đang sửa': 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20',
};

const STATUS_LABELS = {
  active: 'Đang hiệu lực',
  terminated: 'Đã kết thúc',
};

export default function ContractStatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700';
  const label = STATUS_LABELS[status] || status;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${style}`}
    >
      {label}
    </span>
  );
}
