import PDFDocument from 'pdfkit';

const toPdfSafeText = (value) => {
  if (value === null || value === undefined) return '';
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
};

const formatVnd = (amount) => `${Number(amount || 0).toLocaleString('en-US')} VND`;

export const generateInvoicePdfBuffer = (invoice) =>
  new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 48 });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const roomNumber = invoice.roomId?.roomNumber || '';
      const houseName = invoice.roomId?.boardingHouseId?.name || 'Nha tro Nhom 2';
      const houseAddress = invoice.roomId?.boardingHouseId?.address || '';
      const tenantName = invoice.tenantId?.fullName || '';
      const tenantEmail = invoice.tenantId?.email || '';
      const reading = invoice.utilityReadingId;

      doc.fontSize(20).fillColor('#b91c1c').text('HOA DON TIEN PHONG TRO', { align: 'center' });
      doc.moveDown(0.3);
      doc
        .fontSize(11)
        .fillColor('#374151')
        .text(toPdfSafeText(`${houseName}${houseAddress ? ` - ${houseAddress}` : ''}`), {
          align: 'center',
        });

      doc.moveDown(0.8);
      doc.strokeColor('#e5e7eb').lineWidth(1).moveTo(48, doc.y).lineTo(547, doc.y).stroke();
      doc.moveDown(0.8);

      const invoiceCode = `HD-${invoice.year}${String(invoice.month).padStart(2, '0')}-${toPdfSafeText(roomNumber)}`;

      doc.fontSize(11).fillColor('#111827');
      doc.text(`Ma hoa don: ${invoiceCode}`);
      doc.text(`Ky thanh toan: Thang ${invoice.month}/${invoice.year}`);
      doc.text(`Phong: ${toPdfSafeText(roomNumber)}`);
      doc.text(`Nguoi thue: ${toPdfSafeText(tenantName)} (${toPdfSafeText(tenantEmail)})`);
      doc.text(`Trang thai: ${toPdfSafeText(invoice.status)}`);
      if (invoice.paidAt) {
        doc.text(`Ngay thanh toan: ${new Date(invoice.paidAt).toISOString().slice(0, 10)}`);
      }

      doc.moveDown(1);
      doc.fontSize(13).fillColor('#111827').text('CHI TIET CAC KHOAN THU');
      doc.moveDown(0.5);

      const elecDetail = reading
        ? `${reading.oldElectricity} -> ${reading.newElectricity} (${invoice.electricityUsage} kWh)`
        : `${invoice.electricityUsage} kWh`;
      const waterDetail = reading
        ? `${reading.oldWater} -> ${reading.newWater} (${invoice.waterUsage} m3)`
        : `${invoice.waterUsage} m3`;

      const rows = [
        ['1. Tien phong', '1 thang', formatVnd(invoice.roomFee)],
        [`2. Tien dien (${elecDetail})`, `${invoice.electricityUsage} kWh`, formatVnd(invoice.electricityFee)],
        [`3. Tien nuoc (${waterDetail})`, `${invoice.waterUsage} m3`, formatVnd(invoice.waterFee)],
        ['4. Phi dich vu', '1 thang', formatVnd(invoice.serviceFee)],
      ];

      const startX = 48;
      let currentY = doc.y;
      const colWidths = [270, 110, 120];

      doc.rect(startX, currentY, 500, 24).fill('#f3f4f6');
      doc.fillColor('#111827').fontSize(10);
      ['Khoan muc', 'Muc su dung', 'Thanh tien'].forEach((header, idx) => {
        const offsetX = startX + colWidths.slice(0, idx).reduce((a, b) => a + b, 0) + 6;
        doc.text(header, offsetX, currentY + 7, { width: colWidths[idx] - 12 });
      });

      currentY += 26;
      rows.forEach((row) => {
        row.forEach((cell, idx) => {
          const offsetX = startX + colWidths.slice(0, idx).reduce((a, b) => a + b, 0) + 6;
          doc.fillColor('#1f2937').fontSize(10).text(cell, offsetX, currentY + 6, {
            width: colWidths[idx] - 12,
          });
        });
        currentY += 24;
        doc.strokeColor('#e5e7eb').lineWidth(0.5).moveTo(startX, currentY).lineTo(548, currentY).stroke();
      });

      doc.y = currentY + 16;
      doc
        .fontSize(14)
        .fillColor('#b91c1c')
        .text(`TONG CONG THANH TOAN: ${formatVnd(invoice.totalAmount)}`, startX, doc.y, {
          align: 'right',
          width: 500,
        });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
