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
    <footer className="bg-surface pb-24 md:pb-12 pt-12 sm:pt-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-border">
          <div className="md:col-span-5">
            <h2 className="font-display text-xl font-bold text-foreground">
              {businessConfig.businessName}
            </h2>
            <p className="mt-2 text-sm text-secondary-ink max-w-sm leading-relaxed">
              {businessConfig.tagline}. Operated personally by {businessConfig.ownerName} from{' '}
              {businessConfig.baseCity}.
            </p>
            <p className="mt-3 flex items-start gap-2 text-xs text-secondary-ink">
              <MapPin className="h-4 w-4 shrink-0 text-gold-500" aria-hidden="true" />
              <span>{businessConfig.officeAddress}</span>
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold text-foreground">Quick Links</h3>
            <ul className="mt-3 space-y-2 text-sm text-secondary-ink">
              <li>
                <a href="#fleet" className="hover:text-gold-600 dark:hover:text-gold-400 transition-colors">
                  Our Fleet &amp; Upcoming Bus
                </a>
              </li>
              <li>
                <a href="#calculator" className="hover:text-gold-600 dark:hover:text-gold-400 transition-colors">
                  Instant Fare Calculator
                </a>
              </li>
              <li>
                <a href="#packages" className="hover:text-gold-600 dark:hover:text-gold-400 transition-colors">
                  Regional Tour Packages
                </a>
              </li>
              <li>
                <a href="#why-us" className="hover:text-gold-600 dark:hover:text-gold-400 transition-colors">
                  Reviews &amp; FAQs
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-sm font-semibold text-foreground">
              Direct Booking Desk
            </h3>
            <div className="mt-3 space-y-2.5 text-sm">
              <a
                href={`tel:${businessConfig.displayPhone.replace(/\s+/g, '')}`}
                className="flex items-center gap-2 font-sans font-medium tabular-nums text-foreground hover:text-gold-600 dark:hover:text-gold-400 transition-colors"
              >
                <Phone className="h-4 w-4 text-gold-500" aria-hidden="true" />
                <span>{businessConfig.displayPhone}</span>
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 font-medium text-positive-700 dark:text-positive-400 hover:text-positive-600 dark:hover:text-positive-300 transition-colors"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Chat on WhatsApp</span>
              </a>
              <p className="text-xs text-secondary-ink pt-1">
                {businessConfig.operatingHours}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-secondary-ink">
          <p>
            © {new Date().getFullYear()} {businessConfig.businessName}. All rights reserved.
          </p>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-secondary-ink transition-colors hover:border-gold-500/50 hover:text-neutral-950 dark:hover:text-white cursor-pointer whitespace-nowrap"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Owner Login</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
