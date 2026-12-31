import pinsData from '../data/mtcPins.json';

/**
 * MTC Work — systemy gracza (kod Mikro 2026-12-31, dopasowane do pracy MTC):
 * 1. Kamera TPP z dynamicznym zoomem za plecami awatara.
 * 2. Sklep ze smart-sprzętem (hulajnoga, e-rower, plecak kurierski HUD).
 * 3. Generator struktury hubów: 50 w Polsce + 192 stolice świata.
 * Bez modeli GLB/GLTF — awatar to lekka siatka SVG reagująca od razu
 * na sterowanie, a scena jest grafiką Mikro (cyfrowa podróż 3D).
 */

/* ===============================================================
   1. ZARZĄDZANIE KAMERĄ: TPP Z DYNAMICZNYM ZOOMEM
   Odległość kamery za plecami awatara steruje skalą sceny:
   blisko (1.2) = zbliżenie na awatara, daleko (12) = widok taktyczny.
   =============================================================== */
export class PlayerCameraSystem {
  distance = 4.5; // domyślna odległość kamery
  targetDistance = 4.5;
  readonly minDistance = 1.2; // maksymalne zbliżenie
  readonly maxDistance = 12.0; // oddalenie taktyczne
  readonly heightOffset = 1.8; // wysokość nad głową postaci
  private detachFns: Array<() => void> = [];

  /** Skala sceny dla bieżącej odległości kamery (2.2 blisko → 0.7 daleko). */
  get zoom(): number {
    const t = (this.distance - this.minDistance) / (this.maxDistance - this.minDistance);
    return +(2.2 - t * 1.5).toFixed(3);
  }

  /** Pozycja suwaka zoomu na bocznej szynie, 0..1 (1 = najbliżej). */
  get railFill(): number {
    return 1 - (this.distance - this.minDistance) / (this.maxDistance - this.minDistance);
  }

  setTargetDistance(next: number): void {
    this.targetDistance = Math.min(Math.max(next, this.minDistance), this.maxDistance);
  }

  zoomIn(step = 1.1): void {
    this.setTargetDistance(this.targetDistance - step);
  }

  zoomOut(step = 1.1): void {
    this.setTargetDistance(this.targetDistance + step);
  }

  /** Kółko myszy i gest szczypania (pinch) na scenie. Zwraca funkcję odpinającą. */
  attach(el: HTMLElement): () => void {
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      this.setTargetDistance(this.targetDistance + e.deltaY * 0.01);
    };
    let pinchStart = 0;
    let pinchDistance = this.targetDistance;
    const touchDist = (t: TouchList) =>
      Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        pinchStart = touchDist(e.touches);
        pinchDistance = this.targetDistance;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchStart > 0) {
        e.preventDefault();
        this.setTargetDistance(pinchDistance * (pinchStart / touchDist(e.touches)));
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    const detach = () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
    };
    this.detachFns.push(detach);
    return detach;
  }

  detachAll(): void {
    this.detachFns.forEach((fn) => fn());
    this.detachFns = [];
  }

  /**
   * Wywoływane w pętli requestAnimationFrame: kamera płynnie (lerp 0.1)
   * podąża za plecami awatara. Zwraca true, gdy skala sceny się zmieniła.
   */
  update(): boolean {
    const before = this.zoom;
    this.distance += (this.targetDistance - this.distance) * 0.1;
    if (Math.abs(this.targetDistance - this.distance) < 0.005) {
      this.distance = this.targetDistance;
    }
    return Math.abs(this.zoom - before) > 0.001;
  }
}

/* ===============================================================
   2. SKLEP ZE SMART-SPRZĘTEM (hulajnogi, rowerki, plecaki)
   Ceny demo w punktach MTC — bez prawdziwej płatności.
   =============================================================== */
export interface SmartGearItem {
  id: string;
  name: string;
  icon: string;
  speedMultiplier: number;
  battery: number | null; // % baterii, null = bez baterii
  capacityBoost: number;
  cost: number; // punkty demo
  desc: string;
}

export const SMART_GEAR_INVENTORY: SmartGearItem[] = [
  {
    id: 'scooter_mk1', name: 'Smart Hulajnoga Pro', icon: '🛴',
    speedMultiplier: 2.2, battery: 100, capacityBoost: 0, cost: 350,
    desc: 'Szybkie dostawy kurierskie po mieście, składana do huba.',
  },
  {
    id: 'bike_mk1', name: 'E-Rower Miejski', icon: '🚲',
    speedMultiplier: 2.8, battery: 100, capacityBoost: 0, cost: 600,
    desc: 'Najszybszy ruch po krainie MTC Work, zasięg na cały promień.',
  },
  {
    id: 'smart_backpack', name: 'Plecak Kurierski z HUD', icon: '🎒',
    speedMultiplier: 1.1, battery: null, capacityBoost: 5, cost: 150,
    desc: '+5 miejsc na paczki, HUD z trasą i statusem dostawy.',
  },
];

export class SmartGearShop {
  readonly inventory = SMART_GEAR_INVENTORY;
  equipped: SmartGearItem | null = null;

  equipItem(itemId: string | null): SmartGearItem | null {
    this.equipped = itemId
      ? this.inventory.find((i) => i.id === itemId) ?? null
      : null;
    return this.equipped;
  }

  get speedMultiplier(): number {
    return this.equipped?.speedMultiplier ?? 1;
  }
}

/* ===============================================================
   3. GENERATOR STRUKTURY HUBÓW (50 w Polsce + 192 na świecie)
   Dane z prawdziwych pinów MTC (mtcPins.json): 50 hubów i 150 lokali
   w Polsce (3 lokale na hub) oraz 192 stolice z ofertą licencji MMT.
   =============================================================== */
interface MtcPinRaw {
  id: string;
  typ: string;
  nazwa: string;
  miasto: string;
  kraj: string;
  lat: number;
  lng: number;
}

export interface HubService {
  id: string;
  name: string;
}

export interface PolandHub {
  hubId: string;
  region: string;
  name: string;
  city: string;
  lat: number;
  lng: number;
  subLocales: HubService[];
  locales: Array<{ id: string; name: string; city: string }>;
}

export interface WorldCapitalHub {
  globalId: string;
  country: string;
  capital: string;
  lat: number;
  lng: number;
  status: string;
  courierDispatches: number;
}

const pins = pinsData as MtcPinRaw[];

export class GlobalHubNetwork {
  readonly voivodeships = [
    'Dolnośląskie', 'Kujawsko-Pomorskie', 'Lubelskie', 'Lubuskie',
    'Łódzkie', 'Małopolskie', 'Mazowieckie', 'Opolskie',
    'Podkarpackie', 'Podlaskie', 'Pomorskie', 'Śląskie',
    'Świętokrzyskie', 'Warmińsko-Mazurskie', 'Wielkopolskie', 'Zachodniopomorskie',
  ];

  readonly servicesPerHub: HubService[] = [
    { id: 'mk_express', name: 'Punkt Kurierski MK Express' },
    { id: 'clinic_comm', name: 'Punkt Komunikatów do Przychodni' },
    { id: 'assembly_service', name: 'Punkt Usług i Montażu' },
  ];

  readonly polandHubs: PolandHub[] = this.generatePolandHubs();
  readonly worldCapitals: WorldCapitalHub[] = this.generateWorldCapitalsNetwork();

  get counts() {
    return {
      polandHubs: this.polandHubs.length,
      polandLocales: this.polandHubs.reduce((n, h) => n + h.locales.length, 0),
      worldCapitals: this.worldCapitals.length,
    };
  }

  private generatePolandHubs(): PolandHub[] {
    const hubPins = pins.filter((p) => p.typ === 'hub');
    const localePins = pins.filter((p) => p.typ === 'lokal');
    return hubPins.map((pin, i) => ({
      hubId: `PL_HUB_${i + 1}`,
      region: this.voivodeships[i % this.voivodeships.length],
      name: pin.nazwa,
      city: pin.miasto,
      lat: pin.lat,
      lng: pin.lng,
      subLocales: this.servicesPerHub,
      // 150 lokali / 50 hubów = 3 lokale wokół każdego huba
      locales: localePins.slice(i * 3, i * 3 + 3).map((l) => ({
        id: l.id, name: l.nazwa, city: l.miasto,
      })),
    }));
  }

  private generateWorldCapitalsNetwork(): WorldCapitalHub[] {
    return pins
      .filter((p) => p.typ === 'stolica')
      .map((pin, idx) => ({
        globalId: `GLOBAL_CAPITAL_${idx + 1}`,
        country: pin.kraj,
        capital: pin.miasto,
        lat: pin.lat,
        lng: pin.lng,
        status: 'HUB KURIERSKI W ROZWOJU — licencja MMT, zbieranie zainteresowania',
        courierDispatches: 12,
      }));
  }

  /** Najbliższy hub w Polsce dla pozycji gracza. */
  nearestPolandHub(from: { lat: number; lng: number }): { hub: PolandHub; km: number } | null {
    let best: { hub: PolandHub; km: number } | null = null;
    for (const hub of this.polandHubs) {
      const dLat = ((hub.lat - from.lat) * Math.PI) / 180;
      const dLng = ((hub.lng - from.lng) * Math.PI) / 180;
      const s =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((from.lat * Math.PI) / 180) *
          Math.cos((hub.lat * Math.PI) / 180) *
          Math.sin(dLng / 2) ** 2;
      const km = 2 * 6371 * Math.asin(Math.sqrt(s));
      if (!best || km < best.km) best = { hub, km };
    }
    return best;
  }
}

export const MTC_HUB_NETWORK = new GlobalHubNetwork();
