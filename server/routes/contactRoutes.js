import express from "express";
import Contact from "../models/Contact.js";
const router = express.Router();

router.post("/", async (req, res) => {
    try {
        const {roomId, name, phone, message} = req.body;
        if(!name || !phone) {
            return res.status(400).json({message: "Tên và số điện thoại là bắt buộc. Xin vui lòng nhập đầy đủ thông tin."});
        }

        const newContact = await Contact.create({roomId, name, phone, message});
        res.status(201).json({message: "Gửi liên hệ thành công. Chúng tôi sẽ liên hệ với bạn sớm nhất có thể.", data: newContact});
    } catch (error) {
        res.status(500).json({message:"Lỗi khi gửi liên hệ", error: error.message});
    }
});

router.get("/", async (req, res) => {
    try {
        const contacts = await Contact.find()
      .populate('roomId', 'roomNumber title')
      .sort({ createdAt: -1 });

    res.status(200).json(contacts);
  } catch (error) {
    res.status(500).json({ message: 'Loi lay danh sach lien he', error: error.message });
  }
});

export default router;
