import mongoose from 'mongoose';

const blockedDateSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    vehicleId: { type: String, required: true },
    date: { type: String, required: true },
    reason: { type: String, default: 'Booked' },
  },
  { timestamps: true }
);

export const BlockedDate = mongoose.model('BlockedDate', blockedDateSchema);