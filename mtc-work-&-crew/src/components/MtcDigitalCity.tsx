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
            <button type="button" className={item} onClick={go(onOpenGlobe)}><Globe2 className="h-4 w-4 text-cyan-300" /> Glob · 192 stolice „jak będziemy w strefie naborów pracowniczych, na pewno się odezwiemy”</button>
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
              Oferty w trakcie rozwoju — „jak będziemy w strefie naborów pracowniczych, na pewno się odezwiemy”. Przeszukiwanie działa lokalnie (demo).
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
  const [liveMode, setLiveMode] = useState(true); // tryb gry live 24/7: tylko tu awatar i messenger
  const [messengerOpen, setMessengerOpen] = useState(false);
  const [messages, setMessages] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [zoom, setZoom] = useState(1);
  const [region, setRegion] = useState('SWIAT');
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
    if (!liveMode) return;
    const step = 4; const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    setPos((p) => ({
      x: Math.max(8, Math.min(92, p.x + (k === 'a' || k === 'arrowleft' ? -step : k === 'd' || k === 'arrowright' ? step : 0))),
      y: Math.max(38, Math.min(88, p.y + (k === 'w' || k === 'arrowup' ? -step : k === 's' || k === 'arrowdown' ? step : 0))),
    }));
  };

  const REGIONS = [
    { id: 'SWIAT', label: '🌐 Świat' }, { id: 'POLSKA', label: '🇵🇱 Polska' },
    { id: 'NIEMCY', label: '🇩🇪 Niemcy' }, { id: 'HISZPANIA', label: '🇪🇸 Hiszpania' },
  ];
  const DEMO_PINS = [
    { label: 'Zlecenie:\nKierowca (240 Zł)', x: 22, y: 20, color: '#22d3ee', cat: 'ZLECENIA' as CityCategory },
    { label: 'Nocleg:\nHostelik MTC', x: 40, y: 26, color: '#facc15', cat: 'NOCLEGI' as CityCategory },
    { label: 'Zlecenie:\nBudowa / Remont', x: 56, y: 30, color: '#fb7185', cat: 'ZLECENIA' as CityCategory },
    { label: 'Transport:\nBus 10km', x: 66, y: 36, color: '#38bdf8', cat: 'KOMUNIKACJA' as CityCategory },
    { label: 'Zlecenie:\nKierowca (240', x: 84, y: 22, color: '#22d3ee', cat: 'ZLECENIA' as CityCategory },
  ];
  const DEMO_PEOPLE = [
    { name: 'MTC_Kamil', x: 30, y: 66, shirt: '#334155', icon: '💬' },
    { name: 'Chen_Li', x: 64, y: 60, shirt: '#9a3412', icon: '💬' },
    { name: 'Elena', x: 76, y: 68, shirt: '#7e22ce', icon: '📞' },
  ];

  return (
    <section aria-label="Miasto cyfrowe MTC Work — tryb gry live" className="space-y-2 rounded-[28px] border border-cyan-300/20 p-2.5 shadow-[0_16px_44px_rgba(2,8,23,0.55)]"
      style={{ background: 'linear-gradient(180deg,#0a1c33 0%,#061426 55%,#040d1d 100%)' }}>
      {/* Regiony 1:1 z grafiką */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {REGIONS.map((r) => (
          <button key={r.id} type="button" aria-pressed={region === r.id}
            onClick={() => { setRegion(r.id); if (r.id === 'SWIAT' || r.id === 'POLSKA') onSearchChange(''); }}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[11.5px] font-black cursor-pointer ${region === r.id
              ? 'bg-cyan-400/25 text-cyan-50 ring-1 ring-cyan-300' : 'bg-white/[0.06] text-slate-200 ring-1 ring-white/10'}`}>
            {r.label}
          </button>
        ))}
        <span className="ml-auto shrink-0 rounded-full px-2.5 py-1.5 text-[11.5px] font-black text-amber-200 ring-1 ring-amber-300/60">192</span>
      </div>
      {/* Zakładki 1:1 */}
      <div className="flex items-center gap-1 rounded-full bg-white/[0.05] p-1 ring-1 ring-white/10">
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" onClick={() => pickCategory(c.id)} aria-pressed={category === c.id}
            className={`flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-1 py-1.5 text-[11px] font-black cursor-pointer ${category === c.id
              ? 'bg-cyan-300 text-slate-950 shadow' : 'text-slate-200'}`}>
            {c.icon} {c.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1.5">
        <MtcNavDrawer {...nav} onCategory={pickCategory} />
        <button type="button" aria-pressed={liveMode} onClick={() => setLiveMode((v) => !v)}
          className={`ml-auto rounded-full px-3 py-1.5 text-[10.5px] font-black cursor-pointer ${liveMode
            ? 'bg-emerald-400 text-slate-950' : 'border border-emerald-300/50 text-emerald-200'}`}>
          {liveMode ? '● TRYB GRY LIVE 24/7 — awatar i messenger aktywne' : 'START LIVE 24/7'}
        </button>
      </div>

      {/* Scena 1:1: cyfrowe miasto 3D + nakładka */}
      <div className="relative">
        <div ref={sceneRef} tabIndex={0} role="application"
          aria-label="Cyfrowe miasto 3D, tryb gry live. Kliknij lub stuknij, aby poruszyć awatarem, albo użyj klawiszy WASD i strzałek."
          onClick={(e) => { if (liveMode) moveTo(e.clientX, e.clientY); }} onKeyDown={onKey}
          className="relative h-[520px] overflow-hidden rounded-[26px] border border-cyan-300/30 outline-none focus:ring-2 focus:ring-cyan-300"
          style={{ background: 'linear-gradient(180deg,#0b1e3a 0%,#12294d 34%,#1a3358 52%,#0a1c33 100%)' }}>
          <div className="absolute inset-0 transition-transform duration-300" style={{ transform: `scale(${zoom})`, transformOrigin: '50% 78%' }}>
            {/* kamienice lewa/prawa perspektywa */}
            {[0, 1, 2, 3, 4].map((i) => (
              <React.Fragment key={i}>
                <div className="absolute border border-amber-100/15"
                  style={{ left: `${i * 6.5}%`, bottom: `${34 + i * 3.4}%`, width: `${15 - i * 1.9}%`, height: `${52 - i * 6.5}%`,
                    background: `linear-gradient(90deg,#241a12,#57402a ${55 + i * 9}%,#2c3e57)`, transform: 'skewY(3deg)', borderRadius: 4 }}>
                  <div className="grid grid-cols-2 gap-1 p-1.5">
                    {Array.from({ length: 10 }).map((_, w) => (
                      <span key={w} className="block h-2.5 rounded-[2px]" style={{ background: (w + i) % 3 ? 'rgba(254,215,170,.9)' : 'rgba(125,211,252,.45)' }} />
                    ))}
                  </div>
                </div>
                <div className="absolute border border-amber-100/15"
                  style={{ right: `${i * 6.5}%`, bottom: `${34 + i * 3.4}%`, width: `${15 - i * 1.9}%`, height: `${52 - i * 6.5}%`,
                    background: `linear-gradient(270deg,#241a12,#57402a ${55 + i * 9}%,#2c3e57)`, transform: 'skewY(-3deg)', borderRadius: 4 }}>
                  <div className="grid grid-cols-2 gap-1 p-1.5">
                    {Array.from({ length: 10 }).map((_, w) => (
                      <span key={w} className="block h-2.5 rounded-[2px]" style={{ background: (w + i) % 4 ? 'rgba(254,215,170,.9)' : 'rgba(125,211,252,.45)' }} />
                    ))}
                  </div>
                </div>
              </React.Fragment>
            ))}
            {/* latarnie */}
            {[26, 38, 62, 74].map((x, i) => (
              <div key={x} className="absolute" style={{ left: `${x}%`, bottom: `${40 + (i % 2) * 7}%` }}>
                <div className="h-2 w-2 rounded-full bg-amber-200 shadow-[0_0_14px_6px_rgba(251,191,36,0.55)]" />
                <div className="mx-auto h-10 w-[2px] bg-slate-700" />
              </div>
            ))}
            {/* ulica + siatka cyfrowa */}
            <div className="absolute inset-x-0 bottom-0 h-[48%]"
              style={{ background: 'linear-gradient(180deg,#3a2f28,#191411 70%)', clipPath: 'polygon(40% 0,60% 0,100% 100%,0 100%)' }} />
            <svg className="absolute inset-x-0 bottom-0 h-[48%] w-full" viewBox="0 0 100 48" preserveAspectRatio="none" aria-hidden="true">
              {[5, 12, 21, 32, 44].map((y) => <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="rgba(103,232,249,.5)" strokeWidth="0.3" />)}
              {[2, 18, 34, 50, 66, 82, 98].map((x) => <line key={x} x1="50" y1="0" x2={x} y2="48" stroke="rgba(103,232,249,.45)" strokeWidth="0.3" />)}
              <polyline points="30,40 44,30 50,38 64,28 76,36" fill="none" stroke="rgba(52,211,153,.8)" strokeWidth="0.45" strokeDasharray="1.6 1.2" />
            </svg>
            {/* piny ogłoszeń z liniami, jak na grafice */}
            {DEMO_PINS.map((pin) => (
              <button key={pin.label} type="button" aria-label={pin.label.replace('\n', ' ')}
                onClick={(e) => { e.stopPropagation(); pickCategory(pin.cat); }}
                className="absolute z-10 -translate-x-1/2 cursor-pointer text-left"
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}>
                <span className="flex items-start gap-1">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] ring-2"
                    style={{ background: 'rgba(2,8,23,.9)', color: pin.color, ['--tw-ring-color' as string]: pin.color }}>
                    {pin.cat === 'NOCLEGI' ? '🛏' : pin.cat === 'KOMUNIKACJA' ? '🚌' : '💼'}
                  </span>
                  <span className="whitespace-pre-line text-[9.5px] font-bold leading-tight text-slate-100" style={{ textShadow: '0 1px 4px #000' }}>{pin.label}</span>
                </span>
                <span className="mx-auto mt-0.5 block h-16 w-[1.5px]" style={{ background: `linear-gradient(180deg,${pin.color},transparent)` }} />
                <span className="mx-auto block h-1.5 w-1.5 rounded-full" style={{ background: pin.color }} />
              </button>
            ))}
            {/* demo osoby + messenger: tylko tryb gry live */}
            {liveMode && DEMO_PEOPLE.map((person) => (
              <div key={person.name} className="absolute z-10 -translate-x-1/2 text-center" style={{ left: `${person.x}%`, top: `${person.y}%` }}>
                <div className="mb-0.5 inline-flex items-center gap-1 rounded-full bg-slate-950/85 px-2 py-0.5 text-[9.5px] font-black text-slate-100 ring-1 ring-cyan-300/40">
                  {person.name} <span aria-hidden="true">{person.icon}</span>
                </div>
                <svg width="44" height="62" viewBox="0 0 44 62" role="img" aria-label={`Demo osoba ${person.name}`} className="mx-auto block">
                  <ellipse cx="22" cy="58" rx="14" ry="3.5" fill="none" stroke="#22d3ee" strokeWidth="2" />
                  <path d="M22 34 L16 56 M22 34 L28 56" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
                  <path d="M14 16 Q22 12 30 16 L28 36 Q22 39 16 36 Z" fill={person.shirt} />
                  <circle cx="22" cy="9" r="6.5" fill="#f2c79b" />
                  <path d="M15.5 8 Q22 1 28.5 8 L28.5 5 Q22 0 15.5 5 Z" fill="#1f2937" />
                </svg>
              </div>
            ))}
            {liveMode && (
              <>
                <div className="absolute z-20 -translate-x-1/2 text-center" style={{ left: '50%', top: '52%' }}>
                  <div className="rounded-md bg-emerald-500/90 px-2 py-0.5 text-[9px] font-black tracking-wide text-slate-950">START LIVE • AVATAR</div>
                  <button type="button" onClick={(e) => { e.stopPropagation(); setMessengerOpen((v) => !v); }}
                    aria-label="Messenger live z translatorem PL CN"
                    className="mt-1 block cursor-pointer rounded-xl border border-cyan-300/60 bg-slate-950/90 px-3 py-1.5 text-left shadow">
                    <span className="block text-[10.5px] font-black text-cyan-100">[PL ⇄ CN]</span>
                    <span className="block text-[10.5px] font-bold text-slate-100">Rozmowa na żywo 🎙</span>
                    <span className="block text-[10px] tracking-[0.2em] text-cyan-300">▂▅▃▇▅▂▆▃</span>
                  </button>
                </div>
                <div className="absolute z-20 transition-all duration-700 ease-out"
                  style={{ left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%,-100%)' }}>
                  <BigAvatar walking={walking} />
                </div>
              </>
            )}
          </div>
          <div className="absolute left-1/2 top-2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full border border-cyan-300/30 bg-slate-950/85 px-3 py-1 text-[10px] font-black tracking-wide text-cyan-100">
            LIVE STREET VIEW • {card ? card.city : 'Olkusz (Rynek)'} | Zoom 3D
          </div>
          <div className="absolute right-2 top-2 z-30 flex h-11 w-11 items-center justify-center rounded-lg border border-cyan-300/30 bg-slate-900/80 text-cyan-200" aria-hidden="true">
            <MapIcon className="h-5 w-5" />
          </div>
          <button type="button" aria-label="Poprzednia oferta" onClick={(e) => { e.stopPropagation(); setCardIdx(Math.max(0, safeIdx - 1)); }}
            className="absolute left-2 top-1/2 z-30 -translate-y-1/2 cursor-pointer rounded-full bg-slate-950/70 p-2 text-white ring-1 ring-white/20"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" aria-label="Następna oferta" onClick={(e) => { e.stopPropagation(); setCardIdx(Math.min(Math.max(cards.length - 1, 0), safeIdx + 1)); }}
            className="absolute right-2 top-1/2 z-30 -translate-y-1/2 cursor-pointer rounded-full bg-slate-950/70 p-2 text-white ring-1 ring-white/20"><ChevronRight className="h-4 w-4" /></button>
          {!liveMode && (
            <div className="absolute bottom-3 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-950/90 px-3 py-1.5 text-[10px] font-black text-emerald-200 ring-1 ring-emerald-300/40">
              Awatar i messenger działają tylko w trybie gry live 24/7
            </div>
          )}
        </div>
        {/* boczne przyciski 1:1 */}
        <div className="absolute -left-1 top-[38%] z-40 flex flex-col items-center gap-2">
          <div className="flex h-24 w-6 items-end justify-center rounded-full bg-slate-900/80 pb-2 ring-1 ring-white/15" aria-hidden="true">
            <div className="h-14 w-1.5 rounded-full bg-gradient-to-t from-amber-400 via-cyan-300 to-slate-600" />
          </div>
          <button type="button" onClick={() => nav.onModule('DAM_PRACE')}
            className="cursor-pointer rounded-full bg-amber-300 px-2 py-4 text-[12px] font-black text-slate-950 shadow [writing-mode:vertical-rl]">
            Dam pracę
          </button>
        </div>
        <div className="absolute -right-1 top-[38%] z-40 flex flex-col items-center gap-2">
          <div className="flex flex-col overflow-hidden rounded-full bg-slate-900/85 ring-1 ring-white/15">
            <button type="button" aria-label="Przybliż" onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(2)))}
              className="cursor-pointer px-2.5 py-2 text-lg font-black text-white">+</button>
            <button type="button" aria-label="Oddal" onClick={() => setZoom((z) => Math.max(1, +(z - 0.1).toFixed(2)))}
              className="cursor-pointer border-t border-white/10 px-2.5 py-2 text-lg font-black text-white">−</button>
          </div>
          <button type="button" aria-label="Tryb gry live" aria-pressed={liveMode} onClick={() => setLiveMode((v) => !v)}
            className="cursor-pointer rounded-full bg-slate-900/85 p-2.5 text-cyan-200 ring-1 ring-white/15"><Navigation className="h-4 w-4" /></button>
          <button type="button" onClick={() => nav.onModule('SZUKAM_ZAJECIA')}
            className="cursor-pointer rounded-full bg-slate-800 px-2 py-4 text-[12px] font-black text-white shadow ring-1 ring-white/15 [writing-mode:vertical-rl]">
            Szukam
          </button>
        </div>
      </div>

      {/* Messenger: tylko tryb gry live */}
      {liveMode && messengerOpen && (
        <div className="rounded-2xl border border-cyan-300/25 bg-slate-950/95 p-2.5" aria-label="Messenger live z translatorem">
          <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-black text-cyan-100">
            <span>Messenger live · [PL ⇄ CN] translator · demo</span>
            <button type="button" aria-label="Zamknij messenger" onClick={() => setMessengerOpen(false)} className="cursor-pointer text-slate-300"><X className="h-4 w-4" /></button>
          </div>
          <div className="max-h-28 space-y-1 overflow-y-auto text-[11.5px] font-semibold text-slate-100">
            <p className="rounded-xl bg-white/[0.06] px-2.5 py-1.5">Chen_Li: 你好！(Cześć! — przetłumaczono na PL)</p>
            {messages.map((m, i) => <p key={i} className="ml-auto w-fit rounded-xl bg-cyan-400/20 px-2.5 py-1.5">Ty: {m}</p>)}
          </div>
          <form className="mt-2 flex gap-1.5" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) { setMessages((prev) => [...prev, draft.trim()]); setDraft(''); } }}>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Napisz wiadomość… (demo, lokalnie)"
              aria-label="Wiadomość messenger live" className="flex-1 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-[12px] font-semibold text-white placeholder:text-slate-400 outline-none" />
            <button type="submit" className="cursor-pointer rounded-xl bg-cyan-300 px-3 py-2 text-[11px] font-black text-slate-950">Wyślij</button>
          </form>
        </div>
      )}

      {/* Wyszukiwarka + promień 1:1 */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-2.5">
        <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-cyan-300" />
          <input value={searchQuery} onChange={(e) => { onSearchChange(e.target.value); setCardIdx(0); }}
            placeholder="Wpisz miasto, ulicę, kraj…" aria-label="Przeszukaj oferty lokalnie"
            className="w-full bg-transparent text-[12.5px] font-semibold text-white placeholder:text-slate-400 outline-none" />
          {searchQuery && (
            <button type="button" aria-label="Wyczyść wyszukiwanie" onClick={() => onSearchChange('')}
              className="cursor-pointer text-slate-300"><X className="h-4 w-4" /></button>
          )}
        </label>
        <div className="mt-2 flex items-center gap-2 text-[11px] font-black text-cyan-100">
          <span aria-hidden="true">←</span>
          <input type="range" min={1} max={100} step={1} value={radiusKm} aria-label="Promień przeszukiwania w kilometrach"
            onChange={(e) => { setRadiusKm(Number(e.target.value)); setCardIdx(0); }} className="flex-1 accent-amber-400" />
          <span aria-hidden="true">→</span>
          <span className="min-w-[58px] text-right text-amber-300">{radiusKm >= 100 ? 'cały świat' : `${radiusKm} km`}</span>
        </div>
        <div className="mt-1 text-[10px] font-semibold text-slate-400">
          {cards.length} ofert w promieniu · oferty w trakcie rozwoju — „jak będziemy w strefie naborów pracowniczych, na pewno się odezwiemy”
        </div>
      </div>

      {/* Karta ogłoszenia na dole 1:1 */}
      {card ? (
        <article aria-label={`Ogłoszenie ${safeIdx + 1} z ${cards.length}: ${card.title}`}
          className="rounded-2xl border border-white/10 bg-white/[0.04] p-2.5">
          <div className="mb-2 flex items-center justify-between text-[10.5px] font-black tracking-wide text-slate-300">
            <span>OGŁOSZENIA / OFERTY PRACY</span>
            <span className="flex items-center gap-1.5">Wizytówka • {safeIdx + 1} / {cards.length}
              <button type="button" aria-label="Poprzednia oferta" disabled={safeIdx === 0} onClick={() => setCardIdx(Math.max(0, safeIdx - 1))}
                className="cursor-pointer rounded-full border border-white/15 p-1 disabled:opacity-35"><ChevronLeft className="h-3.5 w-3.5" /></button>
              <button type="button" aria-label="Następna oferta" disabled={safeIdx >= cards.length - 1} onClick={() => setCardIdx(Math.min(cards.length - 1, safeIdx + 1))}
                className="cursor-pointer rounded-full border border-white/15 p-1 disabled:opacity-35"><ChevronRight className="h-3.5 w-3.5" /></button>
            </span>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-slate-950/60 p-2.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-400/20 text-cyan-200">
              <Briefcase className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-[13.5px] font-black text-white">Praca • {card.title}</h3>
              <div className="truncate text-[11px] font-semibold text-slate-300">
                {card.city} • do {radiusKm >= 100 ? '∞' : radiusKm} km | {card.subtitle} - {card.priceLabel}
              </div>
              <div className="mt-0.5 flex items-center gap-1 text-[10px] font-bold text-amber-300"><Star className="h-3 w-3" /> {card.name}</div>
            </div>
            {card.job && (
              <button type="button" onClick={() => onSelectJob(card.job as JobItem)}
                className="shrink-0 cursor-pointer rounded-full bg-amber-400 px-3 py-1.5 text-[11px] font-black text-slate-950">Przyjmij</button>
            )}
            {liveMode && (
              <button type="button" onClick={() => (card.job ? onChatJob(card.job) : card.catalog && onChatCatalog(card.catalog))}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-cyan-300 px-3 py-1.5 text-[11px] font-black text-slate-950">
                <Video className="h-3.5 w-3.5" /> Czat
              </button>
            )}
          </div>
        </article>
      ) : (
        <div className="rounded-2xl border border-dashed border-white/15 p-4 text-center text-[12px] font-bold text-slate-300">
          Brak ofert w promieniu {radiusKm} km dla „{searchQuery}”. Zwiększ promień suwakiem albo wyczyść wyszukiwanie.
        </div>
      )}
    </section>
  );
};
