import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, ThemeProvider, useAuth, useTheme } from './context';
import { Button, Feedback } from './components';
import { DashboardPage, LoginPage, NotFoundPage, RepairDetailPage, RepairFormPage, RepairsPage } from './pages';
import './styles.css';
function ProtectedRoute({ role }) {
  const { user, loading } = useAuth(); const location = useLocation();
  if (loading) return <Feedback loading/>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace/>;
  if (role && user.role !== role) return <main className="forbidden"><h1>403 · Không có quyền truy cập</h1><p>Chức năng này không thuộc vai trò của bạn.</p><a href="/repairs">Về danh sách yêu cầu</a></main>;
  return <Outlet/>;
}
function Layout() {
  const { user, logout } = useAuth(); const { dark, toggle } = useTheme(); const [error, setError] = useState('');
  const exit = async () => { try { await logout(); } catch (e) { setError(e.message); } };
  return <div className="app-shell"><a className="skip-link" href="#main">Chuyển đến nội dung</a><aside className="sidebar"><a className="brand" href="/repairs">⌂ NHÀ TRỌ</a><p className="sidebar-caption">KHÔNG GIAN QUẢN LÝ</p><nav aria-label="Điều hướng chính">{user.role === 'landlord' && <NavLink to="/dashboard"><span aria-hidden="true">▥</span> Tổng quan</NavLink>}<NavLink to="/repairs" end><span aria-hidden="true">⚒</span> Yêu cầu sửa chữa</NavLink>{user.role === 'tenant' && <NavLink to="/repairs/new">+ Gửi yêu cầu</NavLink>}</nav><div className="sidebar-bottom"><p>Hỗ trợ người thuê<br/><strong>Chăm sóc từng căn phòng</strong></p><small>Phần thực hiện: Nguyễn Nhật Hoàng<br/>B25DCTV024</small></div></aside><div className="workspace"><header className="topbar"><div><strong>{user.name}</strong><span className="muted small">{user.role === 'landlord' ? 'Chủ trọ' : 'Người thuê'}</span></div><div className="actions"><Button variant="secondary" onClick={toggle} aria-pressed={dark}>{dark ? 'Giao diện sáng' : 'Giao diện tối'}</Button><Button variant="secondary" onClick={exit}>Đăng xuất</Button></div></header><main id="main" className="main"><Feedback error={error}/><Outlet/></main><footer className="app-footer">Quản lý nhà trọ · Sửa chữa & Thống kê <span>Dữ liệu từ hệ thống của bạn</span></footer></div></div>;
}
function App() { return <Routes><Route path="/login" element={<LoginPage/>}/><Route element={<ProtectedRoute/>}><Route element={<Layout/>}><Route index element={<Navigate to="/repairs" replace/>}/><Route path="repairs" element={<RepairsPage/>}/><Route element={<ProtectedRoute role="tenant"/>}><Route path="repairs/new" element={<RepairFormPage/>}/></Route><Route path="repairs/:id" element={<RepairDetailPage/>}/><Route element={<ProtectedRoute role="landlord"/>}><Route path="dashboard" element={<DashboardPage/>}/></Route><Route path="*" element={<NotFoundPage/>}/></Route></Route></Routes>; }
createRoot(document.getElementById('root')).render(<StrictMode><BrowserRouter><ThemeProvider><AuthProvider><App/></AuthProvider></ThemeProvider></BrowserRouter></StrictMode>);
