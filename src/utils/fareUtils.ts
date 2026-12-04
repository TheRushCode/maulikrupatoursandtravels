import { businessConfig } from '../config/businessConfig';
import { BlockedDate, Booking, FareBreakdown, TripType, Vehicle } from '../types';

export function formatCurrency(amount: number): string {
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `${businessConfig.currencySymbol}${formatted}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(isoDate: string, daysToAdd: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return getTodayISO();
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + daysToAdd);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatReadableDate(isoDate: string): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function calculateTripDays(startDate: string, returnDate: string): number {
  if (!startDate) return 1;
  if (!returnDate) return 1;
  const [sy, sm, sd] = startDate.split('-').map(Number);
  const [ry, rm, rd] = returnDate.split('-').map(Number);
  if (!sy || !sm || !sd || !ry || !rm || !rd) return 1;

  const start = new Date(sy, sm - 1, sd);
  const end = new Date(ry, rm - 1, rd);
  const diffMs = end.getTime() - start.getTime();
  if (diffMs < 0) return 1;
  return Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;
}

export function getDatesInRange(startDate: string, returnDate: string): string[] {
  if (!startDate) return [];
  const days = Math.min(calculateTripDays(startDate, returnDate || startDate), 60);
  const list: string[] = [];
  for (let i = 0; i < days; i++) {
    list.push(addDaysISO(startDate, i));
  }
  return list;
}

export function findBlockedDateConflicts(
  vehicleId: string,
  startDate: string,
  returnDate: string,
  blockedDates: BlockedDate[]
): BlockedDate[] {
  if (!startDate) return [];
  const selectedDates = new Set(getDatesInRange(startDate, returnDate || startDate));
  return blockedDates.filter(
    (entry) => entry.vehicleId === vehicleId && selectedDates.has(entry.date)
  );
}

export function calculateFareBreakdown(
  vehicle: Vehicle,
  days: number,
  estimatedKm: number
): FareBreakdown {
  const safeDays = Math.max(1, Math.floor(days) || 1);
  const safeKm = Math.max(0, Math.round(estimatedKm) || 0);
  const minRequiredKm = safeDays * vehicle.minKmPerDay;
  const billableKm = Math.max(safeKm, minRequiredKm);
  const baseFare = billableKm * vehicle.ratePerKm;
  const driverAllowance = safeDays * vehicle.driverAllowancePerDay;
  const totalEstimatedFare = baseFare + driverAllowance;

  return {
    days: safeDays,
    estimatedKm: safeKm,
    minRequiredKm,
    billableKm,
    ratePerKm: vehicle.ratePerKm,
    baseFare,
    driverAllowancePerDay: vehicle.driverAllowancePerDay,
    driverAllowance,
    totalEstimatedFare,
  };
}

export function getTripTypeLabel(tripType: TripType): string {
  switch (tripType) {
    case 'round_trip':
      return 'Round-Trip';
    case 'one_way':
      return 'One-Way Drop';
    case 'multi_day':
      return 'Multi-Day Tour';
  }
}

export function buildCustomerWhatsAppMessage(booking: Booking): string {
  const header = booking.isPreBooking
    ? `*Advance Pre-Booking Inquiry (${booking.id})*`
    : `*New Trip Booking Inquiry (${booking.id})*`;

  const lines = [
    `Hello ${businessConfig.ownerName} (${businessConfig.businessName}),`,
    '',
    header,
    `• Name: ${booking.customerName}`,
    `• Mobile: ${booking.customerPhone}`,
    `• Vehicle: ${booking.vehicleName}${booking.isPreBooking ? ' (Upcoming Fleet Pre-Book)' : ''}`,
    `• Trip Type: ${getTripTypeLabel(booking.tripType)}`,
    `• Route: ${booking.pickupLocation} → ${booking.destination}`,
    `• Travel Dates: ${formatReadableDate(booking.startDate)} to ${formatReadableDate(booking.returnDate)} (${booking.days} ${booking.days === 1 ? 'Day' : 'Days'})`,
    `• Passengers: ${booking.passengers}`,
    `• Est. Distance: ${booking.estimatedKm} km (Billable: ${booking.billableKm} km)`,
    `• Estimated Fare: ${formatCurrency(booking.totalEstimatedFare)} (Base ${formatCurrency(booking.baseFare)} + Driver Allowance ${formatCurrency(booking.driverAllowance)})`,
  ];

  if (booking.notes && booking.notes.trim()) {
    lines.push(`• Notes: ${booking.notes.trim()}`);
  }

  lines.push('');
  lines.push('*Note:* Toll, parking, and state border taxes extra as per actual receipts.');
  lines.push('Please confirm availability and final details.');

  return lines.join('\n');
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const sanitized = phoneDigits.replace(/[^\d]/g, '');
  const fullNumber = sanitized.length === 10 ? `91${sanitized}` : sanitized;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}

export function buildOwnerReplyMessage(booking: Booking): string {
  const statusLine =
    booking.status === 'confirmed'
      ? `Your booking (${booking.id}) is *CONFIRMED*!`
      : booking.status === 'cancelled'
      ? `Regarding your inquiry (${booking.id}) — we are updating you on availability.`
      : `Thank you for your inquiry (${booking.id}) with ${businessConfig.businessName}.`;

  return [
    `Namaste ${booking.customerName} ji,`,
    '',
    statusLine,
    `• Vehicle: ${booking.vehicleName}`,
    `• Route: ${booking.pickupLocation} → ${booking.destination}`,
    `• Dates: ${formatReadableDate(booking.startDate)} to ${formatReadableDate(booking.returnDate)} (${booking.days} ${booking.days === 1 ? 'Day' : 'Days'})`,
    `• Estimated Fare: ${formatCurrency(booking.totalEstimatedFare)} (+ actual tolls/parking)`,
    '',
    `Let us know if you need any itinerary adjustments. — ${businessConfig.ownerName}, ${businessConfig.businessName}`,
  ].join('\n');
}
