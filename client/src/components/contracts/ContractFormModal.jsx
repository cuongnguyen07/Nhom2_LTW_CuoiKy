import { useState } from 'react';
import { AlertCircle, FileSignature, X } from 'lucide-react';
import { formatCurrency } from '../../utils/format';

const getDefaultDates = () => {
  const today = new Date();
  const nextYear = new Date(today);
  nextYear.setFullYear(today.getFullYear() + 1);
  return {
    startDate: today.toISOString().split('T')[0],
    endDate: nextYear.toISOString().split('T')[0],
  };
};

function ContractFormContent({
  onClose,
  availableRooms,
  tenants,
  onSubmit,
  submitting,
}) {
  const defaults = getDefaultDates();
  const firstRoom = availableRooms[0];
  const [form, setForm] = useState({
    roomId: firstRoom?._id || '',
    tenantId: tenants[0]?._id || '',
    startDate: defaults.startDate,
    endDate: defaults.endDate,
    rentPrice: firstRoom ? String(firstRoom.price) : '',
    deposit: firstRoom ? String(firstRoom.price) : '',
  });
  const [error, setError] = useState('');

  const selectedRoom = availableRooms.find((r) => r._id === form.roomId);

  const handleRoomChange = (roomId) => {
    const room = availableRooms.find((r) => r._id === roomId);
    setForm((prev) => ({
      ...prev,
      roomId,
      rentPrice: room ? String(room.price) : prev.rentPrice,
      deposit: room ? String(room.price) : prev.deposit,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.roomId) {
      setError('Vui lòng chọn phòng trống để lập hợp đồng.');
      return;
    }
    if (!form.tenantId) {
      setError('Vui lòng chọn người thuê.');
      return;
    }
    if (!form.startDate || !form.endDate) {
      setError('Vui lòng chọn đầy đủ ngày bắt đầu và ngày kết thúc.');
      return;
    }
    if (new Date(form.endDate) <= new Date(form.startDate)) {
      setError('Ngày kết thúc hợp đồng phải sau ngày bắt đầu.');
      return;
    }
    if (Number(form.deposit) < 0 || Number(form.rentPrice) < 0) {
      setError('Giá thuê và tiền cọc không được âm.');
      return;
    }

    try {
      await onSubmit({
        roomId: form.roomId,
        tenantId: form.tenantId,
        startDate: form.startDate,
        endDate: form.endDate,
        deposit: Number(form.deposit),
        rentPrice: Number(form.rentPrice),
      });
    } catch (err) {
      setError(
        err?.response?.data?.message || err?.message || 'Không thể tạo hợp đồng, vui lòng thử lại.'
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-xl ring-1 ring-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <FileSignature className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Tạo hợp đồng thuê phòng</h2>
              <p className="text-xs text-slate-500">
                Phòng được chọn sẽ tự động chuyển sang trạng thái Đang thuê
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Phòng trống <span className="text-rose-500">*</span>
            </label>
            {availableRooms.length === 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Hiện không còn phòng nào ở trạng thái Trống để tạo hợp đồng mới.
              </div>
            ) : (
              <select
                value={form.roomId}
                onChange={(e) => handleRoomChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              >
                {availableRooms.map((room) => (
                  <option key={room._id} value={room._id}>
                    Phòng {room.roomNumber} — {room.boardingHouseId?.name || 'Dãy trọ'} (
                    {room.area}m² - {formatCurrency(room.price)}/tháng)
                  </option>
                ))}
              </select>
            )}
            {selectedRoom && (
              <p className="mt-1.5 text-xs text-slate-500">
                Địa chỉ: {selectedRoom.boardingHouseId?.address || '—'} · Điện{' '}
                {formatCurrency(selectedRoom.electricityPrice)}/kWh · Nước{' '}
                {formatCurrency(selectedRoom.waterPrice)}/m³ · Dịch vụ{' '}
                {formatCurrency(selectedRoom.serviceFee)}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Người thuê <span className="text-rose-500">*</span>
            </label>
            {tenants.length === 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Chưa có tài khoản người thuê nào trong hệ thống.
              </div>
            ) : (
              <select
                value={form.tenantId}
                onChange={(e) => setForm((prev) => ({ ...prev, tenantId: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              >
                {tenants.map((tenant) => (
                  <option key={tenant._id} value={tenant._id}>
                    {tenant.fullName} — SĐT: {tenant.phone}
                    {tenant.cccd ? ` (CCCD: ${tenant.cccd})` : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Ngày bắt đầu <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((prev) => ({ ...prev, startDate: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Ngày kết thúc <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm((prev) => ({ ...prev, endDate: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Giá thuê / tháng (VNĐ) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                step="50000"
                value={form.rentPrice}
                onChange={(e) => setForm((prev) => ({ ...prev, rentPrice: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Tiền đặt cọc (VNĐ) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                step="50000"
                value={form.deposit}
                onChange={(e) => setForm((prev) => ({ ...prev, deposit: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || availableRooms.length === 0 || tenants.length === 0}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? 'Đang tạo...' : 'Xác nhận tạo hợp đồng'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ContractFormModal(props) {
  if (!props.isOpen) return null;
  return <ContractFormContent key="open-contract-form" {...props} />;
}
