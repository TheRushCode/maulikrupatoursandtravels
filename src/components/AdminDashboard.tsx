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
import { storageService } from '../services/storageService';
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
    className: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  },
  confirmed: {
    label: 'Confirmed',
    className: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
  },
  completed: {
    label: 'Completed',
    className: 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/30',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-red-500/15 text-red-800 dark:text-red-300 border-red-500/30',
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
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm p-3 sm:p-6"
    >
      <div className="mx-auto max-w-5xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 shadow-2xl overflow-hidden my-2 sm:my-6">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 sm:px-6 py-4">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-950 dark:text-white">
              Owner Admin Console
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {businessConfig.businessName} · Manage leads, fleet rates, and booked dates
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isAuthenticated && <button onClick={onManualBooking} className="rounded-lg border px-3 py-2 text-sm">Record booking</button>}
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => handleLogout().catch(reportError)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Lock</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Owner Admin Dashboard"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {isAuthenticated && actionError && <div role="alert" className="p-3 text-center bg-amber-100 text-slate-900">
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
              className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 mb-4">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                Owner Login Required
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Enter your owner password to view live customer inquiries from MongoDB, update
                per-km rates, or block booked dates.
              </p>

              <div className="mt-5">
                <label
                  htmlFor="admin-pin"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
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
                  className="w-full min-h-[46px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-base font-mono tracking-wider text-slate-950 dark:text-white focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/25"
                />
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Configured in <span className="font-mono">server/.env</span> (
                  <span className="font-mono font-semibold">ADMIN_PASSWORD</span>).
                </p>
              </div>

              {pinError && (
                <p role="alert" className="mt-3 text-xs font-medium text-red-600 dark:text-red-400">
                  {pinError}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoggingIn}
                className="mt-5 min-h-[46px] w-full rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {isLoggingIn ? 'Verifying...' : 'Unlock Dashboard'}
              </button>
            </form>
          </div>
        ) : (
          <div className="p-4 sm:p-6 space-y-6">
            {/* Summary Metrics Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">Total Inquiries</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
                  {liveBookings.length}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">Pending Follow-Up</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                  {pendingCount}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">Active Fleet</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {availableVehicleCount}/{vehicles.length}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">Upcoming Blocked Dates</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
                  {upcomingBlockedCount}
                </p>
              </div>
            </div>

            {/* Segmented Tab Navigation */}
            <div
              role="tablist"
              aria-label="Admin sections"
              className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'inquiries'}
                onClick={() => setActiveTab('inquiries')}
                className={`inline-flex min-h-[40px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'inquiries'
                    ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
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
                    ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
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
                    ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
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
                              ? 'bg-amber-500 text-slate-950 font-semibold'
                              : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-amber-500/50'
                          }`}
                        >
                          {st}
                        </button>
                      )
                    )}
                  </div>

                  <div className="relative sm:w-64">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name, phone, route..."
                      className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-9 pr-3 py-1.5 text-xs text-slate-950 dark:text-white placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                {filteredBookings.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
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
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5"
                        >
                          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                                  {booking.id}
                                </span>
                                <span
                                  className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${badge.className}`}
                                >
                                  {badge.label}
                                </span>
                                {booking.isPreBooking && (
                                  <span className="rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-800 dark:text-amber-300">
                                    Traveller Pre-Booking
                                  </span>
                                )}
                              </div>

                              <h4 className="text-base font-bold text-slate-950 dark:text-white">
                                {booking.customerName}{' '}
                                <span className="font-mono text-sm font-normal text-slate-600 dark:text-slate-400">
                                  · {booking.customerPhone}
                                </span>
                              </h4>

                              <p className="text-sm text-slate-700 dark:text-slate-300">
                                <span className="font-semibold">{booking.vehicleName}</span> ·{' '}
                                {booking.pickupLocation} → {booking.destination}
                              </p>

                              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                                {formatReadableDate(booking.startDate)} to{' '}
                                {formatReadableDate(booking.returnDate)} ({booking.days}d) ·{' '}
                                {booking.passengers} guests · {booking.billableKm} km billable ·{' '}
                                {getTripTypeLabel(booking.tripType)}
                              </p>

                              {booking.notes && (
                                <p className="text-xs text-slate-600 dark:text-slate-400 pt-1">
                                  Note: {booking.notes}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-col items-start md:items-end gap-3 shrink-0">
                              <div className="md:text-right">
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  Est. Total
                                </p>
                                <p className="font-mono text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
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
                                  className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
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
                                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors whitespace-nowrap"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Reply on WhatsApp</span>
                                </a>

                                <button
                                  type="button"
                                  onClick={() => handleBlockBookingDates(booking).catch(reportError)}
                                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-amber-500/60 cursor-pointer whitespace-nowrap"
                                >
                                  {blockedFromBookingId === booking.id ? (
                                    <>
                                      <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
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
                                      className="min-h-[38px] rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer"
                                    >
                                      Confirm Delete
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPendingDeleteId(null)}
                                      className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setPendingDeleteId(booking.id)}
                                    aria-label={`Delete inquiry ${booking.id}`}
                                    className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-slate-500 hover:border-red-500/50 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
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
                {vehicles.map((vehicle) => {
                  const draft = getDraftForVehicle(vehicle);
                  const isSaved = savedVehicleId === vehicle.id;

                  return (
                    <div
                      key={vehicle.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                            {vehicle.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {vehicle.seatingLabel}
                          </p>
                        </div>
                        <span
                          className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                            draft.status === 'available'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                              : draft.status === 'coming_soon'
                              ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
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
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                            Rate ({businessConfig.currencySymbol}/km)
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={draft.ratePerKm}
                            onChange={(e) =>
                              updateDraftField(vehicle, 'ratePerKm', Number(e.target.value))
                            }
                            className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-950 dark:text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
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
                            className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-950 dark:text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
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
                            className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-950 dark:text-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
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
                            className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-950 dark:text-white cursor-pointer"
                          >
                            <option value="available">Available Now</option>
                            <option value="coming_soon">Coming Soon (Pre-Book)</option>
                            <option value="maintenance">Maintenance</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                            Public Badge Text
                          </label>
                          <input
                            type="text"
                            value={draft.launchBadgeText}
                            onChange={(e) =>
                              updateDraftField(vehicle, 'launchBadgeText', e.target.value)
                            }
                            className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-950 dark:text-white"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => handleSaveVehicle(vehicle).catch(reportError)}
                          className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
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
                            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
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
                <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <label htmlFor="calendar-vehicle" className="sr-only">
                        Select vehicle calendar
                      </label>
                      <select
                        id="calendar-vehicle"
                        value={calendarVehicleId}
                        onChange={(e) => setCalendarVehicleId(e.target.value)}
                        className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm font-semibold text-slate-950 dark:text-white cursor-pointer"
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
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="min-w-[130px] text-center text-sm font-semibold text-slate-950 dark:text-white">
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
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                    Click any date to instantly block or unblock it for customer bookings.
                  </p>

                  <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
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
                          className={`h-10 rounded-lg font-mono text-xs font-semibold tabular-nums transition-colors cursor-pointer border ${
                            blocked
                              ? 'border-red-500/50 bg-red-500/20 text-red-800 dark:text-red-200 hover:bg-red-500/30'
                              : isToday
                              ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                              : isPast
                              ? 'border-transparent bg-slate-100/60 dark:bg-slate-950/40 text-slate-400 dark:text-slate-600'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-amber-500/60'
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
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5"
                  >
                    <h4 className="font-display text-base font-bold text-slate-950 dark:text-white">
                      Block Date or Range
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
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
                          className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-950 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                          To
                        </label>
                        <input
                          type="date"
                          min={blockStartDate}
                          value={blockEndDate}
                          onChange={(e) => setBlockEndDate(e.target.value)}
                          className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-950 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                        Booking Note (Optional)
                      </label>
                      <input
                        type="text"
                        value={blockReason}
                        onChange={(e) => setBlockReason(e.target.value)}
                        placeholder="e.g., Shirdi Yatra — Sharma Family"
                        className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-950 dark:text-white placeholder:text-slate-400"
                      />
                    </div>

                    <button
                      type="submit"
                      className="min-h-[42px] w-full rounded-lg bg-amber-500 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
                    >
                      Add to Booked Calendar
                    </button>
                  </form>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <h4 className="font-display text-sm font-bold text-slate-950 dark:text-white mb-3">
                      Blocked Dates ({vehicleBlockedList.length})
                    </h4>

                    {vehicleBlockedList.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        No dates blocked for this vehicle yet. All dates show as available.
                      </p>
                    ) : (
                      <ul className="max-h-56 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
                        {vehicleBlockedList.map((entry) => (
                          <li
                            key={entry.id}
                            className="flex items-center justify-between gap-3 py-2.5 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-mono font-semibold text-slate-950 dark:text-white">
                                {formatReadableDate(entry.date)}
                              </p>
                              <p className="truncate text-slate-500 dark:text-slate-400">
                                {entry.reason}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveBlockedDate(entry.id).catch(reportError)}
                              className="shrink-0 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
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
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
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
                    className="rounded-md bg-amber-500 px-2.5 py-1 font-semibold text-slate-950 cursor-pointer"
                  >
                    Yes, Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetConfirmOpen(false)}
                    className="rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(true)}
                  className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 cursor-pointer"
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
