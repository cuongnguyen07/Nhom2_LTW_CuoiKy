import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from './context';
import { api } from './api';
import { useDebounce, useFetch } from './hooks';
import { Button, EmptyState, Feedback, FormInput, PageTitle, Pagination, RepairCard, StatusBadge, SummaryCard, dateTime, labels, money } from './components';

export function LoginPage() {
  const { login, user } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const requestedPath = location.state?.from;
  const safePath = typeof requestedPath === 'string' && /^\/(repairs(?:\/[^/?#]+)?|dashboard)$/.test(requestedPath) ? requestedPath : null;
  if (user) return <Navigate to={safePath || (user.role === 'landlord' ? '/dashboard' : '/repairs')} replace/>;
  const submit = async event => { event.preventDefault(); setError(''); setBusy(true); try { await login(email, password); } catch (e) { setError(e.message); } finally { setBusy(false); } };
  return <main className="login-page"><section className="login-intro"><p className="brand">⌂ NHÀ TRỌ</p><p className="eyebrow">KẾT NỐI & CHĂM SÓC</p><h1>Mỗi căn phòng,<br/>một nơi an tâm.</h1><p>Gửi yêu cầu sửa chữa, cập nhật tiến độ và quản lý hoạt động nhà trọ trong cùng một không gian.</p><small>Học phần Lập trình Web · Nguyễn Nhật Hoàng</small></section><section className="login-form"><p className="eyebrow">CHÀO MỪNG TRỞ LẠI</p><h2>Đăng nhập</h2><p className="muted">Sử dụng tài khoản chủ trọ hoặc người thuê.</p><form onSubmit={submit}><FormInput id="email" label="Email" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required/><FormInput id="password" label="Mật khẩu" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required/><Feedback error={error}/><Button disabled={busy}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập →'}</Button></form><p className="small muted">Tài khoản mẫu được tạo bằng lệnh seed. Xem README.txt trong bộ mã nguồn.</p></section></main>;
}

export function RepairsPage() {
  const { user } = useAuth();
  const [query, setQuery] = useState(''), [status, setStatus] = useState(''), [page, setPage] = useState(1);
  const term = useDebounce(query.trim());
  const { data, loading, error, refresh } = useFetch(`/maintenance-requests?q=${encodeURIComponent(term)}&status=${status}&page=${page}`);
  return <><PageTitle eyebrow="CHĂM SÓC PHÒNG TRỌ" title="Yêu cầu sửa chữa" description={user.role === 'tenant' ? 'Gửi sự cố và theo dõi từng bước xử lý của chủ trọ.' : 'Tiếp nhận sự cố, cập nhật tiến độ và hỗ trợ người thuê.'}><Button variant="secondary" onClick={refresh}>Làm mới</Button>{user.role === 'tenant' && <Link className="button" to="/repairs/new">+ Gửi yêu cầu</Link>}</PageTitle><section className="toolbar" aria-label="Bộ lọc"><FormInput label="Tìm theo tiêu đề" id="search" type="search" placeholder="Tìm yêu cầu sửa chữa…" maxLength={100} value={query} onChange={e => { setQuery(e.target.value); setPage(1); }}/><div className="field"><label htmlFor="status">Trạng thái</label><select id="status" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}><option value="">Tất cả trạng thái</option>{Object.entries(labels).map(([key, value]) => <option key={key} value={key}>{value}</option>)}</select></div></section><Feedback loading={loading} error={error}/>{data && <>{data.data.length ? <div className="repair-grid">{data.data.map(item => <RepairCard key={item._id} item={item}/>)}</div> : <EmptyState/>}<Pagination {...data.pagination} onChange={setPage}/></>}</>;
}

export function ImageUploader({ images, onChange, onBusy, disabled }) {
  const [error, setError] = useState('');
  const upload = async event => {
    const file = event.target.files[0]; event.target.value = ''; if (!file) return;
    setError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) { setError('Chọn JPG, PNG hoặc WEBP, tối đa 5 MB.'); return; }
    onBusy(true);
    try { const body = new FormData(); body.append('image', file); const r = await api('/uploads', { method: 'POST', body }); onChange([...images, r.data]); }
    catch (e) { setError(e.message); } finally { onBusy(false); }
  };
  return <div className="field"><label htmlFor="image">Ảnh hiện trạng <span className="muted">(không bắt buộc)</span></label><p className="small muted">Tối đa 3 ảnh · JPG, PNG, WEBP · 5 MB mỗi ảnh</p><input id="image" type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled || images.length >= 3} onChange={upload}/><div className="image-list">{images.map((img, i) => <figure key={img.id}><img src={img.url} alt={`Ảnh hiện trạng ${i + 1}`}/><Button variant="secondary" type="button" disabled={disabled} onClick={() => onChange(images.filter(x => x.id !== img.id))}>Bỏ ảnh {i + 1}</Button></figure>)}</div><Feedback error={error}/></div>;
}

export function RepairFormPage() {
  const navigate = useNavigate();
  const { data, loading, error } = useFetch('/rooms');
  const [form, setForm] = useState({ roomId: '', title: '', description: '' });
  const [images, setImages] = useState([]), [uploading, setUploading] = useState(false), [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [errors, setErrors] = useState({});
  const titleRef = useRef(null);
  useEffect(() => { titleRef.current?.focus(); }, []);
  const change = e => setForm(old => ({ ...old, [e.target.name]: e.target.value }));
  const submit = async e => {
    e.preventDefault(); const next = {};
    if (!form.roomId) next.roomId = 'Vui lòng chọn phòng.';
    if (form.title.trim().length < 5) next.title = 'Tiêu đề cần ít nhất 5 ký tự.';
    if (form.description.trim().length < 10) next.description = 'Mô tả cần ít nhất 10 ký tự.';
    setErrors(next); if (Object.keys(next).length) return;
    setBusy(true); setMessage('');
    try { const r = await api('/maintenance-requests', { method: 'POST', body: { ...form, imageIds: images.map(i => i.id) } }); navigate(`/repairs/${r.data._id}`, { replace: true }); }
    catch (err) { setMessage(err.message); } finally { setBusy(false); }
  };
  return <><PageTitle eyebrow="YÊU CẦU MỚI" title="Bạn cần hỗ trợ gì?" description="Mô tả rõ sự cố để chủ trọ chuẩn bị phương án sửa chữa."/><div className="form-layout"><form className="panel form-panel" onSubmit={submit} noValidate><Feedback loading={loading} error={error || message}/><div className="field"><label htmlFor="roomId">Phòng đang thuê</label><select id="roomId" name="roomId" value={form.roomId} onChange={change} aria-invalid={!!errors.roomId} aria-describedby="room-error"><option value="">Chọn phòng</option>{data?.data.map(room => <option key={room._id} value={room._id}>{room.name}</option>)}</select>{errors.roomId && <small id="room-error" className="error-text">{errors.roomId}</small>}</div><FormInput ref={titleRef} id="title" name="title" label="Tiêu đề sự cố" placeholder="Ví dụ: Vòi nước tại bồn rửa bị rò" maxLength={120} value={form.title} onChange={change} error={errors.title}/><FormInput id="description" name="description" label="Mô tả chi tiết" multiline rows={5} maxLength={3000} value={form.description} onChange={change} error={errors.description}/><ImageUploader images={images} onChange={setImages} onBusy={setUploading} disabled={busy || uploading}/><div className="actions"><Button disabled={busy || uploading || loading || !data?.data.length}>{uploading ? 'Đang tải ảnh…' : busy ? 'Đang gửi…' : 'Gửi yêu cầu'}</Button><Link to="/repairs" className="button secondary">Quay lại</Link></div>{data && !data.data.length && <p className="error-text">Bạn chưa có hợp đồng đang hiệu lực. Liên hệ chủ trọ để kiểm tra.</p>}</form><aside className="form-aside"><p className="eyebrow">QUY TRÌNH XỬ LÝ</p><ol><li><strong>Gửi yêu cầu</strong><p>Thông tin và ảnh được chuyển đến chủ trọ.</p></li><li><strong>Đang xử lý</strong><p>Chủ trọ tiếp nhận và cập nhật ghi chú.</p></li><li><strong>Hoàn thành</strong><p>Bạn xem kết quả trong chi tiết yêu cầu.</p></li></ol><p className="small muted">Bạn có thể sửa nội dung hoặc xóa yêu cầu khi yêu cầu còn ở trạng thái Mới.</p></aside></div></>;
}

function EditRepairForm({ item, onSaved, onCancel }) {
  const [title, setTitle] = useState(item.title), [description, setDescription] = useState(item.description), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const submit = async e => { e.preventDefault(); setBusy(true); setError(''); try { await api(`/maintenance-requests/${item._id}`, { method: 'PATCH', body: { title, description } }); onSaved(); } catch (err) { setError(err.message); } finally { setBusy(false); } };
  return <form className="panel" onSubmit={submit}><h2>Sửa nội dung yêu cầu</h2><FormInput id="edit-title" label="Tiêu đề" minLength={5} maxLength={120} required value={title} onChange={e => setTitle(e.target.value)}/><FormInput id="edit-description" multiline rows={5} label="Mô tả" minLength={10} maxLength={3000} required value={description} onChange={e => setDescription(e.target.value)}/><Feedback error={error}/><div className="actions"><Button disabled={busy}>Lưu thay đổi</Button><Button type="button" variant="secondary" onClick={onCancel}>Hủy</Button></div></form>;
}

export function RepairDetailPage() {
  const { id } = useParams(); const { user } = useAuth(); const navigate = useNavigate();
  const { data, loading, error, refresh } = useFetch(`/maintenance-requests/${id}`);
  const [note, setNote] = useState(''), [message, setMessage] = useState(''), [busy, setBusy] = useState(false), [editing, setEditing] = useState(false), [confirmDelete, setConfirmDelete] = useState(false);
  const item = data?.data;
  const update = async event => { event.preventDefault(); setBusy(true); setMessage(''); try { await api(`/maintenance-requests/${id}/status`, { method: 'PATCH', body: { status: item.status === 'pending' ? 'processing' : 'completed', landlordNote: note } }); setNote(''); refresh(); } catch (e) { setMessage(e.message); } finally { setBusy(false); } };
  const remove = async () => { setBusy(true); setMessage(''); try { await api(`/maintenance-requests/${id}`, { method: 'DELETE' }); navigate('/repairs'); } catch (e) { setMessage(e.message); } finally { setBusy(false); } };
  return <><PageTitle eyebrow="CHI TIẾT YÊU CẦU" title={item?.title || 'Thông tin sửa chữa'}><Button variant="secondary" onClick={refresh}>Làm mới</Button><Link className="button secondary" to="/repairs">Danh sách</Link></PageTitle><Feedback loading={loading} error={error || message}/>{item && <div className="form-layout"><div>{editing ? <EditRepairForm item={item} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); refresh(); }}/> : <article className="panel"><div className="card-top"><span className="room-name">{item.roomId?.name} · {item.tenantId?.name}</span><StatusBadge status={item.status}/></div><h2>Mô tả sự cố</h2><p className="description">{item.description}</p><div className="image-list">{item.images.map((src, i) => <a href={src} target="_blank" rel="noreferrer" key={src}><img src={src} alt={`Ảnh sự cố ${i + 1}`}/></a>)}</div>{!item.images.length && <p className="muted small">Yêu cầu không có ảnh đính kèm.</p>}<p className="muted small">Đã gửi lúc {dateTime(item.createdAt)}</p>{item.landlordNote && <><h2>Ghi chú từ chủ trọ</h2><p className="description">{item.landlordNote}</p></>}{user.role === 'tenant' && item.status === 'pending' && <div className="actions"><Button variant="secondary" onClick={() => setEditing(true)}>Sửa nội dung</Button><Button variant="danger" onClick={() => setConfirmDelete(true)}>Xóa yêu cầu</Button></div>}{confirmDelete && <section className="delete-confirm" aria-label="Xác nhận xóa"><p>Xóa yêu cầu này? Thao tác không thể hoàn tác.</p><div className="actions"><Button variant="danger" disabled={busy} onClick={remove}>Xác nhận xóa</Button><Button variant="secondary" onClick={() => setConfirmDelete(false)}>Giữ lại</Button></div></section>}</article>}{user.role === 'landlord' && item.status !== 'completed' && <form className="panel" onSubmit={update}><h2>Cập nhật tiến độ</h2><FormInput id="landlord-note" label="Ghi chú cho người thuê" multiline rows={3} maxLength={1000} value={note} onChange={e => setNote(e.target.value)}/><Button disabled={busy}>{busy ? 'Đang lưu…' : item.status === 'pending' ? 'Tiếp nhận xử lý' : 'Đánh dấu hoàn thành'}</Button></form>}</div><aside className="panel"><h2>Lịch sử xử lý</h2><ol className="timeline">{item.history.map((event, i) => <li key={`${event.at}-${i}`}><strong>{labels[event.status]}</strong><time dateTime={event.at}>{dateTime(event.at)}</time></li>)}</ol></aside></div>}</>;
}

export function RevenueChart({ rows }) {
  return <div className="chart" role="img" aria-label="Biểu đồ doanh thu đã thu theo 12 tháng. Số liệu chi tiết ở bảng bên dưới."><ResponsiveContainer width="100%" height="100%"><BarChart data={rows} margin={{ top: 15, right: 8, left: 0, bottom: 0 }} accessibilityLayer><CartesianGrid strokeDasharray="3 4" vertical={false}/><XAxis dataKey="label" tickLine={false} axisLine={false}/><YAxis width={55} tickFormatter={v => `${v / 1000000}tr`} tickLine={false} axisLine={false}/><Tooltip formatter={value => [money(value), 'Đã thu']}/><Bar isAnimationActive={false} dataKey="amount" fill="#43866c" radius={[5, 5, 0, 0]} maxBarSize={40}/></BarChart></ResponsiveContainer></div>;
}
export function DashboardPage() {
  const [year, setYear] = useState(new Date().getFullYear());
  const { data, loading, error, refresh } = useFetch(`/dashboard?year=${year}`);
  const stats = data?.data;
  const peak = useMemo(() => stats?.monthlyRevenue.reduce((a, b) => b.amount > a.amount ? b : a, { month: 1, amount: 0 }), [stats]);
  return <><PageTitle eyebrow="TỔNG QUAN NHÀ TRỌ" title="Dashboard thống kê" description="Theo dõi tình trạng phòng và dòng tiền đã thu."><label className="year-picker">Năm<select value={year} onChange={e => setYear(Number(e.target.value))}>{Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i).map(y => <option key={y} value={y}>{y}</option>)}</select></label><Button variant="secondary" onClick={refresh}>Làm mới</Button></PageTitle><Feedback loading={loading} error={error}/>{stats && <><section className="summary-grid" aria-label="Chỉ số tổng quan"><SummaryCard label={`Doanh thu đã thu ${year}`} value={money(stats.collectedRevenue)} detail="Tổng hóa đơn đã thanh toán" accent/><SummaryCard label="Tình trạng phòng" value={`${stats.occupiedRooms} / ${stats.totalRooms}`} detail={`${stats.availableRooms} phòng trống · ${stats.maintenanceRooms} bảo trì`}/><SummaryCard label="Tỷ lệ lấp đầy" value={`${stats.occupancyRate}%`} detail="Phòng đang thuê / tổng phòng"/><SummaryCard label="Yêu cầu mới" value={stats.pendingRepairs} detail="Đang chờ chủ trọ tiếp nhận"/></section><section className="panel revenue-panel"><div className="section-heading"><div><p className="eyebrow">DÒNG TIỀN</p><h2>Doanh thu trong 12 tháng</h2></div><span className="small muted">Đơn vị: VNĐ</span></div><RevenueChart rows={stats.monthlyRevenue}/><p className="small muted">{peak.amount > 0 ? `Tháng ${peak.month} có doanh thu cao nhất: ${money(peak.amount)}.` : 'Chưa có hóa đơn đã thanh toán trong năm này.'} Doanh thu tính theo ngày thanh toán, múi giờ Việt Nam.</p><details><summary>Xem bảng số liệu 12 tháng</summary><div className="table-wrap"><table><caption>Doanh thu đã thu năm {year}</caption><thead><tr><th scope="col">Tháng</th><th scope="col">Doanh thu</th></tr></thead><tbody>{stats.monthlyRevenue.map(row => <tr key={row.month}><th scope="row">Tháng {row.month}</th><td>{money(row.amount)}</td></tr>)}</tbody></table></div></details></section><div className="dashboard-note"><p>Yêu cầu sửa chữa cần được tiếp nhận kịp thời để người thuê theo dõi tiến độ.</p><Link className="text-link" to="/repairs">Xem danh sách yêu cầu →</Link></div></>}</>;
}
export function NotFoundPage() { return <><PageTitle eyebrow="404" title="Không tìm thấy trang" description="Đường dẫn này không tồn tại."/><Link className="button" to="/repairs">Về danh sách yêu cầu</Link></>; }

