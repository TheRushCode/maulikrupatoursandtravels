import { MessageCircle, Phone } from 'lucide-react';
import { businessConfig } from '../config/businessConfig';

interface MobileActionBarProps {
  onWhatsAppQuoteClick: () => void;
}

export function MobileActionBar({ onWhatsAppQuoteClick }: MobileActionBarProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 md:hidden border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md px-3 py-2">
      <div className="grid grid-cols-2 gap-2.5 max-w-md mx-auto">
        <a
          href={`tel:${businessConfig.displayPhone.replace(/\s+/g, '')}`}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 px-3 py-2 text-sm font-semibold text-slate-950 dark:text-white whitespace-nowrap"
        >
          <Phone className="h-4 w-4 text-amber-500 shrink-0" aria-hidden="true" />
          <span>Call Now</span>
        </a>

        <button
          type="button"
          onClick={onWhatsAppQuoteClick}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors cursor-pointer whitespace-nowrap"
        >
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>WhatsApp Quote</span>
        </button>
      </div>
    </div>
  );
}
