import mongoose from 'mongoose';
import Contract from '../models/Contract.js';
import Room from '../models/Room.js';
import BoardingHouse from '../models/BoardingHouse.js';
import User from '../models/User.js';

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const getLandlordHouseIds = async (landlordId) => {
  const houses = await BoardingHouse.find({ landlordId }).select('_id');
  return houses.map((h) => h._id);
};

const verifyLandlordOwnsRoom = async (room, landlordId) => {
  const house = await BoardingHouse.findById(room.boardingHouseId).select('landlordId');
  return house && house.landlordId.toString() === landlordId.toString();
};

export const getLandlordContracts = async (req, res, next) => {
  try {
    const houseIds = await getLandlordHouseIds(req.user._id);
    const rooms = await Room.find({ boardingHouseId: { $in: houseIds } }).select('_id');
    const roomIds = rooms.map((r) => r._id);

    const query = { roomId: { $in: roomIds } };
    if (req.query.status && ['active', 'terminated'].includes(req.query.status)) {
      query.status = req.query.status;
    }

    let [contracts, activeCount, terminatedCount] = await Promise.all([
      Contract.find(query)
        .populate({
          path: 'roomId',
          select: 'roomNumber price area electricityPrice waterPrice serviceFee status boardingHouseId',
          populate: { path: 'boardingHouseId', select: 'name address' },
        })
        .populate('tenantId', 'fullName email phone cccd role')
        .sort({ createdAt: -1 }),
      Contract.countDocuments({ roomId: { $in: roomIds }, status: 'active' }),
      Contract.countDocuments({ roomId: { $in: roomIds }, status: 'terminated' }),
    ]);

    const search = req.query.search?.trim().toLowerCase();
    if (search) {
      contracts = contracts.filter((c) => {
        const roomNumber = c.roomId?.roomNumber?.toLowerCase() || '';
        const houseName = c.roomId?.boardingHouseId?.name?.toLowerCase() || '';
        const tenantName = c.tenantId?.fullName?.toLowerCase() || '';
        const tenantPhone = c.tenantId?.phone?.toLowerCase() || '';
        return (
          roomNumber.includes(search) ||
          houseName.includes(search) ||
          tenantName.includes(search) ||
          tenantPhone.includes(search)
        );
      });
    }

    res.status(200).json({
      success: true,
      count: contracts.length,
      summary: {
        total: activeCount + terminatedCount,
        active: activeCount,
        terminated: terminatedCount,
      },
      data: contracts,
    });
  } catch (error) {
    next(error);
  }
};

export const getAvailableRoomsForContract = async (req, res, next) => {
  try {
    const houseIds = await getLandlordHouseIds(req.user._id);
    const activeRoomIds = await Contract.distinct('roomId', { status: 'active' });

    const rooms = await Room.find({
      boardingHouseId: { $in: houseIds },
      status: 'Trống',
      _id: { $nin: activeRoomIds },
    })
      .populate('boardingHouseId', 'name address')
      .sort({ roomNumber: 1 });

    res.status(200).json({
      success: true,
      count: rooms.length,
      data: rooms,
    });
  } catch (error) {
    next(error);
  }
};

export const getTenantsForContract = async (req, res, next) => {
  try {
    const tenants = await User.find({ role: 'tenant' })
      .select('fullName email phone cccd role')
      .sort({ fullName: 1 });

    res.status(200).json({
      success: true,
      count: tenants.length,
      data: tenants,
    });
  } catch (error) {
    next(error);
  }
};

export const createContract = async (req, res, next) => {
  try {
    const { roomId, tenantId, startDate, endDate, deposit, rentPrice } = req.body;

    if (!roomId || !tenantId || !startDate || !endDate || deposit === undefined) {
      return next(createHttpError(400, 'Vui lòng cung cấp đầy đủ phòng, người thuê, ngày bắt đầu, ngày kết thúc và tiền cọc'));
    }

    if (!mongoose.Types.ObjectId.isValid(roomId) || !mongoose.Types.ObjectId.isValid(tenantId)) {
      return next(createHttpError(400, 'ID phòng hoặc người thuê không hợp lệ'));
    }

    const parsedStart = new Date(startDate);
    const parsedEnd = new Date(endDate);
    if (Number.isNaN(parsedStart.getTime()) || Number.isNaN(parsedEnd.getTime())) {
      return next(createHttpError(400, 'Ngày bắt đầu hoặc ngày kết thúc không hợp lệ'));
    }
    if (parsedEnd <= parsedStart) {
      return next(createHttpError(400, 'Ngày kết thúc hợp đồng phải sau ngày bắt đầu'));
    }

    const numericDeposit = Number(deposit);
    if (Number.isNaN(numericDeposit) || numericDeposit < 0) {
      return next(createHttpError(400, 'Tiền cọc phải là số không âm'));
    }

    const room = await Room.findById(roomId);
    if (!room) {
      return next(createHttpError(404, 'Không tìm thấy phòng'));
    }

    const ownsRoom = await verifyLandlordOwnsRoom(room, req.user._id);
    if (!ownsRoom) {
      return next(createHttpError(403, 'Bạn không có quyền tạo hợp đồng cho phòng thuộc dãy trọ khác'));
    }

    const tenant = await User.findById(tenantId).select('-password');
    if (!tenant || tenant.role !== 'tenant') {
      return next(createHttpError(400, 'Người thuê không tồn tại hoặc không có vai trò tenant'));
    }

    const existingActiveContract = await Contract.findOne({ roomId, status: 'active' });
    if (existingActiveContract) {
      return next(
        createHttpError(400, 'Phòng này đang có hợp đồng hiệu lực, không thể tạo hợp đồng mới')
      );
    }

    if (room.status !== 'Trống') {
      return next(
        createHttpError(
          400,
          `Phòng đang ở trạng thái "${room.status}", chỉ có thể tạo hợp đồng cho phòng Trống`
        )
      );
    }

    const numericRentPrice =
      rentPrice !== undefined && rentPrice !== '' ? Number(rentPrice) : room.price;
    if (Number.isNaN(numericRentPrice) || numericRentPrice < 0) {
      return next(createHttpError(400, 'Giá thuê phòng phải là số không âm'));
    }

    const updatedRoom = await Room.findOneAndUpdate(
      { _id: roomId, status: 'Trống' },
      { $set: { status: 'Đang thuê' } },
      { returnDocument: 'after' }
    );
    if (!updatedRoom) {
      return next(createHttpError(400, 'Phòng không còn ở trạng thái Trống để tạo hợp đồng'));
    }

    let contract;
    try {
      contract = await Contract.create({
        roomId,
        tenantId,
        startDate: parsedStart,
        endDate: parsedEnd,
        deposit: numericDeposit,
        rentPrice: numericRentPrice,
        status: 'active',
      });
    } catch (createErr) {
      await Room.findByIdAndUpdate(roomId, { $set: { status: 'Trống' } });
      if (createErr.code === 11000) {
        return next(
          createHttpError(400, 'Phòng này đang có hợp đồng hiệu lực, không thể tạo hợp đồng mới')
        );
      }
      throw createErr;
    }

    const populatedContract = await Contract.findById(contract._id)
      .populate({
        path: 'roomId',
        select: 'roomNumber price area electricityPrice waterPrice serviceFee status boardingHouseId',
        populate: { path: 'boardingHouseId', select: 'name address' },
      })
      .populate('tenantId', 'fullName email phone cccd role');

    res.status(201).json({
      success: true,
      message: `Tạo hợp đồng thành công. Phòng ${updatedRoom.roomNumber} đã chuyển sang trạng thái Đang thuê.`,
      data: populatedContract,
    });
  } catch (error) {
    next(error);
  }
};

export const terminateContract = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(createHttpError(400, 'ID hợp đồng không hợp lệ'));
    }

    const contract = await Contract.findById(id);
    if (!contract) {
      return next(createHttpError(404, 'Không tìm thấy hợp đồng'));
    }

    const room = await Room.findById(contract.roomId);
    if (!room) {
      return next(createHttpError(404, 'Không tìm thấy phòng gắn với hợp đồng'));
    }

    const ownsRoom = await verifyLandlordOwnsRoom(room, req.user._id);
    if (!ownsRoom) {
      return next(createHttpError(403, 'Bạn không có quyền kết thúc hợp đồng thuộc dãy trọ khác'));
    }

    if (contract.status === 'terminated') {
      return next(createHttpError(400, 'Hợp đồng này đã được kết thúc trước đó'));
    }

    contract.status = 'terminated';
    await contract.save();

    const updatedRoom = await Room.findByIdAndUpdate(
      contract.roomId,
      { $set: { status: 'Trống' } },
      { returnDocument: 'after' }
    );

    const populatedContract = await Contract.findById(contract._id)
      .populate({
        path: 'roomId',
        select: 'roomNumber price area electricityPrice waterPrice serviceFee status boardingHouseId',
        populate: { path: 'boardingHouseId', select: 'name address' },
      })
      .populate('tenantId', 'fullName email phone cccd role');

    res.status(200).json({
      success: true,
      message: `Đã kết thúc hợp đồng. Phòng ${updatedRoom.roomNumber} đã chuyển về trạng thái Trống.`,
      data: populatedContract,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyContracts = async (req, res, next) => {
  try {
    const contracts = await Contract.find({ tenantId: req.user._id })
      .populate({
        path: 'roomId',
        select:
          'roomNumber price area electricityPrice waterPrice serviceFee status description images boardingHouseId',
        populate: {
          path: 'boardingHouseId',
          select: 'name address description landlordId',
          populate: { path: 'landlordId', select: 'fullName phone email' },
        },
      })
      .populate('tenantId', 'fullName email phone cccd role')
      .sort({ createdAt: -1 });

    const activeContract = contracts.find((c) => c.status === 'active') || null;
    const historyContracts = contracts.filter((c) => c.status === 'terminated');

    res.status(200).json({
      success: true,
      data: {
        activeContract,
        room: activeContract?.roomId || null,
        history: historyContracts,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getContractRoomDetail = async (req, res, next) => {
  try {
    const { roomId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(roomId)) {
      return next(createHttpError(400, 'ID phòng không hợp lệ'));
    }

    const room = await Room.findById(roomId).populate({
      path: 'boardingHouseId',
      select: 'name address description landlordId',
      populate: { path: 'landlordId', select: 'fullName phone email' },
    });
    if (!room) {
      return next(createHttpError(404, 'Không tìm thấy phòng'));
    }

    if (req.user.role === 'tenant') {
      const activeContract = await Contract.findOne({
        roomId,
        tenantId: req.user._id,
        status: 'active',
      }).populate('tenantId', 'fullName email phone cccd role');

      if (!activeContract) {
        return next(
          createHttpError(403, 'Bạn không có quyền xem thông tin phòng của người khác')
        );
      }

      return res.status(200).json({
        success: true,
        data: {
          room,
          contract: activeContract,
        },
      });
    }

    if (req.user.role === 'landlord') {
      const ownsRoom = await verifyLandlordOwnsRoom(room, req.user._id);
      if (!ownsRoom) {
        return next(createHttpError(403, 'Bạn không có quyền xem phòng thuộc dãy trọ khác'));
      }
      const activeContract = await Contract.findOne({ roomId, status: 'active' }).populate(
        'tenantId',
        'fullName email phone cccd role'
      );
      return res.status(200).json({
        success: true,
        data: { room, contract: activeContract },
      });
    }

    return next(createHttpError(403, 'Bạn không có quyền truy cập'));
  } catch (error) {
    next(error);
  }
};

export const getContractById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(createHttpError(400, 'ID hợp đồng không hợp lệ'));
    }

    const contract = await Contract.findById(id)
      .populate({
        path: 'roomId',
        select:
          'roomNumber price area electricityPrice waterPrice serviceFee status description images boardingHouseId',
        populate: { path: 'boardingHouseId', select: 'name address landlordId' },
      })
      .populate('tenantId', 'fullName email phone cccd role');

    if (!contract) {
      return next(createHttpError(404, 'Không tìm thấy hợp đồng'));
    }

    if (req.user.role === 'tenant') {
      if (contract.tenantId._id.toString() !== req.user._id.toString()) {
        return next(
          createHttpError(403, 'Bạn không có quyền xem hợp đồng của người thuê khác')
        );
      }
    } else if (req.user.role === 'landlord') {
      const landlordId = contract.roomId?.boardingHouseId?.landlordId;
      if (!landlordId || landlordId.toString() !== req.user._id.toString()) {
        return next(createHttpError(403, 'Bạn không có quyền xem hợp đồng thuộc dãy trọ khác'));
      }
    } else {
      return next(createHttpError(403, 'Bạn không có quyền truy cập'));
    }

    res.status(200).json({
      success: true,
      data: contract,
    });
  } catch (error) {
    next(error);
  }
};
