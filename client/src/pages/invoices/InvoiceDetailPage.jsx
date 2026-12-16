import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileDown, CheckCircle2, Mail } from 'lucide-react';
import useFetch from '../../hooks/useFetch.js';
import {
  fetchInvoiceById,
  downloadInvoicePdf,
  markInvoicePaid,
  remindInvoice,
} from '../../api/invoiceApi.js';
import { formatCurrencyVnd, formatDateVn, formatInvoiceCode } from '../../utils/invoiceFormat.js';
import InvoiceStatusBadge from '../../components/invoices/InvoiceStatusBadge.jsx';

export default function InvoiceDetailPage({ currentUser }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);

  const { data: invoice, loading, error, refetch } = useFetch(
    (signal) => fetchInvoiceById(id, signal),
    id
  );

  const handleExportPdf = async () => {
    if (!invoice) return;
    setBusy(true);
    try {
      await downloadInvoicePdf(invoice);
      setFeedback({ type: 'success', message: `Đã tải PDF ${formatInvoiceCode(invoice)}` });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleMarkPaid = async () => {
    if (!invoice) return;
    setBusy(true);
    try {
      const res = await markInvoicePaid(invoice._id);
      setFeedback({ type: 'success', message: res.message });
      refetch();
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleRemind = async () => {
    if (!invoice) return;
    setBusy(true);
    try {
      const res = await remindInvoice(invoice._id);
      setFeedback({ type: 'success', message: res.message });
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || err.message });
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="text-sm text-slate-500">Đang tải chi tiết hóa đơn...</p>
      </section>
    );
  }

  if (error || !invoice) {
    return (
      <section className="rounded-xl border border-red-200 bg-white p-5">
        <h2 className="text-lg font-bold text-red-700">Không thể xem hóa đơn</h2>
        <p className="mt-1 text-sm text-red-600" role="alert">
          {error || 'Không tìm thấy hóa đơn'}
        </p>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mt-4 inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại
        </button>
      </section>
    );
  }

  const reading = invoice.utilityReadingId;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Chi tiết Hóa đơn {formatInvoiceCode(invoice)}
          </h1>
          <p className="text-sm text-slate-500">
            Phòng {invoice.roomId?.roomNumber} • {invoice.roomId?.boardingHouseId?.name || 'Nhà trọ'} • Kỳ {invoice.month}/{invoice.year}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <InvoiceStatusBadge status={invoice.status} />
          <button
            type="button"
            disabled={busy}
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
          >
            <FileDown className="h-4 w-4" /> Xuất hóa đơn PDF
          </button>
          {currentUser?.role === 'landlord' && invoice.status === 'Chưa thu' && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={handleMarkPaid}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" /> Đánh dấu Đã thu
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleRemind}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
              >
                <Mail className="h-4 w-4" /> Nhắc nợ
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            <ArrowLeft className="h-4 w-4" /> Quay lại
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`mb-4 rounded-lg px-4 py-2 text-sm font-medium ${
            feedback.type === 'error'
              ? 'bg-red-50 text-red-700'
              : 'bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="mb-4 grid grid-cols-1 gap-2 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-2">
        <p>
          <strong>Người thuê:</strong> {invoice.tenantId?.fullName} ({invoice.tenantId?.email})
        </p>
        <p>
          <strong>Ngày thanh toán:</strong> {formatDateVn(invoice.paidAt)}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <th className="px-3 py-2.5">Khoản thu</th>
              <th className="px-3 py-2.5">Chỉ số / Mức sử dụng</th>
              <th className="px-3 py-2.5 text-right">Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-slate-100">
              <td className="px-3 py-3 font-medium">1. Tiền thuê phòng</td>
              <td className="px-3 py-3">1 tháng</td>
              <td className="px-3 py-3 text-right font-semibold">{formatCurrencyVnd(invoice.roomFee)}</td>
            </tr>
            <tr className="border-b border-slate-100">
              <td className="px-3 py-3 font-medium">2. Tiền điện</td>
              <td className="px-3 py-3">
                {reading
                  ? `${reading.oldElectricity} → ${reading.newElectricity} (${invoice.electricityUsage} kWh)`
                  : `${invoice.electricityUsage} kWh`}
              </td>
              <td className="px-3 py-3 text-right font-semibold">
                {formatCurrencyVnd(invoice.electricityFee)}
              </td>
            </tr>
            <tr className="border-b border-slate-100">
              <td className="px-3 py-3 font-medium">3. Tiền nước</td>
              <td className="px-3 py-3">
                {reading
                  ? `${reading.oldWater} → ${reading.newWater} (${invoice.waterUsage} m³)`
                  : `${invoice.waterUsage} m³`}
              </td>
              <td className="px-3 py-3 text-right font-semibold">{formatCurrencyVnd(invoice.waterFee)}</td>
            </tr>
            <tr className="border-b border-slate-100">
              <td className="px-3 py-3 font-medium">4. Phí dịch vụ</td>
              <td className="px-3 py-3">1 tháng</td>
              <td className="px-3 py-3 text-right font-semibold">{formatCurrencyVnd(invoice.serviceFee)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-4 text-right text-lg font-bold text-slate-900">
        Tổng cộng:{' '}
        <span className="text-red-700">{formatCurrencyVnd(invoice.totalAmount)}</span>
      </div>
    </section>
  );
}
