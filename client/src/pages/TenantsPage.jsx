import { useCallback, useEffect, useState } from 'react';
import {
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import api from '../services/api';

const EMPTY_FORM = {
  fullName: '',
  email: '',
  phone: '',
  cccd: '',
  password: '',
};

export default function TenantsPage() {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Add / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Detail modal state
  const [detailTenant, setDetailTenant] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const fetchTenants = useCallback(async (keyword = '') => {
    setLoading(true);
    try {
      const { data } = await api.get('/tenants', {
        params: keyword.trim() ? { search: keyword.trim() } : {},
      });
      setTenants(data.tenants || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Không thể tải danh sách người thuê',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTenants();
  }, [fetchTenants]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchTenants(search);
  };

  const openCreateModal = () => {
    setEditingTenant(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (tenant) => {
    setEditingTenant(tenant);
    setForm({
      fullName: tenant.fullName || '',
      email: tenant.email || '',
      phone: tenant.phone || '',
      cccd: tenant.cccd || '',
      password: '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const openDetailModal = async (tenantId) => {
    setLoadingDetail(true);
    setDetailTenant({ loading: true });
    try {
      const { data } = await api.get(`/tenants/${tenantId}`);
      setDetailTenant(data.tenant);
    } catch (err) {
      setDetailTenant(null);
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Không thể tải chi tiết người thuê',
      });
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      if (editingTenant) {
        const payload = {
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          cccd: form.cccd,
        };
        if (form.password.trim()) {
          payload.password = form.password.trim();
        }
        const { data } = await api.put(`/tenants/${editingTenant._id}`, payload);
        setFeedback({ type: 'success', text: data.message || 'Cập nhật người thuê thành công' });
      } else {
        const { data } = await api.post('/tenants', form);
        setFeedback({ type: 'success', text: data.message || 'Thêm người thuê thành công' });
      }
      setFormOpen(false);
      fetchTenants(search);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Thao tác thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (tenant) => {
    if (!window.confirm(`Bạn có chắc muốn xóa người thuê "${tenant.fullName}"?`)) {
      return;
    }

    setFeedback({ type: '', text: '' });
    try {
      const { data } = await api.delete(`/tenants/${tenant._id}`);
      setFeedback({ type: 'success', text: data.message || 'Đã xóa người thuê' });
      fetchTenants(search);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Không thể xóa người thuê',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quản lý người thuê</h1>
          <p className="text-sm text-slate-600 mt-1">
            Danh sách khách thuê, thông tin liên hệ và phòng đang thuê
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Thêm người thuê
        </button>
      </div>

      {feedback.text && (
        <div
          className={`rounded-xl px-4 py-3 text-sm border flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback({ type: '', text: '' })}
            className="text-current opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <form
        onSubmit={handleSearchSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo họ tên, SĐT, CCCD hoặc email..."
            className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Tìm kiếm
          </button>
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                fetchTenants('');
              }}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Xóa lọc
            </button>
          )}
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                <th className="px-5 py-3.5">Người thuê</th>
                <th className="px-5 py-3.5">Số điện thoại</th>
                <th className="px-5 py-3.5">CCCD</th>
                <th className="px-5 py-3.5">Phòng đang thuê</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                    Đang tải danh sách người thuê...
                  </td>
                </tr>
              ) : tenants.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                    Chưa có người thuê nào phù hợp.
                  </td>
                </tr>
              ) : (
                tenants.map((tenant) => (
                  <tr key={tenant._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">{tenant.fullName}</div>
                      <div className="text-xs text-slate-500">{tenant.email}</div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{tenant.phone}</td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {tenant.cccd || <span className="text-slate-400">Chưa cập nhật</span>}
                    </td>
                    <td className="px-5 py-3.5">
                      {tenant.currentRoom ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                          <UserCheck className="h-3.5 w-3.5" />
                          Phòng {tenant.currentRoom.roomNumber}
                          {tenant.currentRoom.boardingHouseId?.name
                            ? ` - ${tenant.currentRoom.boardingHouseId.name}`
                            : ''}
                        </span>
                      ) : (
                        <span className="inline-block rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                          Chưa thuê phòng
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetailModal(tenant._id)}
                          title="Xem chi tiết"
                          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(tenant)}
                          title="Chỉnh sửa"
                          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-amber-600 cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(tenant)}
                          title="Xóa"
                          className="p-2 rounded-lg text-slate-600 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Thêm / Sửa người thuê */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {editingTenant ? 'Cập nhật người thuê' : 'Thêm người thuê mới'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-3.5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Họ và tên</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Số CCCD</label>
                <input
                  type="text"
                  value={form.cccd}
                  onChange={(e) => setForm({ ...form, cccd: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {editingTenant ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu'}
                </label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder={editingTenant ? '••••••••' : 'Mặc định 123456 nếu để trống'}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Đang lưu...' : editingTenant ? 'Cập nhật' : 'Tạo người thuê'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Chi tiết người thuê */}
      {detailTenant && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Chi tiết người thuê</h2>
              <button
                type="button"
                onClick={() => setDetailTenant(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {loadingDetail || detailTenant.loading ? (
              <p className="py-6 text-center text-sm text-slate-500">Đang tải chi tiết...</p>
            ) : (
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3 bg-slate-50 rounded-xl p-4">
                  <div>
                    <span className="text-slate-500 block text-xs">Họ và tên</span>
                    <span className="font-semibold text-slate-900">{detailTenant.fullName}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-xs">Số điện thoại</span>
                    <span className="font-semibold text-slate-900">{detailTenant.phone}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-xs">Email</span>
                    <span className="font-medium text-slate-800">{detailTenant.email}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-xs">Số CCCD</span>
                    <span className="font-medium text-slate-800">
                      {detailTenant.cccd || 'Chưa cập nhật'}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-slate-900 mb-2">Lịch sử hợp đồng thuê</h3>
                  {detailTenant.contracts?.length ? (
                    <div className="space-y-2 max-h-52 overflow-y-auto">
                      {detailTenant.contracts.map((c) => (
                        <div
                          key={c._id}
                          className="rounded-xl border border-slate-200 p-3 flex items-center justify-between"
                        >
                          <div>
                            <p className="font-medium text-slate-900">
                              Phòng {c.roomId?.roomNumber || 'N/A'}
                              {c.roomId?.boardingHouseId?.name
                                ? ` - ${c.roomId.boardingHouseId.name}`
                                : ''}
                            </p>
                            <p className="text-xs text-slate-500">
                              {new Date(c.startDate).toLocaleDateString('vi-VN')} -{' '}
                              {new Date(c.endDate).toLocaleDateString('vi-VN')}
                            </p>
                          </div>
                          <span
                            className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                              c.status === 'active'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {c.status === 'active' ? 'Đang hiệu lực' : 'Đã kết thúc'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-500 text-sm">Chưa có hợp đồng thuê nào.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
