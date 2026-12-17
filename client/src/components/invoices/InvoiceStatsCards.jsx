import { formatCurrencyVnd } from '../../utils/invoiceFormat.js';

export default function InvoiceStatsCards({ summary, year }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <p className="text-xs font-medium text-slate-500">Tổng đã thu ({year})</p>
        <p className="mt-1 text-2xl font-bold text-emerald-700">
          {formatCurrencyVnd(summary.totalCollected)}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <p className="text-xs font-medium text-slate-500">Công nợ chưa thu</p>
        <p className="mt-1 text-2xl font-bold text-amber-600">
          {formatCurrencyVnd(summary.totalUnpaid)}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <p className="text-xs font-medium text-slate-500">Tỷ lệ hoàn tất</p>
        <p className="mt-1 text-2xl font-bold text-slate-900">
          {summary.totalPaidInvoices} / {summary.totalInvoices} hóa đơn
        </p>
      </div>
    </div>
  );
}
