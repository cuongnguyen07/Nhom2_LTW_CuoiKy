import HttpError from '../utils/HttpError.js';

export const validateUtilityReading = ({
  oldElectricity,
  newElectricity,
  oldWater,
  newWater,
}) => {
  const fields = [
    { label: 'Chỉ số điện cũ', value: Number(oldElectricity) },
    { label: 'Chỉ số điện mới', value: Number(newElectricity) },
    { label: 'Chỉ số nước cũ', value: Number(oldWater) },
    { label: 'Chỉ số nước mới', value: Number(newWater) },
  ];

  for (const field of fields) {
    if (!Number.isFinite(field.value) || field.value < 0) {
      throw new HttpError(`${field.label} phải là số không âm hợp lệ`, 400);
    }
  }

  const [eOld, eNew, wOld, wNew] = fields.map((f) => f.value);

  if (eNew < eOld) {
    throw new HttpError('Chỉ số điện mới không được nhỏ hơn chỉ số điện cũ', 400);
  }
  if (wNew < wOld) {
    throw new HttpError('Chỉ số nước mới không được nhỏ hơn chỉ số nước cũ', 400);
  }

  return {
    oldElectricity: eOld,
    newElectricity: eNew,
    oldWater: wOld,
    newWater: wNew,
  };
};
