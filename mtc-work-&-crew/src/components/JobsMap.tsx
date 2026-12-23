import React, { useEffect, useMemo, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  ColorScheme,
  InfoWindow,
  Map as GoogleMap,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  BedDouble,
  Briefcase,
  Bus,
  Crosshair,
  ExternalLink,
  Footprints,
  Globe,
  MapPin,
  Minus,
  Plus,
  Search,
  Star,
  Users,
} from 'lucide-react';
import {
  AnnouncementModule,
  AppLanguage,
  COUNTRY_CENTERS,
  CourierPresence,
  GlobalCountryCode,
  JobItem,
  NormalizedAbroadOffer,
} from '../types/jobs';
import {
  GLOBAL_CATALOG_ITEMS,
  type GlobalCatalogEntry,
  type WorldCountryCode,
  type WorldPillar,
  WORLD_COUNTRY_OPTIONS,
} from '../data/globalCatalog';
import { UI_DICT, getLanguageMeta, haversineDistanceKm } from '../lib/i18n';
import { CountryFlag, type FlagCode } from './CountryFlag';

const DEFAULT_OLKUSZ_CENTER = { lat: 50.2812, lng: 19.5597 };
const POLAND_OVERVIEW_CENTER = { lat: 52.0693, lng: 19.4803 };

export type MapCountryFilter = 'ALL' | GlobalCountryCode;

interface CityPreset {
  name: string;
  countryCode: Exclude<WorldCountryCode, 'ALL'>;
  lat: number;
  lng: number;
  zoom: number;
}

const CITY_PRESETS: CityPreset[] = [
  { name: 'Olkusz', countryCode: 'PL', lat: 50.2812, lng: 19.5597, zoom: 13 },
  { name: 'Kraków', countryCode: 'PL', lat: 50.0647, lng: 19.945, zoom: 12 },
  { name: 'Katowice', countryCode: 'PL', lat: 50.2649, lng: 19.0238, zoom: 12 },
  { name: 'Warszawa', countryCode: 'PL', lat: 52.2297, lng: 21.0122, zoom: 11 },
  { name: 'Wrocław', countryCode: 'PL', lat: 51.1079, lng: 17.0385, zoom: 12 },
  { name: 'Gdańsk', countryCode: 'PL', lat: 54.352, lng: 18.6466, zoom: 12 },
  { name: 'Poznań', countryCode: 'PL', lat: 52.4064, lng: 16.9252, zoom: 12 },
  { name: 'Łódź', countryCode: 'PL', lat: 51.7592, lng: 19.456, zoom: 12 },
  { name: 'Bukowno', countryCode: 'PL', lat: 50.2683, lng: 19.4614, zoom: 13 },
  { name: 'Wolbrom', countryCode: 'PL', lat: 50.3822, lng: 19.7597, zoom: 13 },
  { name: 'Berlin', countryCode: 'DE', lat: 52.52, lng: 13.405, zoom: 12 },
  { name: 'Madryt', countryCode: 'ES', lat: 40.4168, lng: -3.7038, zoom: 12 },
  { name: 'Paryż', countryCode: 'FR', lat: 48.8566, lng: 2.3522, zoom: 12 },
  { name: 'Amsterdam', countryCode: 'NL', lat: 52.3676, lng: 4.9041, zoom: 12 },
  { name: 'Londyn', countryCode: 'GB', lat: 51.5074, lng: -0.1278, zoom: 11 },
  { name: 'Sztokholm', countryCode: 'SE', lat: 59.3293, lng: 18.0686, zoom: 12 },
  { name: 'Oslo', countryCode: 'NO', lat: 59.9139, lng: 10.7522, zoom: 12 },
  { name: 'Nowy Jork', countryCode: 'US', lat: 40.7128, lng: -74.006, zoom: 11 },
  { name: 'Tokio', countryCode: 'JP', lat: 35.6895, lng: 139.6917, zoom: 11 },
];

interface JobsMapProps {
  jobs: JobItem[];
  abroadOffers: NormalizedAbroadOffer[];
  activeModule: AnnouncementModule;
  activePillar?: WorldPillar;
  catalogItems?: GlobalCatalogEntry[];
  language: AppLanguage;
  theme: 'light' | 'dark';
  selectedJobId: string | null;
  focusedAbroadOfferId?: string | null;
  userLocation: { lat: number; lng: number } | null;
  recenterTrigger: number;
  worldCountryFocus?: WorldCountryCode;
  onChangeModule: (mod: AnnouncementModule) => void;
  onChangePillar?: (pillar: WorldPillar) => void;
  onPinClick: (job: JobItem) => void;
  onSelectAbroadOffer?: (offer: NormalizedAbroadOffer) => void;
  onOpenCatalogChat?: (item: GlobalCatalogEntry) => void;
  onClearSelection: () => void;
  onOpenChat: (job: JobItem) => void;
  onCenterLocal: () => void;
  onCitySelected?: (city: CityPreset) => void;
  isLiveGps?: boolean;
  onToggleLiveGps?: () => void;
  liveCouriers?: CourierPresence[];
  isCourierAvailable?: boolean;
  onToggleCourierAvailability?: () => void;
  initialFocus?: {
    lat: number;
    lng: number;
    zoom?: number;
    streetView?: boolean;
    label?: string;
  } | null;
}

interface UnifiedPin {
  id: string;
  kind: 'LOCAL_JOB' | 'WORKER' | 'ABROAD_JOB' | 'STAY' | 'TRANSIT';
  courier?: CourierPresence;
  lat: number;
  lng: number;
  countryCode: FlagCode;
  badgeText: string;
  title: string;
  locationText: string;
  priceText: string;
  subtitle: string;
  isTopOffer: boolean;
  sourceUrl?: string;
  job?: JobItem;
  abroadOffer?: NormalizedAbroadOffer;
  catalogItem?: GlobalCatalogEntry;
  distanceKm?: number;
}

function getDisplayOffset(
  baseLat: number,
  baseLng: number,
  index: number,
  totalAtSpot: number
): { lat: number; lng: number } {
  if (totalAtSpot <= 1) return { lat: baseLat, lng: baseLng };
  const angle = (index / totalAtSpot) * 2 * Math.PI;
  const radius = 0.04 + Math.floor(index / 8) * 0.04;
  return {
    lat: baseLat + Math.sin(angle) * radius * 0.65,
    lng: baseLng + Math.cos(angle) * radius,
  };
}

interface PinMarkerProps {
  pin: UnifiedPin;
  language: AppLanguage;
  isSelected: boolean;
  onSelect: (pin: UnifiedPin) => void;
  onClose: () => void;
  onOpenChat: (job: JobItem) => void;
  onAskAbroad?: (offer: NormalizedAbroadOffer) => void;
  onOpenCatalogChat?: (item: GlobalCatalogEntry) => void;
}

const PinMarker: React.FC<PinMarkerProps> = ({
  pin,
  language,
  isSelected,
  onSelect,
  onClose,
  onOpenChat,
  onAskAbroad,
  onOpenCatalogChat,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const t = UI_DICT[language];

  const pillClasses = isSelected
    ? 'bg-cyan-300 text-slate-950 border-white ring-2 ring-cyan-200 scale-110 shadow-[0_0_18px_rgba(34,211,238,0.8)]'
    : pin.isTopOffer
      ? 'bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-slate-950 border-white shadow-[0_0_14px_rgba(251,191,36,0.75)]'
      : pin.kind === 'STAY'
        ? 'bg-[#083344] text-cyan-100 border-cyan-300'
        : pin.kind === 'TRANSIT'
          ? 'bg-[#2e1065] text-violet-100 border-violet-300'
          : pin.kind === 'WORKER'
            ? 'bg-[#065f46] text-emerald-50 border-emerald-300'
            : 'bg-[#0c4a6e] text-white border-sky-200';

  const caretClass = isSelected
    ? 'border-t-cyan-300'
    : pin.isTopOffer
      ? 'border-t-amber-400'
      : pin.kind === 'STAY'
        ? 'border-t-cyan-300'
        : pin.kind === 'TRANSIT'
          ? 'border-t-violet-300'
          : pin.kind === 'WORKER'
            ? 'border-t-[#065f46]'
            : 'border-t-[#0c4a6e]';

  const kindLabel =
    pin.kind === 'STAY'
      ? 'Tani nocleg'
      : pin.kind === 'TRANSIT'
        ? 'Komunikacja / Przejazd'
        : pin.kind === 'WORKER'
          ? pin.courier ? 'Kurier dostępny teraz' : t.mapWorkerPinLabel
          : pin.kind === 'ABROAD_JOB'
            ? t.mapForeignPinLabel
            : pin.isTopOffer
              ? 'Najlepsze ogłoszenie'
              : t.mapLocalJobPinLabel;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: pin.lat, lng: pin.lng }}
        title={`${pin.title} — ${pin.locationText}`}
        onClick={() => onSelect(pin)}
      >
        <div className="flex flex-col items-center cursor-pointer transition-transform hover:scale-110">
          <div
            className={`px-2 py-0.5 rounded-full text-[10px] font-black shadow-lg border tabular-nums whitespace-nowrap flex items-center gap-1 ${pillClasses}`}
          >
            {pin.isTopOffer && <Star className="w-2.5 h-2.5 fill-slate-950 text-slate-950 shrink-0" />}
            <CountryFlag code={pin.countryCode} className="w-3.5 h-2.5" />
            <span>{pin.badgeText}</span>
          </div>
          <div
            className={`w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px] -mt-[1px] ${caretClass}`}
          />
        </div>
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onClose}>
          <div className="space-y-1.5 text-slate-900 pr-1">
            <div className="text-[10px] font-extrabold text-sky-700 flex items-center gap-1">
              {pin.isTopOffer && <Star className="w-3 h-3 fill-amber-400 text-amber-500" />}
              <span>{kindLabel}</span>
            </div>
            <div className="text-xs font-extrabold leading-snug">{pin.title}</div>
            <div className="text-[11px] text-slate-600">
              {pin.locationText} · <span className="font-black text-emerald-700">{pin.priceText}</span>
            </div>
            <div className="text-[10.5px] text-slate-600 flex items-center justify-between gap-2">
              <span className="truncate">{pin.subtitle}</span>
              {typeof pin.distanceKm === 'number' && Number.isFinite(pin.distanceKm) && (
                <span className="font-bold text-sky-700 whitespace-nowrap tabular-nums">
                  {pin.distanceKm < 10 ? pin.distanceKm.toFixed(1) : Math.round(pin.distanceKm)} km
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 pt-1">
              {pin.job && (
                <button
                  type="button"
                  onClick={() => onOpenChat(pin.job!)}
                  className="flex-1 bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-[10.5px] py-1.5 px-2.5 rounded-full cursor-pointer"
                >
                  Czat / Szczegóły
                </button>
              )}
              {pin.catalogItem && onOpenCatalogChat && (
                <button
                  type="button"
                  onClick={() => onOpenCatalogChat(pin.catalogItem!)}
                  className="flex-1 bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-extrabold text-[10.5px] py-1.5 px-2.5 rounded-full cursor-pointer"
                >
                  Czat / Rezerwuj
                </button>
              )}
              {pin.abroadOffer && onAskAbroad && (
                <button
                  type="button"
                  onClick={() => onAskAbroad(pin.abroadOffer!)}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10.5px] py-1.5 px-2 rounded-full cursor-pointer"
                >
                  {t.abroadAskTrip}
                </button>
              )}
              {pin.sourceUrl && (
                <a
                  href={pin.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[10px] py-1.5 px-2 rounded-full"
                >
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

interface MapCameraControllerProps {
  selectedPin: UnifiedPin | null;
  userLocation: { lat: number; lng: number } | null;
  recenterTrigger: number;
  countryFilter: WorldCountryCode;
  zoomStepSeq: { seq: number; delta: number };
  cityTarget: CityPreset | null;
}

const MapCameraController: React.FC<MapCameraControllerProps> = ({
  selectedPin,
  userLocation,
  recenterTrigger,
  countryFilter,
  zoomStepSeq,
  cityTarget,
}) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !selectedPin) return;
    map.panTo({ lat: selectedPin.lat, lng: selectedPin.lng });
    const z = map.getZoom();
    if (typeof z === 'number' && z < 11) {
      map.setZoom(12);
    }
  }, [map, selectedPin]);

  useEffect(() => {
    if (!map || !cityTarget) return;
    map.panTo({ lat: cityTarget.lat, lng: cityTarget.lng });
    map.setZoom(cityTarget.zoom);
  }, [map, cityTarget]);

  useEffect(() => {
    if (!map || recenterTrigger === 0) return;
    map.panTo(userLocation ?? DEFAULT_OLKUSZ_CENTER);
    map.setZoom(userLocation ? 12 : 11);
  }, [map, recenterTrigger, userLocation]);

  useEffect(() => {
    if (!map || zoomStepSeq.seq === 0) return;
    const z = map.getZoom() ?? 6;
    map.setZoom(Math.max(2, Math.min(19, z + zoomStepSeq.delta)));
  }, [map, zoomStepSeq]);

  useEffect(() => {
    if (!map) return;
    if (countryFilter === 'ALL') {
      map.panTo(POLAND_OVERVIEW_CENTER);
      map.setZoom(6);
      return;
    }
    const found = WORLD_COUNTRY_OPTIONS.find((c) => c.code === countryFilter);
    if (found) {
      map.panTo({ lat: found.lat, lng: found.lng });
      map.setZoom(countryFilter === 'PL' ? 7 : 6);
    }
  }, [map, countryFilter]);

  return null;
};

const StreetFocusController: React.FC<{
  focus?: {
    lat: number;
    lng: number;
    zoom?: number;
    streetView?: boolean;
  } | null;
  streetViewToggleSeq: number;
  fallbackCenter: { lat: number; lng: number };
}> = ({ focus, streetViewToggleSeq, fallbackCenter }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !focus) return;
    const pos = { lat: focus.lat, lng: focus.lng };
    map.panTo(pos);
    map.setZoom(focus.zoom ?? 14);
    if (typeof map.setTilt === 'function') map.setTilt(45);
    if (focus.streetView && typeof map.getStreetView === 'function') {
      const sv = map.getStreetView();
      sv.setPosition(pos);
      sv.setPov({ heading: 15, pitch: 0 });
      sv.setVisible(true);
    }
  }, [map, focus]);

  useEffect(() => {
    if (!map || streetViewToggleSeq === 0 || typeof map.getStreetView !== 'function') return;
    const sv = map.getStreetView();
    if (!sv.getVisible()) {
      const target = focus ? { lat: focus.lat, lng: focus.lng } : fallbackCenter;
      sv.setPosition(target);
      sv.setPov({ heading: 0, pitch: 0 });
      sv.setVisible(true);
    } else {
      sv.setVisible(false);
    }
  }, [map, streetViewToggleSeq, focus, fallbackCenter]);

  return null;
};

const MapLoadStatusOverlay: React.FC<{ language: AppLanguage }> = ({ language }) => {
  const status = useApiLoadingStatus();
  const t = UI_DICT[language];

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="absolute inset-0 z-10 bg-[#07152b]/95 flex flex-col items-center justify-center p-4 text-center space-y-1 text-cyan-100">
        <MapPin className="w-5 h-5 text-amber-400" />
        <p className="text-xs font-bold text-white">{t.mapLoadErrorTitle}</p>
        <p className="text-[11px] text-cyan-200/80">{t.mapLoadErrorBody}</p>
      </div>
    );
  }
  return null;
};

export const JobsMap: React.FC<JobsMapProps> = ({
  jobs,
  abroadOffers,
  activeModule,
  activePillar = 'ZLECENIA',
  catalogItems = GLOBAL_CATALOG_ITEMS,
  language,
  theme,
  selectedJobId,
  focusedAbroadOfferId,
  userLocation,
  recenterTrigger,
  worldCountryFocus = 'PL',
  onChangeModule,
  onChangePillar,
  onPinClick,
  onSelectAbroadOffer,
  onOpenCatalogChat,
  onClearSelection,
  onOpenChat,
  onCenterLocal,
  onCitySelected,
  isLiveGps = false,
  onToggleLiveGps,
  liveCouriers = [],
  isCourierAvailable = false,
  onToggleCourierAvailability,
  initialFocus = null,
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const [mapLoadError, setMapLoadError] = useState(false);
  const [countryFilter, setCountryFilter] = useState<WorldCountryCode>(worldCountryFocus);
  const [selectedAbroadPinId, setSelectedAbroadPinId] = useState<string | null>(null);
  const [streetViewToggleSeq, setStreetViewToggleSeq] = useState(0);
  const [zoomStepSeq, setZoomStepSeq] = useState<{ seq: number; delta: number }>({ seq: 0, delta: 0 });
  const [cityQuery, setCityQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<CityPreset | null>(null);
  const langMeta = getLanguageMeta(language);
  const t = UI_DICT[language];

  useEffect(() => {
    setCountryFilter(worldCountryFocus);
  }, [worldCountryFocus]);

  useEffect(() => {
    if (focusedAbroadOfferId) {
      setSelectedAbroadPinId(focusedAbroadOfferId);
      const target = abroadOffers.find((o) => o.id === focusedAbroadOfferId);
      if (target) setCountryFilter(target.country_code);
    }
  }, [focusedAbroadOfferId, abroadOffers]);

  const pins = useMemo<UnifiedPin[]>(() => {
    const raw: UnifiedPin[] = [];

    if (activePillar === 'ZLECENIA') {
      if (activeModule === 'SZUKAM_ZAJECIA') {
        for (const courier of liveCouriers) {
          if (countryFilter !== 'ALL' && countryFilter !== 'PL') continue;
          const distance = userLocation
            ? haversineDistanceKm(userLocation, { lat: courier.lat, lng: courier.lng })
            : undefined;
          if (typeof distance === 'number' && distance > 25) continue;
          raw.push({
            id: `live-courier-${courier.uid}`,
            kind: 'WORKER',
            lat: courier.lat,
            lng: courier.lng,
            countryCode: 'PL',
            badgeText: 'WOLNY',
            title: 'Kurier dostępny teraz',
            locationText: courier.city,
            priceText: 'Dostępny w pobliżu',
            subtitle: 'Udostępniona przybliżona lokalizacja',
            isTopOffer: false,
            courier,
            distanceKm: distance,
          });
        }
      }
      const activeJobs = jobs.filter((j) =>
        activeModule === 'SZUKAM_ZAJECIA'
          ? j.moduleType === 'SZUKAM_ZAJECIA'
          : j.moduleType === 'DAM_PRACE'
      );
      activeJobs.forEach((job, idx) => {
        const rawWorld = (job as JobItem & { worldCountry?: Exclude<WorldCountryCode, 'ALL'> }).worldCountry;
        const jobCountry: FlagCode = rawWorld || job.countryCode || 'PL';
        if (countryFilter !== 'ALL' && countryFilter !== jobCountry) return;
        const dist = userLocation
          ? haversineDistanceKm(userLocation, { lat: job.lat, lng: job.lng })
          : undefined;
        raw.push({
          id: job.id,
          kind: job.moduleType === 'SZUKAM_ZAJECIA' ? 'WORKER' : 'LOCAL_JOB',
          lat: job.lat,
          lng: job.lng,
          countryCode: jobCountry,
          badgeText: job.priceLabel.split('/')[0].trim(),
          title: job.title,
          locationText: job.city,
          priceText: job.priceLabel,
          subtitle: job.counterpartyName,
          isTopOffer: idx < 2 || job.baseAmountPln >= 240,
          job,
          distanceKm: dist,
        });
      });

      if (activeModule === 'DAM_PRACE') {
        for (const offer of abroadOffers) {
          if (!offer.is_active) continue;
          if (countryFilter !== 'ALL' && countryFilter !== offer.country_code) continue;
          const center = COUNTRY_CENTERS[offer.country_code];
          const lat = typeof offer.lat === 'number' ? offer.lat : center.lat;
          const lng = typeof offer.lng === 'number' ? offer.lng : center.lng;
          raw.push({
            id: offer.id,
            kind: 'ABROAD_JOB',
            lat,
            lng,
            countryCode: offer.country_code,
            badgeText: `${offer.country_code} ${offer.currency}`,
            title: offer.title,
            locationText: `${offer.location} (${offer.country_code})`,
            priceText: offer.salary_raw,
            subtitle: offer.source_label,
            isTopOffer: false,
            sourceUrl: offer.source_url,
            abroadOffer: offer,
          });
        }
      }
    } else {
      catalogItems
        .filter((item) => item.pillar === activePillar)
        .filter((item) => countryFilter === 'ALL' || item.countryCode === countryFilter)
        .forEach((item) => {
          raw.push({
            id: item.id,
            kind: activePillar === 'NOCLEGI' ? 'STAY' : 'TRANSIT',
            lat: item.lat,
            lng: item.lng,
            countryCode: item.countryCode,
            badgeText: item.priceLabel.split('/')[0].trim(),
            title: item.title,
            locationText: item.city,
            priceText: item.priceLabel,
            subtitle: item.hostName,
            isTopOffer: item.rating >= 4.85,
            catalogItem: item,
          });
        });
    }

    const buckets = new Map<string, UnifiedPin[]>();
    for (const p of raw) {
      const key = `${p.lat.toFixed(2)},${p.lng.toFixed(2)}`;
      const arr = buckets.get(key) ?? [];
      arr.push(p);
      buckets.set(key, arr);
    }

    const spread: UnifiedPin[] = [];
    for (const group of buckets.values()) {
      group.forEach((pin, idx) => {
        // Never offset live courier coordinates: the marker must stay at the shared approximate position.
        if (pin.courier) {
          spread.push(pin);
          return;
        }
        const pos = getDisplayOffset(pin.lat, pin.lng, idx, group.length);
        spread.push({ ...pin, lat: pos.lat, lng: pos.lng });
      });
    }
    return spread;
  }, [jobs, abroadOffers, activeModule, activePillar, catalogItems, liveCouriers, userLocation, countryFilter]);

  const matchingCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    const base =
      countryFilter === 'ALL'
        ? CITY_PRESETS
        : CITY_PRESETS.filter((c) => c.countryCode === countryFilter || (q.length > 0 && c.name.toLowerCase().includes(q)));
    if (!q) return base;
    return CITY_PRESETS.filter((c) => c.name.toLowerCase().includes(q));
  }, [cityQuery, countryFilter]);

  const bestOffersForView = useMemo(
    () =>
      [...pins]
        .sort((a, b) => Number(b.isTopOffer) - Number(a.isTopOffer))
        .slice(0, 4),
    [pins]
  );

  const activePinId = selectedAbroadPinId || selectedJobId;
  const selectedPin = pins.find((p) => p.id === activePinId) ?? null;

  const handleSelectPin = (pin: UnifiedPin) => {
    if (pin.job) {
      setSelectedAbroadPinId(null);
      onPinClick(pin.job);
    } else if (pin.abroadOffer) {
      onClearSelection();
      setSelectedAbroadPinId(pin.id);
    } else if (pin.catalogItem || pin.courier) {
      setSelectedAbroadPinId(pin.id);
    }
  };

  const handleCloseInfo = () => {
    setSelectedAbroadPinId(null);
    onClearSelection();
  };

  const handleSelectCity = (city: CityPreset) => {
    setSelectedCity(city);
    setCountryFilter(city.countryCode);
    setCityQuery(city.name);
    onCitySelected?.(city);
  };

  const focusCoords = selectedCity
    ? { lat: selectedCity.lat, lng: selectedCity.lng }
    : initialFocus
      ? { lat: initialFocus.lat, lng: initialFocus.lng }
      : userLocation ?? DEFAULT_OLKUSZ_CENTER;

  return (
    <section aria-label="Interaktywna mapa Google Maps i wyszukiwarka miast" className="space-y-2.5">
      {/* Compact Pillar & Mode Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-cyan-400/35 bg-white dark:bg-[#0a1830]/92 p-2 space-y-2 shadow-sm">
        {onChangePillar && (
          <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-[#061022] p-1 rounded-full">
            {(
              [
                { id: 'ZLECENIA' as WorldPillar, label: 'Zlecenia', icon: Briefcase },
                { id: 'NOCLEGI' as WorldPillar, label: 'Noclegi', icon: BedDouble },
                { id: 'KOMUNIKACJA' as WorldPillar, label: 'Komunikacja', icon: Bus },
              ]
            ).map((item) => {
              const Icon = item.icon;
              const active = activePillar === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangePillar(item.id)}
                  className={`py-1.5 px-2 rounded-full text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition ${
                    active
                      ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.5)]'
                      : 'text-slate-600 dark:text-cyan-100/80 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {activePillar === 'ZLECENIA' && (
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedAbroadPinId(null);
                onChangeModule('DAM_PRACE');
              }}
              className={`py-1 px-2 rounded-full text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition ${
                activeModule === 'DAM_PRACE'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-100 dark:bg-white/8 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Briefcase className="w-3 h-3" />
              <span>Zlecenia pracy</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedAbroadPinId(null);
                onChangeModule('SZUKAM_ZAJECIA');
              }}
              className={`py-1 px-2 rounded-full text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition ${
                activeModule === 'SZUKAM_ZAJECIA'
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-slate-100 dark:bg-white/8 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Users className="w-3 h-3" />
              <span>Szukam zajęcia</span>
            </button>
          </div>
        )}
      </div>

      {/* Google Live Maps Viewport */}
      <div className="relative h-[380px] sm:h-[410px] rounded-[26px] overflow-hidden border border-cyan-300/50 bg-[#051024] select-none shadow-[0_0_32px_rgba(34,211,238,0.22)]">
        {apiKey && !mapLoadError ? (
          <APIProvider
            key={langMeta.googleLang}
            apiKey={apiKey}
            libraries={['marker']}
            language={langMeta.googleLang}
            region={langMeta.googleRegion}
            onError={() => setMapLoadError(true)}
          >
            <GoogleMap
              mapId="DEMO_MAP_ID"
              colorScheme={theme === 'dark' ? ColorScheme.DARK : ColorScheme.LIGHT}
              defaultCenter={initialFocus ? { lat: initialFocus.lat, lng: initialFocus.lng } : POLAND_OVERVIEW_CENTER}
              defaultZoom={initialFocus?.zoom ?? (countryFilter === 'PL' ? 7 : 6)}
              gestureHandling="greedy"
              mapTypeControl={true}
              mapTypeId="hybrid"
              streetViewControl={true}
              fullscreenControl={false}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
              onClick={handleCloseInfo}
            >
              <MapCameraController
                selectedPin={selectedPin}
                userLocation={userLocation}
                recenterTrigger={recenterTrigger}
                countryFilter={countryFilter}
                zoomStepSeq={zoomStepSeq}
                cityTarget={selectedCity}
              />
              <StreetFocusController
                focus={initialFocus}
                streetViewToggleSeq={streetViewToggleSeq}
                fallbackCenter={focusCoords}
              />

              {pins.map((pin) => (
                <PinMarker
                  key={pin.id}
                  pin={pin}
                  language={language}
                  isSelected={activePinId === pin.id}
                  onSelect={handleSelectPin}
                  onClose={handleCloseInfo}
                  onOpenChat={onOpenChat}
                  onAskAbroad={onSelectAbroadOffer}
                  onOpenCatalogChat={onOpenCatalogChat}
                />
              ))}

              {userLocation && (
                <AdvancedMarker position={userLocation} title="GPS">
                  <div className="w-3.5 h-3.5 rounded-full bg-[#1A73E8] border-2 border-white shadow-md ring-4 ring-blue-500/30" />
                </AdvancedMarker>
              )}
            </GoogleMap>
            <MapLoadStatusOverlay language={language} />
          </APIProvider>
        ) : (
          /* Stylized interactive fallback highlighting Poland/city best offers + real Street View link */
          <div className="w-full h-full flex flex-col justify-between p-4 bg-gradient-to-b from-[#071934] via-[#061327] to-[#040c1a] text-cyan-100">
            <div className="flex items-center justify-between gap-2 pt-8">
              <div>
                <div className="text-xs font-black text-white flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-cyan-400" />
                  <span>
                    {selectedCity
                      ? `Widok miasta: ${selectedCity.name}`
                      : 'Polska i Świat — Najlepsze znaczniki'}
                  </span>
                </div>
                <p className="text-[10.5px] text-cyan-200/80 mt-0.5">
                  Otwórz podgląd Google Maps / Street View lub wybierz najlepsze ogłoszenie poniżej.
                </p>
              </div>
              <a
                href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${focusCoords.lat},${focusCoords.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950 font-black text-[10.5px] inline-flex items-center gap-1 shrink-0 shadow-[0_0_16px_rgba(34,211,238,0.4)]"
              >
                <Footprints className="w-3.5 h-3.5" />
                <span>Street View</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 my-auto py-2">
              {bestOffersForView.map((pin) => (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => handleSelectPin(pin)}
                  className="text-left p-2.5 rounded-2xl bg-[#0e2344]/90 hover:bg-[#15315c] border border-cyan-300/35 transition cursor-pointer space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-300">
                      {pin.isTopOffer && <Star className="w-3 h-3 fill-amber-300" />}
                      <CountryFlag code={pin.countryCode} className="w-3.5 h-2.5" />
                      <span>{pin.locationText}</span>
                    </span>
                    <span className="text-[10.5px] font-black text-cyan-200 tabular-nums">
                      {pin.badgeText}
                    </span>
                  </div>
                  <div className="text-[11px] font-bold text-white truncate">{pin.title}</div>
                </button>
              ))}
            </div>

            <div className="text-[10px] text-cyan-200/70 flex items-center justify-between">
              <span>{t.mapMissingKeyBody}</span>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedCity?.name || 'Olkusz Polska')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-300 font-bold underline whitespace-nowrap ml-2"
              >
                Otwórz w Google Maps
              </a>
            </div>
          </div>
        )}

        {/* Top-Left Quick Controls */}
        <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5 flex-wrap max-w-[82%]">
          <button
            type="button"
            onClick={() => {
              setSelectedCity(null);
              setCountryFilter('PL');
              onCenterLocal();
            }}
            className="bg-[#091a34]/92 hover:bg-[#122e56] text-white border border-cyan-300/45 rounded-full px-2.5 py-1 text-[10px] font-extrabold inline-flex items-center gap-1 shadow-md cursor-pointer"
          >
            <Crosshair className="w-3 h-3 text-cyan-300" />
            <span>Polska / GPS</span>
          </button>

          {apiKey && !mapLoadError && (
            <button
              type="button"
              onClick={() => setStreetViewToggleSeq((n) => n + 1)}
              className="rounded-full px-2.5 py-1 text-[10px] font-black border shadow-md inline-flex items-center gap-1 cursor-pointer bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 border-white/80"
            >
              <Footprints className="w-3 h-3" />
              <span>Spacer</span>
            </button>
          )}

          {activeModule === 'SZUKAM_ZAJECIA' && onToggleCourierAvailability && (
            <button
              type="button"
              onClick={onToggleCourierAvailability}
              className={`rounded-full px-2.5 py-1 text-[9.5px] font-black border shadow-md inline-flex items-center gap-1 cursor-pointer ${isCourierAvailable ? 'bg-emerald-300 text-slate-950 border-white' : 'bg-[#091a34]/90 text-emerald-200 border-emerald-300/45'}`}
              aria-pressed={isCourierAvailable}
              title="Dobrowolnie pokaż przybliżoną lokalizację jako dostępny kurier"
            >
              <span>{isCourierAvailable ? 'JESTEM WOLNY' : 'DOSTĘPNY KURIER'}</span>
            </button>
          )}

          {onToggleLiveGps && (
            <button
              type="button"
              onClick={onToggleLiveGps}
              className={`rounded-full px-2 py-1 text-[9.5px] font-black border shadow-md inline-flex items-center gap-1 cursor-pointer ${
                isLiveGps
                  ? 'bg-emerald-400 text-slate-950 border-white'
                  : 'bg-[#091a34]/90 text-cyan-200 border-cyan-300/35'
              }`}
            >
              <span>LIVE</span>
            </button>
          )}
        </div>

        {/* Right-Edge Crisp Zoom Controls matching Globe */}
        {apiKey && !mapLoadError && (
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 flex flex-col rounded-2xl bg-[#0b1f3d]/90 border border-cyan-200/45 overflow-hidden shadow-lg">
            <button
              type="button"
              onClick={() => setZoomStepSeq((s) => ({ seq: s.seq + 1, delta: 2 }))}
              aria-label="Przybliż mapę Google"
              className="w-9 h-9 flex items-center justify-center text-white hover:bg-cyan-400/25 cursor-pointer border-b border-cyan-200/20"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoomStepSeq((s) => ({ seq: s.seq + 1, delta: -2 }))}
              aria-label="Oddal mapę Google"
              className="w-9 h-9 flex items-center justify-center text-white hover:bg-cyan-400/25 cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Top-Right Legend / Pin Counter */}
        <div className="absolute top-2.5 right-2.5 z-20 bg-[#091a34]/90 text-amber-300 border border-amber-300/45 rounded-full px-2.5 py-0.5 text-[10px] font-black inline-flex items-center gap-1 tabular-nums">
          <Star className="w-2.5 h-2.5 fill-amber-300" />
          <span>{pins.length}</span>
        </div>
      </div>

      {/* WYSZUKIWARKA MIAST directly beneath Google Maps (explicit user request!) */}
      <div className="rounded-2xl border border-slate-200 dark:border-cyan-400/35 bg-white dark:bg-[#0d1c36]/92 p-3 space-y-2 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[11.5px] font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-300" />
            <span>Wyszukiwarka miast</span>
          </div>
          {selectedCity && (
            <button
              type="button"
              onClick={() => {
                setSelectedCity(null);
                setCityQuery('');
                setCountryFilter('ALL');
              }}
              className="text-[10.5px] font-bold text-cyan-600 dark:text-cyan-300 hover:underline cursor-pointer"
            >
              Pokaż wszystkie
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 dark:text-cyan-300/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={cityQuery}
            onChange={(e) => setCityQuery(e.target.value)}
            placeholder="Wpisz miasto (np. Olkusz, Kraków, Warszawa, Berlin, Madryt)..."
            className="w-full rounded-xl bg-slate-50 dark:bg-[#061124] border border-slate-300 dark:border-cyan-400/30 pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-400 focus:outline-none focus:border-cyan-400"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {matchingCities.map((city) => {
            const active = selectedCity?.name === city.name;
            return (
              <button
                key={`${city.countryCode}-${city.name}`}
                type="button"
                onClick={() => handleSelectCity(city)}
                className={`px-2.5 py-1 rounded-full border text-[10.5px] font-bold whitespace-nowrap inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition ${
                  active
                    ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 border-white shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                    : 'bg-slate-100 dark:bg-[#13294d] text-slate-700 dark:text-cyan-100 border-slate-200 dark:border-cyan-400/25 hover:border-cyan-300'
                }`}
              >
                <CountryFlag code={city.countryCode} className="w-3.5 h-2.5" />
                <span>{city.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
