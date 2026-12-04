import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const getLandlordContracts = (params = {}) =>
  apiClient.get('/contracts', { params }).then((res) => res.data);

export const getAvailableRooms = () =>
  apiClient.get('/contracts/available-rooms').then((res) => res.data);

export const getTenantsForContract = () =>
  apiClient.get('/contracts/tenants').then((res) => res.data);

export const createContract = (payload) =>
  apiClient.post('/contracts', payload).then((res) => res.data);

export const terminateContract = (contractId) =>
  apiClient.patch(`/contracts/${contractId}/terminate`).then((res) => res.data);

export const getMyContracts = () =>
  apiClient.get('/contracts/my').then((res) => res.data);

export const getContractRoomDetail = (roomId) =>
  apiClient.get(`/contracts/rooms/${roomId}`).then((res) => res.data);

export const getContractById = (contractId) =>
  apiClient.get(`/contracts/${contractId}`).then((res) => res.data);

// Helper dev tạm thời trước khi nhánh feat/auth-tenants được merge
export const seedDemoData = () =>
  apiClient.post('/dev-auth/seed-demo').then((res) => res.data);

export const getDevUsers = () =>
  apiClient.get('/dev-auth/users').then((res) => res.data);

export const devLogin = (userId) =>
  apiClient.post('/dev-auth/login', { userId }).then((res) => res.data);

export default apiClient;
