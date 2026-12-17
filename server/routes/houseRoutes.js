import express from 'express';
import BoardingHouse from '../models/BoardingHouse.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const houses = await BoardingHouse.find().sort({ createdAt: -1 });
    res.status(200).json(houses);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi lấy danh sách dãy trọ', error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const house = await BoardingHouse.findById(req.params.id);
    if (!house) {
      return res.status(404).json({ message: 'Không tìm thấy dãy trọ' });
    }
    res.status(200).json(house);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'ID dãy trọ không hợp lệ' });
    }
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

router.post('/', protect, authorizeRoles('landlord'), async (req, res) => {
  try {
    const { name, address, description } = req.body;
    if (!name || !address) {
      return res.status(400).json({ message: 'Vui lòng nhập đủ tên và địa chỉ dãy trọ' });
    }

    const newHouse = await BoardingHouse.create({
      name,
      address,
      description,
      landlordId: req.user._id,
    });
    res.status(201).json(newHouse);
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Lỗi tạo dãy trọ', error: error.message });
  }
});

router.put('/:id', protect, authorizeRoles('landlord'), async (req, res) => {
  try {
    const house = await BoardingHouse.findById(req.params.id);
    if (!house) {
      return res.status(404).json({ message: 'Không tìm thấy dãy trọ' });
    }

    if (house.landlordId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Bạn không có quyền chỉnh sửa dãy trọ này' });
    }

    const { name, address, description } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (address !== undefined) updates.address = address;
    if (description !== undefined) updates.description = description;

    const updatedHouse = await BoardingHouse.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    res.status(200).json(updatedHouse);
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Lỗi cập nhật dãy trọ', error: error.message });
  }
});

router.delete('/:id', protect, authorizeRoles('landlord'), async (req, res) => {
  try {
    const house = await BoardingHouse.findById(req.params.id);
    if (!house) {
      return res.status(404).json({ message: 'Không tìm thấy dãy trọ' });
    }

    if (house.landlordId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Bạn không có quyền xóa dãy trọ này' });
    }

    await BoardingHouse.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Đã xóa dãy trọ thành công' });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'ID dãy trọ không hợp lệ' });
    }
    res.status(500).json({ message: 'Lỗi xóa dãy trọ', error: error.message });
  }
});

export default router;
