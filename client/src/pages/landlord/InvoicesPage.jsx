import { useState, useMemo } from 'react';
import useFetch from '../../hooks/useFetch.js';
import useDebounce from '../../hooks/useDebounce.js';
import {
  fetchInvoices,
  fetchRevenueStats,
  createInvoicesBatch,
  markInvoicePaid,
  remindInvoice,
  downloadInvoicePdf,
} from '../../api/invoiceApi.js';
import { formatInvoiceCode } from '../../utils/invoiceFormat.js';
import InvoiceIssueModal from '../../components/invoices/InvoiceIssueModal.jsx';
import InvoiceRevenueChart from '../../components/invoices/InvoiceRevenueChart.jsx';
import InvoiceStatsCards from '../../components/invoices/InvoiceStatsCards.jsx';
import InvoiceFilterBar from '../../components/invoices/InvoiceFilterBar.jsx';
import InvoiceTable from '../../components/invoices/InvoiceTable.jsx';

export default function InvoicesPage() {
  const [defaultPeriod] = useState(() => {
    const d = new Date();
    return { month: d.getMonth() + 1, year: d.getFullYear() };
  });
  const [statusFilter, setStatusFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [yearFilter, setYearFilter] = useState(() => String(new Date().getFullYear()));
  const debouncedYear = useDebounce(yearFilter, 400);

  const [issueOpen, setIssueOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [busyId, setBusyId] = useState('');

  const params = useMemo(() => {
    const query = { limit: 50 };
    if (statusFilter) query.status = statusFilter;
    if (monthFilter) query.month = monthFilter;
    if (debouncedYear) query.year = debouncedYear;
    return query;
  }, [statusFilter, monthFilter, debouncedYear]);

  const queryKey = useMemo(() => JSON.stringify(params), [params]);

  const {
    data: invoiceData,
    loading,
    error,
    refetch,
  } = useFetch((signal) => fetchInvoices(params, signal), queryKey);

  const targetYear = Number(debouncedYear) || defaultPeriod.year;
  const { data: statsData, refetch: refetchStats } = useFetch(
    (signal) => fetchRevenueStats(targetYear, signal),
    String(targetYear)
  );

  const invoices = invoiceData?.items || [];
  const summary = statsData?.summary || {
    totalCollected: 0,
    totalUnpaid: 0,
    totalInvoices: 0,
    totalPaidInvoices: 0,
  };

  const showToast = (type, message) => {
    setFeedback({ type, message });
  };

  const handleBatchIssue = async () => {
    setBusyId('batch');
    try {
      const m = Number(monthFilter || defaultPeriod.month);
      const y = Number(debouncedYear || defaultPeriod.year);
      const res = await createInvoicesBatch({ month: m, year: y });
      showToast('success', res.message);
      refetch();
      refetchStats();
    } catch (err) {
      showToast('error', err.response?.data?.message || err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleMarkPaid = async (inv) => {
    setBusyId(inv._id);
    try {
      const res = await markInvoicePaid(inv._id);
      showToast('success', res.message);
      refetch();
      refetchStats();
    } catch (err) {
      showToast('error', err.response?.data?.message || err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleRemind = async (inv) => {
    setBusyId(inv._id);
    try {
      const res = await remindInvoice(inv._id);
      showToast('success', res.message);
    } catch (err) {
      showToast('error', err.response?.data?.message || err.message);
    } finally {
      setBusyId('');
    }
  };

  const handlePdf = async (inv) => {
    setBusyId(inv._id);
    try {
      await downloadInvoicePdf(inv);
      showToast('success', `Đã tải PDF ${formatInvoiceCode(inv)}`);
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-5">
      <InvoiceStatsCards summary={summary} year={debouncedYear} />

      {statsData?.monthly && (
        <InvoiceRevenueChart monthly={statsData.monthly} year={statsData.year} />
      )}

      {feedback && (
        <div
          role="status"
          className={`rounded-lg px-4 py-2.5 text-sm font-medium ${
            feedback.type === 'error'
              ? 'bg-red-50 text-red-700'
              : 'bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <InvoiceFilterBar
          statusFilter={statusFilter}
          monthFilter={monthFilter}
          yearFilter={yearFilter}
          onStatusChange={setStatusFilter}
          onMonthChange={setMonthFilter}
          onYearChange={setYearFilter}
          onOpenIssue={() => setIssueOpen(true)}
          onBatchIssue={handleBatchIssue}
          batchBusy={busyId === 'batch'}
        />

        {loading && <p className="text-sm text-slate-500">Đang tải danh sách hóa đơn...</p>}
        {error && <p className="text-sm font-medium text-red-600">{error}</p>}

        {!loading && !error && (
          <InvoiceTable
            invoices={invoices}
            busyId={busyId}
            onMarkPaid={handleMarkPaid}
            onRemind={handleRemind}
            onExportPdf={handlePdf}
          />
        )}
      </section>

      <InvoiceIssueModal
        isOpen={issueOpen}
        onClose={() => setIssueOpen(false)}
        onCreated={(msg) => {
          showToast('success', msg);
          refetch();
          refetchStats();
        }}
      />
    </div>
  );
}
