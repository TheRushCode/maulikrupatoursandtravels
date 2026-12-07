import { useState } from 'react';
import { Bus, Car, Mountain } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackGradient?: string;
  fallbackTitle?: string;
  fallbackIcon?: 'car' | 'bus' | 'scenic';
  priority?: boolean;
}

export function ResilientImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackGradient = 'from-neutral-800 via-neutral-900 to-neutral-950',
  fallbackTitle,
  fallbackIcon = 'car',
  priority = false,
}: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    const Icon =
      fallbackIcon === 'bus' ? Bus : fallbackIcon === 'scenic' ? Mountain : Car;
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative flex flex-col items-center justify-center bg-gradient-to-br ${fallbackGradient} text-neutral-200 p-6 select-none ${className}`}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 border border-white/15 mb-3">
          <Icon className="h-6 w-6 text-gold-400" aria-hidden="true" />
        </div>
        <span className="text-sm font-medium text-center text-neutral-100 max-w-[22ch]">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      fetchPriority={priority ? 'high' : 'auto'}
      loading={priority ? 'eager' : 'lazy'}
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
