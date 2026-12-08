export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const fail = (status, message) => { throw new HttpError(status, message); };
export const assertRole = (user, role) => { if (user.role !== role) fail(403, 'Bạn không có quyền thực hiện thao tác này.'); };
export const objectId = value => {
  if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value)) fail(400, 'ID không hợp lệ.');
  return value;
};
export const textField = (value, label, min, max) => {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max) fail(400, `${label} phải có từ ${min} đến ${max} ký tự.`);
  return value.trim();
};
export const pageOptions = query => {
  const page = Number(query.page ?? 1), limit = Number(query.limit ?? 8);
  if (!Number.isInteger(page) || page < 1 || page > 10000 || !Number.isInteger(limit) || limit < 1 || limit > 50) fail(400, 'Phân trang không hợp lệ.');
  return { page, limit, skip: (page - 1) * limit };
};
export const validateTransition = (current, next) => {
  if (!['pending', 'processing', 'completed'].includes(next)) fail(400, 'Trạng thái không hợp lệ.');
  if (!({ pending: ['processing'], processing: ['completed'], completed: [] })[current]?.includes(next)) fail(400, 'Chỉ chuyển Mới → Đang xử lý → Xong.');
};
export const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const yearWindow = year => {
  if (!Number.isInteger(year) || year < 2000 || year > 2100) fail(400, 'Năm phải từ 2000 đến 2100.');
  return { start: new Date(`${year}-01-01T00:00:00+07:00`), end: new Date(`${year + 1}-01-01T00:00:00+07:00`) };
};
