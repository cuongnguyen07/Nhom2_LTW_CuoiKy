import { Link } from 'react-router-dom';
export const labels = { pending: 'Mới', processing: 'Đang xử lý', completed: 'Xong' };
export const money = amount => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(amount);
export const dateTime = date => new Date(date).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' });
export function Button({ children, variant = '', ...props }) { return <button className={`button ${variant}`} {...props}>{children}</button>; }
export function Feedback({ error, loading }) {
  if (loading) return <p className="feedback" role="status">Đang tải dữ liệu…</p>;
  if (error) return <p className="feedback error" role="alert">{error}</p>;
  return null;
}
export function FormInput({ label, id, multiline = false, error, ...props }) {
  const Tag = multiline ? 'textarea' : 'input';
  return <div className="field"><label htmlFor={id}>{label}</label><Tag id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...props}/>{error && <small className="error-text" id={`${id}-error`}>{error}</small>}</div>;
}
export function StatusBadge({ status }) { return <span className={`badge ${status}`}>{labels[status] || status}</span>; }
export function PageTitle({ eyebrow, title, description, children }) { return <header className="page-title"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{description && <p className="muted">{description}</p>}</div><div className="actions">{children}</div></header>; }
export function EmptyState({ title = 'Chưa có yêu cầu', text = 'Yêu cầu phù hợp sẽ xuất hiện tại đây.' }) { return <div className="empty"><span aria-hidden="true">⌂</span><h2>{title}</h2><p className="muted">{text}</p></div>; }
export function Pagination({ page, pages, total, onChange }) { return <nav className="pagination" aria-label="Phân trang"><span>{total} yêu cầu · Trang {page}/{pages}</span><div className="actions"><Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>Trước</Button><Button variant="secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>Sau</Button></div></nav>; }
export function RepairCard({ item }) { return <article className="repair-card"><div className="card-top"><span className="room-name">{item.roomId?.name || 'Phòng đã xóa'}</span><StatusBadge status={item.status}/></div><h2><Link to={`/repairs/${item._id}`}>{item.title}</Link></h2><p className="excerpt">{item.description}</p><footer><span>{item.tenantId?.name || 'Người thuê'}</span><time dateTime={item.createdAt}>{dateTime(item.createdAt)}</time></footer></article>; }
export function SummaryCard({ label, value, detail, accent = false }) { return <article className={`summary ${accent ? 'accent' : ''}`}><p>{label}</p><strong>{value}</strong><small>{detail}</small></article>; }
