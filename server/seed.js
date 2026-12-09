import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Room, Contract, Invoice, MaintenanceRequest } from './models.js';
if (process.env.NODE_ENV === 'production') throw new Error('Không seed trên production.');
if (!process.env.DEMO_PASSWORD || process.env.DEMO_PASSWORD.length < 10 || Buffer.byteLength(process.env.DEMO_PASSWORD, 'utf8') > 72) throw new Error('Đặt DEMO_PASSWORD ít nhất 10 ký tự và tối đa 72 byte UTF-8.');
await mongoose.connect(process.env.MONGO_URI);
try {
  if (await User.exists({ email: 'chutro@example.test' })) throw new Error('Dữ liệu demo đã tồn tại. Seed không ghi đè dữ liệu.');
  const passwordHash = await bcrypt.hash(process.env.DEMO_PASSWORD, 12);
  const users = await User.create([
    { name: 'Chủ trọ mẫu', email: 'chutro@example.test', role: 'landlord', passwordHash },
    { name: 'Người thuê A', email: 'thuea@example.test', role: 'tenant', passwordHash },
    { name: 'Người thuê B', email: 'thueb@example.test', role: 'tenant', passwordHash }
  ]);
  const rooms = await Room.create(Array.from({ length: 8 }, (_, i) => ({ name: `P.${101 + i}`, landlordId: users[0]._id, status: i < 5 ? 'occupied' : i < 7 ? 'available' : 'maintenance' })));
  const year = new Date().getFullYear();
  await Contract.create(users.slice(1).map((u, i) => ({ tenantId: u._id, roomId: rooms[i]._id, status: 'active', startDate: new Date(year, 0, 1), endDate: new Date(year + 1, 11, 31) })));
  await Invoice.create(Array.from({ length: 12 }, (_, m) => ({ roomId: rooms[0]._id, tenantId: users[1]._id, period: `${year}-${String(m + 1).padStart(2, '0')}`, total: 3000000 + m * 175000, status: 'paid', paidAt: new Date(`${year}-${String(m + 1).padStart(2, '0')}-05T10:00:00+07:00`) })));
  await MaintenanceRequest.create([
    { roomId: rooms[0]._id, tenantId: users[1]._id, title: 'Vòi nước trong phòng bị rò rỉ', description: 'Vòi nước tại bồn rửa bị rò, cần kiểm tra gioăng và thay thế.', status: 'pending', history: [{ status: 'pending', actorId: users[1]._id }] },
    { roomId: rooms[1]._id, tenantId: users[2]._id, title: 'Đèn hành lang không sáng', description: 'Đèn trước cửa phòng không sáng từ tối hôm qua.', status: 'processing', landlordNote: 'Đã hẹn thợ kiểm tra.', history: [{ status: 'pending', actorId: users[2]._id }, { status: 'processing', actorId: users[0]._id }] }
  ]);
  console.log('Đã tạo dữ liệu GIẢ LẬP. Đăng nhập: chutro@example.test / thuea@example.test / thueb@example.test. Mật khẩu là DEMO_PASSWORD bạn đã đặt.');
} finally { await mongoose.disconnect(); }
