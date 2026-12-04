import { businessConfig } from '../config/businessConfig';
import {
  BlockedDate,
  Booking,
  BookingStatus,
  FaqItem,
  Testimonial,
  TourPackage,
  Vehicle,
} from '../types';

const STORAGE_KEYS = {
  VEHICLES: 'sahyadri_vehicles_v1',
  BOOKINGS: 'sahyadri_bookings_v1',
  BLOCKED_DATES: 'sahyadri_blocked_dates_v1',
};

function offsetDateISO(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const DEFAULT_VEHICLES: Vehicle[] = [
  {
    id: 'force-cruiser',
    name: 'Force Cruiser',
    shortName: 'Force Cruiser (12+1)',
    category: 'Outstation MUV · Immediate Dispatch',
    seatingLabel: '12 + 1 Seater',
    maxPassengers: 12,
    status: 'available',
    launchBadgeText: 'Available Now',
    description:
      'Built for Indian highways and ghat sections. Ideal for joint family holidays, Ashtavinayak & Jyotirlinga yatras, airport pickups, and wedding guest transfers with ample roof luggage space.',
    specs: [
      '12 + 1 Seater',
      'AC / Non-AC Options',
      'Heavy-Duty Roof Carrier',
      'Comfortable Pushback Seats',
      'Music System & Charging Points',
    ],
    ratePerKm: 18,
    minKmPerDay: 300,
    driverAllowancePerDay: 500,
    isEstimatedRate: false,
    imageUrl: businessConfig.images.forceCruiser,
    fallbackGradient: 'from-slate-800 via-slate-900 to-emerald-950',
    ctaLabelAvailable: 'Select & Book Cruiser',
    ctaLabelComingSoon: 'Pre-Book Cruiser',
  },
  {
    id: 'tempo-traveller',
    name: 'Force Tempo Traveller Bus',
    shortName: 'Tempo Traveller (17/20)',
    category: 'Upcoming Luxury Group Coach',
    seatingLabel: '17 / 20 Seater Luxury Bus',
    maxPassengers: 20,
    status: 'coming_soon',
    launchBadgeText: 'Arriving in 6 Months — Pre-Bookings Open',
    description:
      'Joining our fleet in 6 months for larger wedding baraats, corporate offsites, and multi-family pilgrimage circuits. Reserve future dates early with priority scheduling and locked-in group slots.',
    specs: [
      '17 / 20 Seater Luxury Bus',
      'Individual AC Vents',
      'High-Back Recliner Seats',
      'Ample Boot & Roof Luggage Space',
      'LED Screen & Surround Sound',
    ],
    ratePerKm: 26,
    minKmPerDay: 300,
    driverAllowancePerDay: 700,
    isEstimatedRate: true,
    imageUrl: businessConfig.images.tempoTraveller,
    fallbackGradient: 'from-slate-800 via-amber-950/60 to-slate-950',
    ctaLabelAvailable: 'Select & Book Traveller',
    ctaLabelComingSoon: 'Pre-Book for Future Dates',
  },
];

export const DEFAULT_TOUR_PACKAGES: TourPackage[] = [
  {
    id: 'pkg-hill-station',
    title: 'Weekend Hill Station Getaway',
    durationLabel: '2 Days · 1 Night',
    days: 2,
    destinations: ['Pune', 'Panchgani Table Land', 'Mahabaleshwar', 'Pratapgad Fort'],
    estimatedKm: 600,
    recommendedVehicleId: 'force-cruiser',
    tripType: 'multi_day',
    startingPrice: 11800,
    priceUnitNote: 'Force Cruiser (up to 12 guests)',
    inclusions: [
      'Doorstep pickup & drop in Force Cruiser',
      'Experienced ghat-route driver & allowance included',
      'Full local sightseeing across Mahabaleshwar & Panchgani',
      'Flexible highway tea & meal halts',
    ],
    description:
      'Crisp mountain air, strawberry farms, and misty valley viewpoints without driving stress. Ideal for extended families and friend groups.',
    imageUrl: businessConfig.images.pkgHillStation,
    fallbackGradient: 'from-emerald-950 via-slate-900 to-slate-950',
  },
  {
    id: 'pkg-temple-yatra',
    title: 'Jyotirlinga & Temple Darshan Yatra',
    durationLabel: '3 Days · 2 Nights',
    days: 3,
    destinations: ['Bhimashankar', 'Trimbakeshwar (Nashik)', 'Shirdi Sai Baba', 'Shani Shingnapur'],
    estimatedKm: 950,
    recommendedVehicleId: 'force-cruiser',
    tripType: 'multi_day',
    startingPrice: 18600,
    priceUnitNote: 'Force Cruiser (senior-friendly pace)',
    inclusions: [
      'Early-morning darshan departures at your convenience',
      'Spacious pushback seating suited for senior family members',
      'Roof carrier for luggage & prasad boxes',
      'Clean, freshly sanitized cabin every morning',
    ],
    description:
      'A peaceful, unhurried pilgrimage circuit covering Maharashtra’s most revered shrines with drivers who know temple timings and parking zones.',
    imageUrl: businessConfig.images.pkgTempleYatra,
    fallbackGradient: 'from-amber-950 via-slate-900 to-slate-950',
  },
  {
    id: 'pkg-wedding-charter',
    title: 'Wedding & Family Group Charter',
    durationLabel: 'Custom · 1 to 5 Days',
    days: 2,
    destinations: ['Airport / Railway Pickups', 'Mandap & Resort Shuttles', 'Outstation Baraat'],
    estimatedKm: 600,
    recommendedVehicleId: 'tempo-traveller',
    tripType: 'round_trip',
    startingPrice: 12000,
    priceUnitNote: 'Cruiser now · 20-Seater Traveller pre-booking open',
    inclusions: [
      'Dedicated standby vehicle for relatives & luggage',
      'Uniformed, punctual driver coordinated with family host',
      'Advance date blocking for peak wedding season',
      'Pre-book our upcoming 17/20-seater Traveller for larger baraats',
    ],
    description:
      'Keep relatives moving together on time between home, hotels, and wedding venues. Book the Cruiser now or lock dates for our upcoming 20-seater.',
    imageUrl: businessConfig.images.pkgWeddingCharter,
    fallbackGradient: 'from-amber-900/60 via-slate-900 to-slate-950',
  },
];

export const DEFAULT_TESTIMONIALS: Testimonial[] = [
  {
    id: 'rev-1',
    name: 'Prashant Kulkarni',
    city: 'Kothrud, Pune',
    tripSummary: '3-Day Bhimashankar & Shirdi Family Yatra',
    vehicleUsed: 'Force Cruiser (12+1)',
    quote:
      'We travelled with 11 family members including my 74-year-old parents. Rajesh arrived 15 minutes before our 5:00 AM pickup, the Cruiser cabin was spotless, and the final bill matched the calculator estimate down to the last rupee.',
    dateLabel: 'Last month',
  },
  {
    id: 'rev-2',
    name: 'Snehal & Vikram Patil',
    city: 'Baner, Pune',
    tripSummary: '2-Day Mahabaleshwar & Panchgani Reunion',
    vehicleUsed: 'Force Cruiser (12+1)',
    quote:
      'Smooth, confident driving through the Ambenali and Pasarni ghats even in evening fog. All 10 suitcases fit securely on the roof carrier with waterproof tarpaulin, leaving the cabin comfortable for everyone.',
    dateLabel: '2 months ago',
  },
  {
    id: 'rev-3',
    name: 'Anjali Deshpande',
    city: 'Pimpri-Chinchwad',
    tripSummary: 'Wedding Guest Transfers & Airport Drops',
    vehicleUsed: 'Force Cruiser + Traveller Pre-Booking',
    quote:
      'Booked the Force Cruiser for three days during my brother’s wedding for continuous Pune airport pickups and venue drops. Zero delays, polite driver, and we have already pre-booked their upcoming Tempo Traveller for our winter Goa trip.',
    dateLabel: '3 months ago',
  },
];

export const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'faq-min-km',
    question: 'How does the minimum 300 km/day billing rule work?',
    answer:
      'For all outstation trips, billing is calculated on actual kilometers driven (garage-to-garage) or 300 km per calendar day, whichever is higher. For example, a 2-day trip has a minimum billable distance of 600 km. If you travel 680 km, you simply pay for 680 km at the standard per-km rate.',
  },
  {
    id: 'faq-tolls',
    question: 'Are tolls, parking, and state border taxes included in the estimate?',
    answer:
      'No—FASTag tolls, sightseeing/airport parking charges, and interstate border permits (for Goa, Karnataka, or Gujarat routes) are paid directly by the customer as per actual receipts. There are zero hidden markups.',
  },
  {
    id: 'faq-night',
    question: 'Are there any extra night driving charges?',
    answer:
      'Your daily driver allowance covers daytime and standard evening travel. If your itinerary requires continuous driving between 11:00 PM and 5:00 AM, a nominal ₹300 night-driving allowance applies so our driver stays well-rested and safe on highways.',
  },
  {
    id: 'faq-traveller',
    question: 'How do pre-bookings work for the upcoming Force Tempo Traveller Bus?',
    answer:
      'Our new 17/20-seater luxury Force Tempo Traveller arrives in 6 months. You can submit a free priority pre-booking inquiry right now for weddings, pilgrimages, or corporate trips scheduled 6+ months ahead. We confirm your slot on WhatsApp and only request a booking token once the vehicle delivery date is finalized.',
  },
  {
    id: 'faq-ac',
    question: 'Can we choose AC or Non-AC on hill station climbs?',
    answer:
      'Yes. Our Force Cruiser comes with dual-blower AC that works across highways and plains. On very steep ghat ascents, drivers may briefly switch AC to fan mode for smooth engine torque and safety—and if you prefer a Non-AC budget trip, mention it in your inquiry for a revised quote.',
  },
];

function getInitialBlockedDates(): BlockedDate[] {
  return [
    {
      id: 'blk-1',
      vehicleId: 'force-cruiser',
      date: offsetDateISO(3),
      reason: 'Mahabaleshwar Family Trip (Confirmed)',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'blk-2',
      vehicleId: 'force-cruiser',
      date: offsetDateISO(4),
      reason: 'Mahabaleshwar Family Trip (Confirmed)',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'blk-3',
      vehicleId: 'force-cruiser',
      date: offsetDateISO(9),
      reason: 'Shirdi Darshan Group Booking',
      createdAt: new Date().toISOString(),
    },
  ];
}

function getInitialBookings(): Booking[] {
  return [
    {
      id: 'BK-2401',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      vehicleId: 'force-cruiser',
      vehicleName: 'Force Cruiser',
      tripType: 'multi_day',
      pickupLocation: 'Kothrud, Pune',
      destination: 'Mahabaleshwar & Panchgani',
      startDate: offsetDateISO(3),
      returnDate: offsetDateISO(4),
      days: 2,
      estimatedKm: 600,
      billableKm: 600,
      passengers: 11,
      customerName: 'Nitin Joshi',
      customerPhone: '9822145678',
      notes: 'Early 6 AM pickup preferred. Need roof carrier for 8 bags.',
      baseFare: 10800,
      driverAllowance: 1000,
      totalEstimatedFare: 11800,
      status: 'confirmed',
      isPreBooking: false,
    },
    {
      id: 'BK-2402',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
      vehicleId: 'force-cruiser',
      vehicleName: 'Force Cruiser',
      tripType: 'multi_day',
      pickupLocation: 'Wakad, Pune',
      destination: 'Bhimashankar, Trimbakeshwar & Shirdi',
      startDate: offsetDateISO(12),
      returnDate: offsetDateISO(14),
      days: 3,
      estimatedKm: 950,
      billableKm: 950,
      passengers: 10,
      customerName: 'Sunita Shinde',
      customerPhone: '9765432190',
      notes: 'Senior citizens in group, please keep stops comfortable.',
      baseFare: 17100,
      driverAllowance: 1500,
      totalEstimatedFare: 18600,
      status: 'pending',
      isPreBooking: false,
    },
    {
      id: 'BK-2403',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 44).toISOString(),
      vehicleId: 'tempo-traveller',
      vehicleName: 'Force Tempo Traveller Bus',
      tripType: 'round_trip',
      pickupLocation: 'Hadapsar, Pune',
      destination: 'Lonavala Resort Wedding Charter',
      startDate: offsetDateISO(205),
      returnDate: offsetDateISO(207),
      days: 3,
      estimatedKm: 900,
      billableKm: 900,
      passengers: 18,
      customerName: 'Rohan Gaikwad',
      customerPhone: '9890123456',
      notes: 'Pre-booking inquiry for wedding guests — 18 people.',
      baseFare: 23400,
      driverAllowance: 2100,
      totalEstimatedFare: 25500,
      status: 'pending',
      isPreBooking: true,
    },
  ];
}

function safeRead<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      const initial = fallback();
      localStorage.setItem(key, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or private mode fallback: keep app functional in memory
  }
}

/**
 * Async storage service structured with Promises so swapping
 * localStorage for REST API calls later requires zero UI rewrites.
 */
export const storageService = {
  async getVehicles(): Promise<Vehicle[]> {
    return safeRead<Vehicle[]>(STORAGE_KEYS.VEHICLES, () => DEFAULT_VEHICLES);
  },

  async updateVehicle(
    vehicleId: string,
    updates: Partial<
      Pick<Vehicle, 'ratePerKm' | 'driverAllowancePerDay' | 'minKmPerDay' | 'status' | 'launchBadgeText' | 'isEstimatedRate'>
    >
  ): Promise<Vehicle[]> {
    const vehicles = await this.getVehicles();
    const updated = vehicles.map((vehicle) => {
      if (vehicle.id !== vehicleId) return vehicle;
      const nextStatus = updates.status ?? vehicle.status;
      let nextBadge = updates.launchBadgeText ?? vehicle.launchBadgeText;
      let nextEstimated = updates.isEstimatedRate ?? vehicle.isEstimatedRate;

      if (updates.status && !updates.launchBadgeText) {
        if (nextStatus === 'available') {
          nextBadge = 'Available Now';
          nextEstimated = false;
        } else if (nextStatus === 'coming_soon') {
          nextBadge = `Arriving in ${businessConfig.fleetExpansionEta} — Pre-Bookings Open`;
          nextEstimated = true;
        } else if (nextStatus === 'maintenance') {
          nextBadge = 'Scheduled Maintenance';
        }
      }

      return {
        ...vehicle,
        ...updates,
        status: nextStatus,
        launchBadgeText: nextBadge,
        isEstimatedRate: nextEstimated,
      };
    });
    safeWrite(STORAGE_KEYS.VEHICLES, updated);
    return updated;
  },

  async getBookings(): Promise<Booking[]> {
    return safeRead<Booking[]>(STORAGE_KEYS.BOOKINGS, getInitialBookings);
  },

  async addBooking(
    input: Omit<Booking, 'id' | 'createdAt' | 'status'>
  ): Promise<{ booking: Booking; bookings: Booking[] }> {
    const existing = await this.getBookings();
    const nextNumber = 2404 + existing.length;
    const booking: Booking = {
      ...input,
      id: `BK-${nextNumber}`,
      createdAt: new Date().toISOString(),
      status: 'pending',
    };
    const updated = [booking, ...existing];
    safeWrite(STORAGE_KEYS.BOOKINGS, updated);
    return { booking, bookings: updated };
  },

  async updateBookingStatus(bookingId: string, status: BookingStatus): Promise<Booking[]> {
    const existing = await this.getBookings();
    const updated = existing.map((item) =>
      item.id === bookingId ? { ...item, status } : item
    );
    safeWrite(STORAGE_KEYS.BOOKINGS, updated);
    return updated;
  },

  async deleteBooking(bookingId: string): Promise<Booking[]> {
    const existing = await this.getBookings();
    const updated = existing.filter((item) => item.id !== bookingId);
    safeWrite(STORAGE_KEYS.BOOKINGS, updated);
    return updated;
  },

  async getBlockedDates(): Promise<BlockedDate[]> {
    return safeRead<BlockedDate[]>(STORAGE_KEYS.BLOCKED_DATES, getInitialBlockedDates);
  },

  async addBlockedDate(
    vehicleId: string,
    date: string,
    reason: string
  ): Promise<BlockedDate[]> {
    const existing = await this.getBlockedDates();
    const alreadyExists = existing.some(
      (item) => item.vehicleId === vehicleId && item.date === date
    );
    if (alreadyExists) {
      return existing;
    }
    const entry: BlockedDate = {
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      vehicleId,
      date,
      reason: reason.trim() || 'Booked / Unavailable',
      createdAt: new Date().toISOString(),
    };
    const updated = [...existing, entry].sort((a, b) => a.date.localeCompare(b.date));
    safeWrite(STORAGE_KEYS.BLOCKED_DATES, updated);
    return updated;
  },

  async removeBlockedDate(id: string): Promise<BlockedDate[]> {
    const existing = await this.getBlockedDates();
    const updated = existing.filter((item) => item.id !== id);
    safeWrite(STORAGE_KEYS.BLOCKED_DATES, updated);
    return updated;
  },

  async getTourPackages(): Promise<TourPackage[]> {
    return DEFAULT_TOUR_PACKAGES;
  },

  async resetDemoData(): Promise<{
    vehicles: Vehicle[];
    bookings: Booking[];
    blockedDates: BlockedDate[];
  }> {
    const vehicles = DEFAULT_VEHICLES;
    const bookings = getInitialBookings();
    const blockedDates = getInitialBlockedDates();
    safeWrite(STORAGE_KEYS.VEHICLES, vehicles);
    safeWrite(STORAGE_KEYS.BOOKINGS, bookings);
    safeWrite(STORAGE_KEYS.BLOCKED_DATES, blockedDates);
    return { vehicles, bookings, blockedDates };
  },
};
