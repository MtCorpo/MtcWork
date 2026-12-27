import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  BedDouble, Briefcase, Bus, Compass, Crosshair, Gamepad2, ListOrdered,
  MapPin, Minus, Navigation, Plus, Search, Users, X,
} from 'lucide-react';
import type { AnnouncementModule, JobItem } from '../types/jobs';
import type { GlobalCatalogEntry, WorldPillar } from '../data/globalCatalog';
import pinsData from '../data/mtcPins.json';
import { LiveTranslator } from './LiveTranslator';

/**
 * Czysta mapka MTC Work (MVP): Leaflet + OpenStreetMap, bez klucza Google.
 * Wyszukiwarka i kategorie NAD mapką, kafelki Dam pracę / Szukam po lewej
 * POZA mapką. Na mapie tylko pineski i atrybucja OSM.
 * Pineski stałe: 50 hubów + 150 lokali MK Express + 192 stolice
 * (statusy: planowane / rekrutacja przed ekspansją — nie istniejące miejsca pracy).
 * Tryb gry: chowa UI, pokazuje pasek menu gry, ogłoszenia w okolicy i GPS A→B
 * (trasa OSRM demo, awaryjnie linia prosta).
 */

export type MapCategory = 'ZLECENIA' | 'NOCLEGI' | 'TRANSPORT' | 'ZWIEDZANIE';

interface MtcPin {
  id: string; typ: string; nazwa: string; miasto: string; kraj: string;
  lat: number; lng: number; role_poszukiwane: string[]; status: string;
  tytul_ogloszenia: string;
}
const MTC_PINS = pinsData as MtcPin[];

const CATEGORIES: Array<{ id: MapCategory; label: string; icon: React.ReactNode }> = [
  { id: 'ZLECENIA', label: 'Zlecenia', icon: <Briefcase className="h-3.5 w-3.5" /> },
  { id: 'NOCLEGI', label: 'Noclegi', icon: <BedDouble className="h-3.5 w-3.5" /> },
  { id: 'TRANSPORT', label: 'Transport', icon: <Bus className="h-3.5 w-3.5" /> },
  { id: 'ZWIEDZANIE', label: 'Zwiedzanie', icon: <Compass className="h-3.5 w-3.5" /> },
];

const PIN_COLORS: Record<string, string> = { hub: '#f59e0b', lokal: '#22d3ee', stolica: '#a78bfa' };

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}
function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371, dLat = ((b.lat - a.lat) * Math.PI) / 180, dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

interface Props {
  jobs: JobItem[];
  catalogItems: GlobalCatalogEntry[];
  activeModule: AnnouncementModule;
  onChangeModule: (mod: AnnouncementModule) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onChangePillar: (pillar: WorldPillar) => void;
  userLocation: { lat: number; lng: number } | null;
  onCenterLocal: () => void;
  onPinClick: (job: JobItem) => void;
  onOpenGlobe: () => void;
}

export const MtcCleanMap: React.FC<Props> = ({
  jobs, catalogItems, activeModule, onChangeModule, searchQuery, onSearchChange,
  onChangePillar, userLocation, onCenterLocal, onPinClick, onOpenGlobe,
}) => {
  const [category, setCategory] = useState<MapCategory>('ZLECENIA');
  const [gameMode, setGameMode] = useState(false);
  const [gamePanel, setGamePanel] = useState<'NONE' | 'NEARBY' | 'GPS' | 'CHAT'>('NONE');
  const [selectedPin, setSelectedPin] = useState<MtcPin | null>(null);
  const [routeInfo, setRouteInfo] = useState<string | null>(null);
  const [pickMode, setPickMode] = useState<'A' | 'B' | null>(null);
  const [pointA, setPointA] = useState<{ lat: number; lng: number } | null>(null);
  const [pointB, setPointB] = useState<{ lat: number; lng: number; label?: string } | null>(null);

  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const pickModeRef = useRef<'A' | 'B' | null>(null);
  pickModeRef.current = pickMode;

  const query = searchQuery.trim().toLowerCase();
  const visiblePins = useMemo(() => {
    let pins = MTC_PINS;
    if (category === 'ZWIEDZANIE') pins = pins.filter((p) => p.typ === 'stolica');
    else if (category !== 'ZLECENIA') pins = [];
    if (query) pins = pins.filter((p) => `${p.miasto} ${p.kraj} ${p.nazwa}`.toLowerCase().includes(query));
    return pins;
  }, [category, query]);

  const visibleCatalog = useMemo(() => {
    if (category === 'NOCLEGI') return catalogItems.filter((c) => c.pillar === 'NOCLEGI');
    if (category === 'TRANSPORT') return catalogItems.filter((c) => c.pillar === 'KOMUNIKACJA');
    return [];
  }, [category, catalogItems]);

  const nearby = useMemo(() => {
    const origin = userLocation || { lat: 52.0693, lng: 19.4803 };
    return [...MTC_PINS]
      .map((p) => ({ pin: p, km: haversineKm(origin, p) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 12);
  }, [userLocation]);

  // Init map once
  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;
    const map = L.map(mapElRef.current, { zoomControl: false, attributionControl: true })
      .setView([52.0693, 19.4803], 6);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    map.on('click', (e: L.LeafletMouseEvent) => {
      const mode = pickModeRef.current;
      if (mode === 'A') { setPointA({ lat: e.latlng.lat, lng: e.latlng.lng }); setPickMode(null); }
      if (mode === 'B') { setPointB({ lat: e.latlng.lat, lng: e.latlng.lng, label: 'Punkt B' }); setPickMode(null); }
    });
    mapRef.current = map;
    const t = setTimeout(() => map.invalidateSize(), 250);
    return () => { clearTimeout(t); map.remove(); mapRef.current = null; };
  }, []);

  // Redraw pins
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();
    for (const pin of visiblePins) {
      const marker = L.circleMarker([pin.lat, pin.lng], {
        radius: pin.typ === 'hub' ? 7 : 5,
        color: '#ffffff', weight: 1.5,
        fillColor: PIN_COLORS[pin.typ] || '#22d3ee', fillOpacity: 0.95,
      });
      marker.bindPopup(
        `<strong>${esc(pin.tytul_ogloszenia)}</strong><br/>${esc(pin.miasto)}, ${esc(pin.kraj)}<br/>` +
        `Role: ${esc(pin.role_poszukiwane.join(', '))}<br/><em>${esc(pin.status)}</em><br/>` +
        `Wniosek: profil pracownika (praca dodatkowa, „pracuj kiedy chcesz”).`,
      );
      marker.on('click', () => setSelectedPin(pin));
      marker.addTo(layer);
    }
    if (category === 'ZLECENIA') {
      for (const job of jobs.slice(0, 200)) {
        if (!Number.isFinite(job.lat) || !Number.isFinite(job.lng)) continue;
        const marker = L.circleMarker([job.lat, job.lng], {
          radius: 8, color: '#ffffff', weight: 2, fillColor: '#0284c7', fillOpacity: 1,
        });
        marker.bindPopup(`<strong>${esc(job.title)}</strong><br/>${esc(job.city)} · ${esc(job.priceLabel)}`);
        marker.on('click', () => onPinClick(job));
        marker.addTo(layer);
      }
    }
    for (const item of visibleCatalog) {
      const marker = L.circleMarker([item.lat, item.lng], {
        radius: 7, color: '#ffffff', weight: 1.5,
        fillColor: category === 'NOCLEGI' ? '#0891b2' : '#7c3aed', fillOpacity: 0.95,
      });
      marker.bindPopup(`<strong>${esc(item.title)}</strong><br/>${esc(item.city)} · ${esc(item.priceLabel)}<br/>${esc(item.detailsLine)}`);
      marker.addTo(layer);
    }
    if (userLocation) {
      L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 9, color: '#ffffff', weight: 3, fillColor: '#16a34a', fillOpacity: 1,
      }).bindPopup('Twoja lokalizacja (awatar)').addTo(layer);
    }
  }, [visiblePins, visibleCatalog, jobs, category, userLocation, onPinClick]);

  // Route A→B: OSRM demo, fallback straight line
  useEffect(() => {
    const layer = routeLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!pointA || !pointB) { setRouteInfo(null); return; }
    const straightKm = haversineKm(pointA, pointB);
    const draw = (coords: Array<[number, number]>, label: string) => {
      layer.clearLayers();
      L.polyline(coords, { color: '#22d3ee', weight: 5, opacity: 0.9 }).addTo(layer);
      L.circleMarker([pointA.lat, pointA.lng], { radius: 8, color: '#fff', weight: 2, fillColor: '#16a34a', fillOpacity: 1 })
        .bindPopup('A — start').addTo(layer);
      L.circleMarker([pointB.lat, pointB.lng], { radius: 8, color: '#fff', weight: 2, fillColor: '#e11d48', fillOpacity: 1 })
        .bindPopup(`B — ${esc(pointB.label || 'cel')}`).addTo(layer);
      setRouteInfo(label);
      mapRef.current?.fitBounds(L.latLngBounds(coords), { padding: [30, 30] });
    };
    draw([[pointA.lat, pointA.lng], [pointB.lat, pointB.lng]],
      `Trasa A→B: ok. ${straightKm.toFixed(1)} km w linii prostej (liczę trasę drogową…)`);
    let cancelled = false;
    fetch(`https://router.project-osrm.org/route/v1/driving/${pointA.lng},${pointA.lat};${pointB.lng},${pointB.lat}?overview=full&geometries=geojson`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('osrm'))))
      .then((data) => {
        if (cancelled) return;
        const route = data?.routes?.[0];
        const coords = route?.geometry?.coordinates as Array<[number, number]> | undefined;
        if (!coords?.length) throw new Error('no route');
        draw(coords.map(([lng, lat]) => [lat, lng] as [number, number]),
          `Trasa A→B (OSRM demo): ${(route.distance / 1000).toFixed(1)} km, ok. ${Math.round(route.duration / 60)} min jazdy.`);
      })
      .catch(() => {
        if (!cancelled) setRouteInfo(`Trasa A→B: ok. ${straightKm.toFixed(1)} km w linii prostej (serwer tras niedostępny).`);
      });
    return () => { cancelled = true; };
  }, [pointA, pointB]);

  const chooseCategory = (cat: MapCategory) => {
    setCategory(cat);
    onChangePillar(cat === 'NOCLEGI' ? 'NOCLEGI' : cat === 'TRANSPORT' ? 'KOMUNIKACJA' : 'ZLECENIA');
  };

  const flyTo = (lat: number, lng: number, zoom = 11) => mapRef.current?.flyTo([lat, lng], zoom);

  const leftTile = (active: boolean) =>
    `flex w-full flex-col items-center gap-1 rounded-2xl border px-1 py-2.5 text-[10px] font-black leading-tight transition cursor-pointer ${
      active
        ? 'border-cyan-300 bg-cyan-300 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.45)]'
        : 'border-cyan-300/25 bg-slate-950 text-cyan-100 hover:border-cyan-300/60'
    }`;

  return (
    <section aria-label="Mapa MTC Work" className="space-y-2">
      {!gameMode && (
        <>
          {/* Kategorie NAD mapką */}
          <div className="grid grid-cols-4 gap-1.5" role="tablist" aria-label="Kategorie nad mapką">
            {CATEGORIES.map((cat) => (
              <button key={cat.id} type="button" role="tab" aria-selected={category === cat.id}
                onClick={() => chooseCategory(cat.id)}
                className={`inline-flex items-center justify-center gap-1 rounded-xl border px-1 py-2 text-[11px] font-extrabold transition cursor-pointer ${
                  category === cat.id
                    ? 'border-cyan-300 bg-cyan-300 text-slate-950'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-cyan-400 dark:border-cyan-300/25 dark:bg-slate-950 dark:text-cyan-100'
                }`}>
                {cat.icon}<span className="truncate">{cat.label}</span>
              </button>
            ))}
          </div>
          {/* Wyszukiwarka NAD mapką */}
          <label className="flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-3 py-2.5 dark:border-cyan-300/25 dark:bg-slate-950">
            <Search className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-300" />
            <input value={searchQuery} onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Wpisz miasto, kraj, ogłoszenie…"
              aria-label="Wyszukiwarka nad mapką"
              className="w-full bg-transparent text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white" />
            {searchQuery && (
              <button type="button" onClick={() => onSearchChange('')} aria-label="Wyczyść wyszukiwarkę" className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
                <X className="h-4 w-4" />
              </button>
            )}
          </label>
          <p className="px-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            Pineski stałe: 50 hubów i 150 lokali MK Express (planowane) + 192 stolice (rekrutacja przed ekspansją).
            Widocznych: {visiblePins.length + (category === 'ZLECENIA' ? jobs.length : visibleCatalog.length)}.
          </p>
        </>
      )}

      <div className="flex items-stretch gap-2">
        {/* Lewa kolumna kafelków POZA mapką */}
        {!gameMode && (
          <div className="flex w-[68px] shrink-0 flex-col gap-1.5" aria-label="Kafelki po lewej poza mapką">
            <button type="button" onClick={() => onChangeModule('DAM_PRACE')} aria-pressed={activeModule === 'DAM_PRACE'} className={leftTile(activeModule === 'DAM_PRACE')}>
              <Briefcase className="h-4 w-4" />Dam pracę
            </button>
            <button type="button" onClick={() => onChangeModule('SZUKAM_ZAJECIA')} aria-pressed={activeModule === 'SZUKAM_ZAJECIA'} className={leftTile(activeModule === 'SZUKAM_ZAJECIA')}>
              <Users className="h-4 w-4" />Szukam
            </button>
            <button type="button" onClick={() => mapRef.current?.zoomIn()} aria-label="Przybliż mapę" className={leftTile(false)}>
              <Plus className="h-4 w-4" />Zoom
            </button>
            <button type="button" onClick={() => mapRef.current?.zoomOut()} aria-label="Oddal mapę" className={leftTile(false)}>
              <Minus className="h-4 w-4" />Zoom
            </button>
            <button type="button" onClick={() => { onCenterLocal(); if (userLocation) flyTo(userLocation.lat, userLocation.lng, 12); }} aria-label="Moja lokalizacja" className={leftTile(false)}>
              <Crosshair className="h-4 w-4" />Cel GPS
            </button>
            <button type="button" onClick={() => { setGameMode(true); setGamePanel('NONE'); }} className={leftTile(false)}>
              <Gamepad2 className="h-4 w-4" />Tryb gry
            </button>
            <button type="button" onClick={onOpenGlobe} className={leftTile(false)}>
              <Compass className="h-4 w-4" />Glob 3D
            </button>
          </div>
        )}

        {/* Czysta mapka: tylko pineski + atrybucja OSM */}
        <div className="relative min-w-0 flex-1 overflow-hidden rounded-2xl border border-cyan-300/25 shadow-[0_12px_34px_rgba(2,8,23,0.25)]">
          <div ref={mapElRef} className={`w-full ${gameMode ? 'h-[62dvh]' : 'h-[420px]'}`} aria-label="Czysta mapka OpenStreetMap z pineskami ogłoszeń" />
        </div>
      </div>

      {selectedPin && !gameMode && (
        <article className="rounded-2xl border border-cyan-300/30 bg-slate-950 p-3 text-white">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-xs font-extrabold leading-snug">{selectedPin.tytul_ogloszenia}</h3>
            <button type="button" onClick={() => setSelectedPin(null)} aria-label="Zamknij ogłoszenie" className="text-slate-400 hover:text-white"><X className="h-4 w-4" /></button>
          </div>
          <p className="mt-1 flex items-center gap-1 text-[11px] text-cyan-200">
            <MapPin className="h-3.5 w-3.5" /> {selectedPin.miasto}, {selectedPin.kraj} · role: {selectedPin.role_poszukiwane.join(', ')}
          </p>
          <p className="mt-1 text-[11px] text-amber-200">{selectedPin.status}. Współrzędne orientacyjne, bez stawek płac.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button type="button" className="rounded-xl bg-cyan-300 px-3 py-2 text-[11px] font-black text-slate-950"
              onClick={() => { setGameMode(true); setGamePanel('GPS'); setPointB({ lat: selectedPin.lat, lng: selectedPin.lng, label: selectedPin.miasto }); if (userLocation) setPointA(userLocation); }}>
              <Navigation className="mr-1 inline h-3.5 w-3.5" />GPS do tego miejsca
            </button>
            <span className="rounded-xl border border-white/15 px-3 py-2 text-[11px] font-bold text-slate-300">
              Aplikuj: wniosek w profilu pracownika
            </span>
          </div>
        </article>
      )}

      {/* Pasek menu gry */}
      {gameMode && (
        <div className="space-y-2">
          <nav aria-label="Pasek menu gry" className="grid grid-cols-4 gap-1.5 rounded-2xl border border-cyan-300/30 bg-slate-950 p-1.5 text-white shadow-[0_12px_34px_rgba(2,8,23,0.45)]">
            <button type="button" onClick={() => { setGameMode(false); setGamePanel('NONE'); }}
              className="flex flex-col items-center gap-1 rounded-xl bg-rose-500/15 border border-rose-400/40 px-1 py-2 text-[10px] font-black text-rose-200">
              <X className="h-4 w-4" />Wyjdź z gry
            </button>
            <button type="button" onClick={() => setGamePanel(gamePanel === 'NEARBY' ? 'NONE' : 'NEARBY')}
              className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-[10px] font-black ${gamePanel === 'NEARBY' ? 'border-cyan-300 bg-cyan-300 text-slate-950' : 'border-white/15 text-cyan-100'}`}>
              <ListOrdered className="h-4 w-4" />W okolicy
            </button>
            <button type="button" onClick={() => setGamePanel(gamePanel === 'GPS' ? 'NONE' : 'GPS')}
              className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-[10px] font-black ${gamePanel === 'GPS' ? 'border-cyan-300 bg-cyan-300 text-slate-950' : 'border-white/15 text-cyan-100'}`}>
              <Navigation className="h-4 w-4" />GPS A→B
            </button>
            <button type="button" onClick={() => setGamePanel(gamePanel === 'CHAT' ? 'NONE' : 'CHAT')}
              className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-[10px] font-black ${gamePanel === 'CHAT' ? 'border-cyan-300 bg-cyan-300 text-slate-950' : 'border-white/15 text-cyan-100'}`}>
              <Users className="h-4 w-4" />Czat live
            </button>
          </nav>

          {gamePanel === 'NEARBY' && (
            <div className="rounded-2xl border border-cyan-300/25 bg-slate-950 p-3 text-white">
              <h3 className="text-xs font-extrabold">Ogłoszenia w okolicy {userLocation ? '(od Twojego GPS)' : '(od środka Polski — włącz GPS, aby sortować od Ciebie)'}</h3>
              <ul className="mt-2 space-y-1.5">
                {nearby.map(({ pin, km }) => (
                  <li key={pin.id}>
                    <button type="button" onClick={() => { flyTo(pin.lat, pin.lng, 11); setSelectedPin(pin); }}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-left hover:border-cyan-300/50">
                      <span className="min-w-0">
                        <span className="block truncate text-[11px] font-extrabold">{pin.nazwa}</span>
                        <span className="block truncate text-[10px] text-slate-400">{pin.status}</span>
                      </span>
                      <span className="shrink-0 text-[11px] font-black text-cyan-300">{km.toFixed(0)} km</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {gamePanel === 'GPS' && (
            <div className="rounded-2xl border border-cyan-300/25 bg-slate-950 p-3 text-white space-y-2">
              <h3 className="text-xs font-extrabold">GPS: gierkowe przejście drogi z punktu A do punktu B</h3>
              <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                <button type="button" onClick={() => { if (userLocation) setPointA(userLocation); else onCenterLocal(); }}
                  className="rounded-xl border border-emerald-300/40 bg-emerald-300/10 px-3 py-2 text-emerald-200">
                  A = mój GPS{pointA ? ` (${pointA.lat.toFixed(3)}, ${pointA.lng.toFixed(3)})` : ''}
                </button>
                <button type="button" onClick={() => setPickMode('A')} className={`rounded-xl border px-3 py-2 ${pickMode === 'A' ? 'border-cyan-300 bg-cyan-300 text-slate-950' : 'border-white/15'}`}>
                  A = klik na mapie
                </button>
                <button type="button" onClick={() => setPickMode('B')} className={`rounded-xl border px-3 py-2 ${pickMode === 'B' ? 'border-cyan-300 bg-cyan-300 text-slate-950' : 'border-white/15'}`}>
                  B = klik na mapie{pointB ? ` (${pointB.label || 'cel'})` : ''}
                </button>
                {selectedPin && (
                  <button type="button" onClick={() => setPointB({ lat: selectedPin.lat, lng: selectedPin.lng, label: selectedPin.miasto })}
                    className="rounded-xl border border-rose-300/40 bg-rose-300/10 px-3 py-2 text-rose-200">
                    B = {selectedPin.miasto}
                  </button>
                )}
              </div>
              {pickMode && <p className="text-[11px] text-cyan-200">Kliknij punkt {pickMode} na mapie.</p>}
              {routeInfo && <p className="text-[11px] font-bold text-cyan-100" aria-live="polite">{routeInfo}</p>}
              <p className="text-[10px] text-slate-400">Trasa poglądowa (OSRM demo / linia prosta) — nie zastępuje nawigacji drogowej.</p>
            </div>
          )}

          {gamePanel === 'CHAT' && <LiveTranslator compact />}
        </div>
      )}
    </section>
  );
};
