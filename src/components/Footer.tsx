import { Lock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { businessConfig } from '../config/businessConfig';
import { buildWhatsAppUrl } from '../utils/fareUtils';

interface FooterProps {
  onOpenAdmin: () => void;
}

export function Footer({ onOpenAdmin }: FooterProps) {
  const whatsappUrl = buildWhatsAppUrl(
    businessConfig.whatsappNumber,
    `Hello ${businessConfig.ownerName}, I found ${businessConfig.businessName} online and would like a trip quote.`
  );

  return (
    <footer className="bg-white dark:bg-slate-950 pb-24 md:pb-12 pt-12 sm:pt-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-slate-200 dark:border-slate-800">
          <div className="md:col-span-5">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
              {businessConfig.businessName}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-sm leading-relaxed">
              {businessConfig.tagline}. Operated personally by {businessConfig.ownerName} from{' '}
              {businessConfig.baseCity}.
            </p>
            <p className="mt-3 flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
              <MapPin className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
              <span>{businessConfig.officeAddress}</span>
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Quick Links</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <a href="#fleet" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">
                  Our Fleet &amp; Upcoming Bus
                </a>
              </li>
              <li>
                <a href="#calculator" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">
                  Instant Fare Calculator
                </a>
              </li>
              <li>
                <a href="#packages" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">
                  Regional Tour Packages
                </a>
              </li>
              <li>
                <a href="#why-us" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">
                  Reviews &amp; FAQs
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Direct Booking Desk
            </h3>
            <div className="mt-3 space-y-2.5 text-sm">
              <a
                href={`tel:${businessConfig.displayPhone.replace(/\s+/g, '')}`}
                className="flex items-center gap-2 font-mono font-medium tabular-nums text-slate-800 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
              >
                <Phone className="h-4 w-4 text-amber-500" aria-hidden="true" />
                <span>{businessConfig.displayPhone}</span>
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 font-medium text-emerald-700 dark:text-emerald-400 hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Chat on WhatsApp</span>
              </a>
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                {businessConfig.operatingHours}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>
            © {new Date().getFullYear()} {businessConfig.businessName}. All rights reserved.
          </p>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 transition-colors hover:border-amber-500/50 hover:text-slate-950 dark:hover:text-white cursor-pointer whitespace-nowrap"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Owner Login</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
