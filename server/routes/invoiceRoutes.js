import express from 'express';
import {
  listInvoices,
  getInvoiceIssueOptions,
  getInvoiceById,
} from '../controllers/invoiceQueryController.js';
import {
  createInvoice,
  createInvoicesBatch,
} from '../controllers/invoiceIssueController.js';
import {
  markInvoicePaid,
  exportInvoicePdf,
  remindInvoice,
} from '../controllers/invoiceActionController.js';
import { getRevenueStats } from '../controllers/invoiceStatsController.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import { checkRole } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.use(verifyToken);

router.get('/options', checkRole('landlord'), getInvoiceIssueOptions);
router.get('/stats/revenue', checkRole('landlord'), getRevenueStats);
router.post('/batch', checkRole('landlord'), createInvoicesBatch);

router.get('/', listInvoices);
router.post('/', checkRole('landlord'), createInvoice);
router.get('/:id', getInvoiceById);
router.get('/:id/pdf', exportInvoicePdf);
router.patch('/:id/pay', checkRole('landlord'), markInvoicePaid);
router.post('/:id/remind', checkRole('landlord'), remindInvoice);

export default router;
