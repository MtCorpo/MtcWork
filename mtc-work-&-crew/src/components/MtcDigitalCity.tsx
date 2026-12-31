import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BedDouble, Briefcase, Bus, ChevronDown, ChevronLeft, ChevronRight, ChevronUp,
  Compass, Globe2, Map as MapIcon, Menu, MessageCircle, Navigation, Orbit,
  Search, Shirt, Star, Video, X, UserPlus, Camera, KeyRound, Wifi, TrainFront, Route, Wrench, Hammer, Landmark, Coffee,
} from 'lucide-react';
import type { AnnouncementModule, JobItem } from '../types/jobs';
import type { GlobalCatalogEntry, WorldPillar } from '../data/globalCatalog';
import { GALAXY_SCENE, STREET_SCENE } from '../data/sceneImages';
import { generateScene, type SceneRequest } from '../lib/sceneGenerator';
import { MtcNetworkPanel, MtcShopPanel } from './MtcV02Panels';

/**
 * MTC Work — tryb gry live 24/7 (korekta Mikro 2026-12-31):
 * - w trybie gry wszystkie menu/opcje chowają się szufladkowo: funkcje mapy
 *   w przezroczystym pasku u samej góry, reszta w dolnym pasku menu,
 *   który sam się chowa (auto-hide) i wraca na tap/ruch;
 * - mapa/globus na cały ekran smartfona, bez ram, pełna przezroczystość UI;
 * - galaktyka: nakładka kosmosu (gwiazdy/mgławice) rozkładana ruchem
 *   smartfona (DeviceOrientation, zgoda systemu) + fallback dotykowy;
 * - scena REAL: bez kreskówkowych awatarów, realistyczni ludzie sceny,
 *   ruchome pojazdy i życie gry; messenger tylko w trybie gry live;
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

/* ---------------- Scena REAL: życie gry bez kreskówkowych awatarów ----------------
   Niebieskie (kreskówkowe postacie nakładki) znikają, zieloni (realistyczni
   ludzie z grafiki / kamery 360) żyją: klikalne strefy na ludziach sceny,
   ruchome pojazdy, migoczące latarnie, pulsujące światła pinów. */

const SceneLifeStyle: React.FC = () => (
  <style>{`
    @keyframes mtcDriveRight{0%{left:-18%;transform:translateY(0) scale(.55);opacity:0}8%{opacity:1}55%{transform:translateY(2.2vh) scale(.9)}92%{opacity:1}100%{left:104%;transform:translateY(3.4vh) scale(1.25);opacity:0}}
    @keyframes mtcDriveLeft{0%{left:104%;transform:translateY(0) scale(1.15);opacity:0}8%{opacity:1}55%{transform:translateY(-1.6vh) scale(.8)}92%{opacity:1}100%{left:-18%;transform:translateY(-2.6vh) scale(.5);opacity:0}}
    @keyframes mtcLampFlicker{0%,100%{opacity:.55;transform:scale(1)}42%{opacity:1;transform:scale(1.35)}58%{opacity:.35;transform:scale(.9)}74%{opacity:.95;transform:scale(1.2)}}
    @keyframes mtcPinPulse{0%{transform:scale(.7);opacity:.95}100%{transform:scale(2.1);opacity:0}}
    @keyframes mtcPersonGlow{0%,100%{box-shadow:0 0 0 0 rgba(52,211,153,.0),0 0 18px 2px rgba(52,211,153,.25)}50%{box-shadow:0 0 0 3px rgba(52,211,153,.25),0 0 30px 6px rgba(52,211,153,.45)}}
    @keyframes mtcHeadlight{0%,100%{opacity:.75}50%{opacity:1}}
  `}</style>
);

/* Ruchomy pojazd sceny: sylwetka auta ze światłami, jedzie ulicą w perspektywie */
const SceneVehicle: React.FC<{ top: string; duration: string; delay: string; reverse?: boolean; body: string }> = ({ top, duration, delay, reverse, body }) => (
  <div aria-hidden="true" className="pointer-events-none absolute z-[15] w-[21%] max-w-[150px]"
    style={{ top, left: reverse ? '104%' : '-18%', animation: `${reverse ? 'mtcDriveLeft' : 'mtcDriveRight'} ${duration} linear ${delay} infinite` }}>
    <svg viewBox="0 0 160 62" className="w-full" style={{ transform: reverse ? 'scaleX(-1)' : undefined, filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.65))' }}>
      <path d="M8 44 Q10 32 30 29 L48 15 Q54 10 66 10 L98 10 Q110 10 120 20 L138 29 Q152 32 153 42 L152 48 Q151 52 144 52 L136 52 A13 13 0 0 0 110 52 L52 52 A13 13 0 0 0 26 52 L14 52 Q7 52 8 44 Z" fill={body} stroke="rgba(255,255,255,.28)" strokeWidth="1.5" />
      <path d="M52 27 L64 15 L80 15 L80 27 Z M86 15 L100 15 L114 27 L86 27 Z" fill="#bfe9ff" opacity="0.85" />
      <circle cx="39" cy="52" r="10" fill="#0b1220" stroke="#94a3b8" strokeWidth="2.5" />
      <circle cx="123" cy="52" r="10" fill="#0b1220" stroke="#94a3b8" strokeWidth="2.5" />
      <ellipse cx="150" cy="40" rx="5" ry="3.4" fill="#fef9c3" style={{ animation: 'mtcHeadlight 1.1s ease-in-out infinite' }} />
      <path d="M152 40 L160 34 L160 47 Z" fill="rgba(254,249,195,.4)" />
      <ellipse cx="11" cy="40" rx="4" ry="3" fill="#f87171" />
    </svg>
  </div>
);

/* Migocząca latarnia sceny */
const SceneLamp: React.FC<{ x: string; y: string; delay: string }> = ({ x, y, delay }) => (
  <span aria-hidden="true" className="pointer-events-none absolute z-[14] h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full"
    style={{
      left: x, top: y,
      background: 'radial-gradient(circle,rgba(254,240,180,.95) 0%,rgba(251,191,36,.45) 38%,transparent 72%)',
      animation: `mtcLampFlicker 2.8s ease-in-out ${delay} infinite`,
    }} />
);


/* Realistyczna postać gracza jak w Simsach: normalne proporcje, widok od tyłu,
   chodzi po scenie (wymach nóg i rąk), kamera/teren przesuwa się razem z nią. */
export type CameraView = 'plecy' | 'bok' | 'gora' | 'pierwsza';
const RealCharacter: React.FC<{ walking: boolean; facing: 1 | -1; scale: number; view?: CameraView }> = ({ walking, facing, scale, view = 'plecy' }) => (
  view === 'gora' ? (
    <div aria-label="Postać gracza z góry" style={{ width: 54, transform: `scale(${scale})`, transformOrigin: '50% 100%' }}>
      <svg width="54" height="54" viewBox="0 0 54 54" role="img" style={{ filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.6))' }}>
        <ellipse cx="27" cy="30" rx="20" ry="16" fill="#155e75" stroke="#34d399" strokeWidth="2.5" />
        <circle cx="27" cy="24" r="10" fill="#2b2118" />
        <rect x="20" y="30" width="14" height="10" rx="4" fill="#92400e" />
        <path d={`M27 6 L${27 + facing * 7} 16 L${27 - facing * 2} 14 Z`} fill="#fbbf24" />
      </svg>
    </div>
  ) : (
  <div aria-label="Postać gracza" style={{ width: 72, transform: view === 'bok' ? `scale(${scale * facing * 0.72}, ${scale}) skewY(-3deg)` : `scale(${scale * facing}, ${scale})`, transformOrigin: '50% 100%' }}>
    <style>{`@keyframes mtcLegSwing{0%,100%{transform:rotate(16deg)}50%{transform:rotate(-16deg)}}@keyframes mtcArmSwing{0%,100%{transform:rotate(-13deg)}50%{transform:rotate(13deg)}}@keyframes mtcBodyBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}`}</style>
    <svg width="72" height="158" viewBox="0 0 72 158" role="img"
      style={{ filter: 'drop-shadow(0 12px 14px rgba(0,0,0,.6))', animation: walking ? 'mtcBodyBob .42s ease-in-out infinite' : undefined }}>
      <ellipse cx="36" cy="152" rx="22" ry="5" fill="rgba(0,0,0,.55)" />
      <ellipse cx="36" cy="152" rx="18" ry="4" fill="none" stroke="#34d399" strokeWidth="2.5" opacity="0.9" />
      {/* nogi w dżinsach i buty */}
      <g style={{ transformOrigin: '31px 88px', animation: walking ? 'mtcLegSwing .42s ease-in-out infinite' : undefined }}>
        <path d="M31 86 L28 132 L27 146" stroke="#26364d" strokeWidth="11" strokeLinecap="round" fill="none" />
        <path d="M20 150 L34 150 L34 143 L24 143 Q19 143 20 150 Z" fill="#e5e7eb" />
      </g>
      <g style={{ transformOrigin: '41px 88px', animation: walking ? 'mtcLegSwing .42s ease-in-out infinite reverse' : undefined }}>
        <path d="M41 86 L45 132 L46 146" stroke="#2f425c" strokeWidth="11" strokeLinecap="round" fill="none" />
        <path d="M39 150 L54 150 L53 143 L43 143 Q38 143 39 150 Z" fill="#f3f4f6" />
      </g>
      {/* kurtka, plecy */}
      <path d="M22 34 Q36 27 50 34 L48 88 Q36 93 24 88 Z" fill="#155e75" stroke="#0b3542" strokeWidth="1.5" />
      <path d="M24 88 L48 88 L47 94 L25 94 Z" fill="#0f4658" />
      <rect x="28" y="40" width="16" height="30" rx="6" fill="#92400e" stroke="#78350f" strokeWidth="1.5" />
      <rect x="31" y="46" width="10" height="12" rx="3" fill="#b45309" />
      {/* ręce */}
      <g style={{ transformOrigin: '23px 40px', animation: walking ? 'mtcArmSwing .42s ease-in-out infinite' : undefined }}>
        <path d="M23 40 L16 74" stroke="#155e75" strokeWidth="9" strokeLinecap="round" />
        <circle cx="15" cy="78" r="4.5" fill="#d9a066" />
      </g>
      <g style={{ transformOrigin: '49px 40px', animation: walking ? 'mtcArmSwing .42s ease-in-out infinite reverse' : undefined }}>
        <path d="M49 40 L56 74" stroke="#155e75" strokeWidth="9" strokeLinecap="round" />
        <circle cx="57" cy="78" r="4.5" fill="#d9a066" />
      </g>
      {/* głowa od tyłu: włosy, szyja, uszy */}
      <rect x="32" y="24" width="8" height="9" rx="3" fill="#d9a066" />
      <circle cx="24" cy="17" r="3.4" fill="#d9a066" />
      <circle cx="48" cy="17" r="3.4" fill="#d9a066" />
      <circle cx="36" cy="15" r="12" fill="#d9a066" />
      <path d="M24 16 Q22 2 36 2 Q50 2 48 16 Q48 27 42 25 Q36 29 30 25 Q24 27 24 16 Z" fill="#2b2118" />
    </svg>
  </div>
  )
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
  userLocation, onSelectJob, onLiveModeChange, nav,
}) => {
  const [category, setCategory] = useState<CityCategory>('ZLECENIA');
  const [radiusKm, setRadiusKm] = useState(10);
  const [cardIdx, setCardIdx] = useState(0);
  const [pos, setPos] = useState({ x: 50, y: 68 });
  const [walking, setWalking] = useState(false);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [world, setWorld] = useState({ x: 0, y: 0 }); // przebyta droga: ulica/mapa przesuwa się z bohaterem
  const heldRef = useRef({ x: 0, y: 0 });
  const targetRef = useRef<{ x: number; y: number } | null>(null);
  const [liveMode, setLiveMode] = useState(true); // tryb gry live 24/7
  const [messengerOpen, setMessengerOpen] = useState(false);
  const [chatPartner, setChatPartner] = useState<string | null>(null); // jeden czat, zawsze widać z kim się pisze
  const [messages, setMessages] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [zoom, setZoom] = useState(1);
  const [region, setRegion] = useState('SWIAT');
  const [galaxy, setGalaxy] = useState(false);
  const [camera360, setCamera360] = useState(false);
  const [generatorOn, setGeneratorOn] = useState(true);
  const [generatedScene, setGeneratedScene] = useState<string | null>(null);
  const [sceneSource, setSceneSource] = useState<string>('grafika Mikro');
  const [sceneLoading, setSceneLoading] = useState(false);
  const [place, setPlace] = useState<{ lat: number; lng: number } | null>(null);
  const [heading, setHeading] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [spread, setSpread] = useState(0);
  const [motionNote, setMotionNote] = useState('');
  const [barsVisible, setBarsVisible] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<string | null>(null);
  const [cameraView, setCameraView] = useState<CameraView>('plecy'); // v02: kamery postaci
  const [panel, setPanel] = useState<'sklep' | 'siec' | null>(null); // v02: sklep / huby+stolice
  const [friends, setFriends] = useState<string[]>([]);
  const [friendNote, setFriendNote] = useState('');
  // klikalne strefy na realistycznych ludziach sceny (grafika/kamera REAL)
  const peoplePos = [
    { name: 'MTC_Kamil', x: 17, y: 68, icon: '💬' },
    { name: 'Chen_Li', x: 74, y: 62, icon: '💬' },
    { name: 'Elena', x: 86, y: 71, icon: '📞' },
    { name: 'Kurier_MK', x: 30, y: 56, icon: '🚲' },
    { name: 'Obsługa_huba', x: 58, y: 52, icon: '🏭' },
    { name: 'Pielęgniarka_MMT', x: 42, y: 74, icon: '🩺' },
    { name: 'Producent_lokalny', x: 8, y: 54, icon: '🥖' },
    { name: 'Ambasador_RGE', x: 92, y: 50, icon: '🌍' },
  ];
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const hideTimer = useRef<number | null>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const origin = userLocation || { lat: 50.2912, lng: 19.563 }; // Olkusz (demo)
  const here = place || origin;
  const streetViewUrl = `https://www.google.com/maps?q=&layer=c&cbll=${here.lat.toFixed(6)},${here.lng.toFixed(6)}&cbp=11,${heading},0,0,0&output=svembed`;
  const minimapUrl = `https://www.google.com/maps?q=${encodeURIComponent(searchQuery.trim() || `${here.lat.toFixed(6)},${here.lng.toFixed(6)}`)}&z=16&output=embed`;

  useEffect(() => { onLiveModeChange?.(liveMode); }, [liveMode, onLiveModeChange]);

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

  /* generator grafik: cyfrowe kraje/miasta/ulice aktualizowane na bieżąco
     z ruchem awatara (sektor ulicy) i zmianą kraju/miasta/kategorii */
  const sceneSector = Math.floor(Math.hypot(world.x, world.y) / 260);
  useEffect(() => {
    if (!generatorOn || galaxy) return undefined;
    const req: SceneRequest = {
      region, city: (card?.city || searchQuery.trim() || 'Olkusz'), sector: sceneSector, category,
    };
    let cancelled = false;
    setSceneLoading(true);
    const t = window.setTimeout(() => {
      generateScene(req).then((res) => {
        if (cancelled) return;
        setGeneratedScene(res.url);
        setSceneSource(res.source === 'pollinations' ? 'generator Pollinations' : res.source === 'cache' ? 'generator (cache)' : 'generator proceduralny');
        setSceneLoading(false);
      }).catch(() => { if (!cancelled) setSceneLoading(false); });
    }, 450);
    return () => { cancelled = true; window.clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generatorOn, galaxy, region, category, sceneSector, card?.city, searchQuery]);

  useEffect(() => { setWalking(true); const t = setTimeout(() => setWalking(false), 900); return () => clearTimeout(t); }, [pos]);
  const moveTo = (clientX: number, clientY: number) => {
    const el = sceneRef.current; if (!el) return;
    const r = el.getBoundingClientRect();
    // cel chodzenia: awatar idzie krok po kroku, nie skacze po planszy;
    // gdy dojdzie do fragmentu sceny, ulica/obiekty przesuwają się względem niego
    targetRef.current = {
      x: Math.max(8, Math.min(92, ((clientX - r.left) / r.width) * 100)),
      y: Math.max(38, Math.min(88, ((clientY - r.top) / r.height) * 100)),
    };
  };
  useEffect(() => {
    if (!liveMode) return undefined;
    const id = window.setInterval(() => {
      const t = targetRef.current;
      if (!t) return;
      setPos((p) => {
        const dx = t.x - p.x; const dy = t.y - p.y;
        if (Math.hypot(dx, dy) < 1.2) { targetRef.current = null; return p; }
        const step = 1.1;
        const mx = Math.max(-step, Math.min(step, dx));
        const my = Math.max(-step, Math.min(step, dy));
        if (mx !== 0) setFacing(mx > 0 ? 1 : -1);
        setWorld((w) => ({ x: w.x + mx * 7, y: w.y + my * 5 }));
        setPlace((prev) => {
          const base = prev || origin;
          return { lat: base.lat - my * 0.00003, lng: base.lng + mx * 0.000045 };
        });
        return { x: Math.max(30, Math.min(70, p.x + mx * 0.45)), y: Math.max(48, Math.min(84, p.y + my * 0.45)) };
      });
    }, 60);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveMode, origin.lat, origin.lng]);
  const moveAvatar = (dx: number, dy: number) => {
    if (dx !== 0) setFacing(dx > 0 ? 1 : -1);
    // bohater chodzi w środkowym pasie sceny, a ulica/teren przesuwa się pod nim
    setPos((p) => ({ x: Math.max(30, Math.min(70, p.x + dx * 0.55)), y: Math.max(48, Math.min(84, p.y + dy * 0.55)) }));
    setWorld((w) => ({ x: w.x + dx * 9, y: w.y + dy * 6 }));
    // ruch bohatera przesuwa kamerę 360 po ulicach jak w rzeczywistości
    setPlace((prev) => {
      const base = prev || origin;
      return { lat: base.lat - dy * 0.00004, lng: base.lng + dx * 0.00006 };
    });
    if (dx !== 0) setHeading((h) => (h + dx * 6 + 360) % 360);
    pokeBars();
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (!liveMode) return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    heldRef.current = {
      x: k === 'a' || k === 'arrowleft' ? -1 : k === 'd' || k === 'arrowright' ? 1 : heldRef.current.x,
      y: k === 'w' || k === 'arrowup' ? -1 : k === 's' || k === 'arrowdown' ? 1 : heldRef.current.y,
    };
  };
  const onKeyUp = (e: React.KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (['a', 'd', 'arrowleft', 'arrowright'].includes(k)) heldRef.current.x = 0;
    if (['w', 's', 'arrowup', 'arrowdown'].includes(k)) heldRef.current.y = 0;
  };
  useEffect(() => {
    if (!liveMode) return undefined;
    const id = window.setInterval(() => {
      const h = heldRef.current;
      if (h.x !== 0 || h.y !== 0) moveAvatar(h.x * 1.6, h.y * 1.6);
    }, 60);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveMode, origin.lat, origin.lng]);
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
          <button type="button" onClick={() => { setChatPartner(card.name); setMessengerOpen(true); }}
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
        aria-label="Scena REAL, tryb gry live. Kliknij lub stuknij, aby przejść w to miejsce, albo użyj klawiszy WASD i strzałek."
        onClick={(e) => moveTo(e.clientX, e.clientY)} onKeyDown={onKey} onKeyUp={onKeyUp}
        className="absolute inset-0 overflow-hidden outline-none"
        style={{ background: galaxy ? '#01030d' : 'linear-gradient(180deg,#0b1e3a 0%,#12294d 34%,#1a3358 52%,#0a1c33 100%)' }}>
        <SceneLifeStyle />
        {/* Sceny 1:1 z grafik Mikro: ulica Olkusz Rynek / globus w galaktyce */}
        {camera360 && !galaxy ? (
          <iframe key={`${here.lat.toFixed(4)}-${here.lng.toFixed(4)}`} title="Google Street View 360 — kamera live miasta"
            src={streetViewUrl} className="absolute inset-0 h-full w-full border-0" loading="lazy"
            referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        ) : (
        <img src={galaxy ? GALAXY_SCENE : (generatorOn && generatedScene ? generatedScene : STREET_SCENE)} alt="" aria-hidden="true" draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
          style={{
            transform: `scale(${1.32 + spread * 0.22}) translate(${tilt.x * -16 - Math.max(-150, Math.min(150, world.x))}px, ${tilt.y * -12 - Math.max(-90, Math.min(90, world.y))}px)`,
            transition: 'transform .18s linear',
          }} />
        )}
        {galaxy && (
          <div className="pointer-events-none absolute inset-x-0 top-[13%] z-30 text-center">
            <div className="text-[10px] font-black uppercase tracking-[0.35em] text-cyan-100/90" style={{ textShadow: '0 0 18px rgba(103,232,249,.9)' }}>
              Galaktyka MTC · 192 stolice
            </div>
            <div className="mt-1 text-[10px] font-bold text-slate-200/85">Ruszaj smartfonem — kosmos rozkłada się z Tobą</div>
          </div>
        )}
        <div className="absolute inset-0 transition-transform duration-150 ease-linear"
          style={{
            transform: `${cameraView === 'gora' ? 'perspective(700px) rotateX(48deg) ' : cameraView === 'bok' ? 'perspective(900px) rotateY(-14deg) ' : ''}scale(${zoom * (cameraView === 'pierwsza' ? 1.45 : cameraView === 'gora' ? 1.18 : 1)}) translate(${tilt.x * -14 - Math.max(-110, Math.min(110, world.x * 0.7))}px, ${tilt.y * -10 - Math.max(-64, Math.min(64, world.y * 0.7))}px)`,
            transformOrigin: '50% 78%',
            opacity: galaxy ? 0 : 1, pointerEvents: galaxy ? 'none' : 'auto',
          }}>
          {DEMO_PINS.map((pin) => (
            <button key={pin.label} type="button" aria-label={pin.label.replace('\n', ' ')}
              onClick={(e) => { e.stopPropagation(); pickCategory(pin.cat); pokeBars(); }}
              className="absolute z-10 -translate-x-1/2 cursor-pointer text-left"
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}>
              {/* jedna etykieta na pin: napis niesie grafika sceny, nakładka to sama ikona ze światłem */}
              <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-black/35 text-[12px] backdrop-blur-sm"
                style={{ color: pin.color, boxShadow: `inset 0 0 0 2px ${pin.color}, 0 0 16px ${pin.color}` }}>
                {pin.cat === 'NOCLEGI' ? '🛏' : pin.cat === 'KOMUNIKACJA' ? '🚌' : '💼'}
                <span aria-hidden="true" className="absolute inset-0 rounded-full" style={{ boxShadow: `inset 0 0 0 2px ${pin.color}`, animation: 'mtcPinPulse 2.2s ease-out infinite' }} />
              </span>
            </button>
          ))}
          {peoplePos.map((person) => (
            <div key={person.name} className="absolute z-10 -translate-x-1/2 -translate-y-1/2 text-center" style={{ left: `${person.x}%`, top: `${person.y}%` }}>
              <button type="button" aria-label={`Osoba ${person.name} — rozmowa i dodaj do znajomych`}
                onClick={(e) => { e.stopPropagation(); setSelectedPerson(selectedPerson === person.name ? null : person.name); pokeBars(); }}
                className="block h-28 w-16 cursor-pointer rounded-full"
                style={{ animation: 'mtcPersonGlow 2.6s ease-in-out infinite' }}>
                <span className="sr-only">{person.name} {person.icon}{friends.includes(person.name) ? ' w znajomych' : ''}</span>
              </button>
              <span aria-hidden="true" className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/55 px-2 py-0.5 text-[9px] font-black text-cyan-100 backdrop-blur-md">
                {person.name} {person.icon} {person.name === 'Chen_Li' ? 'Hello → Cześć' : person.name === 'Elena' ? 'Hola → Cześć' : 'Szukam zlecenia'}
              </span>
              {selectedPerson === person.name && (
                <div className="absolute bottom-full left-1/2 z-30 mb-1 w-40 -translate-x-1/2 rounded-2xl bg-black/55 p-2 backdrop-blur-xl" role="menu" aria-label={`Akcje: ${person.name}`}>
                  <div className="mb-1 text-[10px] font-black text-cyan-100">{person.name}</div>
                  <button type="button" className="mb-1 flex w-full cursor-pointer items-center gap-1.5 rounded-xl bg-cyan-300 px-2.5 py-1.5 text-[11px] font-black text-slate-950"
                    onClick={(e) => { e.stopPropagation(); setChatPartner(person.name); setMessengerOpen(true); setSelectedPerson(null); pokeBars(); }}>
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
          {/* postać gracza jak w Simsach: realistyczna, chodzi po scenie między ludźmi */}
          {cameraView !== 'pierwsza' ? (
          <div className="absolute z-20 transition-all duration-150 ease-linear"
            style={{ left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%,-100%)' }}>
            <RealCharacter walking={walking} facing={facing} view={cameraView} scale={(0.62 + ((pos.y - 38) / 50) * 0.75) * (cameraView === 'bok' ? 1.12 : 1)} />
          </div>
          ) : (
          <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 text-center">
            <div className="text-2xl text-cyan-100" style={{ textShadow: '0 0 12px rgba(34,211,238,.9)' }}>＋</div>
            <div className="mt-10 flex justify-between gap-16 text-3xl opacity-90"><span>🧤</span><span>🧤</span></div>
          </div>
          )}
          {/* życie sceny: ruchome pojazdy i migoczące latarnie */}
          <SceneVehicle top="57%" duration="11s" delay="0s" body="#1f2937" />
          <SceneVehicle top="63%" duration="14s" delay="4.5s" reverse body="#7f1d1d" />
          <SceneVehicle top="52%" duration="17s" delay="8s" body="#164e63" />
          <SceneLamp x="12%" y="47%" delay="0s" />
          <SceneLamp x="38%" y="42%" delay="0.9s" />
          <SceneLamp x="63%" y="44%" delay="1.7s" />
          <SceneLamp x="88%" y="49%" delay="0.4s" />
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
            <button type="button" aria-label="Przybliż" onClick={() => { setZoom((z) => Math.min(2.4, +(z + 0.15).toFixed(2))); pokeBars(); }}
              className="cursor-pointer px-2.5 py-1 text-base font-black text-white">+</button>
            <button type="button" aria-label="Oddal" onClick={() => { setZoom((z) => Math.max(0.7, +(z - 0.15).toFixed(2))); pokeBars(); }}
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

      {/* karty jak na wideo: 01 / 02 / 03 */}
      {!galaxy && barsVisible && (
        <div className="absolute left-2 top-[132px] z-40 flex w-[118px] flex-col gap-1.5" aria-label="Karty MTC Work">
          <button type="button" onClick={() => { pickCategory('ZLECENIA'); setDrawerOpen(true); pokeBars(); }}
            className="cursor-pointer rounded-2xl border border-cyan-300/25 bg-[#04101f]/75 px-2.5 py-2 text-left backdrop-blur-xl">
            <span className="text-[9px] font-black tracking-widest text-amber-300">01</span>
            <span className="block text-[10.5px] font-black text-white">SZUKAJ ZLECEŃ</span>
            <span className="block truncate text-[9px] font-bold text-slate-200">{card ? card.title : '776 ogłoszeń MTC'}</span>
          </button>
          <button type="button" onClick={() => { pickCategory('ZWIEDZANIE'); pokeBars(); }}
            className="cursor-pointer rounded-2xl border border-cyan-300/25 bg-[#04101f]/75 px-2.5 py-2 text-left backdrop-blur-xl">
            <span className="text-[9px] font-black tracking-widest text-amber-300">02</span>
            <span className="block text-[10.5px] font-black text-white">ODKRYWAJ MIASTO</span>
            <span className="block truncate text-[9px] font-bold text-slate-200">{card ? card.city : 'Olkusz'} · sektor {sceneSector}</span>
          </button>
          <button type="button" onClick={() => { setChatPartner(selectedPerson || 'Chen_Li'); setMessengerOpen(true); pokeBars(); }}
            className="cursor-pointer rounded-2xl border border-cyan-300/25 bg-[#04101f]/75 px-2.5 py-2 text-left backdrop-blur-xl">
            <span className="text-[9px] font-black tracking-widest text-amber-300">03</span>
            <span className="block text-[10.5px] font-black text-white">TŁUMACZENIE LIVE</span>
            <span className="block text-[9px] font-bold text-slate-200">EN → PL · Hello / Cześć</span>
          </button>
          <span className="rounded-full bg-black/45 px-2 py-1 text-center text-[8.5px] font-black text-cyan-100 backdrop-blur-md">
            {sceneLoading ? 'Generuję scenę…' : sceneSource}
          </span>
        </div>
      )}
      {/* minimapka u góry: pozycja w realnym świecie */}
      {!galaxy && (
        <div className={`absolute right-2 top-[132px] z-40 h-[86px] w-[118px] overflow-hidden rounded-2xl ${glass} ${barAnim} ${barsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
          aria-label="Minimapka — Twoja pozycja w realnym świecie">
          <iframe key={minimapUrl} title="Minimapka Google" src={minimapUrl}
            className="pointer-events-none h-full w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[15px]" aria-hidden="true">📍</span>
          <span className="absolute bottom-1 left-1 rounded-full bg-black/55 px-1.5 py-0.5 text-[8.5px] font-black text-cyan-100">
            {searchQuery.trim() || (card ? card.city : 'Olkusz')}
          </span>
        </div>
      )}
      {/* joystick ruchu bohatera po ulicy 360 */}
      {!galaxy && (
        <div className={`absolute bottom-24 left-2 z-40 grid grid-cols-3 gap-1 ${barAnim} ${barsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'}`} aria-label="Ruch awatara">
          <span />
          <button type="button" aria-label="Idź w przód (przytrzymaj, aby iść)" onPointerDown={(e) => { e.preventDefault(); heldRef.current = { x: 0, y: -1 }; }} onPointerUp={() => { heldRef.current = { x: 0, y: 0 }; }} onPointerLeave={() => { heldRef.current = { x: 0, y: 0 }; }} className="cursor-pointer rounded-full bg-black/40 px-2.5 py-1.5 text-white backdrop-blur-md">↑</button>
          <span />
          <button type="button" aria-label="Idź w lewo (przytrzymaj, aby iść)" onPointerDown={(e) => { e.preventDefault(); heldRef.current = { x: -1, y: 0 }; }} onPointerUp={() => { heldRef.current = { x: 0, y: 0 }; }} onPointerLeave={() => { heldRef.current = { x: 0, y: 0 }; }} className="cursor-pointer rounded-full bg-black/40 px-2.5 py-1.5 text-white backdrop-blur-md">←</button>
          <button type="button" aria-label="Idź w tył (przytrzymaj, aby iść)" onPointerDown={(e) => { e.preventDefault(); heldRef.current = { x: 0, y: 1 }; }} onPointerUp={() => { heldRef.current = { x: 0, y: 0 }; }} onPointerLeave={() => { heldRef.current = { x: 0, y: 0 }; }} className="cursor-pointer rounded-full bg-black/40 px-2.5 py-1.5 text-white backdrop-blur-md">↓</button>
          <button type="button" aria-label="Idź w prawo (przytrzymaj, aby iść)" onPointerDown={(e) => { e.preventDefault(); heldRef.current = { x: 1, y: 0 }; }} onPointerUp={() => { heldRef.current = { x: 0, y: 0 }; }} onPointerLeave={() => { heldRef.current = { x: 0, y: 0 }; }} className="cursor-pointer rounded-full bg-black/40 px-2.5 py-1.5 text-white backdrop-blur-md">→</button>
        </div>
      )}

      {panel === 'sklep' && <MtcShopPanel onClose={() => setPanel(null)} />}
      {panel === 'siec' && (
        <MtcNetworkPanel onClose={() => setPanel(null)}
          onPickPlace={(q) => { onSearchChange(q); setCardIdx(0); setPanel(null); setDrawerOpen(true); pokeBars(); }}
          onMessage={(partner) => { setChatPartner(partner); setMessengerOpen(true); setPanel(null); pokeBars(); }} />
      )}

      {/* messenger nad dolnym paskiem */}
      {messengerOpen && (
        <div className="absolute inset-x-2 bottom-24 z-50 rounded-2xl bg-black/45 p-2.5 backdrop-blur-xl" aria-label={`Czat z rozmówcą ${chatPartner || "MTC"}`}>
          <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-black text-cyan-100">
            <span>Rozmowa: {chatPartner || 'MTC'} · [PL ⇄ CN] translator · demo</span>
            <button type="button" aria-label="Zamknij messenger" onClick={() => setMessengerOpen(false)} className="cursor-pointer text-slate-200"><X className="h-4 w-4" /></button>
          </div>
          <div className="max-h-28 space-y-1 overflow-y-auto text-[11.5px] font-semibold text-slate-100">
            <p className="rounded-xl bg-white/10 px-2.5 py-1.5">{chatPartner || 'MTC'}: Dzień dobry! (przetłumaczono na PL)</p>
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
        <div className="flex items-center gap-1.5 overflow-x-auto rounded-full bg-black/30 p-1.5 backdrop-blur-xl">
          <MtcNavDrawer {...nav} onCategory={pickCategory} />
          <button type="button" aria-expanded={drawerOpen} onClick={() => { setDrawerOpen((v) => !v); pokeBars(); }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-black text-white">
            {drawerOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />} Oferty
          </button>
          <button type="button" aria-pressed={generatorOn} onClick={() => { setGeneratorOn((v) => !v); setCamera360(false); setGalaxy(false); pokeBars(); }}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-black ${generatorOn && !galaxy && !camera360 ? 'bg-amber-300 text-slate-950' : 'bg-white/10 text-white'}`}>
            Generator
          </button>
          <button type="button" aria-pressed={camera360} onClick={() => { setCamera360((v) => !v); setGalaxy(false); pokeBars(); }}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-black ${camera360 && !galaxy ? 'bg-cyan-300 text-slate-950' : 'bg-white/10 text-white'}`}>
            <Camera className="h-4 w-4" /> Kamera 360
          </button>
          <button type="button" aria-pressed={galaxy} onClick={toggleGalaxy}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-black ${galaxy ? 'bg-violet-400/80 text-slate-950' : 'bg-white/10 text-white'}`}>
            <Orbit className="h-4 w-4" /> Galaktyka
          </button>
          <button type="button" aria-pressed={panel === 'sklep'} onClick={() => { setPanel(panel === 'sklep' ? null : 'sklep'); pokeBars(); }}
            className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-black ${panel === 'sklep' ? 'bg-amber-300 text-slate-950' : 'bg-white/10 text-white'}`}>
            🛒 Sklep
          </button>
          <button type="button" aria-pressed={panel === 'siec'} onClick={() => { setPanel(panel === 'siec' ? null : 'siec'); pokeBars(); }}
            className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-black ${panel === 'siec' ? 'bg-amber-300 text-slate-950' : 'bg-white/10 text-white'}`}>
            🏭 Huby · 192
          </button>
          <button type="button" aria-label={`Kamera postaci: ${cameraView}. Kliknij, aby zmienić.`}
            onClick={() => { setCameraView((v) => v === 'plecy' ? 'bok' : v === 'bok' ? 'gora' : v === 'gora' ? 'pierwsza' : 'plecy'); pokeBars(); }}
            className="shrink-0 cursor-pointer rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-black text-white">
            🎥 {cameraView === 'plecy' ? 'Za plecami' : cameraView === 'bok' ? 'Z boku' : cameraView === 'gora' ? 'Z góry' : 'Pierwsza osoba'}
          </button>
          <button type="button" onClick={() => { setLiveMode(false); setGalaxy(false); setMessengerOpen(false); setPanel(null); }}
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
