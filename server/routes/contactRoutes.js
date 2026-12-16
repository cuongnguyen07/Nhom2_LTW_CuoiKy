import express from 'express';
import Contact from '../models/Contact.js';

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { roomId, fullName, phone, message } = req.body;

    if (!fullName || !phone) {
      return res.status(400).json({ message: 'Vui long nhap ho ten va so dien thoai' });
    }

    const phoneRegex = /^(0|\+84)[0-9]{9,10}$/;
    if (!phoneRegex.test(phone.trim())) {
      return res.status(400).json({ message: 'So dien thoai khong dung dinh dang' });
    }

    const newContact = await Contact.create({
      roomId,
      fullName: fullName.trim(),
      phone: phone.trim(),
      message: message ? message.trim() : '',
    });

    res.status(201).json({
      message: 'Gui thong tin lien he thanh cong',
      data: newContact,
    });
  } catch (error) {
    res.status(500).json({ message: 'Loi gui lien he', error: error.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const contacts = await Contact.find()
      .populate('roomId', 'roomNumber title')
      .sort({ createdAt: -1 });

    res.status(200).json(contacts);
  } catch (error) {
    res.status(500).json({ message: 'Loi lay danh sach lien he', error: error.message });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'contacted'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Trang thai xu ly khong hop le' });
    }

    const updatedContact = await Contact.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!updatedContact) {
      return res.status(404).json({ message: 'Khong tim thay yeu cau lien he' });
    }

    res.status(200).json(updatedContact);
  } catch (error) {
    res.status(500).json({ message: 'Loi cap nhat trang thai lien he', error: error.message });
  }
});

export default router;