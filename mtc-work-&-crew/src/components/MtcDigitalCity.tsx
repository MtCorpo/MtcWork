import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BedDouble, Briefcase, Bus, Car, ChevronLeft, ChevronRight, Compass, Globe2,
  Map as MapIcon, Menu, MessageCircle, Navigation, PersonStanding, Plane,
  Network, Search, Shirt, ShoppingBag, Star, UserPlus, Video, X,
} from 'lucide-react';
import type { AnnouncementModule, JobItem } from '../types/jobs';
import type { GlobalCatalogEntry, WorldPillar } from '../data/globalCatalog';
import { STREET_SCENE } from '../data/sceneImages';
import { MTC_LISTING_COUNTS } from '../data/mtcListings';
import {
  MTC_HUB_NETWORK, PlayerCameraSystem, SmartGearShop,
  type SmartGearItem,
} from '../lib/mtcPlayerSystems';

/**
 * MTC Work — cyfrowa podróż 3D (grafika Mikro 2026-12-31, 1:1):
 * panel w zaokrąglonej ramie, pigułki regionów (Świat/Polska/Niemcy/
 * Hiszpania/192) i kategorii (Zlecenia/Noclegi/Komunikacja/Zwiedzanie),
 * scena LIVE STREET VIEW z awatarem od tyłu między ludźmi, pinami ofert,
 * ruchomymi pojazdami, busem i samolotem; podróż po świecie pieszo,
 * autem, busem i samolotem; boczne Dam pracę / Szukam; wyszukiwarka
 * z suwakiem promienia i karta ogłoszeń pod sceną.
 * Ogłoszenia: tylko MTC/MMT (1352), dane z propsów bez zmian.
 */

export type CityCategory = 'ZLECENIA' | 'NOCLEGI' | 'KOMUNIKACJA' | 'ZWIEDZANIE';
type TravelMode = 'PIESZO' | 'AUTO' | 'BUS' | 'SAMOLOT';

const CATEGORIES: Array<{ id: CityCategory; label: string; icon: React.ReactNode }> = [
  { id: 'ZLECENIA', label: 'Zlecenia', icon: <Briefcase className="h-3.5 w-3.5" /> },
  { id: 'NOCLEGI', label: 'Noclegi', icon: <BedDouble className="h-3.5 w-3.5" /> },
  { id: 'KOMUNIKACJA', label: 'Komunikacja', icon: <Bus className="h-3.5 w-3.5" /> },
  { id: 'ZWIEDZANIE', label: 'Zwiedzanie', icon: <Compass className="h-3.5 w-3.5" /> },
];

const REGIONS = [
  { id: 'SWIAT', label: '🌐 Świat', place: 'Olkusz (Rynek)', query: '' },
  { id: 'POLSKA', label: '🇵🇱 Polska', place: 'Olkusz (Rynek)', query: '' },
  { id: 'NIEMCY', label: '🇩🇪 Niemcy', place: 'Berlin', query: 'Berlin' },
  { id: 'HISZPANIA', label: '🇪🇸 Hiszpania', place: 'Madryt', query: 'Madryt' },
];

const TRAVEL: Array<{ id: TravelMode; label: string; icon: React.ReactNode }> = [
  { id: 'PIESZO', label: 'Pieszo', icon: <PersonStanding className="h-3.5 w-3.5" /> },
  { id: 'AUTO', label: 'Auto', icon: <Car className="h-3.5 w-3.5" /> },
  { id: 'BUS', label: 'Bus', icon: <Bus className="h-3.5 w-3.5" /> },
  { id: 'SAMOLOT', label: 'Samolot', icon: <Plane className="h-3.5 w-3.5" /> },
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
            <button type="button" className={item} onClick={go(onOpenCity)}><Navigation className="h-4 w-4 text-emerald-300" /> Cyfrowa podróż 3D · ulica z awatarem</button>
            <button type="button" className={item} onClick={go(onOpenGlobe)}><Globe2 className="h-4 w-4 text-cyan-300" /> Glob · 192 stolice</button>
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
              {MTC_LISTING_COUNTS.total} ogłoszeń tylko MTC/MMT. Oferty w trakcie rozwoju — „jak będziemy w strefie naborów pracowniczych, na pewno się odezwiemy”.
            </p>
          </aside>
        </div>
      )}
    </>
  );
};

/* ---------------- Animacje sceny ---------------- */

const SceneStyle: React.FC = () => (
  <style>{`
    @keyframes mtcDriveRight{0%{left:-24%;opacity:0}8%{opacity:1}92%{opacity:1}100%{left:106%;opacity:0}}
    @keyframes mtcDriveLeft{0%{left:106%;opacity:0}8%{opacity:1}92%{opacity:1}100%{left:-24%;opacity:0}}
    @keyframes mtcFly{0%{left:-16%;top:16%;opacity:0}10%{opacity:1}55%{top:7%}90%{opacity:1}100%{left:108%;top:3%;opacity:0}}
    @keyframes mtcPinPulse{0%{transform:scale(.7);opacity:.95}100%{transform:scale(2.1);opacity:0}}
    @keyframes mtcLegSwing{0%,100%{transform:rotate(16deg)}50%{transform:rotate(-16deg)}}
    @keyframes mtcArmSwing{0%,100%{transform:rotate(-13deg)}50%{transform:rotate(13deg)}}
    @keyframes mtcBodyBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
    @keyframes mtcLampFlicker{0%,100%{opacity:.55}50%{opacity:1}}
  `}</style>
);

const SceneCar: React.FC<{ top: string; duration: string; delay: string; reverse?: boolean; body: string }> = ({ top, duration, delay, reverse, body }) => (
  <div aria-hidden="true" className="pointer-events-none absolute z-[15] w-[24%]"
    style={{ top, left: reverse ? '106%' : '-24%', animation: `${reverse ? 'mtcDriveLeft' : 'mtcDriveRight'} ${duration} linear ${delay} infinite` }}>
    <svg viewBox="0 0 160 62" className="w-full" style={{ transform: reverse ? 'scaleX(-1)' : undefined, filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.65))' }}>
      <path d="M8 44 Q10 32 30 29 L48 15 Q54 10 66 10 L98 10 Q110 10 120 20 L138 29 Q152 32 153 42 L152 48 Q151 52 144 52 L136 52 A13 13 0 0 0 110 52 L52 52 A13 13 0 0 0 26 52 L14 52 Q7 52 8 44 Z" fill={body} stroke="rgba(255,255,255,.28)" strokeWidth="1.5" />
      <path d="M52 27 L64 15 L80 15 L80 27 Z M86 15 L100 15 L114 27 L86 27 Z" fill="#bfe9ff" opacity="0.85" />
      <circle cx="39" cy="52" r="10" fill="#0b1220" stroke="#94a3b8" strokeWidth="2.5" />
      <circle cx="123" cy="52" r="10" fill="#0b1220" stroke="#94a3b8" strokeWidth="2.5" />
      <ellipse cx="150" cy="40" rx="5" ry="3.4" fill="#fef9c3" />
      <ellipse cx="11" cy="40" rx="4" ry="3" fill="#f87171" />
    </svg>
  </div>
);

const SceneBus: React.FC<{ top: string; duration: string; delay: string }> = ({ top, duration, delay }) => (
  <div aria-hidden="true" className="pointer-events-none absolute z-[16] w-[38%]"
    style={{ top, left: '-40%', animation: `mtcDriveRight ${duration} linear ${delay} infinite` }}>
    <svg viewBox="0 0 220 84" className="w-full" style={{ filter: 'drop-shadow(0 10px 12px rgba(0,0,0,.7))' }}>
      <rect x="6" y="10" width="196" height="52" rx="12" fill="#0e7490" stroke="rgba(255,255,255,.35)" strokeWidth="2" />
      <rect x="6" y="44" width="196" height="8" fill="#facc15" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={16 + i * 30} y="18" width="24" height="20" rx="4" fill="#bfe9ff" opacity="0.9" />
      ))}
      <rect x="186" y="18" width="14" height="34" rx="4" fill="#e0f2fe" opacity="0.85" />
      <text x="52" y="60" fontSize="11" fontWeight="900" fill="#ffffff">MTC · BUS</text>
      <circle cx="48" cy="66" r="13" fill="#0b1220" stroke="#94a3b8" strokeWidth="3" />
      <circle cx="168" cy="66" r="13" fill="#0b1220" stroke="#94a3b8" strokeWidth="3" />
      <ellipse cx="200" cy="52" rx="5" ry="4" fill="#fef9c3" />
    </svg>
  </div>
);

const ScenePlane: React.FC<{ duration: string; delay: string }> = ({ duration, delay }) => (
  <div aria-hidden="true" className="pointer-events-none absolute z-[14] w-[26%]"
    style={{ left: '-16%', top: '14%', animation: `mtcFly ${duration} linear ${delay} infinite` }}>
    <svg viewBox="0 0 200 70" className="w-full" style={{ filter: 'drop-shadow(0 6px 10px rgba(0,0,0,.55))' }}>
      <path d="M6 44 Q60 34 128 30 L178 26 Q196 25 194 33 Q192 40 172 42 L120 46 L96 62 L82 62 L94 47 L52 50 L34 60 L24 59 L34 49 Q10 50 6 44 Z" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.5" />
      <path d="M88 32 L118 12 L132 12 L112 31 Z" fill="#38bdf8" />
      <path d="M20 42 L8 24 L20 23 L34 40 Z" fill="#0284c7" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <circle key={i} cx={70 + i * 13} cy="36" r="3" fill="#0c4a6e" />
      ))}
      <path d="M2 48 Q-30 52 -70 58" stroke="rgba(255,255,255,.55)" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  </div>
);

/* Awatar od tyłu, normalne proporcje, chodzi między ludźmi sceny */
const Avatar: React.FC<{ walking: boolean; facing: 1 | -1; gear?: SmartGearItem | null }> = ({ walking, facing, gear }) => (
  <div aria-label="Awatar gracza" style={{ width: 64, transform: `scaleX(${facing})`, transformOrigin: '50% 100%' }}>
    <svg width="64" height="142" viewBox="0 0 72 158" role="img"
      style={{ filter: 'drop-shadow(0 12px 14px rgba(0,0,0,.6))', animation: walking ? 'mtcBodyBob .42s ease-in-out infinite' : undefined }}>
      <ellipse cx="36" cy="152" rx="20" ry="5" fill="none" stroke="#34d399" strokeWidth="2.5" opacity="0.95" />
      <g style={{ transformOrigin: '31px 88px', animation: walking ? 'mtcLegSwing .42s ease-in-out infinite' : undefined }}>
        <path d="M31 86 L28 132 L27 146" stroke="#26364d" strokeWidth="11" strokeLinecap="round" fill="none" />
        <path d="M20 150 L34 150 L34 143 L24 143 Q19 143 20 150 Z" fill="#e5e7eb" />
      </g>
      <g style={{ transformOrigin: '41px 88px', animation: walking ? 'mtcLegSwing .42s ease-in-out infinite reverse' : undefined }}>
        <path d="M41 86 L45 132 L46 146" stroke="#2f425c" strokeWidth="11" strokeLinecap="round" fill="none" />
        <path d="M39 150 L54 150 L53 143 L43 143 Q38 143 39 150 Z" fill="#f3f4f6" />
      </g>
      <path d="M22 34 Q36 27 50 34 L48 88 Q36 93 24 88 Z" fill="#155e75" stroke="#0b3542" strokeWidth="1.5" />
      <rect x={gear?.id === 'smart_backpack' ? 24 : 28} y="38" width={gear?.id === 'smart_backpack' ? 24 : 16} height="34" rx="6" fill="#92400e" stroke="#78350f" strokeWidth="1.5" />
      <rect x="31" y="46" width="10" height="12" rx="3" fill="#b45309" />
      {gear?.id === 'smart_backpack' && (
        <g>
          <rect x="27" y="56" width="18" height="9" rx="2" fill="#082f3a" stroke="#22d3ee" strokeWidth="1" />
          <text x="36" y="63" fontSize="6" fontWeight="900" fill="#67e8f9" textAnchor="middle">HUD</text>
        </g>
      )}
      <g style={{ transformOrigin: '23px 40px', animation: walking ? 'mtcArmSwing .42s ease-in-out infinite' : undefined }}>
        <path d="M23 40 L16 74" stroke="#155e75" strokeWidth="9" strokeLinecap="round" />
        <circle cx="15" cy="78" r="4.5" fill="#d9a066" />
      </g>
      <g style={{ transformOrigin: '49px 40px', animation: walking ? 'mtcArmSwing .42s ease-in-out infinite reverse' : undefined }}>
        <path d="M49 40 L56 74" stroke="#155e75" strokeWidth="9" strokeLinecap="round" />
        <circle cx="57" cy="78" r="4.5" fill="#d9a066" />
      </g>
      <rect x="32" y="24" width="8" height="9" rx="3" fill="#d9a066" />
      <circle cx="36" cy="15" r="12" fill="#d9a066" />
      <path d="M24 16 Q22 2 36 2 Q50 2 48 16 Q48 27 42 25 Q36 29 30 25 Q24 27 24 16 Z" fill="#2b2118" />
      {gear?.id === 'scooter_mk1' && (
        <g aria-label="Smart Hulajnoga Pro">
          <path d="M8 152 L58 152" stroke="#22d3ee" strokeWidth="4" strokeLinecap="round" />
          <path d="M54 152 L58 108 M50 108 L64 108" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" fill="none" />
          <circle cx="12" cy="154" r="5" fill="#0b1220" stroke="#67e8f9" strokeWidth="2" />
          <circle cx="56" cy="154" r="5" fill="#0b1220" stroke="#67e8f9" strokeWidth="2" />
        </g>
      )}
      {gear?.id === 'bike_mk1' && (
        <g aria-label="E-Rower Miejski">
          <circle cx="16" cy="146" r="11" fill="none" stroke="#67e8f9" strokeWidth="3" />
          <circle cx="56" cy="146" r="11" fill="none" stroke="#67e8f9" strokeWidth="3" />
          <path d="M16 146 L34 122 L56 146 L36 146 L28 122 M34 122 L52 120 M52 120 L56 146" stroke="#e2e8f0" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      )}
    </svg>
  </div>
);

/* Człowiek sceny z plakietką imienia, klikalny */
const ScenePerson: React.FC<{ name: string; note: string; x: string; y: string; coat: string; onTap: () => void }> = ({ name, note, x, y, coat, onTap }) => (
  <div className="absolute z-[18] -translate-x-1/2 -translate-y-full text-center" style={{ left: x, top: y }}>
    <span className="mb-0.5 inline-block whitespace-nowrap rounded-full bg-black/55 px-2 py-0.5 text-[9px] font-black text-cyan-100 backdrop-blur-md">
      {name} <span className="text-slate-300">{note}</span>
    </span>
    <button type="button" aria-label={`Osoba ${name} — rozmowa i dodaj do znajomych`} onClick={(e) => { e.stopPropagation(); onTap(); }}
      className="mx-auto block cursor-pointer">
      <svg width="34" height="76" viewBox="0 0 72 158" role="img" style={{ filter: 'drop-shadow(0 8px 8px rgba(0,0,0,.55))' }}>
        <ellipse cx="36" cy="152" rx="18" ry="4" fill="none" stroke="#22d3ee" strokeWidth="2.5" opacity="0.85" />
        <path d="M31 86 L28 146 M41 86 L45 146" stroke="#1e293b" strokeWidth="11" strokeLinecap="round" fill="none" />
        <path d="M22 34 Q36 27 50 34 L48 88 Q36 93 24 88 Z" fill={coat} />
        <path d="M23 40 L16 74 M49 40 L56 74" stroke={coat} strokeWidth="9" strokeLinecap="round" />
        <circle cx="36" cy="15" r="12" fill="#d9a066" />
        <path d="M24 16 Q22 2 36 2 Q50 2 48 16 Q48 25 42 24 Q36 27 30 24 Q24 25 24 16 Z" fill="#1f2937" />
      </svg>
    </button>
  </div>
);

/* ---------------- Cyfrowa podróż 3D ---------------- */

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

const PIN_SPOTS = [
  { x: 16, y: 26, color: '#22d3ee' },
  { x: 38, y: 32, color: '#facc15' },
  { x: 58, y: 36, color: '#fb7185' },
  { x: 72, y: 42, color: '#38bdf8' },
  { x: 88, y: 28, color: '#22d3ee' },
];

export const MtcDigitalCity: React.FC<DigitalCityProps> = ({
  jobs, catalogItems, searchQuery, onSearchChange, onChangePillar,
  userLocation, onSelectJob, onChatJob, onLiveModeChange, nav,
}) => {
  const [category, setCategory] = useState<CityCategory>('ZLECENIA');
  const [region, setRegion] = useState(REGIONS[0]);
  const [travel, setTravel] = useState<TravelMode>('PIESZO');
  const [radiusKm, setRadiusKm] = useState(10);
  const [cardIdx, setCardIdx] = useState(0);
  const cameraRef = useRef<PlayerCameraSystem | null>(null);
  if (!cameraRef.current) cameraRef.current = new PlayerCameraSystem();
  const camera = cameraRef.current;
  const [zoom, setZoom] = useState(camera.zoom);
  const [camDistance, setCamDistance] = useState(camera.distance);
  const shopRef = useRef<SmartGearShop | null>(null);
  if (!shopRef.current) shopRef.current = new SmartGearShop();
  const [gear, setGear] = useState<SmartGearItem | null>(null);
  const [panel, setPanel] = useState<'SKLEP' | 'HUBY' | null>(null);
  const [pos, setPos] = useState({ x: 50, y: 88 });
  const [walking, setWalking] = useState(false);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [world, setWorld] = useState({ x: 0, y: 0 });
  const [selectedPerson, setSelectedPerson] = useState<string | null>(null);
  const [friends, setFriends] = useState<string[]>([]);
  const [chatPartner, setChatPartner] = useState<string | null>(null);
  const [messages, setMessages] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const origin = userLocation || { lat: 50.2912, lng: 19.563 }; // Olkusz

  useEffect(() => { onLiveModeChange?.(false); }, [onLiveModeChange]);

  /* kamera TPP: kółko/pinch na scenie + pętla requestAnimationFrame */
  useEffect(() => {
    const el = sceneRef.current;
    if (!el) return;
    const detach = camera.attach(el);
    let raf = 0;
    const loop = () => {
      if (camera.update()) {
        setZoom(camera.zoom);
        setCamDistance(camera.distance);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { detach(); cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
  const placeLabel = searchQuery.trim() || (card ? card.city : region.place);
  const minimapUrl = `https://www.google.com/maps?q=${encodeURIComponent(placeLabel)}&z=15&output=embed`;

  /* ruch awatara: stuknij scenę, awatar idzie, ulica przesuwa się pod nim */
  const walkTo = (clientX: number, clientY: number) => {
    const el = sceneRef.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const tx = Math.max(14, Math.min(86, ((clientX - r.left) / r.width) * 100));
    const ty = Math.max(58, Math.min(94, ((clientY - r.top) / r.height) * 100));
    const speed = shopRef.current?.speedMultiplier ?? 1;
    setFacing(tx >= pos.x ? 1 : -1);
    setWorld((w) => ({ x: w.x + (tx - pos.x) * 1.6 * speed, y: w.y + (ty - pos.y) * 1.1 }));
    setPos({ x: tx, y: ty });
    setWalking(true);
    window.setTimeout(() => setWalking(false), Math.round(1100 / speed));
  };

  const goTravel = (mode: TravelMode) => {
    setTravel(mode);
    setWalking(true);
    window.setTimeout(() => setWalking(false), 1400);
    if (mode === 'SAMOLOT') {
      const next = REGIONS[(REGIONS.findIndex((r) => r.id === region.id) + 1) % REGIONS.length];
      setRegion(next);
      onSearchChange(next.query);
      setCardIdx(0);
      setRadiusKm(100);
    } else if (mode === 'BUS' || mode === 'AUTO') {
      setRadiusKm((v) => Math.min(100, v + 20));
      setWorld((w) => ({ x: w.x + 60, y: w.y }));
    }
  };

  const people = [
    { name: 'MTC_Kamil', note: '💬', x: '24%', y: '76%', coat: '#1d4ed8' },
    { name: 'Chen_Li', note: 'Hello → Cześć', x: '70%', y: '72%', coat: '#b45309' },
    { name: 'Elena', note: '📞 Hola → Cześć', x: '85%', y: '82%', coat: '#6d28d9' },
  ];

  return (
    <section aria-label="MTC Work — cyfrowa podróż 3D"
      className="rounded-[28px] border border-cyan-300/20 bg-gradient-to-b from-[#0a1a33] via-[#081426] to-[#050d1c] p-2.5 shadow-[0_18px_50px_rgba(2,8,23,0.6)]">
      <SceneStyle />

      {/* regiony jak na grafice */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
        {REGIONS.map((r) => (
          <button key={r.id} type="button" aria-pressed={region.id === r.id}
            onClick={() => { setRegion(r); onSearchChange(r.query); setCardIdx(0); if (r.query) setRadiusKm(100); }}
            className={`whitespace-nowrap rounded-full px-3.5 py-2 text-[12px] font-black cursor-pointer ${region.id === r.id
              ? 'border border-cyan-300 bg-cyan-400/25 text-white shadow-[0_0_18px_rgba(34,211,238,0.45)]'
              : 'border border-cyan-300/20 bg-[#04101f]/80 text-slate-100'}`}>
            {r.label}
          </button>
        ))}
        <button type="button" aria-label="192 stolice — glob" onClick={nav.onOpenGlobe}
          className="shrink-0 cursor-pointer rounded-full border border-amber-300/60 bg-black/30 px-3 py-2 text-[12px] font-black text-amber-200">
          192
        </button>
      </div>

      {/* kategorie jak na grafice */}
      <div className="mb-2 flex items-center gap-1 rounded-full border border-cyan-300/20 bg-[#04101f]/80 p-1">
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" onClick={() => pickCategory(c.id)} aria-pressed={category === c.id}
            className={`flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-1 py-2 text-[11.5px] font-black cursor-pointer ${category === c.id
              ? 'bg-gradient-to-r from-cyan-300 to-sky-400 text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.5)]'
              : 'text-slate-100'}`}>
            {c.icon} {c.label}
          </button>
        ))}
      </div>

      {/* scena z bocznymi szynami */}
      <div className="flex items-stretch gap-1.5">
        <div className="flex w-9 shrink-0 flex-col items-center gap-2 py-1">
          <div className="flex h-28 w-6 items-end justify-center rounded-full border border-cyan-300/25 bg-black/35 py-1.5"
            aria-label={`Kamera TPP, odległość ${camDistance.toFixed(1)} m, zoom ${Math.round(zoom * 100)}%`}>
            <div className="w-1.5 rounded-full bg-gradient-to-t from-amber-400 to-cyan-300"
              style={{ height: `${Math.max(10, camera.railFill * 100)}%` }} />
          </div>
          <button type="button" onClick={() => nav.onModule('DAM_PRACE')}
            className="cursor-pointer rounded-full bg-amber-300 px-2 py-4 text-[12px] font-black text-slate-950 shadow-[0_0_16px_rgba(252,211,77,0.45)] [writing-mode:vertical-rl]">
            Dam pracę
          </button>
        </div>

        <div ref={sceneRef} role="application" tabIndex={0}
          aria-label="Cyfrowa podróż 3D po krainie MTC Work. Stuknij scenę, aby przejść w to miejsce."
          onClick={(e) => walkTo(e.clientX, e.clientY)}
          className="relative aspect-[4/5] min-w-0 flex-1 overflow-hidden rounded-3xl border border-cyan-300/25 outline-none sm:aspect-[16/10]"
          style={{ background: 'linear-gradient(180deg,#0b1e3a 0%,#12294d 40%,#0a1c33 100%)' }}>
          <img src={STREET_SCENE} alt="" aria-hidden="true" draggable={false}
            className="absolute inset-0 h-full w-full object-cover"
            style={{
              transform: `scale(${1.18 * zoom}) translate(${Math.max(-70, Math.min(70, -world.x))}px, ${Math.max(-44, Math.min(44, -world.y))}px)`,
              transition: `transform ${Math.round(1100 / (gear?.speedMultiplier ?? 1))}ms ease-out`,
            }} />
          {/* siatka 3D na ulicy */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] opacity-50"
            style={{
              backgroundImage: 'linear-gradient(rgba(103,232,249,.55) 1px,transparent 1px),linear-gradient(90deg,rgba(103,232,249,.55) 1px,transparent 1px)',
              backgroundSize: '34px 22px',
              transform: 'perspective(320px) rotateX(58deg)',
              transformOrigin: '50% 100%',
              maskImage: 'linear-gradient(180deg,transparent,black 45%)',
              WebkitMaskImage: 'linear-gradient(180deg,transparent,black 45%)',
            }} />
          <div className="absolute left-1/2 top-2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/45 px-3 py-1 text-[9.5px] font-black tracking-wide text-cyan-100 backdrop-blur-md">
            LIVE STREET VIEW • {placeLabel} | Kamera TPP {camDistance.toFixed(1)} m
          </div>
          {/* minimapka w scenie, jak na grafice */}
          <div className="absolute right-2 top-9 z-30 h-16 w-20 overflow-hidden rounded-xl border border-cyan-300/35 shadow-lg" aria-label="Minimapka">
            <iframe key={minimapUrl} title="Minimapka Google" src={minimapUrl}
              className="pointer-events-none h-full w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[13px]" aria-hidden="true">📍</span>
          </div>

          {/* samolot, bus i auta — życie jak w rzeczywistości */}
          <ScenePlane duration={travel === 'SAMOLOT' ? '7s' : '26s'} delay="1s" />
          <SceneBus top="60%" duration={travel === 'BUS' ? '8s' : '22s'} delay="3s" />
          <SceneCar top="66%" duration={travel === 'AUTO' ? '6s' : '13s'} delay="0s" body="#1f2937" />
          <SceneCar top="56%" duration="17s" delay="6s" reverse body="#7f1d1d" />
          {[12, 38, 63, 88].map((x, i) => (
            <span key={x} aria-hidden="true" className="pointer-events-none absolute z-[13] h-6 w-6 -translate-x-1/2 rounded-full"
              style={{
                left: `${x}%`, top: `${44 + (i % 2) * 4}%`,
                background: 'radial-gradient(circle,rgba(254,240,180,.95) 0%,rgba(251,191,36,.4) 40%,transparent 72%)',
                animation: `mtcLampFlicker 2.8s ease-in-out ${i * 0.7}s infinite`,
              }} />
          ))}

          {/* piny ofert z etykietami, jak na grafice */}
          {PIN_SPOTS.map((spot, i) => {
            const c = cards[(safeIdx + i) % Math.max(cards.length, 1)];
            if (!c) return null;
            return (
              <button key={`${spot.x}-${c.id}`} type="button"
                aria-label={`Oferta: ${c.title}, ${c.city}`}
                onClick={(e) => { e.stopPropagation(); setCardIdx((safeIdx + i) % cards.length); }}
                className="absolute z-20 -translate-x-1/2 cursor-pointer text-left"
                style={{ left: `${spot.x}%`, top: `${spot.y}%` }}>
                <span className="relative flex items-start gap-1">
                  <span className="relative mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/40 text-[11px] backdrop-blur-sm"
                    style={{ color: spot.color, boxShadow: `inset 0 0 0 2px ${spot.color}, 0 0 14px ${spot.color}` }}>
                    {category === 'NOCLEGI' ? '🛏' : category === 'KOMUNIKACJA' ? '🚌' : '💼'}
                    <span aria-hidden="true" className="absolute inset-0 rounded-full"
                      style={{ boxShadow: `inset 0 0 0 2px ${spot.color}`, animation: 'mtcPinPulse 2.2s ease-out infinite' }} />
                  </span>
                  <span className="max-w-[92px] rounded-lg bg-black/45 px-1.5 py-1 text-[8.5px] font-black leading-tight text-white backdrop-blur-md">
                    <span className="block truncate">{c.title.split(' — ')[0]}</span>
                    <span className="block truncate" style={{ color: spot.color }}>{c.city} · {c.priceLabel}</span>
                  </span>
                </span>
                <span aria-hidden="true" className="ml-3 block h-8 w-px" style={{ background: `linear-gradient(180deg,${spot.color},transparent)` }} />
              </button>
            );
          })}

          {/* ludzie sceny */}
          {people.map((p) => (
            <ScenePerson key={p.name} {...p} onTap={() => setSelectedPerson(selectedPerson === p.name ? null : p.name)} />
          ))}
          {selectedPerson && (
            <div className="absolute bottom-[26%] left-1/2 z-40 w-44 -translate-x-1/2 rounded-2xl bg-black/60 p-2 backdrop-blur-xl" role="menu" aria-label={`Akcje: ${selectedPerson}`}>
              <div className="mb-1 text-[10px] font-black text-cyan-100">{selectedPerson}</div>
              <button type="button" className="mb-1 flex w-full cursor-pointer items-center gap-1.5 rounded-xl bg-cyan-300 px-2.5 py-1.5 text-[11px] font-black text-slate-950"
                onClick={(e) => { e.stopPropagation(); setChatPartner(selectedPerson); setSelectedPerson(null); }}>
                <MessageCircle className="h-3.5 w-3.5" /> Rozmowa
              </button>
              <button type="button" className="flex w-full cursor-pointer items-center gap-1.5 rounded-xl bg-white/15 px-2.5 py-1.5 text-[11px] font-black text-white"
                onClick={(e) => { e.stopPropagation(); if (!friends.includes(selectedPerson)) setFriends((f) => [...f, selectedPerson]); setSelectedPerson(null); }}>
                <UserPlus className="h-3.5 w-3.5" /> {friends.includes(selectedPerson) ? 'W znajomych ✓' : 'Dodaj do znajomych'}
              </button>
            </div>
          )}

          {/* awatar od tyłu + START LIVE */}
          <div className="absolute z-[22] transition-all duration-1000 ease-out"
            style={{ left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%,-100%)' }}>
            <div className="mb-1 -translate-x-1/4 whitespace-nowrap rounded-xl bg-black/50 px-2 py-1 text-center backdrop-blur-md">
              <span className="block text-[8px] font-black tracking-widest text-emerald-300">START LIVE • AWATAR</span>
              <span className="block text-[9.5px] font-black text-white">[PL ⇄ CN] Rozmowa na żywo</span>
            </div>
            <Avatar walking={walking} facing={facing} gear={gear} />
          </div>

          <button type="button" aria-label="Poprzednia oferta"
            onClick={(e) => { e.stopPropagation(); setCardIdx(Math.max(0, safeIdx - 1)); }}
            className="absolute left-1.5 top-1/2 z-30 -translate-y-1/2 cursor-pointer rounded-full bg-black/40 p-1.5 text-white backdrop-blur-md">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" aria-label="Następna oferta"
            onClick={(e) => { e.stopPropagation(); setCardIdx(Math.min(Math.max(cards.length - 1, 0), safeIdx + 1)); }}
            className="absolute right-1.5 top-1/2 z-30 -translate-y-1/2 cursor-pointer rounded-full bg-black/40 p-1.5 text-white backdrop-blur-md">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex w-9 shrink-0 flex-col items-center gap-2 py-1">
          <div className="overflow-hidden rounded-full border border-cyan-300/25 bg-black/35">
            <button type="button" aria-label="Kamera bliżej awatara" onClick={() => camera.zoomIn()}
              className="block cursor-pointer px-2.5 py-1 text-base font-black text-white">+</button>
            <button type="button" aria-label="Kamera dalej, widok taktyczny" onClick={() => camera.zoomOut()}
              className="block cursor-pointer px-2.5 py-1 text-base font-black text-white">−</button>
          </div>
          <button type="button" aria-label="Mój awatar" onClick={() => { setPos({ x: 50, y: 88 }); setWorld({ x: 0, y: 0 }); }}
            className="cursor-pointer rounded-full border border-cyan-300/25 bg-black/35 p-2 text-cyan-100">
            <PersonStanding className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => nav.onModule('SZUKAM_ZAJECIA')}
            className="cursor-pointer rounded-full border border-cyan-300/25 bg-black/35 px-2 py-4 text-[12px] font-black text-white [writing-mode:vertical-rl]">
            Szukam
          </button>
        </div>
      </div>

      {/* podróż po świecie: pieszo / auto / bus / samolot */}
      <div className="mt-2 flex items-center gap-1.5" aria-label="Sposób podróży po krainie MTC Work">
        {TRAVEL.map((t) => (
          <button key={t.id} type="button" aria-pressed={travel === t.id} onClick={() => goTravel(t.id)}
            className={`flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-1 py-2 text-[11px] font-black cursor-pointer ${travel === t.id
              ? 'bg-gradient-to-r from-amber-300 to-yellow-400 text-slate-950 shadow-[0_0_16px_rgba(252,211,77,0.45)]'
              : 'border border-cyan-300/20 bg-[#04101f]/80 text-slate-100'}`}>
            {t.icon} {t.label}
          </button>
        ))}
        <MtcNavDrawer {...nav} onCategory={pickCategory} />
      </div>

      {/* sklep smart-sprzętu + sieć hubów 50/192 */}
      <div className="mt-2 flex items-center gap-1.5">
        <button type="button" aria-expanded={panel === 'SKLEP'}
          onClick={() => setPanel(panel === 'SKLEP' ? null : 'SKLEP')}
          className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 py-2 text-[11px] font-black cursor-pointer ${panel === 'SKLEP'
            ? 'bg-gradient-to-r from-fuchsia-300 to-pink-400 text-slate-950'
            : 'border border-fuchsia-300/30 bg-[#04101f]/80 text-slate-100'}`}>
          <ShoppingBag className="h-3.5 w-3.5" /> Sklep smart-sprzętu{gear ? ` · ${gear.icon} ×${gear.speedMultiplier}` : ''}
        </button>
        <button type="button" aria-expanded={panel === 'HUBY'}
          onClick={() => setPanel(panel === 'HUBY' ? null : 'HUBY')}
          className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 py-2 text-[11px] font-black cursor-pointer ${panel === 'HUBY'
            ? 'bg-gradient-to-r from-emerald-300 to-teal-400 text-slate-950'
            : 'border border-emerald-300/30 bg-[#04101f]/80 text-slate-100'}`}>
          <Network className="h-3.5 w-3.5" /> Huby {MTC_HUB_NETWORK.counts.polandHubs} PL · {MTC_HUB_NETWORK.counts.worldCapitals} stolic
        </button>
      </div>
      {panel === 'SKLEP' && (
        <div className="mt-2 grid grid-cols-3 gap-1.5" aria-label="Sklep ze smart-sprzętem, ceny demo w punktach MTC">
          {shopRef.current.inventory.map((item) => {
            const active = gear?.id === item.id;
            return (
              <article key={item.id} className={`rounded-2xl border p-2 ${active ? 'border-fuchsia-300 bg-fuchsia-400/15' : 'border-cyan-300/20 bg-[#04101f]/80'}`}>
                <div className="text-xl" aria-hidden="true">{item.icon}</div>
                <h3 className="text-[11px] font-black leading-tight text-white">{item.name}</h3>
                <p className="mt-0.5 text-[9.5px] font-semibold leading-snug text-slate-300">{item.desc}</p>
                <p className="mt-1 text-[9.5px] font-black text-cyan-200">
                  prędkość ×{item.speedMultiplier}
                  {item.battery !== null ? ` · bateria ${item.battery}%` : ''}
                  {item.capacityBoost ? ` · +${item.capacityBoost} paczek` : ''}
                </p>
                <button type="button" aria-pressed={active}
                  onClick={() => setGear(shopRef.current?.equipItem(active ? null : item.id) ?? null)}
                  className={`mt-1.5 w-full cursor-pointer rounded-full px-2 py-1.5 text-[10.5px] font-black ${active ? 'bg-white/15 text-white' : 'bg-fuchsia-300 text-slate-950'}`}>
                  {active ? 'Zdejmij' : `Wyposaż · ${item.cost} pkt demo`}
                </button>
              </article>
            );
          })}
        </div>
      )}
      {panel === 'HUBY' && (() => {
        const nearest = MTC_HUB_NETWORK.nearestPolandHub(origin);
        return (
          <div className="mt-2 rounded-2xl border border-emerald-300/25 bg-[#04101f]/80 p-2.5" aria-label="Sieć hubów MTC">
            <div className="text-[11.5px] font-black text-white">
              {MTC_HUB_NETWORK.counts.polandHubs} hubów w Polsce · {MTC_HUB_NETWORK.counts.polandLocales} lokali (3 na hub) · {MTC_HUB_NETWORK.counts.worldCapitals} stolic świata
            </div>
            {nearest && (
              <p className="mt-1 text-[11px] font-semibold text-slate-200">
                Najbliższy hub: <b className="text-emerald-300">{nearest.hub.city}</b> ({nearest.hub.hubId}, {nearest.hub.region}) — {nearest.km.toFixed(1)} km.
                Lokale: {nearest.hub.locales.map((l) => l.city).join(', ') || 'w rozwoju'}.
              </p>
            )}
            <div className="mt-1.5 flex flex-wrap gap-1">
              {MTC_HUB_NETWORK.servicesPerHub.map((svc) => (
                <span key={svc.id} className="rounded-full bg-emerald-400/15 px-2 py-1 text-[9.5px] font-black text-emerald-200">{svc.name}</span>
              ))}
              <span className="rounded-full bg-amber-400/15 px-2 py-1 text-[9.5px] font-black text-amber-200">
                Stolice: hub kurierski + licencja MMT, zbieranie zainteresowania
              </span>
            </div>
          </div>
        );
      })()}

      {/* wyszukiwarka + promień, jak na grafice */}
      <div className="mt-2 rounded-2xl border border-cyan-300/20 bg-[#04101f]/80 p-2.5">
        <label className="flex items-center gap-2 rounded-xl bg-black/35 px-3 py-2.5">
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
          {cards.length} ofert w promieniu · razem {MTC_LISTING_COUNTS.total} ogłoszeń MTC/MMT (Polska {MTC_LISTING_COUNTS.poland} · stolice {MTC_LISTING_COUNTS.capitals} · kurierzy {MTC_LISTING_COUNTS.couriers} · licencje MMT {MTC_LISTING_COUNTS.mmtLicencePins})
        </div>
      </div>

      {/* karta ogłoszeń, jak na grafice */}
      {card ? (
        <article aria-label={`Ogłoszenie ${safeIdx + 1} z ${cards.length}: ${card.title}`}
          className="mt-2 rounded-2xl border border-cyan-300/20 bg-[#04101f]/80 p-2.5">
          <div className="mb-2 flex items-center justify-between text-[10.5px] font-black tracking-wide text-slate-100">
            <span>OGŁOSZENIA / OFERTY PRACY</span>
            <span className="flex items-center gap-1.5">Wizytówka • {safeIdx + 1} / {cards.length}
              <button type="button" aria-label="Poprzednia oferta" disabled={safeIdx === 0} onClick={() => setCardIdx(Math.max(0, safeIdx - 1))}
                className="cursor-pointer rounded-full bg-white/10 p-1 disabled:opacity-35"><ChevronLeft className="h-3.5 w-3.5" /></button>
              <button type="button" aria-label="Następna oferta" disabled={safeIdx >= cards.length - 1} onClick={() => setCardIdx(Math.min(cards.length - 1, safeIdx + 1))}
                className="cursor-pointer rounded-full bg-white/10 p-1 disabled:opacity-35"><ChevronRight className="h-3.5 w-3.5" /></button>
            </span>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-black/35 p-2.5">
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
            <button type="button" onClick={() => { if (card.job) onChatJob(card.job); else setChatPartner(card.name); }}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-cyan-300 px-3 py-1.5 text-[11px] font-black text-slate-950">
              <Video className="h-3.5 w-3.5" /> Czat
            </button>
          </div>
        </article>
      ) : (
        <div className="mt-2 rounded-2xl border border-cyan-300/20 bg-[#04101f]/80 p-4 text-center text-[12px] font-bold text-slate-100">
          Brak ofert w promieniu {radiusKm} km dla „{searchQuery}”. Zwiększ promień suwakiem, poleć samolotem albo wyczyść wyszukiwanie.
        </div>
      )}

      {/* messenger po kliknięciu człowieka sceny */}
      {chatPartner && (
        <div className="mt-2 rounded-2xl border border-cyan-300/20 bg-black/45 p-2.5" aria-label={`Czat z rozmówcą ${chatPartner}`}>
          <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-black text-cyan-100">
            <span>Rozmowa: {chatPartner} · [PL ⇄ CN] translator · demo</span>
            <button type="button" aria-label="Zamknij messenger" onClick={() => setChatPartner(null)} className="cursor-pointer text-slate-200"><X className="h-4 w-4" /></button>
          </div>
          <div className="max-h-28 space-y-1 overflow-y-auto text-[11.5px] font-semibold text-slate-100">
            <p className="rounded-xl bg-white/10 px-2.5 py-1.5">{chatPartner}: Dzień dobry! (przetłumaczono na PL)</p>
            {messages.map((m, i) => <p key={i} className="ml-auto w-fit rounded-xl bg-cyan-400/25 px-2.5 py-1.5">Ty: {m}</p>)}
          </div>
          <form className="mt-2 flex gap-1.5" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) { setMessages((prev) => [...prev, draft.trim()]); setDraft(''); } }}>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Napisz wiadomość… (demo, lokalnie)"
              aria-label="Wiadomość messenger" className="flex-1 rounded-xl bg-white/10 px-3 py-2 text-[12px] font-semibold text-white placeholder:text-slate-300 outline-none" />
            <button type="submit" className="cursor-pointer rounded-xl bg-cyan-300 px-3 py-2 text-[11px] font-black text-slate-950">Wyślij</button>
          </form>
        </div>
      )}
    </section>
  );
};
