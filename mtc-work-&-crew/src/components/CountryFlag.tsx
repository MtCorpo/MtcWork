import React from 'react';
import { Globe } from 'lucide-react';
import type { GlobalCountryCode } from '../types/jobs';

export type FlagCode = GlobalCountryCode | 'GB' | 'ES' | 'US' | 'JP' | 'ALL';

interface CountryFlagProps {
  code: FlagCode;
  className?: string;
}

/**
 * Crisp inline vector SVG flags — zero external CDN fetches,
 * consistent rendering across Windows, macOS, Android, iOS, and Linux.
 */
export const CountryFlag: React.FC<CountryFlagProps> = ({ code, className = 'w-4 h-3' }) => {
  if (code === 'ALL') {
    return <Globe className={className} aria-hidden="true" />;
  }

  switch (code) {
    case 'PL':
      return (
        <svg viewBox="0 0 24 16" className={`rounded-[2px] shrink-0 shadow-[0_0_0_0.5px_rgba(15,23,42,0.18)] ${className}`} aria-hidden="true">
          <rect width="24" height="8" fill="#FFFFFF" />
          <rect y="8" width="24" height="8" fill="#DC143C" />
        </svg>
      );
    case 'DE':
      return (
        <svg viewBox="0 0 24 16" className={`rounded-[2px] shrink-0 shadow-[0_0_0_0.5px_rgba(15,23,42,0.18)] ${className}`} aria-hidden="true">
          <rect width="24" height="5.34" fill="#111111" />
          <rect y="5.33" width="24" height="5.34" fill="#DD0000" />
          <rect y="10.66" width="24" height="5.34" fill="#FFCE00" />
        </svg>
      );
    case 'ES':
      return (
        <svg viewBox="0 0 24 16" className={`rounded-[2px] shrink-0 shadow-[0_0_0_0.5px_rgba(15,23,42,0.18)] ${className}`} aria-hidden="true">
          <rect width="24" height="4" fill="#AA151B" />
          <rect y="4" width="24" height="8" fill="#F1BF00" />
          <rect y="12" width="24" height="4" fill="#AA151B" />
        </svg>
      );
    case 'FR':
      return (
        <svg viewBox="0 0 24 16" className={`rounded-[2px] shrink-0 shadow-[0_0_0_0.5px_rgba(15,23,42,0.18)] ${className}`} aria-hidden="true">
          <rect width="8" height="16" fill="#0055A4" />
          <rect x="8" width="8" height="16" fill="#FFFFFF" />
          <rect x="16" width="8" height="16" fill="#EF4135" />
        </svg>
      );
    case 'NL':
      return (
        <svg viewBox="0 0 24 16" className={`rounded-[2px] shrink-0 shadow-[0_0_0_0.5px_rgba(15,23,42,0.18)] ${className}`} aria-hidden="true">
          <rect width="24" height="5.34" fill="#AE1C28" />
          <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
          <rect y="10.66" width="24" height="5.34" fill="#21468B" />
        </svg>
      );
    case 'SE':
      return (
        <svg viewBox="0 0 24 16" className={`rounded-[2px] shrink-0 shadow-[0_0_0_0.5px_rgba(15,23,42,0.18)] ${className}`} aria-hidden="true">
          <rect width="24" height="16" fill="#006AA7" />
          <rect x="7" width="3.2" height="16" fill="#FECC00" />
          <rect y="6.4" width="24" height="3.2" fill="#FECC00" />
        </svg>
      );
    case 'NO':
      return (
        <svg viewBox="0 0 24 16" className={`rounded-[2px] shrink-0 shadow-[0_0_0_0.5px_rgba(15,23,42,0.18)] ${className}`} aria-hidden="true">
          <rect width="24" height="16" fill="#BA0C2F" />
          <rect x="6" width="4.4" height="16" fill="#FFFFFF" />
          <rect y="5.8" width="24" height="4.4" fill="#FFFFFF" />
          <rect x="7.1" width="2.2" height="16" fill="#00205B" />
          <rect y="6.9" width="24" height="2.2" fill="#00205B" />
        </svg>
      );
    case 'GB':
      return (
        <svg viewBox="0 0 24 16" className={`rounded-[2px] shrink-0 shadow-[0_0_0_0.5px_rgba(15,23,42,0.18)] ${className}`} aria-hidden="true">
          <rect width="24" height="16" fill="#012169" />
          <path d="M0 0L24 16M24 0L0 16" stroke="#FFFFFF" strokeWidth="3.2" />
          <path d="M0 0L24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.5" />
          <rect x="9.6" width="4.8" height="16" fill="#FFFFFF" />
          <rect y="5.6" width="24" height="4.8" fill="#FFFFFF" />
          <rect x="10.6" width="2.8" height="16" fill="#C8102E" />
          <rect y="6.6" width="24" height="2.8" fill="#C8102E" />
        </svg>
      );
    case 'US':
      return (
        <svg viewBox="0 0 24 16" className={`rounded-[2px] shrink-0 shadow-[0_0_0_0.5px_rgba(15,23,42,0.18)] ${className}`} aria-hidden="true">
          <rect width="24" height="16" fill="#FFFFFF" />
          <rect width="24" height="2" fill="#B22234" />
          <rect y="4" width="24" height="2" fill="#B22234" />
          <rect y="8" width="24" height="2" fill="#B22234" />
          <rect y="12" width="24" height="2" fill="#B22234" />
          <rect width="10" height="8" fill="#3C3B6E" />
          <circle cx="2.5" cy="2.5" r="0.7" fill="#FFFFFF" />
          <circle cx="5" cy="2.5" r="0.7" fill="#FFFFFF" />
          <circle cx="7.5" cy="2.5" r="0.7" fill="#FFFFFF" />
          <circle cx="3.75" cy="4.2" r="0.7" fill="#FFFFFF" />
          <circle cx="6.25" cy="4.2" r="0.7" fill="#FFFFFF" />
          <circle cx="2.5" cy="5.8" r="0.7" fill="#FFFFFF" />
          <circle cx="5" cy="5.8" r="0.7" fill="#FFFFFF" />
          <circle cx="7.5" cy="5.8" r="0.7" fill="#FFFFFF" />
        </svg>
      );
    case 'JP':
      return (
        <svg viewBox="0 0 24 16" className={`rounded-[2px] shrink-0 shadow-[0_0_0_0.5px_rgba(15,23,42,0.18)] ${className}`} aria-hidden="true">
          <rect width="24" height="16" fill="#FFFFFF" />
          <circle cx="12" cy="8" r="4.5" fill="#BC002D" />
        </svg>
      );
    default:
      return <Globe className={className} aria-hidden="true" />;
  }
};
