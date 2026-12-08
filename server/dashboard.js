import { Router } from 'express';
import { Invoice, Room, MaintenanceRequest } from './models.js';
import { assertRole, fail, objectId, yearWindow } from './policy.js';
import { ownerObjectId } from './repairs.js';
export const dashboardRouter = Router();
export const invoiceRouter = Router();
dashboardRouter.get('/', async (req, res) => {
  assertRole(req.user, 'landlord');
  const year = Number(req.query.year ?? new Date().getFullYear());
  const { start, end } = yearWindow(year);
  const landlordId = ownerObjectId(req.user);
  // Match ownership before reading invoices. No client-supplied landlord ID is trusted.
  const [rooms, revenue, repairs] = await Promise.all([
    Room.aggregate([{ $match: { landlordId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Room.aggregate([
      { $match: { landlordId } },
      { $lookup: { from: Invoice.collection.name, let: { room: '$_id' }, pipeline: [
        { $match: { status: 'paid', paidAt: { $gte: start, $lt: end }, $expr: { $eq: ['$roomId', '$$room'] } } },
        { $project: { total: 1, paidAt: 1 } }
      ], as: 'payments' } },
      { $unwind: '$payments' },
      { $group: { _id: { $month: { date: '$payments.paidAt', timezone: 'Asia/Ho_Chi_Minh' } }, amount: { $sum: '$payments.total' }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]),
    Room.aggregate([{ $match: { landlordId } }, { $lookup: { from: MaintenanceRequest.collection.name, localField: '_id', foreignField: 'roomId', as: 'repairs' } }, { $unwind: '$repairs' }, { $group: { _id: '$repairs.status', count: { $sum: 1 } } }])
  ]);
  const byStatus = Object.fromEntries(rooms.map(row => [row._id, row.count]));
  const months = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, label: `T${i + 1}`, amount: revenue.find(r => r._id === i + 1)?.amount ?? 0 }));
  const totalRooms = rooms.reduce((sum, r) => sum + r.count, 0);
  res.json({ success: true, data: { year, totalRooms, availableRooms: byStatus.available ?? 0, occupiedRooms: byStatus.occupied ?? 0, maintenanceRooms: byStatus.maintenance ?? 0, occupancyRate: totalRooms ? Math.round((byStatus.occupied ?? 0) / totalRooms * 1000) / 10 : 0, collectedRevenue: months.reduce((sum, m) => sum + m.amount, 0), pendingRepairs: repairs.find(r => r._id === 'pending')?.count ?? 0, monthlyRevenue: months } });
});
// Integration contract for the group invoice module: always check resource ownership.
invoiceRouter.get('/:id', async (req, res) => {
  objectId(req.params.id);
  const invoice = await Invoice.findById(req.params.id).lean();
  if (!invoice) fail(404, 'Không tìm thấy hóa đơn.');
  const allowed = req.user.role === 'tenant' ? String(invoice.tenantId) === String(req.user._id) : await Room.exists({ _id: invoice.roomId, landlordId: req.user._id });
  if (!allowed) fail(403, 'Bạn không được xem hóa đơn của phòng này.');
  res.json({ success: true, data: invoice });
});
