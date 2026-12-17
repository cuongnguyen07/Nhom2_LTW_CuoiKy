import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Building2,
  DoorOpen,
  FileSignature,
  Home,
  LogOut,
  Receipt,
  UserCircle,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children }) {
  const { user, isLandlord, isTenant, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-slate-200 flex flex-col">
        <div className="p-5 border-b border-slate-200 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <Link to="/" className="font-bold text-slate-900 text-base leading-tight block">
              Quản Lý Nhà Trọ
            </Link>
            <span className="text-xs text-slate-500">Nhóm 2 - LTW</span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          <NavLink to="/" end className={navLinkClass}>
            <Home className="h-4 w-4" />
            Tổng quan
          </NavLink>

          <NavLink to="/rooms" className={navLinkClass}>
            <DoorOpen className="h-4 w-4" />
            Danh sách phòng trống
          </NavLink>

          {isLandlord && (
            <>
              <NavLink to="/tenants" className={navLinkClass}>
                <Users className="h-4 w-4" />
                Quản lý người thuê
              </NavLink>
              <NavLink to="/landlord/contracts" className={navLinkClass}>
                <FileSignature className="h-4 w-4" />
                Quản lý hợp đồng
              </NavLink>
              <NavLink to="/utilities" className={navLinkClass}>
                <Zap className="h-4 w-4" />
                Chỉ số điện – nước
              </NavLink>
              <NavLink to="/landlord/invoices" className={navLinkClass}>
                <Receipt className="h-4 w-4" />
                Quản lý hóa đơn
              </NavLink>
            </>
          )}

          {isTenant && (
            <>
              <NavLink to="/tenant/my-contract" className={navLinkClass}>
                <FileSignature className="h-4 w-4" />
                Hợp đồng & Phòng
              </NavLink>
              <NavLink to="/tenant/invoices" className={navLinkClass}>
                <Receipt className="h-4 w-4" />
                Hóa đơn của tôi
              </NavLink>
            </>
          )}

          <NavLink to="/repairs" className={navLinkClass}>
            <Wrench className="h-4 w-4" />
            Yêu cầu sửa chữa
          </NavLink>

          <NavLink to="/profile" className={navLinkClass}>
            <UserCircle className="h-4 w-4" />
            Thông tin cá nhân
          </NavLink>
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="h-9 w-9 rounded-full bg-indigo-100 text-indigo-700 font-semibold flex items-center justify-center text-sm shrink-0">
              {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">{user?.fullName}</p>
              <span className="inline-block text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {isLandlord ? 'Chủ trọ' : 'Người thuê'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Đăng xuất
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">{children}</main>
    </div>
  );
}
