import mongoose from 'mongoose';
import Room from '../models/Room.js';
import BoardingHouse from '../models/BoardingHouse.js';
import UtilityReading from '../models/UtilityReading.js';
import {
  calculateTieredElectricityFee,
  ELECTRICITY_TIERS,
} from '../config/electricityTariff.js';

export const getUtilitiesForMonth = async (req, res) => {
  try {
    const now = new Date();
    const month =
      req.query.month === undefined ? now.getMonth() + 1 : Number(req.query.month);
    const year =
      req.query.year === undefined ? now.getFullYear() : Number(req.query.year);

    if (!Number.isInteger(month) || month < 1 || month > 12) {
      return res.status(400).json({ message: 'Tháng không hợp lệ (phải từ 1 đến 12).' });
    }
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return res.status(400).json({ message: 'Năm không hợp lệ (phải từ 2000 đến 2100).' });
    }

    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;

    const houseFilter = req.user?._id ? { landlordId: req.user._id } : {};
    const landlordHouses = await BoardingHouse.find(houseFilter).select('_id').lean();
    const landlordHouseIds = landlordHouses.map((h) => h._id);

    const occupiedRooms = await Room.find({
      boardingHouseId: { $in: landlordHouseIds },
      status: { $in: ['Đang thuê', 'occupied', 'OCCUPIED'] },
    }).sort({ roomNumber: 1, name: 1 });

    const roomIds = occupiedRooms.map((r) => r._id);

    const [currentReadings, prevReadings] = await Promise.all([
      UtilityReading.find({ roomId: { $in: roomIds }, month, year }),
      UtilityReading.find({ roomId: { $in: roomIds }, month: prevMonth, year: prevYear }),
    ]);

    const currentMap = new Map(currentReadings.map((item) => [String(item.roomId), item]));
    const prevMap = new Map(prevReadings.map((item) => [String(item.roomId), item]));

    const result = occupiedRooms.map((room) => {
      const idStr = String(room._id);
      const curr = currentMap.get(idStr);
      const prev = prevMap.get(idStr);

      const oldElectricity = curr ? curr.oldElectricity : prev ? prev.newElectricity : 0;
      const oldWater = curr ? curr.oldWater : prev ? prev.newWater : 0;
      const electricityUsage =
        curr && curr.newElectricity >= oldElectricity
          ? curr.newElectricity - oldElectricity
          : 0;
      const electricityCharge = calculateTieredElectricityFee(electricityUsage);

      return {
        roomId: room._id,
        roomName: room.roomNumber || room.name || `Phòng ${idStr.slice(-4)}`,
        oldElectricity,
        newElectricity: curr ? curr.newElectricity : '',
        electricityUsage,
        electricityFee: electricityCharge.total,
        electricityBreakdown: electricityCharge.breakdown,
        oldWater,
        newWater: curr ? curr.newWater : '',
        isSaved: Boolean(curr),
      };
    });

    return res.status(200).json({
      month,
      year,
      items: result,
      electricityTiers: ELECTRICITY_TIERS,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Lỗi server khi tải dữ liệu điện nước', error: error.message });
  }
};

// POST /api/utilities/bulk
export const bulkSaveUtilities = async (req, res) => {
  try {
    const { month, year, readings } = req.body ?? {};
    const monthNumber = Number(month);
    const yearNumber = Number(year);

    if (
      !Number.isInteger(monthNumber) ||
      monthNumber < 1 ||
      monthNumber > 12 ||
      !Number.isInteger(yearNumber) ||
      yearNumber < 2000 ||
      yearNumber > 2100 ||
      !Array.isArray(readings) ||
      readings.length === 0
    ) {
      return res.status(400).json({ message: 'Dữ liệu tháng, năm hoặc danh sách phòng không hợp lệ.' });
    }

    const rowErrors = {};
    const validOperations = [];
    const seenRoomIds = new Set();

    const roomIds = readings
      .map((row) => row?.roomId)
      .filter((roomId, index, ids) => ids.indexOf(roomId) === index);
    const validObjectIds = roomIds.filter((roomId) => mongoose.isValidObjectId(roomId));

    const houseFilter = req.user?._id ? { landlordId: req.user._id } : {};
    const landlordHouses = await BoardingHouse.find(houseFilter).select('_id').lean();
    const landlordHouseIds = landlordHouses.map((h) => h._id);

    const occupiedRooms = await Room.find({
      _id: { $in: validObjectIds },
      boardingHouseId: { $in: landlordHouseIds },
      status: { $in: ['Đang thuê', 'occupied', 'OCCUPIED'] },
    }).select('_id');
    const occupiedRoomIds = new Set(occupiedRooms.map((room) => String(room._id)));

    const prevMonth = monthNumber === 1 ? 12 : monthNumber - 1;
    const prevYear = monthNumber === 1 ? yearNumber - 1 : yearNumber;
    const [currentReadings, prevReadings] = await Promise.all([
      UtilityReading.find({
        roomId: { $in: [...occupiedRoomIds] },
        month: monthNumber,
        year: yearNumber,
      }),
      UtilityReading.find({
        roomId: { $in: [...occupiedRoomIds] },
        month: prevMonth,
        year: prevYear,
      }),
    ]);
    const currentMap = new Map(currentReadings.map((item) => [String(item.roomId), item]));
    const prevMap = new Map(prevReadings.map((item) => [String(item.roomId), item]));

    for (const [index, row] of readings.entries()) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) {
        rowErrors[`invalid-row-${index}`] = {
          newElectricity: 'Dữ liệu phòng không hợp lệ.',
        };
        continue;
      }

      const { roomId, newElectricity, newWater } = row;
      const errors = {};

      const isElecEmpty =
        newElectricity === '' ||
        newElectricity === null ||
        newElectricity === undefined ||
        (typeof newElectricity === 'string' && newElectricity.trim() === '');
      const isWaterEmpty =
        newWater === '' ||
        newWater === null ||
        newWater === undefined ||
        (typeof newWater === 'string' && newWater.trim() === '');
      const roomIdString = String(roomId || '');

      if (seenRoomIds.has(roomIdString)) {
        rowErrors[roomIdString] = { newElectricity: 'Phòng này bị trùng trong danh sách lưu.' };
        continue;
      }
      seenRoomIds.add(roomIdString);

      if (!mongoose.isValidObjectId(roomId) || !occupiedRoomIds.has(roomIdString)) {
        rowErrors[roomIdString || 'unknown'] = {
          newElectricity: 'Phòng không hợp lệ hoặc không đang được thuê.',
        };
        continue;
      }

      const newElecNum = Number(newElectricity);
      const newWaterNum = Number(newWater);

      const current = currentMap.get(roomIdString);
      const previous = prevMap.get(roomIdString);
      const oldElecNum = current
        ? current.oldElectricity
        : previous
          ? previous.newElectricity
          : 0;
      const oldWaterNum = current
        ? current.oldWater
        : previous
          ? previous.newWater
          : 0;

      if (isElecEmpty && isWaterEmpty) continue;

      if (
        isElecEmpty ||
        !['number', 'string'].includes(typeof newElectricity) ||
        !Number.isFinite(newElecNum) ||
        !Number.isInteger(newElecNum) ||
        newElecNum < 0 ||
        newElecNum < oldElecNum
      ) {
        errors.newElectricity = `Số điện mới (${isElecEmpty ? 'trống' : newElecNum}) phải là số nguyên không âm và >= số cũ (${oldElecNum})`;
      }

      if (
        isWaterEmpty ||
        !['number', 'string'].includes(typeof newWater) ||
        !Number.isFinite(newWaterNum) ||
        newWaterNum < 0 ||
        newWaterNum < oldWaterNum
      ) {
        errors.newWater = `Số nước mới (${isWaterEmpty ? 'trống' : newWaterNum}) phải >= số cũ (${oldWaterNum})`;
      }

      if (Object.keys(errors).length > 0) {
        rowErrors[roomId] = errors;
      } else {
        validOperations.push({
          updateOne: {
            filter: { roomId, month: Number(month), year: Number(year) },
            update: {
              $set: {
                oldElectricity: oldElecNum,
                newElectricity: newElecNum,
                oldWater: oldWaterNum,
                newWater: newWaterNum,
              },
            },
            upsert: true,
          },
        });
      }
    }

    if (Object.keys(rowErrors).length > 0) {
      return res.status(400).json({
        message: 'Có dòng nhập chỉ số không hợp lệ. Vui lòng kiểm tra lại.',
        rowErrors,
      });
    }

    if (validOperations.length === 0) {
      return res.status(400).json({ message: 'Vui lòng nhập chỉ số cho ít nhất 1 phòng.' });
    }

    await UtilityReading.bulkWrite(validOperations);

    return res.status(200).json({
      message: `Đã lưu thành công chỉ số điện nước cho ${validOperations.length} phòng!`,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Lỗi server khi lưu chỉ số điện nước', error: error.message });
  }
};