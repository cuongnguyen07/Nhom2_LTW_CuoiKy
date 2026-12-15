import { useMemo } from 'react';
import { formatCurrencyVnd } from '../../utils/invoiceFormat.js';

export default function InvoiceRevenueChart({ monthly = [], year }) {
  const maxTotal = useMemo(
    () =>
      Math.max(
        1,
        ...monthly.map((m) => Number(m.collectedRevenue || 0) + Number(m.unpaidDebt || 0))
      ),
    [monthly]
  );

  return (
    <section
      className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
      aria-label={`Biểu đồ doanh thu 12 tháng năm ${year}`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-slate-900">
          Biểu đồ Doanh thu 12 tháng ({year})
        </h2>
        <div className="flex items-center gap-4 text-xs font-semibold">
          <span className="text-emerald-700">■ Đã thu</span>
          <span className="text-amber-600">■ Chưa thu</span>
        </div>
      </div>

      <div className="grid h-52 grid-cols-12 items-end gap-2 border-b border-slate-200 pt-4">
        {monthly.map((item) => {
          const paidPct = Math.round(((item.collectedRevenue || 0) / maxTotal) * 100);
          const unpaidPct = Math.round(((item.unpaidDebt || 0) / maxTotal) * 100);
          const tooltip = `Tháng ${item.month}: Đã thu ${formatCurrencyVnd(item.collectedRevenue)} | Chưa thu ${formatCurrencyVnd(item.unpaidDebt)}`;

          return (
            <div key={item.month} className="flex h-full flex-col items-center justify-end gap-1" title={tooltip}>
              <div className="flex h-40 w-full max-w-8 flex-col justify-end overflow-hidden rounded-t bg-slate-100">
                {unpaidPct > 0 && (
                  <div className="w-full bg-amber-500 transition-all" style={{ height: `${unpaidPct}%` }} />
                )}
                {paidPct > 0 && (
                  <div className="w-full bg-emerald-600 transition-all" style={{ height: `${paidPct}%` }} />
                )}
              </div>
              <span className="text-xs text-slate-600">{item.label}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
