import { Building2, Calendar, FileText, User, X } from 'lucide-react';
import ContractStatusBadge from './ContractStatusBadge';
import { formatCurrency, formatDate } from '../../utils/format';

export default function ContractDetailModal({ contract, onClose }) {
  if (!contract) return null;

  const room = contract.roomId;
  const tenant = contract.tenantId;
  const house = room?.boardingHouseId;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl ring-1 ring-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Chi tiết hợp đồng — Phòng {room?.roomNumber || '—'}
              </h2>
              <p className="text-xs text-slate-500">Mã hợp đồng: {contract._id}</p>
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

        <div className="space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <span>Trạng thái hợp đồng:</span>
              <ContractStatusBadge status={contract.status} />
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <span>Trạng thái phòng hiện tại:</span>
              <ContractStatusBadge status={room?.status || '—'} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Building2 className="h-4 w-4 text-indigo-600" />
                Thông tin phòng trọ
              </div>
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Dãy trọ:</dt>
                  <dd className="text-right font-medium text-slate-900">{house?.name || '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Số phòng:</dt>
                  <dd className="font-medium text-slate-900">{room?.roomNumber || '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Diện tích:</dt>
                  <dd className="font-medium text-slate-900">{room?.area ? `${room.area} m²` : '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Địa chỉ:</dt>
                  <dd className="text-right text-slate-700">{house?.address || '—'}</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <User className="h-4 w-4 text-indigo-600" />
                Thông tin người thuê
              </div>
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Họ tên:</dt>
                  <dd className="font-medium text-slate-900">{tenant?.fullName || '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Số điện thoại:</dt>
                  <dd className="font-medium text-slate-900">{tenant?.phone || '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Email:</dt>
                  <dd className="text-right text-slate-700">{tenant?.email || '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">CCCD:</dt>
                  <dd className="font-medium text-slate-900">{tenant?.cccd || 'Chưa cập nhật'}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Calendar className="h-4 w-4 text-indigo-600" />
              Thời hạn & Chi phí hợp đồng
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div className="rounded-lg bg-slate-50 p-2.5">
                <p className="text-xs text-slate-500">Ngày bắt đầu</p>
                <p className="mt-0.5 font-semibold text-slate-900">{formatDate(contract.startDate)}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <p className="text-xs text-slate-500">Ngày kết thúc</p>
                <p className="mt-0.5 font-semibold text-slate-900">{formatDate(contract.endDate)}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <p className="text-xs text-slate-500">Tiền thuê / tháng</p>
                <p className="mt-0.5 font-semibold text-indigo-600">
                  {formatCurrency(contract.rentPrice)}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <p className="text-xs text-slate-500">Tiền đặt cọc</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {formatCurrency(contract.deposit)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
