import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import {
  getMyRepairRooms,
  listMaintenanceRequests,
  getMaintenanceRequestById,
  uploadRepairImage,
  createMaintenanceRequest,
  updateMaintenanceRequest,
  deleteMaintenanceRequest,
  updateMaintenanceStatus,
} from '../controllers/maintenanceController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const uploadDir = path.resolve(process.cwd(), 'uploads', 'repairs');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `repair-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      const err = new Error('Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP');
      err.statusCode = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

const router = express.Router();

router.use(protect);

router.get('/my-rooms', getMyRepairRooms);
router.post('/upload', authorizeRoles('tenant'), upload.single('image'), uploadRepairImage);
router.get('/', listMaintenanceRequests);
router.post('/', authorizeRoles('tenant'), createMaintenanceRequest);
router.get('/:id', getMaintenanceRequestById);
router.patch('/:id', authorizeRoles('tenant'), updateMaintenanceRequest);
router.delete('/:id', authorizeRoles('tenant'), deleteMaintenanceRequest);
router.patch('/:id/status', authorizeRoles('landlord'), updateMaintenanceStatus);

export default router;
