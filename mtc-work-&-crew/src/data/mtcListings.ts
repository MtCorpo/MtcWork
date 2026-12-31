import type { JobItem } from '../types/jobs';
import pinsData from './mtcPins.json';

// Ogłoszenia MTC (decyzja Mikro 2026-12-31): tylko nasze MTC/MMT, obce/demo
// wyłączone. Polska: 50 hubów + 150 lokali; 192 stolice: po 3 ogłoszenia,
// 2 ogłoszenia kurierów testowo-badawczych (MK Express + MK AI Sport)
// i 1 pineska oferty licencji MMT na kraj.
export const MTC_SLOGAN =
  'jak będziemy w strefie naborów pracowniczych, na pewno się odezwiemy';
export const MICROTECHCORPO_URL = 'https://mtcorpo.github.io/Microtechcorpo/';
export const MTC_THANK_YOU =
  `Dziękujemy za zgłoszenie do MTC. ${MTC_SLOGAN}. ` +
  'To nie jest obietnica zatrudnienia, terminu ani stawki. ' +
  `Więcej o grupie: ${MICROTECHCORPO_URL}`;

interface MtcPinRaw {
  id: string;
  typ: string;
  nazwa: string;
  miasto: string;
  kraj: string;
  lat: number;
  lng: number;
}

export interface MtcCategory {
  group: string;
  title: string;
  desc: string;
  tender: boolean; // cyfrowy przetarg (kategorie partnerskie)
}

const LEGAL =
  'Automatyczne regulacje i zabezpieczenia oraz stała analiza struktur prawnych ' +
  'zgodnie z biznesplanem są w przygotowaniu — ogłoszenie nie oznacza, że analiza prawna jest już wdrożona.';
const MEDICAL =
  'Tylko tam, gdzie legalne, według pozwoleń danego kraju. Bez porad medycznych.';
const LICENCE =
  'Model sprzedaży licencji i praw do marki, nie franczyza. Bez obietnic zysku.';

export const MTC_CATEGORIES: MtcCategory[] = [
  { group: 'DilloCrocodillo', title: 'Szwalnia pojedynczych sztuk DilloCrocodillo', desc: `Szycie pojedynczych sztuk bez nadprodukcji i bez magazynu, wysyłka bezpośrednio do klienta, jednakowe metki i hafty. ${LICENCE}`, tender: true },
  { group: 'REC Global Eco', title: 'Ambasador krajowy REC Global Eco', desc: `Reprezentowanie i rozwijanie systemu REC Global Eco w danym kraju. ${LICENCE} ${LEGAL}`, tender: true },
  { group: 'REC Global Eco', title: 'Operator pojazdów GAL', desc: `Obsługa pojazdów systemu GAL w danym kraju, zgodnie z biznesplanem REC Global Eco. ${LEGAL}`, tender: true },
  { group: 'REC Global Eco', title: 'Rezydent / inwestor REC Global Eco', desc: `Obowiązki: zarządzanie i rozwijanie systemu REC Global Eco w danym kraju. Zgłoszenie przez cyfrowy przetarg. ${LICENCE} ${LEGAL}`, tender: true },
  { group: 'MK Express', title: 'Obsługa MK Express', desc: 'Obsługa lokalu MK Express: świeże produkty od lokalnych dostawców, auto-uzupełnianie asortymentu.', tender: false },
  { group: 'MK AI Sport', title: 'Obsługa MK AI Sport', desc: 'Obsługa platformy MK AI Sport i użytkowników w danym kraju.', tender: false },
  { group: 'MK AI Fit', title: 'Obsługa MK AI Fit', desc: 'Obsługa platformy MK AI Fit i użytkowników w danym kraju.', tender: false },
  { group: 'MK Express', title: 'Kurier MK Express', desc: 'Dostawy ekspresowe z lokali i hubów do klientów, praca w elastycznych blokach.', tender: true },
  { group: 'MTC', title: 'Producent / lokalny dostawca MTC', desc: 'Lokalni producenci i dostawcy dla lokali MTC — wkład w lokalną gospodarkę.', tender: true },
  { group: 'MK Express', title: 'Obsługa huba MK Express', desc: 'Obsługa huba: przyjęcia, kompletacja i wydawanie dostaw do lokali.', tender: false },
  { group: 'MTC', title: 'Obsługa lokalu w stałym zarządzaniu MTC', desc: 'Obsługa lokalu prowadzonego w standardzie MTC, jeden regulamin grupy.', tender: false },
  { group: 'MTC', title: 'Obsługa lokalu inwestorskiego MTC', desc: `Obsługa lokalu inwestorskiego/licencyjnego w standardzie MTC. ${LICENCE}`, tender: false },
  { group: 'MMT', title: 'Stomatologia MMT', desc: `Współpraca stomatologiczna w segmencie medycznym MMT. ${MEDICAL}`, tender: false },
  { group: 'MMT', title: 'Prywatna przychodnia MMT', desc: `Współpraca z prywatnymi przychodniami w segmencie MMT. ${MEDICAL}`, tender: false },
  { group: 'MMT', title: 'Pielęgniarka / pielęgniarz MMT', desc: `Obsługa pielęgniarska platformy medyczno-pielęgniarskiej MMT. ${MEDICAL}`, tender: false },
  { group: 'MMT', title: 'Lekarz MMT', desc: `Współpraca lekarska, w tym telemedycyna MMT. ${MEDICAL}`, tender: false },
  { group: 'MMT', title: 'Operator karetki MMT', desc: `Obsługa transportu medycznego MMT. ${MEDICAL}`, tender: false },
  { group: 'MMT', title: 'Kurier medyczny MMT', desc: `Dostawy medyczne i domowe MMT. ${MEDICAL}`, tender: true },
  { group: 'MMT', title: 'Apteka — współpraca MMT', desc: `Współpraca aptek z platformą MMT. ${MEDICAL}`, tender: false },
  { group: 'MMT', title: 'Obsługa cannabis club MMT', desc: `Obsługa cannabis club w segmencie MMT. ${MEDICAL}`, tender: false },
  { group: 'MMT', title: 'Obsługa CBD café MMT', desc: `Obsługa CBD café w segmencie MMT. ${MEDICAL}`, tender: false },
  { group: 'MMT', title: 'Obsługa kiosku CBD MMT', desc: `Obsługa kiosków CBD w segmencie MMT. ${MEDICAL}`, tender: false },
  { group: 'MMT', title: 'Platforma medyczno-pielęgniarska MMT — obsługa', desc: `Obsługa platformy medyczno-pielęgniarskiej MMT wraz z obsługą pacjentów. ${MEDICAL}`, tender: false },
  { group: 'MMT', title: 'Dostawy domowe MMT', desc: `Obsługa i dostawy domowe w segmencie MMT. ${MEDICAL}`, tender: true },
  { group: 'MMT', title: 'Konopny marketplace MMT — obsługa', desc: `Obsługa konopnego marketplace MMT. ${MEDICAL} ${LEGAL}`, tender: true },
  { group: 'MTC', title: 'Regulacje i analiza struktur prawnych MTC', desc: LEGAL, tender: false },
];

const pins = pinsData as MtcPinRaw[];
const polandPins = pins.filter((p) => p.kraj === 'Polska');
const capitalPins = pins.filter((p) => p.typ === 'stolica');

function toListing(pin: MtcPinRaw, cat: MtcCategory, idx: number): JobItem {
  const place = pin.kraj === 'Polska' ? pin.miasto : `${pin.miasto} (${pin.kraj})`;
  return {
    id: `MTC-${pin.id}-${idx}`,
    moduleType: 'DAM_PRACE',
    title: `${cat.title} — ${place}`,
    city: place,
    countryCode: pin.kraj === 'Polska' ? 'PL' : undefined,
    gigMode: 'WEEKLY_ONCE',
    distanceKm: 0,
    tag: `${cat.group} • MTC • ${cat.desc}`,
    whenLabel: `Nabór w rozwoju — ${MTC_SLOGAN}`,
    priceLabel: 'NABÓR W ROZWOJU',
    baseAmountPln: 0,
    blikSupportText: MTC_THANK_YOU,
    status: 'OPEN',
    counterpartyName: 'MicroTechCorpo',
    counterpartyRole: 'Zleceniodawca',
    pinX: '50%',
    pinY: '50%',
    pinBadge: place,
    pinColor: 'emerald',
    lat: pin.lat,
    lng: pin.lng,
  };
}

// Polska: każde nasze ogłoszenie (hub/lokal), kategorie rotują po pełnym zestawie.
export const MTC_POLAND_LISTINGS: JobItem[] = polandPins.map((pin, i) =>
  toListing(pin, MTC_CATEGORIES[i % MTC_CATEGORIES.length], 0)
);

// Stolice: po 3 ogłoszenia na stolicę, kategorie rotują, by pełny zestaw
// występował we wszystkich regionach.
export const MTC_CAPITAL_LISTINGS: JobItem[] = capitalPins.flatMap((pin, i) =>
  [0, 1, 2].map((k) =>
    toListing(pin, MTC_CATEGORIES[(i * 3 + k) % MTC_CATEGORIES.length], k)
  )
);

// Wielojęzyczna informacja fal 1 (PL/EN/DE/UA/ES/ZH) dla nowych ogłoszeń.
const RESEARCH_I18N =
  'PL: ogłoszenie testowo-badawcze, podmiot w trakcie rozwoju, zbieramy dane ' +
  'zainteresowanych i odezwiemy się wkrótce; tylko tam, gdzie legalne, według ' +
  'pozwoleń danego kraju. EN: test/research listing, entity under development, ' +
  'we collect expressions of interest and will contact you soon; only where legal, ' +
  'subject to local permits. DE: Test-/Forschungsanzeige, Einheit im Aufbau, wir ' +
  'sammeln Interessenbekundungen und melden uns bald; nur wo legal, nach lokalen ' +
  'Genehmigungen. UA: тестово-дослідницьке оголошення, підрозділ у розвитку, ' +
  'збираємо зацікавлення і скоро зв\u2019яжемося; лише там, де легально, за ' +
  'місцевими дозволами. ES: anuncio de prueba/investigación, entidad en desarrollo, ' +
  'recogemos interés y contactaremos pronto; solo donde sea legal, según permisos ' +
  'locales. ZH: 测试/调研公告，实体正在发展中，我们收集意向并将尽快联系；仅在合法且取得当地许可时开展。';

const COURIER_CATEGORIES: MtcCategory[] = [
  {
    group: 'MK Express',
    title: 'Kurier ekspresowy MK Express (testowo-badawcze)',
    desc: `Dostawy ekspresowe z hubów i lokali do klientów. ${RESEARCH_I18N}`,
    tender: true,
  },
  {
    group: 'MK AI Sport',
    title: 'Kurier ekspresowy MK AI Sport (testowo-badawcze)',
    desc: `Dostawy ekspresowe sprzętu i akcesoriów sportowych MK AI Sport. ${RESEARCH_I18N}`,
    tender: true,
  },
];

const MMT_LICENCE_CATEGORY: MtcCategory = {
  group: 'MMT',
  title: 'Licencja MMT — oferta dla podmiotu (w trakcie rozwoju)',
  desc:
    `Oferta licencji i praw do marki MMT dla podmiotu w danym kraju. ${LICENCE} ` +
    `${MEDICAL} ${LEGAL} ${RESEARCH_I18N}`,
  tender: true,
};

// Kurierzy globalnie: 192 stolice × 2 (MK Express + MK AI Sport) = 384.
export const MTC_COURIER_LISTINGS: JobItem[] = capitalPins.flatMap((pin) =>
  COURIER_CATEGORIES.map((cat, k) => ({
    ...toListing(pin, cat, 10 + k),
    id: `MTC-KUR-${pin.id}-${k}`,
    pinBadge: `${pin.miasto} • kurier`,
    pinColor: k === 0 ? 'amber' : 'blue',
  }))
);

// Pineski licencji MMT: 1 na każdą ze 192 stolic/krajów = 192.
export const MMT_LICENCE_PINS: JobItem[] = capitalPins.map((pin) => ({
  ...toListing(pin, MMT_LICENCE_CATEGORY, 20),
  id: `MTC-MMT-LIC-${pin.id}`,
  pinBadge: `${pin.miasto} • licencja MMT`,
  pinColor: 'emerald',
}));

export const MTC_LISTINGS: JobItem[] = [
  ...MTC_POLAND_LISTINGS,
  ...MTC_CAPITAL_LISTINGS,
  ...MTC_COURIER_LISTINGS,
  ...MMT_LICENCE_PINS,
];

export const MTC_LISTING_COUNTS = {
  poland: MTC_POLAND_LISTINGS.length,
  capitals: MTC_CAPITAL_LISTINGS.length,
  couriers: MTC_COURIER_LISTINGS.length,
  mmtLicencePins: MMT_LICENCE_PINS.length,
  total: MTC_LISTINGS.length,
};

export const isMtcListing = (id: string) => id.startsWith('MTC-');
export const isTenderListing = (job: JobItem) =>
  [...MTC_CATEGORIES, ...COURIER_CATEGORIES, MMT_LICENCE_CATEGORY].some(
    (c) => c.tender && job.title.startsWith(c.title)
  );
