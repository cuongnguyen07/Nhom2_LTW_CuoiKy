import express from 'express';
import House from '../models/House.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const houses = await House.find().sort({ createdAt: -1 });
    res.status(200).json(houses);
  } catch (error) {
    res.status(500).json({ message: 'Loi lay danh sach day tro', error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const house = await House.findById(req.params.id);
    if (!house) {
      return res.status(404).json({ message: 'Khong tim thay day tro' });
    }
    res.status(200).json(house);
  } catch (error) {
    res.status(500).json({ message: 'Loi server', error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, address, description } = req.body;
    if (!name || !address) {
      return res.status(400).json({ message: 'Vui long nhap ten va dia chi day tro' });
    }

    const newHouse = await House.create({ name, address, description });
    res.status(201).json(newHouse);
  } catch (error) {
    res.status(500).json({ message: 'Loi tao day tro', error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const updatedHouse = await House.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!updatedHouse) {
      return res.status(404).json({ message: 'Khong tim thay day tro de cap nhat' });
    }

    res.status(200).json(updatedHouse);
  } catch (error) {
    res.status(500).json({ message: 'Loi cap nhat day tro', error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const deletedHouse = await House.findByIdAndDelete(req.params.id);
    if (!deletedHouse) {
      return res.status(404).json({ message: 'Khong tim thay day tro de xoa' });
    }
    res.status(200).json({ message: 'Da xoa day tro thanh cong' });
  } catch (error) {
    res.status(500).json({ message: 'Loi xoa day tro', error: error.message });
  }
});

export default router;