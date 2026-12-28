import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BedDouble, Briefcase, Bus, ChevronLeft, ChevronRight, Compass, Globe2,
  Map as MapIcon, Menu, MessageCircle, Navigation, Search, Shirt, Star,
  Video, X,
} from 'lucide-react';
import type { AnnouncementModule, JobItem } from '../types/jobs';
import type { GlobalCatalogEntry, WorldPillar } from '../data/globalCatalog';

/**
 * MTC Work — menu nawigacji szufladkowe + lokalne przeszukiwanie ofert
 * + cyfrowa mapa miasta z jednym awatarem (decyzja Mikro 2026-12-28).
 * Wszystko działa lokalnie na danych demo, bez backendu.
 * Widok ulicy jest cyfrowy (bez nazwy Street View w produkcie);
 * Google Maps włącza się po dodaniu klucza przez Mikro, fallback Leaflet/OSM.
 */

export type CityCategory = 'ZLECENIA' | 'NOCLEGI' | 'KOMUNIKACJA' | 'ZWIEDZANIE';

const CATEGORIES: Array<{ id: CityCategory; label: string; icon: React.ReactNode }> = [
  { id: 'ZLECENIA', label: 'Zlecenia', icon: <Briefcase className="h-3.5 w-3.5" /> },
  { id: 'NOCLEGI', label: 'Noclegi', icon: <BedDouble className="h-3.5 w-3.5" /> },
  { id: 'KOMUNIKACJA', label: 'Komunikacja', icon: <Bus className="h-3.5 w-3.5" /> },
  { id: 'ZWIEDZANIE', label: 'Zwiedzanie', icon: <Compass className="h-3.5 w-3.5" /> },
];

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371, dLat = ((b.lat - a.lat) * Math.PI) / 180, dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/* ---------------- Szuflada nawigacji ---------------- */

export interface NavDrawerProps {
  onOpenGlobe: () => void;
  onOpenGoogleMap: () => void;
  onOpenCity: () => void;
  onCategory: (c: CityCategory) => void;
  activeModule: AnnouncementModule;
  onModule: (m: AnnouncementModule) => void;
  onAvatarShop: () => void;
}

export const MtcNavDrawer: React.FC<NavDrawerProps> = ({
  onOpenGlobe, onOpenGoogleMap, onOpenCity, onCategory, activeModule, onModule, onAvatarShop,
}) => {
  const [open, setOpen] = useState(false);
  const item = 'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[12px] font-bold text-slate-100 hover:bg-cyan-400/15 cursor-pointer';
  const go = (fn: () => void) => () => { fn(); setOpen(false); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Otwórz menu nawigacji"
        className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/40 bg-slate-950/90 px-3 py-1.5 text-[11px] font-black text-cyan-100 shadow cursor-pointer">
        <Menu className="h-4 w-4" /> Menu nawigacji
      </button>
      {open && (
        <div className="fixed inset-0 z-[90]" role="dialog" aria-label="Menu nawigacji MTC Work">
          <button type="button" aria-label="Zamknij menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-slate-950/60 cursor-pointer" />
          <aside className="absolute inset-y-0 left-0 w-[272px] max-w-[86vw] overflow-y-auto border-r border-cyan-300/25 bg-gradient-to-b from-slate-950 via-[#071b35] to-slate-950 p-3 shadow-2xl">
            <div className="mb-2 flex items-center justify-between">
              <div>
                <div className="text-[9px] font-black uppercase tracking-[0.2em] text-cyan-300/80">MTC Work &amp; Crew</div>
                <div className="text-sm font-black text-white">Nawigacja</div>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Zamknij"
                className="rounded-full border border-white/15 p-1.5 text-slate-200 cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="mb-1 px-1 text-[9px] font-black uppercase tracking-widest text-slate-400">Widok mapy</div>
            <button type="button" className={item} onClick={go(onOpenGlobe)}><Globe2 className="h-4 w-4 text-cyan-300" /> Glob · 192 stolice „kiedyś zadzwonimy”</button>
            <button type="button" className={item} onClick={go(onOpenCity)}><Navigation className="h-4 w-4 text-emerald-300" /> Miasto cyfrowe · ulica z awatarem</button>
            <button type="button" className={item} onClick={go(onOpenGoogleMap)}><MapIcon className="h-4 w-4 text-sky-300" /> Mapa Google / Leaflet OSM</button>
            <div className="mb-1 mt-3 px-1 text-[9px] font-black uppercase tracking-widest text-slate-400">Kategorie ofert</div>
            {CATEGORIES.map((c) => (
              <button key={c.id} type="button" className={item} onClick={go(() => onCategory(c.id))}>
                <span className="text-cyan-300">{c.icon}</span> {c.label}
              </button>
            ))}
            <div className="mb-1 mt-3 px-1 text-[9px] font-black uppercase tracking-widest text-slate-400">Tryb</div>
            <button type="button" className={`${item} ${activeModule === 'DAM_PRACE' ? 'bg-amber-400/20 text-amber-100' : ''}`}
              onClick={go(() => onModule('DAM_PRACE'))}>＋ Dam pracę</button>
            <button type="button" className={`${item} ${activeModule === 'SZUKAM_ZAJECIA' ? 'bg-cyan-400/20' : ''}`}
              onClick={go(() => onModule('SZUKAM_ZAJECIA'))}><Search className="h-4 w-4" /> Szukam zajęcia</button>
            <div className="mb-1 mt-3 px-1 text-[9px] font-black uppercase tracking-widest text-slate-400">Więcej</div>
            <button type="button" className={item} onClick={go(onAvatarShop)}><Shirt className="h-4 w-4 text-fuchsia-300" /> Marketplace awatara Dillo</button>
            <a className={item} href="tel:+48663551361"><MessageCircle className="h-4 w-4 text-emerald-300" /> Kontakt 663 551 361 (PL) · translator</a>
            <p className="mt-3 px-1 text-[10px] leading-snug text-slate-400">
              Oferty w trakcie rozwoju — „kiedyś zadzwonimy”. Przeszukiwanie działa lokalnie (demo).
            </p>
          </aside>
        </div>
      )}
    </>
  );
};

/* ---------------- Awatar 3D CG (jeden, duży) ---------------- */

const BigAvatar: React.FC<{ walking: boolean }> = ({ walking }) => (
  <div style={{ width: 118, textAlign: 'center', pointerEvents: 'none' }} aria-label="Twój awatar MTC">
    <style>{`@keyframes mtcCityWalk{0%,100%{transform:rotate(18deg)}50%{transform:rotate(-18deg)}}@keyframes mtcCityBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}@keyframes mtcCityPulse{0%{transform:scale(.75);opacity:.9}100%{transform:scale(1.6);opacity:0}}`}</style>
    <div style={{ display: 'inline-block', background: 'rgba(2,8,23,.9)', border: '1px solid #34d399', borderRadius: 12, padding: '3px 8px', color: '#a7f3d0', fontSize: 10, fontWeight: 900, whiteSpace: 'nowrap', boxShadow: '0 4px 14px rgba(2,8,23,.5)' }}>
      START LIVE · [PL ⇄ CN] Rozmowa na żywo
    </div>
    <svg width="118" height="132" viewBox="0 0 100 112" role="img"
      style={{ filter: 'drop-shadow(0 10px 12px rgba(2,8,23,.55))', animation: walking ? 'mtcCityBob .45s ease-in-out infinite' : undefined }}>
      <ellipse cx="50" cy="104" rx="26" ry="6" fill="rgba(2,8,23,.5)" />
      <ellipse cx="50" cy="104" rx="21" ry="5" fill="none" stroke="#34d399" strokeWidth="3"
        style={{ transformOrigin: '50px 104px', animation: 'mtcCityPulse 1.6s ease-out infinite' }} />
      <g style={{ transformOrigin: '50px 72px', animation: walking ? 'mtcCityWalk .45s ease-in-out infinite' : undefined }}>
        <path d="M50 72 L39 100" stroke="#1e3a5f" strokeWidth="10" strokeLinecap="round" />
      </g>
      <g style={{ transformOrigin: '50px 72px', animation: walking ? 'mtcCityWalk .45s ease-in-out infinite reverse' : undefined }}>
        <path d="M50 72 L61 100" stroke="#274b73" strokeWidth="10" strokeLinecap="round" />
      </g>
      {/* miękkie, zaokrąglone formy 3D CG, pluszowe matowe materiały */}
      <path d="M33 40 Q50 31 67 40 L64 74 Q50 80 36 74 Z" fill="#0e7490" stroke="#67e8f9" strokeWidth="2" />
      <path d="M36 46 L24 66" stroke="#f6cfa5" strokeWidth="9" strokeLinecap="round" />
      <path d="M64 46 L76 66" stroke="#f6cfa5" strokeWidth="9" strokeLinecap="round" />
      <rect x="58" y="42" width="15" height="22" rx="6" fill="#d97706" />
      <circle cx="50" cy="24" r="16" fill="#f6cfa5" />
      <path d="M34 22 Q50 4 66 22 L66 16 Q50 2 34 16 Z" fill="#1f2937" />
      <circle cx="44" cy="25" r="3.4" fill="#111827" /><circle cx="56" cy="25" r="3.4" fill="#111827" />
      <circle cx="45.2" cy="23.8" r="1.2" fill="#fff" /><circle cx="57.2" cy="23.8" r="1.2" fill="#fff" />
      <path d="M45 32 Q50 35 55 32" stroke="#b45309" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="50" cy="56" r="5" fill="#facc15" />
    </svg>
  </div>
);

/* ---------------- Miasto cyfrowe + lokalne przeszukiwanie ---------------- */

interface Card {
  id: string; name: string; subtitle: string; title: string; city: string;
  priceLabel: string; km: number | null; job?: JobItem; catalog?: GlobalCatalogEntry;
}

export interface DigitalCityProps {
  jobs: JobItem[];
  catalogItems: GlobalCatalogEntry[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onChangePillar: (p: WorldPillar) => void;
  userLocation: { lat: number; lng: number } | null;
  onSelectJob: (job: JobItem) => void;
  onChatJob: (job: JobItem) => void;
  onChatCatalog: (item: GlobalCatalogEntry) => void;
  nav: NavDrawerProps;
}

export const MtcDigitalCity: React.FC<DigitalCityProps> = ({
  jobs, catalogItems, searchQuery, onSearchChange, onChangePillar,
  userLocation, onSelectJob, onChatJob, onChatCatalog, nav,
}) => {
  const [category, setCategory] = useState<CityCategory>('ZLECENIA');
  const [radiusKm, setRadiusKm] = useState(10);
  const [cardIdx, setCardIdx] = useState(0);
  const [pos, setPos] = useState({ x: 50, y: 68 });
  const [walking, setWalking] = useState(false);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const origin = userLocation || { lat: 50.2912, lng: 19.563 }; // Olkusz (demo)

  useEffect(() => { setWalking(true); const t = setTimeout(() => setWalking(false), 1200); return () => clearTimeout(t); }, [pos]);

  const pickCategory = (c: CityCategory) => {
    setCategory(c); setCardIdx(0);
    if (c !== 'ZWIEDZANIE') onChangePillar(c);
  };

  const cards = useMemo<Card[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const within = (lat: number, lng: number) => {
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { ok: true, km: null as number | null };
      const km = haversineKm(origin, { lat, lng });
      return { ok: radiusKm >= 100 || km <= radiusKm, km };
    };
    if (category === 'NOCLEGI' || category === 'KOMUNIKACJA') {
      return catalogItems
        .filter((c) => c.pillar === category)
        .filter((c) => !q || `${c.title} ${c.city} ${c.hostName} ${c.detailsLine}`.toLowerCase().includes(q))
        .map((c) => ({ c, ...within(c.lat, c.lng) }))
        .filter((x) => x.ok)
        .sort((a, b) => (a.km ?? 1e9) - (b.km ?? 1e9))
        .map(({ c, km }) => ({
          id: c.id, name: c.hostName, subtitle: c.subtitle, title: c.title, city: c.city,
          priceLabel: c.priceLabel, km, catalog: c,
        }));
    }
    // ZLECENIA i ZWIEDZANIE: lokalne zlecenia jednodniowe (np. montaż półki)
    return jobs
      .filter((j) => !q || `${j.title} ${j.city} ${j.tag} ${j.counterpartyName}`.toLowerCase().includes(q))
      .map((j) => ({ j, ...within(j.lat, j.lng) }))
      .filter((x) => x.ok)
      .sort((a, b) => (a.km ?? 1e9) - (b.km ?? 1e9))
      .map(({ j, km }) => ({
        id: j.id, name: j.counterpartyName, subtitle: j.whenLabel, title: j.title, city: j.city,
        priceLabel: j.priceLabel, km, job: j,
      }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, jobs, catalogItems, searchQuery, radiusKm, userLocation]);

  const safeIdx = cards.length ? Math.min(cardIdx, cards.length - 1) : 0;
  const card = cards[safeIdx];

  const moveTo = (clientX: number, clientY: number) => {
    const el = sceneRef.current; if (!el) return;
    const r = el.getBoundingClientRect();
    setPos({
      x: Math.max(8, Math.min(92, ((clientX - r.left) / r.width) * 100)),
      y: Math.max(38, Math.min(88, ((clientY - r.top) / r.height) * 100)),
    });
  };
  const onKey = (e: React.KeyboardEvent) => {
    const step = 4; const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    setPos((p) => ({
      x: Math.max(8, Math.min(92, p.x + (k === 'a' || k === 'arrowleft' ? -step : k === 'd' || k === 'arrowright' ? step : 0))),
      y: Math.max(38, Math.min(88, p.y + (k === 'w' || k === 'arrowup' ? -step : k === 's' || k === 'arrowdown' ? step : 0))),
    }));
  };

  return (
    <section aria-label="Miasto cyfrowe MTC Work" className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <MtcNavDrawer {...nav} onCategory={pickCategory} />
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" onClick={() => pickCategory(c.id)} aria-pressed={category === c.id}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-black cursor-pointer ${category === c.id
              ? 'bg-cyan-400 text-slate-950 shadow' : 'border border-cyan-300/30 bg-slate-950/80 text-cyan-100'}`}>
            {c.icon} {c.label}
          </button>
        ))}
      </div>

      {/* Cyfrowa ulica z jednym awatarem */}
      <div ref={sceneRef} tabIndex={0} role="application"
        aria-label="Cyfrowa ulica miasta. Kliknij lub stuknij, aby poruszyć awatarem, albo użyj klawiszy WASD i strzałek."
        onClick={(e) => moveTo(e.clientX, e.clientY)} onKeyDown={onKey}
        className="relative h-[420px] overflow-hidden rounded-3xl border border-cyan-300/25 shadow-[0_12px_36px_rgba(2,8,23,0.45)] outline-none focus:ring-2 focus:ring-cyan-300"
        style={{ background: 'linear-gradient(180deg,#071b35 0%,#0b2a4a 42%,#123a5c 60%,#0a1f38 100%)' }}>
        <div className="absolute left-1/2 top-2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border border-cyan-300/30 bg-slate-950/85 px-3 py-1 text-[10px] font-black tracking-wide text-cyan-100">
          ULICA CYFROWA · {card ? card.city : 'Olkusz (Rynek)'} · Zoom 3D · demo
        </div>
        {/* budynki lewa/prawa perspektywa */}
        {[0, 1, 2, 3].map((i) => (
          <React.Fragment key={i}>
            <div className="absolute rounded-t-md border border-amber-200/20"
              style={{ left: `${i * 7}%`, bottom: `${30 + i * 4}%`, width: `${13 - i * 1.6}%`, height: `${46 - i * 6}%`,
                background: `linear-gradient(90deg,#2b2118,#4a3826 ${60 + i * 8}%,#1c2f47)`, transform: 'skewY(4deg)' }}>
              <div className="grid grid-cols-2 gap-1 p-1.5">
                {Array.from({ length: 8 }).map((_, w) => (
                  <span key={w} className="block h-2 rounded-[2px]" style={{ background: (w + i) % 3 ? 'rgba(253,224,171,.85)' : 'rgba(125,211,252,.5)' }} />
                ))}
              </div>
            </div>
            <div className="absolute rounded-t-md border border-amber-200/20"
              style={{ right: `${i * 7}%`, bottom: `${30 + i * 4}%`, width: `${13 - i * 1.6}%`, height: `${46 - i * 6}%`,
                background: `linear-gradient(270deg,#2b2118,#4a3826 ${60 + i * 8}%,#1c2f47)`, transform: 'skewY(-4deg)' }}>
              <div className="grid grid-cols-2 gap-1 p-1.5">
                {Array.from({ length: 8 }).map((_, w) => (
                  <span key={w} className="block h-2 rounded-[2px]" style={{ background: (w + i) % 4 ? 'rgba(253,224,171,.85)' : 'rgba(125,211,252,.5)' }} />
                ))}
              </div>
            </div>
          </React.Fragment>
        ))}
        {/* ulica + siatka cyfrowa */}
        <div className="absolute inset-x-0 bottom-0 h-[46%]"
          style={{ background: 'linear-gradient(180deg,#16324f,#081a30)', clipPath: 'polygon(38% 0,62% 0,100% 100%,0 100%)' }} />
        <svg className="absolute inset-x-0 bottom-0 h-[46%] w-full" viewBox="0 0 100 46" preserveAspectRatio="none" aria-hidden="true">
          {[6, 14, 24, 36].map((y) => <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="rgba(34,211,238,.45)" strokeWidth="0.35" />)}
          {[10, 30, 50, 70, 90].map((x) => <line key={x} x1="50" y1="0" x2={x} y2="46" stroke="rgba(34,211,238,.4)" strokeWidth="0.35" />)}
        </svg>
        {/* pineski ogłoszeń (lokalne wyniki) */}
        {cards.slice(0, 6).map((c, i) => (
          <button key={c.id} type="button" aria-label={`Oferta: ${c.title}, ${c.city}`}
            onClick={(e) => { e.stopPropagation(); setCardIdx(i); if (c.job) onSelectJob(c.job); }}
            className="absolute z-10 -translate-x-1/2 cursor-pointer rounded-full border border-cyan-300/70 bg-slate-950/90 px-2 py-0.5 text-[9px] font-black text-cyan-100 shadow"
            style={{ left: `${18 + (i % 3) * 32}%`, top: `${24 + Math.floor(i / 3) * 16}%` }}>
            {category === 'NOCLEGI' ? '🛏' : category === 'KOMUNIKACJA' ? '🚌' : '💼'} {c.title.slice(0, 20)}
          </button>
        ))}
        {/* jeden duży awatar */}
        <div className="absolute z-20 transition-all duration-700 ease-out"
          style={{ left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%,-100%)' }}>
          <BigAvatar walking={walking} />
        </div>
        <div className="absolute bottom-2 left-2 z-20 rounded-full bg-slate-950/85 px-2.5 py-1 text-[9.5px] font-bold text-slate-200">
          Klik / tap / WASD — awatar chodzi po mieście · START LIVE w budowie
        </div>
      </div>

      {/* Lokalne przeszukiwanie ofert */}
      <div className="rounded-2xl border border-cyan-300/20 bg-slate-950/90 p-2.5">
        <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2">
          <Search className="h-4 w-4 shrink-0 text-cyan-300" />
          <input value={searchQuery} onChange={(e) => { onSearchChange(e.target.value); setCardIdx(0); }}
            placeholder="Wpisz miasto, ulicę, kraj…" aria-label="Przeszukaj oferty lokalnie"
            className="w-full bg-transparent text-[12px] font-semibold text-white placeholder:text-slate-400 outline-none" />
          {searchQuery && (
            <button type="button" aria-label="Wyczyść wyszukiwanie" onClick={() => onSearchChange('')}
              className="text-slate-300 cursor-pointer"><X className="h-4 w-4" /></button>
          )}
        </label>
        <div className="mt-2 flex items-center gap-2 text-[11px] font-black text-cyan-100">
          <span>Promień</span>
          <input type="range" min={1} max={100} step={1} value={radiusKm} aria-label="Promień przeszukiwania w kilometrach"
            onChange={(e) => { setRadiusKm(Number(e.target.value)); setCardIdx(0); }} className="flex-1 accent-cyan-400" />
          <span className="min-w-[52px] text-right">{radiusKm >= 100 ? 'cały świat' : `${radiusKm} km`}</span>
        </div>
        <div className="mt-1 text-[10px] font-semibold text-slate-400">
          Przeszukiwanie lokalne (demo, bez backendu) · {cards.length} ofert w promieniu · oferty w trakcie rozwoju — „kiedyś zadzwonimy”
        </div>
      </div>

      {/* Karta wizytówki jak na zdjęciu 2 */}
      {card ? (
        <article aria-label={`Wizytówka ${safeIdx + 1} z ${cards.length}: ${card.name}`}
          className="rounded-3xl border border-slate-200 bg-white p-3 shadow dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-2 flex items-center justify-between text-[11px] font-black text-slate-500 dark:text-slate-300">
            <span>Wizytówka · {safeIdx + 1} / {cards.length}</span>
            <span className="flex gap-1.5">
              <button type="button" aria-label="Poprzednia oferta" disabled={safeIdx === 0}
                onClick={() => setCardIdx(Math.max(0, safeIdx - 1))}
                className="rounded-full border border-slate-300 p-1.5 disabled:opacity-35 cursor-pointer dark:border-slate-600"><ChevronLeft className="h-4 w-4" /></button>
              <button type="button" aria-label="Następna oferta" disabled={safeIdx >= cards.length - 1}
                onClick={() => setCardIdx(Math.min(cards.length - 1, safeIdx + 1))}
                className="rounded-full border border-slate-300 p-1.5 disabled:opacity-35 cursor-pointer dark:border-slate-600"><ChevronRight className="h-4 w-4" /></button>
            </span>
          </div>
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cyan-400 text-lg font-black text-slate-950">
              {card.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="truncate text-[15px] font-black text-slate-900 dark:text-white">{card.name}</h3>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-black text-amber-700">
                  <Star className="h-3 w-3" /> Opinie 5.0
                </span>
              </div>
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-300">
                {card.subtitle} · {card.priceLabel}{card.km != null ? ` · ${card.km < 1 ? '<1' : Math.round(card.km)} km` : ''}
              </div>
              <p className="mt-1 text-[13px] font-bold leading-snug text-slate-800 dark:text-slate-100">{card.title}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="rounded-full border border-slate-300 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:border-slate-600 dark:text-slate-200">📍 {card.city}</span>
                {card.job && (
                  <button type="button" onClick={() => onSelectJob(card.job as JobItem)}
                    className="rounded-full bg-amber-400 px-3 py-1.5 text-[11px] font-black text-slate-950 cursor-pointer">Przyjmij</button>
                )}
                <button type="button"
                  onClick={() => (card.job ? onChatJob(card.job) : card.catalog && onChatCatalog(card.catalog))}
                  className="ml-auto inline-flex items-center gap-1 rounded-full bg-cyan-400 px-3 py-1.5 text-[11px] font-black text-slate-950 cursor-pointer">
                  <Video className="h-3.5 w-3.5" /> Czat / Wideo
                </button>
              </div>
            </div>
          </div>
        </article>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-[12px] font-bold text-slate-500 dark:border-slate-600 dark:text-slate-300">
          Brak ofert w promieniu {radiusKm} km dla „{searchQuery}”. Zwiększ promień suwakiem albo wyczyść wyszukiwanie.
        </div>
      )}
    </section>
  );
};
