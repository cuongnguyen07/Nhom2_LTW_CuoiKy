import BoardingHouse from '../models/BoardingHouse.js';
import Room from '../models/Room.js';
import Invoice from '../models/Invoice.js';
import MaintenanceRequest from '../models/MaintenanceRequest.js';

export const getLandlordDashboard = async (req, res, next) => {
  try {
    const year = Number(req.query.year ?? new Date().getFullYear());
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return res.status(400).json({
        success: false,
        message: 'Năm thống kê phải từ 2000 đến 2100',
      });
    }

    const start = new Date(`${year}-01-01T00:00:00+07:00`);
    const end = new Date(`${year + 1}-01-01T00:00:00+07:00`);

    const houses = await BoardingHouse.find({ landlordId: req.user._id }).select('_id').lean();
    const houseIds = houses.map((h) => h._id);
    const rooms = await Room.find({ boardingHouseId: { $in: houseIds } }).select('_id status').lean();
    const roomIds = rooms.map((r) => r._id);

    const statusCounts = rooms.reduce((acc, r) => {
      acc[r.status] = (acc[r.status] || 0) + 1;
      return acc;
    }, {});

    const totalRooms = rooms.length;
    const availableRooms = statusCounts['Trống'] || 0;
    const occupiedRooms = statusCounts['Đang thuê'] || 0;
    const maintenanceRooms = statusCounts['Đang sửa'] || 0;
    const occupancyRate = totalRooms ? Math.round((occupiedRooms / totalRooms) * 1000) / 10 : 0;

    const [revenueRows, pendingRepairs] = await Promise.all([
      Invoice.aggregate([
        {
          $match: {
            roomId: { $in: roomIds },
            status: 'Đã thu',
            paidAt: { $gte: start, $lt: end },
          },
        },
        {
          $group: {
            _id: { $month: { date: '$paidAt', timezone: 'Asia/Ho_Chi_Minh' } },
            amount: { $sum: '$totalAmount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      MaintenanceRequest.countDocuments({
        roomId: { $in: roomIds },
        status: 'Mới',
      }),
    ]);

    const revenueMap = new Map(revenueRows.map((r) => [r._id, r]));
    const monthlyRevenue = Array.from({ length: 12 }, (_, idx) => {
      const m = idx + 1;
      const found = revenueMap.get(m);
      return {
        month: m,
        label: `T${m}`,
        amount: found ? found.amount : 0,
        count: found ? found.count : 0,
      };
    });

    const collectedRevenue = monthlyRevenue.reduce((sum, m) => sum + m.amount, 0);

    return res.status(200).json({
      success: true,
      data: {
        year,
        totalRooms,
        availableRooms,
        occupiedRooms,
        maintenanceRooms,
        occupancyRate,
        collectedRevenue,
        pendingRepairs,
        monthlyRevenue,
      },
    });
  } catch (error) {
    next(error);
  }
};
