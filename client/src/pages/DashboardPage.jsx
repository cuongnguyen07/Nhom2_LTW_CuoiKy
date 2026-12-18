import { Link } from 'react-router-dom';
import { Building2, ShieldCheck, UserCircle, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user, isLandlord } = useAuth();

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Xin chào, {user?.fullName}!
            </h1>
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {isLandlord && (
          <Link
            to="/tenants"
            className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all"
          >
            <div className="h-11 w-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <Users className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">Quản lý người thuê</h2>
            <p className="text-sm text-slate-600 mt-1">
              Xem danh sách, tìm kiếm theo tên/SĐT/CCCD, thêm mới và cập nhật hồ sơ người thuê.
            </p>
          </Link>
        )}

        <Link
          to="/profile"
          className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all"
        >
          <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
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
