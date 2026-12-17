import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import BoardingHouse from '../models/BoardingHouse.js';
import Room from '../models/Room.js';
import Contract from '../models/Contract.js';
import UtilityReading from '../models/UtilityReading.js';
import Invoice from '../models/Invoice.js';
import { calculateInvoiceAmounts } from '../services/invoiceCalculator.js';
import HttpError from '../utils/HttpError.js';

const router = express.Router();

const signDevToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new HttpError('Thiếu cấu hình JWT_SECRET trên máy chủ', 500);
  }
  return jwt.sign(
    { userId: user._id.toString(), role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
};

router.post('/bootstrap', async (req, res, next) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({ success: false, message: 'Không hỗ trợ trên production' });
    }

    const hashedPassword = await bcrypt.hash('Password123!', 10);

    const ensureUser = async ({ email, fullName, phone, role }) => {
      let user = await User.findOne({ email });
      if (!user) {
        user = await User.create({ email, fullName, phone, role, password: hashedPassword });
      }
      return user;
    };

    const [landlord, tenantA, tenantB] = await Promise.all([
      ensureUser({
        email: 'chutro@nhatro.vn',
        fullName: 'Nguyễn Văn Chủ Trọ',
        phone: '0901234567',
        role: 'landlord',
      }),
      ensureUser({
        email: 'nguoithueA@nhatro.vn',
        fullName: 'Trần Văn An (P101)',
        phone: '0911111111',
        role: 'tenant',
      }),
      ensureUser({
        email: 'nguoithueB@nhatro.vn',
        fullName: 'Lê Thị Bình (P102)',
        phone: '0922222222',
        role: 'tenant',
      }),
    ]);

    let house = await BoardingHouse.findOne({ landlordId: landlord._id });
    if (!house) {
      house = await BoardingHouse.create({
        name: 'Nhà trọ Hoa Mai',
        address: '123 Nguyễn Trãi, Hà Đông',
        landlordId: landlord._id,
      });
    }

    const ensureRoom = async (roomNumber, price, area) => {
      let room = await Room.findOne({ boardingHouseId: house._id, roomNumber });
      if (!room) {
        room = await Room.create({
          boardingHouseId: house._id,
          roomNumber,
          price,
          area,
          electricityPrice: 3500,
          waterPrice: 20000,
          serviceFee: 100000,
          status: 'Đang thuê',
        });
      }
      return room;
    };

    const [room101, room102] = await Promise.all([
      ensureRoom('P101', 3000000, 22),
      ensureRoom('P102', 3200000, 25),
    ]);

    const ensureContract = async (room, tenant) => {
      let contract = await Contract.findOne({ roomId: room._id, status: 'active' });
      if (!contract) {
        contract = await Contract.create({
          roomId: room._id,
          tenantId: tenant._id,
          startDate: new Date('2026-01-01'),
          endDate: new Date('2027-01-01'),
          deposit: room.price,
          rentPrice: room.price,
          status: 'active',
        });
      }
      return contract;
    };

    const [contract101, contract102] = await Promise.all([
      ensureContract(room101, tenantA),
      ensureContract(room102, tenantB),
    ]);

    const ensureReading = async (room, month, year, oldE, newE, oldW, newW) => {
      let reading = await UtilityReading.findOne({ roomId: room._id, month, year });
      if (!reading) {
        reading = await UtilityReading.create({
          roomId: room._id,
          month,
          year,
          oldElectricity: oldE,
          newElectricity: newE,
          oldWater: oldW,
          newWater: newW,
        });
      }
      return reading;
    };

    const [r101Nov, r102Nov] = await Promise.all([
      ensureReading(room101, 11, 2026, 120, 210, 15, 20),
      ensureReading(room102, 11, 2026, 300, 380, 22, 26),
    ]);
    await Promise.all([
      ensureReading(room101, 12, 2026, 210, 295, 20, 24),
      ensureReading(room102, 12, 2026, 380, 450, 26, 31),
    ]);

    const ensureInvoice = async (room, contract, tenant, reading, status) => {
      let inv = await Invoice.findOne({ roomId: room._id, month: reading.month, year: reading.year });
      if (!inv) {
        const amt = calculateInvoiceAmounts({
          roomFee: contract.rentPrice,
          oldElectricity: reading.oldElectricity,
          newElectricity: reading.newElectricity,
          electricityPrice: room.electricityPrice,
          oldWater: reading.oldWater,
          newWater: reading.newWater,
          waterPrice: room.waterPrice,
          serviceFee: room.serviceFee,
        });
        inv = await Invoice.create({
          roomId: room._id,
          contractId: contract._id,
          tenantId: tenant._id,
          utilityReadingId: reading._id,
          month: reading.month,
          year: reading.year,
          ...amt,
          status,
          paidAt: status === 'Đã thu' ? new Date() : null,
        });
      }
      return inv;
    };

    await Promise.all([
      ensureInvoice(room101, contract101, tenantA, r101Nov, 'Đã thu'),
      ensureInvoice(room102, contract102, tenantB, r102Nov, 'Chưa thu'),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Đã khởi tạo dữ liệu test hóa đơn thành công',
      data: {
        accounts: [
          { role: 'landlord', user: landlord, token: signDevToken(landlord) },
          { role: 'tenantA', user: tenantA, token: signDevToken(tenantA) },
          { role: 'tenantB', user: tenantB, token: signDevToken(tenantB) },
        ],
      },
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
