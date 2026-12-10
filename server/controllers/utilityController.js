import Room from '../models/Room.js';
import UtilityReading from '../models/UtilityReading.js';

export const getUtilitiesForMonth = async (req, res) => {
  try {
    const month = Number(req.query.month) || new Date().getMonth() + 1;
    const year = Number(req.query.year) || new Date().getFullYear();

    if (!Number.isInteger(month) || month < 1 || month > 12) {
      return res.status(400).json({ message: 'Tháng không hợp lệ (phải từ 1 đến 12).' });
    }
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return res.status(400).json({ message: 'Năm không hợp lệ (phải từ 2000 đến 2100).' });
    }

    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;

    const occupiedRooms = await Room.find({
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

      return {
        roomId: room._id,
        roomName: room.roomNumber || room.name || `Phòng ${idStr.slice(-4)}`,
        oldElectricity,
        newElectricity: curr ? curr.newElectricity : '',
        oldWater,
        newWater: curr ? curr.newWater : '',
        isSaved: Boolean(curr),
      };
    });

    return res.status(200).json({
      month,
      year,
      items: result,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Lỗi server khi tải dữ liệu điện nước', error: error.message });
  }
};

// POST /api/utilities/bulk
export const bulkSaveUtilities = async (req, res) => {
  try {
    const { month, year, readings } = req.body;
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

    for (const row of readings) {
      const { roomId, oldElectricity, newElectricity, oldWater, newWater } = row;
      const errors = {};

      const isElecEmpty = newElectricity === '' || newElectricity === null || newElectricity === undefined;
      const isWaterEmpty = newWater === '' || newWater === null || newWater === undefined;
      if (isElecEmpty && isWaterEmpty) continue;

      const oldElecNum = Number(oldElectricity);
      const newElecNum = Number(newElectricity);
      const oldWaterNum = Number(oldWater);
      const newWaterNum = Number(newWater);

      if (!Number.isFinite(oldElecNum) || oldElecNum < 0 || !Number.isFinite(oldWaterNum) || oldWaterNum < 0) {
        rowErrors[roomId] = {
          newElectricity: 'Chỉ số cũ điện/nước không hợp lệ.',
        };
        continue;
      }

      if (
        isElecEmpty ||
        !Number.isFinite(newElecNum) ||
        newElecNum < 0 ||
        newElecNum < oldElecNum
      ) {
        errors.newElectricity = `Số điện mới (${isElecEmpty ? 'trống' : newElecNum}) phải >= số cũ (${oldElecNum})`;
      }

      if (
        isWaterEmpty ||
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