import { ArrowDownRight, Calculator } from 'lucide-react';
import { businessConfig } from '../config/businessConfig';
import { ResilientImage } from './ResilientImage';

interface HeroProps {
  cruiserRate: number;
  onQuoteClick: () => void;
  onFleetClick: () => void;
}

export function Hero({ cruiserRate, onQuoteClick, onFleetClick }: HeroProps) {
  return (
    <section
      id="top"
      className="relative overflow-hidden bg-midnight text-ivory"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-20">
        {/* Asymmetric 2-Column Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs uppercase tracking-[0.15em] font-semibold text-champagne">
              {businessConfig.baseCity} · Private group travel
            </p>

            <h1 className="mt-3 font-editorial text-5xl sm:text-6xl lg:text-7xl font-medium tracking-tight text-ivory leading-[1.08] text-balance">
              Family tours, yatras &amp; wedding journeys.
            </h1>

            <p className="mt-5 text-base sm:text-lg leading-relaxed text-ivory/85 max-w-xl">
              Travel together in our well-maintained 12+1 seater Force Cruiser available today at{' '}
              <span className="font-sans font-semibold tabular-nums text-ivory">
                {businessConfig.currencySymbol}
                {cruiserRate}/km
              </span>
              , or pre-book our upcoming 17/20-seater Force Tempo Traveller for future wedding
              dates and large group tours.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <button
                type="button"
                onClick={onQuoteClick}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-accent px-6 py-3 text-sm sm:text-base font-semibold text-neutral-950 transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
              >
                <Calculator className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Get Instant Fare Quote</span>
              </button>

              <button
                type="button"
                onClick={onFleetClick}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-champagne/60 bg-ocean px-6 py-3 text-sm sm:text-base font-semibold text-ivory transition-colors hover:bg-midnight whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
              >
                <span>View Fleet</span>
                <ArrowDownRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-ivory/80">
              <span>{businessConfig.serviceRegions}</span>
              <span aria-hidden="true">·</span>
              <a
                href={`tel:${businessConfig.displayPhone.replace(/\s+/g, '')}`}
                className="font-sans font-medium tabular-nums text-ivory hover:text-gold-600 dark:hover:text-gold-400 transition-colors"
              >
                {businessConfig.displayPhone}
              </a>
            </div>
          </div>

          {/* Right Dominant 16:9 Media Anchor */}
          <div className="lg:col-span-6 flex">
            <div className="relative w-full aspect-[4/3] lg:aspect-auto lg:min-h-[440px] overflow-hidden rounded-2xl border border-border bg-neutral-900">
              <ResilientImage
                src={businessConfig.images.heroHighway}
                alt="Force Cruiser driving along a scenic Western Ghats mountain highway at golden hour"
                fallbackGradient="from-neutral-800 via-neutral-900 to-gold-950"
                fallbackTitle="Western Ghats Outstation Highway Travel"
                fallbackIcon="scenic"
                priority
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-neutral-950/85 via-neutral-950/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <p className="text-xs font-medium text-gold-300">
                  Direct Owner-Operated Service · {businessConfig.ownerName}
                </p>
                <p className="mt-1 text-sm sm:text-base font-medium text-white">
                  Outstation Family Tours · Jyotirlinga Yatras · Airport &amp; Wedding Transfers
                </p>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
