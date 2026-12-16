import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { FileDown } from 'lucide-react';
import useFetch from '../../hooks/useFetch.js';
import { fetchInvoices, downloadInvoicePdf } from '../../api/invoiceApi.js';
import { formatCurrencyVnd, formatInvoiceCode } from '../../utils/invoiceFormat.js';
import InvoiceStatusBadge from '../../components/invoices/InvoiceStatusBadge.jsx';

export default function TenantInvoicesPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [feedback, setFeedback] = useState(null);

  const params = useMemo(() => {
    const query = { limit: 50 };
    if (statusFilter) query.status = statusFilter;
    return query;
  }, [statusFilter]);

  const { data, loading, error } = useFetch(
    (signal) => fetchInvoices(params, signal),
    JSON.stringify(params)
  );
  const invoices = data?.items || [];

  const handleExportPdf = async (inv) => {
    try {
      await downloadInvoicePdf(inv);
      setFeedback({ type: 'success', message: `Đã tải PDF ${formatInvoiceCode(inv)}` });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Hóa đơn tiền phòng của tôi</h1>
          <p className="text-sm text-slate-500">
            Theo dõi hóa đơn hàng tháng, xem chi tiết từng khoản và xuất file PDF.
          </p>
        </div>

        <div>
          <label htmlFor="tenant-status" className="mr-2 text-xs font-semibold text-slate-600">
            Trạng thái:
          </label>
          <select
            id="tenant-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          >
            <option value="">Tất cả</option>
            <option value="Chưa thu">Chưa thu</option>
            <option value="Đã thu">Đã thu</option>
          </select>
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

      {loading && <p className="text-sm text-slate-500">Đang tải hóa đơn...</p>}
      {error && <p className="text-sm font-medium text-red-600">{error}</p>}

      {!loading && !error && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                <th className="px-3 py-2.5">Mã hóa đơn</th>
                <th className="px-3 py-2.5">Phòng</th>
                <th className="px-3 py-2.5">Kỳ thu</th>
                <th className="px-3 py-2.5">Tổng tiền</th>
                <th className="px-3 py-2.5">Trạng thái</th>
                <th className="px-3 py-2.5">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-3 py-6 text-center text-slate-500">
                    Bạn chưa có hóa đơn nào.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv._id} className="border-b border-slate-100">
                    <td className="px-3 py-3 font-semibold text-slate-900">
                      {formatInvoiceCode(inv)}
                    </td>
                    <td className="px-3 py-3">{inv.roomId?.roomNumber || '-'}</td>
                    <td className="px-3 py-3">
                      Tháng {inv.month}/{inv.year}
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-900">
                      {formatCurrencyVnd(inv.totalAmount)}
                    </td>
                    <td className="px-3 py-3">
                      <InvoiceStatusBadge status={inv.status} />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Link
                          to={`/invoices/${inv._id}`}
                          className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Xem chi tiết
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleExportPdf(inv)}
                          className="inline-flex items-center gap-1 rounded-md bg-red-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-800"
                        >
                          <FileDown className="h-3.5 w-3.5" /> Xuất PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
