import { Link } from 'react-router-dom';
import { FileDown, Mail, CheckCircle2 } from 'lucide-react';
import { formatCurrencyVnd, formatInvoiceCode } from '../../utils/invoiceFormat.js';
import InvoiceStatusBadge from './InvoiceStatusBadge.jsx';
import InvoiceMobileCard from './InvoiceMobileCard.jsx';

export default function InvoiceTable({
  invoices,
  busyId,
  onMarkPaid,
  onRemind,
  onExportPdf,
}) {
  if (invoices.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-slate-500">
        Chưa có hóa đơn nào phù hợp bộ lọc.
      </p>
    );
  }

  return (
    <>
      <div className="space-y-3 sm:hidden">
        {invoices.map((inv) => (
          <InvoiceMobileCard
            key={inv._id}
            invoice={inv}
            busyId={busyId}
            onMarkPaid={onMarkPaid}
            onRemind={onRemind}
            onExportPdf={onExportPdf}
          />
        ))}
      </div>

      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <th className="px-3 py-2.5">Mã HĐ</th>
              <th className="px-3 py-2.5">Phòng</th>
              <th className="px-3 py-2.5">Người thuê</th>
              <th className="px-3 py-2.5">Kỳ</th>
              <th className="px-3 py-2.5">Tổng tiền</th>
              <th className="px-3 py-2.5">Trạng thái</th>
              <th className="px-3 py-2.5">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv._id} className="border-b border-slate-100 hover:bg-slate-50/70">
                <td className="px-3 py-3 font-semibold text-slate-900">
                  {formatInvoiceCode(inv)}
                </td>
                <td className="px-3 py-3">{inv.roomId?.roomNumber || '-'}</td>
                <td className="px-3 py-3">{inv.tenantId?.fullName || '-'}</td>
                <td className="px-3 py-3">
                  {inv.month}/{inv.year}
                </td>
                <td className="px-3 py-3 font-semibold text-slate-900">
                  {formatCurrencyVnd(inv.totalAmount)}
                </td>
                <td className="px-3 py-3">
                  <InvoiceStatusBadge status={inv.status} />
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      to={`/invoices/${inv._id}`}
                      className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Chi tiết
                    </Link>
                    {inv.status === 'Chưa thu' && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === inv._id}
                          onClick={() => onMarkPaid(inv)}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Đã thu
                        </button>
                        <button
                          type="button"
                          disabled={busyId === inv._id}
                          onClick={() => onRemind(inv)}
                          className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                        >
                          <Mail className="h-3.5 w-3.5" /> Nhắc nợ
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      disabled={busyId === inv._id}
                      onClick={() => onExportPdf(inv)}
                      className="inline-flex items-center gap-1 rounded-md bg-red-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                    >
                      <FileDown className="h-3.5 w-3.5" /> PDF
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
