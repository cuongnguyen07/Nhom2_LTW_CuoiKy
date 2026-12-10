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