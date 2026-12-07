import { ArrowRight, Check, MapPin } from 'lucide-react';
import { TourPackage, Vehicle } from '../types';
import { formatCurrency } from '../utils/fareUtils';
import { ResilientImage } from './ResilientImage';

interface TourPackagesProps {
  packages: TourPackage[];
  vehicles: Vehicle[];
  onBookPackage: (pkg: TourPackage) => void;
}

export function TourPackages({ packages, vehicles, onBookPackage }: TourPackagesProps) {
  return (
    <section
      id="packages"
      className="py-14 sm:py-20 bg-surface border-b border-border"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-accent-ink">
            Popular Outstation Packages
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-foreground text-balance">
            Curated regional routes ready to customize.
          </h2>
          <p className="mt-3 text-base text-secondary-ink leading-relaxed">
            Choose a proven itinerary to pre-fill the fare calculator instantly, then tailor pickup
            timings, halts, and group size on WhatsApp.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {packages.map((pkg) => {
            const vehicle =
              vehicles.find((v) => v.id === pkg.recommendedVehicleId) ?? vehicles[0];
            const dynamicStartPrice = vehicle
              ? Math.max(pkg.estimatedKm, pkg.days * vehicle.minKmPerDay) * vehicle.ratePerKm +
                pkg.days * vehicle.driverAllowancePerDay
              : pkg.startingPrice;

            return (
              <article
                key={pkg.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-border bg-background"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-900">
                  <ResilientImage
                    src={pkg.imageUrl}
                    alt={pkg.title}
                    fallbackGradient={pkg.fallbackGradient}
                    fallbackTitle={pkg.title}
                    fallbackIcon="scenic"
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-neutral-950/80 via-neutral-950/15 to-transparent" />
                  <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-xs font-medium text-neutral-100">
                    <span>{pkg.durationLabel}</span>
                    <span className="font-sans tabular-nums text-gold-300">
                      ~{pkg.estimatedKm} km
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <h3 className="font-display text-xl font-bold text-foreground">
                    {pkg.title}
                  </h3>

                  <p className="mt-2 flex items-start gap-1.5 text-xs text-secondary-ink">
                    <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-gold-500" aria-hidden="true" />
                    <span>{pkg.destinations.join(' · ')}</span>
                  </p>

                  <p className="mt-3 text-sm leading-relaxed text-secondary-ink">
                    {pkg.description}
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-border pt-4">
                    {pkg.inclusions.map((inc) => (
                      <li
                        key={inc}
                        className="flex items-start gap-2 text-xs sm:text-sm text-foreground"
                      >
                        <Check
                          className="h-4 w-4 shrink-0 mt-0.5 text-positive-600 dark:text-positive-400"
                          aria-hidden="true"
                        />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6 pt-4 border-t border-border mt-auto">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs text-secondary-ink">
                        Starting around
                      </span>
                      <span className="font-sans text-xl font-bold tabular-nums text-foreground">
                        {formatCurrency(dynamicStartPrice)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-secondary-ink">
                      {pkg.priceUnitNote}
                    </p>

                    <button
                      type="button"
                      onClick={() => onBookPackage(pkg)}
                      className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-gold-500/50 bg-gold-500/15 px-4 py-2.5 text-sm font-semibold text-accent-ink transition-colors hover:bg-gold-500 hover:text-neutral-950 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                    >
                      <span>Book This Package</span>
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
