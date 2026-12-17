import mongoose from 'mongoose';

const utilityReadingSchema = new mongoose.Schema(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true },
    oldElectricity: { type: Number, required: true, min: 0 },
    newElectricity: { type: Number, required: true, min: 0 },
    oldWater: { type: Number, required: true, min: 0 },
    newWater: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

// Mỗi phòng chỉ lưu 1 bản ghi chỉ số cho mỗi tháng/năm
utilityReadingSchema.index({ roomId: 1, month: 1, year: 1 }, { unique: true });

export default mongoose.model('UtilityReading', utilityReadingSchema);