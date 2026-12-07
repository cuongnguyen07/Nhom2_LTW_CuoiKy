import express from 'express';
import { getUtilitiesForMonth, bulkSaveUtilities } from '../controllers/utilityController.js';

const router = express.Router();

router.get('/', getUtilitiesForMonth);
router.post('/bulk', bulkSaveUtilities);

export default router;