import axios from 'axios';
import { getAuthToken } from '../utils/authStorage';

const API_BASE = (import.meta.env.VITE_API_URL || '')
  .replace(/\/api\/?$/, '')
  .replace(/\/$/, '');

const apiClient = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const fetchInvoices = (params = {}, signal) =>
  apiClient.get('/api/invoices', { params, signal }).then((res) => res.data);

export const fetchInvoiceById = (id, signal) =>
  apiClient.get(`/api/invoices/${id}`, { signal }).then((res) => res.data);

export const fetchInvoiceIssueOptions = (signal) =>
  apiClient.get('/api/invoices/options', { signal }).then((res) => res.data);

export const createInvoice = (payload) =>
  apiClient.post('/api/invoices', payload).then((res) => res.data);

export const createInvoicesBatch = (payload) =>
  apiClient.post('/api/invoices/batch', payload).then((res) => res.data);

export const markInvoicePaid = (id) =>
  apiClient.patch(`/api/invoices/${id}/pay`).then((res) => res.data);

export const remindInvoice = (id) =>
  apiClient.post(`/api/invoices/${id}/remind`).then((res) => res.data);

export const fetchRevenueStats = (year, signal) =>
  apiClient.get('/api/invoices/stats/revenue', { params: { year }, signal }).then((res) => res.data);

export const bootstrapInvoiceDevData = () =>
  apiClient.post('/api/invoice-dev/bootstrap').then((res) => res.data);

export const downloadInvoicePdf = async (invoice) => {
  const token = getAuthToken();
  const response = await fetch(`${API_BASE}/api/invoices/${invoice._id}/pdf`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || `Không thể xuất PDF (HTTP ${response.status})`);
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const roomNo = invoice.roomId?.roomNumber || 'room';
  link.href = objectUrl;
  link.download = `HD-${invoice.year}${String(invoice.month).padStart(2, '0')}-${roomNo}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
};
