import Invoice from '../models/Invoice.js';
import Room from '../models/Room.js';
import BoardingHouse from '../models/BoardingHouse.js';
import Contract from '../models/Contract.js';
import UtilityReading from '../models/UtilityReading.js';
import HttpError from '../utils/HttpError.js';
import { calculateInvoiceAmounts } from '../services/invoiceCalculator.js';
import { populateInvoice } from '../services/invoiceAccessService.js';

export const issueSingleInvoice = async ({ roomId, month, year, landlordId }) => {
  const room = await Room.findById(roomId).populate('boardingHouseId');
  if (!room) {
    throw new HttpError('Không tìm thấy phòng trọ', 404);
  }

  const house = room.boardingHouseId;
  if (house && String(house.landlordId) !== String(landlordId)) {
    throw new HttpError('Bạn không có quyền phát hành hóa đơn cho phòng thuộc dãy trọ khác', 403);
  }

  const activeContract = await Contract.findOne({ roomId: room._id, status: 'active' });
  if (!activeContract) {
    throw new HttpError(`Phòng ${room.roomNumber} hiện chưa có hợp đồng hiệu lực`, 400);
  }

  const duplicate = await Invoice.findOne({ roomId: room._id, month, year });
  if (duplicate) {
    throw new HttpError(`Phòng ${room.roomNumber} đã có hóa đơn tháng ${month}/${year}`, 409);
  }

  const reading = await UtilityReading.findOne({ roomId: room._id, month, year });
  if (!reading) {
    throw new HttpError(
      `Phòng ${room.roomNumber} chưa có chỉ số điện nước tháng ${month}/${year}`,
      400
    );
  }

  const amounts = calculateInvoiceAmounts({
    roomFee: activeContract.rentPrice ?? room.price,
    oldElectricity: reading.oldElectricity,
    newElectricity: reading.newElectricity,
    electricityPrice: room.electricityPrice,
    oldWater: reading.oldWater,
    newWater: reading.newWater,
    waterPrice: room.waterPrice,
    serviceFee: room.serviceFee,
  });

  const created = await Invoice.create({
    roomId: room._id,
    contractId: activeContract._id,
    tenantId: activeContract.tenantId,
    utilityReadingId: reading._id,
    month,
    year,
    ...amounts,
    status: 'Chưa thu',
  });

  return populateInvoice(Invoice.findById(created._id));
};

export const createInvoice = async (req, res, next) => {
  try {
    const { roomId, month, year } = req.body;
    const m = Number(month);
    const y = Number(year);

    if (!roomId || !Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(y) || y < 2000) {
      throw new HttpError('Vui lòng chọn phòng, tháng (1-12) và năm hợp lệ', 400);
    }

    const invoice = await issueSingleInvoice({
      roomId,
      month: m,
      year: y,
      landlordId: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Phát hành hóa đơn thành công',
      data: invoice,
    });
  } catch (error) {
    next(error);
  }
};

export const createInvoicesBatch = async (req, res, next) => {
  try {
    const m = Number(req.body.month);
    const y = Number(req.body.year);

    if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(y) || y < 2000) {
      throw new HttpError('Tháng hoặc năm không hợp lệ', 400);
    }

    const houses = await BoardingHouse.find({ landlordId: req.user._id }).select('_id');
    const rooms = await Room.find({
      boardingHouseId: { $in: houses.map((h) => h._id) },
      status: 'Đang thuê',
    });

    const created = [];
    const skipped = [];

    for (const room of rooms) {
      try {
        const inv = await issueSingleInvoice({
          roomId: room._id,
          month: m,
          year: y,
          landlordId: req.user._id,
        });
        created.push(inv);
      } catch (err) {
        skipped.push({ roomId: room._id, roomNumber: room.roomNumber, reason: err.message });
      }
    }

    res.status(201).json({
      success: true,
      message: `Đã phát hành ${created.length} hóa đơn, bỏ qua ${skipped.length} phòng`,
      data: { created, skipped },
    });
  } catch (error) {
    next(error);
  }
};
