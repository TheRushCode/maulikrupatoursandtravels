import { useState } from 'react';
import { Menu, MessageCircle, X } from 'lucide-react';
import { businessConfig } from '../config/businessConfig';
import { buildWhatsAppUrl } from '../utils/fareUtils';

interface NavbarProps {
  theme: 'dark' | 'light' | 'system';
  onThemeChange: (theme: NavbarProps['theme']) => void;
}

const NAV_LINKS = [
  { label: 'Fleet', href: '#fleet' },
  { label: 'Fare Calculator', href: '#calculator' },
  { label: 'Packages', href: '#packages' },
  { label: 'Track booking', href: '#tracking' },
];

export function Navbar({ theme, onThemeChange }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const quickWhatsAppUrl = buildWhatsAppUrl(
    businessConfig.whatsappNumber,
    `Hello ${businessConfig.ownerName}, I would like to inquire about booking a vehicle with ${businessConfig.businessName}.`
  );

  return (
    <header className="brand-nav sticky top-0 z-40 border-b border-champagne/30">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
          className="font-display text-base sm:text-xl font-bold tracking-tight text-champagne whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-500"
        >
          {businessConfig.shortBrandName}
        </a>

        {/* Zone 2: Primary Nav Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-4 text-sm font-medium text-ivory"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="py-1 whitespace-nowrap shrink-0 transition-colors hover:text-champagne hover:underline underline-offset-8 decoration-gold-500/80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-500"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Theme Toggle + Primary WhatsApp Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <select aria-label="Appearance" value={theme}
            onChange={e => onThemeChange(e.target.value as NavbarProps['theme'])}
            className="rounded-lg border border-champagne/50 bg-midnight px-1 py-2 text-xs text-ivory">
            <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
          </select>

          <a
            href={quickWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-positive-500"
          >
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>WhatsApp Us</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-lg border border-border bg-ocean text-ivory cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-border bg-midnight px-4 py-4">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-base font-medium text-ivory hover:bg-ocean transition-colors"
              >
                {link.label}
              </a>
            ))}
            <a
              href={quickWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>WhatsApp Us</span>
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
