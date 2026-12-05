import express from 'express';
import {
  createContract,
  getAvailableRoomsForContract,
  getContractById,
  getContractRoomDetail,
  getLandlordContracts,
  getMyContracts,
  getTenantsForContract,
  terminateContract,
} from '../controllers/contractController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/my', authorizeRoles('tenant'), getMyContracts);
router.get('/rooms/:roomId', authorizeRoles('tenant', 'landlord'), getContractRoomDetail);

router.get('/available-rooms', authorizeRoles('landlord'), getAvailableRoomsForContract);
router.get('/tenants', authorizeRoles('landlord'), getTenantsForContract);
router.get('/', authorizeRoles('landlord'), getLandlordContracts);
router.post('/', authorizeRoles('landlord'), createContract);
router.patch('/:id/terminate', authorizeRoles('landlord'), terminateContract);

router.get('/:id', authorizeRoles('tenant', 'landlord'), getContractById);

export default router;
