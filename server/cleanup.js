import mongoose from 'mongoose';
import { Upload, MaintenanceRequest } from './models.js';
await mongoose.connect(process.env.MONGO_URI);
try {
  const cutoff = new Date(Date.now() - 86400000);
  let deleted = 0, restored = 0;
  for await (const upload of Upload.find({ createdAt: { $lt: cutoff } }).cursor()) {
    if (await MaintenanceRequest.exists({ imageIds: upload._id })) {
      if (upload.expiresAt) { await Upload.updateOne({ _id: upload._id }, { $unset: { expiresAt: 1 } }); restored++; }
    } else {
      // Recheck immediately before deleting; run during a maintenance window.
      if (!await MaintenanceRequest.exists({ imageIds: upload._id })) { await Upload.deleteOne({ _id: upload._id }); deleted++; }
    }
  }
  console.log(`Đã xóa ${deleted} ảnh không còn tham chiếu; bỏ TTL cho ${restored} ảnh đang dùng.`);
} finally { await mongoose.disconnect(); }
