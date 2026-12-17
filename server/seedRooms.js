import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from './models/User.js';
import BoardingHouse from './models/BoardingHouse.js';
import Room from './models/Room.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

async function run() {
  if (!process.env.MONGO_URI) {
    throw new Error('Thiếu MONGO_URI trong server/.env');
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Đã kết nối DB:', mongoose.connection.name);

  const landlord = await User.findOne({ role: 'landlord' });
  if (!landlord) {
    console.log('Chưa có tài khoản role="landlord". Hãy đăng ký 1 tài khoản chủ trọ ở /register trước rồi chạy lại.');
    return;
  }

  let house = await BoardingHouse.findOne({ landlordId: landlord._id });
  if (!house) {
    house = await BoardingHouse.create({
      name: 'Nhà trọ Minh Anh',
      address: '120 Nguyễn Trãi, Thanh Xuân, Hà Nội',
      description: 'Khu trọ khép kín, giờ giấc tự do, có chỗ để xe và camera an ninh.',
      landlordId: landlord._id,
    });
    console.log('Đã tạo dãy trọ:', house.name, house._id.toString());
  } else {
    console.log('Dùng dãy trọ có sẵn:', house.name, house._id.toString());
  }

  const samples = [
    { roomNumber: '101', price: 2800000, area: 22, status: 'Trống', description: 'Tầng 1, có điều hòa, nóng lạnh, ban công thoáng.' },
    { roomNumber: '102', price: 3200000, area: 25, status: 'Trống', description: 'Tầng 1, full nội thất cơ bản, gần cửa ra vào.' },
    { roomNumber: '201', price: 3500000, area: 28, status: 'Trống', description: 'Tầng 2, có gác xép, bếp riêng, cửa sổ lớn.' },
    { roomNumber: '202', price: 2600000, area: 20, status: 'Trống', description: 'Tầng 2, phù hợp 1-2 sinh viên, yên tĩnh.' },
    { roomNumber: '301', price: 3800000, area: 30, status: 'Đang thuê', description: 'Tầng 3, có máy giặt riêng và ban công rộng.' },
    { roomNumber: '302', price: 3000000, area: 24, status: 'Đang sửa', description: 'Tầng 3, đang sơn lại tường.' },
  ];

  let createdCount = 0;
  for (const item of samples) {
    const exists = await Room.findOne({ boardingHouseId: house._id, roomNumber: item.roomNumber });
    if (!exists) {
      await Room.create({ boardingHouseId: house._id, ...item });
      createdCount += 1;
    }
  }

  console.log(`Hoàn tất: đã thêm ${createdCount} phòng mới (tổng 6 phòng mẫu).`);
}

run()
  .catch((err) => {
    console.error('Lỗi seedRooms:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
