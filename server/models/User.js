import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    phone: { type: String, required: true, trim: true },
    cccd: { type: String, trim: true, default: '' },
    role: {
      type: String,
      enum: ['landlord', 'tenant'],
      default: 'tenant',
    },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);