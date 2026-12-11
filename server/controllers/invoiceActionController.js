import Invoice from '../models/Invoice.js';
import HttpError from '../utils/HttpError.js';
import { populateInvoice, assertInvoiceAccess } from '../services/invoiceAccessService.js';
import { generateInvoicePdfBuffer } from '../services/pdfService.js';
import { sendInvoiceReminderEmail } from '../services/mailService.js';

export const markInvoicePaid = async (req, res, next) => {
  try {
    const invoice = await populateInvoice(Invoice.findById(req.params.id));
    if (!invoice) {
      throw new HttpError('Không tìm thấy hóa đơn', 404);
    }

    assertInvoiceAccess(invoice, req.user);

    if (invoice.status === 'Đã thu') {
      throw new HttpError('Hóa đơn này đã được thanh toán trước đó', 400);
    }

    invoice.status = 'Đã thu';
    invoice.paidAt = new Date();
    await invoice.save();

    res.status(200).json({
      success: true,
      message: 'Đã xác nhận thu tiền hóa đơn',
      data: invoice,
    });
  } catch (error) {
    next(error);
  }
};

export const exportInvoicePdf = async (req, res, next) => {
  try {
    const invoice = await populateInvoice(Invoice.findById(req.params.id));
    if (!invoice) {
      throw new HttpError('Không tìm thấy hóa đơn', 404);
    }

    assertInvoiceAccess(invoice, req.user);

    const pdfBuffer = await generateInvoicePdfBuffer(invoice);
    const roomNo = invoice.roomId?.roomNumber || 'room';
    const fileName = `HD-${invoice.year}${String(invoice.month).padStart(2, '0')}-${roomNo}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.status(200).send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

export const remindInvoice = async (req, res, next) => {
  try {
    const invoice = await populateInvoice(Invoice.findById(req.params.id));
    if (!invoice) {
      throw new HttpError('Không tìm thấy hóa đơn', 404);
    }

    assertInvoiceAccess(invoice, req.user);

    if (invoice.status === 'Đã thu') {
      throw new HttpError('Hóa đơn đã thu tiền, không cần gửi email nhắc nợ', 400);
    }

    const result = await sendInvoiceReminderEmail({ invoice });

    res.status(200).json({
      success: true,
      message: `Đã gửi email nhắc nợ tới ${result.to}`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
