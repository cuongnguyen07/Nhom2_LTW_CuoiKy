import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = (name, required = true) => ({ type: Schema.Types.ObjectId, ref: name, required });
const options = { timestamps: true, strict: 'throw' };
const userSchema = new Schema({ name: { type: String, required: true }, email: { type: String, required: true, unique: true, lowercase: true }, passwordHash: { type: String, required: true, select: false }, role: { type: String, enum: ['landlord', 'tenant'], required: true } }, options);
const roomSchema = new Schema({ name: { type: String, required: true }, landlordId: ref('User'), status: { type: String, enum: ['available', 'occupied', 'maintenance'], required: true } }, options);
roomSchema.index({ landlordId: 1, name: 1 }, { unique: true });
const contractSchema = new Schema({ roomId: ref('Room'), tenantId: ref('User'), status: { type: String, enum: ['active', 'ended'], required: true }, startDate: { type: Date, required: true }, endDate: { type: Date, required: true } }, options);
contractSchema.index({ tenantId: 1, roomId: 1, status: 1 });
const invoiceSchema = new Schema({ roomId: ref('Room'), tenantId: ref('User'), period: { type: String, required: true }, total: { type: Number, min: 0, required: true }, status: { type: String, enum: ['unpaid', 'paid'], required: true }, paidAt: Date }, options);
invoiceSchema.index({ roomId: 1, paidAt: 1, status: 1 });
const uploadSchema = new Schema({ uploaderId: ref('User'), data: { type: Buffer, required: true, select: false }, contentType: { type: String, default: 'image/webp' }, expiresAt: Date }, options);
uploadSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
const maintenanceSchema = new Schema({
  roomId: ref('Room'), tenantId: ref('User'),
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, required: true, trim: true, maxlength: 3000 },
  imageIds: { type: [Schema.Types.ObjectId], ref: 'Upload', validate: v => v.length <= 3 },
  status: { type: String, enum: ['pending', 'processing', 'completed'], default: 'pending' },
  landlordNote: { type: String, default: '', maxlength: 1000 },
  completedAt: Date,
  history: [{ _id: false, status: String, actorId: ref('User'), at: { type: Date, default: Date.now } }]
}, options);
maintenanceSchema.index({ tenantId: 1, createdAt: -1 });
maintenanceSchema.index({ roomId: 1, status: 1, createdAt: -1 });
export const User = model('User', userSchema);
export const Room = model('Room', roomSchema);
export const Contract = model('Contract', contractSchema);
export const Invoice = model('Invoice', invoiceSchema);
export const Upload = model('Upload', uploadSchema);
export const MaintenanceRequest = model('MaintenanceRequest', maintenanceSchema);
