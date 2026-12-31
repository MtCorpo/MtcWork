import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BedDouble,
  Briefcase,
  Bus,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eye,
  EyeOff,
  Globe,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Minus,
  Orbit,
  Pause,
  Play,
  Plus,
  PlusCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { AnnouncementModule, JobItem } from '../types/jobs';
import {
  type GlobalCatalogEntry,
  type WorldCountryCode,
  type WorldPillar,
  WORLD_COUNTRY_OPTIONS,
} from '../data/globalCatalog';
import { POLAND_VOIVODESHIPS_GEO } from '../data/polandVoivodeships';
import mtcPinsData from '../data/mtcPins.json';
import { createEarthTextures, createMoonTexture } from '../lib/earthTextures';
import { createGalaxyEnvironment } from '../lib/galaxyField';

export type GlobeCountryFilter = WorldCountryCode;
export type ZoomScaleStage = 'GALAXY' | 'CONSTELLATIONS' | 'EARTH' | 'STREET';

export interface StreetMapFocusTarget {
  lat: number;
  lng: number;
  zoom?: number;
  streetView?: boolean;
  label?: string;
}

interface WorldGlobe3DProps {
  jobs: JobItem[];
  catalogItems?: GlobalCatalogEntry[];
  activePillar: WorldPillar;
  activeModule: AnnouncementModule;
  selectedJobId: string | null;
  countryFocus: GlobeCountryFilter;
  userLocation: { lat: number; lng: number } | null;
  isLiveGps?: boolean;
  savedIds?: string[];
  onChangePillar: (pillar: WorldPillar) => void;
  onChangeModule: (mod: AnnouncementModule) => void;
  onPinClick: (job: JobItem) => void;
  onCatalogPinClick?: (item: GlobalCatalogEntry) => void;
  onClearSelection: () => void;
  onOpenChat: (job: JobItem) => void;
  onOpenCatalogChat?: (item: GlobalCatalogEntry) => void;
  onAcceptOrAssign: (job: JobItem) => void;
  onOpenReviews: (job: JobItem) => void;
  onToggleSave?: (id: string) => void;
  onQuickAdd?: () => void;
  onCenterLocal: () => void;
  onToggleLiveGps?: () => void;
  onSwitchToGoogleMap: (focus?: StreetMapFocusTarget) => void;
  onSelectVoivodeship?: (name: string) => void;
  onCitySearchJump?: (city: string) => void;
  getRatingSummary: (name: string) => { avg: string; count: number };
}

interface GlobeDisplayPin {
  id: string;
  title: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  isRegionHub: boolean;
}

interface MtcPinRaw {
  id: string;
  typ: string;
  miasto: string;
  kraj: string;
  lat: number;
  lng: number;
  tytul_ogloszenia: string;
}

interface ArcPulseItem {
  curve: THREE.QuadraticBezierCurve3;
  dot: THREE.Mesh;
  speed: number;
  phase: number;
}

interface BeaconRingItem {
  mesh: THREE.Mesh;
  phase: number;
  speed: number;
}

interface SatelliteItem {
  group: THREE.Group;
  radius: number;
  speed: number;
  phase: number;
  tiltX: number;
  tiltZ: number;
}

// Wave-1 UI languages, shared with Chat192: the chat writes localStorage
// 'mtc-lang' + dispatches 'mtc-lang-change'; App's own key 'mtc_lang_v1'
// (pl/en/de/fr/nl/se/no) is the fallback before the chat is opened.
type GlobeLang = 'pl' | 'en' | 'de' | 'ua' | 'es' | 'zh';

interface GlobeUi {
  mtcAnnouncements: string;
  offersInDevelopment: string;
  willCall: string;
  offersCount: string;
  prev: string;
  next: string;
  switchAnnouncements: string;
  localOneDay: string;
  jobs: string;
  stays: string;
  transport: string;
  giveWork: string;
  lookingForWork: string;
  searchCity: string;
  voivodeship: string;
  zoomIn: string;
  zoomOut: string;
  cosmicView: string;
  openMap: string;
  centerLocal: string;
  addAnnouncement: string;
  toggleLabels: string;
  toggleSpin: string;
  fullscreen: string;
  closeFullscreen: string;
  closeCard: string;
  rotateLeft: string;
  rotateRight: string;
  orbitSlider: string;
  streetPrompt: string;
  constellationNote: string;
  galaxyNote: string;
  jumpedTo: string;
}

const GLOBE_UI: Record<GlobeLang, GlobeUi> = {
  pl: {
    mtcAnnouncements: 'Ogłoszenia MTC', offersInDevelopment: 'oferty w trakcie rozwoju',
    willCall: 'jak będziemy w strefie naborów pracowniczych, na pewno się odezwiemy', offersCount: '{n} ofert', prev: 'Poprzednie', next: 'Następne',
    switchAnnouncements: 'Przełącz ogłoszenia', localOneDay: 'Praca lokalna, jednodniowa — np. montaż półki',
    jobs: 'Zlecenia', stays: 'Noclegi', transport: 'Komunikacja', giveWork: 'Dam pracę', lookingForWork: 'Szukam',
    searchCity: 'Wpisz miasto (np. Berlin, Madryt…)', voivodeship: 'Województwo',
    zoomIn: 'Przybliż', zoomOut: 'Oddal', cosmicView: 'Gwiazdozbiory / Galaktyka', openMap: 'Mapa Google Live',
    centerLocal: 'Polska / GPS', addAnnouncement: 'Dodaj ogłoszenie', toggleLabels: 'Pokaż lub ukryj etykiety',
    toggleSpin: 'Włącz/zatrzymaj obrót globusu', fullscreen: 'Pełny ekran 3D', closeFullscreen: 'Zamknij tryb pełnoekranowy',
    closeCard: 'Zamknij kartę', rotateLeft: 'Obróć globus w lewo', rotateRight: 'Obróć globus w prawo',
    orbitSlider: 'Obrót globusu i przegląd świata', streetPrompt: 'Wejdź do Google Maps (widok miast)',
    constellationNote: 'Widok gwiazdozbiorów', galaxyNote: 'Widok galaktyki — Droga Mleczna', jumpedTo: 'Przeskoczono: {city}',
  },
  en: {
    mtcAnnouncements: 'MTC announcements', offersInDevelopment: 'offers in development',
    willCall: "we'll call someday", offersCount: '{n} offers', prev: 'Previous', next: 'Next',
    switchAnnouncements: 'Switch announcements', localOneDay: 'Local one-day work — e.g. assembling a shelf',
    jobs: 'Jobs', stays: 'Stays', transport: 'Transport', giveWork: 'I offer work', lookingForWork: 'I look for work',
    searchCity: 'Type a city (e.g. Berlin, Madrid…)', voivodeship: 'Voivodeship',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', cosmicView: 'Constellations / Galaxy', openMap: 'Google Live Map',
    centerLocal: 'Poland / GPS', addAnnouncement: 'Add announcement', toggleLabels: 'Show or hide labels',
    toggleSpin: 'Start/stop globe rotation', fullscreen: 'Fullscreen 3D', closeFullscreen: 'Close fullscreen',
    closeCard: 'Close card', rotateLeft: 'Rotate globe left', rotateRight: 'Rotate globe right',
    orbitSlider: 'Globe rotation', streetPrompt: 'Open Google Maps (city view)',
    constellationNote: 'Constellation view', galaxyNote: 'Galaxy view — Milky Way', jumpedTo: 'Jumped to: {city}',
  },
  de: {
    mtcAnnouncements: 'MTC-Anzeigen', offersInDevelopment: 'Angebote in Entwicklung',
    willCall: 'wir rufen irgendwann an', offersCount: '{n} Angebote', prev: 'Zurück', next: 'Weiter',
    switchAnnouncements: 'Anzeigen wechseln', localOneDay: 'Lokale Tagesarbeit — z. B. ein Regal montieren',
    jobs: 'Aufträge', stays: 'Unterkünfte', transport: 'Transport', giveWork: 'Arbeit anbieten', lookingForWork: 'Arbeit suchen',
    searchCity: 'Stadt eingeben (z. B. Berlin, Madrid…)', voivodeship: 'Woiwodschaft',
    zoomIn: 'Vergrößern', zoomOut: 'Verkleinern', cosmicView: 'Sternbilder / Galaxie', openMap: 'Google Live-Karte',
    centerLocal: 'Polen / GPS', addAnnouncement: 'Anzeige hinzufügen', toggleLabels: 'Beschriftungen ein-/ausblenden',
    toggleSpin: 'Globusdrehung starten/stoppen', fullscreen: 'Vollbild 3D', closeFullscreen: 'Vollbild schließen',
    closeCard: 'Karte schließen', rotateLeft: 'Globus nach links drehen', rotateRight: 'Globus nach rechts drehen',
    orbitSlider: 'Globusdrehung', streetPrompt: 'Google Maps öffnen (Stadtansicht)',
    constellationNote: 'Sternbild-Ansicht', galaxyNote: 'Galaxie-Ansicht — Milchstraße', jumpedTo: 'Gesprungen zu: {city}',
  },
  ua: {
    mtcAnnouncements: 'Оголошення MTC', offersInDevelopment: 'пропозиції в розробці',
    willCall: 'колись зателефонуємо', offersCount: '{n} пропозицій', prev: 'Попереднє', next: 'Наступне',
    switchAnnouncements: 'Перемикати оголошення', localOneDay: 'Локальна одноденна робота — напр. монтаж полиці',
    jobs: 'Завдання', stays: 'Ночівлі', transport: 'Транспорт', giveWork: 'Даю роботу', lookingForWork: 'Шукаю',
    searchCity: 'Введіть місто (напр. Берлін, Мадрид…)', voivodeship: 'Воєводство',
    zoomIn: 'Наблизити', zoomOut: 'Віддалити', cosmicView: 'Сузір’я / Галактика', openMap: 'Карта Google Live',
    centerLocal: 'Польща / GPS', addAnnouncement: 'Додати оголошення', toggleLabels: 'Показати або сховати підписи',
    toggleSpin: 'Увімкнути/зупинити обертання глобуса', fullscreen: 'Повний екран 3D', closeFullscreen: 'Закрити повний екран',
    closeCard: 'Закрити картку', rotateLeft: 'Обернути глобус ліворуч', rotateRight: 'Обернути глобус праворуч',
    orbitSlider: 'Обертання глобуса', streetPrompt: 'Відкрити Google Maps (вид міста)',
    constellationNote: 'Вид сузір’їв', galaxyNote: 'Вид галактики — Чумацький Шлях', jumpedTo: 'Перехід до: {city}',
  },
  es: {
    mtcAnnouncements: 'Anuncios MTC', offersInDevelopment: 'ofertas en desarrollo',
    willCall: 'algún día llamaremos', offersCount: '{n} ofertas', prev: 'Anterior', next: 'Siguiente',
    switchAnnouncements: 'Cambiar anuncios', localOneDay: 'Trabajo local de un día — p. ej. montar una estantería',
    jobs: 'Trabajos', stays: 'Alojamientos', transport: 'Transporte', giveWork: 'Ofrezco trabajo', lookingForWork: 'Busco trabajo',
    searchCity: 'Escribe una ciudad (p. ej. Berlín, Madrid…)', voivodeship: 'Voivodato',
    zoomIn: 'Acercar', zoomOut: 'Alejar', cosmicView: 'Constelaciones / Galaxia', openMap: 'Mapa Google Live',
    centerLocal: 'Polonia / GPS', addAnnouncement: 'Añadir anuncio', toggleLabels: 'Mostrar u ocultar etiquetas',
    toggleSpin: 'Iniciar/detener la rotación del globo', fullscreen: 'Pantalla completa 3D', closeFullscreen: 'Cerrar pantalla completa',
    closeCard: 'Cerrar tarjeta', rotateLeft: 'Girar el globo a la izquierda', rotateRight: 'Girar el globo a la derecha',
    orbitSlider: 'Rotación del globo', streetPrompt: 'Abrir Google Maps (vista de ciudad)',
    constellationNote: 'Vista de constelaciones', galaxyNote: 'Vista de la galaxia — Vía Láctea', jumpedTo: 'Saltado a: {city}',
  },
  zh: {
    mtcAnnouncements: 'MTC 公告', offersInDevelopment: '优惠开发中',
    willCall: '我们将来会打电话', offersCount: '{n} 个优惠', prev: '上一个', next: '下一个',
    switchAnnouncements: '切换公告', localOneDay: '本地一日工作 — 例如安装架子',
    jobs: '工作', stays: '住宿', transport: '交通', giveWork: '我提供工作', lookingForWork: '我找工作',
    searchCity: '输入城市（例如柏林、马德里…）', voivodeship: '省',
    zoomIn: '放大', zoomOut: '缩小', cosmicView: '星座 / 星系', openMap: 'Google 实时地图',
    centerLocal: '波兰 / GPS', addAnnouncement: '添加公告', toggleLabels: '显示或隐藏标签',
    toggleSpin: '启动/停止地球旋转', fullscreen: '全屏 3D', closeFullscreen: '关闭全屏',
    closeCard: '关闭卡片', rotateLeft: '向左旋转地球', rotateRight: '向右旋转地球',
    orbitSlider: '地球旋转', streetPrompt: '打开 Google 地图（城市视图）',
    constellationNote: '星座视图', galaxyNote: '星系视图 — 银河', jumpedTo: '已跳转到：{city}',
  },
};

function normalizeGlobeLang(value: string | null | undefined): GlobeLang | null {
  if (!value) return null;
  const v = value.toLowerCase();
  if (v === 'uk') return 'ua';
  return v === 'pl' || v === 'en' || v === 'de' || v === 'ua' || v === 'es' || v === 'zh' ? v : null;
}

function readGlobeLang(): GlobeLang {
  try {
    return (
      normalizeGlobeLang(window.localStorage.getItem('mtc-lang')) ??
      normalizeGlobeLang(window.localStorage.getItem('mtc_chat_lang_v1')) ??
      normalizeGlobeLang(window.localStorage.getItem('mtc_lang_v1')) ??
      'pl'
    );
  } catch {
    return 'pl';
  }
}

// Region-hub capitals: the only pins (besides the selected / most-central
// one) that may carry a text label on the globe.
const REGION_HUB_CITIES = new Set([
  'Berlin', 'Madryt', 'Paryż', 'Amsterdam', 'Londyn', 'Kijów', 'Tokio',
  'Pekin', 'Waszyngton', 'Kair', 'Brasília', 'Canberra',
]);

// Globe markers: ONLY the 192 MTC capital announcements from mtcPins.json.
// Old job/catalog price badges (125 GBP, 200 ZŁ, …) never reach the globe.
const CAPITAL_PINS: GlobeDisplayPin[] = (mtcPinsData as MtcPinRaw[])
  .filter((pin) => pin.typ === 'stolica')
  .map((pin) => ({
    id: pin.id,
    title: pin.tytul_ogloszenia,
    city: pin.miasto,
    country: pin.kraj,
    lat: pin.lat,
    lng: pin.lng,
    isRegionHub: REGION_HUB_CITIES.has(pin.miasto),
  }));

const GLOBE_RADIUS = 1.62;
const DEFAULT_CAMERA_DIST = 4.35;
const CONSTELLATIONS_CAMERA_DIST = 9.2;
const GALAXY_CAMERA_DIST = 16.5;
const MIN_CAMERA_DIST = 2.02;
const MAX_CAMERA_DIST = 21.5;
const BASE_SPIN_RAD_PER_SEC = 0.12;

const CITY_JUMP_PRESETS: Array<{ name: string; region: string; lat: number; lng: number; zoomDist: number }> = [
  { name: 'Olkusz', region: 'Małopolskie', lat: 50.2812, lng: 19.5597, zoomDist: 2.2 },
  { name: 'Kraków', region: 'Małopolskie', lat: 50.0647, lng: 19.945, zoomDist: 2.25 },
  { name: 'Katowice', region: 'Śląskie', lat: 50.2649, lng: 19.0238, zoomDist: 2.25 },
  { name: 'Warszawa', region: 'Mazowieckie', lat: 52.2297, lng: 21.0122, zoomDist: 2.25 },
  { name: 'Wrocław', region: 'Dolnośląskie', lat: 51.1079, lng: 17.0385, zoomDist: 2.25 },
  { name: 'Gdańsk', region: 'Pomorskie', lat: 54.352, lng: 18.6466, zoomDist: 2.25 },
  { name: 'Poznań', region: 'Wielkopolskie', lat: 52.4064, lng: 16.9252, zoomDist: 2.25 },
  { name: 'Łódź', region: 'Łódzkie', lat: 51.7592, lng: 19.456, zoomDist: 2.25 },
  { name: 'Szczecin', region: 'Zachodniopomorskie', lat: 53.4285, lng: 14.5528, zoomDist: 2.25 },
  { name: 'Lublin', region: 'Lubelskie', lat: 51.2465, lng: 22.5684, zoomDist: 2.25 },
  { name: 'Rzeszów', region: 'Podkarpackie', lat: 50.0412, lng: 21.9991, zoomDist: 2.25 },
  { name: 'Białystok', region: 'Podlaskie', lat: 53.1325, lng: 23.1688, zoomDist: 2.25 },
  { name: 'Kielce', region: 'Świętokrzyskie', lat: 50.8661, lng: 20.6286, zoomDist: 2.25 },
  { name: 'Opole', region: 'Opolskie', lat: 50.6751, lng: 17.9213, zoomDist: 2.25 },
  { name: 'Olsztyn', region: 'Warmińsko-Mazurskie', lat: 53.7784, lng: 20.4801, zoomDist: 2.25 },
  { name: 'Zielona Góra', region: 'Lubuskie', lat: 51.9356, lng: 15.5062, zoomDist: 2.25 },
  { name: 'Toruń', region: 'Kujawsko-Pomorskie', lat: 53.0138, lng: 18.5984, zoomDist: 2.25 },
  { name: 'Berlin', region: 'Niemcy', lat: 52.52, lng: 13.4, zoomDist: 2.35 },
  { name: 'Madryt', region: 'Hiszpania', lat: 40.42, lng: -3.7, zoomDist: 2.35 },
  { name: 'Paryż', region: 'Francja', lat: 48.85, lng: 2.35, zoomDist: 2.35 },
  { name: 'Amsterdam', region: 'Holandia', lat: 52.37, lng: 4.9, zoomDist: 2.35 },
  { name: 'Londyn', region: 'UK', lat: 51.51, lng: -0.13, zoomDist: 2.35 },
  { name: 'Nowy Jork', region: 'USA', lat: 40.71, lng: -74.0, zoomDist: 2.55 },
  { name: 'Tokio', region: 'Japonia', lat: 35.69, lng: 139.69, zoomDist: 2.55 },
];

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _desiredPos = new THREE.Vector3();
const _spherical = new THREE.Spherical();
const _lookTarget = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function latLngToVector3(
  lat: number,
  lng: number,
  radius: number,
  out: THREE.Vector3
): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  out.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
  return out;
}

function getCountryTarget(code: GlobeCountryFilter): { lat: number; lng: number; dist: number } {
  const found = WORLD_COUNTRY_OPTIONS.find((c) => c.code === code);
  if (found) return { lat: found.lat, lng: found.lng, dist: found.dist };
  return { lat: 50.0, lng: 14.0, dist: DEFAULT_CAMERA_DIST };
}

function disposeGroupResources(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children.pop()!;
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }
}

function createSatelliteUnit(accentColor: number): THREE.Group {
  const unit = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.036, 0),
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.85,
      roughness: 0.2,
      emissive: new THREE.Color(accentColor),
      emissiveIntensity: 0.55,
    })
  );
  unit.add(body);

  const wings = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.014, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.72, roughness: 0.35 })
  );
  unit.add(wings);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 8, 8),
    new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  beacon.position.y = 0.04;
  unit.add(beacon);
  return unit;
}

export const WorldGlobe3D: React.FC<WorldGlobe3DProps> = ({
  jobs,
  catalogItems = [],
  activePillar,
  activeModule,
  selectedJobId,
  countryFocus,
  userLocation,
  isLiveGps = false,
  savedIds = [],
  onChangePillar,
  onChangeModule,
  onPinClick,
  onCatalogPinClick,
  onClearSelection,
  onOpenChat,
  onOpenCatalogChat,
  onAcceptOrAssign,
  onOpenReviews,
  onToggleSave,
  onQuickAdd,
  onCenterLocal,
  onToggleLiveGps,
  onSwitchToGoogleMap,
  onSelectVoivodeship,
  onCitySearchJump,
  getRatingSummary,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const pinElsRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const pinLabelElsRef = useRef<Map<string, HTMLSpanElement>>(new Map());
  const countryFocusRef = useRef<GlobeCountryFilter>(countryFocus);
  const polandModeRef = useRef(countryFocus === 'PL');

  const selectedIdRef = useRef<string | null>(null);
  const userLocRef = useRef<{ lat: number; lng: number } | null>(userLocation);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const flyTargetRef = useRef<{ pos: THREE.Vector3 } | null>(null);

  const arcsGroupRef = useRef<THREE.Group | null>(null);
  const pulsesRef = useRef<ArcPulseItem[]>([]);
  const beaconsRef = useRef<BeaconRingItem[]>([]);
  const userBeaconGroupRef = useRef<THREE.Group | null>(null);
  const ringsGroupRef = useRef<THREE.Group | null>(null);
  const rebuildArcsRef = useRef<(() => void) | null>(null);

  const autoSpinRef = useRef(true);
  const showOverlayHudRef = useRef(true);
  const isDraggingRef = useRef(false);
  const resumeSpinAtRef = useRef(0);
  const activeStageRef = useRef<ZoomScaleStage>('EARTH');
  const onSwitchToStreetRef = useRef(onSwitchToGoogleMap);
  const streetHandoffFiredRef = useRef(false);

  const [webglFallback, setWebglFallback] = useState(false);
  const [autoSpin, setAutoSpin] = useState(true);
  const [showOverlayHud, setShowOverlayHud] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeStage, setActiveStage] = useState<ZoomScaleStage>('EARTH');
  const [zoomPercent, setZoomPercent] = useState(100);
  const [orbitSliderDeg, setOrbitSliderDeg] = useState(14);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [globeLang, setGlobeLang] = useState<GlobeLang>(() => readGlobeLang());
  const ui = GLOBE_UI[globeLang];
  const uiRef = useRef(ui);
  uiRef.current = ui;
  const [activeSectorNote, setActiveSectorNote] = useState<string | null>(null);
  const [cityQuery, setCityQuery] = useState('');
  const [cityMenuOpen, setCityMenuOpen] = useState(false);

  // Globe shows only MTC capital announcements (192), whatever the pillar;
  // jobs/catalogItems props remain for App compatibility and feed the lists
  // below the globe, never price badges on it.
  void jobs;
  void catalogItems;
  void savedIds;
  void getRatingSummary;
  const displayPins = CAPITAL_PINS;

  const pinsRef = useRef<GlobeDisplayPin[]>(displayPins);
  pinsRef.current = displayPins;

  void selectedJobId;
  const effectiveSelectedId = selectedPinId;
  selectedIdRef.current = effectiveSelectedId;
  userLocRef.current = userLocation;
  autoSpinRef.current = autoSpin;
  showOverlayHudRef.current = showOverlayHud;
  onSwitchToStreetRef.current = onSwitchToGoogleMap;

  const selectedPinIndex = useMemo(
    () => (effectiveSelectedId ? displayPins.findIndex((p) => p.id === effectiveSelectedId) : -1),
    [displayPins, effectiveSelectedId]
  );

  const selectedPin = useMemo(
    () => (selectedPinIndex >= 0 ? displayPins[selectedPinIndex] : null),
    [displayPins, selectedPinIndex]
  );

  const citySuggestions = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    const dynamicCities = displayPins.map((p) => ({
      name: p.city,
      region: p.country,
      lat: p.lat,
      lng: p.lng,
      zoomDist: 2.38,
    }));
    const merged: typeof CITY_JUMP_PRESETS = [];
    const seen = new Set<string>();
    for (const c of [...CITY_JUMP_PRESETS, ...dynamicCities]) {
      const key = c.name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(c);
    }
    if (!q) {
      const hubs = displayPins
        .filter((pin) => pin.isRegionHub)
        .map((pin) => ({ name: pin.city, region: pin.country, lat: pin.lat, lng: pin.lng, zoomDist: 2.38 }));
      return [...hubs, ...merged].filter((c, i, arr) => arr.findIndex((x) => x.name === c.name) === i).slice(0, 8);
    }
    return merged
      .filter((c) => c.name.toLowerCase().includes(q) || c.region.toLowerCase().includes(q))
      .slice(0, 8);
  }, [cityQuery, displayPins]);

  // Follow the chat/App language: custom event from Chat192, storage events
  // from other tabs, and a light poll for same-tab App language changes.
  useEffect(() => {
    const sync = () => setGlobeLang((prev) => {
      const next = readGlobeLang();
      return next === prev ? prev : next;
    });
    const onCustom = (ev: Event) => {
      const next = normalizeGlobeLang((ev as CustomEvent<string>).detail);
      if (next) setGlobeLang(next);
      else sync();
    };
    window.addEventListener('mtc-lang-change', onCustom);
    window.addEventListener('storage', sync);
    const timer = window.setInterval(sync, 1000);
    sync();
    return () => {
      window.removeEventListener('mtc-lang-change', onCustom);
      window.removeEventListener('storage', sync);
      window.clearInterval(timer);
    };
  }, []);

  const handlePinSelectRef = useRef<(pin: GlobeDisplayPin) => void>(() => {});

  const handleJumpListing = (delta: number) => {
    const list = pinsRef.current;
    if (list.length === 0) return;
    const currentIdx = selectedIdRef.current
      ? list.findIndex((p) => p.id === selectedIdRef.current)
      : -1;
    const nextIdx =
      currentIdx < 0
        ? delta >= 0
          ? 0
          : list.length - 1
        : (currentIdx + delta + list.length) % list.length;
    const targetPin = list[nextIdx];
    if (!targetPin) return;
    setAutoSpin(false);
    polandModeRef.current = false;
    handlePinSelectRef.current(targetPin);
    const pos = latLngToVector3(targetPin.lat, targetPin.lng, 2.38, new THREE.Vector3());
    flyTargetRef.current = { pos };
    setActiveSectorNote(`${nextIdx + 1}/${list.length} · ${targetPin.city}`);
    window.setTimeout(() => setActiveSectorNote(null), 1800);
  };

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement) return;
      if (ev.key === 'Escape' && isExpanded) {
        setIsExpanded(false);
        return;
      }
      if (isExpanded && ev.key === 'ArrowRight') {
        ev.preventDefault();
        handleJumpListing(1);
      } else if (isExpanded && ev.key === 'ArrowLeft') {
        ev.preventDefault();
        handleJumpListing(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpanded]);

  useEffect(() => {
    if (!isExpanded) return;
    if (!selectedIdRef.current && pinsRef.current.length > 0) {
      const first = pinsRef.current.find((pin) => pin.city === 'Berlin') ?? pinsRef.current[0];
      if (first) {
        handlePinSelectRef.current(first);
      }
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isExpanded]);

  useEffect(() => {
    if (ringsGroupRef.current) {
      ringsGroupRef.current.visible = showOverlayHud;
    }
  }, [showOverlayHud]);

  useEffect(() => {
    countryFocusRef.current = countryFocus;
    polandModeRef.current = countryFocus === 'PL';
    const t = getCountryTarget(countryFocus);
    const pos = latLngToVector3(t.lat, t.lng, t.dist, new THREE.Vector3());
    flyTargetRef.current = { pos };
    if (countryFocus === 'PL') {
      setAutoSpin(false);
      setActiveSectorNote(`${uiRef.current.mtcAnnouncements} · ${CAPITAL_PINS.length}`);
      window.setTimeout(() => setActiveSectorNote(null), 2600);
    }
  }, [countryFocus]);

  useEffect(() => {
    if (!selectedPin) return;
    const cam = cameraRef.current;
    const dist = cam ? Math.min(2.85, Math.max(2.26, cam.position.length())) : 2.42;
    const pos = latLngToVector3(selectedPin.lat, selectedPin.lng, dist, new THREE.Vector3());
    flyTargetRef.current = { pos };
  }, [selectedPin?.id]);

  useEffect(() => {
    const group = userBeaconGroupRef.current;
    if (!group) return;
    if (!userLocation) {
      group.visible = false;
      return;
    }
    group.visible = true;
    const pos = latLngToVector3(userLocation.lat, userLocation.lng, GLOBE_RADIUS + 0.02, _vecA);
    group.position.copy(pos);
    group.lookAt(_lookTarget.copy(pos).multiplyScalar(2));
  }, [userLocation]);

  // Pulsing surface beacons (Three.js) at region-hub capitals + the selected
  // pin. No arc lines: the globe stays clean, only announcement markers.
  useEffect(() => {
    const rebuildBeacons = () => {
      const group = arcsGroupRef.current;
      if (!group) return;
      disposeGroupResources(group);
      pulsesRef.current = [];
      const newBeacons: BeaconRingItem[] = [];
      const beaconRingGeo = new THREE.RingGeometry(0.038, 0.072, 24);
      const dotGeo = new THREE.SphereGeometry(0.024, 8, 8);
      const addBeacon = (pin: GlobeDisplayPin, colorHex: number, phase: number, speed: number) => {
        const pos = latLngToVector3(pin.lat, pin.lng, GLOBE_RADIUS + 0.02, new THREE.Vector3());
        const dot = new THREE.Mesh(dotGeo.clone(), new THREE.MeshBasicMaterial({ color: colorHex }));
        dot.position.copy(pos);
        group.add(dot);
        const ring = new THREE.Mesh(
          beaconRingGeo.clone(),
          new THREE.MeshBasicMaterial({
            color: colorHex, transparent: true, opacity: 0.85, side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending, depthWrite: false,
          })
        );
        ring.position.copy(pos);
        ring.lookAt(pos.clone().multiplyScalar(2));
        group.add(ring);
        newBeacons.push({ mesh: ring, phase, speed });
      };
      CAPITAL_PINS.filter((pin) => pin.isRegionHub).forEach((pin, i) => {
        addBeacon(pin, 0xfbbf24, (i * 0.23) % 1, 0.55);
      });
      const selected = CAPITAL_PINS.find((pin) => pin.id === selectedPinId);
      if (selected && !selected.isRegionHub) addBeacon(selected, 0x22d3ee, 0, 0.8);
      beaconRingGeo.dispose();
      dotGeo.dispose();
      beaconsRef.current = newBeacons;
    };
    rebuildArcsRef.current = rebuildBeacons;
    rebuildBeacons();
  }, [selectedPinId]);

  // Mount Three.js scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    renderer.setClearColor(0x020612, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(260, container.clientHeight);
    renderer.setSize(width, height);
    container.replaceChildren();
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 140);
    latLngToVector3(50.5, 14.5, DEFAULT_CAMERA_DIST, camera.position);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.enableRotate = true;
    controls.minDistance = MIN_CAMERA_DIST;
    controls.maxDistance = MAX_CAMERA_DIST;
    controls.rotateSpeed = 0.7;
    controls.zoomSpeed = 1.5; // crisp responsive zoom!
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.autoRotate = false;
    controlsRef.current = controls;

    // Realistic starfield, Milky Way nebula, constellations & spiral galaxy
    const galaxy = createGalaxyEnvironment();
    scene.add(galaxy.group);

    scene.add(new THREE.HemisphereLight(0x7dd3fc, 0x0b1630, 1.3));
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.9);
    keyLight.position.set(5, 4, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.6);
    rimLight.position.set(-5, 2, -4);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const { map, emissiveMap, roughnessMap } = createEarthTextures(maxAniso);
    const moonTex = createMoonTexture(maxAniso);

    const earthGroup = new THREE.Group();
    scene.add(earthGroup);

    const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 64);
    const earthMat = new THREE.MeshStandardMaterial({
      // NASA Blue Marble true-colour satellite mosaic is loaded below.
      // Keep the locally generated map as a resilient offline/CORS fallback.
      map,
      roughness: 0.96,
      metalness: 0.02,
    });
    earthGroup.add(new THREE.Mesh(earthGeo, earthMat));

    // Replace the stylised fallback continents with real satellite-derived
    // global imagery. NASA's 2048x1024 Blue Marble is an equirectangular map,
    // so it aligns with the globe's geographic latitude/longitude coordinates.
    const earthTextureLoader = new THREE.TextureLoader();
    earthTextureLoader.setCrossOrigin('anonymous');
    earthTextureLoader.load(
      'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a002900/a002915/bluemarble-2048.png',
      (satelliteMap) => {
        satelliteMap.colorSpace = THREE.SRGBColorSpace;
        satelliteMap.anisotropy = maxAniso;
        earthMat.map = satelliteMap;
        earthMat.emissiveMap = null;
        earthMat.emissive.set(0x000000);
        earthMat.emissiveIntensity = 0;
        earthMat.needsUpdate = true;
        map.dispose();
        emissiveMap.dispose();
        roughnessMap.dispose();
      },
      undefined,
      (error) => {
        // Keep the generated Earth texture visible if NASA's image is
        // unavailable; never leave the globe blank while the image loads.
        console.warn('NASA Blue Marble texture unavailable; using fallback Earth map.', error);
      }
    );

    const radarGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.032, 48, 36);
    const radarMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0x38bdf8) },
      },
      vertexShader: `
        varying vec3 vPos;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vPos = position;
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        varying vec3 vPos;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          float angle = atan(vPos.z, vPos.x);
          float sweep = pow(max(0.0, sin(angle - uTime * 1.25)), 16.0);
          float sweep2 = pow(max(0.0, sin(angle + uTime * 0.7 + 2.4)), 24.0) * 0.55;
          float latLines = smoothstep(0.96, 1.0, abs(sin(vPos.y * 9.0)));
          float fresnel = pow(1.0 - max(0.0, dot(vNormal, normalize(vViewPos))), 2.2);
          float alpha = (sweep * 0.42 + sweep2 * 0.3 + latLines * 0.08) * (0.35 + fresnel * 0.85);
          gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.52));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    earthGroup.add(new THREE.Mesh(radarGeo, radarMat));

    const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.14, 48, 48);
    const atmoMat = new THREE.ShaderMaterial({
      uniforms: { glowColor: { value: new THREE.Color(0x22d3ee) } },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          float intensity = pow(0.69 - dot(vNormal, normalize(vViewPos)), 2.9);
          gl_FragColor = vec4(glowColor, clamp(intensity * 0.98, 0.0, 0.88));
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    earthGroup.add(new THREE.Mesh(atmoGeo, atmoMat));

    const ringsGroup = new THREE.Group();
    ringsGroup.visible = showOverlayHudRef.current;
    scene.add(ringsGroup);
    ringsGroupRef.current = ringsGroup;

    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(GLOBE_RADIUS * 1.24, 0.0085, 8, 96),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.44,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ring1.rotation.x = Math.PI * 0.42;
    ring1.rotation.y = Math.PI * 0.14;
    ringsGroup.add(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(GLOBE_RADIUS * 1.35, 0.007, 8, 96),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.38,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ring2.rotation.x = Math.PI * 0.58;
    ring2.rotation.y = -Math.PI * 0.22;
    ringsGroup.add(ring2);

    const tickCount = 48;
    const tickGeo = new THREE.BoxGeometry(0.012, 0.006, 0.055);
    const tickMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ticksMesh = new THREE.InstancedMesh(tickGeo, tickMat, tickCount);
    const tickRingRadius = GLOBE_RADIUS * 1.29;
    for (let i = 0; i < tickCount; i += 1) {
      const a = (i / tickCount) * Math.PI * 2;
      _dummy.position.set(Math.cos(a) * tickRingRadius, 0, Math.sin(a) * tickRingRadius);
      _dummy.rotation.set(0, -a + Math.PI / 2, 0);
      _dummy.scale.set(1, 1, i % 4 === 0 ? 1.8 : 0.85);
      _dummy.updateMatrix();
      ticksMesh.setMatrixAt(i, _dummy.matrix);
    }
    ticksMesh.instanceMatrix.needsUpdate = true;
    ticksMesh.computeBoundingSphere();
    const tickPivot = new THREE.Group();
    tickPivot.rotation.x = 0.28;
    tickPivot.rotation.z = -0.15;
    tickPivot.add(ticksMesh);
    ringsGroup.add(tickPivot);

    const satellites: SatelliteItem[] = [
      { group: createSatelliteUnit(0x22d3ee), radius: GLOBE_RADIUS * 1.24, speed: 0.52, phase: 0.2, tiltX: 0.25, tiltZ: 0.35 },
      { group: createSatelliteUnit(0xfbbf24), radius: GLOBE_RADIUS * 1.35, speed: -0.4, phase: 2.1, tiltX: -0.45, tiltZ: 0.22 },
      { group: createSatelliteUnit(0xa78bfa), radius: GLOBE_RADIUS * 1.29, speed: 0.36, phase: 4.0, tiltX: 0.62, tiltZ: -0.32 },
    ];
    satellites.forEach((sat) => ringsGroup.add(sat.group));

    const userBeacon = new THREE.Group();
    userBeacon.visible = Boolean(userLocRef.current);
    const gpsPillarGeo = new THREE.CylinderGeometry(0.012, 0.024, 0.24, 12);
    gpsPillarGeo.rotateX(Math.PI / 2);
    gpsPillarGeo.translate(0, 0, 0.12);
    userBeacon.add(
      new THREE.Mesh(
        gpsPillarGeo,
        new THREE.MeshBasicMaterial({
          color: 0x22d3ee,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    const gpsCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x67e8f9 })
    );
    gpsCap.position.z = 0.25;
    userBeacon.add(gpsCap);
    earthGroup.add(userBeacon);
    userBeaconGroupRef.current = userBeacon;

    // Companion Moon positioned in lower-left matching reference image!
    const moonGeo = new THREE.SphereGeometry(0.42, 32, 32);
    const moonMat = new THREE.MeshStandardMaterial({
      map: moonTex,
      roughness: 0.92,
      metalness: 0.04,
    });
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    moonMesh.position.set(-2.1, -1.35, 0.45);
    scene.add(moonMesh);

    const arcsGroup = new THREE.Group();
    earthGroup.add(arcsGroup);
    arcsGroupRef.current = arcsGroup;
    rebuildArcsRef.current?.();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const projectOverlayToDom = (elapsed: number) => {
      const overlay = overlayRef.current;
      if (!overlay) return;
      const rectW = overlay.clientWidth;
      const rectH = overlay.clientHeight;
      if (rectW <= 0 || rectH <= 0) return;

      _camDir.copy(camera.position).normalize();
      const camDist = camera.position.length();
      const activePins = pinsRef.current;
      const showPins = camDist < 8.4;

      // Project the 192 MTC capital markers: small pulsing dots for all,
      // text labels only for the selected pin, the most central pin and
      // region hubs — with screen-space declutter (clustered neighbours
      // shrink and fade instead of stacking labels over Europe/Spain/Asia).
      interface ProjectedPin {
        pin: GlobeDisplayPin;
        el: HTMLButtonElement;
        labelEl: HTMLSpanElement | undefined;
        x: number;
        y: number;
        facing: number;
        priority: number;
      }
      const projected: ProjectedPin[] = [];
      let centralId: string | null = null;
      let centralFacing = -1;
      for (let i = 0; i < activePins.length; i += 1) {
        const pin = activePins[i];
        const el = pinElsRef.current.get(pin.id);
        if (!el) continue;
        if (!showPins) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        latLngToVector3(pin.lat, pin.lng, GLOBE_RADIUS + 0.06, _vecA);
        _vecB.copy(_vecA).normalize();
        const facing = _vecB.dot(_camDir);
        if (facing < 0.14) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        _vecA.project(camera);
        if (_vecA.z > 1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        if (facing > centralFacing) {
          centralFacing = facing;
          centralId = pin.id;
        }
        projected.push({
          pin,
          el,
          labelEl: pinLabelElsRef.current.get(pin.id),
          x: ((_vecA.x + 1) * 0.5) * rectW,
          y: ((-_vecA.y + 1) * 0.5) * rectH,
          facing,
          priority: pin.id === selectedIdRef.current ? 0 : pin.isRegionHub ? 2 : 3,
        });
      }
      for (const item of projected) {
        if (item.pin.id === centralId && item.priority > 1) item.priority = 1;
      }
      projected.sort((a, b) => a.priority - b.priority || b.facing - a.facing);

      const minPointGap = camDist > 5 ? 17 : camDist > 3.5 ? 13 : camDist > 2.8 ? 10 : 7;
      const acceptedPoints: ProjectedPin[] = [];
      const acceptedLabels: ProjectedPin[] = [];
      const showLabels = showOverlayHudRef.current && camDist < 6.8;
      const distFade = camDist > 6.8 ? THREE.MathUtils.clamp(1 - (camDist - 6.8) / 1.6, 0, 1) : 1;

      for (const item of projected) {
        const clustered = acceptedPoints.some(
          (other) => Math.hypot(other.x - item.x, other.y - item.y) < minPointGap
        );
        if (!clustered) acceptedPoints.push(item);
        const isSelected = item.pin.id === selectedIdRef.current;
        const scale = isSelected
          ? 1.25
          : clustered
            ? 0.45
            : item.pin.isRegionHub || item.pin.id === centralId
              ? 1.05
              : 0.8;
        item.el.style.opacity = String(
          Math.min(1, (item.facing - 0.12) * 3.2) * distFade * (clustered && !isSelected ? 0.45 : 1)
        );
        item.el.style.pointerEvents = distFade > 0.25 && (!clustered || isSelected) ? 'auto' : 'none';
        item.el.style.zIndex = isSelected ? '30' : item.priority <= 2 ? '20' : '10';
        item.el.style.transform = `translate3d(${item.x.toFixed(1)}px, ${item.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(2)})`;

        if (item.labelEl) {
          const wantsLabel = showLabels && item.priority <= 2;
          const labelBlocked =
            wantsLabel &&
            acceptedLabels.some(
              (other) => Math.abs(other.x - item.x) < 86 && Math.abs(other.y - item.y) < 36
            );
          const labelVisible = wantsLabel && !labelBlocked;
          if (labelVisible) acceptedLabels.push(item);
          item.labelEl.style.opacity = labelVisible ? '1' : '0';
        }
      }
    };

    controls.addEventListener('start', () => {
      isDraggingRef.current = true;
      flyTargetRef.current = null;
    });
    controls.addEventListener('end', () => {
      isDraggingRef.current = false;
      resumeSpinAtRef.current = performance.now() + 2600;
    });

    // Automatic hand-off for mouse-wheel and mobile pinch zoom: when the camera
    // reaches street-level distance while moving closer, open real Google Street View.
    let previousCameraDistance = camera.position.length();
    const onCameraChange = () => {
      const currentDistance = camera.position.length();
      const zoomingIn = currentDistance < previousCameraDistance - 0.012;
      previousCameraDistance = currentDistance;
      if (!zoomingIn || currentDistance > MIN_CAMERA_DIST + 0.12 || streetHandoffFiredRef.current) return;
      streetHandoffFiredRef.current = true;
      const activePin = pinsRef.current.find((p) => p.id === selectedIdRef.current);
      const target: StreetMapFocusTarget = activePin
        ? { lat: activePin.lat, lng: activePin.lng, zoom: 16, streetView: true, label: activePin.city }
        : userLocRef.current
          ? { lat: userLocRef.current.lat, lng: userLocRef.current.lng, zoom: 16, streetView: true }
          : { lat: 50.2812, lng: 19.5597, zoom: 15, streetView: true, label: 'Olkusz' };
      onSwitchToStreetRef.current(target);
      window.setTimeout(() => {
        streetHandoffFiredRef.current = false;
      }, 1500);
    };
    controls.addEventListener('change', onCameraChange);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastHudUpdate = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush?.();
      const poll = () => {
        if (disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += rawDt;

      const camDist = camera.position.length();
      galaxy.update(elapsed, camDist, showOverlayHudRef.current);

      const nextStage: ZoomScaleStage =
        camDist >= 12.0
          ? 'GALAXY'
          : camDist >= 6.8
            ? 'CONSTELLATIONS'
            : camDist <= 2.48
              ? 'STREET'
              : 'EARTH';
      if (nextStage !== activeStageRef.current) {
        activeStageRef.current = nextStage;
        setActiveStage(nextStage);
      }

      if (now - lastHudUpdate > 160) {
        lastHudUpdate = now;
        const pct = Math.round(
          THREE.MathUtils.clamp(((MAX_CAMERA_DIST - camDist) / (MAX_CAMERA_DIST - MIN_CAMERA_DIST)) * 380 + 20, 20, 400)
        );
        setZoomPercent(pct);
      }

      radarMat.uniforms.uTime.value = elapsed;
      ring1.rotation.z = elapsed * 0.22;
      ring2.rotation.z = -elapsed * 0.18;
      tickPivot.rotation.y = -elapsed * 0.2;

      for (let i = 0; i < satellites.length; i += 1) {
        const sat = satellites[i];
        const a = elapsed * sat.speed + sat.phase;
        sat.group.position.set(
          Math.cos(a) * sat.radius,
          Math.sin(a + sat.tiltX) * Math.sin(sat.tiltZ) * sat.radius * 0.85,
          Math.sin(a) * sat.radius
        );
        sat.group.rotation.y = -a;
      }

      moonMesh.rotation.y = elapsed * 0.1;
      const moonAngle = 2.52 + Math.sin(elapsed * 0.06) * 0.08;
      moonMesh.position.set(Math.cos(moonAngle) * 2.55, -1.2, Math.sin(moonAngle) * 1.15);

      const pulses = pulsesRef.current;
      for (let i = 0; i < pulses.length; i += 1) {
        const p = pulses[i];
        const t = (elapsed * p.speed + p.phase) % 1;
        p.curve.getPointAt(t, _vecA);
        p.dot.position.copy(_vecA);
        p.dot.scale.setScalar(0.65 + Math.sin(t * Math.PI) * 0.85);
      }

      const beacons = beaconsRef.current;
      for (let i = 0; i < beacons.length; i += 1) {
        const b = beacons[i];
        const phase = (elapsed * b.speed + b.phase) % 1;
        b.mesh.scale.setScalar(0.65 + phase * 1.95);
        (b.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.82;
      }

      if (flyTargetRef.current) {
        _desiredPos.copy(flyTargetRef.current.pos);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredPos.x, 6.2, rawDt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredPos.y, 6.2, rawDt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredPos.z, 6.2, rawDt);
        camera.lookAt(0, 0, 0);
        if (camera.position.distanceTo(_desiredPos) < 0.03) {
          camera.position.copy(_desiredPos);
          flyTargetRef.current = null;
        }
      } else if (
        autoSpinRef.current &&
        !isDraggingRef.current &&
        !selectedIdRef.current &&
        now >= resumeSpinAtRef.current
      ) {
        _spherical.setFromVector3(camera.position);
        _spherical.theta -= BASE_SPIN_RAD_PER_SEC * (camDist > 10 ? 0.5 : 1.0) * rawDt;
        camera.position.setFromSpherical(_spherical);
        camera.lookAt(0, 0, 0);
      }

      if (userBeacon.visible) {
        gpsCap.scale.setScalar(0.85 + Math.sin(elapsed * 4.2) * 0.25);
      }

      controls.update();
      renderer.render(scene, camera);
      projectOverlayToDom(elapsed);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    const ro = new ResizeObserver(() => {
      if (!container || disposed) return;
      const w = Math.max(240, container.clientWidth);
      const h = Math.max(260, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    tick();

    return () => {
      disposed = true;
      ro.disconnect();
      controls.removeEventListener('change', onCameraChange);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.dispose();
      galaxy.dispose();
      disposeGroupResources(arcsGroup);
      disposeGroupResources(ringsGroup);
      disposeGroupResources(userBeacon);
      map.dispose();
      emissiveMap.dispose();
      roughnessMap.dispose();
      moonTex.dispose();
      envTex.dispose();
      earthGeo.dispose();
      earthMat.dispose();
      radarGeo.dispose();
      radarMat.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      moonGeo.dispose();
      moonMat.dispose();
      renderer.dispose();
      arcsGroupRef.current = null;
      ringsGroupRef.current = null;
      userBeaconGroupRef.current = null;
      pulsesRef.current = [];
      beaconsRef.current = [];
    };
  }, []);

  const handleZoom = (factor: number) => {
    const cam = cameraRef.current;
    if (!cam) return;
    const len = cam.position.length();
    const nextLen = THREE.MathUtils.clamp(len * factor, MIN_CAMERA_DIST, MAX_CAMERA_DIST);
    if (factor < 1 && len <= MIN_CAMERA_DIST + 0.14) {
      // One more "+" tap smoothly jumps into Google Live Maps at city level!
      onSwitchToGoogleMap(
        selectedPin
          ? { lat: selectedPin.lat, lng: selectedPin.lng, zoom: 13, label: selectedPin.city }
          : { lat: 50.2812, lng: 19.5597, zoom: 11, label: 'Polska / Olkusz' }
      );
      return;
    }
    flyTargetRef.current = { pos: cam.position.clone().normalize().multiplyScalar(nextLen) };
  };

  const handleOrbitSlider = (deg: number) => {
    setOrbitSliderDeg(deg);
    const cam = cameraRef.current;
    if (!cam) return;
    const dist = cam.position.length();
    const pos = latLngToVector3(46, deg - 180, dist, new THREE.Vector3());
    flyTargetRef.current = { pos };
    setAutoSpin(false);
  };

  const handleCycleCosmicView = () => {
    if (activeStage === 'EARTH' || activeStage === 'STREET') {
      flyTargetRef.current = {
        pos: latLngToVector3(44, 18, CONSTELLATIONS_CAMERA_DIST, new THREE.Vector3()),
      };
      setActiveSectorNote(ui.constellationNote);
    } else if (activeStage === 'CONSTELLATIONS') {
      flyTargetRef.current = {
        pos: latLngToVector3(32, 16, GALAXY_CAMERA_DIST, new THREE.Vector3()),
      };
      setActiveSectorNote(ui.galaxyNote);
    } else {
      flyTargetRef.current = {
        pos: latLngToVector3(50.5, 14.5, DEFAULT_CAMERA_DIST, new THREE.Vector3()),
      };
      setActiveSectorNote(null);
    }
    window.setTimeout(() => setActiveSectorNote(null), 2600);
  };

  const handleOpenSelectedMap = (streetView = true) => {
    const target: StreetMapFocusTarget = selectedPin
      ? { lat: selectedPin.lat, lng: selectedPin.lng, zoom: streetView ? 16 : 13, streetView, label: selectedPin.city }
      : userLocRef.current
        ? { lat: userLocRef.current.lat, lng: userLocRef.current.lng, zoom: streetView ? 16 : 12, streetView }
        : { lat: 50.2812, lng: 19.5597, zoom: streetView ? 15 : 10, streetView, label: 'Polska' };
    onSwitchToGoogleMap(target);
  };

  const handlePinSelect = (pin: GlobeDisplayPin) => {
    setSelectedPinId(pin.id);
  };
  handlePinSelectRef.current = handlePinSelect;
  void onPinClick;
  void onCatalogPinClick;
  void onOpenChat;
  void onOpenCatalogChat;
  void onAcceptOrAssign;
  void onOpenReviews;
  void onToggleSave;

  const handleCityJump = (city: { name: string; lat: number; lng: number; zoomDist: number }) => {
    setCityQuery(city.name);
    setCityMenuOpen(false);
    setAutoSpin(false);
    polandModeRef.current = false;
    const pos = latLngToVector3(city.lat, city.lng, city.zoomDist, new THREE.Vector3());
    flyTargetRef.current = { pos };
    const matchedPin =
      pinsRef.current.find((p) => p.city.toLowerCase() === city.name.toLowerCase()) ??
      pinsRef.current.find((p) => p.city.toLowerCase().includes(city.name.toLowerCase()));
    if (matchedPin) {
      handlePinSelect(matchedPin);
    }
    onCitySearchJump?.(city.name);
    setActiveSectorNote(ui.jumpedTo.replace('{city}', city.name));
    window.setTimeout(() => setActiveSectorNote(null), 2000);
  };

  const handleCitySearchSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const first = citySuggestions[0];
    if (first) {
      handleCityJump(first);
    }
  };

  const toolBtn =
    'h-8 min-w-8 px-1.5 rounded-full bg-[#091a34]/90 hover:bg-cyan-400 hover:text-slate-950 border border-cyan-300/45 text-cyan-100 inline-flex items-center justify-center gap-1 text-[9.5px] font-extrabold cursor-pointer transition shrink-0';
  const toolBtnActive =
    'h-8 min-w-8 px-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 border border-cyan-200 inline-flex items-center justify-center gap-1 text-[9.5px] font-extrabold cursor-pointer transition shrink-0 shadow-[0_0_14px_rgba(34,211,238,0.55)]';

  return (
    <div className="space-y-2.5">
      <style>{`
        @keyframes mtc-globe-pin-pulse {
          0% { transform: scale(0.45); opacity: 0.9; }
          70% { transform: scale(1.5); opacity: 0; }
          100% { transform: scale(1.5); opacity: 0; }
        }
        .mtc-globe-pin-ring { animation: mtc-globe-pin-pulse 2.6s ease-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .mtc-globe-pin-ring { animation: none; opacity: 0.35; }
        }
      `}</style>
      {isExpanded && <div aria-hidden="true" className="h-[465px] w-full rounded-[28px]" />}

      <section
        aria-label={ui.mtcAnnouncements}
        className={
          isExpanded
            ? 'fixed inset-0 z-50 flex flex-col bg-[#020612] text-white overflow-hidden'
            : 'relative rounded-[28px] border border-cyan-300/55 bg-[#020612] shadow-[0_0_42px_rgba(34,211,238,0.28),inset_0_0_32px_rgba(56,189,248,0.16)] overflow-hidden'
        }
      >
        {/* ALL controls live in this icon bar ABOVE the globe: pillars,
            Dam pracę/Szukam, counter, prev/next, city search, voivodeship,
            zoom, spin, cosmic view, map, GPS, add, labels, orbit slider.
            The globe itself stays clean — only MTC announcement markers. */}
        <div className="relative z-40 shrink-0 space-y-1.5 border-b border-cyan-300/25 bg-[#050f22] px-2.5 py-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'ZLECENIA' as WorldPillar, label: ui.jobs, icon: Briefcase },
                { id: 'NOCLEGI' as WorldPillar, label: ui.stays, icon: BedDouble },
                { id: 'KOMUNIKACJA' as WorldPillar, label: ui.transport, icon: Bus },
              ]
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangePillar(tab.id)}
                  aria-label={tab.label}
                  title={tab.label}
                  className={activePillar === tab.id ? toolBtnActive : toolBtn}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}

            {activePillar === 'ZLECENIA' && (
              <>
                <button
                  type="button"
                  onClick={() => onChangeModule('DAM_PRACE')}
                  aria-label={ui.giveWork}
                  title={ui.giveWork}
                  className={activeModule === 'DAM_PRACE' ? toolBtnActive : toolBtn}
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>{ui.giveWork}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeModule('SZUKAM_ZAJECIA')}
                  aria-label={ui.lookingForWork}
                  title={ui.lookingForWork}
                  className={activeModule === 'SZUKAM_ZAJECIA' ? toolBtnActive : toolBtn}
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{ui.lookingForWork}</span>
                </button>
              </>
            )}

            <span
              className="inline-flex items-center gap-1 text-[9.5px] font-extrabold text-amber-200 truncate"
              title={`${ui.mtcAnnouncements} · ${ui.offersInDevelopment} — ${ui.willCall}`}
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {ui.mtcAnnouncements} · {ui.offersInDevelopment} — {ui.willCall}
              </span>
            </span>

            <span className="flex-1" />

            <button
              type="button"
              onClick={() => handleJumpListing(-1)}
              aria-label={ui.prev}
              title={`${ui.prev} (←)`}
              className={toolBtn}
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">{ui.prev}</span>
            </button>
            <button
              type="button"
              onClick={() => handleJumpListing(1)}
              aria-label={ui.switchAnnouncements}
              title={ui.switchAnnouncements}
              className="h-8 px-2 rounded-full bg-[#08172e] border border-amber-300/45 text-[9.5px] font-extrabold text-amber-200 tabular-nums cursor-pointer shrink-0"
            >
              {selectedPinIndex >= 0
                ? `${selectedPinIndex + 1}/${displayPins.length}`
                : ui.offersCount.replace('{n}', String(displayPins.length))}
            </button>
            <button
              type="button"
              onClick={() => handleJumpListing(1)}
              aria-label={ui.next}
              title={`${ui.next} (→)`}
              className={toolBtn}
            >
              <span className="hidden sm:inline">{ui.next}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              aria-label={isExpanded ? ui.closeFullscreen : ui.fullscreen}
              title={isExpanded ? ui.closeFullscreen : ui.fullscreen}
              className={toolBtn}
            >
              {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <form onSubmit={handleCitySearchSubmit} className="relative flex-1 min-w-[150px] max-w-[290px]">
              <Search className="w-3.5 h-3.5 text-cyan-300 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={cityQuery}
                onFocus={() => setCityMenuOpen(true)}
                onBlur={() => window.setTimeout(() => setCityMenuOpen(false), 180)}
                onChange={(e) => {
                  setCityQuery(e.target.value);
                  setCityMenuOpen(true);
                }}
                placeholder={ui.searchCity}
                aria-label={ui.searchCity}
                className="w-full h-8 rounded-full bg-[#091a34] border border-cyan-300/45 pl-8 pr-7 text-[11px] font-semibold text-white placeholder:text-cyan-100/65 focus:outline-none focus:border-cyan-300"
              />
              {cityQuery && (
                <button
                  type="button"
                  onClick={() => setCityQuery('')}
                  aria-label={ui.closeCard}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-cyan-200/80 hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
              {cityMenuOpen && citySuggestions.length > 0 && (
                <div className="absolute left-0 right-0 mt-1 rounded-2xl border border-cyan-300/40 bg-[#08172e] shadow-2xl overflow-hidden z-50">
                  {citySuggestions.map((city) => (
                    <button
                      key={`${city.name}-${city.region}`}
                      type="button"
                      onMouseDown={(ev) => {
                        ev.preventDefault();
                        handleCityJump(city);
                      }}
                      className="w-full px-3 py-1.5 text-left text-[11px] text-white hover:bg-cyan-400/20 flex items-center justify-between gap-2 cursor-pointer border-b border-cyan-300/10 last:border-b-0"
                    >
                      <span className="font-bold truncate">{city.name}</span>
                      <span className="text-[9.5px] text-cyan-200/80 shrink-0">{city.region}</span>
                    </button>
                  ))}
                </div>
              )}
            </form>

            <select
              aria-label={ui.voivodeship}
              title={ui.voivodeship}
              defaultValue=""
              onChange={(e) => {
                const voiv = POLAND_VOIVODESHIPS_GEO.find((v) => v.name === e.target.value);
                if (!voiv) return;
                setAutoSpin(false);
                flyTargetRef.current = {
                  pos: latLngToVector3(voiv.lat, voiv.lng, 2.18, new THREE.Vector3()),
                };
                setActiveSectorNote(`${voiv.name} · ${voiv.capital}`);
                window.setTimeout(() => setActiveSectorNote(null), 2400);
                onSelectVoivodeship?.(voiv.name);
              }}
              className="h-8 max-w-[132px] rounded-full bg-[#091a34] border border-cyan-300/45 px-2 text-[10px] font-bold text-cyan-100 cursor-pointer shrink-0"
            >
              <option value="">{ui.voivodeship}</option>
              {POLAND_VOIVODESHIPS_GEO.map((voiv) => (
                <option key={voiv.name} value={voiv.name}>
                  {voiv.short} · {voiv.capital}
                </option>
              ))}
            </select>

            <button type="button" onClick={() => handleZoom(0.68)} aria-label={ui.zoomIn} title={ui.zoomIn} className={toolBtn}>
              <Plus className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => handleZoom(1.46)} aria-label={ui.zoomOut} title={ui.zoomOut} className={toolBtn}>
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setAutoSpin((prev) => !prev)}
              aria-label={ui.toggleSpin}
              title={ui.toggleSpin}
              className={toolBtn}
            >
              {autoSpin ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span className="tabular-nums">{zoomPercent}%</span>
            </button>
            <button type="button" onClick={handleCycleCosmicView} aria-label={ui.cosmicView} title={ui.cosmicView} className={toolBtn}>
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            </button>
            <button type="button" onClick={() => handleOpenSelectedMap(false)} aria-label={ui.openMap} title={ui.openMap} className={toolBtn}>
              <MapIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                onCenterLocal();
                flyTargetRef.current = {
                  pos: latLngToVector3(50.2812, 19.5597, 2.55, new THREE.Vector3()),
                };
              }}
              aria-label={ui.centerLocal}
              title={ui.centerLocal}
              className={toolBtn}
            >
              <Crosshair className="w-3.5 h-3.5 text-emerald-300" />
            </button>
            {onToggleLiveGps && (
              <button
                type="button"
                onClick={onToggleLiveGps}
                aria-label="GPS LIVE"
                title="GPS LIVE"
                className={isLiveGps ? toolBtnActive : toolBtn}
              >
                <Orbit className="w-3.5 h-3.5" />
                <span>GPS</span>
              </button>
            )}
            {onQuickAdd && (
              <button type="button" onClick={onQuickAdd} aria-label={ui.addAnnouncement} title={ui.addAnnouncement} className={toolBtn}>
                <PlusCircle className="w-3.5 h-3.5 text-amber-300" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowOverlayHud((prev) => !prev)}
              aria-label={ui.toggleLabels}
              title={ui.toggleLabels}
              className={toolBtn}
            >
              {showOverlayHud ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleOrbitSlider((orbitSliderDeg + 320) % 360)}
              aria-label={ui.rotateLeft}
              title={ui.rotateLeft}
              className="text-amber-300 text-sm font-black hover:scale-110 cursor-pointer shrink-0"
            >
              ←
            </button>
            <input
              type="range"
              min={0}
              max={360}
              value={orbitSliderDeg}
              onChange={(e) => handleOrbitSlider(Number(e.target.value))}
              aria-label={ui.orbitSlider}
              className="cosmic-orbital-range w-full cursor-pointer"
            />
            <button
              type="button"
              onClick={() => handleOrbitSlider((orbitSliderDeg + 40) % 360)}
              aria-label={ui.rotateRight}
              title={ui.rotateRight}
              className="text-cyan-300 text-sm font-black hover:scale-110 cursor-pointer shrink-0"
            >
              →
            </button>
            {activeSectorNote && (
              <span className="px-2 py-0.5 rounded-full bg-[#0a2142] border border-amber-300/70 text-[9.5px] font-extrabold text-amber-200 whitespace-nowrap shrink-0">
                {activeSectorNote}
              </span>
            )}
            {activeStage === 'STREET' && !selectedPin && (
              <button
                type="button"
                onClick={() => handleOpenSelectedMap(false)}
                className="px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-300 via-cyan-300 to-sky-400 text-slate-950 font-black text-[9.5px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <MapIcon className="w-3 h-3" />
                <span>{ui.streetPrompt}</span>
              </button>
            )}
          </div>
        </div>

        {/* Clean globe: canvas + MTC announcement markers only, no tiles. */}
        <div
          className={
            isExpanded
              ? 'relative flex-1 min-h-0 w-full select-none overflow-hidden'
              : 'relative h-[430px] sm:h-[455px] w-full select-none overflow-hidden'
          }
        >
          <div ref={mountRef} className="absolute inset-0 z-10 cursor-grab active:cursor-grabbing" />

          {webglFallback && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center px-6 text-cyan-100">
              <Globe className="w-12 h-12 text-cyan-400 mb-2" />
              <button
                type="button"
                onClick={() => handleOpenSelectedMap(false)}
                className="mt-2 px-4 py-2 rounded-full bg-cyan-400 text-slate-950 font-black text-xs cursor-pointer"
              >
                {ui.openMap}
              </button>
            </div>
          )}

          <div ref={overlayRef} className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
            {displayPins.map((pin, idx) => {
              const isSelected = pin.id === effectiveSelectedId;
              return (
                <button
                  key={pin.id}
                  ref={(el) => {
                    if (el) pinElsRef.current.set(pin.id, el);
                    else pinElsRef.current.delete(pin.id);
                  }}
                  type="button"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    handlePinSelect(pin);
                  }}
                  aria-label={`${pin.title} — ${ui.offersInDevelopment}, ${ui.willCall}`}
                  title={`${pin.city}, ${pin.country} — ${ui.offersInDevelopment}, ${ui.willCall}`}
                  style={{ opacity: 0, willChange: 'transform, opacity' }}
                  className="absolute left-0 top-0 w-6 h-6 flex items-center justify-center pointer-events-auto cursor-pointer focus:outline-none"
                >
                  <span
                    ref={(el) => {
                      if (el) pinLabelElsRef.current.set(pin.id, el);
                      else pinLabelElsRef.current.delete(pin.id);
                    }}
                    style={{ opacity: 0 }}
                    className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-0.5 rounded-full bg-[#091a34]/92 border border-amber-300/60 text-[9px] font-extrabold text-white whitespace-nowrap shadow transition-opacity duration-200"
                  >
                    {pin.city}
                    {isSelected && (
                      <span className="block text-[8px] font-bold text-amber-200">
                        {ui.offersInDevelopment} — {ui.willCall}
                      </span>
                    )}
                  </span>
                  <span
                    aria-hidden="true"
                    style={{ animationDelay: `${(idx % 12) * 0.18}s` }}
                    className={`mtc-globe-pin-ring pointer-events-none absolute inset-0 m-auto w-5 h-5 rounded-full border ${
                      isSelected
                        ? 'border-cyan-200'
                        : pin.isRegionHub
                          ? 'border-amber-300/80'
                          : 'border-cyan-300/50'
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    className={`relative rounded-full border-2 shadow-[0_0_10px_rgba(34,211,238,0.8)] ${
                      isSelected
                        ? 'w-4 h-4 bg-cyan-300 border-white'
                        : pin.isRegionHub
                          ? 'w-3.5 h-3.5 bg-amber-400 border-amber-100'
                          : 'w-2.5 h-2.5 bg-cyan-300 border-cyan-100'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Announcement card BELOW the globe, so the globe stays clean. */}
        {selectedPin && (
          <div className="relative z-30 shrink-0 border-t border-cyan-200/35 bg-[#1a2b48] px-3 py-2.5 text-white">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-wide text-amber-200">
                  {ui.mtcAnnouncements} · {selectedPinIndex + 1}/{displayPins.length}
                </div>
                <div className="font-black text-[13px] leading-tight">{selectedPin.title}</div>
                <div className="text-[11px] text-cyan-100/90">
                  {selectedPin.city}, {selectedPin.country}
                </div>
                <div className="text-[11px] font-bold text-amber-200">
                  {ui.offersInDevelopment} — {ui.willCall}
                </div>
                <div className="text-[11px] text-white/85">{ui.localOneDay}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedPinId(null);
                  onClearSelection();
                }}
                aria-label={ui.closeCard}
                title={ui.closeCard}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
