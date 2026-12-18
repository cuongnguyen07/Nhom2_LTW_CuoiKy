import { Calendar, Eye, User, XCircle } from 'lucide-react';
import ContractStatusBadge from './ContractStatusBadge';
import { formatCurrency, formatDate } from '../../utils/format';

export default function ContractMobileCard({ contract, onViewDetail, onRequestTerminate }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-slate-900">
            Phòng {contract.roomId?.roomNumber || '—'}
          </h3>
          <p className="truncate text-xs text-slate-500">
            {contract.roomId?.boardingHouseId?.name || '—'}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <ContractStatusBadge status={contract.status} />
          <span className="text-[11px] text-slate-500">
            Phòng: {contract.roomId?.status || '—'}
          </span>
        </div>
      </div>

      <div className="mt-3 space-y-2 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="font-medium text-slate-900">
            {contract.tenantId?.fullName || '—'}
          </span>
          <span className="text-slate-400">·</span>
          <span>{contract.tenantId?.phone || '—'}</span>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>
            {formatDate(contract.startDate)} → {formatDate(contract.endDate)}
          </span>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <div className="rounded-lg bg-slate-50 px-3 py-2">
          <p className="text-[11px] text-slate-500">Giá thuê / tháng</p>
          <p className="mt-0.5 text-sm font-semibold text-indigo-600">
            {formatCurrency(contract.rentPrice)}
          </p>
        </div>
        <div className="rounded-lg bg-slate-50 px-3 py-2">
          <p className="text-[11px] text-slate-500">Tiền đặt cọc</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">
            {formatCurrency(contract.deposit)}
          </p>
        </div>
      </div>

      <div className="mt-3.5 flex items-center gap-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => onViewDetail(contract)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Eye className="h-3.5 w-3.5" />
          Chi tiết
        </button>
        {contract.status === 'active' && (
          <button
            type="button"
            onClick={() => onRequestTerminate(contract)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100"
          >
            <XCircle className="h-3.5 w-3.5" />
            Kết thúc
          </button>
        )}
      </div>
    </article>
  );
}
