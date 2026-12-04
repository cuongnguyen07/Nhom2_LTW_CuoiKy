/**
 * Định dạng số tiền sang VNĐ.
 */
export const formatCurrency = (value) => {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(num);
};

/**
 * Định dạng ngày theo chuẩn dd/mm/yyyy của Việt Nam.
 */
export const formatDate = (dateValue) => {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

/**
 * Tính số ngày còn lại đến ngày kết thúc hợp đồng.
 */
export const getDaysRemaining = (endDateValue) => {
  if (!endDateValue) return null;
  const end = new Date(endDateValue);
  if (Number.isNaN(end.getTime())) return null;
  const now = new Date();
  const diffMs = end.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
};
