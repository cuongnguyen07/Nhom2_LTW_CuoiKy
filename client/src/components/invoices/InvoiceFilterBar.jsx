import { Plus, Layers } from 'lucide-react';

export default function InvoiceFilterBar({
  statusFilter,
  monthFilter,
  yearFilter,
  onStatusChange,
  onMonthChange,
  onYearChange,
  onOpenIssue,
  onBatchIssue,
  batchBusy,
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="status-filter" className="mb-1 block text-xs font-semibold text-slate-600">
            Trạng thái
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          >
            <option value="">Tất cả</option>
            <option value="Chưa thu">Chưa thu</option>
            <option value="Đã thu">Đã thu</option>
          </select>
        </div>

        <div>
          <label htmlFor="month-filter" className="mb-1 block text-xs font-semibold text-slate-600">
            Tháng
          </label>
          <select
            id="month-filter"
            value={monthFilter}
            onChange={(e) => onMonthChange(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          >
            <option value="">Tất cả</option>
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
              <option key={m} value={String(m)}>
                Tháng {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="year-filter" className="mb-1 block text-xs font-semibold text-slate-600">
            Năm
          </label>
          <input
            id="year-filter"
            type="number"
            value={yearFilter}
            onChange={(e) => onYearChange(e.target.value)}
            className="w-24 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onOpenIssue}
          className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-red-800"
        >
          <Plus className="h-4 w-4" /> Phát hành hóa đơn
        </button>
        <button
          type="button"
          disabled={batchBusy}
          onClick={onBatchIssue}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
        >
          <Layers className="h-4 w-4" /> Phát hành hàng loạt
        </button>
      </div>
    </div>
  );
}
