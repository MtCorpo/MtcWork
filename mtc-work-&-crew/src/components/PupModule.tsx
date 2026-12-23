import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Camera,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  Landmark,
  Map as MapIcon,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import municipalitiesData from '../data/polandMunicipalities.json';
import { VoivodeshipCrest, findVoivodeshipGeo } from '../data/polandVoivodeships';
import {
  POLAND_VOIVODESHIPS,
  PolandVoivodeship,
  PupJobOffer,
  PupMunicipalityEntry,
  PupSyncReport,
} from '../types/jobs';

interface PupModuleProps {
  offers: PupJobOffer[];
  report: PupSyncReport | null;
  isSyncing: boolean;
  onSyncNow: () => void;
}

const MUNICIPALITIES_BY_VOIV = municipalitiesData as Record<string, PupMunicipalityEntry[]>;

function gminaKindLabel(kindCode: string): string {
  if (kindCode === '1') return 'gmina miejska';
  if (kindCode === '2') return 'gmina wiejska';
  if (kindCode === '3') return 'gmina miejsko-wiejska';
  return 'gmina';
}

function buildGoogleMapEmbedUrl(query: string, zoom: number, mode: 'MAP' | 'SATELLITE'): string {
  const base = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=${zoom}&hl=pl&output=embed`;
  return mode === 'SATELLITE' ? `${base}&t=k` : base;
}

function buildGoogleMapsExternalUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function buildGoogleStreetViewUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${query} ulica`)}`;
}

export const PupModule: React.FC<PupModuleProps> = ({
  offers,
  report,
  isSyncing,
  onSyncNow,
}) => {
  const [selectedVoivodeship, setSelectedVoivodeship] = useState<PolandVoivodeship | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyWithOffers, setOnlyWithOffers] = useState(false);
  const [expandedMunicipalityCode, setExpandedMunicipalityCode] = useState<string | null>(null);
  const [officeMapMode, setOfficeMapMode] = useState<'MAP' | 'SATELLITE'>('MAP');
  const [previewOffer, setPreviewOffer] = useState<PupJobOffer | null>(null);
  const [previewTab, setPreviewTab] = useState<'STREET' | 'MAP' | 'SATELLITE'>('STREET');

  const activeOffers = useMemo(
    () => offers.filter((o) => o.is_active && o.country_code === 'PL'),
    [offers]
  );

  const totalMunicipalities = useMemo(
    () =>
      POLAND_VOIVODESHIPS.reduce(
        (sum, voiv) => sum + (MUNICIPALITIES_BY_VOIV[voiv]?.length || 0),
        0
      ),
    []
  );

  const voivStats = useMemo(() => {
    const map: Record<string, { offerCount: number; municipalityCount: number }> = {};
    for (const v of POLAND_VOIVODESHIPS) {
      map[v] = {
        offerCount: 0,
        municipalityCount: MUNICIPALITIES_BY_VOIV[v]?.length || 0,
      };
    }
    for (const offer of activeOffers) {
      if (map[offer.voivodeship]) {
        map[offer.voivodeship].offerCount += 1;
      }
    }
    return map;
  }, [activeOffers]);

  const selectedVoivData = useMemo(() => {
    if (!selectedVoivodeship) return null;

    const allMunicipalities = [...(MUNICIPALITIES_BY_VOIV[selectedVoivodeship] || [])].sort(
      (a, b) => a.name.localeCompare(b.name, 'pl') || a.code.localeCompare(b.code)
    );

    const offersForVoiv = activeOffers.filter((o) => o.voivodeship === selectedVoivodeship);
    const offersByCode = new Map<string, PupJobOffer[]>();
    const offersByName = new Map<string, PupJobOffer[]>();

    for (const offer of offersForVoiv) {
      const byCodeList = offersByCode.get(offer.municipality_code) || [];
      byCodeList.push(offer);
      offersByCode.set(offer.municipality_code, byCodeList);

      const nameKey = offer.municipality.toLowerCase();
      const byNameList = offersByName.get(nameKey) || [];
      byNameList.push(offer);
      offersByName.set(nameKey, byNameList);
    }

    const q = searchQuery.trim().toLowerCase();

    const rows = allMunicipalities
      .map((muni) => {
        const matchedOffers =
          offersByCode.get(muni.code) || offersByName.get(muni.name.toLowerCase()) || [];
        return {
          muni,
          offers: matchedOffers,
        };
      })
      .filter(({ muni, offers: muniOffers }) => {
        if (onlyWithOffers && muniOffers.length === 0) return false;
        if (!q) return true;
        if (muni.name.toLowerCase().includes(q)) return true;
        return muniOffers.some(
          (o) =>
            o.title.toLowerCase().includes(q) ||
            o.office_name.toLowerCase().includes(q) ||
            o.employment_type.toLowerCase().includes(q)
        );
      });

    const municipalitiesWithOffersCount = allMunicipalities.filter((m) => {
      const matched = offersByCode.get(m.code) || offersByName.get(m.name.toLowerCase()) || [];
      return matched.length > 0;
    }).length;

    const expandedRow = expandedMunicipalityCode
      ? rows.find((r) => r.muni.code === expandedMunicipalityCode) || null
      : null;

    const voivGeo = findVoivodeshipGeo(selectedVoivodeship);
    const officeFocusLabel = expandedRow
      ? expandedRow.offers[0]?.office_name
        ? `${expandedRow.offers[0].office_name}, ${expandedRow.muni.name}`
        : `Powiatowy Urząd Pracy ${expandedRow.muni.name}, ${selectedVoivodeship}`
      : `Powiatowy Urząd Pracy ${voivGeo?.capital || selectedVoivodeship}, Polska`;

    return {
      voivodeship: selectedVoivodeship,
      voivGeo,
      totalMunicipalitiesInVoiv: allMunicipalities.length,
      municipalitiesWithOffersCount,
      totalOffersInVoiv: offersForVoiv.length,
      rows,
      expandedRow,
      officeFocusLabel,
    };
  }, [selectedVoivodeship, activeOffers, searchQuery, onlyWithOffers, expandedMunicipalityCode]);

  const previewQuery = previewOffer
    ? `${previewOffer.office_name}, ${previewOffer.municipality}, województwo ${previewOffer.voivodeship}, Polska`
    : '';

  return (
    <div className="space-y-3 pt-1">
      {/* Header */}
      <div className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-2xl p-3 space-y-2.5 shadow-2xs">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-900/50 text-[#0284c7] dark:text-sky-300 flex items-center justify-center shrink-0">
              <Landmark className="w-4.5 h-4.5" />
            </span>
            <div className="min-w-0">
              <h1 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 leading-tight">
                Oferty z Urzędów Pracy (PUP)
              </h1>
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                16 województw &bull; {totalMunicipalities.toLocaleString('pl-PL')} gmin &bull; mapa live urzędu
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSyncNow}
            disabled={isSyncing}
            className="bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-60 text-white font-bold text-[10.5px] px-2.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Pobieranie...' : 'Odśwież PUP'}</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="bg-slate-50 dark:bg-[#152238] border border-slate-200 dark:border-[#283548] rounded-xl py-1.5 px-2">
            <div className="text-[9.5px] font-bold text-slate-500 dark:text-slate-400">
              Aktywne oferty
            </div>
            <div className="text-sm font-black text-slate-900 dark:text-slate-50 tabular-nums">
              {activeOffers.length}
            </div>
          </div>
          <div className="bg-slate-50 dark:bg-[#152238] border border-slate-200 dark:border-[#283548] rounded-xl py-1.5 px-2">
            <div className="text-[9.5px] font-bold text-slate-500 dark:text-slate-400">
              Województwa
            </div>
            <div className="text-sm font-black text-slate-900 dark:text-slate-50 tabular-nums">
              16
            </div>
          </div>
          <div className="bg-slate-50 dark:bg-[#152238] border border-slate-200 dark:border-[#283548] rounded-xl py-1.5 px-2">
            <div className="text-[9.5px] font-bold text-slate-500 dark:text-slate-400">
              Wszystkie gminy
            </div>
            <div className="text-sm font-black text-slate-900 dark:text-slate-50 tabular-nums">
              {totalMunicipalities}
            </div>
          </div>
        </div>

        <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-snug">
          Wybierz województwo (herb), gminę i miasto, aby zobaczyć <strong>mapę live wybranego urzędu pracy</strong>.
          Kliknij ogłoszenie, aby otworzyć podgląd miejsca pracy na żywo.
        </p>

        {report && (
          <div className="text-[10px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-1 pt-1 border-t border-slate-100 dark:border-slate-800">
            <span>Źródło: ePraca / CBOP (PUP)</span>
            <span className="tabular-nums">
              Wygasłe/usunięte: {report.removed_expired} &bull; Aktualizacja:{' '}
              {report.updated_at.slice(0, 16).replace('T', ' ')}
            </span>
          </div>
        )}
      </div>

      {/* STATE 1: 16 EQUAL VOIVODESHIP TILES WITH HERALDIC CRESTS */}
      {!selectedVoivData && (
        <section aria-label="16 województw Polski — oferty PUP" className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
              Wybierz województwo (16 herbów)
            </h2>
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              Układ alfabetyczny A–Z
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {POLAND_VOIVODESHIPS.map((voiv) => {
              const stat = voivStats[voiv] || { offerCount: 0, municipalityCount: 0 };
              return (
                <button
                  key={voiv}
                  type="button"
                  onClick={() => {
                    setSelectedVoivodeship(voiv);
                    setSearchQuery('');
                    setOnlyWithOffers(false);
                    setExpandedMunicipalityCode(null);
                  }}
                  className="bg-white dark:bg-[#1e293b] hover:bg-sky-50/70 dark:hover:bg-[#1c2c47] border border-slate-200 dark:border-[#283548] hover:border-[#0284c7] dark:hover:border-sky-500 rounded-xl p-2.5 text-left space-y-1.5 transition cursor-pointer shadow-2xs"
                >
                  <div className="flex items-center gap-2">
                    <VoivodeshipCrest name={voiv} className="w-6 h-7" />
                    <div className="min-w-0 flex-1">
                      <span className="block font-extrabold text-[11.5px] text-slate-900 dark:text-slate-50 leading-snug truncate">
                        {voiv}
                      </span>
                      <span
                        className={`inline-block mt-0.5 text-[9.5px] font-extrabold px-1.5 py-0.5 rounded-md tabular-nums ${
                          stat.offerCount > 0
                            ? 'bg-sky-100 dark:bg-sky-900/60 text-[#0284c7] dark:text-sky-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {stat.offerCount} ofert
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-0.5">
                    <span className="tabular-nums">{stat.municipalityCount} gmin</span>
                    <span className="font-bold text-[#0284c7] dark:text-sky-400">
                      Mapa &amp; gminy &rarr;
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* STATE 2: LIVE PUP OFFICE MAP + ALL MUNICIPALITIES INSIDE SELECTED VOIVODESHIP */}
      {selectedVoivData && (
        <section
          aria-label={`Gminy województwa ${selectedVoivData.voivodeship}`}
          className="space-y-2.5"
        >
          <div className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-2xl p-3 space-y-2.5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedVoivodeship(null);
                  setSearchQuery('');
                  setExpandedMunicipalityCode(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0284c7] dark:text-sky-400 hover:underline cursor-pointer py-1"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Wszystkie 16 województw</span>
              </button>
              <span className="text-[10px] font-extrabold bg-sky-100 dark:bg-sky-900/50 text-[#0284c7] dark:text-sky-300 px-2 py-0.5 rounded-md tabular-nums">
                {selectedVoivData.totalOffersInVoiv} aktywnych ofert
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <VoivodeshipCrest name={selectedVoivData.voivodeship} className="w-8 h-9" />
              <div className="min-w-0">
                <h2 className="text-sm font-black text-slate-900 dark:text-slate-50 leading-tight">
                  Województwo {selectedVoivData.voivodeship}
                </h2>
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                  Pełna lista {selectedVoivData.totalMunicipalitiesInVoiv} gmin (z ofertami:{' '}
                  {selectedVoivData.municipalitiesWithOffersCount}, bez ofert:{' '}
                  {selectedVoivData.totalMunicipalitiesInVoiv -
                    selectedVoivData.municipalitiesWithOffersCount}
                  )
                </p>
              </div>
            </div>

            {/* LIVE PUP OFFICE MAP CARD */}
            <div className="rounded-xl overflow-hidden border border-sky-200 dark:border-cyan-500/40 bg-slate-950 shadow-sm">
              <div className="px-2.5 py-2 bg-[#0c1e38] text-white flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <MapIcon className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                  <span className="text-[10.5px] font-extrabold truncate">
                    Mapa live: {selectedVoivData.officeFocusLabel}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setOfficeMapMode('MAP')}
                    className={`px-2 py-0.5 rounded-md text-[9.5px] font-bold cursor-pointer ${
                      officeMapMode === 'MAP'
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-white/10 text-cyan-100 hover:bg-white/20'
                    }`}
                  >
                    Mapa
                  </button>
                  <button
                    type="button"
                    onClick={() => setOfficeMapMode('SATELLITE')}
                    className={`px-2 py-0.5 rounded-md text-[9.5px] font-bold cursor-pointer ${
                      officeMapMode === 'SATELLITE'
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-white/10 text-cyan-100 hover:bg-white/20'
                    }`}
                  >
                    Satelita
                  </button>
                </div>
              </div>

              <div className="relative h-[190px] w-full bg-slate-900">
                <iframe
                  key={`${selectedVoivData.officeFocusLabel}-${officeMapMode}`}
                  title={`Mapa live urzędu pracy: ${selectedVoivData.officeFocusLabel}`}
                  src={buildGoogleMapEmbedUrl(
                    selectedVoivData.officeFocusLabel,
                    selectedVoivData.expandedRow ? 14 : 11,
                    officeMapMode
                  )}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="w-full h-full border-0"
                  allowFullScreen
                />
              </div>

              <div className="px-2.5 py-1.5 bg-[#091529] flex flex-wrap items-center justify-between gap-2 text-[10px]">
                <span className="text-cyan-100/80">
                  {selectedVoivData.expandedRow
                    ? `Wybrana gmina: ${selectedVoivData.expandedRow.muni.name}`
                    : `Stolica regionu: ${selectedVoivData.voivGeo?.capital || selectedVoivData.voivodeship}`}
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={buildGoogleStreetViewUrl(selectedVoivData.officeFocusLabel)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-extrabold text-amber-300 hover:underline"
                  >
                    <Camera className="w-3 h-3" />
                    <span>Street View</span>
                  </a>
                  <a
                    href={buildGoogleMapsExternalUrl(selectedVoivData.officeFocusLabel)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-extrabold text-cyan-300 hover:underline"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>Otwórz mapę</span>
                  </a>
                </div>
              </div>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Szukaj gminy, miasta, urzędu pracy lub stanowiska..."
                className="w-full bg-slate-50 dark:bg-[#152238] border border-slate-300 dark:border-slate-700 rounded-xl pl-8 pr-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0284c7]"
              />
            </div>

            <div className="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-[#152238] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setOnlyWithOffers(false)}
                className={`py-1.5 px-2 rounded-lg text-[10.5px] font-extrabold cursor-pointer transition ${
                  !onlyWithOffers
                    ? 'bg-white dark:bg-[#0284c7] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Wszystkie gminy ({selectedVoivData.totalMunicipalitiesInVoiv})
              </button>
              <button
                type="button"
                onClick={() => setOnlyWithOffers(true)}
                className={`py-1.5 px-2 rounded-lg text-[10.5px] font-extrabold cursor-pointer transition ${
                  onlyWithOffers
                    ? 'bg-white dark:bg-[#0284c7] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Tylko z ofertami ({selectedVoivData.municipalitiesWithOffersCount})
              </button>
            </div>
          </div>

          {selectedVoivData.rows.length === 0 ? (
            <div className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-4 text-center text-xs text-slate-500 dark:text-slate-400">
              Brak gmin lub ofert pasujących do wpisanego wyszukiwania.
            </div>
          ) : (
            <div className="space-y-1.5">
              {selectedVoivData.rows.map(({ muni, offers: muniOffers }) => {
                const hasOffers = muniOffers.length > 0;
                const isExpanded =
                  expandedMunicipalityCode === muni.code ||
                  (hasOffers && Boolean(searchQuery.trim()));

                return (
                  <div
                    key={muni.code}
                    className={`bg-white dark:bg-[#1e293b] border rounded-xl overflow-hidden shadow-2xs transition ${
                      expandedMunicipalityCode === muni.code
                        ? 'border-[#0284c7] dark:border-cyan-400'
                        : 'border-slate-200 dark:border-[#283548]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedMunicipalityCode((prev) =>
                          prev === muni.code ? null : muni.code
                        )
                      }
                      aria-expanded={isExpanded}
                      className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <MapPin
                            className={`w-3.5 h-3.5 shrink-0 ${
                              hasOffers
                                ? 'text-[#0284c7] dark:text-sky-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          />
                          <span className="font-extrabold text-xs text-slate-900 dark:text-slate-50 truncate">
                            {muni.name}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 pl-5">
                          {gminaKindLabel(muni.kindCode)} &bull; TERYT {muni.code}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md tabular-nums ${
                            hasOffers
                              ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {hasOffers ? `${muniOffers.length} akt. ofert` : '0 aktywnych ofert'}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#152238]/60 p-2.5 space-y-2">
                        {!hasOffers ? (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 py-1 px-1 space-y-1">
                            <p>
                              0 aktywnych ofert z urzędów pracy (PUP) przypisanych obecnie do gminy{' '}
                              <strong>{muni.name}</strong>.
                            </p>
                            <p className="text-[10px] text-[#0284c7] dark:text-cyan-300 font-semibold">
                              Powyższa mapa live została zaktualizowana na urząd pracy właściwy dla {muni.name}.
                            </p>
                          </div>
                        ) : (
                          muniOffers.map((offer) => (
                            <article
                              key={offer.id}
                              onClick={() => {
                                setPreviewOffer(offer);
                                setPreviewTab('STREET');
                              }}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setPreviewOffer(offer);
                                  setPreviewTab('STREET');
                                }
                              }}
                              className="bg-white dark:bg-[#1e293b] hover:border-[#0284c7] dark:hover:border-cyan-400 border border-slate-200 dark:border-[#283548] rounded-xl p-2.5 space-y-1.5 cursor-pointer transition"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="font-bold text-xs text-slate-900 dark:text-slate-50 leading-snug">
                                  {offer.title}
                                </h3>
                                <span className="text-[10px] font-extrabold text-[#0284c7] dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 px-1.5 py-0.5 rounded shrink-0 tabular-nums">
                                  {offer.currency}
                                </span>
                              </div>

                              <div className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400">
                                {offer.salary_raw}
                              </div>

                              <div className="text-[10.5px] text-slate-600 dark:text-slate-300 flex items-center gap-1">
                                <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="truncate">{offer.office_name}</span>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                                <button
                                  type="button"
                                  onClick={(ev) => {
                                    ev.stopPropagation();
                                    setPreviewOffer(offer);
                                    setPreviewTab('STREET');
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-500/40 text-cyan-800 dark:text-cyan-200 font-extrabold cursor-pointer hover:bg-cyan-100 dark:hover:bg-cyan-900/60"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>Zdjęcie live miejsca pracy</span>
                                </button>

                                <a
                                  href={offer.source_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(ev) => ev.stopPropagation()}
                                  className="inline-flex items-center gap-1 font-extrabold text-[#0284c7] dark:text-sky-400 hover:underline"
                                >
                                  <span>Zobacz w CBOP</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                            </article>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* LIVE WORKPLACE PREVIEW MODAL */}
      {previewOffer && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/80 flex items-center justify-center p-3"
          role="dialog"
          aria-modal="true"
          aria-label={`Podgląd miejsca pracy: ${previewOffer.title}`}
          onClick={() => setPreviewOffer(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-cyan-400/45 bg-[#0b172a] text-white overflow-hidden shadow-2xl space-y-0"
            onClick={(ev) => ev.stopPropagation()}
          >
            <div className="px-3.5 py-2.5 bg-[#0f223d] border-b border-cyan-400/25 flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <VoivodeshipCrest name={previewOffer.voivodeship} className="w-6 h-7" />
                <div className="min-w-0">
                  <div className="text-xs font-black leading-tight truncate">
                    {previewOffer.title}
                  </div>
                  <div className="text-[10px] text-cyan-200/80 truncate">
                    {previewOffer.office_name} &bull; {previewOffer.municipality}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOffer(null)}
                aria-label="Zamknij podgląd live"
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Switch tabs: Zdjęcie Live (Ulica) / Mapa Live / Satelita */}
            <div className="grid grid-cols-3 gap-1 p-2 bg-[#081222]">
              {(
                [
                  { id: 'STREET' as const, label: 'Zdjęcie Live (Ulica)', icon: Camera },
                  { id: 'MAP' as const, label: 'Mapa Live', icon: MapIcon },
                  { id: 'SATELLITE' as const, label: 'Satelita', icon: Navigation },
                ]
              ).map((tab) => {
                const Icon = tab.icon;
                const active = previewTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPreviewTab(tab.id)}
                    className={`py-1.5 px-1.5 rounded-lg text-[10px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition ${
                      active
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-white/10 text-cyan-100 hover:bg-white/15'
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative h-[240px] w-full bg-slate-900">
              <iframe
                key={`${previewOffer.id}-${previewTab}`}
                title={`Podgląd live: ${previewOffer.title}`}
                src={buildGoogleMapEmbedUrl(
                  previewQuery,
                  previewTab === 'STREET' ? 17 : previewTab === 'SATELLITE' ? 16 : 14,
                  previewTab === 'MAP' ? 'MAP' : 'SATELLITE'
                )}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full border-0"
                allowFullScreen
              />
              {previewTab === 'STREET' && (
                <a
                  href={buildGoogleStreetViewUrl(previewQuery)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10.5px] font-black inline-flex items-center gap-1.5 shadow-lg whitespace-nowrap"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Otwórz Street View 360° (Zdjęcie live)</span>
                </a>
              )}
            </div>

            <div className="p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-black text-emerald-400">{previewOffer.salary_raw}</span>
                <span className="text-[10.5px] text-slate-300">{previewOffer.employment_type}</span>
              </div>
              <div className="text-[10.5px] text-slate-300">
                Lokalizacja: <strong className="text-white">{previewOffer.municipality}</strong>, woj.{' '}
                {previewOffer.voivodeship} &bull; {previewOffer.source_label}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <a
                  href={buildGoogleMapsExternalUrl(previewQuery)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 rounded-xl bg-white/10 hover:bg-white/20 text-cyan-200 font-extrabold text-[11px] inline-flex items-center justify-center gap-1.5"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Dojazd (Maps)</span>
                </a>
                <a
                  href={previewOffer.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-[11px] inline-flex items-center justify-center gap-1.5"
                >
                  <span>Oferta CBOP</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

