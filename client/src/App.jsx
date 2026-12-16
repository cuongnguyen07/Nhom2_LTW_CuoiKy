import { useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import InvoicesPage from './pages/landlord/InvoicesPage.jsx';
import TenantInvoicesPage from './pages/tenant/TenantInvoicesPage.jsx';
import InvoiceDetailPage from './pages/invoices/InvoiceDetailPage.jsx';
import InvoiceAuthBar from './components/invoices/InvoiceAuthBar.jsx';

const loadStoredUser = () => {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export default function App() {
  const [currentUser, setCurrentUser] = useState(loadStoredUser);

  const defaultRoute =
    currentUser?.role === 'tenant' ? '/tenant/invoices' : '/landlord/invoices';

  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <span className="text-base font-bold text-red-700">
              Quản Lý Nhà Trọ — Phân hệ Hóa đơn
            </span>

            <nav className="flex flex-wrap items-center gap-2" aria-label="Điều hướng hóa đơn">
              <NavLink
                to="/landlord/invoices"
                className={({ isActive }) =>
                  `rounded-lg px-3 py-1.5 text-sm font-semibold ${
                    isActive
                      ? 'bg-red-700 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`
                }
              >
                Chủ trọ: Hóa đơn
              </NavLink>
              <NavLink
                to="/tenant/invoices"
                className={({ isActive }) =>
                  `rounded-lg px-3 py-1.5 text-sm font-semibold ${
                    isActive
                      ? 'bg-red-700 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`
                }
              >
                Người thuê: Hóa đơn
              </NavLink>
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
          <InvoiceAuthBar currentUser={currentUser} onAuthChange={setCurrentUser} />

          <Routes>
            <Route path="/" element={<Navigate to={defaultRoute} replace />} />
            <Route path="/landlord/invoices" element={<InvoicesPage />} />
            <Route path="/tenant/invoices" element={<TenantInvoicesPage />} />
            <Route
              path="/invoices/:id"
              element={<InvoiceDetailPage currentUser={currentUser} />}
            />
            <Route path="*" element={<Navigate to={defaultRoute} replace />} />
          </Routes>
        </main>

        <footer className="border-t border-slate-200 bg-white py-3 text-center text-xs text-slate-500">
          Nhóm 2 Đề 4 — Module Hóa đơn, Thanh toán &amp; Xuất PDF/Email (Bùi Huy Hoàng - B25DCTV022)
        </footer>
      </div>
    </BrowserRouter>
  );
}
