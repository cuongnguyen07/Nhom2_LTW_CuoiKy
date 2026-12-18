import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { bootstrapInvoiceDevData } from '../../api/invoiceApi.js';
import { clearAuthToken, setAuthToken } from '../../utils/authStorage.js';

export default function InvoiceAuthBar({ currentUser, onAuthChange }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleBootstrap = async (targetRole) => {
    setLoading(true);
    setError('');
    try {
      const res = await bootstrapInvoiceDevData();
      const accounts = res.data?.accounts || [];
      const selected = accounts.find((acc) => acc.role === targetRole);
      if (selected) {
        setAuthToken(selected.token);
        sessionStorage.setItem('user', JSON.stringify(selected.user));
        localStorage.setItem('user', JSON.stringify(selected.user));
        onAuthChange(selected.user);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Không thể tạo token mẫu');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    clearAuthToken();
    onAuthChange(null);
  };

  return (
    <div className="mb-4 rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-slate-700">
          <ShieldCheck className="h-4 w-4 text-red-700" />
          <span>
            Phiên hiện tại:{' '}
            {currentUser ? (
              <strong>
                {currentUser.fullName} ({currentUser.role === 'landlord' ? 'Chủ trọ' : 'Người thuê'})
              </strong>
            ) : (
              <em className="text-slate-500">Chưa đăng nhập</em>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => handleBootstrap('landlord')}
            className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
          >
            Vào Chủ trọ
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleBootstrap('tenantA')}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-900 disabled:opacity-50"
          >
            Vào Người thuê A (P101)
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleBootstrap('tenantB')}
            className="rounded-lg bg-slate-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
          >
            Vào Người thuê B (P102)
          </button>
          {currentUser && (
            <button
              type="button"
              onClick={handleClear}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Đăng xuất
            </button>
          )}
        </div>
      </div>

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
