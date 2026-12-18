import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import TenantsPage from './pages/TenantsPage';
import ContractsPage from './pages/landlord/ContractsPage';
import MyRoomContractPage from './pages/tenant/MyRoomContractPage';
import BulkUtilityPage from './pages/BulkUtilityPage.jsx';
import InvoicesPage from './pages/landlord/InvoicesPage.jsx';
import TenantInvoicesPage from './pages/tenant/TenantInvoicesPage.jsx';
import InvoiceDetailPage from './pages/invoices/InvoiceDetailPage.jsx';
import PublicRoomsPage from './pages/PublicRoomsPage.jsx';
import RoomDetailPage from './pages/RoomDetailPage.jsx';
import RepairsPage from './pages/RepairsPage.jsx';


function ContractsRoute() {
  const { user } = useAuth();
  return <ContractsPage currentUser={user} />;
}

function MyRoomContractRoute() {
  const { user } = useAuth();
  return <MyRoomContractPage currentUser={user} />;
}

function InvoiceDetailRoute() {
  const { user } = useAuth();
  return <InvoiceDetailPage currentUser={user} />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/rooms" element={<PublicRoomsPage />} />
          <Route path="/rooms/:id" element={<RoomDetailPage />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout>
                  <DashboardPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Layout>
                  <ProfilePage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/tenants"
            element={
              <ProtectedRoute roles={['landlord']}>
                <Layout>
                  <TenantsPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/landlord/contracts"
            element={
              <ProtectedRoute roles={['landlord']}>
                <Layout>
                  <ContractsRoute />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/tenant/my-contract"
            element={
              <ProtectedRoute roles={['tenant']}>
                <Layout>
                  <MyRoomContractRoute />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/tenant/rooms/:roomId"
            element={
              <ProtectedRoute roles={['tenant']}>
                <Layout>
                  <MyRoomContractRoute />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/utilities"
            element={
              <ProtectedRoute roles={['landlord']}>
                <Layout>
                  <BulkUtilityPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/landlord/invoices"
            element={
              <ProtectedRoute roles={['landlord']}>
                <Layout>
                  <InvoicesPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/tenant/invoices"
            element={
              <ProtectedRoute roles={['tenant']}>
                <Layout>
                  <TenantInvoicesPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/invoices/:id"
            element={
              <ProtectedRoute>
                <Layout>
                  <InvoiceDetailRoute />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/repairs"
            element={
              <ProtectedRoute>
                <Layout>
                  <RepairsPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
