import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  DoorOpen,
  Eye,
  FileSignature,
  Plus,
  Search,
  XCircle,
} from 'lucide-react';
import {
  createContract,
  getAvailableRooms,
  getLandlordContracts,
  getTenantsForContract,
  terminateContract,
} from '../../api/contractApi';
import ContractDetailModal from '../../components/contracts/ContractDetailModal';
import ContractFormModal from '../../components/contracts/ContractFormModal';
import ContractMobileCard from '../../components/contracts/ContractMobileCard';
import ContractStatusBadge from '../../components/contracts/ContractStatusBadge';
import { formatCurrency, formatDate } from '../../utils/format';
import { getAuthToken } from '../../utils/authStorage';

export default function ContractsPage({ currentUser }) {
  const [contracts, setContracts] = useState([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, terminated: 0 });
  const [availableRooms, setAvailableRooms] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [terminatingId, setTerminatingId] = useState(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedContract, setSelectedContract] = useState(null);
  const [confirmTerminateContract, setConfirmTerminateContract] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchContracts = useCallback(async () => {
    if (!getAuthToken()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      if (debouncedSearch) params.search = debouncedSearch;

      const contractsRes = await getLandlordContracts(params);
      const list = contractsRes.data || [];
      setContracts(list);
      setSummary(
        contractsRes.summary || {
          total: list.length,
          active: list.filter((c) => c.status === 'active').length,
          terminated: list.filter((c) => c.status === 'terminated').length,
        }
      );
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err?.response?.data?.message ||
          'Không tải được dữ liệu hợp đồng (hãy kiểm tra quyền Chủ trọ).',
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch]);

  const fetchFormOptions = useCallback(async () => {
    if (!getAuthToken()) return;
    try {
      const [roomsRes, tenantsRes] = await Promise.all([
        getAvailableRooms(),
        getTenantsForContract(),
      ]);
      setAvailableRooms(roomsRes.data || []);
      setTenants(tenantsRes.data || []);
    } catch {
      setAvailableRooms([]);
      setTenants([]);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      await Promise.resolve();
      if (active) {
        await fetchContracts();
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [fetchContracts, currentUser]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      await Promise.resolve();
      if (active) {
        await fetchFormOptions();
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [fetchFormOptions, currentUser]);

  const handleCreateContract = async (payload) => {
    setSubmitting(true);
    try {
      const res = await createContract(payload);
      setIsFormOpen(false);
      setFeedback({ type: 'success', text: res.message || 'Tạo hợp đồng thành công.' });
      await Promise.all([fetchContracts(), fetchFormOptions()]);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmTerminate = async () => {
    if (!confirmTerminateContract) return;
    setTerminatingId(confirmTerminateContract._id);
    try {
      const res = await terminateContract(confirmTerminateContract._id);
      setConfirmTerminateContract(null);
      setFeedback({ type: 'success', text: res.message || 'Đã kết thúc hợp đồng.' });
      await Promise.all([fetchContracts(), fetchFormOptions()]);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể kết thúc hợp đồng.',
      });
    } finally {
      setTerminatingId(null);
    }
  };

  if (currentUser && currentUser.role !== 'landlord') {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        Tài khoản hiện tại có vai trò <strong>Người thuê</strong>. Vui lòng chuyển sang tài khoản{' '}
        <strong>Chủ trọ</strong> hoặc mở mục <strong>Phòng & Hợp đồng của tôi</strong>.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Quản lý Hợp đồng thuê phòng
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Tạo hợp đồng mới, theo dõi hiệu lực và thanh lý hợp đồng (tự động cập nhật trạng thái
            phòng).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsFormOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Tạo hợp đồng mới
        </button>
      </div>

      {feedback && (
        <div
          className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium underline opacity-75 hover:opacity-100"
          >
            Ẩn
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Tổng hợp đồng</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">{summary.total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Đang hiệu lực</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-600">{summary.active}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Đã kết thúc</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-600">{summary.terminated}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Phòng trống sẵn sàng</p>
            <DoorOpen className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-sky-600">{availableRooms.length}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'active', label: 'Đang hiệu lực' },
              { id: 'terminated', label: 'Đã kết thúc' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  statusFilter === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm số phòng, tên, SĐT..."
              className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Đang tải danh sách hợp đồng...</div>
        ) : contracts.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-12 text-center">
            <FileSignature className="h-10 w-10 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">Chưa có hợp đồng nào</p>
            <p className="text-xs text-slate-500">
              Nhấn &ldquo;Tạo hợp đồng mới&rdquo; để gán người thuê vào một phòng đang trống.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-3 p-4 md:hidden">
              {contracts.map((contract) => (
                <ContractMobileCard
                  key={contract._id}
                  contract={contract}
                  onViewDetail={setSelectedContract}
                  onRequestTerminate={setConfirmTerminateContract}
                />
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">Phòng / Dãy trọ</th>
                  <th className="px-4 py-3">Người thuê</th>
                  <th className="px-4 py-3">Thời hạn</th>
                  <th className="px-4 py-3">Giá thuê & Cọc</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {contracts.map((contract) => (
                  <tr key={contract._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">
                        Phòng {contract.roomId?.roomNumber || '—'}
                      </div>
                      <div className="text-xs text-slate-500">
                        {contract.roomId?.boardingHouseId?.name || '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-900">
                        {contract.tenantId?.fullName || '—'}
                      </div>
                      <div className="text-xs text-slate-500">{contract.tenantId?.phone || '—'}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <div>Từ: {formatDate(contract.startDate)}</div>
                      <div>Đến: {formatDate(contract.endDate)}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-indigo-600">
                        {formatCurrency(contract.rentPrice)}/tháng
                      </div>
                      <div className="text-xs text-slate-500">
                        Cọc: {formatCurrency(contract.deposit)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col items-start gap-1">
                        <ContractStatusBadge status={contract.status} />
                        <span className="text-[11px] text-slate-500">
                          Phòng: {contract.roomId?.status || '—'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedContract(contract)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Chi tiết
                        </button>
                        {contract.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => setConfirmTerminateContract(contract)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Kết thúc
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}
      </div>

      <ContractFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        availableRooms={availableRooms}
        tenants={tenants}
        onSubmit={handleCreateContract}
        submitting={submitting}
      />

      <ContractDetailModal
        contract={selectedContract}
        onClose={() => setSelectedContract(null)}
      />

      {confirmTerminateContract && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200">
            <h3 className="text-lg font-semibold text-slate-900">Xác nhận kết thúc hợp đồng?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Bạn chuẩn bị thanh lý hợp đồng của{' '}
              <strong>{confirmTerminateContract.tenantId?.fullName}</strong> tại{' '}
              <strong>Phòng {confirmTerminateContract.roomId?.roomNumber}</strong>. Sau khi kết
              thúc, trạng thái phòng sẽ tự động chuyển về <strong>Trống</strong>.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmTerminateContract(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmTerminate}
                disabled={terminatingId === confirmTerminateContract._id}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {terminatingId === confirmTerminateContract._id
                  ? 'Đang xử lý...'
                  : 'Xác nhận kết thúc'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
