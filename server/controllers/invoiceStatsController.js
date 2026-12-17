import Invoice from '../models/Invoice.js';
import Room from '../models/Room.js';
import BoardingHouse from '../models/BoardingHouse.js';

export const getRevenueStats = async (req, res, next) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    const houses = await BoardingHouse.find({ landlordId: req.user._id }).select('_id');
    const rooms = await Room.find({
      boardingHouseId: { $in: houses.map((h) => h._id) },
    }).select('_id');
    const roomIds = rooms.map((r) => r._id);

    const aggregated = await Invoice.aggregate([
      {
        $match: {
          roomId: { $in: roomIds },
          year,
        },
      },
      {
        $group: {
          _id: '$month',
          collectedRevenue: {
            $sum: {
              $cond: [{ $eq: ['$status', 'Đã thu'] }, '$totalAmount', 0],
            },
          },
          unpaidDebt: {
            $sum: {
              $cond: [{ $eq: ['$status', 'Chưa thu'] }, '$totalAmount', 0],
            },
          },
          totalBilled: { $sum: '$totalAmount' },
          invoiceCount: { $sum: 1 },
          paidCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Đã thu'] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const monthMap = new Map(aggregated.map((item) => [item._id, item]));
    const monthly = Array.from({ length: 12 }, (_, idx) => {
      const m = idx + 1;
      const found = monthMap.get(m);
      return {
        month: m,
        label: `T${m}`,
        collectedRevenue: found ? found.collectedRevenue : 0,
        unpaidDebt: found ? found.unpaidDebt : 0,
        totalBilled: found ? found.totalBilled : 0,
        invoiceCount: found ? found.invoiceCount : 0,
        paidCount: found ? found.paidCount : 0,
      };
    });

    const summary = monthly.reduce(
      (acc, cur) => ({
        totalCollected: acc.totalCollected + cur.collectedRevenue,
        totalUnpaid: acc.totalUnpaid + cur.unpaidDebt,
        totalInvoices: acc.totalInvoices + cur.invoiceCount,
        totalPaidInvoices: acc.totalPaidInvoices + cur.paidCount,
      }),
      { totalCollected: 0, totalUnpaid: 0, totalInvoices: 0, totalPaidInvoices: 0 }
    );

    res.status(200).json({
      success: true,
      data: { year, summary, monthly },
    });
  } catch (error) {
    next(error);
  }
};
