import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BedDouble,
  Bookmark,
  Briefcase,
  Bus,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eye,
  EyeOff,
  Footprints,
  Globe,
  Map as MapIcon,
  Maximize2,
  MessageSquare,
  Minimize2,
  Minus,
  Orbit,
  Pause,
  Play,
  Plus,
  PlusCircle,
  Search,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import { AnnouncementModule, JobItem } from '../types/jobs';
import {
  type GlobalCatalogEntry,
  type WorldCountryCode,
  type WorldPillar,
  WORLD_COUNTRY_OPTIONS,
} from '../data/globalCatalog';
import { POLAND_VOIVODESHIPS_GEO, VoivodeshipCrest } from '../data/polandVoivodeships';
import { createEarthTextures, createMoonTexture } from '../lib/earthTextures';
import {
  createGalaxyEnvironment,
  type ConstellationLabelNode,
} from '../lib/galaxyField';
import { GIG_MODE_META } from '../lib/gigRules';
import { CountryFlag } from './CountryFlag';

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
  kind: 'JOB' | 'WORKER' | 'STAY' | 'TRANSIT';
  title: string;
  subtitle: string;
  hostName: string;
  city: string;
  countryCode: Exclude<WorldCountryCode, 'ALL'>;
  badgePrice: string;
  fullPrice: string;
  lat: number;
  lng: number;
  phone?: string;
  isTop: boolean;
  ratingText: string;
  job?: JobItem;
  catalogItem?: GlobalCatalogEntry;
}

interface HubNode {
  id: string;
  country: Exclude<WorldCountryCode, 'ALL'>;
  label: string;
  lat: number;
  lng: number;
  color: number;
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

const GLOBE_RADIUS = 1.62;
const DEFAULT_CAMERA_DIST = 4.35;
const CONSTELLATIONS_CAMERA_DIST = 9.2;
const GALAXY_CAMERA_DIST = 16.5;
const MIN_CAMERA_DIST = 2.02;
const MAX_CAMERA_DIST = 21.5;
const BASE_SPIN_RAD_PER_SEC = 0.12;

const HUB_NODES: HubNode[] = [
  { id: 'hub-pl', country: 'PL', label: 'Polska', lat: 52.0, lng: 19.3, color: 0xfbbf24 },
  { id: 'hub-de', country: 'DE', label: 'Niemcy • Berlin', lat: 52.52, lng: 13.4, color: 0x22d3ee },
  { id: 'hub-es', country: 'ES', label: 'Hiszpania • Madryt', lat: 40.42, lng: -3.7, color: 0xa78bfa },
  { id: 'hub-fr', country: 'FR', label: 'Francja • Paryż', lat: 48.85, lng: 2.35, color: 0x38bdf8 },
  { id: 'hub-nl', country: 'NL', label: 'NL • Amsterdam', lat: 52.37, lng: 4.9, color: 0x22d3ee },
  { id: 'hub-gb', country: 'GB', label: 'UK • Londyn', lat: 51.51, lng: -0.13, color: 0xfbbf24 },
  { id: 'hub-us', country: 'US', label: 'USA • Nowy Jork', lat: 40.71, lng: -74.0, color: 0x22d3ee },
  { id: 'hub-jp', country: 'JP', label: 'Japonia • Tokio', lat: 35.69, lng: 139.69, color: 0xf59e0b },
];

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

const EXTRA_GLOBAL_LINKS: Array<[number, number, number]> = [
  [59.33, 18.07, 0xffb347],
  [59.91, 10.75, 0x22d3ee],
  [41.9, 12.5, 0xa78bfa],
  [-33.87, 151.21, 0x38bdf8],
  [40.71, -74.0, 0x22d3ee],
  [35.69, 139.69, 0xfbbf24],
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
  const hubElsRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const voivElsRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const constellationElsRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const cardTouchStartXRef = useRef<number | null>(null);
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
  const constellationNodesRef = useRef<ConstellationLabelNode[]>([]);
  const onSwitchToStreetRef = useRef(onSwitchToGoogleMap);
  const streetHandoffFiredRef = useRef(false);

  const [webglFallback, setWebglFallback] = useState(false);
  const [autoSpin, setAutoSpin] = useState(true);
  const [showOverlayHud, setShowOverlayHud] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeStage, setActiveStage] = useState<ZoomScaleStage>('EARTH');
  const [zoomPercent, setZoomPercent] = useState(100);
  const [orbitSliderDeg, setOrbitSliderDeg] = useState(14);
  const [selectedCatalogId, setSelectedCatalogId] = useState<string | null>(null);
  const [constellationNodes, setConstellationNodes] = useState<ConstellationLabelNode[]>([]);
  const [activeSectorNote, setActiveSectorNote] = useState<string | null>(null);
  const [cityQuery, setCityQuery] = useState('');
  const [cityMenuOpen, setCityMenuOpen] = useState(false);

  // Build unified pins shown on the 3D globe based on active pillar
  const displayPins = useMemo<GlobeDisplayPin[]>(() => {
    if (activePillar === 'ZLECENIA') {
      return jobs.slice(0, 40).map((job, idx) => {
        const rating = getRatingSummary(job.counterpartyName);
        const rawCountry = (job as JobItem & { worldCountry?: Exclude<WorldCountryCode, 'ALL'> })
          .worldCountry;
        const cCode: Exclude<WorldCountryCode, 'ALL'> =
          rawCountry || (job.countryCode as Exclude<WorldCountryCode, 'ALL'>) || 'PL';
        return {
          id: job.id,
          kind: job.moduleType === 'SZUKAM_ZAJECIA' ? 'WORKER' : 'JOB',
          title: job.title,
          subtitle: job.gigMode ? GIG_MODE_META[job.gigMode].shortLabel : 'Praca na chwilę',
          hostName: job.counterpartyName,
          city: job.city,
          countryCode: cCode,
          badgePrice: job.priceLabel.split('/')[0].trim(),
          fullPrice: job.priceLabel,
          lat: job.lat,
          lng: job.lng,
          phone: job.contactPhone,
          isTop: idx < 3 || Number(rating.avg) >= 4.9,
          ratingText: rating.avg,
          job,
        };
      });
    }

    return catalogItems
      .filter((item) => item.pillar === activePillar)
      .map((item) => ({
        id: item.id,
        kind: activePillar === 'NOCLEGI' ? 'STAY' : 'TRANSIT',
        title: item.title,
        subtitle: item.subtitle,
        hostName: item.hostName,
        city: item.city,
        countryCode: item.countryCode,
        badgePrice: item.priceLabel.split('/')[0].trim(),
        fullPrice: item.priceLabel,
        lat: item.lat,
        lng: item.lng,
        phone: item.phone,
        isTop: item.rating >= 4.85,
        ratingText: item.rating.toFixed(1),
        catalogItem: item,
      }));
  }, [activePillar, jobs, catalogItems, getRatingSummary]);

  const pinsRef = useRef<GlobeDisplayPin[]>(displayPins);
  pinsRef.current = displayPins;

  const effectiveSelectedId = activePillar === 'ZLECENIA' ? selectedJobId : selectedCatalogId;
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
      region: p.countryCode,
      lat: p.lat,
      lng: p.lng,
      zoomDist: 2.22,
    }));
    const merged: typeof CITY_JUMP_PRESETS = [];
    const seen = new Set<string>();
    for (const c of [...CITY_JUMP_PRESETS, ...dynamicCities]) {
      const key = c.name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(c);
    }
    if (!q) return merged.slice(0, 8);
    return merged
      .filter((c) => c.name.toLowerCase().includes(q) || c.region.toLowerCase().includes(q))
      .slice(0, 8);
  }, [cityQuery, displayPins]);

  // Clear catalog selection when switching pillars
  useEffect(() => {
    setSelectedCatalogId(null);
  }, [activePillar]);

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
      const first = pinsRef.current[0];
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
      setActiveSectorNote('Polska — 16 województw (kliknij herb)');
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

  // Rebuild luminous routes, traveling light pulses & surface beacons
  useEffect(() => {
    const rebuildArcs = () => {
      const group = arcsGroupRef.current;
      if (!group) return;

      disposeGroupResources(group);
      pulsesRef.current = [];
      beaconsRef.current = [];

      const hubOrigin = latLngToVector3(50.2812, 19.5597, GLOBE_RADIUS + 0.015, new THREE.Vector3());
      const newPulses: ArcPulseItem[] = [];
      const newBeacons: BeaconRingItem[] = [];

      const pulseGeoShared = new THREE.SphereGeometry(0.032, 8, 8);
      const dotGeoShared = new THREE.SphereGeometry(0.026, 8, 8);
      const beaconRingGeo = new THREE.RingGeometry(0.038, 0.072, 24);

      const addArcWithPulse = (
        a: THREE.Vector3,
        b: THREE.Vector3,
        colorHex: number,
        lift: number,
        opacity: number,
        speed: number,
        phase: number
      ) => {
        const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
        mid.normalize().multiplyScalar(GLOBE_RADIUS + lift);
        const curve = new THREE.QuadraticBezierCurve3(a.clone(), mid, b.clone());
        const pts = curve.getPoints(32);
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity });
        group.add(new THREE.Line(geo, mat));

        const pulseMesh = new THREE.Mesh(
          pulseGeoShared.clone(),
          new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: 0.95,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        pulseMesh.position.copy(a);
        group.add(pulseMesh);
        newPulses.push({ curve, dot: pulseMesh, speed, phase });
      };

      const addSurfaceBeacon = (pos: THREE.Vector3, colorHex: number, phase: number, speed: number) => {
        const ring = new THREE.Mesh(
          beaconRingGeo.clone(),
          new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: 0.85,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        ring.position.copy(pos);
        ring.lookAt(pos.clone().multiplyScalar(2));
        group.add(ring);
        newBeacons.push({ mesh: ring, phase, speed });
      };

      HUB_NODES.slice(1).forEach((hub, i) => {
        const dest = latLngToVector3(hub.lat, hub.lng, GLOBE_RADIUS + 0.015, new THREE.Vector3());
        const angularDist = hubOrigin.angleTo(dest);
        addArcWithPulse(
          hubOrigin,
          dest,
          hub.color,
          Math.min(0.65, 0.16 + angularDist * 0.45),
          0.62,
          0.24 + (i % 3) * 0.07,
          i * 0.18
        );
        addSurfaceBeacon(dest, hub.color, i * 0.3, 0.55);
      });

      EXTRA_GLOBAL_LINKS.forEach(([lat, lng, col], i) => {
        const dest = latLngToVector3(lat, lng, GLOBE_RADIUS + 0.015, new THREE.Vector3());
        const angularDist = hubOrigin.angleTo(dest);
        addArcWithPulse(
          hubOrigin,
          dest,
          col,
          Math.min(0.75, 0.18 + angularDist * 0.42),
          0.44,
          0.16 + (i % 3) * 0.05,
          i * 0.17 + 0.1
        );
      });

      addSurfaceBeacon(hubOrigin, 0xfbbf24, 0, 0.72);

      pinsRef.current.slice(0, 18).forEach((pin, i) => {
        const p = latLngToVector3(pin.lat, pin.lng, GLOBE_RADIUS + 0.02, new THREE.Vector3());
        const col =
          pin.kind === 'STAY'
            ? 0x22d3ee
            : pin.kind === 'TRANSIT'
              ? 0xa78bfa
              : pin.kind === 'WORKER'
                ? 0x34d399
                : 0xfbbf24;
        const distAngle = hubOrigin.angleTo(p);
        if (distAngle > 0.008) {
          addArcWithPulse(
            hubOrigin,
            p,
            col,
            Math.min(0.45, 0.1 + distAngle * 0.5),
            0.85,
            0.3 + (i % 4) * 0.07,
            (i * 0.25) % 1
          );
        }
        const dot = new THREE.Mesh(dotGeoShared.clone(), new THREE.MeshBasicMaterial({ color: col }));
        dot.position.copy(p);
        group.add(dot);
        addSurfaceBeacon(p, col, (i * 0.19) % 1, 0.65);
      });

      pulseGeoShared.dispose();
      dotGeoShared.dispose();
      beaconRingGeo.dispose();

      pulsesRef.current = newPulses;
      beaconsRef.current = newBeacons;
    };

    rebuildArcsRef.current = rebuildArcs;
    rebuildArcs();
  }, [displayPins]);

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
    constellationNodesRef.current = galaxy.constellationLabels;
    setConstellationNodes(galaxy.constellationLabels);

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
      const spreadDeg = camDist > 3.5 ? 1.4 : camDist > 2.8 ? 0.7 : 0.22;

      // Constellation labels (visible when zoomed out)
      const cNodes = constellationNodesRef.current;
      const skyRot = elapsed * 0.008;
      const cosR = Math.cos(skyRot);
      const sinR = Math.sin(skyRot);
      const cOpacity = showOverlayHudRef.current
        ? THREE.MathUtils.clamp((camDist - 5.2) / 3.8, 0, 0.95)
        : 0;

      for (let i = 0; i < cNodes.length; i += 1) {
        const cn = cNodes[i];
        const el = constellationElsRef.current.get(cn.id);
        if (!el) continue;
        if (cOpacity <= 0.05) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        _vecA.set(
          cn.position.x * cosR + cn.position.z * sinR,
          cn.position.y,
          -cn.position.x * sinR + cn.position.z * cosR
        );
        _vecA.project(camera);
        if (_vecA.z > 1 || _vecA.z < -1 || Math.abs(_vecA.x) > 0.95 || Math.abs(_vecA.y) > 0.92) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        el.style.opacity = String(cOpacity);
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${((_vecA.x + 1) * 0.5 * rectW).toFixed(1)}px, ${((-_vecA.y + 1) * 0.5 * rectH).toFixed(1)}px, 0) translate(-50%, -50%)`;
      }

      // Floating hub label tags matching reference pills
      const showVoivCrests =
        (polandModeRef.current || camDist <= 2.95) &&
        showOverlayHudRef.current &&
        showPins;

      for (let i = 0; i < HUB_NODES.length; i += 1) {
        const hub = HUB_NODES[i];
        const el = hubElsRef.current.get(hub.id);
        if (!el) continue;
        if (!showOverlayHudRef.current || !showPins || (hub.country === 'PL' && showVoivCrests)) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        latLngToVector3(hub.lat, hub.lng, GLOBE_RADIUS + 0.16, _vecA);
        _vecB.copy(_vecA).normalize();
        const facing = _vecB.dot(_camDir);
        if (facing < 0.25) {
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
        el.style.opacity = String(Math.min(0.96, (facing - 0.23) * 2.6));
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${((_vecA.x + 1) * 0.5 * rectW).toFixed(1)}px, ${((-_vecA.y + 1) * 0.5 * rectH).toFixed(1)}px, 0) translate(-50%, -50%)`;
      }

      // Project all 16 Polish voivodeship heraldic crests when zoomed onto Poland
      for (let i = 0; i < POLAND_VOIVODESHIPS_GEO.length; i += 1) {
        const v = POLAND_VOIVODESHIPS_GEO[i];
        const el = voivElsRef.current.get(v.name);
        if (!el) continue;
        if (!showVoivCrests) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        latLngToVector3(v.lat, v.lng, GLOBE_RADIUS + 0.08, _vecA);
        _vecB.copy(_vecA).normalize();
        const facing = _vecB.dot(_camDir);
        if (facing < 0.55) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        _vecA.project(camera);
        if (_vecA.z > 1 || Math.abs(_vecA.x) > 1.05 || Math.abs(_vecA.y) > 1.05) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        el.style.opacity = String(THREE.MathUtils.clamp((facing - 0.55) * 3.8, 0, 1));
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${((_vecA.x + 1) * 0.5 * rectW).toFixed(1)}px, ${((-_vecA.y + 1) * 0.5 * rectH).toFixed(1)}px, 0) translate(-50%, -50%)`;
      }

      // Project interactive teardrop pins
      for (let i = 0; i < activePins.length; i += 1) {
        const pin = activePins[i];
        const el = pinElsRef.current.get(pin.id);
        if (!el) continue;
        if (!showPins) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        let lat = pin.lat;
        let lng = pin.lng;
        if (Math.abs(lat - 50.28) < 0.4 && Math.abs(lng - 19.55) < 0.7) {
          const angle = (i / Math.max(1, activePins.length)) * Math.PI * 2 + 0.4;
          lat += Math.sin(angle) * spreadDeg * 0.55;
          lng += Math.cos(angle) * spreadDeg;
        }

        latLngToVector3(lat, lng, GLOBE_RADIUS + 0.06, _vecA);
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
        const scale =
          pin.id === selectedIdRef.current
            ? 1.18
            : Math.min(1.06, (0.76 + facing * 0.34) * THREE.MathUtils.clamp(1.0 - (camDist - 4.4) * 0.08, 0.65, 1.05));
        const distFade = camDist > 6.8 ? THREE.MathUtils.clamp(1 - (camDist - 6.8) / 1.6, 0, 1) : 1;
        el.style.opacity = String(Math.min(1, (facing - 0.12) * 3.2) * distFade);
        el.style.pointerEvents = distFade > 0.25 ? 'auto' : 'none';
        el.style.transform = `translate3d(${((_vecA.x + 1) * 0.5 * rectW).toFixed(1)}px, ${((-_vecA.y + 1) * 0.5 * rectH).toFixed(1)}px, 0) translate(-50%, -100%) scale(${scale.toFixed(2)})`;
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
      setActiveSectorNote('Widok gwiazdozbiorów — dotknij gwiazdy');
    } else if (activeStage === 'CONSTELLATIONS') {
      flyTargetRef.current = {
        pos: latLngToVector3(32, 16, GALAXY_CAMERA_DIST, new THREE.Vector3()),
      };
      setActiveSectorNote('Widok galaktyki — Droga Mleczna');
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
    if (pin.job) {
      setSelectedCatalogId(null);
      onPinClick(pin.job);
    } else if (pin.catalogItem) {
      onClearSelection();
      setSelectedCatalogId(pin.id);
      onCatalogPinClick?.(pin.catalogItem);
    }
  };
  handlePinSelectRef.current = handlePinSelect;

  const handleCityJump = (city: { name: string; lat: number; lng: number; zoomDist: number }) => {
    setCityQuery(city.name);
    setCityMenuOpen(false);
    setAutoSpin(false);
    polandModeRef.current = false;
    const pos = latLngToVector3(city.lat, city.lng, city.zoomDist, new THREE.Vector3());
    flyTargetRef.current = { pos };
    const matchedPin = pinsRef.current.find((p) =>
      p.city.toLowerCase().includes(city.name.toLowerCase())
    );
    if (matchedPin) {
      handlePinSelect(matchedPin);
    }
    onCitySearchJump?.(city.name);
    setActiveSectorNote(`Przeskoczono: ${city.name}`);
    window.setTimeout(() => setActiveSectorNote(null), 2000);
  };

  const handleCitySearchSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const first = citySuggestions[0];
    if (first) {
      handleCityJump(first);
    }
  };

  const isSelectedSaved = selectedPin ? savedIds.includes(selectedPin.id) : false;

  return (
    <div className="space-y-2.5">
      {isExpanded && <div aria-hidden="true" className="h-[465px] w-full rounded-[28px]" />}

      {/* Main Cosmic Rounded Frame matching attached mobile graphic 1:1 */}
      <section
        aria-label="Interaktywny glob 3D i wyszukiwarka MTC WORK WORLD"
        className={
          isExpanded
            ? 'fixed inset-0 z-50 flex flex-col bg-[#020612] text-white overflow-hidden'
            : 'relative rounded-[28px] border border-cyan-300/55 bg-[#020612] shadow-[0_0_42px_rgba(34,211,238,0.28),inset_0_0_32px_rgba(56,189,248,0.16)] overflow-hidden'
        }
      >
        <div
          className={
            isExpanded
              ? 'relative flex-1 w-full select-none overflow-hidden'
              : 'relative h-[430px] sm:h-[455px] w-full select-none overflow-hidden'
          }
        >
          {/* Floating Top Inner 3-Tab Glass Bar (1:1 replacement for reference top-inner switcher) */}
          <div className="absolute top-3 left-3 right-3 z-30 flex items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto flex-1 max-w-[330px] flex items-center bg-[#091a34]/88 border border-cyan-300/45 rounded-full p-1 gap-0.5 shadow-[0_6px_22px_rgba(0,0,0,0.5)]">
              {(
                [
                  { id: 'ZLECENIA' as WorldPillar, label: 'Zlecenia', icon: Briefcase },
                  { id: 'NOCLEGI' as WorldPillar, label: 'Noclegi', icon: BedDouble },
                  { id: 'KOMUNIKACJA' as WorldPillar, label: 'Komunikacja', icon: Bus },
                ]
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activePillar === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onChangePillar(tab.id)}
                    className={`flex-1 px-2 py-1.5 rounded-full text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition ${
                      active
                        ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.65)]'
                        : 'text-cyan-100/90 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              aria-label={isExpanded ? 'Zamknij tryb pełnoekranowy' : 'Pełny ekran 3D'}
              className="pointer-events-auto w-8 h-8 rounded-full bg-[#091a34]/90 hover:bg-[#12305a] border border-cyan-300/45 text-cyan-200 flex items-center justify-center cursor-pointer transition shrink-0"
            >
              {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Sub-switch under top tabs when inside Zlecenia (Dam pracę / Szukam) + live zoom % + top city search */}
          <div className="absolute top-[52px] left-3 right-12 z-30 flex flex-col gap-1.5 pointer-events-none">
            <form
              onSubmit={handleCitySearchSubmit}
              className="pointer-events-auto relative max-w-[290px]"
            >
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
                placeholder="Wpisz miasto (np. Olkusz, Kraków...)"
                aria-label="Wpisz miasto na globusie"
                className="w-full rounded-full bg-[#091a34]/90 border border-cyan-300/45 pl-8 pr-7 py-1.5 text-[11px] font-semibold text-white placeholder:text-cyan-100/65 focus:outline-none focus:border-cyan-300 shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
              />
              {cityQuery && (
                <button
                  type="button"
                  onClick={() => setCityQuery('')}
                  aria-label="Wyczyść miasto"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-cyan-200/80 hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}

              {cityMenuOpen && citySuggestions.length > 0 && (
                <div className="absolute left-0 right-0 mt-1 rounded-2xl border border-cyan-300/40 bg-[#08172e]/96 shadow-2xl overflow-hidden z-40">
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

            <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
              {activePillar === 'ZLECENIA' && (
                <div className="inline-flex items-center bg-[#08172e]/88 border border-cyan-300/35 rounded-full p-0.5">
                  <button
                    type="button"
                    onClick={() => onChangeModule('DAM_PRACE')}
                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold cursor-pointer transition ${
                      activeModule === 'DAM_PRACE'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Dam pracę
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeModule('SZUKAM_ZAJECIA')}
                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold cursor-pointer transition ${
                      activeModule === 'SZUKAM_ZAJECIA'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Szukam
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setAutoSpin((prev) => !prev)}
                className="px-2 py-0.5 rounded-full bg-[#08172e]/88 border border-cyan-300/35 text-[9.5px] font-bold text-cyan-200 inline-flex items-center gap-1 tabular-nums cursor-pointer"
                title="Włącz/zatrzymaj obrót globusu"
              >
                {autoSpin ? <Pause className="w-2.5 h-2.5 text-cyan-300" /> : <Play className="w-2.5 h-2.5 text-amber-300" />}
                <span>{zoomPercent}%</span>
              </button>

              {displayPins.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#08172e]/85 border border-amber-300/35 text-[9.5px] font-extrabold text-amber-200 tabular-nums">
                  {selectedPinIndex >= 0 ? `${selectedPinIndex + 1}/${displayPins.length}` : `${displayPins.length} ofert`}
                </span>
              )}
            </div>
          </div>

          {activeSectorNote && (
            <div className="absolute top-[116px] left-1/2 -translate-x-1/2 z-30 pointer-events-none px-3 py-1 rounded-full bg-[#0a2142]/95 border border-amber-300/70 text-[10px] font-extrabold text-amber-200 whitespace-nowrap shadow-[0_0_16px_rgba(251,191,36,0.35)]">
              {activeSectorNote}
            </div>
          )}

          {/* Floating LEFT / RIGHT Arrows on Galactic 3D view (switches ALL offers & flies globe directly to each city e.g. Olkusz) */}
          {displayPins.length > 1 && (
            <>
              <button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  handleJumpListing(-1);
                }}
                aria-label="Poprzednie ogłoszenie na globusie"
                title="Poprzednie ogłoszenie (←)"
                className="absolute left-2 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#0a1f3d]/88 hover:bg-cyan-400 hover:text-slate-950 border border-cyan-300/55 text-cyan-100 flex items-center justify-center shadow-[0_0_18px_rgba(34,211,238,0.4)] cursor-pointer transition"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  handleJumpListing(1);
                }}
                aria-label="Następne ogłoszenie na globusie"
                title="Następne ogłoszenie (→)"
                className="absolute right-14 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#0a1f3d]/88 hover:bg-cyan-400 hover:text-slate-950 border border-cyan-300/55 text-cyan-100 flex items-center justify-center shadow-[0_0_18px_rgba(34,211,238,0.4)] cursor-pointer transition"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {/* Right-Edge Floating Translucent Glass Controls Stack (1:1 match with attached graphic!) */}
          <div className="absolute right-2.5 top-[122px] z-30 flex flex-col gap-2">
            <div className="flex flex-col rounded-2xl bg-[#102544]/85 border border-cyan-200/40 overflow-hidden shadow-[0_8px_22px_rgba(0,0,0,0.45)]">
              <button
                type="button"
                onClick={() => handleZoom(0.68)}
                aria-label="Wyraźnie przybliż (miasto / Google Maps)"
                title="Przybliż wyraźnie"
                className="w-10 h-10 flex items-center justify-center text-white hover:bg-cyan-400/25 cursor-pointer transition border-b border-cyan-200/20"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleZoom(1.46)}
                aria-label="Oddal (glob / gwiazdozbiory / galaktyka)"
                title="Oddal"
                className="w-10 h-10 flex items-center justify-center text-white hover:bg-cyan-400/25 cursor-pointer transition border-b border-cyan-200/20"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleCycleCosmicView}
                aria-label="Przełącz widok gwiazdozbiorów i galaktyki"
                title="Gwiazdozbiory / Galaktyka"
                className="w-10 h-10 flex items-center justify-center text-amber-300 hover:bg-cyan-400/25 cursor-pointer transition"
              >
                <Sparkles className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col rounded-2xl bg-[#102544]/85 border border-cyan-200/40 overflow-hidden shadow-[0_8px_22px_rgba(0,0,0,0.45)]">
              <button
                type="button"
                onClick={() => handleOpenSelectedMap(false)}
                aria-label="Otwórz mapę Google Live"
                title="Mapa Google Live"
                className="w-10 h-9 flex items-center justify-center text-cyan-200 hover:bg-cyan-400/25 cursor-pointer transition border-b border-cyan-200/20"
              >
                <MapIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onCenterLocal();
                  flyTargetRef.current = {
                    pos: latLngToVector3(50.2812, 19.5597, 2.55, new THREE.Vector3()),
                  };
                }}
                aria-label="Zbliż na Polskę / moją lokalizację"
                title="Polska / GPS"
                className="w-10 h-9 flex items-center justify-center text-emerald-300 hover:bg-cyan-400/25 cursor-pointer transition border-b border-cyan-200/20"
              >
                <Crosshair className="w-4 h-4" />
              </button>
              {onQuickAdd && (
                <button
                  type="button"
                  onClick={onQuickAdd}
                  aria-label="Dodaj ogłoszenie"
                  title="Dodaj ogłoszenie"
                  className="w-10 h-9 flex items-center justify-center text-amber-300 hover:bg-cyan-400/25 cursor-pointer transition"
                >
                  <PlusCircle className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowOverlayHud((prev) => !prev)}
              aria-label="Pokaż lub ukryj etykiety orbit"
              className="w-10 h-8 rounded-xl bg-[#102544]/82 border border-cyan-200/30 flex items-center justify-center text-cyan-200/80 hover:text-white cursor-pointer"
            >
              {showOverlayHud ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Prompt pill when user zooms deeply into Earth */}
          {activeStage === 'STREET' && !selectedPin && (
            <button
              type="button"
              onClick={() => handleOpenSelectedMap(false)}
              className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-full bg-gradient-to-r from-amber-300 via-cyan-300 to-sky-400 text-slate-950 font-black text-[11px] inline-flex items-center gap-1.5 shadow-[0_0_24px_rgba(34,211,238,0.65)] cursor-pointer whitespace-nowrap"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Wejdź do Google Maps (Widok miast)</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Isolated WebGL mount container */}
          <div ref={mountRef} className="absolute inset-0 z-10 cursor-grab active:cursor-grabbing" />

          {webglFallback && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center px-6 text-cyan-100">
              <Globe className="w-12 h-12 text-cyan-400 mb-2" />
              <div className="text-sm font-extrabold">Widok 3D niedostępny na tym urządzeniu</div>
              <button
                type="button"
                onClick={() => handleOpenSelectedMap(false)}
                className="mt-2 px-4 py-2 rounded-full bg-cyan-400 text-slate-950 font-black text-xs cursor-pointer"
              >
                Otwórz Google Live Maps
              </button>
            </div>
          )}

          {/* Projected Interactive Constellations, Hub Labels & Glowing Teardrop Pins */}
          <div ref={overlayRef} className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
            {constellationNodes.map((cn) => (
              <button
                key={cn.id}
                ref={(el) => {
                  if (el) constellationElsRef.current.set(cn.id, el);
                  else constellationElsRef.current.delete(cn.id);
                }}
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  flyTargetRef.current = { pos: cn.lookFrom.clone() };
                  setActiveSectorNote(`${cn.name} (${cn.latin})`);
                  window.setTimeout(() => setActiveSectorNote(null), 2800);
                }}
                style={{ opacity: 0, willChange: 'transform, opacity' }}
                className="absolute left-0 top-0 pointer-events-auto px-2 py-0.5 rounded-full bg-[#091c3a]/90 border border-amber-300/60 text-amber-100 text-[9px] font-extrabold whitespace-nowrap cursor-pointer inline-flex items-center gap-1"
              >
                <Star className="w-2.5 h-2.5 fill-amber-300 text-amber-300" />
                <span>{cn.name}</span>
              </button>
            ))}

            {HUB_NODES.map((hub) => (
              <button
                key={hub.id}
                ref={(el) => {
                  if (el) hubElsRef.current.set(hub.id, el);
                  else hubElsRef.current.delete(hub.id);
                }}
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  if (hub.country === 'PL') {
                    polandModeRef.current = true;
                    setAutoSpin(false);
                    flyTargetRef.current = {
                      pos: latLngToVector3(52.0, 19.3, 2.38, new THREE.Vector3()),
                    };
                    setActiveSectorNote('Polska — 16 województw (kliknij herb)');
                    window.setTimeout(() => setActiveSectorNote(null), 2600);
                    return;
                  }
                  polandModeRef.current = false;
                  const t = getCountryTarget(hub.country);
                  flyTargetRef.current = {
                    pos: latLngToVector3(t.lat, t.lng, t.dist, new THREE.Vector3()),
                  };
                }}
                style={{ opacity: 0, willChange: 'transform, opacity' }}
                className="absolute left-0 top-0 pointer-events-auto px-2.5 py-0.5 rounded-full bg-white/95 hover:bg-white text-slate-900 text-[9.5px] font-extrabold whitespace-nowrap cursor-pointer shadow-[0_4px_14px_rgba(34,211,238,0.4)] border border-cyan-100 inline-flex items-center gap-1"
              >
                <CountryFlag code={hub.country} className="w-3.5 h-2.5 shrink-0" />
                <span>{hub.label}</span>
              </button>
            ))}

            {/* 16 Polish Voivodeship Heraldic Crest Markers (shown on Poland flag zoom) */}
            {POLAND_VOIVODESHIPS_GEO.map((voiv) => (
              <button
                key={voiv.name}
                ref={(el) => {
                  if (el) voivElsRef.current.set(voiv.name, el);
                  else voivElsRef.current.delete(voiv.name);
                }}
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  setAutoSpin(false);
                  flyTargetRef.current = {
                    pos: latLngToVector3(voiv.lat, voiv.lng, 2.18, new THREE.Vector3()),
                  };
                  setActiveSectorNote(`Woj. ${voiv.name} · ${voiv.capital}`);
                  window.setTimeout(() => setActiveSectorNote(null), 2400);
                  onSelectVoivodeship?.(voiv.name);
                }}
                aria-label={`Województwo ${voiv.name} (${voiv.capital})`}
                style={{ opacity: 0, willChange: 'transform, opacity' }}
                className="absolute left-0 top-0 pointer-events-auto cursor-pointer group focus:outline-none"
              >
                <div className="flex flex-col items-center gap-0.5 transition-transform group-hover:scale-115">
                  <VoivodeshipCrest name={voiv.name} className="w-5 h-6" />
                  <span className="px-1.5 py-0.2 rounded-full bg-[#091a34]/92 border border-amber-300/60 text-[8.5px] font-extrabold text-white whitespace-nowrap shadow">
                    {voiv.short}
                  </span>
                </div>
              </button>
            ))}

            {displayPins.map((pin) => {
              const isSelected = pin.id === effectiveSelectedId;
              const badgeColor =
                isSelected
                  ? 'bg-cyan-300 text-slate-950 border-white shadow-[0_0_18px_rgba(34,211,238,0.95)]'
                  : pin.kind === 'STAY'
                    ? 'bg-[#082436]/95 text-cyan-100 border-cyan-300/90 shadow-[0_0_12px_rgba(34,211,238,0.65)]'
                    : pin.kind === 'TRANSIT'
                      ? 'bg-[#1f133b]/95 text-violet-100 border-violet-300/90 shadow-[0_0_12px_rgba(167,139,250,0.65)]'
                      : pin.kind === 'WORKER'
                        ? 'bg-[#082622]/95 text-emerald-100 border-emerald-300/90 shadow-[0_0_12px_rgba(52,211,153,0.65)]'
                        : 'bg-[#2a1a06]/95 text-amber-100 border-amber-300/90 shadow-[0_0_12px_rgba(251,191,36,0.65)]';

              const dotColor =
                isSelected
                  ? 'bg-cyan-300 border-white text-slate-950'
                  : pin.kind === 'STAY'
                    ? 'bg-cyan-400 border-cyan-100 text-slate-950'
                    : pin.kind === 'TRANSIT'
                      ? 'bg-violet-400 border-violet-100 text-slate-950'
                      : pin.kind === 'WORKER'
                        ? 'bg-emerald-400 border-emerald-100 text-slate-950'
                        : 'bg-amber-400 border-amber-100 text-slate-950';

              const caretColor =
                isSelected
                  ? 'border-t-cyan-300'
                  : pin.kind === 'STAY'
                    ? 'border-t-cyan-400'
                    : pin.kind === 'TRANSIT'
                      ? 'border-t-violet-400'
                      : pin.kind === 'WORKER'
                        ? 'border-t-emerald-400'
                        : 'border-t-amber-400';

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
                  aria-label={`${pin.title} — ${pin.fullPrice}`}
                  style={{ opacity: 0, willChange: 'transform, opacity' }}
                  className="absolute left-0 top-0 pointer-events-auto cursor-pointer focus:outline-none"
                >
                  <div className="flex flex-col items-center transition-transform hover:scale-110">
                    <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-black whitespace-nowrap border mb-0.5 inline-flex items-center gap-0.5 ${badgeColor}`}>
                      {pin.isTop && <Star className="w-2.5 h-2.5 fill-amber-300 text-amber-300" />}
                      <span>{pin.badgePrice}</span>
                    </span>
                    <span className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shadow-xl ${dotColor}`}>
                      {pin.kind === 'STAY' ? (
                        <BedDouble className="w-3 h-3" />
                      ) : pin.kind === 'TRANSIT' ? (
                        <Bus className="w-3 h-3" />
                      ) : pin.kind === 'WORKER' ? (
                        <Users className="w-3 h-3" />
                      ) : (
                        <Briefcase className="w-3 h-3" />
                      )}
                    </span>
                    <span className={`w-0 h-0 border-l-[4px] border-r-[4px] border-t-[6px] border-l-transparent border-r-transparent -mt-0.5 ${caretColor}`} />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Floating Glass Overlay Card matching the middle card in the attached reference graphic */}
          {selectedPin && (
            <div
              onTouchStart={(e) => {
                cardTouchStartXRef.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (cardTouchStartXRef.current === null) return;
                const delta =
                  (e.changedTouches[0]?.clientX ?? cardTouchStartXRef.current) -
                  cardTouchStartXRef.current;
                cardTouchStartXRef.current = null;
                if (Math.abs(delta) < 34) return;
                handleJumpListing(delta < 0 ? 1 : -1);
              }}
              className="absolute inset-x-2.5 bottom-2.5 z-30 rounded-[22px] border border-cyan-200/55 bg-[#1a2b48]/92 p-3 shadow-[0_12px_36px_rgba(0,0,0,0.6),0_0_24px_rgba(34,211,238,0.28)] text-white space-y-2 overflow-hidden"
            >
              <svg
                viewBox="0 0 180 80"
                aria-hidden="true"
                className="pointer-events-none absolute right-0 top-6 w-40 h-20 opacity-65"
              >
                <path
                  d="M8 62 L48 36 L86 48 L124 18 L168 42"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <circle cx="8" cy="62" r="2.2" fill="#22d3ee" />
                <circle cx="48" cy="36" r="2.8" fill="#fbbf24" />
                <circle cx="86" cy="48" r="2.2" fill="#38bdf8" />
                <circle cx="124" cy="18" r="3" fill="#f59e0b" />
                <circle cx="168" cy="42" r="2.2" fill="#22d3ee" />
              </svg>

              {/* Inline prev / next galactic switcher bar directly inside the floating card */}
              {displayPins.length > 1 && (
                <div className="relative z-10 flex items-center justify-between gap-2 pb-1.5 border-b border-cyan-200/20">
                  <button
                    type="button"
                    onClick={() => handleJumpListing(-1)}
                    aria-label="Poprzednie ogłoszenie"
                    className="px-2 py-1 rounded-full bg-white/10 hover:bg-cyan-400 hover:text-slate-950 text-[10px] font-extrabold text-cyan-100 inline-flex items-center gap-0.5 cursor-pointer transition"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Poprzednie</span>
                  </button>
                  <span className="text-[10px] font-black text-amber-200 tabular-nums truncate">
                    {selectedPinIndex >= 0 ? selectedPinIndex + 1 : 1} / {displayPins.length} · {selectedPin.city}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleJumpListing(1)}
                    aria-label="Następne ogłoszenie"
                    className="px-2 py-1 rounded-full bg-white/10 hover:bg-cyan-400 hover:text-slate-950 text-[10px] font-extrabold text-cyan-100 inline-flex items-center gap-0.5 cursor-pointer transition"
                  >
                    <span>Następne</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="relative z-10 flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-sky-400 to-cyan-500 text-slate-950 flex items-center justify-center font-black text-sm shrink-0 border-2 border-cyan-200/80">
                    {selectedPin.hostName.slice(0, 1).toUpperCase()}
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#1a2b48]" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-black text-[13px] leading-tight truncate">
                      {selectedPin.hostName}
                    </div>
                    <div className="text-[10.5px] text-cyan-100/85 truncate">
                      {selectedPin.subtitle} · {selectedPin.fullPrice}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => selectedPin.job && onOpenReviews(selectedPin.job)}
                    className="px-2.5 py-1 rounded-full bg-white text-slate-900 font-extrabold text-[10px] inline-flex items-center gap-1 cursor-pointer hover:bg-cyan-50"
                  >
                    <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500" />
                    <span>Opinie {selectedPin.ratingText}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCatalogId(null);
                      onClearSelection();
                    }}
                    aria-label="Zamknij kartę"
                    className="p-1 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="relative z-10 text-[11px] font-semibold text-white/95 truncate flex items-center gap-1.5">
                <CountryFlag code={selectedPin.countryCode} className="w-3.5 h-2.5 shrink-0" />
                <span className="truncate">{selectedPin.title}</span>
              </div>

              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {onToggleSave && (
                    <button
                      type="button"
                      onClick={() => onToggleSave(selectedPin.id)}
                      aria-label="Zapisz"
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                        isSelectedSaved
                          ? 'bg-amber-400/25 border-amber-300 text-amber-300'
                          : 'bg-white/10 border-white/20 text-white'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isSelectedSaved ? 'fill-current' : ''}`} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleOpenSelectedMap(true)}
                    aria-label="Street View / Mapa Google"
                    className="w-8 h-8 rounded-lg bg-white/10 border border-white/20 text-cyan-200 flex items-center justify-center cursor-pointer"
                  >
                    <Footprints className="w-3.5 h-3.5" />
                  </button>
                  {selectedPin.job?.status === 'OPEN' && (
                    <button
                      type="button"
                      onClick={() => onAcceptOrAssign(selectedPin.job!)}
                      className="px-2.5 h-8 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] cursor-pointer"
                    >
                      {selectedPin.kind === 'WORKER' ? 'Zleć' : 'Przyjmij'}
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (selectedPin.job) onOpenChat(selectedPin.job);
                    else if (selectedPin.catalogItem) onOpenCatalogChat?.(selectedPin.catalogItem);
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-cyan-300 hover:to-sky-400 text-slate-950 font-black text-[11px] inline-flex items-center gap-1 shadow-[0_0_16px_rgba(34,211,238,0.6)] cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Czat / Wideo</span>
                </button>
              </div>
            </div>
          )}

          {/* Quick bottom bar when card is closed so user can switch offers right on the globe/galaxy */}
          {!selectedPin && activeStage !== 'STREET' && (
            <div className="absolute bottom-3 left-3 right-3 z-30 flex items-center justify-between gap-2 pointer-events-none">
              {onToggleLiveGps ? (
                <button
                  type="button"
                  onClick={onToggleLiveGps}
                  className={`pointer-events-auto px-2.5 py-1.5 rounded-full border text-[9.5px] font-black inline-flex items-center gap-1 cursor-pointer transition ${
                    isLiveGps
                      ? 'bg-emerald-400 text-slate-950 border-white'
                      : 'bg-[#091a34]/88 text-cyan-200 border-cyan-300/40 hover:text-white'
                  }`}
                >
                  <Orbit className="w-3 h-3" />
                  <span>{isLiveGps ? 'GPS LIVE aktywny' : 'GPS LIVE'}</span>
                </button>
              ) : (
                <span />
              )}

              {displayPins.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleJumpListing(1)}
                  className="pointer-events-auto px-3 py-1.5 rounded-full bg-[#091a34]/92 hover:bg-cyan-400 hover:text-slate-950 border border-cyan-300/55 text-cyan-100 text-[10px] font-black inline-flex items-center gap-1 shadow-[0_0_16px_rgba(34,211,238,0.35)] cursor-pointer transition"
                >
                  <ChevronLeft className="w-3 h-3" />
                  <span>Przełącz ogłoszenia ({displayPins.length})</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Luminous Glowing Horizontal Orbital Slider Bar directly beneath the globe (1:1 graphic match!) */}
      <div className="px-2 py-1 flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => handleOrbitSlider((orbitSliderDeg + 320) % 360)}
          aria-label="Obróć globus w lewo"
          className="text-amber-500 dark:text-amber-300 text-sm font-black hover:scale-110 cursor-pointer shrink-0"
        >
          ←
        </button>
        <input
          type="range"
          min={0}
          max={360}
          value={orbitSliderDeg}
          onChange={(e) => handleOrbitSlider(Number(e.target.value))}
          aria-label="Obrót globusu i przegląd świata"
          className="cosmic-orbital-range w-full cursor-pointer"
        />
        <button
          type="button"
          onClick={() => handleOrbitSlider((orbitSliderDeg + 40) % 360)}
          aria-label="Obróć globus w prawo"
          className="text-cyan-500 dark:text-cyan-300 text-sm font-black hover:scale-110 cursor-pointer shrink-0"
        >
          →
        </button>
      </div>
    </div>
  );
};
