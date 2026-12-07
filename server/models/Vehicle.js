import mongoose from 'mongoose';

const vehicleSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true }, // e.g. 'force-cruiser', 'tempo-traveller'
    name: { type: String, required: true },
    shortName: { type: String, required: true },
    seatingLabel: { type: String, required: true },
    maxPassengers: { type: Number, required: true },
    ratePerKm: { type: Number, min: 1, required: true },
    minKmPerDay: { type: Number, min: 50, required: true, default: 300 },
    driverAllowancePerDay: { type: Number, min: 0, required: true },
    revision: { type: Number, select: false },
    launchBadgeText: String,
    isEstimatedRate: Boolean,
    status: {
      type: String,
      enum: ['available', 'coming_soon', 'maintenance'],
      default: 'available',
    },
  },
  { timestamps: true }
);

export const Vehicle = mongoose.model('Vehicle', vehicleSchema);