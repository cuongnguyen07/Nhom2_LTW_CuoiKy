import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import MaintenanceRequest from '../models/MaintenanceRequest.js';
import Contract from '../models/Contract.js';
import Room from '../models/Room.js';
import BoardingHouse from '../models/BoardingHouse.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const VALID_STATUSES = ['Mới', 'Đang xử lý', 'Xong'];
const TRANSITIONS = {
  'Mới': ['Đang xử lý'],
  'Đang xử lý': ['Xong'],
  'Xong': [],
};

const getLandlordRoomIds = async (landlordId) => {
  const houses = await BoardingHouse.find({ landlordId }).select('_id').lean();
  const rooms = await Room.find({
    boardingHouseId: { $in: houses.map((h) => h._id) },
  })
    .select('_id')
    .lean();
  return rooms.map((r) => r._id);
};

const verifyRepairAccess = async (doc, user) => {
  if (user.role === 'tenant') {
    return String(doc.tenantId) === String(user._id);
  }
  if (user.role === 'landlord') {
    const room = await Room.findById(doc.roomId).select('boardingHouseId').lean();
    if (!room) return false;
    const house = await BoardingHouse.findById(room.boardingHouseId).select('landlordId').lean();
    return Boolean(house && String(house.landlordId) === String(user._id));
  }
  return false;
};

export const getMyRepairRooms = async (req, res, next) => {
  try {
    let rooms = [];
    if (req.user.role === 'landlord') {
      const houses = await BoardingHouse.find({ landlordId: req.user._id }).select('_id').lean();
      rooms = await Room.find({ boardingHouseId: { $in: houses.map((h) => h._id) } })
        .populate('boardingHouseId', 'name address')
        .select('roomNumber status boardingHouseId')
        .sort({ roomNumber: 1 })
        .lean();
    } else {
      const activeContracts = await Contract.find({
        tenantId: req.user._id,
        status: 'active',
      })
        .select('roomId')
        .lean();
      const roomIds = activeContracts.map((c) => c.roomId);
      rooms = await Room.find({ _id: { $in: roomIds } })
        .populate('boardingHouseId', 'name address')
        .select('roomNumber status boardingHouseId')
        .sort({ roomNumber: 1 })
        .lean();
    }

    return res.status(200).json({ success: true, data: rooms });
  } catch (error) {
    next(error);
  }
};

export const listMaintenanceRequests = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.user.role === 'tenant') {
      filter.tenantId = req.user._id;
    } else {
      const roomIds = await getLandlordRoomIds(req.user._id);
      filter.roomId = { $in: roomIds };
    }

    if (req.query.status) {
      if (!VALID_STATUSES.includes(req.query.status)) {
        return res.status(400).json({ success: false, message: 'Bộ lọc trạng thái không hợp lệ' });
      }
      filter.status = req.query.status;
    }

    if (req.query.q && req.query.q.trim()) {
      const safe = escapeRegex(req.query.q.trim());
      filter.$or = [
        { title: { $regex: safe, $options: 'i' } },
        { description: { $regex: safe, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      MaintenanceRequest.find(filter)
        .populate({
          path: 'roomId',
          select: 'roomNumber boardingHouseId',
          populate: { path: 'boardingHouseId', select: 'name address' },
        })
        .populate('tenantId', 'fullName phone email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      MaintenanceRequest.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMaintenanceRequestById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'ID yêu cầu không hợp lệ' });
    }

    const doc = await MaintenanceRequest.findById(id)
      .populate({
        path: 'roomId',
        select: 'roomNumber boardingHouseId',
        populate: { path: 'boardingHouseId', select: 'name address' },
      })
      .populate('tenantId', 'fullName phone email')
      .lean();

    if (!doc) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu sửa chữa' });
    }

    const allowed = await verifyRepairAccess(
      { tenantId: doc.tenantId?._id || doc.tenantId, roomId: doc.roomId?._id || doc.roomId },
      req.user
    );
    if (!allowed) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền truy cập yêu cầu này' });
    }

    return res.status(200).json({ success: true, data: doc });
  } catch (error) {
    next(error);
  }
};

export const uploadRepairImage = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Vui lòng chọn file ảnh hợp lệ' });
  }

  return res.status(201).json({
    success: true,
    data: { url: `/uploads/repairs/${req.file.filename}` },
  });
};

export const createMaintenanceRequest = async (req, res, next) => {
  try {
    const { roomId, title, description, images = [] } = req.body;

    if (!roomId || !mongoose.Types.ObjectId.isValid(roomId)) {
      return res.status(400).json({ success: false, message: 'ID phòng không hợp lệ' });
    }

    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    const cleanDesc = typeof description === 'string' ? description.trim() : '';
    if (cleanTitle.length < 3 || cleanTitle.length > 120) {
      return res.status(400).json({ success: false, message: 'Tiêu đề phải từ 3 đến 120 ký tự' });
    }
    if (cleanDesc.length < 5 || cleanDesc.length > 3000) {
      return res.status(400).json({ success: false, message: 'Mô tả phải từ 5 đến 3000 ký tự' });
    }

    if (!Array.isArray(images) || images.length > 3) {
      return res.status(400).json({ success: false, message: 'Tối đa 3 ảnh đính kèm' });
    }
    const safeImages = images.filter((img) => typeof img === 'string' && img.startsWith('/uploads/'));

    const roomExists = await Room.exists({ _id: roomId });
    if (!roomExists) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phòng' });
    }

    const hasActiveContract = await Contract.exists({
      roomId,
      tenantId: req.user._id,
      status: 'active',
    });
    if (!hasActiveContract) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có hợp đồng đang hiệu lực tại phòng này',
      });
    }

    const created = await MaintenanceRequest.create({
      roomId,
      tenantId: req.user._id,
      title: cleanTitle,
      description: cleanDesc,
      images: safeImages,
      status: 'Mới',
    });

    const populated = await MaintenanceRequest.findById(created._id)
      .populate({
        path: 'roomId',
        select: 'roomNumber boardingHouseId',
        populate: { path: 'boardingHouseId', select: 'name address' },
      })
      .populate('tenantId', 'fullName phone email')
      .lean();

    return res.status(201).json({
      success: true,
      message: 'Gửi yêu cầu sửa chữa thành công',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const updateMaintenanceRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'ID yêu cầu không hợp lệ' });
    }

    const doc = await MaintenanceRequest.findById(id);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu sửa chữa' });
    }

    if (String(doc.tenantId) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền sửa yêu cầu này' });
    }

    if (doc.status !== 'Mới') {
      return res.status(400).json({ success: false, message: 'Chỉ được sửa yêu cầu ở trạng thái Mới' });
    }

    const { title, description } = req.body;
    if (title !== undefined) {
      const cleanTitle = String(title).trim();
      if (cleanTitle.length < 3 || cleanTitle.length > 120) {
        return res.status(400).json({ success: false, message: 'Tiêu đề phải từ 3 đến 120 ký tự' });
      }
      doc.title = cleanTitle;
    }
    if (description !== undefined) {
      const cleanDesc = String(description).trim();
      if (cleanDesc.length < 5 || cleanDesc.length > 3000) {
        return res.status(400).json({ success: false, message: 'Mô tả phải từ 5 đến 3000 ký tự' });
      }
      doc.description = cleanDesc;
    }

    await doc.save();
    return res.status(200).json({ success: true, message: 'Đã cập nhật yêu cầu', data: doc });
  } catch (error) {
    next(error);
  }
};

export const deleteMaintenanceRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'ID yêu cầu không hợp lệ' });
    }

    const doc = await MaintenanceRequest.findById(id);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu sửa chữa' });
    }

    if (String(doc.tenantId) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xóa yêu cầu này' });
    }

    if (doc.status !== 'Mới') {
      return res.status(400).json({ success: false, message: 'Chỉ được xóa yêu cầu ở trạng thái Mới' });
    }

    for (const imgUrl of doc.images || []) {
      const filePath = path.resolve(process.cwd(), imgUrl.replace(/^\//, ''));
      if (filePath.startsWith(path.resolve(process.cwd(), 'uploads')) && fs.existsSync(filePath)) {
        fs.unlink(filePath, () => {});
      }
    }

    await MaintenanceRequest.deleteOne({ _id: doc._id });
    return res.status(200).json({ success: true, message: 'Đã xóa yêu cầu sửa chữa' });
  } catch (error) {
    next(error);
  }
};

export const updateMaintenanceStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'ID yêu cầu không hợp lệ' });
    }

    const doc = await MaintenanceRequest.findById(id);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu sửa chữa' });
    }

    const allowed = await verifyRepairAccess(doc, req.user);
    if (!allowed) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xử lý yêu cầu của dãy trọ khác' });
    }

    const nextStatus = req.body?.status;
    if (!VALID_STATUSES.includes(nextStatus) || !TRANSITIONS[doc.status]?.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Chỉ chuyển trạng thái theo thứ tự Mới -> Đang xử lý -> Xong',
      });
    }

    doc.status = nextStatus;
    await doc.save();

    return res.status(200).json({
      success: true,
      message: `Đã chuyển trạng thái sang "${nextStatus}"`,
      data: doc,
    });
  } catch (error) {
    next(error);
  }
};
