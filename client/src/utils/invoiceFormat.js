export const formatCurrencyVnd = (amount) =>
  `${Number(amount || 0).toLocaleString('vi-VN')} đ`;

export const formatInvoiceCode = (invoice) => {
  if (!invoice) return '';
  const roomNo = invoice.roomId?.roomNumber || 'PHONG';
  const paddedMonth = String(invoice.month || '').padStart(2, '0');
  return `HD-${invoice.year}${paddedMonth}-${roomNo}`;
};

export const formatDateVn = (dateValue) => {
  if (!dateValue) return 'Chưa thanh toán';
  return new Date(dateValue).toLocaleDateString('vi-VN');
};
