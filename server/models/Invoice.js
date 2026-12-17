import mongoose from 'mongoose';

const invoiceSchema = new mongoose.Schema(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
    contractId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contract', required: true },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    utilityReadingId: { type: mongoose.Schema.Types.ObjectId, ref: 'UtilityReading', required: true },
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true },
    roomFee: { type: Number, required: true, min: 0 },
    electricityUsage: { type: Number, required: true, min: 0 },
    electricityFee: { type: Number, required: true, min: 0 },
    waterUsage: { type: Number, required: true, min: 0 },
    waterFee: { type: Number, required: true, min: 0 },
    serviceFee: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['Chưa thu', 'Đã thu'],
      default: 'Chưa thu',
    },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Ràng buộc bắt buộc của đề: mỗi phòng chỉ có 1 hóa đơn cho mỗi tháng
invoiceSchema.index({ roomId: 1, month: 1, year: 1 }, { unique: true });

export default mongoose.model('Invoice', invoiceSchema);