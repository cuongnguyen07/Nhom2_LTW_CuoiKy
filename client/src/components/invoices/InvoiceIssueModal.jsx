import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { createInvoice, fetchInvoiceIssueOptions } from '../../api/invoiceApi.js';

export default function InvoiceIssueModal({ isOpen, onClose, onCreated }) {
  const [options, setOptions] = useState([]);
  const [form, setForm] = useState(() => {
    const d = new Date();
    return {
      roomId: '',
      month: String(d.getMonth() + 1),
      year: String(d.getFullYear()),
    };
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;

    const controller = new AbortController();
    fetchInvoiceIssueOptions(controller.signal)
      .then((res) => setOptions(res.data || []))
      .catch(() => {});

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      controller.abort();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.roomId) {
      setError('Vui lòng chọn phòng cần phát hành hóa đơn');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await createInvoice({
        roomId: form.roomId,
        month: Number(form.month),
        year: Number(form.year),
      });
      onCreated(res.message || 'Phát hành hóa đơn thành công');
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Không thể phát hành hóa đơn');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Phát hành hóa đơn tháng"
    >
      <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Phát hành hóa đơn tháng</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-xs text-slate-500">
          Server sẽ tự động lấy chỉ số điện nước từ module của Vũ Minh Quân và tính tổng tiền.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label htmlFor="issue-room" className="mb-1 block text-sm font-medium text-slate-700">
              Phòng đang thuê
            </label>
            <select
              id="issue-room"
              value={form.roomId}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, roomId: e.target.value }));
                setError('');
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">-- Chọn phòng --</option>
              {options.map((item) => (
                <option key={item._id} value={item.roomId?._id}>
                  {item.roomId?.roomNumber} - {item.tenantId?.fullName}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="issue-month" className="mb-1 block text-sm font-medium text-slate-700">
                Tháng
              </label>
              <input
                id="issue-month"
                type="number"
                min="1"
                max="12"
                value={form.month}
                onChange={(e) => setForm((prev) => ({ ...prev, month: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="issue-year" className="mb-1 block text-sm font-medium text-slate-700">
                Năm
              </label>
              <input
                id="issue-year"
                type="number"
                min="2000"
                value={form.year}
                onChange={(e) => setForm((prev) => ({ ...prev, year: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {error && (
            <p className="text-sm font-medium text-red-600" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
            >
              {submitting ? 'Đang tính & lưu...' : 'Phát hành'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
