import HttpError from '../utils/HttpError.js';
import { calculateTieredElectricityFee } from '../config/electricityTariff.js';
import { validateUtilityReading } from './utilityValidator.js';

export const calculateInvoiceAmounts = ({
  roomFee,
  oldElectricity,
  newElectricity,
  oldWater,
  newWater,
  waterPrice,
  serviceFee = 0,
}) => {
  const valid = validateUtilityReading({
    oldElectricity,
    newElectricity,
    oldWater,
    newWater,
  });

  const safeRoomFee = Number(roomFee);
  const safeWaterPrice = Number(waterPrice);
  const safeServiceFee = Number(serviceFee);

  if (
    !Number.isFinite(safeRoomFee) ||
    safeRoomFee < 0 ||
    !Number.isFinite(safeWaterPrice) ||
    safeWaterPrice < 0 ||
    !Number.isFinite(safeServiceFee) ||
    safeServiceFee < 0
  ) {
    throw new HttpError('Giá phòng hoặc đơn giá dịch vụ không hợp lệ', 400);
  }

  const electricityUsage = valid.newElectricity - valid.oldElectricity;
  const waterUsage = valid.newWater - valid.oldWater;
  const electricityCharge = calculateTieredElectricityFee(electricityUsage);
  const electricityFee = Math.round(electricityCharge.total);
  const waterFee = Math.round(waterUsage * safeWaterPrice);
  const totalAmount = Math.round(safeRoomFee + electricityFee + waterFee + safeServiceFee);

  return {
    roomFee: safeRoomFee,
    electricityUsage,
    electricityFee,
    electricityBreakdown: electricityCharge.breakdown,
    waterUsage,
    waterFee,
    serviceFee: safeServiceFee,
    totalAmount,
  };
};
