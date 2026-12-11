import { useState } from 'react';
import { BrowserRouter, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { Building2, FileSignature, Home } from 'lucide-react';
import DevAuthBar from './components/contracts/DevAuthBar';
import ContractsPage from './pages/landlord/ContractsPage';
import MyRoomContractPage from './pages/tenant/MyRoomContractPage';

const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export default function App() {
  const [currentUser, setCurrentUser] = useState(getStoredUser);

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-indigo-600 text-white shadow-2xs'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <DevAuthBar currentUser={currentUser} onUserChanged={setCurrentUser} />

        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Quản lý Nhà trọ - Nhóm 2</p>
                <p className="text-xs text-slate-500">Module Hợp đồng & Phòng người thuê</p>
              </div>
            </div>

            <nav className="flex flex-wrap items-center gap-2" aria-label="Điều hướng chính">
              <NavLink to="/landlord/contracts" className={navLinkClass}>
                <FileSignature className="h-4 w-4" />
                Chủ trọ: Quản lý Hợp đồng
              </NavLink>
              <NavLink to="/tenant/my-contract" className={navLinkClass}>
                <Home className="h-4 w-4" />
                Người thuê: Phòng & Hợp đồng
              </NavLink>
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8">
          <Routes>
            <Route path="/" element={<Navigate to="/landlord/contracts" replace />} />
            <Route
              path="/landlord/contracts"
              element={<ContractsPage currentUser={currentUser} />}
            />
            <Route
              path="/tenant/my-contract"
              element={<MyRoomContractPage currentUser={currentUser} />}
            />
            <Route
              path="/tenant/rooms/:roomId"
              element={<MyRoomContractPage currentUser={currentUser} />}
            />
            <Route
              path="*"
              element={
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                  <p className="text-lg font-semibold text-slate-900">404 - Không tìm thấy trang</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Đường dẫn không tồn tại trong module Hợp đồng.
                  </p>
                </div>
              }
            />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
