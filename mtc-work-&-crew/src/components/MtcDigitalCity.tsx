import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BedDouble, Briefcase, Bus, ChevronDown, ChevronLeft, ChevronRight, ChevronUp,
  Compass, Globe2, Map as MapIcon, Menu, MessageCircle, Navigation, Orbit,
  Search, Shirt, Star, Video, X, UserPlus, Camera, KeyRound, Wifi, TrainFront, Route, Wrench, Hammer, Landmark, Coffee,
} from 'lucide-react';
import type { AnnouncementModule, JobItem } from '../types/jobs';
import type { GlobalCatalogEntry, WorldPillar } from '../data/globalCatalog';

/**
 * MTC Work — tryb gry live 24/7 (korekta Mikro 2026-12-31):
 * - w trybie gry wszystkie menu/opcje chowają się szufladkowo: funkcje mapy
 *   w przezroczystym pasku u samej góry, reszta w dolnym pasku menu,
 *   który sam się chowa (auto-hide) i wraca na tap/ruch;
 * - mapa/globus na cały ekran smartfona, bez ram, pełna przezroczystość UI;
 * - galaktyka: nakładka kosmosu (gwiazdy/mgławice) rozkładana ruchem
 *   smartfona (DeviceOrientation, zgoda systemu) + fallback dotykowy;
 * - awatar, demo osoby i messenger działają tylko w trybie gry live;
 *   poza trybem gry normalny interfejs bez dublujących się awatarów.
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
        className="inline-flex items-center gap-1.5 rounded-full bg-black/30 px-3 py-1.5 text-[11px] font-black text-white backdrop-blur-md cursor-pointer">
        <Menu className="h-4 w-4" /> Menu
      </button>
      {open && (
        <div className="fixed inset-0 z-[120]" role="dialog" aria-label="Menu nawigacji MTC Work">
          <button type="button" aria-label="Zamknij menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/40 cursor-pointer" />
          <aside className="absolute inset-y-0 left-0 w-[272px] max-w-[86vw] overflow-y-auto bg-slate-950/85 p-3 shadow-2xl backdrop-blur-xl">
            <div className="mb-2 flex items-center justify-between">
              <div>
                <div className="text-[9px] font-black uppercase tracking-[0.2em] text-cyan-300/80">MTC Work &amp; Crew</div>
                <div className="text-sm font-black text-white">Nawigacja</div>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Zamknij"
                className="rounded-full bg-white/10 p-1.5 text-slate-200 cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="mb-1 px-1 text-[9px] font-black uppercase tracking-widest text-slate-400">Widok mapy</div>
            <button type="button" className={item} onClick={go(onOpenGlobe)}><Globe2 className="h-4 w-4 text-cyan-300" /> Glob · 192 stolice „jak będziemy w strefie naborów pracowniczych, na pewno się odezwiemy”</button>
            <button type="button" className={item} onClick={go(onOpenCity)}><Navigation className="h-4 w-4 text-emerald-300" /> Miasto cyfrowe · tryb gry live</button>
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
    <style>{`@keyframes mtcCityWalk{0%,100%{transform:rotate(18deg)}50%{transform:rotate(-18deg)}}@keyframes mtcCityBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}@keyframes mtcCityPulse{0%{transform:scale(.75);opacity:.9}100%{transform:scale(1.6);opacity:0}}@keyframes mtcTwinkle{0%,100%{opacity:.25}50%{opacity:1}}`}</style>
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
      <path d="M33 40 Q50 31 67 40 L64 74 Q50 80 36 74 Z" fill="#0e7490" stroke="#67e8f9" strokeWidth="2" />
      <path d="M36 46 L24 66" stroke="#f6cfa5" strokeWidth="9" strokeLinecap="round" />
      <path d="M64 46 L76 66" stroke="#f6cfa5" strokeWidth="9" strokeLinecap="round" />
      {/* widok od tyłu: plecak, tył głowy, bez twarzy */}
      <rect x="38" y="38" width="24" height="30" rx="8" fill="#d97706" stroke="#fbbf24" strokeWidth="2" />
      <rect x="43" y="45" width="14" height="12" rx="4" fill="#92400e" />
      <circle cx="50" cy="56" r="4" fill="#facc15" />
      <circle cx="50" cy="24" r="16" fill="#f6cfa5" />
      <path d="M34 26 Q32 6 50 6 Q68 6 66 26 Q66 38 58 36 Q50 40 42 36 Q34 38 34 26 Z" fill="#1f2937" />
    </svg>
  </div>
);

/* ---------------- Galaktyka: nakładka kosmosu ---------------- */

const STARS = Array.from({ length: 240 }, (_, i) => {
  const seed = (i * 2654435761) % 10000;
  return {
    x: (seed % 1000) / 10,
    y: ((seed * 7) % 1000) / 10,
    r: 0.6 + ((seed * 13) % 18) / 10,
    depth: 0.3 + ((seed * 29) % 70) / 100,
    delay: ((seed * 3) % 30) / 10,
  };
});

const GalaxyOverlay: React.FC<{ tilt: { x: number; y: number }; spread: number }> = ({ tilt, spread }) => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true"
    style={{ background: 'radial-gradient(ellipse at 50% 120%, rgba(56,189,248,.28), transparent 55%), radial-gradient(ellipse at 15% 10%, rgba(168,85,247,.30), transparent 50%), radial-gradient(ellipse at 85% 20%, rgba(236,72,153,.20), transparent 50%), linear-gradient(180deg,#01030d 0%,#050b24 45%,#0a1230 100%)' }}>
    {/* mgławice / ramię galaktyki */}
    <div className="absolute left-1/2 top-1/2 h-[140vmax] w-[140vmax] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70"
      style={{
        transform: `translate(calc(-50% + ${tilt.x * -18}px), calc(-50% + ${tilt.y * -18}px)) rotate(${tilt.x * 1.6}deg) scale(${1 + spread * 0.55})`,
        background: 'conic-gradient(from 20deg, transparent 0deg, rgba(125,211,252,.20) 40deg, transparent 90deg, rgba(192,132,252,.18) 150deg, transparent 210deg, rgba(52,211,153,.14) 280deg, transparent 340deg)',
        filter: 'blur(28px)',
        transition: 'transform .25s ease-out',
      }} />
    <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
      {STARS.map((s, i) => (
        <circle key={i}
          cx={50 + (s.x - 50) * (1 + spread * s.depth) + tilt.x * s.depth * 1.4}
          cy={50 + (s.y - 50) * (1 + spread * s.depth) + tilt.y * s.depth * 1.4}
          r={s.r / 6} fill="#fff"
          style={{ animation: `mtcTwinkle ${2.4 + s.delay}s ease-in-out ${s.delay}s infinite` }} />
      ))}
    </svg>
    <div className="absolute left-1/2 top-[16%] -translate-x-1/2 text-center"
      style={{ transform: `translate(calc(-50% + ${tilt.x * 10}px), ${tilt.y * 10}px)`, transition: 'transform .25s ease-out' }}>
      <div className="text-[10px] font-black uppercase tracking-[0.35em] text-cyan-100/90" style={{ textShadow: '0 0 18px rgba(103,232,249,.9)' }}>
        Galaktyka MTC · 192 stolice
      </div>
      <div className="mt-1 text-[10px] font-bold text-slate-200/80">Ruszaj smartfonem — kosmos rozkłada się z Tobą</div>
    </div>
  </div>
);

/* Globus w kosmosie 1:1 z grafiką referencyjną: świecąca Ziemia,
   orbity, piny stolic, awatar na Europie, START LIVE, [PL ⇄ CN]. */
const GlobeInGalaxy: React.FC<{ tilt: { x: number; y: number }; spread: number }> = ({ tilt, spread }) => (
  <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center" aria-hidden="true">
    <div className="relative" style={{
      width: 'min(88vw, 430px)', height: 'min(88vw, 430px)',
      transform: `translate(${tilt.x * 22}px, ${tilt.y * 16}px) scale(${1 + spread * 0.18})`,
      transition: 'transform .25s ease-out',
    }}>
      {/* orbity */}
      <div className="absolute inset-[-9%] rounded-full border border-cyan-300/35" style={{ transform: 'rotate(-18deg) scaleY(.42)' }} />
      <div className="absolute inset-[-13%] rounded-full border border-cyan-200/25" style={{ transform: 'rotate(24deg) scaleY(.38)' }} />
      <div className="absolute inset-[-5%] rounded-full border border-sky-300/20" style={{ transform: 'rotate(62deg) scaleY(.5)' }} />
      {/* sfera Ziemi */}
      <div className="absolute inset-0 overflow-hidden rounded-full"
        style={{
          background: 'radial-gradient(circle at 38% 30%, rgba(186,230,253,.95), rgba(56,130,190,.92) 34%, rgba(14,60,110,.96) 62%, rgba(3,18,42,1) 88%)',
          boxShadow: '0 0 70px 12px rgba(56,189,248,.45), inset -34px -24px 70px rgba(1,6,20,.85), inset 18px 14px 44px rgba(186,230,253,.35)',
        }}>
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 200 200">
          {/* kontynenty: Europa/Afryka/Azja/Ameryki, styl cyfrowej mapy */}
          <g fill="rgba(203,225,245,.88)" stroke="rgba(125,211,252,.75)" strokeWidth="0.7">
            <path d="M86 34 L104 26 L118 34 L112 46 L122 52 L108 60 L96 54 L88 62 L80 50 L74 40 Z" />
            <path d="M88 66 L108 62 L118 76 L112 104 L100 128 L90 108 L82 84 Z" />
            <path d="M122 40 L152 30 L172 48 L160 66 L138 62 L126 74 L118 56 Z" />
            <path d="M30 52 L56 40 L66 56 L52 72 L36 68 Z" />
            <path d="M46 82 L62 84 L58 112 L46 128 L38 102 Z" />
            <path d="M148 104 L168 100 L174 116 L156 124 Z" />
          </g>
          <g stroke="rgba(147,197,253,.35)" strokeWidth="0.5" fill="none">
            {[40, 70, 100, 130, 160].map((y) => <path key={y} d={`M8 ${y} Q100 ${y + 16} 192 ${y}`} />)}
            {[40, 70, 100, 130, 160].map((x) => <path key={x} d={`M${x} 6 Q${x + (x < 100 ? -18 : 18)} 100 ${x} 194`} />)}
          </g>
          {/* piny stolic */}
          {[[96, 44], [104, 52], [88, 58], [128, 48], [146, 58], [100, 92], [52, 60], [50, 104], [160, 112], [76, 36], [116, 70], [134, 84]].map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r="4.5" fill={i % 3 ? 'rgba(34,211,238,.28)' : 'rgba(250,204,21,.30)'} />
              <circle cx={x} cy={y} r="1.9" fill={i % 3 ? '#22d3ee' : '#facc15'} />
            </g>
          ))}
        </svg>
        <div className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(circle at 30% 24%, rgba(255,255,255,.34), transparent 42%)' }} />
      </div>
      {/* awatar na Europie + START LIVE + translator */}
      <div className="absolute left-[47%] top-[24%] -translate-x-1/2 text-center">
        <div className="mb-1 whitespace-nowrap rounded-md bg-slate-950/70 px-1.5 py-0.5 text-[8.5px] font-black text-cyan-100 backdrop-blur-sm">PL ⇄ CN ▂▅▃</div>
        <svg width="34" height="52" viewBox="0 0 44 62" className="mx-auto block" role="img" aria-label="Awatar na Europie">
          <ellipse cx="22" cy="58" rx="14" ry="3.5" fill="none" stroke="#34d399" strokeWidth="2.4" />
          <path d="M22 34 L16 56 M22 34 L28 56" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" />
          <path d="M14 16 Q22 12 30 16 L28 36 Q22 39 16 36 Z" fill="#1e3a5f" />
          <circle cx="22" cy="9" r="6.5" fill="#f2c79b" />
          <path d="M15.5 8 Q22 1 28.5 8 L28.5 5 Q22 0 15.5 5 Z" fill="#111827" />
        </svg>
        <div className="mt-0.5 whitespace-nowrap rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[9px] font-black tracking-wide text-cyan-50 backdrop-blur-sm">START LIVE</div>
      </div>
    </div>
  </div>
);

/* ---------------- Tryb gry / miasto cyfrowe ---------------- */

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
  onLiveModeChange?: (live: boolean) => void;
  nav: NavDrawerProps;
}

export const MtcDigitalCity: React.FC<DigitalCityProps> = ({
  jobs, catalogItems, searchQuery, onSearchChange, onChangePillar,
  userLocation, onSelectJob, onChatJob, onChatCatalog, onLiveModeChange, nav,
}) => {
  const [category, setCategory] = useState<CityCategory>('ZLECENIA');
  const [radiusKm, setRadiusKm] = useState(10);
  const [cardIdx, setCardIdx] = useState(0);
  const [pos, setPos] = useState({ x: 50, y: 68 });
  const [walking, setWalking] = useState(false);
  const [liveMode, setLiveMode] = useState(true); // tryb gry live 24/7
  const [messengerOpen, setMessengerOpen] = useState(false);
  const [messages, setMessages] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [zoom, setZoom] = useState(1);
  const [region, setRegion] = useState('SWIAT');
  const [galaxy, setGalaxy] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [spread, setSpread] = useState(0);
  const [motionNote, setMotionNote] = useState('');
  const [barsVisible, setBarsVisible] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<string | null>(null);
  const [friends, setFriends] = useState<string[]>([]);
  const [friendNote, setFriendNote] = useState('');
  const [peoplePos, setPeoplePos] = useState([
    { name: 'MTC_Kamil', x: 30, y: 66, shirt: '#334155', icon: '💬', vx: 0.22 },
    { name: 'Chen_Li', x: 64, y: 60, shirt: '#9a3412', icon: '💬', vx: -0.18 },
    { name: 'Elena', x: 76, y: 70, shirt: '#7e22ce', icon: '📞', vx: 0.15 },
  ]);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const hideTimer = useRef<number | null>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const origin = userLocation || { lat: 50.2912, lng: 19.563 }; // Olkusz (demo)

  useEffect(() => { onLiveModeChange?.(liveMode); }, [liveMode, onLiveModeChange]);
  useEffect(() => {
    if (!liveMode) return undefined;
    const id = window.setInterval(() => {
      setPeoplePos((prev) => prev.map((person) => {
        let x = person.x + person.vx;
        let vx = person.vx;
        if (x < 14 || x > 88) { vx = -vx; x = Math.max(14, Math.min(88, x)); }
        return { ...person, x, vx, y: person.y + Math.sin(Date.now() / 900 + x) * 0.03 };
      }));
    }, 90);
    return () => window.clearInterval(id);
  }, [liveMode]);
  useEffect(() => { setWalking(true); const t = setTimeout(() => setWalking(false), 1200); return () => clearTimeout(t); }, [pos]);

  /* auto-hide pasków w trybie gry: pokazują się na tap/ruch, chowają po 3,5 s */
  const pokeBars = useCallback(() => {
    setBarsVisible(true);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => { setBarsVisible(false); setDrawerOpen(false); }, 3500);
  }, []);
  useEffect(() => {
    if (!liveMode) return undefined;
    pokeBars();
    return () => { if (hideTimer.current) window.clearTimeout(hideTimer.current); };
  }, [liveMode, pokeBars]);

  /* ruch smartfona -> galaktyka (DeviceOrientation) */
  useEffect(() => {
    if (!galaxy) return undefined;
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      const x = Math.max(-1, Math.min(1, e.gamma / 35));
      const y = Math.max(-1, Math.min(1, (e.beta - 45) / 35));
      setTilt({ x, y });
      setSpread(Math.min(1, Math.hypot(x, y)));
    };
    window.addEventListener('deviceorientation', onOrient);
    return () => window.removeEventListener('deviceorientation', onOrient);
  }, [galaxy]);

  const toggleGalaxy = async () => {
    if (galaxy) { setGalaxy(false); setSpread(0); setTilt({ x: 0, y: 0 }); return; }
    setGalaxy(true);
    const DOE = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    } | undefined;
    if (DOE && typeof DOE.requestPermission === 'function') {
      try {
        const res = await DOE.requestPermission();
        setMotionNote(res === 'granted'
          ? 'Ruch smartfona aktywny — obracaj telefonem.'
          : 'Brak zgody na ruch — przeciągaj palcem po kosmosie.');
      } catch {
        setMotionNote('Przeciągaj palcem po kosmosie, aby rozłożyć galaktykę.');
      }
    } else {
      setMotionNote('Ruszaj smartfonem albo przeciągaj palcem po kosmosie.');
    }
    pokeBars();
  };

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
  /* fallback dotykowy galaktyki: przeciąganie rozkłada kosmos */
  const onPointerDown = (e: React.PointerEvent) => { dragRef.current = { x: e.clientX, y: e.clientY }; };
  const onPointerMove = (e: React.PointerEvent) => {
    pokeBars();
    if (!galaxy || !dragRef.current || e.buttons === 0) return;
    const dx = (e.clientX - dragRef.current.x) / 160;
    const dy = (e.clientY - dragRef.current.y) / 160;
    const x = Math.max(-1, Math.min(1, dx));
    const y = Math.max(-1, Math.min(1, dy));
    setTilt({ x, y });
    setSpread(Math.min(1, Math.hypot(x, y)));
  };

  const REGIONS = [
    { id: 'SWIAT', label: '🌐 Świat' }, { id: 'POLSKA', label: '🇵🇱 Polska' },
    { id: 'NIEMCY', label: '🇩🇪 Niemcy' }, { id: 'HISZPANIA', label: '🇪🇸 Hiszpania' },
  ];
  const CATEGORY_ICONS: Record<CityCategory, Array<{ label: string; icon: React.ReactNode; query: string }>> = {
    ZLECENIA: [
      { label: 'Kierowca', icon: <Briefcase className="h-4 w-4" />, query: 'kierowca' },
      { label: 'Budowa', icon: <Hammer className="h-4 w-4" />, query: 'budowa' },
      { label: 'Remont', icon: <Wrench className="h-4 w-4" />, query: 'remont' },
      { label: 'Wszystkie', icon: <Search className="h-4 w-4" />, query: '' },
    ],
    NOCLEGI: [
      { label: 'Hostel', icon: <BedDouble className="h-4 w-4" />, query: 'hostel' },
      { label: 'Klucz', icon: <KeyRound className="h-4 w-4" />, query: '' },
      { label: 'Wi-Fi', icon: <Wifi className="h-4 w-4" />, query: '' },
      { label: 'Kawa', icon: <Coffee className="h-4 w-4" />, query: '' },
    ],
    KOMUNIKACJA: [
      { label: 'Bus', icon: <Bus className="h-4 w-4" />, query: 'bus' },
      { label: 'Pociąg', icon: <TrainFront className="h-4 w-4" />, query: '' },
      { label: 'Trasa', icon: <Route className="h-4 w-4" />, query: '' },
      { label: 'Mapa', icon: <MapIcon className="h-4 w-4" />, query: '' },
    ],
    ZWIEDZANIE: [
      { label: 'Rynek', icon: <Landmark className="h-4 w-4" />, query: 'rynek' },
      { label: 'Foto', icon: <Camera className="h-4 w-4" />, query: '' },
      { label: 'Kompas', icon: <Compass className="h-4 w-4" />, query: '' },
      { label: 'Mapa', icon: <MapIcon className="h-4 w-4" />, query: '' },
    ],
  };
  const DEMO_PINS = [
    { label: 'Zlecenie:\nKierowca (240 Zł)', x: 22, y: 20, color: '#22d3ee', cat: 'ZLECENIA' as CityCategory },
    { label: 'Nocleg:\nHostelik MTC', x: 40, y: 26, color: '#facc15', cat: 'NOCLEGI' as CityCategory },
    { label: 'Zlecenie:\nBudowa / Remont', x: 56, y: 30, color: '#fb7185', cat: 'ZLECENIA' as CityCategory },
    { label: 'Transport:\nBus 10km', x: 66, y: 36, color: '#38bdf8', cat: 'KOMUNIKACJA' as CityCategory },
    { label: 'Zlecenie:\nKierowca (240', x: 84, y: 22, color: '#22d3ee', cat: 'ZLECENIA' as CityCategory },
  ];

  const glass = 'border border-cyan-300/25 bg-[#04101f]/70 shadow-[0_10px_34px_rgba(2,8,23,0.55)] backdrop-blur-xl';
  const barAnim = 'transition-all duration-500 ease-out';

  const searchBlock = (
    <div className={`rounded-2xl p-2.5 ${glass}`}>
      <label className="flex items-center gap-2 rounded-xl bg-black/30 px-3 py-2.5">
        <Search className="h-4 w-4 shrink-0 text-cyan-300" />
        <input value={searchQuery} onChange={(e) => { onSearchChange(e.target.value); setCardIdx(0); }}
          placeholder="Wpisz miasto, ulicę, kraj…" aria-label="Przeszukaj oferty lokalnie"
          className="w-full bg-transparent text-[12.5px] font-semibold text-white placeholder:text-slate-300 outline-none" />
        {searchQuery && (
          <button type="button" aria-label="Wyczyść wyszukiwanie" onClick={() => onSearchChange('')}
            className="cursor-pointer text-slate-200"><X className="h-4 w-4" /></button>
        )}
      </label>
      <div className="mt-2 flex items-center gap-2 text-[11px] font-black text-cyan-100">
        <span aria-hidden="true">←</span>
        <input type="range" min={1} max={100} step={1} value={radiusKm} aria-label="Promień przeszukiwania w kilometrach"
          onChange={(e) => { setRadiusKm(Number(e.target.value)); setCardIdx(0); }} className="flex-1 accent-amber-400" />
        <span aria-hidden="true">→</span>
        <span className="min-w-[58px] text-right text-amber-300">{radiusKm >= 100 ? 'cały świat' : `${radiusKm} km`}</span>
      </div>
      <div className="mt-1 text-[10px] font-semibold text-slate-200/90">
        {cards.length} ofert w promieniu · oferty w trakcie rozwoju — „jak będziemy w strefie naborów pracowniczych, na pewno się odezwiemy”
      </div>
    </div>
  );

  const cardBlock = card ? (
    <article aria-label={`Ogłoszenie ${safeIdx + 1} z ${cards.length}: ${card.title}`} className={`rounded-2xl p-2.5 ${glass}`}>
      <div className="mb-2 flex items-center justify-between text-[10.5px] font-black tracking-wide text-slate-100">
        <span>OGŁOSZENIA / OFERTY PRACY</span>
        <span className="flex items-center gap-1.5">Wizytówka • {safeIdx + 1} / {cards.length}
          <button type="button" aria-label="Poprzednia oferta" disabled={safeIdx === 0} onClick={() => setCardIdx(Math.max(0, safeIdx - 1))}
            className="cursor-pointer rounded-full bg-white/10 p-1 disabled:opacity-35"><ChevronLeft className="h-3.5 w-3.5" /></button>
          <button type="button" aria-label="Następna oferta" disabled={safeIdx >= cards.length - 1} onClick={() => setCardIdx(Math.min(cards.length - 1, safeIdx + 1))}
            className="cursor-pointer rounded-full bg-white/10 p-1 disabled:opacity-35"><ChevronRight className="h-3.5 w-3.5" /></button>
        </span>
      </div>
      <div className="flex items-center gap-3 rounded-xl bg-black/30 p-2.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-400/20 text-cyan-200">
          <Briefcase className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[13.5px] font-black text-white">Praca • {card.title}</h3>
          <div className="truncate text-[11px] font-semibold text-slate-200">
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
    <div className={`rounded-2xl p-4 text-center text-[12px] font-bold text-slate-100 ${glass}`}>
      Brak ofert w promieniu {radiusKm} km dla „{searchQuery}”. Zwiększ promień suwakiem albo wyczyść wyszukiwanie.
    </div>
  );

  /* ---------- poza trybem gry: normalny interfejs, bez awatara ---------- */
  if (!liveMode) {
    return (
      <section aria-label="Miasto cyfrowe MTC Work" className="space-y-2">
        <div className="flex items-center gap-1.5">
          <MtcNavDrawer {...nav} onCategory={pickCategory} />
          <button type="button" onClick={() => setLiveMode(true)}
            className="ml-auto cursor-pointer rounded-full bg-emerald-400 px-3 py-1.5 text-[10.5px] font-black text-slate-950">
            ● START LIVE 24/7 — tryb gry
          </button>
        </div>
        <div className="flex items-center gap-1 rounded-full bg-slate-900/90 p-1">
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" onClick={() => pickCategory(c.id)} aria-pressed={category === c.id}
              className={`flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-1 py-1.5 text-[11px] font-black cursor-pointer ${category === c.id ? 'bg-cyan-300 text-slate-950' : 'text-slate-200'}`}>
              {c.icon} {c.label}
            </button>
          ))}
        </div>
        {searchBlock}
        {cardBlock}
        <p className="text-center text-[10.5px] font-bold text-slate-500">
          Awatar i messenger działają tylko w trybie gry live 24/7.
        </p>
      </section>
    );
  }

  /* ---------- tryb gry: pełny ekran, bez ram, UI przezroczyste ---------- */
  return (
    <section aria-label="MTC Work — tryb gry live 24/7" className="fixed inset-0 z-[95] h-[100dvh] w-full overflow-hidden bg-black"
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onTouchStart={pokeBars}>
      {/* scena na cały ekran */}
      <div ref={sceneRef} tabIndex={0} role="application"
        aria-label="Cyfrowe miasto 3D, tryb gry live. Kliknij lub stuknij, aby poruszyć awatarem, albo użyj klawiszy WASD i strzałek."
        onClick={(e) => moveTo(e.clientX, e.clientY)} onKeyDown={onKey}
        className="absolute inset-0 overflow-hidden outline-none"
        style={{ background: galaxy ? '#01030d' : 'linear-gradient(180deg,#0b1e3a 0%,#12294d 34%,#1a3358 52%,#0a1c33 100%)' }}>
        {galaxy && <GalaxyOverlay tilt={tilt} spread={spread} />}
        {galaxy && <GlobeInGalaxy tilt={tilt} spread={spread} />}
        <div className="absolute inset-0 transition-transform duration-300"
          style={{
            transform: `scale(${zoom}) translate(${tilt.x * -14}px, ${tilt.y * -10}px)`,
            transformOrigin: '50% 78%',
            opacity: galaxy ? 0.82 : 1,
          }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <React.Fragment key={i}>
              <div className="absolute"
                style={{ left: `${i * 6.5}%`, bottom: `${34 + i * 3.4}%`, width: `${15 - i * 1.9}%`, height: `${52 - i * 6.5}%`,
                  background: `linear-gradient(90deg,rgba(36,26,18,.92),rgba(87,64,42,.92) ${55 + i * 9}%,rgba(44,62,87,.92))`, transform: 'skewY(3deg)', borderRadius: 4 }}>
                <div className="grid grid-cols-2 gap-1 p-1.5">
                  {Array.from({ length: 10 }).map((_, w) => (
                    <span key={w} className="block h-2.5 rounded-[2px]" style={{ background: (w + i) % 3 ? 'rgba(254,215,170,.9)' : 'rgba(125,211,252,.45)' }} />
                  ))}
                </div>
              </div>
              <div className="absolute"
                style={{ right: `${i * 6.5}%`, bottom: `${34 + i * 3.4}%`, width: `${15 - i * 1.9}%`, height: `${52 - i * 6.5}%`,
                  background: `linear-gradient(270deg,rgba(36,26,18,.92),rgba(87,64,42,.92) ${55 + i * 9}%,rgba(44,62,87,.92))`, transform: 'skewY(-3deg)', borderRadius: 4 }}>
                <div className="grid grid-cols-2 gap-1 p-1.5">
                  {Array.from({ length: 10 }).map((_, w) => (
                    <span key={w} className="block h-2.5 rounded-[2px]" style={{ background: (w + i) % 4 ? 'rgba(254,215,170,.9)' : 'rgba(125,211,252,.45)' }} />
                  ))}
                </div>
              </div>
            </React.Fragment>
          ))}
          {/* ulice, chodniki, witryny, dachy — cyfrowe miasto jak w grach */}
          <div className="absolute inset-x-0 bottom-[30%] h-[10%] opacity-80" style={{ background: 'linear-gradient(180deg,rgba(100,116,139,.55),rgba(51,65,85,.75))', clipPath: 'polygon(0 70%,38% 0,62% 0,100% 70%,100% 100%,0 100%)' }} />
          {[8, 20, 72, 84].map((x) => (
            <div key={`shop-${x}`} className="absolute bottom-[36%] h-[7%] w-[11%] rounded-t-md border border-amber-200/40"
              style={{ left: `${x}%`, background: 'linear-gradient(180deg,rgba(251,191,36,.55),rgba(120,53,15,.85))', boxShadow: '0 0 18px rgba(251,191,36,.35)' }} />
          ))}
          {[4, 16, 76, 88].map((x) => (
            <div key={`roof-${x}`} className="absolute bottom-[82%] h-[4%] w-[13%]"
              style={{ left: `${x}%`, background: 'linear-gradient(180deg,#7f1d1d,#450a0a)', clipPath: 'polygon(50% 0,100% 100%,0 100%)' }} />
          ))}
          {[18, 30, 64, 78].map((x) => (
            <div key={`tree-${x}`} className="absolute bottom-[34%]" style={{ left: `${x}%` }}>
              <div className="h-7 w-7 rounded-full bg-emerald-700/90 shadow-[0_0_12px_rgba(16,185,129,.45)]" />
              <div className="mx-auto h-4 w-1 bg-amber-900" />
            </div>
          ))}
          <svg className="absolute inset-x-0 bottom-0 h-[34%] w-full" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true">
            {[6, 12, 18, 24, 30].map((y) => <line key={y} x1={50 - y * 1.1} y1={y} x2={50 + y * 1.1} y2={y} stroke="rgba(248,250,252,.55)" strokeWidth="0.7" strokeDasharray="3 2" />)}
          </svg>
          {[26, 38, 62, 74].map((x, i) => (
            <div key={x} className="absolute" style={{ left: `${x}%`, bottom: `${40 + (i % 2) * 7}%` }}>
              <div className="h-2 w-2 rounded-full bg-amber-200 shadow-[0_0_14px_6px_rgba(251,191,36,0.55)]" />
              <div className="mx-auto h-10 w-[2px] bg-slate-700" />
            </div>
          ))}
          <div className="absolute inset-x-0 bottom-0 h-[48%]"
            style={{ background: 'linear-gradient(180deg,rgba(58,47,40,.95),rgba(25,20,17,.97) 70%)', clipPath: 'polygon(40% 0,60% 0,100% 100%,0 100%)' }} />
          <svg className="absolute inset-x-0 bottom-0 h-[48%] w-full" viewBox="0 0 100 48" preserveAspectRatio="none" aria-hidden="true">
            {[5, 12, 21, 32, 44].map((y) => <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="rgba(103,232,249,.5)" strokeWidth="0.3" />)}
            {[2, 18, 34, 50, 66, 82, 98].map((x) => <line key={x} x1="50" y1="0" x2={x} y2="48" stroke="rgba(103,232,249,.45)" strokeWidth="0.3" />)}
            <polyline points="30,40 44,30 50,38 64,28 76,36" fill="none" stroke="rgba(52,211,153,.8)" strokeWidth="0.45" strokeDasharray="1.6 1.2" />
          </svg>
          {DEMO_PINS.map((pin) => (
            <button key={pin.label} type="button" aria-label={pin.label.replace('\n', ' ')}
              onClick={(e) => { e.stopPropagation(); pickCategory(pin.cat); pokeBars(); }}
              className="absolute z-10 -translate-x-1/2 cursor-pointer text-left"
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}>
              <span className="flex items-start gap-1">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/40 text-[11px] backdrop-blur-sm"
                  style={{ color: pin.color, boxShadow: `inset 0 0 0 2px ${pin.color}` }}>
                  {pin.cat === 'NOCLEGI' ? '🛏' : pin.cat === 'KOMUNIKACJA' ? '🚌' : '💼'}
                </span>
                <span className="whitespace-pre-line text-[9.5px] font-bold leading-tight text-slate-100" style={{ textShadow: '0 1px 4px #000' }}>{pin.label}</span>
              </span>
              <span className="mx-auto mt-0.5 block h-16 w-[1.5px]" style={{ background: `linear-gradient(180deg,${pin.color},transparent)` }} />
              <span className="mx-auto block h-1.5 w-1.5 rounded-full" style={{ background: pin.color }} />
            </button>
          ))}
          {peoplePos.map((person) => (
            <div key={person.name} className="absolute z-10 -translate-x-1/2 text-center transition-[left,top] duration-100 ease-linear" style={{ left: `${person.x}%`, top: `${person.y}%` }}>
              <button type="button" aria-label={`Osoba ${person.name} — rozmowa i dodaj do znajomych`}
                onClick={(e) => { e.stopPropagation(); setSelectedPerson(selectedPerson === person.name ? null : person.name); pokeBars(); }}
                className="cursor-pointer">
                <span className="mb-0.5 inline-flex items-center gap-1 rounded-full bg-black/35 px-2 py-0.5 text-[9.5px] font-black text-slate-100 backdrop-blur-sm">
                  {person.name} <span aria-hidden="true">{person.icon}</span>{friends.includes(person.name) ? ' ✓' : ''}
                </span>
                <svg width="44" height="62" viewBox="0 0 44 62" role="img" aria-label={`Demo osoba ${person.name}`} className="mx-auto block" style={{ animation: 'mtcCityBob .5s ease-in-out infinite' }}>
                  <ellipse cx="22" cy="58" rx="14" ry="3.5" fill="none" stroke="#22d3ee" strokeWidth="2" />
                  <path d="M22 34 L16 56 M22 34 L28 56" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
                  <path d="M14 16 Q22 12 30 16 L28 36 Q22 39 16 36 Z" fill={person.shirt} />
                  <circle cx="22" cy="9" r="6.5" fill="#f2c79b" />
                  <path d="M15.5 8 Q22 1 28.5 8 L28.5 5 Q22 0 15.5 5 Z" fill="#1f2937" />
                </svg>
              </button>
              {selectedPerson === person.name && (
                <div className="absolute bottom-full left-1/2 z-30 mb-1 w-40 -translate-x-1/2 rounded-2xl bg-black/55 p-2 backdrop-blur-xl" role="menu" aria-label={`Akcje: ${person.name}`}>
                  <div className="mb-1 text-[10px] font-black text-cyan-100">{person.name}</div>
                  <button type="button" className="mb-1 flex w-full cursor-pointer items-center gap-1.5 rounded-xl bg-cyan-300 px-2.5 py-1.5 text-[11px] font-black text-slate-950"
                    onClick={(e) => { e.stopPropagation(); setMessengerOpen(true); setSelectedPerson(null); pokeBars(); }}>
                    <MessageCircle className="h-3.5 w-3.5" /> Rozmowa
                  </button>
                  <button type="button" className="flex w-full cursor-pointer items-center gap-1.5 rounded-xl bg-white/15 px-2.5 py-1.5 text-[11px] font-black text-white"
                    onClick={(e) => { e.stopPropagation(); if (!friends.includes(person.name)) setFriends((f) => [...f, person.name]); setFriendNote(`${person.name} dodany/a do znajomych (demo)`); setSelectedPerson(null); pokeBars(); }}>
                    <UserPlus className="h-3.5 w-3.5" /> {friends.includes(person.name) ? 'W znajomych ✓' : 'Dodaj do znajomych'}
                  </button>
                </div>
              )}
            </div>
          ))}
          <div className="absolute z-20 -translate-x-1/2 text-center" style={{ left: '50%', top: '52%' }}>
            <div className="rounded-md bg-emerald-500/80 px-2 py-0.5 text-[9px] font-black tracking-wide text-slate-950 backdrop-blur-sm">START LIVE • AVATAR</div>
            <button type="button" onClick={(e) => { e.stopPropagation(); setMessengerOpen((v) => !v); pokeBars(); }}
              aria-label="Messenger live z translatorem PL CN"
              className="mt-1 block cursor-pointer rounded-xl bg-black/35 px-3 py-1.5 text-left backdrop-blur-md">
              <span className="block text-[10.5px] font-black text-cyan-100">[PL ⇄ CN]</span>
              <span className="block text-[10.5px] font-bold text-slate-100">Rozmowa na żywo 🎙</span>
              <span className="block text-[10px] tracking-[0.2em] text-cyan-300">▂▅▃▇▅▂▆▃</span>
            </button>
          </div>
          <div className="absolute z-20 transition-all duration-700 ease-out"
            style={{ left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%,-100%)' }}>
            <BigAvatar walking={walking} />
          </div>
        </div>

        <button type="button" aria-label="Poprzednia oferta" onClick={(e) => { e.stopPropagation(); setCardIdx(Math.max(0, safeIdx - 1)); pokeBars(); }}
          className={`absolute left-2 top-1/2 z-30 -translate-y-1/2 cursor-pointer rounded-full p-2 text-white ${glass} ${barAnim} ${barsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'}`}><ChevronLeft className="h-4 w-4" /></button>
        <button type="button" aria-label="Następna oferta" onClick={(e) => { e.stopPropagation(); setCardIdx(Math.min(Math.max(cards.length - 1, 0), safeIdx + 1)); pokeBars(); }}
          className={`absolute right-2 top-1/2 z-30 -translate-y-1/2 cursor-pointer rounded-full p-2 text-white ${glass} ${barAnim} ${barsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'}`}><ChevronRight className="h-4 w-4" /></button>
      </div>

      {/* funkcje mapy poza mapą, u samej góry — przezroczyste, auto-hide */}
      <div className={`absolute inset-x-0 top-0 z-40 px-2 pt-[max(env(safe-area-inset-top),8px)] ${barAnim} ${barsVisible ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-full opacity-0'}`}>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {REGIONS.map((r) => (
            <button key={r.id} type="button" aria-pressed={region === r.id}
              onClick={() => { setRegion(r.id); if (r.id === 'SWIAT' || r.id === 'POLSKA') onSearchChange(''); pokeBars(); }}
              className={`whitespace-nowrap rounded-full px-3.5 py-2 text-[12px] font-black backdrop-blur-xl cursor-pointer ${region === r.id ? 'border border-cyan-300 bg-cyan-400/25 text-white shadow-[0_0_18px_rgba(34,211,238,0.45)]' : 'border border-cyan-300/20 bg-[#04101f]/75 text-slate-100'}`}>
              {r.label}
            </button>
          ))}
          <span className="shrink-0 rounded-full bg-black/25 px-2.5 py-1.5 text-[11.5px] font-black text-amber-200 backdrop-blur-md">192</span>
          <span className="ml-auto shrink-0 whitespace-nowrap rounded-full bg-black/25 px-3 py-1.5 text-[10px] font-black tracking-wide text-cyan-100 backdrop-blur-md">
            LIVE • {card ? card.city : 'Olkusz (Rynek)'} | Zoom 3D
          </span>
        </div>
        <div className="flex items-center gap-1 rounded-full border border-cyan-300/20 bg-[#04101f]/75 p-1 backdrop-blur-xl">
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" onClick={() => { pickCategory(c.id); pokeBars(); }} aria-pressed={category === c.id}
              className={`flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-1 py-2 text-[11.5px] font-black cursor-pointer ${category === c.id ? 'bg-gradient-to-r from-cyan-300 to-sky-400 text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.5)]' : 'text-slate-100'}`}>
              {c.icon} {c.label}
            </button>
          ))}
          <div className="flex shrink-0 overflow-hidden rounded-full bg-black/25 backdrop-blur-md">
            <button type="button" aria-label="Przybliż" onClick={() => { setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(2))); pokeBars(); }}
              className="cursor-pointer px-2.5 py-1 text-base font-black text-white">+</button>
            <button type="button" aria-label="Oddal" onClick={() => { setZoom((z) => Math.max(1, +(z - 0.1).toFixed(2))); pokeBars(); }}
              className="cursor-pointer px-2.5 py-1 text-base font-black text-white">−</button>
          </div>
        </div>
        <div className="mt-1.5 flex items-center gap-1.5" aria-label={`Ikony kategorii ${category}`}>
          {CATEGORY_ICONS[category].map((item) => (
            <button key={item.label} type="button" onClick={() => { onSearchChange(item.query); setCardIdx(0); pokeBars(); }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-cyan-300/20 bg-[#04101f]/75 px-2.5 py-1.5 text-[10.5px] font-black text-cyan-100 backdrop-blur-xl">
              {item.icon} {item.label}
            </button>
          ))}
          {friendNote && <span className="truncate rounded-full bg-emerald-400/80 px-2.5 py-1.5 text-[10px] font-black text-slate-950">{friendNote}</span>}
        </div>
      </div>

      {/* boczne Dam pracę / Szukam — przezroczyste, auto-hide */}
      <div className={`absolute left-1 top-[42%] z-40 ${barAnim} ${barsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
        <button type="button" onClick={() => { nav.onModule('DAM_PRACE'); pokeBars(); }}
          className="cursor-pointer rounded-full bg-amber-300/85 px-2 py-4 text-[12px] font-black text-slate-950 backdrop-blur-md [writing-mode:vertical-rl]">
          Dam pracę
        </button>
      </div>
      <div className={`absolute right-1 top-[42%] z-40 ${barAnim} ${barsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
        <button type="button" onClick={() => { nav.onModule('SZUKAM_ZAJECIA'); pokeBars(); }}
          className="cursor-pointer rounded-full bg-black/35 px-2 py-4 text-[12px] font-black text-white backdrop-blur-md [writing-mode:vertical-rl]">
          Szukam
        </button>
      </div>

      {/* messenger nad dolnym paskiem */}
      {messengerOpen && (
        <div className="absolute inset-x-2 bottom-24 z-50 rounded-2xl bg-black/45 p-2.5 backdrop-blur-xl" aria-label="Messenger live z translatorem">
          <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-black text-cyan-100">
            <span>Messenger live · [PL ⇄ CN] translator · demo</span>
            <button type="button" aria-label="Zamknij messenger" onClick={() => setMessengerOpen(false)} className="cursor-pointer text-slate-200"><X className="h-4 w-4" /></button>
          </div>
          <div className="max-h-28 space-y-1 overflow-y-auto text-[11.5px] font-semibold text-slate-100">
            <p className="rounded-xl bg-white/10 px-2.5 py-1.5">Chen_Li: 你好！(Cześć! — przetłumaczono na PL)</p>
            {messages.map((m, i) => <p key={i} className="ml-auto w-fit rounded-xl bg-cyan-400/25 px-2.5 py-1.5">Ty: {m}</p>)}
          </div>
          <form className="mt-2 flex gap-1.5" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) { setMessages((prev) => [...prev, draft.trim()]); setDraft(''); } }}>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Napisz wiadomość… (demo, lokalnie)"
              aria-label="Wiadomość messenger live" className="flex-1 rounded-xl bg-white/10 px-3 py-2 text-[12px] font-semibold text-white placeholder:text-slate-300 outline-none" />
            <button type="submit" className="cursor-pointer rounded-xl bg-cyan-300 px-3 py-2 text-[11px] font-black text-slate-950">Wyślij</button>
          </form>
        </div>
      )}

      {/* dolny pasek menu szufladkowy, sam się chowa */}
      <div className={`absolute inset-x-0 bottom-0 z-40 px-2 pb-[max(env(safe-area-inset-bottom),8px)] ${barAnim} ${barsVisible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-[130%] opacity-0'}`}>
        {drawerOpen && (
          <div className="mb-2 max-h-[52dvh] space-y-2 overflow-y-auto">
            {searchBlock}
            {cardBlock}
            {motionNote && galaxy && (
              <p className="rounded-2xl bg-black/35 px-3 py-2 text-center text-[11px] font-bold text-cyan-100 backdrop-blur-md">{motionNote}</p>
            )}
          </div>
        )}
        <div className="flex items-center gap-1.5 rounded-full bg-black/30 p-1.5 backdrop-blur-xl">
          <MtcNavDrawer {...nav} onCategory={pickCategory} />
          <button type="button" aria-expanded={drawerOpen} onClick={() => { setDrawerOpen((v) => !v); pokeBars(); }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-black text-white">
            {drawerOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />} Oferty
          </button>
          <button type="button" aria-pressed={galaxy} onClick={toggleGalaxy}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-black ${galaxy ? 'bg-violet-400/80 text-slate-950' : 'bg-white/10 text-white'}`}>
            <Orbit className="h-4 w-4" /> Galaktyka
          </button>
          <button type="button" onClick={() => { setMessengerOpen((v) => !v); pokeBars(); }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-black text-white">
            <MessageCircle className="h-4 w-4" /> Live
          </button>
          <button type="button" onClick={() => { setLiveMode(false); setGalaxy(false); setMessengerOpen(false); }}
            className="ml-auto cursor-pointer rounded-full bg-emerald-400/85 px-3 py-1.5 text-[11px] font-black text-slate-950">
            Wyjdź z gry
          </button>
        </div>
      </div>

      {/* uchwyt, gdy pasek schowany: tap pokazuje menu */}
      {!barsVisible && (
        <button type="button" aria-label="Pokaż menu trybu gry" onClick={pokeBars}
          className="absolute bottom-[max(env(safe-area-inset-bottom),6px)] left-1/2 z-40 h-6 w-28 -translate-x-1/2 cursor-pointer rounded-full bg-white/15 backdrop-blur-md">
          <span className="mx-auto block h-1 w-12 rounded-full bg-white/70" />
        </button>
      )}
    </section>
  );
};
