import mongoose from 'mongoose';
import Invoice from '../models/Invoice.js';
import Room from '../models/Room.js';
import BoardingHouse from '../models/BoardingHouse.js';
import Contract from '../models/Contract.js';
import HttpError from '../utils/HttpError.js';
import { populateInvoice, assertInvoiceAccess } from '../services/invoiceAccessService.js';

export const listInvoices = async (req, res, next) => {
  try {
    const { status, month, year, roomId, page = 1, limit = 10 } = req.query;
    const filter = {};

    if (req.user.role === 'tenant') {
      filter.tenantId = req.user._id;
      if (roomId && mongoose.isValidObjectId(roomId)) {
        filter.roomId = roomId;
      }
    } else {
      const houses = await BoardingHouse.find({ landlordId: req.user._id }).select('_id');
      const rooms = await Room.find({ boardingHouseId: { $in: houses.map((h) => h._id) } }).select('_id');
      const allowedRoomIds = rooms.map((r) => String(r._id));
      if (roomId && mongoose.isValidObjectId(roomId)) {
        if (!allowedRoomIds.includes(String(roomId))) {
          throw new HttpError('Bạn không có quyền truy cập hóa đơn của dãy trọ khác', 403);
        }
        filter.roomId = roomId;
      } else {
        filter.roomId = { $in: rooms.map((r) => r._id) };
      }
    }

    if (status && ['Chưa thu', 'Đã thu'].includes(status)) {
      filter.status = status;
    }
    if (month) filter.month = Number(month);
    if (year) filter.year = Number(year);

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
      populateInvoice(
        Invoice.find(filter).sort({ year: -1, month: -1, createdAt: -1 }).skip(skip).limit(limitNum)
      ),
      Invoice.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum) || 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getInvoiceIssueOptions = async (req, res, next) => {
  try {
    const houses = await BoardingHouse.find({ landlordId: req.user._id }).select('_id');
    const rooms = await Room.find({
      boardingHouseId: { $in: houses.map((h) => h._id) },
      status: 'Đang thuê',
    }).select('_id');

    const contracts = await Contract.find({
      roomId: { $in: rooms.map((r) => r._id) },
      status: 'active',
    })
      .populate('roomId', 'roomNumber price')
      .populate('tenantId', 'fullName email');

    res.status(200).json({
      success: true,
      data: contracts,
    });
  } catch (error) {
    next(error);
  }
};

export const getInvoiceById = async (req, res, next) => {
  try {
    const invoice = await populateInvoice(Invoice.findById(req.params.id));
    if (!invoice) {
      throw new HttpError('Không tìm thấy hóa đơn', 404);
    }

    assertInvoiceAccess(invoice, req.user);

    res.status(200).json({
      success: true,
      data: invoice,
    });
  } catch (error) {
    next(error);
  }
};
