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

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'sahyadri_admin_token';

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
    fallbackGradient: 'from-neutral-800 via-neutral-900 to-positive-950',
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
    fallbackGradient: 'from-neutral-800 via-gold-950/60 to-neutral-950',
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
    fallbackGradient: 'from-positive-950 via-neutral-900 to-neutral-950',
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
    fallbackGradient: 'from-gold-950 via-neutral-900 to-neutral-950',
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
    fallbackGradient: 'from-gold-900/60 via-neutral-900 to-neutral-950',
  },
];

export const DEFAULT_TESTIMONIALS: Testimonial[] = [];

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

function getAuthHeaders(): HeadersInit {
  const token = sessionStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function request(url: string, options?: RequestInit): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(15000), ...options });
  } catch {
    throw new Error('Could not reach the booking service. Check your connection and try again.');
  }
  if (res.status === 401 && !url.endsWith('/auth/login')) {
    sessionStorage.removeItem(TOKEN_KEY);
    throw new Error('Your owner session expired. Please sign in again.');
  }
  if (!res.ok && !(res.status === 401 && url.endsWith('/auth/login'))) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message || 'The service could not complete this request. Please try again.');
  }
  return res;
}

export const storageService = {
  // --- ADMIN AUTH HELPERS ---
  async loginAdmin(password: string): Promise<boolean> {
    const res = await request(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    if (data.token) {
      sessionStorage.setItem(TOKEN_KEY, data.token);
      return true;
    }
    return false;
  },

  async logoutAdmin(): Promise<void> {
    await request(API_BASE + "/auth/logout", { method: "POST", headers: getAuthHeaders(), body: "{}" });
    sessionStorage.removeItem(TOKEN_KEY);
  },

  hasAdminToken(): boolean {
    return Boolean(sessionStorage.getItem(TOKEN_KEY));
  },

  // --- VEHICLES ---
  async trackBooking(code: string): Promise<{ vehicleName: string; startDate: string; returnDate: string; status: string }> {
    const res = await request(API_BASE + '/tracking', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }),
    });
    return res.json();
  },

  async isAvailable(vehicleId: string, startDate: string, returnDate: string): Promise<boolean> {
    const params = new URLSearchParams({ vehicleId, startDate, returnDate });
    const response = await request(API_BASE + '/availability?' + params);
    return (await response.json()).available;
  },

  async getVehicles(): Promise<Vehicle[]> {
    const res = await request(`${API_BASE}/vehicles`);
    const dbVehicles: Partial<Vehicle>[] = await res.json();


    // Merge live DB rates/status with static UI metadata (images, specs, gradients)
    return DEFAULT_VEHICLES.filter(def => dbVehicles.some(vehicle => vehicle.id === def.id)).map((def) => {
      const match = dbVehicles.find((v) => v.id === def.id);
      return match ? { ...def, ...match } : def;
    });
  },

  async publishVehicle(id: string): Promise<void> {
    await request(API_BASE + '/admin/vehicles/' + encodeURIComponent(id), { method: 'POST', headers: getAuthHeaders(), body: '{}' });
  },

  async updateVehicle(
    vehicleId: string,
    updates: Partial<
      Pick<
        Vehicle,
        | 'ratePerKm'
        | 'driverAllowancePerDay'
        | 'minKmPerDay'
        | 'status'
        | 'launchBadgeText'
        | 'isEstimatedRate'
      >
    >
  ): Promise<Vehicle[]> {
    await request(`${API_BASE}/vehicles/${vehicleId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    return this.getVehicles();
  },

  // --- BOOKINGS ---
  async getBookings(): Promise<Booking[]> {
    if (!this.hasAdminToken()) return [];
    const res = await request(API_BASE + '/bookings', { headers: getAuthHeaders() });
    return res.json();
  },

  async addBooking(
    input: Omit<Booking, 'id' | 'createdAt' | 'status'>,
    requestKey?: string,
    manual = false
  ): Promise<Booking> {
    const res = await request(API_BASE + (manual ? "/admin/bookings" : "/bookings"), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(manual && getAuthHeaders()), ...(requestKey && { 'Idempotency-Key': requestKey }) },
      body: JSON.stringify(input),
    });
    return res.json();
  },

  async updateBookingStatus(bookingId: string, status: BookingStatus): Promise<Booking[]> {
    await request(`${API_BASE}/bookings/${bookingId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
    return this.getBookings();
  },

  async deleteBooking(bookingId: string): Promise<Booking[]> {
    await request(`${API_BASE}/bookings/${bookingId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return this.getBookings();
  },

  // --- BLOCKED DATES ---
  async getBlockedDates(admin = false): Promise<BlockedDate[]> {
    const endpoint = admin ? '/admin/blocked-dates' : '/blocked-dates';
    const res = await request(API_BASE + endpoint, admin ? { headers: getAuthHeaders() } : {});
    return res.json();
  },

  async addBlockedDate(
    vehicleId: string,
    date: string,
    reason: string
  ): Promise<BlockedDate[]> {
    await request(`${API_BASE}/blocked-dates`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        vehicleId,
        date,
        reason: reason.trim() || 'Booked / Unavailable',
      }),
    });
    return this.getBlockedDates(true);
  },

  async removeBlockedDate(id: string): Promise<BlockedDate[]> {
    await request(`${API_BASE}/blocked-dates/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return this.getBlockedDates(true);
  },

  async getTourPackages(): Promise<TourPackage[]> {
    return DEFAULT_TOUR_PACKAGES;
  },

  async resetDemoData(): Promise<{
    vehicles: Vehicle[];
    bookings: Booking[];
    blockedDates: BlockedDate[];
  }> {
    const [vehicles, bookings, blockedDates] = await Promise.all([
      this.getVehicles(),
      this.getBookings(),
      this.getBlockedDates(true),
    ]);
    return { vehicles, bookings, blockedDates };
  },
};
