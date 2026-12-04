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

// Tất cả API hợp đồng đều yêu cầu đăng nhập
router.use(protect);

// Route cho Người thuê (tenant)
router.get('/my', authorizeRoles('tenant'), getMyContracts);
router.get('/rooms/:roomId', authorizeRoles('tenant', 'landlord'), getContractRoomDetail);

// Route cho Chủ trọ (landlord)
router.get('/available-rooms', authorizeRoles('landlord'), getAvailableRoomsForContract);
router.get('/tenants', authorizeRoles('landlord'), getTenantsForContract);
router.get('/', authorizeRoles('landlord'), getLandlordContracts);
router.post('/', authorizeRoles('landlord'), createContract);
router.patch('/:id/terminate', authorizeRoles('landlord'), terminateContract);

// Chi tiết hợp đồng (chủ trọ sở hữu dãy trọ hoặc chính người thuê đứng tên)
router.get('/:id', authorizeRoles('tenant', 'landlord'), getContractById);

export default router;
