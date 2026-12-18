import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  Calendar,
  Droplets,
  FileText,
  Home,
  Phone,
  ShieldAlert,
  User,
  Zap,
} from 'lucide-react';
import { getContractRoomDetail, getMyContracts } from '../../api/contractApi';
import ContractStatusBadge from '../../components/contracts/ContractStatusBadge';
import { formatCurrency, formatDate, getDaysRemaining } from '../../utils/format';
import { getAuthToken } from '../../utils/authStorage';

export default function MyRoomContractPage({ currentUser }) {
  const { roomId } = useParams();
  const [activeContract, setActiveContract] = useState(null);
  const [room, setRoom] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchMyData = useCallback(async () => {
    if (!getAuthToken()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (roomId) {
        const res = await getContractRoomDetail(roomId);
        setRoom(res.data?.room || null);
        setActiveContract(res.data?.contract || null);
        setHistory([]);
      } else {
        const res = await getMyContracts();
        setActiveContract(res.data?.activeContract || null);
        setRoom(res.data?.room || null);
        setHistory(res.data?.history || []);
      }
    } catch (err) {
      setError({
        status: err?.response?.status,
        message:
          err?.response?.data?.message || 'Không thể tải thông tin phòng và hợp đồng của bạn.',
      });
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      await Promise.resolve();
      if (active) {
        await fetchMyData();
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [fetchMyData, currentUser]);

  if (currentUser && currentUser.role !== 'tenant' && !roomId) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        Trang này dành cho <strong>Người thuê</strong> xem phòng đang ở và hợp đồng của mình. Hãy
        chuyển sang tài khoản <strong>Người thuê</strong> ở thanh phía trên để xem trải nghiệm thực
        tế.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Đang tải thông tin phòng và hợp đồng...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
        <div className="flex items-start gap-3">
          {error.status === 403 ? (
            <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" />
          ) : (
            <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" />
          )}
          <div>
            <h2 className="text-base font-semibold text-rose-900">
              {error.status === 403 ? 'Truy cập bị từ chối (403 Forbidden)' : 'Đã xảy ra lỗi'}
            </h2>
            <p className="mt-1 text-sm text-rose-700">{error.message}</p>
          </div>
        </div>
      </div>
    );
  }

  const house = room?.boardingHouseId;
  const landlord = house?.landlordId;
  const daysRemaining = activeContract ? getDaysRemaining(activeContract.endDate) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Thông tin Phòng & Hợp đồng của tôi
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Theo dõi chi tiết phòng đang thuê, biểu phí điện nước và điều khoản hợp đồng hiệu lực.
        </p>
      </div>

      {!activeContract || !room ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Home className="h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-semibold text-slate-800">
            Bạn chưa có hợp đồng thuê phòng nào đang hiệu lực
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Khi chủ trọ lập hợp đồng gán bạn vào một phòng, toàn bộ thông tin phòng và hợp đồng sẽ
            hiển thị tại đây.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Building2 className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Phòng {room.roomNumber}</h2>
                    <p className="text-sm text-slate-500">{house?.name || 'Dãy trọ'}</p>
                  </div>
                </div>
                <ContractStatusBadge status={room.status} />
              </div>

              <div className="mt-4 space-y-4">
                <p className="text-sm text-slate-600">
                  <strong className="font-medium text-slate-800">Địa chỉ:</strong>{' '}
                  {house?.address || '—'}
                </p>
                {room.description && (
                  <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                    {room.description}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Diện tích</p>
                    <p className="mt-1 text-base font-bold text-slate-900">{room.area} m²</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <div className="flex items-center gap-1 text-xs text-slate-500">
                      <Zap className="h-3.5 w-3.5 text-amber-500" />
                      Giá điện
                    </div>
                    <p className="mt-1 text-base font-bold text-slate-900">
                      {formatCurrency(room.electricityPrice)}/kWh
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <div className="flex items-center gap-1 text-xs text-slate-500">
                      <Droplets className="h-3.5 w-3.5 text-sky-500" />
                      Giá nước
                    </div>
                    <p className="mt-1 text-base font-bold text-slate-900">
                      {formatCurrency(room.waterPrice)}/m³
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Phí dịch vụ</p>
                    <p className="mt-1 text-base font-bold text-slate-900">
                      {formatCurrency(room.serviceFee)}/tháng
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {landlord && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Phone className="h-4 w-4 text-indigo-600" />
                  Thông tin liên hệ Chủ trọ
                </h3>
                <div className="mt-3 flex flex-wrap gap-6 text-sm text-slate-600">
                  <div>
                    Họ tên: <strong className="text-slate-900">{landlord.fullName}</strong>
                  </div>
                  <div>
                    SĐT: <strong className="text-slate-900">{landlord.phone}</strong>
                  </div>
                  <div>
                    Email: <strong className="text-slate-900">{landlord.email}</strong>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2 font-semibold text-slate-900">
                  <FileText className="h-5 w-5 text-indigo-600" />
                  Hợp đồng thuê
                </div>
                <ContractStatusBadge status={activeContract.status} />
              </div>

              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="flex items-center gap-1.5 text-slate-500">
                    <Calendar className="h-4 w-4" />
                    Ngày bắt đầu:
                  </dt>
                  <dd className="font-semibold text-slate-900">
                    {formatDate(activeContract.startDate)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="flex items-center gap-1.5 text-slate-500">
                    <Calendar className="h-4 w-4" />
                    Ngày kết thúc:
                  </dt>
                  <dd className="font-semibold text-slate-900">
                    {formatDate(activeContract.endDate)}
                  </dd>
                </div>
                {daysRemaining !== null && (
                  <div className="rounded-xl bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700">
                    {daysRemaining > 0
                      ? `Còn lại ${daysRemaining} ngày theo thời hạn hợp đồng`
                      : 'Hợp đồng đã đến/quá ngày kết thúc dự kiến'}
                  </div>
                )}
                <div className="flex justify-between gap-2 border-t border-slate-100 pt-3">
                  <dt className="text-slate-500">Giá thuê hàng tháng:</dt>
                  <dd className="font-bold text-indigo-600">
                    {formatCurrency(activeContract.rentPrice)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Tiền đặt cọc:</dt>
                  <dd className="font-semibold text-slate-900">
                    {formatCurrency(activeContract.deposit)}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  <User className="h-3.5 w-3.5" />
                  Người đứng tên hợp đồng
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {activeContract.tenantId?.fullName}
                </p>
                <p className="text-xs text-slate-500">
                  SĐT: {activeContract.tenantId?.phone} · CCCD:{' '}
                  {activeContract.tenantId?.cccd || '—'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900">Lịch sử hợp đồng đã kết thúc</h2>
          <div className="mt-4 divide-y divide-slate-100">
            {history.map((item) => (
              <div
                key={item._id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              >
                <div>
                  <span className="font-semibold text-slate-900">
                    Phòng {item.roomId?.roomNumber || '—'}
                  </span>
                  <span className="mx-2 text-slate-300">|</span>
                  <span className="text-slate-600">
                    {formatDate(item.startDate)} → {formatDate(item.endDate)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-medium text-slate-700">
                    {formatCurrency(item.rentPrice)}/tháng
                  </span>
                  <ContractStatusBadge status={item.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
