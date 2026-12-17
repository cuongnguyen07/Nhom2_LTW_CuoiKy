import express from 'express';
import { getUtilitiesForMonth, bulkSaveUtilities } from '../controllers/utilityController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorizeRoles('landlord'));

router.get('/', getUtilitiesForMonth);
router.post('/bulk', bulkSaveUtilities);

export default router;
