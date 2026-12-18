import express from 'express';
import Contact from '../models/Contact.js';
import Contract from '../models/Contract.js';
import Room from '../models/Room.js';
import BoardingHouse from '../models/BoardingHouse.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', async (req, res) => {
  try {
    const {
      search,
      minPrice,
      maxPrice,
      minArea,
      maxArea,
      status,
      boardingHouseId,
      houseId,
      page,
      limit,
    } = req.query;
    const filter = {};

    if (status === 'public') {
      filter.status = { $in: ['Trống', 'Đang thuê'] };
    } else if (status && status !== 'all') {
      filter.status = status;
    } else if (!status) {
      filter.status = 'Trống';
    }

    const targetHouseId = boardingHouseId || houseId;
    if (targetHouseId) {
      filter.boardingHouseId = targetHouseId;
    }

    if (search && search.trim()) {
      const safeSearch = escapeRegex(search.trim());
      filter.$or = [
        { roomNumber: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    if (minArea || maxArea) {
      filter.area = {};
      if (minArea) filter.area.$gte = Number(minArea);
      if (maxArea) filter.area.$lte = Number(maxArea);
    }

    if (page) {
      const pageNum = Math.max(1, Number(page));
      const limitNum = Math.max(1, Number(limit) || 6);
      const total = await Room.countDocuments(filter);
      const rooms = await Room.find(filter)
        .populate('boardingHouseId', 'name address landlordId')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum);

      return res.status(200).json({
        rooms,
        total,
        page: pageNum,
        totalPages: Math.ceil(total / limitNum),
      });
    }

    const rooms = await Room.find(filter)
      .populate('boardingHouseId', 'name address landlordId')
      .sort({ createdAt: -1 });

    res.status(200).json(rooms);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Tham số lọc không hợp lệ' });
    }
    res.status(500).json({ message: 'Lỗi lấy danh sách phòng', error: error.message });
  }
});

router.post('/reconcile-stale-status', protect, authorizeRoles('landlord'), async (req, res) => {
  try {
    const houseIds = await BoardingHouse.find({ landlordId: req.user._id }).distinct('_id');
    const occupiedRooms = await Room.find({
      boardingHouseId: { $in: houseIds },
      status: 'Đang thuê',
    })
      .select('_id acceptedContactId')
      .lean();

    if (occupiedRooms.length === 0) {
      return res.status(200).json({ resetCount: 0 });
    }

    const roomIds = occupiedRooms.map((room) => room._id);
    const contractRoomIds = await Contract.distinct('roomId', {
      roomId: { $in: roomIds },
      status: 'active',
    });
    const protectedRoomIds = new Set(contractRoomIds.map(String));
    const staleRooms = occupiedRooms.filter(
      (room) => !protectedRoomIds.has(String(room._id))
    );

    if (staleRooms.length === 0) {
      return res.status(200).json({ resetCount: 0 });
    }

    const result = await Room.updateMany(
      {
        _id: { $in: staleRooms.map((room) => room._id) },
        boardingHouseId: { $in: houseIds },
        status: 'Đang thuê',
        $or: staleRooms.map((room) => ({
          _id: room._id,
          acceptedContactId: room.acceptedContactId || null,
        })),
      },
      { $set: { status: 'Trống', acceptedContactId: null } }
    );

    res.status(200).json({ resetCount: result.modifiedCount || 0 });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi đồng bộ trạng thái phòng', error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const room = await Room.findById(req.params.id).populate('boardingHouseId', 'name address');
    if (!room) {
      return res.status(404).json({ message: 'Không tìm thấy phòng' });
    }
    res.status(200).json(room);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'ID phòng không hợp lệ' });
    }
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

router.post('/', protect, authorizeRoles('landlord'), async (req, res) => {
  try {
    const {
      boardingHouseId,
      roomNumber,
      price,
      area,
      electricityPrice,
      waterPrice,
      serviceFee,
      status,
      description,
      images,
    } = req.body;

    if (!boardingHouseId || !roomNumber || price == null || area == null) {
      return res.status(400).json({
        message: 'Vui lòng nhập đầy đủ dãy trọ (boardingHouseId), số phòng, giá và diện tích',
      });
    }

    const house = await BoardingHouse.findById(boardingHouseId);
    if (!house) {
      return res.status(404).json({ message: 'Không tìm thấy dãy trọ' });
    }

    if (house.landlordId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Bạn không có quyền thêm phòng vào dãy trọ này' });
    }

    const newRoom = await Room.create({
      boardingHouseId,
      roomNumber,
      price,
      area,
      electricityPrice,
      waterPrice,
      serviceFee,
      status: status || 'Trống',
      description,
      images,
    });

    res.status(201).json(newRoom);
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Lỗi tạo phòng mới', error: error.message });
  }
});

router.put('/:id', protect, authorizeRoles('landlord'), async (req, res) => {
  try {
    const existingRoom = await Room.findById(req.params.id);
    if (!existingRoom) {
      return res.status(404).json({ message: 'Không tìm thấy phòng để cập nhật' });
    }

    const currentHouse = await BoardingHouse.findById(existingRoom.boardingHouseId);
    if (!currentHouse) {
      return res.status(404).json({ message: 'Không tìm thấy dãy trọ của phòng này' });
    }

    if (currentHouse.landlordId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Bạn không có quyền chỉnh sửa phòng này' });
    }

    const allowedFields = [
      'boardingHouseId',
      'roomNumber',
      'price',
      'area',
      'electricityPrice',
      'waterPrice',
      'serviceFee',
      'status',
      'description',
      'images',
    ];
    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    if (updates.status === 'Trống') {
      updates.acceptedContactId = null;
    }

    if (updates.boardingHouseId !== undefined) {
      if (!String(updates.boardingHouseId).trim()) {
        return res.status(400).json({ message: 'boardingHouseId không được để trống' });
      }
      if (String(updates.boardingHouseId) !== existingRoom.boardingHouseId.toString()) {
        const targetHouse = await BoardingHouse.findById(updates.boardingHouseId);
        if (!targetHouse) {
          return res.status(404).json({ message: 'Không tìm thấy dãy trọ đích' });
        }
        if (targetHouse.landlordId.toString() !== req.user._id.toString()) {
          return res.status(403).json({ message: 'Bạn không có quyền chuyển phòng sang dãy trọ này' });
        }
      }
    }

    const updatedRoom = await Room.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    res.status(200).json(updatedRoom);
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Lỗi cập nhật phòng', error: error.message });
  }
});

router.delete('/:id', protect, authorizeRoles('landlord'), async (req, res) => {
  try {
    const existingRoom = await Room.findById(req.params.id);
    if (!existingRoom) {
      return res.status(404).json({ message: 'Không tìm thấy phòng để xóa' });
    }

    const house = await BoardingHouse.findById(existingRoom.boardingHouseId);
    if (!house) {
      return res.status(404).json({ message: 'Không tìm thấy dãy trọ của phòng này' });
    }

    if (house.landlordId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Bạn không có quyền xóa phòng này' });
    }

    if (existingRoom.status !== 'Trống') {
      return res.status(409).json({ message: 'Chỉ có thể xóa phòng đang ở trạng thái Trống' });
    }

    const activeContract = await Contract.exists({ roomId: existingRoom._id, status: 'active' });
    if (activeContract) {
      return res.status(409).json({ message: 'Không thể xóa phòng đang có hợp đồng hiệu lực' });
    }

    const deletedRoom = await Room.findOneAndDelete({
      _id: existingRoom._id,
      status: 'Trống',
    });
    if (!deletedRoom) {
      return res.status(409).json({ message: 'Trạng thái phòng đã thay đổi; hãy tải lại danh sách' });
    }

    await Contact.deleteMany({ roomId: deletedRoom._id });
    res.status(200).json({ message: 'Đã xóa phòng thành công' });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'ID phòng không hợp lệ' });
    }
    res.status(500).json({ message: 'Lỗi xóa phòng', error: error.message });
  }
});

export default router;
