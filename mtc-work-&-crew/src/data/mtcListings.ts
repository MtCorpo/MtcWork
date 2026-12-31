import type { JobItem } from '../types/jobs';
import pinsData from './mtcPins.json';

// Ogłoszenia MTC (decyzja Mikro 2026-12-31): tylko nasze — wszystkie w Polsce
// (50 hubów + 150 lokali) i po 3 w każdej z 192 stolic. Obce/demo wyłączone.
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

export const MTC_LISTINGS: JobItem[] = [
  ...MTC_POLAND_LISTINGS,
  ...MTC_CAPITAL_LISTINGS,
];

export const isMtcListing = (id: string) => id.startsWith('MTC-');
export const isTenderListing = (job: JobItem) =>
  MTC_CATEGORIES.some((c) => c.tender && job.title.startsWith(c.title));
