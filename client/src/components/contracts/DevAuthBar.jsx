import { useEffect, useState } from 'react';
import { Database, LogIn, ShieldCheck } from 'lucide-react';
import { devLogin, getDevUsers, seedDemoData } from '../../api/contractApi';
import { setAuthToken } from '../../utils/authStorage';

export default function DevAuthBar({ currentUser, onUserChanged }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    getDevUsers()
      .then((res) => {
        if (active) setUsers(res.data || []);
      })
      .catch(() => {
        if (active) setUsers([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSeed = async () => {
    setLoading(true);
    setMessage('');
    try {
      const res = await seedDemoData();
      const seededUsers = res.data?.users || [];
      setUsers(seededUsers);
      if (!currentUser && seededUsers.length > 0) {
        const landlord = seededUsers.find((u) => u.role === 'landlord') || seededUsers[0];
        const loginRes = await devLogin(landlord._id);
        setAuthToken(loginRes.token);
        sessionStorage.setItem('user', JSON.stringify(loginRes.user));
        localStorage.setItem('user', JSON.stringify(loginRes.user));
        onUserChanged(loginRes.user);
      }
      setMessage('Đã tạo dữ liệu mẫu và sẵn sàng kiểm thử.');
    } catch (err) {
      setMessage(err?.response?.data?.message || 'Không kết nối được backend.');
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchUser = async (userId) => {
    if (!userId) return;
    setLoading(true);
    setMessage('');
    try {
      const res = await devLogin(userId);
      setAuthToken(res.token);
      sessionStorage.setItem('user', JSON.stringify(res.user));
      localStorage.setItem('user', JSON.stringify(res.user));
      onUserChanged(res.user);
    } catch (err) {
      setMessage(err?.response?.data?.message || 'Không thể đăng nhập tài khoản demo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border-b border-indigo-100 bg-indigo-50/70 px-4 py-2.5 text-xs text-slate-700">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-indigo-600" />
          <span className="font-medium text-slate-800">
            Phiên JWT hiện tại:{' '}
            {currentUser ? (
              <span className="text-indigo-700">
                {currentUser.fullName} ({currentUser.role === 'landlord' ? 'Chủ trọ' : 'Người thuê'})
              </span>
            ) : (
              <span className="text-amber-700">Chưa đăng nhập</span>
            )}
          </span>
          {message && <span className="text-emerald-700">· {message}</span>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {users.length === 0 ? (
            <button
              type="button"
              onClick={handleSeed}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Database className="h-3.5 w-3.5" />
              {loading ? 'Đang khởi tạo...' : 'Khởi tạo dữ liệu mẫu & Đăng nhập'}
            </button>
          ) : (
            <>
              <span className="inline-flex items-center gap-1 text-slate-500">
                <LogIn className="h-3.5 w-3.5" />
                Đổi tài khoản demo:
              </span>
              <select
                value={currentUser?._id || ''}
                onChange={(e) => handleSwitchUser(e.target.value)}
                disabled={loading}
                className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                <option value="" disabled>
                  -- Chọn tài khoản --
                </option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.fullName} ({u.role === 'landlord' ? 'Chủ trọ' : 'Người thuê'})
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
