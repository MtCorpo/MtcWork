import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider, AdvancedMarker, ColorScheme, Map as GoogleMap, useMap } from '@vis.gl/react-google-maps';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  BedDouble, Briefcase, Bus, Compass, Crosshair, Gamepad2, ListOrdered,
  ChevronDown, ChevronUp, MapPin, Minus, Navigation, Plus, Search, Users, X,
} from 'lucide-react';
import type { AnnouncementModule, JobItem } from '../types/jobs';
import type { GlobalCatalogEntry, WorldPillar } from '../data/globalCatalog';
import pinsData from '../data/mtcPins.json';

/**
 * Czysta mapka MTC Work: Google Maps jako silnik domyślny (klucz z konfiguracji
 * VITE_GOOGLE_MAPS_API_KEY, nigdy w repo), Leaflet/OSM jako tryb awaryjny bez klucza.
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
  { id: 'TRANSPORT', label: 'Komunikacja', icon: <Bus className="h-3.5 w-3.5" /> },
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

const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';

export const AvatarFigure: React.FC<{ size?: number; walking?: boolean; name?: string; live?: boolean }> = ({ size = 92, walking = false, name, live = false }) => (
  <div style={{ width: size, textAlign: 'center', pointerEvents: 'none' }} aria-label={name ? `Awatar ${name}` : 'Twój awatar MTC'}>
    <style>{`@keyframes mtcWalk{0%,100%{transform:rotate(16deg)}50%{transform:rotate(-16deg)}}@keyframes mtcBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}@keyframes mtcRing{0%{transform:scale(.8);opacity:.9}100%{transform:scale(1.5);opacity:0}}`}</style>
    {live && (
      <div style={{ display:'inline-block', background:'rgba(2,8,23,.88)', border:'1px solid #22d3ee', borderRadius:12, padding:'3px 8px', color:'#a5f3fc', fontSize:10, fontWeight:900, whiteSpace:'nowrap', boxShadow:'0 4px 14px rgba(2,8,23,.5)' }}>
        START LIVE · [PL ⇄ CN] Rozmowa na żywo
      </div>
    )}
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" style={{ filter:'drop-shadow(0 8px 10px rgba(2,8,23,.55))', animation: walking ? 'mtcBob .45s ease-in-out infinite' : undefined }}>
      <ellipse cx="50" cy="92" rx="24" ry="6" fill="rgba(2,8,23,.45)" />
      <ellipse cx="50" cy="92" rx="20" ry="5" fill="none" stroke="#34d399" strokeWidth="3" />
      <g style={{ transformOrigin:'50px 62px', animation: walking ? 'mtcWalk .45s ease-in-out infinite' : undefined }}>
        <path d="M50 62 L40 88" stroke="#1e3a5f" strokeWidth="8" strokeLinecap="round" />
      </g>
      <g style={{ transformOrigin:'50px 62px', animation: walking ? 'mtcWalk .45s ease-in-out infinite reverse' : undefined }}>
        <path d="M50 62 L60 88" stroke="#274b73" strokeWidth="8" strokeLinecap="round" />
      </g>
      <path d="M38 34 Q50 28 62 34 L60 64 Q50 68 40 64 Z" fill="#0e7490" stroke="#22d3ee" strokeWidth="2" />
      <path d="M40 38 L30 56" stroke="#f2c79b" strokeWidth="7" strokeLinecap="round" />
      <path d="M60 38 L70 56" stroke="#f2c79b" strokeWidth="7" strokeLinecap="round" />
      <rect x="55" y="36" width="12" height="18" rx="4" fill="#b45309" />
      <circle cx="50" cy="20" r="11" fill="#f2c79b" />
      <path d="M39 18 Q50 6 61 18 L61 14 Q50 4 39 14 Z" fill="#1f2937" />
      <circle cx="50" cy="48" r="4" fill="#facc15" />
    </svg>
    {name && <div style={{ display:'inline-block', background:'rgba(2,8,23,.85)', border:'1px solid rgba(34,211,238,.6)', borderRadius:9999, padding:'1px 8px', color:'#e0f2fe', fontSize:10, fontWeight:800, whiteSpace:'nowrap' }}>{name}</div>}
  </div>
);

const CREW_DEMO = [
  { name: 'MTC_Kamil', dLat: 0.0012, dLng: -0.0018 },
  { name: 'Chen_Li', dLat: 0.0016, dLng: 0.0016 },
  { name: 'Elena', dLat: -0.0008, dLng: 0.0022 },
];

const GoogleRouteLine: React.FC<{ a: { lat: number; lng: number } | null; b: { lat: number; lng: number } | null }> = ({ a, b }) => {
  const map = useMap();
  useEffect(() => {
    const g = (window as unknown as { google?: { maps: { Polyline: new (opts: Record<string, unknown>) => { setMap: (m: unknown) => void } } } }).google;
    if (!map || !a || !b || !g) return;
    const line = new g.maps.Polyline({
      path: [a, b], geodesic: true, strokeColor: '#22d3ee', strokeOpacity: 0.95, strokeWeight: 5, map,
    });
    return () => line.setMap(null);
  }, [map, a, b]);
  return null;
};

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
  const [gamePanel, setGamePanel] = useState<'NONE' | 'NEARBY' | 'GPS'>('NONE');
  const [selectedPin, setSelectedPin] = useState<MtcPin | null>(null);
  const [routeInfo, setRouteInfo] = useState<string | null>(null);
  const [pickMode, setPickMode] = useState<'A' | 'B' | null>(null);
  const [pointA, setPointA] = useState<{ lat: number; lng: number } | null>(null);
  const [pointB, setPointB] = useState<{ lat: number; lng: number; label?: string } | null>(null);
  const [engine, setEngine] = useState<'GOOGLE' | 'LEAFLET'>(GOOGLE_MAPS_API_KEY ? 'GOOGLE' : 'LEAFLET');
  const [googleFailed, setGoogleFailed] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [headerOpen, setHeaderOpen] = useState(true);
  const [radiusKm, setRadiusKm] = useState(10);
  const [walking, setWalking] = useState(false);
  const [avatarPos, setAvatarPos] = useState<{ lat: number; lng: number }>(userLocation || { lat: 52.0693, lng: 19.4803 });
  const effectiveEngine = engine === 'GOOGLE' && GOOGLE_MAPS_API_KEY && !googleFailed ? 'GOOGLE' : 'LEAFLET';

  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const pickModeRef = useRef<'A' | 'B' | null>(null);
  pickModeRef.current = pickMode;

  useEffect(() => { if (userLocation) setAvatarPos(userLocation); }, [userLocation]);
  useEffect(() => { setWalking(true); const t = setTimeout(() => setWalking(false), 1400); return () => clearTimeout(t); }, [avatarPos]);
  const query = searchQuery.trim().toLowerCase();
  const visiblePins = useMemo(() => {
    // Decyzja Mikro 2026-12-27: na globie/mapie tylko 192 znaczniki stolic
    // z ofertami w trakcie rozwoju („jak będziemy w strefie naborów pracowniczych, na pewno się odezwiemy”), bez innych znaczników.
    let pins = MTC_PINS.filter((p) => p.typ === 'stolica');
    if (category !== 'ZLECENIA' && category !== 'ZWIEDZANIE') pins = [];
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
    return MTC_PINS.filter((p) => p.typ === 'stolica')
      .map((p) => ({ pin: p, km: haversineKm(origin, p) }))
      .sort((a, b) => a.km - b.km)
      .filter((x) => x.km <= Math.max(radiusKm, 25)).slice(0, 12);
  }, [userLocation, radiusKm]);

  // Init Leaflet map (tryb awaryjny / wybrany ręcznie)
  useEffect(() => {
    if (effectiveEngine !== 'LEAFLET' || !mapElRef.current || mapRef.current) return;
    const map = L.map(mapElRef.current, { zoomControl: false, attributionControl: true })
      .setView([52.0693, 19.4803], 6);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    map.on('click', (e: L.LeafletMouseEvent) => {
      setAvatarPos({ lat: e.latlng.lat, lng: e.latlng.lng });
      const mode = pickModeRef.current;
      if (mode === 'A') { setPointA({ lat: e.latlng.lat, lng: e.latlng.lng }); setPickMode(null); }
      if (mode === 'B') { setPointB({ lat: e.latlng.lat, lng: e.latlng.lng, label: 'Punkt B' }); setPickMode(null); }
    });
    mapRef.current = map;
    const t = setTimeout(() => map.invalidateSize(), 250);
    return () => { clearTimeout(t); map.remove(); mapRef.current = null; };
  }, [effectiveEngine]);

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
        `<strong>📞 Jak będziemy w strefie naborów pracowniczych, na pewno się odezwiemy</strong> — oferta w trakcie rozwoju, zostaw wniosek w profilu pracownika (praca dodatkowa, „pracuj kiedy chcesz”). Kontakt przez profil z translatorem, bez obietnic zatrudnienia i stawek.`,
      );
      marker.on('click', () => setSelectedPin(pin));
      marker.addTo(layer);
    }
    if (category === 'ZLECENIA') {
      // klastry: jeden czytelny znacznik z liczbą na lokalizację, bez stosów tekstu
      const clusters = new Map<string, typeof jobs>();
      for (const job of jobs) {
        if (!Number.isFinite(job.lat) || !Number.isFinite(job.lng)) continue;
        const key = `${job.lat.toFixed(2)},${job.lng.toFixed(2)}`;
        clusters.set(key, [...(clusters.get(key) || []), job]);
      }
      for (const group of clusters.values()) {
        const first = group[0];
        const marker = L.marker([first.lat, first.lng], { icon: L.divIcon({ className: 'mtc-job-pin', html: `<div style="display:flex;align-items:center;gap:3px;background:rgba(2,8,23,.9);border:1.5px solid #22d3ee;border-radius:9999px;padding:2px 7px;color:#e0f2fe;font-size:10px;font-weight:900;white-space:nowrap;box-shadow:0 4px 12px rgba(2,8,23,.5)">💼${group.length > 1 ? ` ${group.length}` : ''}</div>`, iconSize: [34, 20], iconAnchor: [17, 10] }) });
        marker.bindPopup(`<strong>${esc(first.city)} — ${group.length} ogłoszeń MTC</strong><br/>` + group.slice(0, 5).map((j) => `${esc(j.title)} · ${esc(j.priceLabel)}`).join('<br/>'));
        marker.on('click', () => onPinClick(first));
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
    const avatarHtml = (name: string, live: boolean, size: number) =>
      `<div style="width:${size}px;text-align:center;pointer-events:none">` +
      (live ? '<div style="display:inline-block;background:rgba(2,8,23,.88);border:1px solid #22d3ee;border-radius:12px;padding:3px 8px;color:#a5f3fc;font-size:10px;font-weight:900;white-space:nowrap">START LIVE · [PL ⇄ CN] Rozmowa na żywo</div>' : '') +
      `<div style="font-size:${Math.round(size * 0.72)}px;line-height:1.05;filter:drop-shadow(0 8px 10px rgba(2,8,23,.55))">🧍</div>` +
      `<div style="width:${Math.round(size * 0.62)}px;height:12px;margin:-6px auto 0;border:3px solid #34d399;border-radius:9999px;background:rgba(52,211,153,.18)"></div>` +
      `<div style="display:inline-block;margin-top:2px;background:rgba(2,8,23,.85);border:1px solid rgba(34,211,238,.6);border-radius:9999px;padding:1px 8px;color:#e0f2fe;font-size:10px;font-weight:800;white-space:nowrap">${esc(name)}</div></div>`;
    if (gameMode) for (const crew of CREW_DEMO) {
      L.marker([avatarPos.lat + crew.dLat, avatarPos.lng + crew.dLng], {
        icon: L.divIcon({ className: 'mtc-crew-icon', html: avatarHtml(crew.name, false, 64), iconSize: [64, 96], iconAnchor: [32, 88] }),
        zIndexOffset: 900,
      }).bindPopup(`${esc(crew.name)} — załoga MTC (podgląd demo). Czat live z translatorem w trybie gry.`).addTo(layer);
    }
    if (gameMode) L.marker([avatarPos.lat, avatarPos.lng], {
      icon: L.divIcon({ className: 'mtc-avatar-icon', html: avatarHtml('Ty · MTC', true, 96), iconSize: [150, 150], iconAnchor: [75, 138] }),
      zIndexOffset: 1000,
    }).bindPopup('Twój awatar MTC — kliknij mapę lub użyj WASD/strzałek, aby się poruszyć').addTo(layer);
  }, [visiblePins, visibleCatalog, jobs, category, avatarPos, onPinClick, effectiveEngine, gameMode]);

  // Route A→B: OSRM demo, fallback straight line
  useEffect(() => {
    if (effectiveEngine !== 'LEAFLET') { if (pointA && pointB) setRouteInfo(`Trasa A→B: ok. ${haversineKm(pointA, pointB).toFixed(1)} km w linii prostej (Google Maps).`); return; }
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
  }, [pointA, pointB, effectiveEngine]);

  const chooseCategory = (cat: MapCategory) => {
    setCategory(cat);
    onChangePillar(cat === 'NOCLEGI' ? 'NOCLEGI' : cat === 'TRANSPORT' ? 'KOMUNIKACJA' : 'ZLECENIA');
  };

  const [googleView, setGoogleView] = useState<{ center: { lat: number; lng: number }; zoom: number }>({ center: { lat: 52.0693, lng: 19.4803 }, zoom: 6 });
  const flyTo = useCallback((lat: number, lng: number, zoom = 11) => {
    if (effectiveEngine === 'GOOGLE') setGoogleView({ center: { lat, lng }, zoom });
    else mapRef.current?.flyTo([lat, lng], zoom);
  }, [effectiveEngine]);
  const zoomBy = (delta: number) => {
    if (effectiveEngine === 'GOOGLE') setGoogleView((v) => ({ ...v, zoom: Math.min(19, Math.max(3, v.zoom + delta)) }));
    else if (delta > 0) mapRef.current?.zoomIn(); else mapRef.current?.zoomOut();
  };
  // Poruszanie awatarem: WASD / strzałki w trybie gry
  useEffect(() => {
    if (!gameMode) return;
    const onKey = (e: KeyboardEvent) => {
      const step = 0.02;
      const moves: Record<string, [number, number]> = {
        w: [step, 0], arrowup: [step, 0], s: [-step, 0], arrowdown: [-step, 0],
        a: [0, -step], arrowleft: [0, -step], d: [0, step], arrowright: [0, step],
      };
      const move = moves[e.key.toLowerCase()];
      if (!move) return;
      e.preventDefault();
      setAvatarPos((pos) => {
        const next = { lat: pos.lat + move[0], lng: pos.lng + move[1] };
        if (effectiveEngine === 'GOOGLE') setGoogleView((v) => ({ ...v, center: next }));
        else mapRef.current?.panTo([next.lat, next.lng]);
        return next;
      });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameMode, effectiveEngine]);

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
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-cyan-300/25 bg-slate-950 px-2 py-1.5 text-white">
            <span className="text-[10px] font-black uppercase tracking-wider text-cyan-200">Mapa:</span>
            <button type="button" disabled={!GOOGLE_MAPS_API_KEY} onClick={() => { setEngine('GOOGLE'); setGoogleFailed(false); }}
              aria-pressed={effectiveEngine === 'GOOGLE'}
              className={`rounded-full px-2.5 py-1 text-[10px] font-black ${effectiveEngine === 'GOOGLE' ? 'bg-cyan-300 text-slate-950' : 'border border-white/20 text-cyan-100'} disabled:cursor-not-allowed disabled:opacity-40`}>
              Google Maps
            </button>
            <button type="button" onClick={() => setEngine('LEAFLET')} aria-pressed={effectiveEngine === 'LEAFLET'}
              className={`rounded-full px-2.5 py-1 text-[10px] font-black ${effectiveEngine === 'LEAFLET' ? 'bg-cyan-300 text-slate-950' : 'border border-white/20 text-cyan-100'}`}>
              Mapa cyfrowa
            </button>
            <button type="button" onClick={() => setHeaderOpen((v) => !v)} aria-expanded={headerOpen}
              className="ml-auto inline-flex items-center gap-1 rounded-full border border-white/20 px-2.5 py-1 text-[10px] font-black text-cyan-100">
              {headerOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              {headerOpen ? 'Zwiń funkcje' : 'Rozwiń funkcje'}
            </button>
          </div>
          {headerOpen && (<>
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
          {effectiveEngine === 'LEAFLET' && (
            <p className="px-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              Mapa cyfrowa OpenStreetMap. Domyślna mapa Google włączy się po dodaniu klucza w ustawieniach wdrożenia.
            </p>
          )}
          <p className="px-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            Na globie tylko 192 znaczniki stolic — oferty pracy w trakcie rozwoju, znacznik GPS: 📞 „jak będziemy w strefie naborów pracowniczych, na pewno się odezwiemy”.
            Praca lokalna na zlecenie: krótkie zlecenia jednodniowe, np. montaż półki, pomoc na jeden dzień.
            Widocznych: {visiblePins.length + (category === 'ZLECENIA' ? jobs.length : visibleCatalog.length)}.
          </p>
          </>)}
        </>
      )}

      <div className="flex items-stretch gap-2">
        {/* Lewa kolumna kafelków POZA mapką */}
        {!gameMode && (
          <div className="relative z-20 flex w-[62px] shrink-0 flex-col gap-1.5" aria-label="Kafelki po lewej poza mapką">
            <button type="button" onClick={() => setLeftOpen((v) => !v)} aria-expanded={leftOpen} className={leftTile(false)}>
              {leftOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}{leftOpen ? 'Zwiń' : 'Funkcje'}
            </button>
            {leftOpen && (<>
            <button type="button" onClick={() => onChangeModule('DAM_PRACE')} aria-pressed={activeModule === 'DAM_PRACE'} className={leftTile(activeModule === 'DAM_PRACE')}>
              <Briefcase className="h-4 w-4" />Dam pracę
            </button>
            <button type="button" onClick={() => onChangeModule('SZUKAM_ZAJECIA')} aria-pressed={activeModule === 'SZUKAM_ZAJECIA'} className={leftTile(activeModule === 'SZUKAM_ZAJECIA')}>
              <Users className="h-4 w-4" />Szukam
            </button>
            <button type="button" onClick={() => zoomBy(1)} aria-label="Przybliż mapę" className={leftTile(false)}>
              <Plus className="h-4 w-4" />Zoom
            </button>
            <button type="button" onClick={() => zoomBy(-1)} aria-label="Oddal mapę" className={leftTile(false)}>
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
            </>)}
          </div>
        )}

        {/* Czysta mapka: tylko pineski + atrybucja OSM */}
        <div className="relative z-0 min-w-0 flex-1 overflow-hidden rounded-2xl border border-cyan-300/25 bg-slate-950 shadow-[0_12px_34px_rgba(2,8,23,0.25)]">
          {effectiveEngine === 'GOOGLE' ? (
            <div className={`w-full ${gameMode ? 'h-[62dvh]' : 'h-[52dvh] min-h-[340px]'}`} aria-label="Mapa Google z pineskami ogłoszeń i awatarem">
              <APIProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={['marker']} onError={() => setGoogleFailed(true)}>
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  colorScheme={ColorScheme.DARK}
                  center={googleView.center}
                  zoom={googleView.zoom}
                  onCameraChanged={(e) => setGoogleView({ center: e.detail.center, zoom: e.detail.zoom })}
                  gestureHandling="greedy"
                  mapTypeControl
                  streetViewControl
                  fullscreenControl={false}
                  style={{ width: '100%', height: '100%' }}
                  onClick={(e) => {
                    const latLng = e.detail.latLng;
                    if (!latLng) return;
                    setAvatarPos(latLng);
                    if (pickMode === 'A') { setPointA(latLng); setPickMode(null); }
                    if (pickMode === 'B') { setPointB({ ...latLng, label: 'Punkt B' }); setPickMode(null); }
                  }}
                >
                  {visiblePins.map((pin) => (
                    <AdvancedMarker key={pin.id} position={{ lat: pin.lat, lng: pin.lng }} title={pin.tytul_ogloszenia}
                      onClick={() => setSelectedPin(pin)}>
                      <div style={{ width: pin.typ === 'hub' ? 16 : 12, height: pin.typ === 'hub' ? 16 : 12, borderRadius: 9999, background: PIN_COLORS[pin.typ] || '#22d3ee', border: '2px solid #fff', boxShadow: '0 2px 8px rgba(2,8,23,.5)' }} />
                    </AdvancedMarker>
                  ))}
                  {category === 'ZLECENIA' && jobs.slice(0, 200).filter((j) => Number.isFinite(j.lat) && Number.isFinite(j.lng)).map((job) => (
                    <AdvancedMarker key={job.id} position={{ lat: job.lat, lng: job.lng }} title={job.title} onClick={() => onPinClick(job)}>
                      <div style={{ width: 22, height: 22, borderRadius: 9999, background: 'rgba(2,8,23,.9)', border: '1.5px solid #22d3ee', color: '#e0f2fe', fontSize: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(2,8,23,.5)' }}>💼</div>
                    </AdvancedMarker>
                  ))}
                  {visibleCatalog.map((item) => (
                    <AdvancedMarker key={item.id} position={{ lat: item.lat, lng: item.lng }} title={item.title}>
                      <div style={{ width: 14, height: 14, borderRadius: 9999, background: category === 'NOCLEGI' ? '#0891b2' : '#7c3aed', border: '2px solid #fff' }} />
                    </AdvancedMarker>
                  ))}
                  {gameMode && CREW_DEMO.map((crew) => (
                    <AdvancedMarker key={crew.name} position={{ lat: avatarPos.lat + crew.dLat, lng: avatarPos.lng + crew.dLng }} title={`${crew.name} — załoga MTC (demo)`} zIndex={900}>
                      <AvatarFigure size={64} name={crew.name} />
                    </AdvancedMarker>
                  ))}
                  {gameMode && (
                    <AdvancedMarker position={avatarPos} title="Twój awatar MTC" zIndex={1000}>
                      <AvatarFigure size={96} walking={walking} name="Ty · MTC" live />
                    </AdvancedMarker>
                  )}
                  {pointA && <AdvancedMarker position={pointA} title="A — start"><div style={{ width: 16, height: 16, borderRadius: 9999, background: '#16a34a', border: '2px solid #fff' }} /></AdvancedMarker>}
                  {pointB && <AdvancedMarker position={pointB} title={`B — ${pointB.label || 'cel'}`}><div style={{ width: 16, height: 16, borderRadius: 9999, background: '#e11d48', border: '2px solid #fff' }} /></AdvancedMarker>}
                  <GoogleRouteLine a={pointA} b={pointB} />
                </GoogleMap>
              </APIProvider>
            </div>
          ) : (
            <div className={`relative w-full ${gameMode ? 'h-[62dvh]' : 'h-[52dvh] min-h-[340px]'}`}>
              <style>{`.mtc-dark-tiles .leaflet-tile-pane{filter:invert(92%) hue-rotate(185deg) saturate(.55) brightness(.92) contrast(.92)}.mtc-dark-tiles{background:#04101f}.mtc-dark-tiles .leaflet-control-attribution{background:rgba(4,16,31,.75)!important;color:#a5f3fc!important;font-size:9px}.mtc-dark-tiles .leaflet-control-attribution a{color:#67e8f9!important}`}</style>
              <div ref={mapElRef} className="mtc-dark-tiles h-full w-full" aria-label="Mapa cyfrowa OpenStreetMap z pineskami ogłoszeń" />
            </div>
          )}
          {gameMode && (
            <div className="pointer-events-none absolute left-2 top-2 z-[500] flex items-center gap-2 rounded-full border border-cyan-300/40 bg-slate-950/85 py-1 pl-1 pr-3 text-[10px] font-black text-cyan-100">
              <AvatarFigure size={34} walking={walking} /> Awatar: kliknij mapę lub WASD / strzałki
            </div>
          )}
        </div>
      </div>

      {!gameMode && headerOpen && (
        <div className="space-y-2 rounded-2xl border border-cyan-300/25 bg-slate-950 p-2.5">
          <label className="flex items-center gap-2 rounded-2xl border border-cyan-300/25 bg-slate-900 px-3 py-2.5">
            <Search className="h-4 w-4 shrink-0 text-cyan-300" />
            <input value={searchQuery} onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Wpisz miasto, ulicę, kraj…"
              aria-label="Wyszukiwarka pod mapką"
              className="w-full bg-transparent text-xs font-semibold text-white placeholder:text-slate-400 focus:outline-none" />
            {searchQuery && (
              <button type="button" onClick={() => onSearchChange('')} aria-label="Wyczyść wyszukiwarkę" className="text-slate-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            )}
          </label>
          <div className="flex items-center gap-2 px-1">
            <span className="text-[10px] font-black text-cyan-200">1 km</span>
            <input type="range" min={1} max={100} value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value))}
              aria-label="Promień wyszukiwania w kilometrach" className="w-full accent-cyan-300" />
            <span className="shrink-0 rounded-full bg-cyan-300 px-2 py-0.5 text-[10px] font-black text-slate-950">{radiusKm} km</span>
          </div>
        </div>
      )}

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
          <p className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-cyan-300/40 bg-cyan-300/10 px-2.5 py-1 text-[10px] font-black text-cyan-100">
            📞 Jak będziemy w strefie naborów pracowniczych, na pewno się odezwiemy · We will contact you when employee recruitment opens in your area
          </p>
          <p className="mt-1 text-[11px] text-slate-300">Oferta w trakcie rozwoju — zostaw wniosek w profilu pracownika, kontakt przez profil z translatorem. Bez obietnic zatrudnienia, terminów i stawek. Lokalnie także krótkie zlecenia jednodniowe, np. montaż półki.</p>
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
          <nav aria-label="Pasek menu gry" className="grid grid-cols-3 gap-1.5 rounded-2xl border border-cyan-300/30 bg-slate-950 p-1.5 text-white shadow-[0_12px_34px_rgba(2,8,23,0.45)]">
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

        </div>
      )}
    </section>
  );
};
