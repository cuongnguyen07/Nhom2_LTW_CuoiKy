import mongoose from 'mongoose';

const contractSchema = new mongoose.Schema(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    deposit: { type: Number, required: true, min: 0 },
    rentPrice: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['active', 'terminated'],
      default: 'active',
    },
  },
  { timestamps: true }
);

// Đảm bảo ở tầng DB: mỗi phòng chỉ có tối đa 1 hợp đồng đang hiệu lực
contractSchema.index(
  { roomId: 1 },
  { unique: true, partialFilterExpression: { status: 'active' } }
);

export default mongoose.model('Contract', contractSchema);