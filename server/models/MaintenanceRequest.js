import mongoose from 'mongoose';

const maintenanceRequestSchema = new mongoose.Schema(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    images: [{ type: String }],
    status: {
      type: String,
      enum: ['Mới', 'Đang xử lý', 'Xong'],
      default: 'Mới',
    },
  },
  { timestamps: true }
);

export default mongoose.model('MaintenanceRequest', maintenanceRequestSchema);