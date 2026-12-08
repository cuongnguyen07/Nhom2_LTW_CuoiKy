import { Router } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import mongoose from 'mongoose';
import { Contract, Room, Upload, MaintenanceRequest } from './models.js';
import { assertRole, fail, objectId, textField, pageOptions, escapeRegex, validateTransition } from './policy.js';

export const repairRouter = Router();
export const uploadRouter = Router();
export const roomRouter = Router();
const serialize = doc => ({ ...doc, images: doc.imageIds.map(id => `/api/uploads/${id}`) });
const scopeFor = async user => user.role === 'tenant' ? { tenantId: user._id } : { roomId: { $in: await Room.find({ landlordId: user._id }).distinct('_id') } };
const activeContract = async (tenantId, roomId) => {
  const now = new Date();
  if (!await Contract.exists({ tenantId, roomId, status: 'active', startDate: { $lte: now }, endDate: { $gte: now } })) fail(403, 'Bạn không có hợp đồng đang hiệu lực tại phòng này.');
};
const fields = body => ({ title: textField(body.title, 'Tiêu đề', 5, 120), description: textField(body.description, 'Mô tả', 10, 3000) });
const checkedImages = async (values, user) => {
  if (!Array.isArray(values) || values.length > 3 || new Set(values).size !== values.length) fail(400, 'Tối đa 3 ảnh, không trùng lặp.');
  values.forEach(objectId);
  const count = await Upload.countDocuments({ _id: { $in: values }, uploaderId: user._id, $or: [{ expiresAt: { $exists: false } }, { expiresAt: { $gt: new Date(Date.now() + 60000) } }] });
  if (count !== values.length) fail(400, 'Ảnh không tồn tại, sắp hết hạn hoặc không thuộc bạn.');
  return values;
};
const ownRequest = async (req, id) => {
  objectId(id);
  const doc = await MaintenanceRequest.findById(id);
  if (!doc) fail(404, 'Không tìm thấy yêu cầu.');
  const allowed = req.user.role === 'tenant' ? String(doc.tenantId) === String(req.user._id) : await Room.exists({ _id: doc.roomId, landlordId: req.user._id });
  if (!allowed) fail(403, 'Bạn không được truy cập yêu cầu này.');
  return doc;
};
const fileParser = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0, parts: 1 }, fileFilter: (_req, file, cb) => {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) return cb(Object.assign(new Error('Chỉ nhận JPG, PNG, WEBP.'), { status: 400 }));
  cb(null, true);
} }).single('image');
uploadRouter.post('/', (req, _res, next) => { assertRole(req.user, 'tenant'); next(); }, fileParser, async (req, res) => {
  if (!req.file) fail(400, 'Vui lòng chọn ảnh.');
  if (await Upload.countDocuments({ uploaderId: req.user._id, expiresAt: { $exists: true } }) >= 20) fail(400, 'Bạn có quá nhiều ảnh chưa gắn vào yêu cầu.');
  let buffer;
  try {
    const input = sharp(req.file.buffer, { limitInputPixels: 20000000, animated: false });
    const meta = await input.metadata();
    if (!['jpeg', 'png', 'webp'].includes(meta.format) || (meta.pages ?? 1) > 1) fail(400, 'Định dạng ảnh không được hỗ trợ.');
    buffer = await input.rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  } catch { fail(400, 'Nội dung ảnh không hợp lệ hoặc ảnh quá lớn.'); }
  const upload = await Upload.create({ uploaderId: req.user._id, data: buffer, expiresAt: new Date(Date.now() + 86400000) });
  res.status(201).json({ success: true, data: { id: String(upload._id), url: `/api/uploads/${upload._id}` } });
});
uploadRouter.get('/:id', async (req, res) => {
  objectId(req.params.id);
  const upload = await Upload.findById(req.params.id).select('+data');
  if (!upload) fail(404, 'Không tìm thấy ảnh.');
  if (String(upload.uploaderId) !== String(req.user._id)) {
    assertRole(req.user, 'landlord');
    const scope = await scopeFor(req.user);
    if (!await MaintenanceRequest.exists({ ...scope, imageIds: upload._id })) fail(403, 'Bạn không được xem ảnh này.');
  }
  res.set({ 'Content-Type': 'image/webp', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }).send(upload.data);
});
roomRouter.get('/', async (req, res) => {
  let filter;
  if (req.user.role === 'landlord') filter = { landlordId: req.user._id };
  else {
    const now = new Date();
    const ids = await Contract.find({ tenantId: req.user._id, status: 'active', startDate: { $lte: now }, endDate: { $gte: now } }).distinct('roomId');
    filter = { _id: { $in: ids } };
  }
  res.json({ success: true, data: await Room.find(filter).sort({ name: 1 }).select('name status').lean() });
});
repairRouter.get('/', async (req, res) => {
  const { page, limit, skip } = pageOptions(req.query);
  const filter = await scopeFor(req.user);
  if (req.query.status) {
    if (!['pending', 'processing', 'completed'].includes(req.query.status)) fail(400, 'Bộ lọc trạng thái không hợp lệ.');
    filter.status = req.query.status;
  }
  if (req.query.q) filter.title = { $regex: escapeRegex(textField(req.query.q, 'Từ khóa', 1, 100)), $options: 'i' };
  const [items, total] = await Promise.all([
    MaintenanceRequest.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).populate('roomId', 'name').populate('tenantId', 'name').lean(),
    MaintenanceRequest.countDocuments(filter)
  ]);
  res.json({ success: true, data: items.map(serialize), pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
});
repairRouter.post('/', async (req, res) => {
  assertRole(req.user, 'tenant');
  const roomId = objectId(req.body.roomId);
  if (!await Room.exists({ _id: roomId })) fail(404, 'Không tìm thấy phòng.');
  await activeContract(req.user._id, roomId);
  const data = fields(req.body);
  const imageIds = await checkedImages(req.body.imageIds ?? [], req.user);
  const doc = await MaintenanceRequest.create({ ...data, roomId, tenantId: req.user._id, imageIds, history: [{ status: 'pending', actorId: req.user._id }] });
  await Upload.updateMany({ _id: { $in: imageIds } }, { $unset: { expiresAt: 1 } });
  res.status(201).json({ success: true, data: serialize(doc.toObject()) });
});
repairRouter.get('/:id', async (req, res) => {
  const doc = await ownRequest(req, req.params.id);
  await doc.populate([{ path: 'roomId', select: 'name' }, { path: 'tenantId', select: 'name' }]);
  res.json({ success: true, data: serialize(doc.toObject()) });
});
repairRouter.patch('/:id', async (req, res) => {
  assertRole(req.user, 'tenant');
  const doc = await ownRequest(req, req.params.id);
  await activeContract(req.user._id, doc.roomId);
  if (doc.status !== 'pending') fail(400, 'Chỉ sửa yêu cầu còn ở trạng thái Mới.');
  const result = await MaintenanceRequest.findOneAndUpdate({ _id: doc._id, status: 'pending' }, { $set: fields(req.body) }, { new: true, runValidators: true });
  if (!result) fail(400, 'Yêu cầu vừa được xử lý. Vui lòng tải lại.');
  res.json({ success: true, data: serialize(result.toObject()) });
});
repairRouter.delete('/:id', async (req, res) => {
  assertRole(req.user, 'tenant');
  const doc = await ownRequest(req, req.params.id);
  if (doc.status !== 'pending') fail(400, 'Chỉ xóa yêu cầu ở trạng thái Mới.');
  const result = await MaintenanceRequest.deleteOne({ _id: doc._id, status: 'pending' });
  if (!result.deletedCount) fail(400, 'Yêu cầu vừa được xử lý. Vui lòng tải lại.');
  // Uploaded images are retained to avoid breaking another request reusing the same image.
  // Remove unreferenced images in the periodic maintenance job described in README.
  res.json({ success: true, data: null });
});
repairRouter.patch('/:id/status', async (req, res) => {
  assertRole(req.user, 'landlord');
  const doc = await ownRequest(req, req.params.id);
  validateTransition(doc.status, req.body.status);
  const newNote = textField(req.body.landlordNote ?? '', 'Ghi chú', 0, 1000);
  const landlordNote = newNote || doc.landlordNote;
  const result = await MaintenanceRequest.findOneAndUpdate({ _id: doc._id, status: doc.status }, {
    $set: { status: req.body.status, landlordNote, ...(req.body.status === 'completed' ? { completedAt: new Date() } : {}) },
    $push: { history: { status: req.body.status, actorId: req.user._id, at: new Date() } }
  }, { new: true, runValidators: true });
  if (!result) fail(400, 'Trạng thái đã thay đổi. Vui lòng tải lại.');
  res.json({ success: true, data: serialize(result.toObject()) });
});

export const ownerObjectId = user => new mongoose.Types.ObjectId(String(user._id));
