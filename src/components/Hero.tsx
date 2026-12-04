import { ArrowDownRight, Calculator, Clock, IndianRupee, ShieldCheck, Sparkles } from 'lucide-react';
import { businessConfig } from '../config/businessConfig';
import { ResilientImage } from './ResilientImage';

interface HeroProps {
  cruiserRate: number;
  onQuoteClick: () => void;
  onFleetClick: () => void;
}

const TRUST_ITEMS = [
  {
    icon: ShieldCheck,
    title: 'Experienced Driver',
    detail: 'Verified highway & ghat-route specialist with 10+ years of outstation experience.',
  },
  {
    icon: Sparkles,
    title: 'Clean & Sanitized Fleet',
    detail: 'Fresh seat covers, spotless cabin, and pre-trip mechanical safety inspection.',
  },
  {
    icon: IndianRupee,
    title: 'Transparent Per-KM Rates',
    detail: 'Clear odometer billing with exact driver allowance and zero surprise markups.',
  },
  {
    icon: Clock,
    title: '24/7 On-Trip Support',
    detail: 'Direct owner phone & WhatsApp coordination from doorstep pickup to safe return.',
  },
];

export function Hero({ cruiserRate, onQuoteClick, onFleetClick }: HeroProps) {
  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-950"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-20">
        {/* Asymmetric 2-Column Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
              {businessConfig.baseCity} · Outstation Group Travel &amp; Family Charters
            </p>

            <h1 className="mt-3 font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight text-slate-950 dark:text-white leading-[1.08] text-balance">
              Dependable group travel for family tours, yatras, and weddings.
            </h1>

            <p className="mt-5 text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">
              Travel together in our well-maintained 12+1 seater Force Cruiser available today at{' '}
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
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
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-amber-500 px-6 py-3 text-sm sm:text-base font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
              >
                <Calculator className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Get Instant Fare Quote</span>
              </button>

              <button
                type="button"
                onClick={onFleetClick}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-3 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
              >
                <span>View Fleet</span>
                <ArrowDownRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              <span>{businessConfig.serviceRegions}</span>
              <span aria-hidden="true">·</span>
              <a
                href={`tel:${businessConfig.displayPhone.replace(/\s+/g, '')}`}
                className="font-mono font-medium tabular-nums text-slate-800 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
              >
                {businessConfig.displayPhone}
              </a>
            </div>
          </div>

          {/* Right Dominant 16:9 Media Anchor */}
          <div className="lg:col-span-6 flex">
            <div className="relative w-full aspect-[16/10] lg:aspect-auto lg:min-h-[380px] overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900">
              <ResilientImage
                src={businessConfig.images.heroHighway}
                alt="Force Cruiser driving along a scenic Western Ghats mountain highway at golden hour"
                fallbackGradient="from-slate-800 via-slate-900 to-amber-950"
                fallbackTitle="Western Ghats Outstation Highway Travel"
                fallbackIcon="scenic"
                priority
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <p className="text-xs font-medium text-amber-300">
                  Direct Owner-Operated Service · {businessConfig.ownerName}
                </p>
                <p className="mt-1 text-sm sm:text-base font-medium text-white">
                  Outstation Family Tours · Jyotirlinga Yatras · Airport &amp; Wedding Transfers
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Trust Strip Below Hero Split */}
        <div className="mt-10 sm:mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-8 border-t border-slate-200 dark:border-slate-800/80">
          {TRUST_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3.5 p-1">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
