import {
  ArrowRight,
  CalendarClock,
  Check,
  Luggage,
  Users,
  Wrench,
} from 'lucide-react';
import { businessConfig } from '../config/businessConfig';
import { BlockedDate, Vehicle } from '../types';
import { formatReadableDate, getTodayISO } from '../utils/fareUtils';
import { ResilientImage } from './ResilientImage';

interface FleetShowcaseProps {
  vehicles: Vehicle[];
  blockedDates: BlockedDate[];
  selectedVehicleId: string;
  onSelectVehicle: (vehicleId: string) => void;
}

export function FleetShowcase({
  vehicles,
  blockedDates,
  selectedVehicleId,
  onSelectVehicle,
}: FleetShowcaseProps) {
  const today = getTodayISO();

  return (
    <section
      id="fleet"
      className="py-14 sm:py-20 bg-surface border-b border-border"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-accent-ink">
            Current Fleet &amp; Upcoming Expansion
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-foreground text-balance">
            Right-sized vehicles for families today, larger groups ahead.
          </h2>
          <p className="mt-3 text-base text-secondary-ink leading-relaxed">
            Book our Force Cruiser for immediate travel across Maharashtra and neighbouring states,
            or reserve future dates for our upcoming 17/20-seater Tempo Traveller Bus.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {vehicles.map((vehicle) => {
            const isAvailable = vehicle.status === 'available';
            const isComingSoon = vehicle.status === 'coming_soon';
            const isMaintenance = vehicle.status === 'maintenance';
            const isSelected = selectedVehicleId === vehicle.id;

            const upcomingBlocked = blockedDates
              .filter((b) => b.vehicleId === vehicle.id && b.date >= today)
              .slice(0, 3);

            const statusClasses = isAvailable
              ? 'bg-positive-500/15 text-positive-700 dark:text-positive-300 border-positive-500/30'
              : isComingSoon
              ? 'bg-gold-500/15 text-accent-ink border-gold-500/35'
              : 'bg-neutral-200 dark:bg-neutral-800 text-foreground border-border';

            const ctaText = isAvailable
              ? vehicle.ctaLabelAvailable
              : isComingSoon
              ? vehicle.ctaLabelComingSoon
              : 'Inquire Alternate Dates';

            return (
              <article
                key={vehicle.id}
                className={`flex flex-col overflow-hidden rounded-2xl border transition-colors bg-background ${
                  isSelected
                    ? 'border-gold-500/70 dark:border-gold-500/70'
                    : 'border-border'
                }`}
              >
                {/* Vehicle Photo */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-neutral-900">
                  <ResilientImage
                    src={vehicle.imageUrl}
                    alt={`${vehicle.name} — ${vehicle.seatingLabel}`}
                    fallbackGradient={vehicle.fallbackGradient}
                    fallbackTitle={vehicle.name}
                    fallbackIcon={vehicle.id === 'tempo-traveller' ? 'bus' : 'car'}
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-neutral-950/75 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                    <span className="text-xs font-medium text-neutral-200">
                      {vehicle.category}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white bg-neutral-950/75 backdrop-blur-sm px-2.5 py-1 rounded-md border border-white/15">
                      <Users className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
                      <span>{vehicle.seatingLabel}</span>
                    </span>
                  </div>
                </div>

                {/* Vehicle Content */}
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  {/* Status Indicator + Title */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-2xl font-bold tracking-tight text-foreground">
                      {vehicle.name}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${statusClasses}`}
                    >
                      {isComingSoon && (
                        <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      {isMaintenance && (
                        <Wrench className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{vehicle.launchBadgeText}</span>
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-secondary-ink">
                    {vehicle.description}
                  </p>

                  {/* Pricing Strip */}
                  <div className="mt-5 grid grid-cols-2 gap-4 py-4 border-y border-border">
                    <div>
                      <p className="text-xs text-secondary-ink">
                        Outstation Rate {vehicle.isEstimatedRate ? '(Estimated)' : ''}
                      </p>
                      <p className="mt-1 font-sans text-xl sm:text-2xl font-bold tabular-nums text-foreground">
                        {businessConfig.currencySymbol}
                        {vehicle.ratePerKm}
                        <span className="text-sm font-normal text-secondary-ink">
                          /km
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-secondary-ink tabular-nums">
                        Min. {vehicle.minKmPerDay} km/day
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-secondary-ink">
                        Driver Allowance
                      </p>
                      <p className="mt-1 font-sans text-xl sm:text-2xl font-bold tabular-nums text-foreground">
                        {businessConfig.currencySymbol}
                        {vehicle.driverAllowancePerDay}
                        <span className="text-sm font-normal text-secondary-ink">
                          /day
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-secondary-ink">
                        Tolls &amp; parking actuals
                      </p>
                    </div>
                  </div>

                  {/* Specs List */}
                  <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5">
                    {vehicle.specs.map((spec) => (
                      <li
                        key={spec}
                        className="flex items-start gap-2 text-sm text-foreground"
                      >
                        <Check
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            isAvailable
                              ? 'text-positive-600 dark:text-positive-400'
                              : 'text-accent-ink'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{spec}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Upcoming Booked Dates Transparency Line */}
                  {upcomingBlocked.length > 0 && (
                    <div className="mt-5 pt-4 border-t border-border text-xs text-secondary-ink flex items-start gap-2">
                      <Luggage className="h-3.5 w-3.5 mt-0.5 shrink-0 text-gold-500" aria-hidden="true" />
                      <span>
                        Upcoming booked dates:{' '}
                        <span className="font-sans tabular-nums text-foreground">
                          {upcomingBlocked.map((b) => formatReadableDate(b.date)).join(' · ')}
                        </span>
                      </span>
                    </div>
                  )}

                  {/* Action CTA */}
                  <div className="mt-6 pt-2 flex flex-col gap-2 mt-auto">
                    <button
                      type="button"
                      onClick={() => onSelectVehicle(vehicle.id)}
                      className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 ${
                        isAvailable
                          ? 'bg-accent text-accent-foreground hover:bg-accent-hover'
                          : 'bg-accent text-accent-foreground hover:bg-accent-hover'
                      }`}
                    >
                      <span>{ctaText}</span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
