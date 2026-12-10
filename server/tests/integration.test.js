import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import sharp from 'sharp';
import { createApp } from '../app.js';
import { User, Room, Contract, Invoice, Upload, MaintenanceRequest } from '../models.js';

let mongo, app, landlord, tenantA, tenantB, otherOwner, roomA, _roomB, foreignRoom, invoiceA, agentA, agentB, agentOwner, agentOther;
const password = 'LocalTestPassword27!';
before(async () => {
  process.env.JWT_SECRET = 'test-only-secret-abcdefghijklmnopqrstuvwxyz123456789';
  process.env.CLIENT_ORIGIN = 'http://127.0.0.1:5173';
  mongo = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
  await mongoose.connect(mongo.getUri());
  const passwordHash = await bcrypt.hash(password, 4);
  [landlord, tenantA, tenantB, otherOwner] = await User.create([
    { name: 'Owner', email: 'owner@test.local', role: 'landlord', passwordHash },
    { name: 'Tenant A', email: 'a@test.local', role: 'tenant', passwordHash },
    { name: 'Tenant B', email: 'b@test.local', role: 'tenant', passwordHash },
    { name: 'Other Owner', email: 'other@test.local', role: 'landlord', passwordHash }
  ]);
  [roomA, _roomB, foreignRoom] = await Room.create([
    { name: 'A101', landlordId: landlord._id, status: 'occupied' },
    { name: 'A102', landlordId: landlord._id, status: 'available' },
    { name: 'B999', landlordId: otherOwner._id, status: 'occupied' }
  ]);
  await Contract.create({ tenantId: tenantA._id, roomId: roomA._id, status: 'active', startDate: new Date('2020-01-01'), endDate: new Date('2099-01-01') });
  const invoices = await Invoice.create([
    { roomId: roomA._id, tenantId: tenantA._id, period: '2026-01', total: 1000000, status: 'paid', paidAt: new Date('2025-12-31T17:00:00Z') },
    { roomId: roomA._id, tenantId: tenantA._id, period: '2026-02', total: 2000000, status: 'paid', paidAt: new Date('2026-01-31T17:00:00Z') },
    { roomId: roomA._id, tenantId: tenantA._id, period: '2026-03', total: 7000000, status: 'unpaid' },
    { roomId: foreignRoom._id, tenantId: tenantB._id, period: '2026-01', total: 99000000, status: 'paid', paidAt: new Date('2026-01-15') },
    { roomId: roomA._id, tenantId: tenantA._id, period: '2027-01', total: 5000000, status: 'paid', paidAt: new Date('2026-12-31T17:00:00Z') }
  ]);
  invoiceA = invoices[0];
  app = createApp();
  [agentA, agentB, agentOwner, agentOther] = [request.agent(app), request.agent(app), request.agent(app), request.agent(app)];
  for (const [agent, email] of [[agentA, tenantA.email], [agentB, tenantB.email], [agentOwner, landlord.email], [agentOther, otherOwner.email]]) await agent.post('/api/auth/login').send({ email, password }).expect(200);
}, { timeout: 240000 });
after(async () => { await mongoose.disconnect(); await mongo?.stop(); });
const createRepair = async () => (await agentA.post('/api/maintenance-requests').send({ roomId: String(roomA._id), title: 'Vòi nước rò rỉ', description: 'Vòi nước trong phòng bị rò liên tục.' }).expect(201)).body.data;

test('01. Chưa đăng nhập trả 401; sai mật khẩu trả 401; cookie HttpOnly', async () => {
  await request(app).get('/api/maintenance-requests').expect(401);
  await request(app).post('/api/auth/login').send({ email: tenantA.email, password: 'wrong' }).expect(401);
  await request(app).post('/api/auth/login').send({ email: tenantA.email, password: 'a'.repeat(73) }).expect(400);
  const r = await request(app).post('/api/auth/login').send({ email: tenantA.email, password }).expect(200);
  assert.match(r.headers['set-cookie'][0], /HttpOnly/); assert.match(r.headers['set-cookie'][0], /SameSite=Strict/);
  assert.equal(r.body.data.passwordHash, undefined);
});
test('02. CRUD yêu cầu của chính người thuê; xóa trả 200 và truy cập lại 404', async () => {
  const doc = await createRepair();
  const updated = await agentA.patch(`/api/maintenance-requests/${doc._id}`).send({ title: 'Vòi nước cần sửa gấp', description: 'Rò nhiều nước, cần thay gioăng mới.' }).expect(200);
  assert.equal(updated.body.data.title, 'Vòi nước cần sửa gấp');
  await agentA.delete(`/api/maintenance-requests/${doc._id}`).expect(200);
  await agentA.get(`/api/maintenance-requests/${doc._id}`).expect(404);
});
test('03. Tenant B không đọc/sửa/xóa yêu cầu Tenant A; danh sách không lộ dữ liệu', async () => {
  const doc = await createRepair();
  for (const method of ['get', 'patch', 'delete']) await agentB[method](`/api/maintenance-requests/${doc._id}`).send({ title: 'Đổi trái phép', description: 'Không được thay đổi dữ liệu này.' }).expect(403);
  const r = await agentB.get('/api/maintenance-requests').expect(200); assert.equal(r.body.pagination.total, 0);
  await agentOther.get(`/api/maintenance-requests/${doc._id}`).expect(403);
});
test('04. Người thuê không có hợp đồng bị 403; nội dung sai trả 400', async () => {
  await agentA.post('/api/maintenance-requests').expect(400);
  await agentA.post('/api/maintenance-requests').send([]).expect(400);
  await agentB.post('/api/maintenance-requests').send({ roomId: String(roomA._id), title: 'Nội dung hợp lệ', description: 'Mô tả sự cố đầy đủ tại phòng.' }).expect(403);
  await agentA.post('/api/maintenance-requests').send({ roomId: String(roomA._id), title: 'A', description: 'Ngắn' }).expect(400);
  await agentA.get('/api/maintenance-requests/invalid').expect(400);
  await agentA.get(`/api/maintenance-requests/${new mongoose.Types.ObjectId()}`).expect(404);
});
test('05. Chuyển trạng thái chỉ đúng thứ tự; tenant không được đổi; không sửa/xóa khi xử lý', async () => {
  const doc = await createRepair();
  await agentA.patch(`/api/maintenance-requests/${doc._id}/status`).send({ status: 'processing' }).expect(403);
  await agentOwner.patch(`/api/maintenance-requests/${doc._id}/status`).send({ status: 'completed' }).expect(400);
  await agentOwner.patch(`/api/maintenance-requests/${doc._id}/status`).send({ status: 'processing', landlordNote: 'Đã tiếp nhận' }).expect(200);
  await agentA.patch(`/api/maintenance-requests/${doc._id}`).send({ title: 'Tiêu đề thay đổi', description: 'Mô tả nội dung đã thay đổi.' }).expect(400);
  await agentA.delete(`/api/maintenance-requests/${doc._id}`).expect(400);
  const r = await agentOwner.patch(`/api/maintenance-requests/${doc._id}/status`).send({ status: 'completed', landlordNote: '' }).expect(200);
  assert.equal(r.body.data.landlordNote, 'Đã tiếp nhận');
  assert.equal(r.body.data.history.length, 3); assert.ok(r.body.data.completedAt);
  await agentOwner.patch(`/api/maintenance-requests/${doc._id}/status`).send({ status: 'processing' }).expect(400);
});
test('06. Hai cập nhật trạng thái đồng thời chỉ một lần thành công', async () => {
  const doc = await createRepair();
  const results = await Promise.all([1, 2].map(() => agentOwner.patch(`/api/maintenance-requests/${doc._id}/status`).send({ status: 'processing' })));
  assert.deepEqual(results.map(r => r.status).sort(), [200, 400]);
  assert.equal((await MaintenanceRequest.findById(doc._id)).history.length, 2);
});
test('07. Upload ảnh thật; chống MIME giả; chặn ảnh >5MB; bảo vệ quyền xem ảnh', async () => {
  await agentA.post('/api/uploads').attach('image', Buffer.from('fake-image'), { filename: 'fake.png', contentType: 'image/png' }).expect(400);
  await agentA.post('/api/uploads').attach('image', Buffer.alloc(5 * 1024 * 1024 + 1), { filename: 'big.png', contentType: 'image/png' }).expect(400);
  const png = await sharp({ create: { width: 32, height: 32, channels: 3, background: '#43866c' } }).png().toBuffer();
  const uploaded = await agentA.post('/api/uploads').attach('image', png, { filename: 'room.png', contentType: 'image/png' }).expect(201);
  const image = uploaded.body.data;
  await agentB.get(image.url).expect(403);
  await agentOwner.get(image.url).expect(403);
  await agentA.post('/api/maintenance-requests').send({ roomId: String(roomA._id), title: 'Sự cố có hình ảnh', description: 'Mô tả chi tiết sự cố cần sửa chữa.', imageIds: [image.id] }).expect(201);
  const r = await agentOwner.get(image.url).expect(200); assert.match(r.headers['content-type'], /image\/webp/);
  assert.equal((await Upload.findById(image.id)).expiresAt, undefined);
  await agentOther.get(image.url).expect(403);
});
test('08. Dashboard đủ 12 tháng, chỉ tổng tiền đã trả của chủ trọ, đúng biên múi giờ Việt Nam', async () => {
  const r = await agentOwner.get('/api/dashboard?year=2026').expect(200), d = r.body.data;
  assert.equal(d.monthlyRevenue.length, 12); assert.equal(d.collectedRevenue, 3000000);
  assert.equal(d.monthlyRevenue[0].amount, 1000000); assert.equal(d.monthlyRevenue[1].amount, 2000000); assert.equal(d.monthlyRevenue[2].amount, 0);
  assert.equal(d.totalRooms, 2); assert.equal(d.availableRooms, 1); assert.equal(d.occupancyRate, 50);
  await agentA.get('/api/dashboard').expect(403); await agentOwner.get('/api/dashboard?year=abc').expect(400);
});
test('09. Hóa đơn chính chủ 200, truy cập chéo 403, chủ trọ khác 403', async () => {
  await agentA.get(`/api/invoices/${invoiceA._id}`).expect(200);
  await agentB.get(`/api/invoices/${invoiceA._id}`).expect(403);
  await agentOther.get(`/api/invoices/${invoiceA._id}`).expect(403);
  await agentOwner.get(`/api/invoices/${invoiceA._id}`).expect(200);
});
test('10. Tìm kiếm ký tự regex, phân trang và lọc hợp lệ', async () => {
  const r = await agentA.get('/api/maintenance-requests?limit=1&page=1&status=pending').expect(200); assert.equal(r.body.data.length, 1);
  const escaped = await agentA.get('/api/maintenance-requests?q=%5B').expect(200); assert.equal(escaped.body.data.length, 0);
  await agentA.get('/api/maintenance-requests?limit=1000').expect(400);
  await agentA.get('/api/maintenance-requests?page=-1').expect(400);
  await agentA.get('/api/maintenance-requests?status=hack').expect(400);
});
test('11. Chặn ghi từ website khác; API không tồn tại trả JSON 404', async () => {
  await agentA.post('/api/auth/logout').set('Origin', 'https://foreign.example').expect(403);
  const r = await agentA.get('/api/not-a-route').expect(404); assert.equal(r.body.success, false);
});
test('12. Lỗi ngoài dự kiến trả JSON 500 không lộ stack', async () => {
  const original = Room.aggregate;
  try {
    Room.aggregate = () => { throw new Error('test-internal-database-error'); };
    const r = await agentOwner.get('/api/dashboard').expect(500);
    assert.equal(r.body.success, false); assert.equal(r.body.stack, undefined); assert.doesNotMatch(r.body.message, /database/);
  } finally { Room.aggregate = original; }
  const { api } = await import('../../client/api.js');
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response('<html>Proxy error</html>', { status: 502, headers: { 'Content-Type': 'text/html' } });
    await assert.rejects(() => api('/dashboard'), err => err.status === 502 && err.message.includes('dữ liệu không hợp lệ'));
  } finally { globalThis.fetch = originalFetch; }
});
