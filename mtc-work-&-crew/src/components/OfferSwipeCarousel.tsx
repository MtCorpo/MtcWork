import React, { useRef } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Footprints,
  MessageSquare,
  Star,
} from 'lucide-react';
import { CountryFlag, type FlagCode } from './CountryFlag';

export interface CarouselOfferSlide {
  id: string;
  hostName: string;
  subtitle: string;
  title: string;
  city: string;
  countryCode: FlagCode;
  priceLabel: string;
  ratingText: string;
  isTop?: boolean;
  lat: number;
  lng: number;
}

interface OfferSwipeCarouselProps {
  slides: CarouselOfferSlide[];
  activeIndex: number;
  totalListCount?: number;
  isExpandedList?: boolean;
  onToggleExpandList?: () => void;
  onChangeIndex: (nextIdx: number) => void;
  onFocusOnMap: (slide: CarouselOfferSlide) => void;
  onOpenChat: (slide: CarouselOfferSlide) => void;
  onOpenReviews?: (slide: CarouselOfferSlide) => void;
}

/**
 * Interactive Wizytówka (left/right swipeable card) directly beneath the 3D globe / Google Map
 * with ← / → arrows, finger swipe support, dots, and expandable offer list trigger underneath.
 */
export const OfferSwipeCarousel: React.FC<OfferSwipeCarouselProps> = ({
  slides,
  activeIndex,
  totalListCount,
  isExpandedList = false,
  onToggleExpandList,
  onChangeIndex,
  onFocusOnMap,
  onOpenChat,
  onOpenReviews,
}) => {
  const touchStartXRef = useRef<number | null>(null);

  if (slides.length === 0) return null;

  const safeIdx = Math.max(0, Math.min(slides.length - 1, activeIndex));
  const current = slides[safeIdx];

  const goPrev = () => {
    const next = (safeIdx - 1 + slides.length) % slides.length;
    onChangeIndex(next);
  };

  const goNext = () => {
    const next = (safeIdx + 1) % slides.length;
    onChangeIndex(next);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) < 34) return;
    if (delta < 0) goNext();
    else goPrev();
  };

  return (
    <section
      aria-label="Wizytówka ogłoszeń — przełączanie prawo i lewo"
      className="space-y-2"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="text-[11px] font-extrabold text-slate-700 dark:text-cyan-200 tabular-nums">
          Wizytówka · {safeIdx + 1} / {slides.length}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Poprzednie ogłoszenie"
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#0d2040] hover:bg-slate-200 dark:hover:bg-[#173564] border border-slate-300 dark:border-cyan-400/40 text-slate-800 dark:text-cyan-200 flex items-center justify-center cursor-pointer transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Następne ogłoszenie"
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#0d2040] hover:bg-slate-200 dark:hover:bg-[#173564] border border-slate-300 dark:border-cyan-400/40 text-slate-800 dark:text-cyan-200 flex items-center justify-center cursor-pointer transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Active swipeable glass wizytówka with side arrows */}
      <div className="relative overflow-hidden rounded-[22px] border border-slate-200 dark:border-cyan-300/45 bg-white dark:bg-[#10213d]/92 p-3.5 shadow-sm dark:shadow-[0_10px_28px_rgba(0,0,0,0.5),0_0_20px_rgba(34,211,238,0.18)] space-y-2.5">
        <svg
          viewBox="0 0 180 70"
          aria-hidden="true"
          className="hidden dark:block pointer-events-none absolute right-0 top-5 w-40 h-18 opacity-65"
        >
          <path
            d="M10 56 L50 32 L92 44 L132 16 L170 38"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <circle cx="10" cy="56" r="2.2" fill="#22d3ee" />
          <circle cx="50" cy="32" r="2.8" fill="#fbbf24" />
          <circle cx="92" cy="44" r="2.2" fill="#38bdf8" />
          <circle cx="132" cy="16" r="3" fill="#f59e0b" />
          <circle cx="170" cy="38" r="2.2" fill="#22d3ee" />
        </svg>

        <div className="relative z-10 flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-sky-400 to-cyan-500 text-slate-950 flex items-center justify-center font-black text-sm shrink-0 border-2 border-cyan-200/80">
              {current.hostName.slice(0, 1).toUpperCase()}
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white dark:border-[#10213d]" />
            </div>
            <div className="min-w-0">
              <div className="font-black text-[13.5px] text-slate-900 dark:text-white flex items-center gap-1 truncate">
                <span className="truncate">{current.hostName}</span>
                {current.isTop && <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" />}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-cyan-100/80 truncate">
                {current.subtitle} · {current.priceLabel}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenReviews?.(current)}
            className="shrink-0 px-3 py-1 rounded-full bg-slate-100 dark:bg-white text-slate-900 font-extrabold text-[10.5px] inline-flex items-center gap-1 cursor-pointer shadow-xs"
          >
            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500" />
            <span>Opinie {current.ratingText}</span>
          </button>
        </div>

        <div className="relative z-10 flex items-center gap-1.5 text-[12px] font-bold text-slate-800 dark:text-white">
          <CountryFlag code={current.countryCode} className="w-3.5 h-2.5 shrink-0" />
          <span className="truncate">{current.title}</span>
        </div>

        <div className="relative z-10 flex items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => onFocusOnMap(current)}
            className="px-3 py-1.5 rounded-full bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/18 border border-slate-200 dark:border-cyan-300/35 text-slate-800 dark:text-cyan-100 font-bold text-[10.5px] inline-flex items-center gap-1 cursor-pointer transition"
          >
            <Footprints className="w-3 h-3" />
            <span>{current.city}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenChat(current)}
            className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-cyan-300 hover:to-sky-400 text-slate-950 font-black text-[11px] inline-flex items-center gap-1 shadow-[0_0_16px_rgba(34,211,238,0.48)] cursor-pointer transition"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Czat / Wideo</span>
          </button>
        </div>
      </div>

      {/* Pagination indicator dots */}
      <div className="flex items-center justify-center gap-1.5 pt-0.5">
        {slides.slice(0, 12).map((slide, idx) => {
          const active = idx === safeIdx;
          return (
            <button
              key={slide.id}
              type="button"
              onClick={() => onChangeIndex(idx)}
              aria-label={`Pokaż ogłoszenie ${idx + 1}: ${slide.title}`}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                active
                  ? 'w-5 bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]'
                  : 'w-1.5 bg-slate-300 dark:bg-cyan-200/30 hover:bg-cyan-300/70'
              }`}
            />
          );
        })}
      </div>

      {/* Expand / Collapse all listings right under the Wizytówka */}
      {onToggleExpandList && (
        <button
          type="button"
          onClick={onToggleExpandList}
          aria-expanded={isExpandedList}
          className="w-full py-2 px-3 rounded-2xl border border-slate-200 dark:border-cyan-400/35 bg-slate-50 dark:bg-[#0b1c36]/90 hover:bg-slate-100 dark:hover:bg-[#122b52] text-slate-800 dark:text-cyan-100 text-[11.5px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition"
        >
          {isExpandedList ? (
            <>
              <ChevronUp className="w-4 h-4 text-cyan-500 dark:text-cyan-300" />
              <span>Zwiń listę ogłoszeń</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-4 h-4 text-cyan-500 dark:text-cyan-300" />
              <span>
                Rozwiń wszystkie ogłoszenia ({totalListCount ?? slides.length})
              </span>
            </>
          )}
        </button>
      )}
    </section>
  );
};
