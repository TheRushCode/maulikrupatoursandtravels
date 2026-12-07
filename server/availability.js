import { Vehicle } from './models/Vehicle.js';
import { Booking } from './models/Booking.js';
import { BlockedDate } from './models/BlockedDate.js';

export const conflict = message => Object.assign(new Error(message), { status: 409 });
export const active = () => ({ $or: [{ status: 'confirmed' }, { status: 'pending', holdUntil: { $gt: new Date() } }] });
export async function lockVehicle(id, session) {
  const vehicle = await Vehicle.findOneAndUpdate({ id }, { $inc: { revision: 1 } }, { new: true, session });
  if (!vehicle) throw conflict('Vehicle unavailable.');
  return vehicle;
}
export async function checkDates(vehicleId, startDate, returnDate, session, exclude) {
  const overlap = { vehicleId, startDate: { $lte: returnDate }, returnDate: { $gte: startDate },
    ...active(), ...(exclude && { id: { $ne: exclude } }) };
  if (await Booking.exists(overlap).session(session) || await BlockedDate.exists({
    vehicleId, date: { $gte: startDate, $lte: returnDate }
  }).session(session)) throw conflict('The vehicle is unavailable on these dates.');
}
