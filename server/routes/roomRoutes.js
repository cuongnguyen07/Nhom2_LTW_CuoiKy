import express from 'express';
import Room from '../models/Room.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { search, minPrice, maxPrice, minArea, maxArea, status, houseId, page, limit } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      filter.status = status;
    } else if (!status) {
      filter.status = 'available';
    }

    if (houseId) {
      filter.houseId = houseId;
    }

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { roomNumber: { $regex: search, $options: 'i' } },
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
        .populate('houseId', 'name address')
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
      .populate('houseId', 'name address')
      .sort({ createdAt: -1 });

    res.status(200).json(rooms);
  } catch (error) {
    res.status(500).json({ message: 'Loi lay danh sach phong', error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const room = await Room.findById(req.params.id).populate('houseId', 'name address');
    if (!room) {
      return res.status(404).json({ message: 'Khong tim thay phong' });
    }
    res.status(200).json(room);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'ID phong khong hop le' });
    }
    res.status(500).json({ message: 'Loi server', error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { houseId, roomNumber, title, price, area, status, description } = req.body;
    if (!roomNumber || !title || price == null || area == null) {
      return res.status(400).json({ message: 'Vui long nhap day du so phong, tieu de, gia va dien tich' });
    }

    const newRoom = await Room.create({
      houseId,
      roomNumber,
      title,
      price,
      area,
      status: status || 'available',
      description,
    });

    res.status(201).json(newRoom);
  } catch (error) {
    res.status(500).json({ message: 'Loi tao phong moi', error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const updatedRoom = await Room.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!updatedRoom) {
      return res.status(404).json({ message: 'Khong tim thay phong de cap nhat' });
    }

    res.status(200).json(updatedRoom);
  } catch (error) {
    res.status(500).json({ message: 'Loi cap nhat phong', error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const deletedRoom = await Room.findByIdAndDelete(req.params.id);
    if (!deletedRoom) {
      return res.status(404).json({ message: 'Khong tim thay phong de xoa' });
    }
    res.status(200).json({ message: 'Da xoa phong thanh cong' });
  } catch (error) {
    res.status(500).json({ message: 'Loi xoa phong', error: error.message });
  }
});

export default router;