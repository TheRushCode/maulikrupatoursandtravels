export type VehicleStatus = 'available' | 'coming_soon' | 'maintenance';

export type TripType = 'round_trip' | 'one_way' | 'multi_day';

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface Vehicle {
  id: string;
  name: string;
  shortName: string;
  category: string;
  seatingLabel: string;
  maxPassengers: number;
  status: VehicleStatus;
  launchBadgeText: string;
  description: string;
  specs: string[];
  ratePerKm: number;
  minKmPerDay: number;
  driverAllowancePerDay: number;
  isEstimatedRate?: boolean;
  imageUrl: string;
  fallbackGradient: string;
  ctaLabelAvailable: string;
  ctaLabelComingSoon: string;
}

export interface Booking {
  trackingCode?: string;
  id: string;
  createdAt: string;
  vehicleId: string;
  vehicleName: string;
  tripType: TripType;
  pickupLocation: string;
  destination: string;
  startDate: string;
  returnDate: string;
  days: number;
  estimatedKm: number;
  billableKm: number;
  passengers: number;
  customerName: string;
  customerPhone: string;
  notes?: string;
  baseFare: number;
  driverAllowance: number;
  totalEstimatedFare: number;
  status: BookingStatus;
  isPreBooking: boolean;
}

export interface TourPackage {
  id: string;
  title: string;
  durationLabel: string;
  days: number;
  destinations: string[];
  estimatedKm: number;
  recommendedVehicleId: string;
  tripType: TripType;
  startingPrice: number;
  priceUnitNote: string;
  inclusions: string[];
  description: string;
  imageUrl: string;
  fallbackGradient: string;
}

export interface BlockedDate {
  id: string;
  vehicleId: string;
  date: string; // YYYY-MM-DD
  reason: string;
  createdAt: string;
}

export interface FareBreakdown {
  days: number;
  estimatedKm: number;
  minRequiredKm: number;
  billableKm: number;
  ratePerKm: number;
  baseFare: number;
  driverAllowancePerDay: number;
  driverAllowance: number;
  totalEstimatedFare: number;
}

export interface Testimonial {
  id: string;
  name: string;
  city: string;
  tripSummary: string;
  vehicleUsed: string;
  quote: string;
  dateLabel: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}
