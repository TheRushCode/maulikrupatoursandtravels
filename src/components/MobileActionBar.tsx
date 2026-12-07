import { MessageCircle, Phone } from 'lucide-react';
import { businessConfig } from '../config/businessConfig';

interface MobileActionBarProps {
  onWhatsAppQuoteClick: () => void;
}

export function MobileActionBar({ onWhatsAppQuoteClick }: MobileActionBarProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 md:hidden border-t border-border bg-surface backdrop-blur-md px-3 py-2">
      <div className="grid grid-cols-2 gap-2.5 max-w-md mx-auto">
        <a
          href={`tel:${businessConfig.displayPhone.replace(/\s+/g, '')}`}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground whitespace-nowrap"
        >
          <Phone className="h-4 w-4 text-gold-500 shrink-0" aria-hidden="true" />
          <span>Call Now</span>
        </a>

        <button
          type="button"
          onClick={onWhatsAppQuoteClick}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover transition-colors cursor-pointer whitespace-nowrap"
        >
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>WhatsApp Quote</span>
        </button>
      </div>
    </div>
  );
}
