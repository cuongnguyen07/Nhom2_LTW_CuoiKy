import express from "express";
import House from "../models/House.js";
const router = express.Router();

router.get("/", async (req, res) => {
    try {
        const houses = (await House.find()).sort({ createdAt: -1 });
        res.status(200).json(houses);
    } catch (error) {
        res.status(500).json({message:"Lỗi khi lấy danh sách nhà", error: error.message});
    }
});

router.post("/", async (req, res) => {
    try {
        const { name, address, description } = req.body;
        if (!name || !address) {
            return res.status(400).json({ message: "Tên và địa chỉ là bắt buộc. Xin vui lòng nhập đầy đủ thông tin." });
        }
        const newHouse = await House.create({ name, address, description });
        res.status(201).json(newHouse);
    } catch (error) {
        res.status(500).json({message:"Lỗi tạo dãy trọ", error: error.message});
    }
});
export default router;