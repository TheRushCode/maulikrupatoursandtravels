import { storageService } from '../services/storageService';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Info,
  MapPin,
  Phone,
  Users,
  X,
} from 'lucide-react';
import { businessConfig } from '../config/businessConfig';
import { BlockedDate, Booking, TripType, Vehicle } from '../types';
import {
  addDaysISO,
  buildCustomerWhatsAppMessage,
  calculateFareBreakdown,
  calculateTripDays,
  findBlockedDateConflicts,
  formatCurrency,
  formatReadableDate,
  getTodayISO,
  getTripTypeLabel,
} from '../utils/fareUtils';

export interface PrefillPayload {
  vehicleId?: string;
  tripType?: TripType;
  pickupLocation?: string;
  destination?: string;
  estimatedKm?: number;
  days?: number;
  notes?: string;
  nonce: number;
}

interface FareCalculatorBookingProps {
  vehicles: Vehicle[];
  blockedDates: BlockedDate[];
  selectedVehicleId: string;
  onVehicleChange: (vehicleId: string) => void;
  prefill: PrefillPayload | null;
  onBookingCreated: (
    payload: Omit<Booking, 'id' | 'createdAt' | 'status'>,
    requestKey?: string
  ) => Promise<Booking>;
}

const DISTANCE_PRESETS = [300, 500, 800, 1200];

const TRIP_TYPE_OPTIONS: { value: TripType; label: string }[] = [
  { value: 'round_trip', label: 'Round-Trip' },
  { value: 'one_way', label: 'One-Way Drop' },
  { value: 'multi_day', label: 'Multi-Day Tour' },
];

export function FareCalculatorBooking({
  vehicles,
  blockedDates,
  selectedVehicleId,
  onVehicleChange,
  prefill,
  onBookingCreated,
}: FareCalculatorBookingProps) {
  const today = useMemo(() => getTodayISO(), []);
  const defaultStart = useMemo(() => addDaysISO(today, 5), [today]);
  const defaultReturn = useMemo(() => addDaysISO(today, 6), [today]);

  const [tripType, setTripType] = useState<TripType>('round_trip');
  const [pickupLocation, setPickupLocation] = useState<string>('Pune');
  const [destination, setDestination] = useState<string>('Mahabaleshwar & Panchgani');
  const [startDate, setStartDate] = useState<string>(defaultStart);
  const [returnDate, setReturnDate] = useState<string>(defaultReturn);
  const [estimatedKm, setEstimatedKm] = useState<number>(600);
  const [passengers, setPassengers] = useState<number>(10);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  const [step, setStep] = useState(0);
  const stepHeading = useRef<Array<HTMLHeadingElement | null>>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [confirmedBooking, setConfirmedBooking] = useState<{
    booking: Booking;
    messageText: string;
  } | null>(null);
  const lastSubmission = useRef<{ fingerprint: string; key?: string } | null>(null);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);

  const activeVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) ?? vehicles[0],
    [vehicles, selectedVehicleId]
  );

  // Apply prefill when user clicks a tour package or vehicle CTA
  useEffect(() => {
    if (!prefill) return;
    setStep(0);
    if (prefill.vehicleId) {
      onVehicleChange(prefill.vehicleId);
      const targetVehicle = vehicles.find((v) => v.id === prefill.vehicleId);
      if (targetVehicle && targetVehicle.status === 'coming_soon') {
        const futureStart = addDaysISO(today, 185);
        setStartDate(futureStart);
        setReturnDate(addDaysISO(futureStart, Math.max((prefill.days ?? 2) - 1, 0)));
      }
    }
    if (prefill.tripType) setTripType(prefill.tripType);
    if (prefill.pickupLocation) setPickupLocation(prefill.pickupLocation);
    if (prefill.destination) setDestination(prefill.destination);
    if (prefill.estimatedKm) setEstimatedKm(prefill.estimatedKm);
    if (
      prefill.days &&
      (!prefill.vehicleId ||
        vehicles.find((v) => v.id === prefill.vehicleId)?.status !== 'coming_soon')
    ) {
      const start = startDate >= today ? startDate : addDaysISO(today, 5);
      setStartDate(start);
      setReturnDate(addDaysISO(start, Math.max(prefill.days - 1, 0)));
    }
    if (prefill.notes !== undefined) setNotes(prefill.notes);
    setFormError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill?.nonce]);

  // Keep passengers within vehicle capacity if user switches from Traveller to Cruiser
  useEffect(() => {
    if (activeVehicle && passengers > activeVehicle.maxPassengers) {
      setPassengers(activeVehicle.maxPassengers);
    }
  }, [activeVehicle, passengers]);

  // Keep returnDate >= startDate
  const handleStartDateChange = (nextStart: string) => {
    setStartDate(nextStart);
    if (!returnDate || returnDate < nextStart) {
      setReturnDate(nextStart);
    }
  };

  const effectiveReturnDate =
    tripType === 'one_way' ? startDate : returnDate < startDate ? startDate : returnDate;
  const [availability, setAvailability] = useState<'checking' | 'open' | 'busy' | 'unknown'>('checking');
  useEffect(() => {
    let current = true;
    setAvailability('checking');
    const timer = setTimeout(() => {
      storageService.isAvailable(selectedVehicleId, startDate, effectiveReturnDate)
        .then(open => { if (current) setAvailability(open ? 'open' : 'busy'); })
        .catch(() => { if (current) setAvailability('unknown'); });
    }, 250);
    return () => { current = false; clearTimeout(timer); };
  }, [selectedVehicleId, startDate, effectiveReturnDate]);

  const days = useMemo(
    () => calculateTripDays(startDate, effectiveReturnDate),
    [startDate, effectiveReturnDate]
  );

  const fare = useMemo(() => {
    if (!activeVehicle) {
      return {
        days: 1,
        estimatedKm: 300,
        minRequiredKm: 300,
        billableKm: 300,
        ratePerKm: 18,
        baseFare: 5400,
        driverAllowancePerDay: 500,
        driverAllowance: 500,
        totalEstimatedFare: 5900,
      };
    }
    return calculateFareBreakdown(activeVehicle, days, estimatedKm);
  }, [activeVehicle, days, estimatedKm]);

  const dateConflicts = useMemo(() => {
    if (!activeVehicle) return [];
    return findBlockedDateConflicts(
      activeVehicle.id,
      startDate,
      effectiveReturnDate,
      blockedDates
    );
  }, [activeVehicle, startDate, effectiveReturnDate, blockedDates]);

  const upcomingBlockedForVehicle = useMemo(() => {
    if (!activeVehicle) return [];
    return blockedDates
      .filter((b) => b.vehicleId === activeVehicle.id && b.date >= today)
      .slice(0, 5);
  }, [activeVehicle, blockedDates, today]);

  function moveToStep(next: number) {
    setFormError(null);
    setStep(next);
    requestAnimationFrame(() => stepHeading.current[next]?.focus());
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!activeVehicle) return;
    if (step < 2) {
      if (step === 1 && (!pickupLocation.trim() || !destination.trim() || !startDate ||
          startDate < getTodayISO() || estimatedKm < 50)) {
        setFormError('Check your pickup, destination, dates and estimated distance before continuing.');
        return;
      }
      moveToStep(step + 1);
      return;
    }

    const cleanName = customerName.trim();
    const cleanDigits = customerPhone.replace(/[^\d]/g, '');
    const cleanPickup = pickupLocation.trim();
    const cleanDest = destination.trim();

    if (!cleanPickup || !cleanDest) {
      setFormError('Please enter both pickup location and destination.');
      return;
    }

    if (!startDate || startDate < getTodayISO()) {
      setFormError('Choose today or a future travel date.');
      return;
    }

    if (estimatedKm < 50) {
      setFormError('Please enter an estimated distance of at least 50 km.');
      return;
    }

    if (cleanName.length < 2) {
      setFormError('Please enter your full name so our owner can address your quote.');
      return;
    }

    if (!/^(?:91)?\d{10}$/.test(cleanDigits)) {
      setFormError('Please enter a valid 10-digit mobile number for booking confirmation.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        vehicleId: activeVehicle.id,
        vehicleName: activeVehicle.name,
        tripType,
        pickupLocation: cleanPickup,
        destination: cleanDest,
        startDate,
        returnDate: effectiveReturnDate,
        days: fare.days,
        estimatedKm: fare.estimatedKm,
        billableKm: fare.billableKm,
        passengers,
        customerName: cleanName,
        customerPhone: cleanDigits.slice(-10),
        notes: notes.trim() || undefined,
        baseFare: fare.baseFare,
        driverAllowance: fare.driverAllowance,
        totalEstimatedFare: fare.totalEstimatedFare,
        isPreBooking: activeVehicle.status === 'coming_soon',
      };
      const fingerprint = JSON.stringify(payload);
      if (lastSubmission.current?.fingerprint !== fingerprint) {
        lastSubmission.current = { fingerprint, key: globalThis.crypto?.randomUUID?.() };
      }
      const booking = await onBookingCreated(payload, lastSubmission.current.key);
      lastSubmission.current = null;

      const messageText = buildCustomerWhatsAppMessage(booking);

      setConfirmedBooking({ booking, messageText });
      setCopiedSummary(false);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not confirm your inquiry. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopySummary = async () => {
    if (!confirmedBooking) return;
    try {
      await navigator.clipboard.writeText(confirmedBooking.messageText);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // Clipboard may be restricted in some preview contexts
    }
  };

  if (!activeVehicle) return null;

  const isPreBooking = activeVehicle.status === 'coming_soon';

  return (
    <section
      id="calculator"
      className="py-14 sm:py-20 bg-background border-b border-border"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-accent-ink">
            Smart Fare Estimator &amp; Instant Inquiry
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-foreground text-balance">
            Calculate your exact outstation estimate in seconds.
          </h2>
          <p className="mt-3 text-base text-secondary-ink leading-relaxed">
            Pick your vehicle, travel dates, and route distance. Your inquiry is sent directly to{' '}
            {businessConfig.ownerName}&apos;s booking desk for quick confirmation.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          {/* Left Column: Booking Form Inputs */}
          <div className="lg:col-span-7 brand-card rounded-2xl border border-border bg-surface p-5 sm:p-7 space-y-6">
            {/* Step 1: Vehicle Selection */}
            <fieldset hidden={step !== 0} className="min-w-0 space-y-5" aria-label="Choose your vehicle">
              <h3 tabIndex={-1} ref={el => { stepHeading.current[0] = el; }} className="booking-step"><span>01 / 03</span>Choose your vehicle</h3>
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2.5">
                Select Vehicle
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {vehicles.map((vehicle) => {
                  const selected = vehicle.id === activeVehicle.id;
                  const comingSoon = vehicle.status === 'coming_soon';
                  return (
                    <button
                      key={vehicle.id}
                      type="button"
                      onClick={() => onVehicleChange(vehicle.id)}
                      className={`text-left rounded-xl border p-4 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 ${
                        selected
                          ? 'border-gold-500 bg-gold-500/10 dark:bg-gold-500/10'
                          : 'border-border bg-background hover:border-neutral-300 dark:hover:border-neutral-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-foreground">
                          {vehicle.name}
                        </span>
                        <span className="font-sans text-xs font-semibold tabular-nums text-accent-ink">
                          {businessConfig.currencySymbol}
                          {vehicle.ratePerKm}/km
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-secondary-ink">
                        {vehicle.seatingLabel} ·{' '}
                        <span
                          className={
                            comingSoon
                              ? 'text-accent-ink font-medium'
                              : vehicle.status === 'available'
                              ? 'text-positive-700 dark:text-positive-400 font-medium'
                              : 'text-secondary-ink'
                          }
                        >
                          {comingSoon
                            ? 'Pre-Book (6 Months)'
                            : vehicle.status === 'available'
                            ? 'Available Now'
                            : 'Maintenance'}
                        </span>
                      </p>
                    </button>
                  );
                })}
              </div>

              {isPreBooking && (
                <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-gold-500/30 bg-gold-500/10 p-3 text-xs sm:text-sm text-accent-ink">
                  <Info
                    className="h-4 w-4 shrink-0 mt-0.5 text-accent-ink"
                    aria-hidden="true"
                  />
                  <span>
                    This vehicle arrives in {businessConfig.fleetExpansionEta}. Submit your
                    preferred future dates to reserve a priority pre-booking slot with zero upfront
                    commitment.
                  </span>
                </div>
              )}
            </div>

            {/* Step 2: Trip Type */}
            </fieldset>
            <fieldset hidden={step !== 1} className="min-w-0 space-y-5" aria-label="Plan your route">
              <h3 tabIndex={-1} ref={el => { stepHeading.current[1] = el; }} className="booking-step"><span>02 / 03</span>Plan your route</h3>
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2.5">
                Trip Type
              </label>
              <div
                role="radiogroup"
                aria-label="Trip Type"
                className="grid grid-cols-3 gap-1.5 rounded-xl border border-border bg-background p-1"
              >
                {TRIP_TYPE_OPTIONS.map((option) => {
                  const active = tripType === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setTripType(option.value)}
                      className={`min-h-[40px] rounded-lg px-2.5 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap truncate ${
                        active
                          ? 'bg-white dark:bg-neutral-800 text-foreground shadow-xs'
                          : 'text-secondary-ink hover:text-neutral-950 dark:hover:text-white'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Route */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pickup-location"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Pickup Location
                </label>
                <div className="relative">
                  <MapPin
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400"
                    aria-hidden="true"
                  />
                  <input
                    id="pickup-location"
                    type="text"
                    required
                    value={pickupLocation}
                    onChange={(e) => setPickupLocation(e.target.value)}
                    placeholder="e.g., Swargate, Pune"
                    className="w-full min-h-[46px] rounded-lg border border-border bg-surface pl-10 pr-3.5 py-2.5 text-sm text-foreground placeholder:text-neutral-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/25"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="destination-location"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Destination(s)
                </label>
                <div className="relative">
                  <MapPin
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gold-500"
                    aria-hidden="true"
                  />
                  <input
                    id="destination-location"
                    type="text"
                    required
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="e.g., Mahabaleshwar, Shirdi, Goa"
                    className="w-full min-h-[46px] rounded-lg border border-border bg-surface pl-10 pr-3.5 py-2.5 text-sm text-foreground placeholder:text-neutral-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/25"
                  />
                </div>
              </div>
            </div>

            {/* Step 4: Travel Dates + Real-Time Conflict Warning */}
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="start-date"
                    className="block text-sm font-medium text-foreground mb-1.5"
                  >
                    Start Date
                  </label>
                  <div className="relative">
                    <Calendar
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400"
                      aria-hidden="true"
                    />
                    <input
                      id="start-date"
                      type="date"
                      min={today}
                      required
                      value={startDate}
                      onChange={(e) => handleStartDateChange(e.target.value)}
                      className="w-full min-h-[46px] rounded-lg border border-border bg-surface pl-10 pr-3.5 py-2.5 text-sm font-sans tabular-nums text-foreground focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/25"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="return-date"
                      className="block text-sm font-medium text-foreground"
                    >
                      Return Date
                    </label>
                    <span className="text-xs font-sans tabular-nums text-accent-ink font-medium">
                      {days} {days === 1 ? 'Day' : 'Days'}
                    </span>
                  </div>
                  <div className="relative">
                    <Calendar
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400"
                      aria-hidden="true"
                    />
                    <input
                      id="return-date"
                      type="date"
                      min={startDate || today}
                      disabled={tripType === 'one_way'}
                      value={effectiveReturnDate}
                      onChange={(e) => setReturnDate(e.target.value)}
                      className="w-full min-h-[46px] rounded-lg border border-border bg-surface pl-10 pr-3.5 py-2.5 text-sm font-sans tabular-nums text-foreground disabled:opacity-50 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/25"
                    />
                  </div>
                </div>
              </div>

              {/* Date Conflict Alert */}
              {dateConflicts.length > 0 && (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2.5 rounded-lg border border-danger-500/40 bg-danger-500/10 p-3.5 text-xs sm:text-sm text-danger-800 dark:text-danger-200"
                >
                  <AlertTriangle
                    className="h-4 w-4 shrink-0 mt-0.5 text-danger-600 dark:text-danger-400"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">
                      Date conflict detected for {activeVehicle.name}
                    </p>
                    <p className="mt-0.5 text-xs opacity-90">
                      Already booked on:{' '}
                      <span className="font-sans tabular-nums font-semibold">
                        {dateConflicts.map((c) => formatReadableDate(c.date)).join(', ')}
                      </span>
                      . Choose another vehicle or nearby open dates.
                    </p>
                  </div>
                </div>
              )}

              {upcomingBlockedForVehicle.length > 0 && dateConflicts.length === 0 && (
                <p className="mt-2 text-xs text-secondary-ink">
                  Currently booked dates for {activeVehicle.shortName}:{' '}
                  <span className="font-sans tabular-nums text-foreground">
                    {upcomingBlockedForVehicle.map((b) => formatReadableDate(b.date)).join(' · ')}
                  </span>
                </p>
              )}
            </div>

            {/* Step 5: Distance + Quick Chips & Passengers */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-8">
                <label
                  htmlFor="estimated-km"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Estimated Total Distance (km)
                </label>
                <input
                  id="estimated-km"
                  type="number"
                  min={50}
                  max={10000}
                  step={10}
                  required
                  value={estimatedKm}
                  onChange={(e) => setEstimatedKm(Math.max(0, Number(e.target.value)))}
                  className="w-full min-h-[46px] rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm font-sans tabular-nums text-foreground focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/25"
                />
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-secondary-ink mr-1">
                    Quick select:
                  </span>
                  {DISTANCE_PRESETS.map((km) => {
                    const active = estimatedKm === km;
                    return (
                      <button
                        key={km}
                        type="button"
                        onClick={() => setEstimatedKm(km)}
                        className={`rounded-md border px-2.5 py-1 text-xs font-sans font-medium tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'border-gold-500 bg-accent text-accent-foreground'
                            : 'border-border bg-neutral-100 dark:bg-neutral-800 text-foreground hover:border-gold-500/60'
                        }`}
                      >
                        {km} km
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="passenger-count"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Passengers
                </label>
                <div className="relative">
                  <Users
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400"
                    aria-hidden="true"
                  />
                  <input
                    id="passenger-count"
                    type="number"
                    min={1}
                    max={activeVehicle.maxPassengers}
                    required
                    value={passengers}
                    onChange={(e) =>
                      setPassengers(
                        Math.min(
                          activeVehicle.maxPassengers,
                          Math.max(1, Number(e.target.value) || 1)
                        )
                      )
                    }
                    className="w-full min-h-[46px] rounded-lg border border-border bg-surface pl-10 pr-3.5 py-2.5 text-sm font-sans tabular-nums text-foreground focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/25"
                  />
                </div>
                <p className="mt-1.5 text-xs text-secondary-ink">
                  Max {activeVehicle.maxPassengers} guests
                </p>
              </div>
            </div>

            {/* Step 6: Contact Info */}
            </fieldset>
            <fieldset hidden={step !== 2} className="min-w-0 space-y-5" aria-label="Contact details">
              <h3 tabIndex={-1} ref={el => { stepHeading.current[2] = el; }} className="booking-step"><span>03 / 03</span>Contact details</h3>
            <div className="pt-4 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="customer-name"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Your Full Name *
                </label>
                <input
                  id="customer-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g., Amit Kulkarni"
                  className="w-full min-h-[46px] rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-neutral-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/25"
                />
              </div>

              <div>
                <label
                  htmlFor="customer-phone"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Mobile / WhatsApp Number *
                </label>
                <div className="relative">
                  <Phone
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400"
                    aria-hidden="true"
                  />
                  <input
                    id="customer-phone"
                    type="tel"
                    inputMode="numeric"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full min-h-[46px] rounded-lg border border-border bg-surface pl-10 pr-3.5 py-2.5 text-sm font-sans tabular-nums text-foreground placeholder:font-sans placeholder:text-neutral-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/25"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="trip-notes"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Special Requests (Optional)
                </label>
                <input
                  id="trip-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., 5 AM pickup, AC preference, roof carrier luggage, senior citizens"
                  className="w-full min-h-[46px] rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-neutral-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/25"
                />
              </div>
            </div>

            </fieldset>
            <div className="flex justify-between gap-3">
              {step > 0 && <button type="button" className="rounded-lg border border-border px-4 py-2" onClick={() => moveToStep(step - 1)}>Back</button>}
              {step < 2 && <button type="submit" className="ms-auto rounded-lg bg-primary px-5 py-3 text-primary-foreground hover:bg-primary-hover">
                {step === 0 ? 'Continue to trip details' : 'Continue to contact details'}
              </button>}
            </div>
            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-danger-500/40 bg-danger-500/10 px-4 py-3 text-sm text-danger-700 dark:text-danger-300"
              >
                {formError}
              </div>
            )}
          </div>

          {/* Right Column: Sticky Live Fare Breakdown Card */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 brand-card rounded-2xl border border-border bg-surface p-6 sm:p-7">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-border">
              <div>
                <p className="text-xs font-medium text-accent-ink">
                  Live Fare Breakdown
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-foreground">
                  {activeVehicle.name}
                </h3>
                <p className="mt-0.5 text-xs text-secondary-ink">
                  {getTripTypeLabel(tripType)} · {fare.days} {fare.days === 1 ? 'Day' : 'Days'} ·{' '}
                  {passengers} Guests
                </p>
              </div>
              <span className="font-sans text-xs font-semibold tabular-nums text-foreground bg-neutral-100 dark:bg-neutral-800 px-2.5 py-1 rounded-md">
                {businessConfig.currencySymbol}
                {fare.ratePerKm}/km
              </span>
            </div>

            <dl className="mt-5 space-y-3.5 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-secondary-ink">
                  Minimum Daily Running ({fare.days}d × {activeVehicle.minKmPerDay} km)
                </dt>
                <dd className="font-sans font-medium tabular-nums text-foreground">
                  {fare.minRequiredKm.toLocaleString('en-IN')} km
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">
                <dt className="text-secondary-ink">
                  Billable Distance{' '}
                  <span className="text-xs text-secondary-ink">
                    (max of {fare.estimatedKm} / {fare.minRequiredKm})
                  </span>
                </dt>
                <dd className="font-sans font-semibold tabular-nums text-foreground">
                  {fare.billableKm.toLocaleString('en-IN')} km
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">
                <dt className="text-secondary-ink">
                  Base Fare ({fare.billableKm} km × {businessConfig.currencySymbol}
                  {fare.ratePerKm})
                </dt>
                <dd className="font-sans font-semibold tabular-nums text-foreground">
                  {formatCurrency(fare.baseFare)}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">
                <dt className="text-secondary-ink">
                  Driver Allowance ({fare.days}d × {businessConfig.currencySymbol}
                  {fare.driverAllowancePerDay})
                </dt>
                <dd className="font-sans font-semibold tabular-nums text-foreground">
                  {formatCurrency(fare.driverAllowance)}
                </dd>
              </div>
            </dl>

            <div className="mt-6 pt-5 border-t border-border">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-sm font-semibold text-foreground">
                  Total Estimated Fare
                </span>
                <span className="font-sans text-3xl font-bold tabular-nums text-accent-ink">
                  {formatCurrency(fare.totalEstimatedFare)}
                </span>
              </div>

              <p className="mt-3 rounded-lg bg-background border border-border px-3.5 py-2.5 text-xs leading-relaxed text-secondary-ink">
                Toll, parking, and state border taxes extra as per actual receipts.
              </p>

              <p role="status" className="mt-3 text-sm">{{
                checking: 'Checking travel dates…', open: 'Available for these dates.',
                busy: 'Unavailable. Choose another vehicle or change your dates.',
                unknown: 'Live availability could not be loaded. Dates will be checked on submission.'
              }[availability]}</p>
              {step === 2 && <button
                type="submit" 
                disabled={isSubmitting || availability === 'busy' || availability === 'checking' || activeVehicle.status === 'maintenance'}
                className="mt-5 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-lg bg-accent px-5 py-3 text-sm sm:text-base font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-60 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
              >
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>
                  {isSubmitting
                    ? 'Sending Request...'
                    : activeVehicle.status === 'maintenance' ? 'Vehicle under maintenance' : isPreBooking
                    ? 'Submit Pre-Booking Request'
                    : 'Send Booking Request'}
                </span>
              </button>}

              <p className="mt-3 text-center text-xs text-secondary-ink">
                Your request goes straight to {businessConfig.ownerName}&apos;s admin dashboard. We
                will call or message you shortly to confirm.
              </p>
            </div>
          </div>
        </form>
      </div>

      {/* Confirmation Modal */}
      {confirmedBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-confirmed-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/75 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-lg brand-card rounded-2xl border border-border bg-surface p-6 sm:p-7 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-positive-500/15 text-positive-600 dark:text-positive-400">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-sans tabular-nums font-semibold text-positive-600 dark:text-positive-400">
                    Request ID · {confirmedBooking.booking.id}
                  </p>
                  <h3
                    id="booking-confirmed-title"
                    className="font-display text-xl font-bold text-foreground"
                  >
                    Request Sent to Admin
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmedBooking(null)}
                aria-label="Close confirmation dialog"
                className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-3 text-sm text-secondary-ink">
              Your trip inquiry for{' '}
              <strong className="text-foreground">
                {confirmedBooking.booking.vehicleName}
              </strong>{' '}
              ({formatCurrency(confirmedBooking.booking.totalEstimatedFare)}) has been sent directly
              to {businessConfig.ownerName}. You will receive a confirmation call on{' '}
              <strong className="text-foreground">
                {confirmedBooking.booking.customerPhone}
              </strong>{' '}
              shortly.
            </p>

            <p className="mt-4">Save this private code to track your booking.</p>
            <code className="block break-all select-all">{confirmedBooking.booking.trackingCode}</code>

            <pre className="mt-4 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl border border-border bg-background p-3.5 text-xs font-sans tabular-nums leading-relaxed text-foreground">
              {confirmedBooking.messageText}
            </pre>

            <div className="mt-5 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => setConfirmedBooking(null)}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-neutral-900 dark:bg-ocean px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
              >
                <span>Done</span>
              </button>

              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-border bg-white dark:bg-neutral-800 px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedSummary ? (
                  <>
                    <Check className="h-4 w-4 text-positive-500" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copy Summary</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}