import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarPlus,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  KeyRound,
  LogOut,
  MessageCircle,
  RotateCcw,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { businessConfig } from '../config/businessConfig';
import { storageService, DEFAULT_VEHICLES } from '../services/storageService';
import { BlockedDate, Booking, BookingStatus, Vehicle, VehicleStatus } from '../types';
import {
  buildOwnerReplyMessage,
  buildWhatsAppUrl,
  formatCurrency,
  formatReadableDate,
  getDatesInRange,
  getTodayISO,
  getTripTypeLabel,
} from '../utils/fareUtils';

interface AdminDashboardProps {
  isOpen: boolean;
  onManualBooking: () => void;
  onClose: () => void;
  vehicles: Vehicle[];
  bookings: Booking[];
  blockedDates: BlockedDate[];
  onUpdateBookingStatus: (bookingId: string, status: BookingStatus) => Promise<void>;
  onDeleteBooking: (bookingId: string) => Promise<void>;
  onUpdateVehicle: (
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
  ) => Promise<void>;
  onAddBlockedDates: (vehicleId: string, dates: string[], reason: string) => Promise<void>;
  onRemoveBlockedDate: (id: string) => Promise<void>;
  onResetDemoData: () => Promise<void>;
}

type AdminTab = 'inquiries' | 'fleet' | 'calendar';

const STATUS_BADGE_MAP: Record<BookingStatus, { label: string; className: string }> = {
  pending: {
    label: 'Pending',
    className: 'bg-gold-500/15 text-accent-ink border-gold-500/30',
  },
  confirmed: {
    label: 'Confirmed',
    className: 'bg-positive-500/15 text-positive-800 dark:text-positive-300 border-positive-500/30',
  },
  completed: {
    label: 'Completed',
    className: 'bg-information-500/15 text-information-800 dark:text-information-300 border-information-500/30',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-danger-500/15 text-danger-800 dark:text-danger-300 border-danger-500/30',
  },
};

export function AdminDashboard({
  isOpen,
  onClose,
  onManualBooking,
  vehicles,
  bookings,
  blockedDates,
  onUpdateBookingStatus,
  onDeleteBooking,
  onUpdateVehicle,
  onAddBlockedDates,
  onRemoveBlockedDate,
  onResetDemoData,
}: AdminDashboardProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    storageService.hasAdminToken()
  );
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('inquiries');

  // Local mirror of bookings so logging in fetches fresh MongoDB inquiries immediately
  const [liveBookings, setLiveBookings] = useState<Booking[]>(bookings);

  useEffect(() => {
    setLiveBookings(bookings);
  }, [bookings]);

  const [actionError, setActionError] = useState('');
  const reportError = (error: unknown) => {
    const message = error instanceof Error ? error.message : 'Request failed. Please retry.';
    setActionError(message);
    if (!storageService.hasAdminToken()) {
      setIsAuthenticated(false);
      setPinError(message);
    }
  };
  useEffect(() => {
    if (isOpen && isAuthenticated) {
      setActionError('');
      onResetDemoData().catch(reportError);
    }
  }, [isOpen, isAuthenticated, onResetDemoData]);

  // Inquiries state
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [blockedFromBookingId, setBlockedFromBookingId] = useState<string | null>(null);

  // Fleet editor drafts
  const [fleetDrafts, setFleetDrafts] = useState<
    Record<
      string,
      {
        ratePerKm: number;
        driverAllowancePerDay: number;
        minKmPerDay: number;
        status: VehicleStatus;
        launchBadgeText: string;
      }
    >
  >({});
  const [savedVehicleId, setSavedVehicleId] = useState<string | null>(null);

  // Calendar / Date blocker state
  const today = useMemo(() => getTodayISO(), []);
  const [calendarVehicleId, setCalendarVehicleId] = useState<string>(
    vehicles[0]?.id ?? 'force-cruiser'
  );
  const [blockStartDate, setBlockStartDate] = useState<string>(today);
  const [blockEndDate, setBlockEndDate] = useState<string>(today);
  const [blockReason, setBlockReason] = useState<string>('');
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return liveBookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.customerName.toLowerCase().includes(q) ||
        b.customerPhone.includes(q) ||
        b.destination.toLowerCase().includes(q) ||
        b.pickupLocation.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q)
      );
    });
  }, [liveBookings, statusFilter, searchQuery]);

  const vehicleBlockedList = useMemo(
    () =>
      blockedDates
        .filter((b) => b.vehicleId === calendarVehicleId)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [blockedDates, calendarVehicleId]
  );

  const vehicleBlockedMap = useMemo(() => {
    const map = new Map<string, BlockedDate>();
    for (const item of vehicleBlockedList) {
      map.set(item.date, item);
    }
    return map;
  }, [vehicleBlockedList]);

  const calendarGrid = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < firstDayWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push(iso);
    }
    return cells;
  }, [calendarMonth]);

  if (!isOpen) return null;

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setIsLoggingIn(true);
    try {
      const ok = await storageService.loginAdmin(pinInput.trim());
      if (ok) {
        setIsAuthenticated(true);
        setPinInput('');
      } else {
        setPinError('Incorrect admin password. Please check server/.env ADMIN_PASSWORD.');
      }
    } catch (error) {
      reportError(error);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await storageService.logoutAdmin();
    setIsAuthenticated(false);
  };

  const handleStatusChange = async (bookingId: string, status: BookingStatus) => {
    await onUpdateBookingStatus(bookingId, status);
    setLiveBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status } : b))
    );
  };

  const handleDelete = async (bookingId: string) => {
    await onDeleteBooking(bookingId);
    setLiveBookings((prev) => prev.filter((b) => b.id !== bookingId));
    setPendingDeleteId(null);
  };

  const getDraftForVehicle = (vehicle: Vehicle) => {
    return (
      fleetDrafts[vehicle.id] ?? {
        ratePerKm: vehicle.ratePerKm,
        driverAllowancePerDay: vehicle.driverAllowancePerDay,
        minKmPerDay: vehicle.minKmPerDay,
        status: vehicle.status,
        launchBadgeText: vehicle.launchBadgeText,
      }
    );
  };

  const updateDraftField = (
    vehicle: Vehicle,
    field: 'ratePerKm' | 'driverAllowancePerDay' | 'minKmPerDay' | 'status' | 'launchBadgeText',
    value: number | VehicleStatus | string
  ) => {
    const current = getDraftForVehicle(vehicle);
    let nextBadge = current.launchBadgeText;
    if (field === 'status') {
      if (value === 'available') nextBadge = 'Available Now';
      else if (value === 'coming_soon') {
        nextBadge = `Arriving in ${businessConfig.fleetExpansionEta} — Pre-Bookings Open`;
      } else if (value === 'maintenance') {
        nextBadge = 'Scheduled Maintenance';
      }
    }
    setFleetDrafts((prev) => ({
      ...prev,
      [vehicle.id]: {
        ...current,
        [field]: value,
        launchBadgeText: field === 'launchBadgeText' ? String(value) : nextBadge,
      },
    }));
  };

  const handleSaveVehicle = async (vehicle: Vehicle) => {
    const draft = getDraftForVehicle(vehicle);
    await onUpdateVehicle(vehicle.id, {
      ratePerKm: Math.max(1, Number(draft.ratePerKm) || vehicle.ratePerKm),
      driverAllowancePerDay: Math.max(
        0,
        Number(draft.driverAllowancePerDay)
      ),
      minKmPerDay: Math.max(50, Number(draft.minKmPerDay) || vehicle.minKmPerDay),
      status: draft.status,
      launchBadgeText: draft.launchBadgeText.trim() || undefined,
      isEstimatedRate: draft.status === 'coming_soon',
    });
    setSavedVehicleId(vehicle.id);
    setTimeout(() => setSavedVehicleId(null), 2000);
  };

  const handleQuickBlockRange = async (e: FormEvent) => {
    e.preventDefault();
    if (!blockStartDate) return;
    const end = blockEndDate && blockEndDate >= blockStartDate ? blockEndDate : blockStartDate;
    const dates = getDatesInRange(blockStartDate, end);
    await onAddBlockedDates(
      calendarVehicleId,
      dates,
      blockReason.trim() || 'Booked by Owner'
    );
    setBlockReason('');
  };

  const handleCalendarDayClick = async (isoDate: string) => {
    const existing = vehicleBlockedMap.get(isoDate);
    if (existing) {
      await onRemoveBlockedDate(existing.id);
    } else {
      await onAddBlockedDates(
        calendarVehicleId,
        [isoDate],
        blockReason.trim() || 'Booked / Unavailable'
      );
    }
  };

  const handleBlockBookingDates = async (booking: Booking) => {
    const dates = getDatesInRange(booking.startDate, booking.returnDate);
    await onAddBlockedDates(
      booking.vehicleId,
      dates,
      `${booking.customerName} — ${booking.destination} (${booking.id})`
    );
    setBlockedFromBookingId(booking.id);
    setTimeout(() => setBlockedFromBookingId(null), 2500);
  };

  const pendingCount = liveBookings.filter((b) => b.status === 'pending').length;
  const availableVehicleCount = vehicles.filter((v) => v.status === 'available').length;
  const upcomingBlockedCount = blockedDates.filter((d) => d.date >= today).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Owner Admin Dashboard"
      className="fixed inset-0 z-50 overflow-y-auto bg-neutral-950/80 backdrop-blur-sm p-3 sm:p-6"
    >
      <div className="mx-auto max-w-5xl rounded-2xl border border-border bg-background shadow-2xl overflow-hidden my-2 sm:my-6">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-border bg-surface px-5 sm:px-6 py-4">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-foreground">
              Owner Admin Console
            </h2>
            <p className="text-xs text-secondary-ink">
              {businessConfig.businessName} · Manage leads, fleet rates, and booked dates
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isAuthenticated && <button onClick={onManualBooking} className="rounded-lg border px-3 py-2 text-sm">Record booking</button>}
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => handleLogout().catch(reportError)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Lock</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Owner Admin Dashboard"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-secondary-ink hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {isAuthenticated && actionError && <div role="alert" className="p-3 text-center bg-gold-100 text-neutral-900">
          {actionError}{' '}<button className="underline" onClick={() => {
            setActionError('');
            onResetDemoData().catch(reportError);
          }}>Refresh data</button>
        </div>}
        {/* Auth Gate OR Dashboard Body */}
        {!isAuthenticated ? (
          <div className="p-6 sm:p-12 flex justify-center">
            <form
              onSubmit={handleLoginSubmit}
              className="w-full max-w-sm brand-card rounded-2xl border border-border bg-surface p-6 sm:p-7"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-500/15 text-accent-ink mb-4">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-foreground">
                Owner Login Required
              </h3>
              <p className="mt-1.5 text-sm text-secondary-ink">
                Enter your owner password to view live customer inquiries from MongoDB, update
                per-km rates, or block booked dates.
              </p>

              <div className="mt-5">
                <label
                  htmlFor="admin-pin"
                  className="block text-xs font-medium text-foreground mb-1.5"
                >
                  Admin Password
                </label>
                <input
                  id="admin-pin"
                  type="password"
                  autoFocus
                  required
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError(null);
                  }}
                  placeholder="Enter admin password"
                  className="w-full min-h-[46px] rounded-lg border border-border bg-background px-3.5 py-2.5 text-base font-sans tabular-nums tracking-wider text-foreground focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/25"
                />
                <p className="mt-2 text-xs text-secondary-ink">
                  Configured in <span className="font-sans tabular-nums">server/.env</span> (
                  <span className="font-sans tabular-nums font-semibold">ADMIN_PASSWORD</span>).
                </p>
              </div>

              {pinError && (
                <p role="alert" className="mt-3 text-xs font-medium text-danger-600 dark:text-danger-400">
                  {pinError}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoggingIn}
                className="mt-5 min-h-[46px] w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-neutral-950 hover:bg-accent-hover disabled:opacity-60 transition-colors cursor-pointer"
              >
                {isLoggingIn ? 'Verifying...' : 'Unlock Dashboard'}
              </button>
            </form>
          </div>
        ) : (
          <div className="p-4 sm:p-6 space-y-6">
            {/* Summary Metrics Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs text-secondary-ink">Total Inquiries</p>
                <p className="mt-1 font-sans text-2xl font-bold tabular-nums text-foreground">
                  {liveBookings.length}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs text-secondary-ink">Pending Follow-Up</p>
                <p className="mt-1 font-sans text-2xl font-bold tabular-nums text-accent-ink">
                  {pendingCount}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs text-secondary-ink">Active Fleet</p>
                <p className="mt-1 font-sans text-2xl font-bold tabular-nums text-positive-600 dark:text-positive-400">
                  {availableVehicleCount}/{vehicles.length}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs text-secondary-ink">Upcoming Blocked Dates</p>
                <p className="mt-1 font-sans text-2xl font-bold tabular-nums text-foreground">
                  {upcomingBlockedCount}
                </p>
              </div>
            </div>

            {/* Segmented Tab Navigation */}
            <div
              role="tablist"
              aria-label="Admin sections"
              className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-background p-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'inquiries'}
                onClick={() => setActiveTab('inquiries')}
                className={`inline-flex min-h-[40px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'inquiries'
                    ? 'bg-white dark:bg-neutral-800 text-foreground shadow-xs'
                    : 'text-secondary-ink hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Trip Inquiries ({liveBookings.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'fleet'}
                onClick={() => setActiveTab('fleet')}
                className={`inline-flex min-h-[40px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'fleet'
                    ? 'bg-white dark:bg-neutral-800 text-foreground shadow-xs'
                    : 'text-secondary-ink hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                <Car className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Fleet &amp; Rates</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'calendar'}
                onClick={() => setActiveTab('calendar')}
                className={`inline-flex min-h-[40px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'calendar'
                    ? 'bg-white dark:bg-neutral-800 text-foreground shadow-xs'
                    : 'text-secondary-ink hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Availability Calendar</span>
              </button>
            </div>

            {/* TAB 1: TRIP INQUIRIES */}
            {activeTab === 'inquiries' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['all', 'pending', 'confirmed', 'completed', 'cancelled'] as const).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatusFilter(st)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer capitalize whitespace-nowrap ${
                            statusFilter === st
                              ? 'bg-accent text-accent-foreground font-semibold'
                              : 'border border-border bg-surface text-secondary-ink hover:border-gold-500/50'
                          }`}
                        >
                          {st}
                        </button>
                      )
                    )}
                  </div>

                  <div className="relative sm:w-64">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name, phone, route..."
                      className="w-full min-h-[38px] rounded-lg border border-border bg-surface pl-9 pr-3 py-1.5 text-xs text-foreground placeholder:text-neutral-400 focus:border-gold-500 focus:outline-none"
                    />
                  </div>
                </div>

                {filteredBookings.length === 0 ? (
                  <div className="rounded-xl border border-border bg-surface p-8 text-center">
                    <p className="text-sm font-medium text-foreground">
                      No inquiries match your current filter.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredBookings.map((booking) => {
                      const badge = STATUS_BADGE_MAP[booking.status];
                      const replyUrl = buildWhatsAppUrl(
                        booking.customerPhone,
                        buildOwnerReplyMessage(booking)
                      );
                      const isConfirmingDelete = pendingDeleteId === booking.id;

                      return (
                        <div
                          key={booking.id}
                          className="rounded-xl border border-border bg-surface p-4 sm:p-5"
                        >
                          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-sans tabular-nums text-xs font-semibold text-secondary-ink">
                                  {booking.id}
                                </span>
                                <span
                                  className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${badge.className}`}
                                >
                                  {badge.label}
                                </span>
                                {booking.isPreBooking && (
                                  <span className="rounded-md border border-gold-500/35 bg-gold-500/10 px-2 py-0.5 text-xs font-medium text-accent-ink">
                                    Traveller Pre-Booking
                                  </span>
                                )}
                              </div>

                              <h4 className="text-base font-bold text-foreground">
                                {booking.customerName}{' '}
                                <span className="font-sans tabular-nums text-sm font-normal text-secondary-ink">
                                  · {booking.customerPhone}
                                </span>
                              </h4>

                              <p className="text-sm text-foreground">
                                <span className="font-semibold">{booking.vehicleName}</span> ·{' '}
                                {booking.pickupLocation} → {booking.destination}
                              </p>

                              <p className="text-xs text-secondary-ink font-sans tabular-nums">
                                {formatReadableDate(booking.startDate)} to{' '}
                                {formatReadableDate(booking.returnDate)} ({booking.days}d) ·{' '}
                                {booking.passengers} guests · {booking.billableKm} km billable ·{' '}
                                {getTripTypeLabel(booking.tripType)}
                              </p>

                              {booking.notes && (
                                <p className="text-xs text-secondary-ink pt-1">
                                  Note: {booking.notes}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-col items-start md:items-end gap-3 shrink-0">
                              <div className="md:text-right">
                                <p className="text-xs text-secondary-ink">
                                  Est. Total
                                </p>
                                <p className="font-sans text-xl font-bold tabular-nums text-accent-ink">
                                  {formatCurrency(booking.totalEstimatedFare)}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <select
                                  aria-label={`Change status for ${booking.id}`}
                                  value={booking.status}
                                  onChange={(e) =>
                                    handleStatusChange(
                                      booking.id,
                                      e.target.value as BookingStatus
                                    ).catch(reportError)
                                  }
                                  className="min-h-[38px] rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold text-foreground cursor-pointer"
                                >
                                  <option disabled={booking.status !== 'pending'} value="pending">Pending</option>
                                  <option disabled={!['pending','confirmed'].includes(booking.status)} value="confirmed">Confirmed</option>
                                  <option disabled={!['confirmed','completed'].includes(booking.status)} value="completed">Completed</option>
                                  <option disabled={booking.status === 'completed'} value="cancelled">Cancelled</option>
                                </select>

                                <a
                                  href={replyUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors whitespace-nowrap"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Reply on WhatsApp</span>
                                </a>

                                <button
                                  type="button"
                                  onClick={() => handleBlockBookingDates(booking).catch(reportError)}
                                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-border bg-neutral-50 dark:bg-neutral-800 px-3 py-1.5 text-xs font-medium text-foreground hover:border-gold-500/60 cursor-pointer whitespace-nowrap"
                                >
                                  {blockedFromBookingId === booking.id ? (
                                    <>
                                      <Check className="h-3.5 w-3.5 text-positive-500" aria-hidden="true" />
                                      <span>Dates Blocked</span>
                                    </>
                                  ) : (
                                    <>
                                      <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>Block Dates</span>
                                    </>
                                  )}
                                </button>

                                {isConfirmingDelete ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleDelete(booking.id).catch(reportError)}
                                      className="min-h-[38px] rounded-lg bg-danger-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-danger-500 cursor-pointer"
                                    >
                                      Confirm Delete
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPendingDeleteId(null)}
                                      className="min-h-[38px] rounded-lg border border-border px-2.5 py-1.5 text-xs text-secondary-ink cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setPendingDeleteId(booking.id)}
                                    aria-label={`Delete inquiry ${booking.id}`}
                                    className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-border px-2.5 py-1.5 text-neutral-500 hover:border-danger-500/50 hover:text-danger-600 dark:hover:text-danger-400 cursor-pointer"
                                  >
                                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: FLEET & RATES MANAGER */}
            {activeTab === 'fleet' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {DEFAULT_VEHICLES.filter(v => !vehicles.some(live => live.id === v.id)).map(v =>
                  <div key={v.id} className="rounded-xl border border-border p-5">
                    <h3 className="font-bold">{v.name}</h3>
                    <p>{v.maxPassengers} passengers · ₹{v.ratePerKm}/km · {v.minKmPerDay} km minimum/day · ₹{v.driverAllowancePerDay} driver allowance/day · {v.status === 'coming_soon' ? 'Pre-booking' : 'Available'}</p>
                    <button className="mt-3 rounded bg-primary px-4 py-2 text-primary-foreground" onClick={() =>
                      storageService.publishVehicle(v.id).then(onResetDemoData).catch(reportError)}>Publish {v.name}</button>
                  </div>)}
                {vehicles.map((vehicle) => {
                  const draft = getDraftForVehicle(vehicle);
                  const isSaved = savedVehicleId === vehicle.id;

                  return (
                    <div
                      key={vehicle.id}
                      className="rounded-xl border border-border bg-surface p-5 space-y-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-display text-lg font-bold text-foreground">
                            {vehicle.name}
                          </h3>
                          <p className="text-xs text-secondary-ink">
                            {vehicle.seatingLabel}
                          </p>
                        </div>
                        <span
                          className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                            draft.status === 'available'
                              ? 'bg-positive-500/15 text-positive-700 dark:text-positive-300 border-positive-500/30'
                              : draft.status === 'coming_soon'
                              ? 'bg-gold-500/15 text-accent-ink border-gold-500/35'
                              : 'bg-neutral-200 dark:bg-neutral-800 text-foreground border-border'
                          }`}
                        >
                          {draft.status === 'available'
                            ? 'Available Now'
                            : draft.status === 'coming_soon'
                            ? 'Coming Soon'
                            : 'Maintenance'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-secondary-ink mb-1">
                            Rate ({businessConfig.currencySymbol}/km)
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={draft.ratePerKm}
                            onChange={(e) =>
                              updateDraftField(vehicle, 'ratePerKm', Number(e.target.value))
                            }
                            className="w-full min-h-[42px] rounded-lg border border-border bg-background px-3 py-2 text-sm font-sans tabular-nums text-foreground"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-secondary-ink mb-1">
                            Driver ({businessConfig.currencySymbol}/day)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={draft.driverAllowancePerDay}
                            onChange={(e) =>
                              updateDraftField(
                                vehicle,
                                'driverAllowancePerDay',
                                Number(e.target.value)
                              )
                            }
                            className="w-full min-h-[42px] rounded-lg border border-border bg-background px-3 py-2 text-sm font-sans tabular-nums text-foreground"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-secondary-ink mb-1">
                            Min km/day
                          </label>
                          <input
                            type="number"
                            min={50}
                            step={50}
                            value={draft.minKmPerDay}
                            onChange={(e) =>
                              updateDraftField(vehicle, 'minKmPerDay', Number(e.target.value))
                            }
                            className="w-full min-h-[42px] rounded-lg border border-border bg-background px-3 py-2 text-sm font-sans tabular-nums text-foreground"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-secondary-ink mb-1">
                            Availability Status
                          </label>
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              updateDraftField(
                                vehicle,
                                'status',
                                e.target.value as VehicleStatus
                              )
                            }
                            className="w-full min-h-[42px] rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground cursor-pointer"
                          >
                            <option value="available">Available Now</option>
                            <option value="coming_soon">Coming Soon (Pre-Book)</option>
                            <option value="maintenance">Maintenance</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-secondary-ink mb-1">
                            Public Badge Text
                          </label>
                          <input
                            type="text"
                            value={draft.launchBadgeText}
                            onChange={(e) =>
                              updateDraftField(vehicle, 'launchBadgeText', e.target.value)
                            }
                            className="w-full min-h-[42px] rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => handleSaveVehicle(vehicle).catch(reportError)}
                          className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-neutral-950 hover:bg-accent-hover transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {isSaved ? (
                            <>
                              <Check className="h-4 w-4" aria-hidden="true" />
                              <span>Saved Live</span>
                            </>
                          ) : (
                            <>
                              <Save className="h-4 w-4" aria-hidden="true" />
                              <span>Save Changes</span>
                            </>
                          )}
                        </button>

                        {vehicle.status === 'coming_soon' && (
                          <button
                            type="button"
                            onClick={() => (async () => {
                              updateDraftField(vehicle, 'status', 'available');
                              await onUpdateVehicle(vehicle.id, {
                                status: 'available',
                                launchBadgeText: 'Available Now',
                                isEstimatedRate: false,
                              });
                              setSavedVehicleId(vehicle.id);
                              setTimeout(() => setSavedVehicleId(null), 2000);
                            })().catch(reportError)}
                            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-positive-500/40 bg-positive-500/15 px-3.5 py-2 text-xs font-semibold text-positive-700 dark:text-positive-300 hover:bg-positive-500 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>Mark Delivered &amp; Available</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 3: AVAILABILITY / DATE BLOCKER */}
            {activeTab === 'calendar' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left: Interactive Monthly Calendar */}
                <div className="lg:col-span-7 rounded-xl border border-border bg-surface p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
                    <div>
                      <label htmlFor="calendar-vehicle" className="sr-only">
                        Select vehicle calendar
                      </label>
                      <select
                        id="calendar-vehicle"
                        value={calendarVehicleId}
                        onChange={(e) => setCalendarVehicleId(e.target.value)}
                        className="min-h-[40px] rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-semibold text-foreground cursor-pointer"
                      >
                        {vehicles.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarMonth(
                            new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1)
                          )
                        }
                        aria-label="Previous month"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="min-w-[130px] text-center text-sm font-semibold text-foreground">
                        {calendarMonth.toLocaleDateString('en-IN', {
                          month: 'long',
                          year: 'numeric',
                        })}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarMonth(
                            new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1)
                          )
                        }
                        aria-label="Next month"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-secondary-ink">
                    Click any date to instantly block or unblock it for customer bookings.
                  </p>

                  <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-secondary-ink">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                      <div key={d} className="py-1">
                        {d}
                      </div>
                    ))}
                  </div>

                  <div className="mt-1 grid grid-cols-7 gap-1.5">
                    {calendarGrid.map((iso, index) => {
                      if (!iso) {
                        return <div key={`empty-${index}`} className="h-10" />;
                      }
                      const dayNum = Number(iso.split('-')[2]);
                      const blocked = vehicleBlockedMap.get(iso);
                      const isPast = iso < today;
                      const isToday = iso === today;

                      return (
                        <button
                          key={iso}
                          type="button"
                          onClick={() => handleCalendarDayClick(iso).catch(reportError)}
                          title={
                            blocked
                              ? `Booked: ${blocked.reason} (Click to unblock)`
                              : 'Click to mark as booked'
                          }
                          className={`h-10 rounded-lg font-sans text-xs font-semibold tabular-nums transition-colors cursor-pointer border ${
                            blocked
                              ? 'border-danger-500/50 bg-danger-500/20 text-danger-800 dark:text-danger-200 hover:bg-danger-500/30'
                              : isToday
                              ? 'border-gold-500 bg-gold-500/15 text-accent-ink'
                              : isPast
                              ? 'border-transparent bg-background text-neutral-400 dark:text-neutral-600'
                              : 'border-border bg-background text-foreground hover:border-gold-500/60'
                          }`}
                        >
                          {dayNum}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Right: Block Date Range Form & Active Blocked List */}
                <div className="lg:col-span-5 space-y-4">
                  <form
                    onSubmit={e => handleQuickBlockRange(e).catch(reportError)}
                    className="rounded-xl border border-border bg-surface p-5 space-y-3.5"
                  >
                    <h4 className="font-display text-base font-bold text-foreground">
                      Block Date or Range
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-secondary-ink mb-1">
                          From
                        </label>
                        <input
                          type="date"
                          required
                          value={blockStartDate}
                          onChange={(e) => {
                            setBlockStartDate(e.target.value);
                            if (blockEndDate < e.target.value) setBlockEndDate(e.target.value);
                          }}
                          className="w-full min-h-[40px] rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-sans tabular-nums text-foreground"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-secondary-ink mb-1">
                          To
                        </label>
                        <input
                          type="date"
                          min={blockStartDate}
                          value={blockEndDate}
                          onChange={(e) => setBlockEndDate(e.target.value)}
                          className="w-full min-h-[40px] rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-sans tabular-nums text-foreground"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-secondary-ink mb-1">
                        Booking Note (Optional)
                      </label>
                      <input
                        type="text"
                        value={blockReason}
                        onChange={(e) => setBlockReason(e.target.value)}
                        placeholder="e.g., Shirdi Yatra — Sharma Family"
                        className="w-full min-h-[40px] rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-foreground placeholder:text-neutral-400"
                      />
                    </div>

                    <button
                      type="submit"
                      className="min-h-[42px] w-full rounded-lg bg-accent px-4 py-2 text-xs sm:text-sm font-semibold text-neutral-950 hover:bg-accent-hover transition-colors cursor-pointer"
                    >
                      Add to Booked Calendar
                    </button>
                  </form>

                  <div className="rounded-xl border border-border bg-surface p-5">
                    <h4 className="font-display text-sm font-bold text-foreground mb-3">
                      Blocked Dates ({vehicleBlockedList.length})
                    </h4>

                    {vehicleBlockedList.length === 0 ? (
                      <p className="text-xs text-secondary-ink">
                        No dates blocked for this vehicle yet. All dates show as available.
                      </p>
                    ) : (
                      <ul className="max-h-56 overflow-y-auto divide-y divide-neutral-200 dark:divide-neutral-800">
                        {vehicleBlockedList.map((entry) => (
                          <li
                            key={entry.id}
                            className="flex items-center justify-between gap-3 py-2.5 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-sans tabular-nums font-semibold text-foreground">
                                {formatReadableDate(entry.date)}
                              </p>
                              <p className="truncate text-secondary-ink">
                                {entry.reason}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveBlockedDate(entry.id).catch(reportError)}
                              className="shrink-0 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-danger-600 dark:text-danger-400 hover:bg-danger-500/10 cursor-pointer"
                            >
                              Unblock
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Admin Footer Bar */}
            <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs text-secondary-ink">
              <span>All changes sync live with MongoDB and update the public site.</span>
              {resetConfirmOpen ? (
                <div className="inline-flex items-center gap-2">
                  <span>Refresh data from server?</span>
                  <button
                    type="button"
                    onClick={() => (async () => {
                      await onResetDemoData();
                      setFleetDrafts({});
                      setResetConfirmOpen(false);
                    })().catch(reportError)}
                    className="rounded-md bg-accent px-2.5 py-1 font-semibold text-neutral-950 cursor-pointer"
                  >
                    Yes, Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetConfirmOpen(false)}
                    className="rounded-md border border-border px-2.5 py-1 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(true)}
                  className="inline-flex items-center gap-1.5 text-secondary-ink hover:text-gold-600 dark:hover:text-gold-400 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sync Server Data</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
