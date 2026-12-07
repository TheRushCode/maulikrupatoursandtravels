import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true }, // e.g. 'ST-849201'
    archivedAt: Date,
    source: { type: String, enum: ['website', 'owner'], default: 'website' },
    holdUntil: Date,
    digest: { type: String, select: false },
    history: [{ from: String, to: String, at: Date, actor: String }],
    requestKey: { type: String, unique: true, sparse: true, select: false },
    vehicleId: { type: String, required: true },
    vehicleName: { type: String, required: true },
    tripType: {
      type: String,
      enum: ['round_trip', 'one_way', 'multi_day'],
      required: true,
    },
    pickupLocation: { type: String, required: true },
    destination: { type: String, required: true },
    startDate: { type: String, required: true },
    returnDate: { type: String, required: true },
    days: { type: Number, required: true },
    estimatedKm: { type: Number, required: true },
    billableKm: { type: Number, required: true },
    passengers: { type: Number, required: true },
    customerName: { type: String, required: true },
    customerPhone: { type: String, required: true },
    notes: { type: String },
    baseFare: { type: Number, required: true },
    driverAllowance: { type: Number, required: true },
    totalEstimatedFare: { type: Number, required: true },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled'],
      default: 'pending',
    },
    isPreBooking: { type: Boolean, default: false },
  },
  { timestamps: true }
);

bookingSchema.index({ vehicleId: 1, status: 1, startDate: 1, returnDate: 1 });
export const Booking = mongoose.model('Booking', bookingSchema);