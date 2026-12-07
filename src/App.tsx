import { BookingTracking } from './components/BookingTracking';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { FareCalculatorBooking, PrefillPayload } from './components/FareCalculatorBooking';
import { FleetShowcase } from './components/FleetShowcase';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { MobileActionBar } from './components/MobileActionBar';
import { Navbar } from './components/Navbar';
import { ReviewsAndFaq } from './components/ReviewsAndFaq';
import { TourPackages } from './components/TourPackages';
import {
  DEFAULT_FAQS,
  DEFAULT_TESTIMONIALS,
  DEFAULT_TOUR_PACKAGES,
  DEFAULT_VEHICLES,
  storageService,
} from './services/storageService';
import { BlockedDate, Booking, BookingStatus, TourPackage, Vehicle } from './types';

const AdminDashboard = lazy(() => import('./components/AdminDashboard').then(module => ({
  default: module.AdminDashboard,
})));

function getInitialTheme(): 'dark' | 'light' {
  try {
    return localStorage.getItem('sahyadri_theme') === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(getInitialTheme);
  const [vehicles, setVehicles] = useState<Vehicle[]>(DEFAULT_VEHICLES);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [blockedDates, setBlockedDates] = useState<BlockedDate[]>([]);
  const tourPackages = DEFAULT_TOUR_PACKAGES;
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('force-cruiser');
  const [prefill, setPrefill] = useState<PrefillPayload | null>(null);
  const [manual, setManual] = useState(false);
  const [adminOpen, setAdminOpen] = useState<boolean>(false);

  // Sync HTML .dark class and persist preference
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('sahyadri_theme', theme);
    } catch {
      // Ignore storage errors in private browsing
    }
  }, [theme]);

  // Load persisted state asynchronously on mount
  useEffect(() => {
    let active = true;
    async function hydrate() {
      const [loadedVehicles, loadedBlocked] = await Promise.all([
        storageService.getVehicles(),
        storageService.getBlockedDates(),
      ]);
      if (!active) return;
      setVehicles(loadedVehicles);
      setLoadError(false);
      setBlockedDates(loadedBlocked);
    }
    hydrate().catch(() => { if (active) setLoadError(true); });
    return () => {
      active = false;
    };
  }, [reload]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectVehicleFromFleet = (vehicleId: string) => {
    setSelectedVehicleId(vehicleId);
    setPrefill({
      vehicleId,
      nonce: Date.now(),
    });
    scrollToSection('calculator');
  };

  const handleBookPackage = (pkg: TourPackage) => {
    setSelectedVehicleId(pkg.recommendedVehicleId);
    setPrefill({
      vehicleId: pkg.recommendedVehicleId,
      tripType: pkg.tripType,
      pickupLocation: 'Pune',
      destination: pkg.destinations.join(', '),
      estimatedKm: pkg.estimatedKm,
      days: pkg.days,
      notes: `Package Inquiry: ${pkg.title} (${pkg.durationLabel})`,
      nonce: Date.now(),
    });
    scrollToSection('calculator');
  };

  const handleBookingCreated = async (
    payload: Omit<Booking, 'id' | 'createdAt' | 'status'>,
    requestKey?: string
  ): Promise<Booking> => {
    const booking = await storageService.addBooking(payload, requestKey, manual);
    setManual(false);
    if (storageService.hasAdminToken()) setBookings(current => [booking, ...current]);
    return booking;
  };

  const handleUpdateBookingStatus = async (bookingId: string, status: BookingStatus) => {
    const updated = await storageService.updateBookingStatus(bookingId, status);
    setBookings(updated);
  };

  const handleDeleteBooking = async (bookingId: string) => {
    const updated = await storageService.deleteBooking(bookingId);
    setBookings(updated);
  };

  const handleUpdateVehicle = async (
    vehicleId: string,
    updates: Partial<
      Pick<Vehicle, 'ratePerKm' | 'driverAllowancePerDay' | 'minKmPerDay' | 'status' | 'launchBadgeText' | 'isEstimatedRate'>
    >
  ) => {
    const updated = await storageService.updateVehicle(vehicleId, updates);
    setVehicles(updated);
  };

  const handleAddBlockedDates = async (
    vehicleId: string,
    dates: string[],
    reason: string
  ) => {
    let latest = blockedDates;
    for (const date of dates) {
      latest = await storageService.addBlockedDate(vehicleId, date, reason);
    }
    setBlockedDates(latest);
  };

  const handleRemoveBlockedDate = async (id: string) => {
    const updated = await storageService.removeBlockedDate(id);
    setBlockedDates(updated);
  };

  const handleResetDemoData = useCallback(async () => {
    const restored = await storageService.resetDemoData();
    setVehicles(restored.vehicles);
    setBookings(restored.bookings);
    setBlockedDates(restored.blockedDates);
  }, []);

  const cruiserRate =
    vehicles.find((v) => v.id === 'force-cruiser')?.ratePerKm ?? 18;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      />

      <main>
        {loadError && <div role="alert" className="p-4 text-center bg-amber-100 text-slate-900">
          Live rates and availability could not be loaded. Displaying sample estimates.{' '}
          <button className="underline" onClick={() => setReload(n => n + 1)}>Retry</button>
        </div>}
        <Hero
          cruiserRate={cruiserRate}
          onQuoteClick={() => scrollToSection('calculator')}
          onFleetClick={() => scrollToSection('fleet')}
        />

        <FleetShowcase
          vehicles={vehicles}
          blockedDates={blockedDates}
          selectedVehicleId={selectedVehicleId}
          onSelectVehicle={handleSelectVehicleFromFleet}
        />

        {manual && <p className="p-3 text-center">Recording an owner booking.{' '}
          <button className="underline" onClick={() => setManual(false)}>Switch to customer inquiry</button></p>}
        <FareCalculatorBooking
          vehicles={vehicles}
          blockedDates={blockedDates}
          selectedVehicleId={selectedVehicleId}
          onVehicleChange={setSelectedVehicleId}
          prefill={prefill}
          onBookingCreated={handleBookingCreated}
        />

        <TourPackages
          packages={tourPackages}
          vehicles={vehicles}
          onBookPackage={handleBookPackage}
        />

        <ReviewsAndFaq
          testimonials={DEFAULT_TESTIMONIALS}
          faqs={DEFAULT_FAQS}
        />
        <BookingTracking />
      </main>

      <Footer onOpenAdmin={() => setAdminOpen(true)} />

      <MobileActionBar onWhatsAppQuoteClick={() => scrollToSection('calculator')} />

      {adminOpen && <Suspense fallback={<div role="status">Loading owner dashboard…</div>}><AdminDashboard
        isOpen={adminOpen}
        onManualBooking={() => { setManual(true); setAdminOpen(false); scrollToSection("calculator"); }}
        onClose={() => setAdminOpen(false)}
        vehicles={vehicles}
        bookings={bookings}
        blockedDates={blockedDates}
        onUpdateBookingStatus={handleUpdateBookingStatus}
        onDeleteBooking={handleDeleteBooking}
        onUpdateVehicle={handleUpdateVehicle}
        onAddBlockedDates={handleAddBlockedDates}
        onRemoveBlockedDate={handleRemoveBlockedDate}
        onResetDemoData={handleResetDemoData}
      /></Suspense>}
    </div>
  );
}
