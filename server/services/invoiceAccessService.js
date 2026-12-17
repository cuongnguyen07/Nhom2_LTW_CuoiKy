import HttpError from '../utils/HttpError.js';

export const populateInvoice = (query) =>
  query
    .populate({
      path: 'roomId',
      select: 'roomNumber price electricityPrice waterPrice serviceFee status boardingHouseId',
      populate: { path: 'boardingHouseId', select: 'name address landlordId' },
    })
    .populate('contractId', 'startDate endDate deposit rentPrice status')
    .populate('tenantId', 'fullName email phone')
    .populate('utilityReadingId', 'oldElectricity newElectricity oldWater newWater month year');

export const assertInvoiceAccess = (invoice, user) => {
  if (user.role === 'tenant') {
    const ownerId = invoice.tenantId?._id || invoice.tenantId;
    if (String(ownerId) !== String(user._id)) {
      throw new HttpError('Bạn không có quyền truy cập hóa đơn của phòng khác', 403);
    }
    return;
  }

  if (user.role === 'landlord') {
    const landlordId = invoice.roomId?.boardingHouseId?.landlordId;
    if (!landlordId || String(landlordId) !== String(user._id)) {
      throw new HttpError('Bạn không có quyền truy cập hóa đơn của dãy trọ khác', 403);
    }
  }
};
