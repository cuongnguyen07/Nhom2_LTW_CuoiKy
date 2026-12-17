import { Link } from 'react-router-dom';
import { FileDown, Mail, CheckCircle2 } from 'lucide-react';
import { formatCurrencyVnd, formatInvoiceCode } from '../../utils/invoiceFormat.js';
import InvoiceStatusBadge from './InvoiceStatusBadge.jsx';

export default function InvoiceMobileCard({
  invoice,
  busyId,
  onMarkPaid,
  onRemind,
  onExportPdf,
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:hidden">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-bold text-slate-900">{formatInvoiceCode(invoice)}</p>
          <p className="text-xs text-slate-600">
            Phòng {invoice.roomId?.roomNumber || '-'} • {invoice.tenantId?.fullName || '-'}
          </p>
        </div>
        <InvoiceStatusBadge status={invoice.status} />
      </div>

      <div className="mt-2 flex items-center justify-between text-sm">
        <span className="text-slate-500">
          Kỳ {invoice.month}/{invoice.year}
        </span>
        <strong className="text-slate-900">{formatCurrencyVnd(invoice.totalAmount)}</strong>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <Link
          to={`/invoices/${invoice._id}`}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
        >
          Chi tiết
        </Link>
        {invoice.status === 'Chưa thu' && (
          <>
            <button
              type="button"
              disabled={busyId === invoice._id}
              onClick={() => onMarkPaid(invoice)}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Đã thu
            </button>
            <button
              type="button"
              disabled={busyId === invoice._id}
              onClick={() => onRemind(invoice)}
              className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 disabled:opacity-50"
            >
              <Mail className="h-3.5 w-3.5" /> Nhắc nợ
            </button>
          </>
        )}
        <button
          type="button"
          disabled={busyId === invoice._id}
          onClick={() => onExportPdf(invoice)}
          className="inline-flex items-center gap-1 rounded-md bg-red-700 px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-50"
        >
          <FileDown className="h-3.5 w-3.5" /> PDF
        </button>
      </div>
    </div>
  );
}
