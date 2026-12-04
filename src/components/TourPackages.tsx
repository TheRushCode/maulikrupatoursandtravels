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
      className="py-14 sm:py-20 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800/80"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
            03. Popular Outstation Packages
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white text-balance">
            Curated regional routes ready to customize.
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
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
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900">
                  <ResilientImage
                    src={pkg.imageUrl}
                    alt={pkg.title}
                    fallbackGradient={pkg.fallbackGradient}
                    fallbackTitle={pkg.title}
                    fallbackIcon="scenic"
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" />
                  <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-xs font-medium text-slate-100">
                    <span>{pkg.durationLabel}</span>
                    <span className="font-mono tabular-nums text-amber-300">
                      ~{pkg.estimatedKm} km
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                    {pkg.title}
                  </h3>

                  <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                    <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-500" aria-hidden="true" />
                    <span>{pkg.destinations.join(' · ')}</span>
                  </p>

                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {pkg.description}
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-slate-200 dark:border-slate-800 pt-4">
                    {pkg.inclusions.map((inc) => (
                      <li
                        key={inc}
                        className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
                      >
                        <Check
                          className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400"
                          aria-hidden="true"
                        />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 mt-auto">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Starting around
                      </span>
                      <span className="font-mono text-xl font-bold tabular-nums text-slate-950 dark:text-white">
                        {formatCurrency(dynamicStartPrice)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {pkg.priceUnitNote}
                    </p>

                    <button
                      type="button"
                      onClick={() => onBookPackage(pkg)}
                      className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-amber-500/50 bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-800 dark:text-amber-300 transition-colors hover:bg-amber-500 hover:text-slate-950 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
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
