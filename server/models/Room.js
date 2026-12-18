import mongoose from 'mongoose';

const roomSchema = new mongoose.Schema(
  {
    boardingHouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'BoardingHouse', required: true },
    acceptedContactId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contact', default: null },
    roomNumber: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    area: { type: Number, required: true, min: 1 },
    electricityPrice: { type: Number, default: 3500, min: 0 },
    waterPrice: { type: Number, default: 20000, min: 0 },
    serviceFee: { type: Number, default: 100000, min: 0 },
    status: {
      type: String,
      enum: ['Trống', 'Đang thuê', 'Đang sửa'],
      default: 'Trống',
    },
    description: { type: String, default: '' },
    images: [{ type: String }],
  },
  { timestamps: true }
);

export default mongoose.model('Room', roomSchema);
