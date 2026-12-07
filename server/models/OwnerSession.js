import mongoose from 'mongoose';

export const OwnerSession = mongoose.model('OwnerSession', new mongoose.Schema({
  _id: String,
  expiresAt: { type: Date, required: true, expires: 0 }
}));
