import { active, conflict, lockVehicle, checkDates } from "./availability.js";
import { createHash, createHmac, timingSafeEqual, randomUUID } from 'node:crypto';
import path from 'node:path';
import { seedInitialData, fleetTemplates } from './seedFleet.js';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';

import { Vehicle } from './models/Vehicle.js';
import { OwnerSession } from './models/OwnerSession.js';
import { Booking } from './models/Booking.js';
import { BlockedDate } from './models/BlockedDate.js';
import { requireAdmin } from './middleware/authMiddleware.js';

dotenv.config({ path: path.join(import.meta.dirname, '.env') });
for (const key of ['MONGO_URI', 'ADMIN_PASSWORD', 'JWT_SECRET']) {
  if (!process.env[key]?.trim()) throw new Error('Missing server setting: ' + key);
}

const app = express();
if (process.env.CLIENT_ORIGIN) app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
app.disable('x-powered-by');
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
const invalid = message => Object.assign(new Error(message), { status: 400 });
function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value);
}
app.use(express.json());
app.use('/api', (req, res, next) => {
  if (['POST', 'PUT', 'PATCH'].includes(req.method) &&
      (!req.body || typeof req.body !== 'object' || Array.isArray(req.body))) {
    return res.status(400).json({ message: 'A JSON object is required.' });
  }
  next();
});

// --- AUTH ROUTE ---
app.post('/api/auth/login', async (req, res) => {
  const { password } = req.body ?? {};
  if (!password || password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ message: 'Incorrect owner password' });
  }
  const sessionId = randomUUID();
  await OwnerSession.create({ _id: sessionId, expiresAt: new Date(Date.now() + 3600000) });
  const token = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, {
    expiresIn: '1h', jwtid: sessionId,
  });
  res.json({ token });
});

app.post('/api/auth/logout', requireAdmin, async (req, res) => {
  await OwnerSession.deleteOne({ _id: req.ownerSessionId });
  res.sendStatus(204);
});

// --- PUBLIC VEHICLE & BLOCKED DATE ROUTES ---
app.get('/api/vehicles', async (_req, res) => {
  const vehicles = await Vehicle.find().lean();
  res.json(vehicles);
});

app.get('/api/blocked-dates', async (_req, res) => {
  const dates = await BlockedDate.find({}, 'vehicleId date -_id').sort({ date: 1 }).lean();
  res.json(dates);
});

app.get('/api/admin/blocked-dates', requireAdmin, async (_req, res) => {
  res.json(await BlockedDate.find().sort({ date: 1 }).lean());
});

app.get('/api/availability', async (req, res) => {
  const { vehicleId, startDate, returnDate } = req.query;
  if (typeof vehicleId !== 'string' || !validDate(startDate) || !validDate(returnDate) || startDate > returnDate)
    throw invalid('Check the vehicle and travel dates.');
  const vehicle = await Vehicle.findOne({ id: vehicleId }, 'status').lean();
  if (!vehicle || vehicle.status === 'maintenance') return res.json({ available: false });
  try {
    await checkDates(vehicleId, startDate, returnDate, null);
    res.json({ available: true });
  } catch (error) {
    if (error.status !== 409) throw error;
    res.json({ available: false });
  }
});

app.get('/api/health', (_req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'unavailable' });
});

function trackingCode(id) {
  const signature = createHmac('sha256', process.env.JWT_SECRET).update('guest-tracking:' + id).digest('base64url');
  return id + '.' + signature;
}
function receipt(booking) {
  return { ...booking, trackingCode: trackingCode(booking.id) };
}
app.post('/api/tracking', async (req, res) => {
  const code = req.body.code;
  const missing = () => res.status(404).json({ message: 'Check your private tracking code.' });
  if (typeof code !== 'string' || code.length > 120) return missing();
  const id = code.split('.')[0];
  const expected = Buffer.from(trackingCode(id));
  const supplied = Buffer.from(code);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return missing();
  const record = await Booking.findOne({ id }, 'vehicleName startDate returnDate status holdUntil -_id').lean();
  if (!record) return missing();
  if (record.status === 'pending' && record.holdUntil && record.holdUntil <= new Date()) record.status = 'expired';
  res.json(record);
});

async function submitBooking(req, res) {
  const source = req.ownerSessionId ? 'owner' : 'website';
  const requestKey = req.get('Idempotency-Key');
  if (requestKey && !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(requestKey))
    throw invalid('Invalid inquiry reference.');
  const fields = ['vehicleId','startDate','returnDate','tripType','estimatedKm','passengers',
    'pickupLocation','destination','customerName','customerPhone','notes','totalEstimatedFare'];
  const digest = createHash('sha256').update(JSON.stringify([source, ...fields.map(k => req.body[k] ?? null)])).digest('hex');
  async function replay() {
    const record = await Booking.findOne({ requestKey }).select('+digest').lean();
    if (!record) return;
    if (record.digest !== digest) throw conflict('This submission key was used for different details.');
    delete record.digest;
    return record;
  }
  if (requestKey) {
    const prior = await replay();
    if (prior) return res.json(receipt(prior));
  }
  const { vehicleId, startDate, returnDate, tripType, estimatedKm, passengers,
    pickupLocation, destination, customerName, customerPhone, notes } = req.body;
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  if (!validDate(startDate) || !validDate(returnDate) || startDate < today || returnDate < startDate)
    throw invalid('Choose valid travel dates starting today or later.');
  if (!['one_way', 'round_trip', 'multi_day'].includes(tripType) ||
      (tripType === 'one_way' && returnDate !== startDate)) throw invalid('Check the trip type and dates.');
  if (!Number.isSafeInteger(estimatedKm) || estimatedKm < 50) throw invalid('Enter at least 50 km.');
  if (![pickupLocation, destination, customerName].every(value => typeof value === 'string' && value.trim()) ||
      typeof customerPhone !== 'string' || !/^\d{10}$/.test(customerPhone) ||
      (notes != null && typeof notes !== 'string')) throw invalid('Check your route, name and mobile number.');
  if (typeof vehicleId !== 'string') throw invalid('Choose a vehicle.');
  try {
    const result = await mongoose.connection.transaction(async session => {
      const vehicle = await lockVehicle(vehicleId, session);
      if (!vehicle || vehicle.status === 'maintenance') throw invalid('Please select an available vehicle.');
      if (!Number.isInteger(passengers) || passengers < 1 || passengers > vehicle.maxPassengers)
        throw invalid('Passenger count exceeds the allowed range.');
      const days = (Date.parse(returnDate) - Date.parse(startDate)) / 86400000 + 1;
      const billableKm = Math.max(estimatedKm, days * vehicle.minKmPerDay);
      const baseFare = billableKm * vehicle.ratePerKm;
      const driverAllowance = days * vehicle.driverAllowancePerDay;
      const totalEstimatedFare = baseFare + driverAllowance;
      if (req.body.totalEstimatedFare != null && req.body.totalEstimatedFare !== totalEstimatedFare)
        throw conflict('Vehicle rates have changed. Refresh to review your estimate.');
      await checkDates(vehicleId, startDate, returnDate, session);
      const details = {
        id: 'ST-' + randomUUID(), source, vehicleId, vehicleName: vehicle.name, startDate, returnDate,
        days, tripType, passengers, estimatedKm, billableKm, baseFare, driverAllowance, totalEstimatedFare,
        pickupLocation: pickupLocation.trim(), destination: destination.trim(), customerName: customerName.trim(),
        customerPhone, notes, isPreBooking: vehicle.status === 'coming_soon'
      };
    const [booking] = await Booking.create([{ ...details, requestKey, digest, holdUntil: new Date(Date.now() + 1800000) }], { session });
    const result = booking.toObject();
    delete result.requestKey;
    delete result.digest;
    return result;
    });
    return res.status(201).json(receipt(result));
  } catch (error) {
    if (requestKey && (error.status === 409 || error.code === 11000)) {
      const prior = await replay();
      if (prior) return res.json(receipt(prior));
    }
    throw error;
  }
}
app.post('/api/bookings', submitBooking);
app.post('/api/admin/bookings', requireAdmin, submitBooking);

// --- PROTECTED ADMIN ROUTES ---
app.get('/api/bookings', requireAdmin, async (_req, res) => {
  const bookings = await Booking.find({ archivedAt: null }).sort({ createdAt: -1 }).lean();
  res.json(bookings);
});

app.patch('/api/bookings/:id', requireAdmin, async (req, res) => {
  const updated = await mongoose.connection.transaction(async session => {
    const booking = await Booking.findOne({ id: req.params.id }).session(session);
    if (!booking) return null;
    const vehicle = await lockVehicle(booking.vehicleId, session);
    const from = booking.status, to = req.body.status;
    if (from === to) return booking;
    const allowed = { pending: ['confirmed', 'cancelled'], confirmed: ['completed', 'cancelled'] };
    if (!allowed[from]?.includes(to)) throw conflict('This status transition is unavailable.');
    if (to === 'confirmed') {
      if (vehicle.status === 'maintenance' || (booking.holdUntil && booking.holdUntil <= new Date()))
        throw conflict('Reservation expired or vehicle under maintenance.');
      await checkDates(booking.vehicleId, booking.startDate, booking.returnDate, session, booking.id);
    }
    booking.history.push({ from, to, at: new Date(), actor: 'owner' });
    booking.status = to;
    return booking.save({ session });
  });
  if (!updated) return res.status(404).json({ message: 'Booking not found' });
  res.json(updated);
});

app.delete('/api/bookings/:id', requireAdmin, async (req, res) => {
  const archived = await Booking.findOneAndUpdate({ id: req.params.id, status: { $in: ['cancelled', 'completed'] } },
    { $set: { archivedAt: new Date() } });
  if (!archived) throw conflict('Cancel or complete the booking before archiving it.');
  res.json({ success: true });
});

app.post('/api/admin/vehicles/:id', requireAdmin, async (req, res) => {
  const template = fleetTemplates.find(vehicle => vehicle.id === req.params.id);
  if (!template) throw invalid('Unknown vehicle.');
  const vehicle = await Vehicle.findOneAndUpdate({ id: template.id }, { $setOnInsert: template },
    { upsert: true, new: true, runValidators: true });
  res.json(vehicle);
});

app.put('/api/vehicles/:id', requireAdmin, async (req, res) => {
  const editable = ['ratePerKm', 'minKmPerDay', 'driverAllowancePerDay', 'status', 'launchBadgeText', 'isEstimatedRate'];
  const updates = Object.fromEntries(Object.entries(req.body).filter(([key]) => editable.includes(key)));
  if (!Object.keys(updates).length) throw invalid('Choose a fleet setting to update.');
  const updated = await mongoose.connection.transaction(async session => {
    const vehicle = await Vehicle.findOne({ id: req.params.id }).session(session);
    if (!vehicle) return null;
    await lockVehicle(vehicle.id, session);
    if (updates.status === 'maintenance' && await Booking.exists({
      vehicleId: vehicle.id, ...active(),
      returnDate: { $gte: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()) }
    }).session(session)) throw conflict('Cancel or reassign upcoming reservations before maintenance.');
    vehicle.set(updates);
    return vehicle.save({ session });
  });
  if (!updated) return res.status(404).json({ message: 'Vehicle not found' });
  res.json(updated);
});

app.post('/api/blocked-dates', requireAdmin, async (req, res) => {
  if (!validDate(req.body.date) || typeof req.body.vehicleId !== 'string' ||
      !await Vehicle.exists({ id: req.body.vehicleId })) throw invalid('Check the vehicle and date.');
  const blockId = 'BLK-' + randomUUID();
  const blocked = await mongoose.connection.transaction(async session => {
    await lockVehicle(req.body.vehicleId, session);
    await checkDates(req.body.vehicleId, req.body.date, req.body.date, session);
    const [entry] = await BlockedDate.create([{
    vehicleId: req.body.vehicleId, date: req.body.date, reason: req.body.reason,
    id: blockId,
    }], { session });
    return entry;
  });
  res.status(201).json(blocked);
});

app.delete('/api/blocked-dates/:id', requireAdmin, async (req, res) => {
  await BlockedDate.findOneAndDelete({ id: req.params.id });
  res.json({ success: true });
});

app.use('/api', (_req, res) => res.status(404).json({ message: 'Unknown API route.' }));
const dist = path.resolve(import.meta.dirname, '../dist');
app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y' }));
app.use(express.static(dist));
app.use((err, _req, res, _next) => {
  if (err.name === 'ValidationError' || err.name === 'CastError')
    return res.status(400).json({ message: 'Check the values and try again.' });
  if (err.status === 400 || err.status === 409 || err.status === 413)
    return res.status(err.status).json({ message: err.type ? 'Invalid request body.' : err.message });
  console.error('Request failed:', err.name);
  res.status(503).json({ message: 'Service unavailable. Try again shortly.' });
});

// Connect DB & Start Server
const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 })
  .then(async () => {
    console.log('Connected to MongoDB');
    await Promise.all([Booking.init(), Vehicle.init(), BlockedDate.init()]);
    if (process.env.NODE_ENV === 'test' && process.env.SEED_TEST_FLEET === 'true') await seedInitialData();
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  })
  .catch(async (err) => {
    console.error('Database startup failed. Check MONGO_URI, connectivity and database permissions.', err.name);
    await mongoose.disconnect();
    process.exitCode = 1;
  });