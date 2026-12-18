import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const STATUS_BADGES = {
  'Mới': 'bg-amber-50 text-amber-700 border-amber-200',
  'Đang xử lý': 'bg-blue-50 text-blue-700 border-blue-200',
  'Xong': 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export default function RepairsPage() {
  const { isLandlord, isTenant } = useAuth();
  const [items, setItems] = useState([]);
  const [myRooms, setMyRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Form modal (create / edit)
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({ roomId: '', title: '', description: '', images: [] });
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Detail modal
  const [detailItem, setDetailItem] = useState(null);

  const fetchRepairs = useCallback(async (qVal = search, stVal = statusFilter) => {
    setLoading(true);
    try {
      const params = { limit: 50 };
      if (qVal.trim()) params.q = qVal.trim();
      if (stVal) params.status = stVal;
      const { data } = await api.get('/maintenance-requests', { params });
      setItems(data.data || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Không thể tải danh sách yêu cầu sửa chữa',
      });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    fetchRepairs();
  }, [fetchRepairs]);

  useEffect(() => {
    if (!isTenant) return;
    api
      .get('/maintenance-requests/my-rooms')
      .then((res) => setMyRooms(res.data.data || []))
      .catch(() => setMyRooms([]));
  }, [isTenant]);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({
      roomId: myRooms[0]?._id || '',
      title: '',
      description: '',
      images: [],
    });
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      roomId: item.roomId?._id || item.roomId || '',
      title: item.title || '',
      description: item.description || '',
      images: item.images || [],
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (form.images.length >= 3) {
      setFormError('Tối đa 3 ảnh đính kèm');
      return;
    }

    setUploading(true);
    setFormError('');
    try {
      const fd = new FormData();
      fd.append('image', file);
      const { data } = await api.post('/maintenance-requests/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, images: [...prev.images, data.data.url] }));
    } catch (err) {
      setFormError(err.response?.data?.message || 'Tải ảnh thất bại');
    } finally {
      setUploading(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      if (editingItem) {
        const { data } = await api.patch(`/maintenance-requests/${editingItem._id}`, {
          title: form.title,
          description: form.description,
        });
        setFeedback({ type: 'success', text: data.message || 'Đã cập nhật yêu cầu' });
      } else {
        const { data } = await api.post('/maintenance-requests', form);
        setFeedback({ type: 'success', text: data.message || 'Đã gửi yêu cầu sửa chữa' });
      }
      setFormOpen(false);
      fetchRepairs();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Không thể lưu yêu cầu');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Xóa yêu cầu "${item.title}"?`)) return;
    try {
      const { data } = await api.delete(`/maintenance-requests/${item._id}`);
      setFeedback({ type: 'success', text: data.message || 'Đã xóa yêu cầu' });
      fetchRepairs();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Không thể xóa yêu cầu',
      });
    }
  };

  const handleAdvanceStatus = async (item, nextStatus) => {
    try {
      const { data } = await api.patch(`/maintenance-requests/${item._id}/status`, {
        status: nextStatus,
      });
      setFeedback({ type: 'success', text: data.message || 'Đã cập nhật trạng thái' });
      setDetailItem((prev) => (prev && prev._id === item._id ? { ...prev, status: nextStatus } : prev));
      fetchRepairs();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Không thể cập nhật trạng thái',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Yêu cầu sửa chữa</h1>
          <p className="text-sm text-slate-600 mt-1">
            {isLandlord
              ? 'Tiếp nhận sự cố từ người thuê và cập nhật tiến độ xử lý'
              : 'Gửi báo hỏng thiết bị trong phòng và theo dõi phản hồi của chủ trọ'}
          </p>
        </div>

        {isTenant && (
          <button
            type="button"
            onClick={openCreateModal}
            disabled={myRooms.length === 0}
            title={myRooms.length === 0 ? 'Bạn cần có hợp đồng hiệu lực để gửi yêu cầu' : ''}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Gửi yêu cầu sửa chữa
          </button>
        )}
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
            className="cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tiêu đề hoặc mô tả sự cố..."
            className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="Mới">Mới</option>
          <option value="Đang xử lý">Đang xử lý</option>
          <option value="Xong">Xong</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          <p className="col-span-full py-10 text-center text-sm text-slate-500">
            Đang tải danh sách yêu cầu...
          </p>
        ) : items.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center">
            <Wrench className="h-8 w-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm text-slate-600">Chưa có yêu cầu sửa chữa nào.</p>
          </div>
        ) : (
          items.map((item) => (
            <article
              key={item._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-medium text-indigo-600">
                      Phòng {item.roomId?.roomNumber || 'N/A'}
                      {item.roomId?.boardingHouseId?.name
                        ? ` · ${item.roomId.boardingHouseId.name}`
                        : ''}
                    </span>
                    <h2 className="text-base font-bold text-slate-900 mt-0.5">{item.title}</h2>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      STATUS_BADGES[item.status] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                <p className="text-sm text-slate-600 mt-2 line-clamp-2">{item.description}</p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500">
                <span>
                  {item.tenantId?.fullName} ·{' '}
                  {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDetailItem(item)}
                    className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                    title="Xem chi tiết"
                  >
                    <Eye className="h-4 w-4" />
                  </button>

                  {isTenant && item.status === 'Mới' && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-amber-600 cursor-pointer"
                        title="Sửa"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        title="Xóa"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}

                  {isLandlord && item.status === 'Mới' && (
                    <button
                      type="button"
                      onClick={() => handleAdvanceStatus(item, 'Đang xử lý')}
                      className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
                    >
                      Tiếp nhận
                    </button>
                  )}

                  {isLandlord && item.status === 'Đang xử lý' && (
                    <button
                      type="button"
                      onClick={() => handleAdvanceStatus(item, 'Xong')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Hoàn thành
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))
        )}
      </div>

      {/* Modal tạo / sửa yêu cầu */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {editingItem ? 'Sửa yêu cầu sửa chữa' : 'Gửi yêu cầu sửa chữa mới'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4">
              {!editingItem && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Phòng đang thuê
                  </label>
                  <select
                    required
                    value={form.roomId}
                    onChange={(e) => setForm({ ...form, roomId: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm"
                  >
                    <option value="">Chọn phòng</option>
                    {myRooms.map((r) => (
                      <option key={r._id} value={r._id}>
                        Phòng {r.roomNumber}
                        {r.boardingHouseId?.name ? ` - ${r.boardingHouseId.name}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Tiêu đề sự cố
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Ví dụ: Vòi nước bồn rửa bị rò rỉ"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Mô tả chi tiết
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  maxLength={3000}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Mô tả vị trí, tình trạng hư hỏng..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              {!editingItem && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Ảnh hiện trạng (tối đa 3 ảnh)
                  </label>
                  <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                    <ImagePlus className="h-4 w-4" />
                    {uploading ? 'Đang tải ảnh...' : 'Chọn ảnh JPG/PNG/WEBP'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploading || form.images.length >= 3}
                      onChange={handleUploadImage}
                      className="hidden"
                    />
                  </label>
                  {form.images.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {form.images.map((url) => (
                        <div key={url} className="relative">
                          <img
                            src={url}
                            alt="Ảnh hiện trạng"
                            className="h-16 w-16 rounded-lg object-cover border border-slate-200"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                images: prev.images.filter((u) => u !== url),
                              }))
                            }
                            className="absolute -top-1.5 -right-1.5 rounded-full bg-rose-600 text-white p-0.5 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploading}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Đang gửi...' : editingItem ? 'Lưu thay đổi' : 'Gửi yêu cầu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal chi tiết yêu cầu */}
      {detailItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-indigo-600">
                  Phòng {detailItem.roomId?.roomNumber || 'N/A'}
                  {detailItem.roomId?.boardingHouseId?.name
                    ? ` · ${detailItem.roomId.boardingHouseId.name}`
                    : ''}
                </span>
                <h2 className="text-lg font-bold text-slate-900">{detailItem.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="text-sm text-slate-700 bg-slate-50 rounded-xl p-4 whitespace-pre-wrap">
              {detailItem.description}
            </div>

            {detailItem.images?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {detailItem.images.map((src) => (
                  <a key={src} href={src} target="_blank" rel="noreferrer">
                    <img
                      src={src}
                      alt="Ảnh sự cố"
                      className="h-24 w-24 rounded-lg object-cover border border-slate-200"
                    />
                  </a>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
              <span>
                Người gửi: {detailItem.tenantId?.fullName} ({detailItem.tenantId?.phone})
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-semibold ${
                  STATUS_BADGES[detailItem.status] || ''
                }`}
              >
                {detailItem.status}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
