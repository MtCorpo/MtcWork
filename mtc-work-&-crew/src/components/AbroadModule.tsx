import React, { useMemo, useState } from 'react';
import {
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  AbroadCountryCode,
  AbroadMorningReport,
  AppLanguage,
  NormalizedAbroadOffer,
} from '../types/jobs';
import { UI_DICT } from '../lib/i18n';
import { CountryFlag } from './CountryFlag';

const ABROAD_COUNTRIES: Array<{
  code: AbroadCountryCode;
  flag: string;
  label: string;
  currency: 'EUR' | 'SEK' | 'NOK';
}> = [
  { code: 'DE', flag: '🇩🇪', label: 'Niemcy', currency: 'EUR' },
  { code: 'NL', flag: '🇳🇱', label: 'Holandia', currency: 'EUR' },
  { code: 'SE', flag: '🇸🇪', label: 'Szwecja', currency: 'SEK' },
  { code: 'NO', flag: '🇳🇴', label: 'Norwegia', currency: 'NOK' },
];

function formatSyncTimestamp(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  return new Date(ms).toLocaleString('pl-PL', {
    timeZone: 'Europe/Warsaw',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface AbroadModuleProps {
  offers: NormalizedAbroadOffer[];
  report: AbroadMorningReport | null;
  language?: AppLanguage;
  isSyncing: boolean;
  onSyncNow: () => void;
  onSelectOffer?: (offer: NormalizedAbroadOffer) => void;
  onShowOnMap?: (offer: NormalizedAbroadOffer) => void;
}

export const AbroadModule: React.FC<AbroadModuleProps> = ({
  offers,
  report,
  language = 'pl',
  isSyncing,
  onSyncNow,
  onSelectOffer,
  onShowOnMap,
}) => {
  const t = UI_DICT[language];
  const [selectedCountry, setSelectedCountry] = useState<AbroadCountryCode>('DE');
  const [searchTerm, setSearchTerm] = useState('');

  const activeByCountry = useMemo(() => {
    const counts: Record<AbroadCountryCode, number> = { DE: 0, NL: 0, SE: 0, NO: 0 };
    for (const offer of offers) {
      if (offer.is_active && counts[offer.country_code] !== undefined) {
        counts[offer.country_code] += 1;
      }
    }
    return counts;
  }, [offers]);

  const visibleOffers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return offers.filter((offer) => {
      if (!offer.is_active) return false;
      if (offer.country_code !== selectedCountry) return false;
      if (!q) return true;
      return (
        offer.title.toLowerCase().includes(q) ||
        offer.location.toLowerCase().includes(q) ||
        offer.source_label.toLowerCase().includes(q)
      );
    });
  }, [offers, selectedCountry, searchTerm]);

  const activeCountryMeta =
    ABROAD_COUNTRIES.find((c) => c.code === selectedCountry) || ABROAD_COUNTRIES[0];

  return (
    <section
      id="abroad-module"
      aria-label="Praca za granicą (DE, NL, SE, NO)"
      className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-2.5 shadow-2xs transition-colors"
    >
      {/* Header + Sync button */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-[#0284c7] dark:text-sky-400 shrink-0" />
            <span className="truncate">{t.abroadTitle}</span>
          </h2>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
            <Clock className="w-3 h-3 text-emerald-500 shrink-0" />
            <span>{t.abroadSchedule}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onSyncNow}
          disabled={isSyncing}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-60 text-white text-[10.5px] font-bold shrink-0 cursor-pointer transition"
        >
          <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
          <span>{isSyncing ? t.abroadSyncing : t.abroadRefresh}</span>
        </button>
      </div>

      {/* Morning Sync Report Box */}
      {report && (
        <div className="bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-[#283548] rounded-xl p-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-extrabold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Raport poranny ({report.warsaw_date})</span>
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
              Akt.: {formatSyncTimestamp(report.updated_at)}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1 text-center">
            {(['DE', 'NL', 'SE', 'NO'] as AbroadCountryCode[]).map((code) => (
              <div
                key={`rep-${code}`}
                className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-lg py-1 px-1"
              >
                <div className="text-[9.5px] font-bold text-slate-500 dark:text-slate-400">
                  {code}
                </div>
                <div className="text-xs font-black text-slate-900 dark:text-slate-50 tabular-nums">
                  {report.active_by_country[code] ?? activeByCountry[code]}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] text-slate-600 dark:text-slate-300 pt-0.5">
            <span>
              Aktywne łącznie: <strong className="tabular-nums">{report.total_active}</strong>
            </span>
            <span className="text-emerald-700 dark:text-emerald-400 font-bold tabular-nums">
              +Dodano dziś: {report.added_today}
            </span>
            <span className="text-rose-700 dark:text-rose-400 font-bold tabular-nums">
              Nieaktywne/usunięte: {report.deactivated_or_removed}
            </span>
          </div>
        </div>
      )}

      {/* 4 Country Tiles */}
      <div id="abroad-tiles" className="grid grid-cols-4 gap-1.5">
        {ABROAD_COUNTRIES.map((country) => {
          const isActive = selectedCountry === country.code;
          const count = activeByCountry[country.code];
          return (
            <button
              key={country.code}
              type="button"
              data-country={country.code}
              onClick={() => setSelectedCountry(country.code)}
              className={`py-2 px-1 rounded-xl border text-[10px] font-bold leading-tight text-center transition cursor-pointer ${
                isActive
                  ? 'bg-[#0284c7] text-white border-[#0284c7] shadow-xs'
                  : 'bg-slate-50 dark:bg-[#111827] text-slate-800 dark:text-slate-200 border-slate-300 dark:border-[#283548] hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="flex justify-center mb-1">
                <CountryFlag code={country.code} className="w-5 h-3.5" />
              </span>
              <span className="block truncate">
                {country.label} ({country.code})
              </span>
              <span
                className={`block text-[9.5px] mt-0.5 tabular-nums ${
                  isActive ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {count} ofert
              </span>
            </button>
          );
        })}
      </div>

      {/* Quick country offer search */}
      <input
        type="text"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder={`Szukaj w ${activeCountryMeta.label} (${activeCountryMeta.currency})...`}
        aria-label={`Szukaj ofert zagranicznych w kraju ${activeCountryMeta.label}`}
        className="w-full bg-slate-50 dark:bg-[#111827] border border-slate-300 dark:border-[#283548] rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0ea5e9]"
      />

      {/* Normalized Abroad Offers List */}
      <div id="abroad-offers" className="space-y-2 max-h-[540px] overflow-y-auto pr-0.5">
        {isSyncing && visibleOffers.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500 dark:text-slate-400">
            Pobieranie aktualnych ofert z {activeCountryMeta.label}...
          </div>
        ) : visibleOffers.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-[#283548] rounded-xl">
            Brak aktywnych ofert dla wybranych kryteriów w kraju {activeCountryMeta.label} ({activeCountryMeta.code}).
          </div>
        ) : (
          visibleOffers.map((offer) => (
            <article
              key={offer.id}
              className="border border-slate-200 dark:border-[#283548] bg-slate-50/70 dark:bg-[#111827]/80 rounded-xl p-2.5 space-y-1.5 transition"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-[12px] font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
                  {offer.title}
                </h3>
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-900/50 text-[#0284c7] dark:text-sky-300 whitespace-nowrap shrink-0">
                  {offer.country_code} &bull; {offer.currency}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>{offer.location}</span>
                </span>
                <span>&bull;</span>
                <span className="font-bold text-[#0284c7] dark:text-sky-400 tabular-nums">
                  {offer.salary_raw}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                <span className="truncate">
                  Źródło: <strong className="text-slate-700 dark:text-slate-300">{offer.source_label}</strong>
                </span>
                <span className="whitespace-nowrap tabular-nums">
                  Akt.: {formatSyncTimestamp(offer.updated_at)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <a
                    href={offer.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#0284c7] dark:text-sky-400 hover:underline"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span>{t.abroadDirectLink}</span>
                  </a>
                  {onShowOnMap && (
                    <button
                      type="button"
                      onClick={() => onShowOnMap(offer)}
                      className="inline-flex items-center gap-1 text-[10.5px] font-bold text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                    >
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span>{t.abroadShowOnMap}</span>
                    </button>
                  )}
                </div>

                {onSelectOffer && (
                  <button
                    type="button"
                    onClick={() => onSelectOffer(offer)}
                    className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <MessageSquare className="w-3 h-3" />
                    <span>{t.abroadAskTrip}</span>
                  </button>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
};
