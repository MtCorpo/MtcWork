import React from 'react';
import {
  Bookmark,
  Footprints,
  MessageSquare,
  Phone,
  Star,
} from 'lucide-react';
import { CountryFlag, type FlagCode } from './CountryFlag';

interface GlobalOfferCardProps {
  title: string;
  subtitle: string;
  hostName: string;
  countryCode: FlagCode;
  city: string;
  priceLabel: string;
  scheduleLine: string;
  detailsLine: string;
  phone?: string;
  ratingText: string;
  reviewCount?: number;
  isTopOffer?: boolean;
  isSaved: boolean;
  isSelected?: boolean;
  accent?: 'cyan' | 'amber' | 'emerald' | 'violet';
  primaryActionLabel?: string;
  onToggleSave: () => void;
  onOpenStreetView: () => void;
  onOpenReviews: () => void;
  onOpenProfile?: () => void;
  onPrimaryAction: () => void;
}

/**
 * Reusable luminous glass card styled 1:1 after the bottom showcase card
 * in the attached cosmic UI reference: glowing avatar + online dot,
 * white Opinie pill, constellation SVG arc graph, 4 icon actions,
 * and prominent glowing cyan Chat button.
 */
export const GlobalOfferCard: React.FC<GlobalOfferCardProps> = ({
  title,
  subtitle,
  hostName,
  countryCode,
  city,
  priceLabel,
  scheduleLine,
  detailsLine,
  phone,
  ratingText,
  reviewCount,
  isTopOffer = false,
  isSaved,
  isSelected = false,
  accent = 'cyan',
  primaryActionLabel = 'Czat / Wideo',
  onToggleSave,
  onOpenStreetView,
  onOpenReviews,
  onOpenProfile,
  onPrimaryAction,
}) => {
  const avatarGradient =
    accent === 'emerald'
      ? 'from-emerald-400 to-cyan-500 text-slate-950 border-emerald-200/80'
      : accent === 'violet'
        ? 'from-indigo-400 to-cyan-500 text-white border-indigo-200/80'
        : accent === 'amber'
          ? 'from-amber-400 to-sky-500 text-slate-950 border-amber-200/80'
          : 'from-sky-400 to-cyan-500 text-slate-950 border-cyan-200/80';

  return (
    <article
      className={`relative overflow-hidden rounded-[24px] border p-4 space-y-3 transition ${
        isSelected
          ? 'bg-sky-50/60 dark:bg-[#11294f]/94 border-cyan-400 shadow-[0_0_28px_rgba(34,211,238,0.3)]'
          : 'bg-white dark:bg-[#122038]/88 border-slate-200 dark:border-cyan-300/35 shadow-sm dark:shadow-[0_10px_30px_rgba(3,10,28,0.55),inset_0_1px_0_rgba(165,243,252,0.18)]'
      }`}
    >
      {/* Subtle glowing constellation graph watermark on the right side (matching reference card) */}
      <svg
        viewBox="0 0 210 110"
        aria-hidden="true"
        className="hidden dark:block pointer-events-none absolute right-0 top-9 w-48 h-26 opacity-75"
      >
        <path
          d="M14 82 L58 50 L102 68 L148 26 L194 58 M58 50 L88 22 L148 26 M102 68 L138 88 L194 58"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.05"
          strokeDasharray="3.5 3.5"
        />
        <circle cx="14" cy="82" r="2.6" fill="#22d3ee" />
        <circle cx="58" cy="50" r="3.4" fill="#fbbf24" />
        <circle cx="88" cy="22" r="2.2" fill="#7dd3fc" />
        <circle cx="102" cy="68" r="2.8" fill="#22d3ee" />
        <circle cx="148" cy="26" r="3.6" fill="#f59e0b" />
        <circle cx="138" cy="88" r="2.4" fill="#38bdf8" />
        <circle cx="194" cy="58" r="2.9" fill="#22d3ee" />
      </svg>

      {/* Top Row: Glowing Avatar + Host/Title + Crisp White Opinie Button */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenProfile || onOpenReviews}
            aria-label={`Profil: ${hostName}`}
            className={`relative w-12 h-12 rounded-full bg-gradient-to-br flex items-center justify-center font-black text-lg shrink-0 border-2 shadow-[0_0_16px_rgba(34,211,238,0.4)] cursor-pointer transition hover:scale-105 ${avatarGradient}`}
          >
            {hostName.slice(0, 1).toUpperCase()}
            <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white dark:border-[#122038]" />
          </button>

          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={onOpenProfile || onOpenReviews}
                className="font-black text-[15px] tracking-tight text-slate-900 dark:text-white hover:text-cyan-600 dark:hover:text-cyan-300 truncate cursor-pointer text-left"
              >
                {hostName}
              </button>
              {isTopOffer && (
                <Star
                  className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0"
                  aria-label="Najlepsza oferta"
                />
              )}
            </div>
            <div className="text-[11.5px] font-semibold text-slate-500 dark:text-cyan-100/80 truncate">
              {subtitle}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenReviews}
          className="shrink-0 px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-white hover:bg-cyan-50 text-slate-900 font-extrabold text-[11px] inline-flex items-center gap-1 shadow-sm cursor-pointer transition whitespace-nowrap"
        >
          <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
          <span>{typeof reviewCount === 'number' && reviewCount > 0 ? `Opinie (${reviewCount})` : `Opinie ${ratingText}`}</span>
        </button>
      </div>

      {/* Main Description & Clean Unboxed Metadata */}
      <div className="relative z-10 space-y-1 pr-6">
        <h3 className="text-[13.5px] font-extrabold text-slate-900 dark:text-white leading-snug">
          {title}
        </h3>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-slate-600 dark:text-slate-200">
          <span className="inline-flex items-center gap-1 font-semibold">
            <CountryFlag code={countryCode} className="w-3.5 h-2.5 shrink-0" />
            <span>{city}</span>
          </span>
          <span aria-hidden="true" className="text-slate-400 dark:text-cyan-400/60">·</span>
          <span className="font-black text-sky-700 dark:text-amber-300 tabular-nums">
            {priceLabel}
          </span>
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-300 leading-relaxed">
          {scheduleLine}
        </div>
        <div className="text-[11px] text-slate-500 dark:text-cyan-100/75 leading-relaxed">
          {detailsLine}
        </div>
      </div>

      {/* Bottom Action Row: 4 compact icon buttons + glowing cyan primary CTA */}
      <div className="relative z-10 flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleSave}
            aria-label={isSaved ? 'Usuń z zapisanych' : 'Zapisz ofertę'}
            title={isSaved ? 'Zapisane' : 'Zapisz'}
            className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition ${
              isSaved
                ? 'bg-amber-400/20 border-amber-400/70 text-amber-500 dark:text-amber-300'
                : 'bg-slate-100 dark:bg-white/8 hover:bg-slate-200 dark:hover:bg-white/15 border-slate-200 dark:border-cyan-300/25 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onOpenStreetView}
            aria-label="Zobacz na mapie Google i Street View"
            title="Mapa Google / Spacer"
            className="w-9 h-9 rounded-xl border bg-slate-100 dark:bg-white/8 hover:bg-slate-200 dark:hover:bg-white/15 border-slate-200 dark:border-cyan-300/25 text-slate-700 dark:text-cyan-200 flex items-center justify-center cursor-pointer transition"
          >
            <Footprints className="w-4 h-4" />
          </button>

          {phone ? (
            <a
              href={`tel:${phone.replace(/\s+/g, '')}`}
              aria-label={`Zadzwoń: ${phone}`}
              title={`Zadzwoń: ${phone}`}
              className="w-9 h-9 rounded-xl border bg-slate-100 dark:bg-white/8 hover:bg-slate-200 dark:hover:bg-white/15 border-slate-200 dark:border-cyan-300/25 text-slate-700 dark:text-emerald-300 flex items-center justify-center transition"
            >
              <Phone className="w-4 h-4" />
            </a>
          ) : null}

          <button
            type="button"
            onClick={onOpenReviews}
            aria-label="Oceny i opinie"
            title="Opinie"
            className="w-9 h-9 rounded-xl border bg-slate-100 dark:bg-white/8 hover:bg-slate-200 dark:hover:bg-white/15 border-slate-200 dark:border-cyan-300/25 text-slate-700 dark:text-amber-300 flex items-center justify-center cursor-pointer transition"
          >
            <Star className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onPrimaryAction}
          className="px-4 py-2 rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-cyan-500 hover:from-cyan-300 hover:to-sky-300 text-slate-950 font-black text-[12px] inline-flex items-center gap-1.5 shadow-[0_0_20px_rgba(34,211,238,0.5)] cursor-pointer transition whitespace-nowrap"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>{primaryActionLabel}</span>
        </button>
      </div>
    </article>
  );
};
