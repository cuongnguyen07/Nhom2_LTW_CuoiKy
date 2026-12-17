import nodemailer from 'nodemailer';

const createMailTransporter = () => {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } = process.env;

  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    return {
      mode: 'smtp',
      transporter: nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT) || 587,
        secure: SMTP_SECURE === 'true',
        auth: {
          user: SMTP_USER,
          pass: SMTP_PASS,
        },
      }),
    };
  }

  return {
    mode: 'preview',
    transporter: nodemailer.createTransport({ jsonTransport: true }),
  };
};

export const sendInvoiceReminderEmail = async ({ invoice }) => {
  const tenantEmail = invoice.tenantId?.email;
  const tenantName = invoice.tenantId?.fullName || 'Quý khách';
  const roomNumber = invoice.roomId?.roomNumber || '';
  const houseName = invoice.roomId?.boardingHouseId?.name || 'Nhà trọ';

  if (!tenantEmail) {
    throw new Error('Không tìm thấy email người thuê để gửi nhắc nợ');
  }

  const { mode, transporter } = createMailTransporter();
  const from = process.env.SMTP_FROM || '"Quản Lý Nhà Trọ" <noreply@nhatro.local>';
  const subject = `[Nhắc thanh toán] Hóa đơn phòng ${roomNumber} - Tháng ${invoice.month}/${invoice.year}`;

  const formatMoney = (val) => `${Number(val || 0).toLocaleString('vi-VN')} đ`;

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937;">
      <h2 style="color: #b91c1c;">Thông báo nhắc thanh toán tiền phòng trọ</h2>
      <p>Xin chào <strong>${tenantName}</strong>,</p>
      <p>Hóa đơn phòng <strong>${roomNumber}</strong> (${houseName}) kỳ tháng <strong>${invoice.month}/${invoice.year}</strong> hiện đang ở trạng thái <strong>${invoice.status}</strong>.</p>
      <ul>
        <li>Tiền phòng: ${formatMoney(invoice.roomFee)}</li>
        <li>Tiền điện (${invoice.electricityUsage} kWh): ${formatMoney(invoice.electricityFee)}</li>
        <li>Tiền nước (${invoice.waterUsage} m³): ${formatMoney(invoice.waterFee)}</li>
        <li>Phí dịch vụ: ${formatMoney(invoice.serviceFee)}</li>
      </ul>
      <p style="font-size: 16px;"><strong>Tổng cần thanh toán: <span style="color: #b91c1c;">${formatMoney(invoice.totalAmount)}</span></strong></p>
      <p>Vui lòng thanh toán đúng hạn. Xin cảm ơn!</p>
    </div>
  `;

  const info = await transporter.sendMail({
    from,
    to: tenantEmail,
    subject,
    html,
  });

  return {
    mode,
    to: tenantEmail,
    messageId: info.messageId,
  };
};
