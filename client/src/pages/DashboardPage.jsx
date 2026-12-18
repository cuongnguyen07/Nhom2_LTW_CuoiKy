import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  FileSignature,
  Receipt,
  RefreshCw,
  ShieldCheck,
  UserCircle,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const formatCurrency = (amount) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount || 0);

export default function DashboardPage() {
  const { user, isLandlord } = useAuth();
  const [year, setYear] = useState(new Date().getFullYear());
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    if (!isLandlord) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/dashboard', { params: { year } });
      setStats(data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể tải dữ liệu thống kê');
    } finally {
      setLoading(false);
    }
  }, [isLandlord, year]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const maxMonthlyRevenue = useMemo(() => {
    if (!stats?.monthlyRevenue?.length) return 1;
    return Math.max(1, ...stats.monthlyRevenue.map((m) => m.amount));
  }, [stats]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Xin chào, {user?.fullName}!</h1>
            <p className="text-sm text-slate-600 mt-1">
              Bạn đang đăng nhập với vai trò{' '}
              <span className="font-semibold text-indigo-600">
                {isLandlord ? 'Chủ trọ (Landlord)' : 'Người thuê (Tenant)'}
              </span>
              .
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-sm font-medium">
            <ShieldCheck className="h-4 w-4" />
            Phiên đăng nhập hợp lệ
          </div>
        </div>
      </div>

      {isLandlord && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">Thống kê hoạt động nhà trọ</h2>
            <div className="flex items-center gap-2">
              <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700"
              >
                {Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i).map((y) => (
                  <option key={y} value={y}>
                    Năm {y}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={fetchDashboard}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Làm mới
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {stats && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5">
                  <p className="text-xs font-semibold uppercase text-indigo-700">
                    Doanh thu đã thu {stats.year}
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {formatCurrency(stats.collectedRevenue)}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">Tổng hóa đơn đã thanh toán</p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold uppercase text-slate-500">Tình trạng phòng</p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {stats.occupiedRooms} / {stats.totalRooms}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {stats.availableRooms} trống · {stats.maintenanceRooms} đang sửa
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold uppercase text-slate-500">Tỷ lệ lấp đầy</p>
                  <p className="mt-2 text-2xl font-bold text-emerald-600">{stats.occupancyRate}%</p>
                  <p className="mt-1 text-xs text-slate-600">Phòng đang thuê / tổng phòng</p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Yêu cầu sửa chữa mới
                  </p>
                  <p className="mt-2 text-2xl font-bold text-amber-600">{stats.pendingRepairs}</p>
                  <p className="mt-1 text-xs text-slate-600">Đang chờ chủ trọ tiếp nhận</p>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-slate-900">
                    Doanh thu theo tháng ({stats.year})
                  </h3>
                  <span className="text-xs text-slate-500">Đơn vị: VNĐ</span>
                </div>
                <div className="grid grid-cols-12 gap-2 items-end h-44 pt-4 border-b border-slate-100">
                  {stats.monthlyRevenue.map((item) => {
                    const heightPct = item.amount
                      ? Math.max(8, Math.round((item.amount / maxMonthlyRevenue) * 100))
                      : 0;
                    return (
                      <div
                        key={item.month}
                        className="flex flex-col items-center justify-end h-full gap-1.5"
                        title={`${item.label}: ${formatCurrency(item.amount)}`}
                      >
                        <div className="w-full flex items-end justify-center flex-1">
                          <div
                            className="w-full max-w-8 rounded-t-md bg-indigo-500 transition-all"
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-slate-600">{item.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {isLandlord ? (
          <>
            <Link
              to="/tenants"
              className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <div className="h-11 w-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                <Users className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">Quản lý người thuê</h2>
              <p className="text-sm text-slate-600 mt-1">
                Tìm kiếm, thêm mới, cập nhật và theo dõi phòng đang thuê.
              </p>
            </Link>

            <Link
              to="/landlord/contracts"
              className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <div className="h-11 w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                <FileSignature className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">Quản lý hợp đồng</h2>
              <p className="text-sm text-slate-600 mt-1">
                Tạo hợp đồng thuê phòng, xem chi tiết và thanh lý hợp đồng.
              </p>
            </Link>

            <Link
              to="/utilities"
              className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                <Zap className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">Chỉ số điện – nước</h2>
              <p className="text-sm text-slate-600 mt-1">
                Ghi nhận chỉ số điện nước hàng tháng cho các phòng đang thuê.
              </p>
            </Link>

            <Link
              to="/landlord/invoices"
              className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                <Receipt className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">Quản lý hóa đơn</h2>
              <p className="text-sm text-slate-600 mt-1">
                Phát hành hóa đơn, xuất PDF, xác nhận thu tiền và nhắc nợ email.
              </p>
            </Link>

            <Link
              to="/repairs"
              className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <div className="h-11 w-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
                <Wrench className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">Yêu cầu sửa chữa</h2>
              <p className="text-sm text-slate-600 mt-1">
                Tiếp nhận sự cố từ người thuê và cập nhật trạng thái xử lý.
              </p>
            </Link>
          </>
        ) : (
          <>
            <Link
              to="/tenant/my-contract"
              className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <div className="h-11 w-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                <FileSignature className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">Phòng & Hợp đồng của tôi</h2>
              <p className="text-sm text-slate-600 mt-1">
                Xem thông tin phòng đang thuê, giá dịch vụ và hợp đồng hiện tại.
              </p>
            </Link>

            <Link
              to="/tenant/invoices"
              className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                <Receipt className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">Hóa đơn tiền phòng</h2>
              <p className="text-sm text-slate-600 mt-1">
                Xem hóa đơn hàng tháng, chi tiết điện nước và tải PDF.
              </p>
            </Link>

            <Link
              to="/repairs"
              className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <div className="h-11 w-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
                <Wrench className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">Yêu cầu sửa chữa</h2>
              <p className="text-sm text-slate-600 mt-1">
                Gửi báo hỏng thiết bị trong phòng và theo dõi tiến độ xử lý.
              </p>
            </Link>
          </>
        )}

        <Link
          to="/profile"
          className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all"
        >
          <div className="h-11 w-11 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center mb-4">
            <UserCircle className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">Thông tin cá nhân</h2>
          <p className="text-sm text-slate-600 mt-1">
            Cập nhật họ tên, số điện thoại, số CCCD và đổi mật khẩu tài khoản.
          </p>
        </Link>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="h-11 w-11 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center mb-4">
            <Building2 className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">Thông tin tài khoản</h2>
          <dl className="mt-2 space-y-1 text-sm text-slate-600">
            <div>
              <dt className="inline font-medium text-slate-700">Email: </dt>
              <dd className="inline">{user?.email}</dd>
            </div>
            <div>
              <dt className="inline font-medium text-slate-700">SĐT: </dt>
              <dd className="inline">{user?.phone}</dd>
            </div>
            <div>
              <dt className="inline font-medium text-slate-700">CCCD: </dt>
              <dd className="inline">{user?.cccd || 'Chưa cập nhật'}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
