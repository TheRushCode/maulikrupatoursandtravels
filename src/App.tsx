import { useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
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
  const [tourPackages, setTourPackages] = useState<TourPackage[]>(DEFAULT_TOUR_PACKAGES);

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('force-cruiser');
  const [prefill, setPrefill] = useState<PrefillPayload | null>(null);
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
      const [loadedVehicles, loadedBookings, loadedBlocked, loadedPackages] = await Promise.all([
        storageService.getVehicles(),
        storageService.getBookings(),
        storageService.getBlockedDates(),
        storageService.getTourPackages(),
      ]);
      if (!active) return;
      setVehicles(loadedVehicles);
      setBookings(loadedBookings);
      setBlockedDates(loadedBlocked);
      setTourPackages(loadedPackages);
    }
    hydrate();
    return () => {
      active = false;
    };
  }, []);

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
      pickupLocation: 'Darphal, Solapur, Maharashtra', // Default pickup location for packages
      destination: pkg.destinations.join(', '),
      estimatedKm: pkg.estimatedKm,
      days: pkg.days,
      notes: `Package Inquiry: ${pkg.title} (${pkg.durationLabel})`,
      nonce: Date.now(),
    });
    scrollToSection('calculator');
  };

  const handleBookingCreated = async (
    payload: Omit<Booking, 'id' | 'createdAt' | 'status'>
  ): Promise<Booking> => {
    const { booking, bookings: updated } = await storageService.addBooking(payload);
    setBookings(updated);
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

  const handleResetDemoData = async () => {
    const restored = await storageService.resetDemoData();
    setVehicles(restored.vehicles);
    setBookings(restored.bookings);
    setBlockedDates(restored.blockedDates);
  };

  const cruiserRate =
    vehicles.find((v) => v.id === 'force-cruiser')?.ratePerKm ?? 18;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      />

      <main>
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
      </main>

      <Footer onOpenAdmin={() => setAdminOpen(true)} />

      <MobileActionBar onWhatsAppQuoteClick={() => scrollToSection('calculator')} />

      <AdminDashboard
        isOpen={adminOpen}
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
      />
    </div>
  );
}
