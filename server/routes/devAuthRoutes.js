import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import BoardingHouse from '../models/BoardingHouse.js';
import Room from '../models/Room.js';

const router = express.Router();

/**
 * Helper tạm thời phục vụ chạy thử & demo module feat/contracts độc lập
 * trước khi nhánh feat/auth-tenants được merge vào main.
 */
router.post('/seed-demo', async (req, res, next) => {
  try {
    let landlord = await User.findOne({ role: 'landlord' });
    const hashedPassword = await bcrypt.hash('123456', 10);

    if (!landlord) {
      landlord = await User.create({
        fullName: 'Dương Hải Anh (Chủ trọ)',
        email: 'chutro@nhom2.vn',
        password: hashedPassword,
        phone: '0912345678',
        cccd: '001205000001',
        role: 'landlord',
      });
    }

    let tenantA = await User.findOne({ email: 'nguyenvana@nhom2.vn' });
    if (!tenantA) {
      tenantA = await User.create({
        fullName: 'Nguyễn Văn A',
        email: 'nguyenvana@nhom2.vn',
        password: hashedPassword,
        phone: '0987654321',
        cccd: '001205001122',
        role: 'tenant',
      });
    }

    let tenantB = await User.findOne({ email: 'tranthib@nhom2.vn' });
    if (!tenantB) {
      tenantB = await User.create({
        fullName: 'Trần Thị B',
        email: 'tranthib@nhom2.vn',
        password: hashedPassword,
        phone: '0977112233',
        cccd: '001205003344',
        role: 'tenant',
      });
    }

    let house = await BoardingHouse.findOne({ landlordId: landlord._id });
    if (!house) {
      house = await BoardingHouse.create({
        name: 'Nhà trọ Bình Minh - Cơ sở 1',
        address: 'Số 18 Ngõ 102 Nguyễn Trãi, Hà Đông, Hà Nội',
        description: 'Khu trọ khép kín, an ninh 24/7, gần bến xe buýt và đại học.',
        landlordId: landlord._id,
      });
    }

    const existingRoomCount = await Room.countDocuments({ boardingHouseId: house._id });
    if (existingRoomCount === 0) {
      await Room.insertMany([
        {
          boardingHouseId: house._id,
          roomNumber: 'P101',
          price: 3200000,
          area: 22,
          electricityPrice: 3500,
          waterPrice: 20000,
          serviceFee: 100000,
          status: 'Trống',
          description: 'Phòng tầng 1 có ban công thoáng mát, điều hòa, nóng lạnh.',
        },
        {
          boardingHouseId: house._id,
          roomNumber: 'P102',
          price: 3500000,
          area: 25,
          electricityPrice: 3500,
          waterPrice: 20000,
          serviceFee: 100000,
          status: 'Trống',
          description: 'Phòng rộng, có gác xép và kệ bếp riêng.',
        },
        {
          boardingHouseId: house._id,
          roomNumber: 'P201',
          price: 3800000,
          area: 28,
          electricityPrice: 3500,
          waterPrice: 20000,
          serviceFee: 120000,
          status: 'Trống',
          description: 'Phòng tầng 2 full nội thất cơ bản, cửa sổ lớn.',
        },
        {
          boardingHouseId: house._id,
          roomNumber: 'P202',
          price: 3000000,
          area: 20,
          electricityPrice: 3500,
          waterPrice: 20000,
          serviceFee: 100000,
          status: 'Đang sửa',
          description: 'Đang bảo trì đường ống nước, tạm thời chưa cho thuê.',
        },
      ]);
    }

    const users = await User.find().select('-password').sort({ role: 1, fullName: 1 });
    const rooms = await Room.find({ boardingHouseId: house._id }).select('roomNumber status price');

    res.status(200).json({
      success: true,
      message: 'Đã khởi tạo dữ liệu mẫu để kiểm thử hợp đồng',
      data: { users, rooms },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ role: 1, fullName: 1 });
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { userId } = req.body;
    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản demo' });
    }

    const secret = process.env.JWT_SECRET || 'nhom2_ltw_secret_key_2026';
    const token = jwt.sign({ id: user._id, role: user.role }, secret, { expiresIn: '1d' });

    res.status(200).json({
      success: true,
      token,
      user,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
