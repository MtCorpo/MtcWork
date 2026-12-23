import fs from 'fs';
import path from 'path';
import type {
  PolandVoivodeship,
  PupJobOffer,
  PupMunicipalityEntry,
  PupSyncReport,
} from '../types/jobs.ts';
import { POLAND_VOIVODESHIPS } from '../types/jobs.ts';

const CACHE_DIR = path.resolve(process.cwd(), '.data');
const PUP_CACHE_FILE = path.join(CACHE_DIR, 'pup_cache.json');
const MUNICIPALITIES_FILE = path.resolve(process.cwd(), 'src/data/polandMunicipalities.json');

interface PupSyncCache {
  offers: PupJobOffer[];
  report: PupSyncReport | null;
}

const VOIVODESHIP_NORMALIZE_MAP: Record<string, PolandVoivodeship> = {
  'dolnoslaskie': 'Dolnośląskie',
  'kujawsko-pomorskie': 'Kujawsko-Pomorskie',
  'lubelskie': 'Lubelskie',
  'lubuskie': 'Lubuskie',
  'lodzkie': 'Łódzkie',
  'malopolskie': 'Małopolskie',
  'mazowieckie': 'Mazowieckie',
  'opolskie': 'Opolskie',
  'podkarpackie': 'Podkarpackie',
  'podlaskie': 'Podlaskie',
  'pomorskie': 'Pomorskie',
  'slaskie': 'Śląskie',
  'swietokrzyskie': 'Świętokrzyskie',
  'warminsko-mazurskie': 'Warmińsko-Mazurskie',
  'wielkopolskie': 'Wielkopolskie',
  'zachodniopomorskie': 'Zachodniopomorskie',
};

const VOIVODESHIP_CAPITALS: Record<PolandVoivodeship, string> = {
  'Dolnośląskie': 'Wrocław',
  'Kujawsko-Pomorskie': 'Bydgoszcz',
  'Lubelskie': 'Lublin',
  'Lubuskie': 'Gorzów Wielkopolski',
  'Łódzkie': 'Łódź',
  'Małopolskie': 'Kraków',
  'Mazowieckie': 'Warszawa',
  'Opolskie': 'Opole',
  'Podkarpackie': 'Rzeszów',
  'Podlaskie': 'Białystok',
  'Pomorskie': 'Gdańsk',
  'Śląskie': 'Katowice',
  'Świętokrzyskie': 'Kielce',
  'Warmińsko-Mazurskie': 'Olsztyn',
  'Wielkopolskie': 'Poznań',
  'Zachodniopomorskie': 'Szczecin',
};

function stripDiacriticsLower(text: string): string {
  return text
    .replace(/ł/g, 'l')
    .replace(/Ł/g, 'L')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

let cachedMunicipalities: Record<string, PupMunicipalityEntry[]> | null = null;

function loadMunicipalitiesDirectory(): Record<string, PupMunicipalityEntry[]> {
  if (cachedMunicipalities) return cachedMunicipalities;
  try {
    const raw = fs.readFileSync(MUNICIPALITIES_FILE, 'utf8');
    cachedMunicipalities = JSON.parse(raw) as Record<string, PupMunicipalityEntry[]>;
  } catch {
    cachedMunicipalities = {};
  }
  return cachedMunicipalities;
}

function getWarsawTodayYmd(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Warsaw',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  return `${map.year}-${map.month}-${map.day}`;
}

function parsePolishDateToYmd(dateStr?: unknown): string | undefined {
  if (typeof dateStr !== 'string') return undefined;
  const trimmed = dateStr.trim();
  const match = trimmed.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (!match) return undefined;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

const VOIVODESHIP_ENTRIES_SORTED = Object.entries(VOIVODESHIP_NORMALIZE_MAP).sort(
  (a, b) => b[0].length - a[0].length
);

function detectVoivodeship(raw: Record<string, unknown>): PolandVoivodeship | null {
  const candidates = [
    String(raw.miejscePracy || ''),
    String(raw.pracodawcaAdres || ''),
    String(raw.placowkaOpis || ''),
  ];
  for (const text of candidates) {
    const clean = stripDiacriticsLower(text);
    for (const [key, canonical] of VOIVODESHIP_ENTRIES_SORTED) {
      const pattern = new RegExp(`(?:^|[^a-z])${key}(?:[^a-z]|$)`);
      if (pattern.test(clean)) {
        return canonical;
      }
    }
  }
  return null;
}

function extractMunicipalityHints(raw: Record<string, unknown>): string[] {
  const hints: string[] = [];
  const miejsc = String(raw.miejscowoscNazwa || '').trim();
  if (miejsc && !/cała polska/i.test(miejsc)) hints.push(miejsc);

  const miejscePracy = String(raw.miejscePracy || '');
  if (miejscePracy && !/cała polska/i.test(miejscePracy)) {
    const part = miejscePracy.split(',')[0]?.trim();
    if (part) hints.push(part);
  }

  const empAddr = String(raw.pracodawcaAdres || '');
  if (empAddr) {
    const part = empAddr.split(',')[0]?.trim();
    if (part) hints.push(part);
  }

  // Extract city from e.g. "Powiatowy Urząd Pracy w Jeleniej Górze" or "PUP w Olkuszu"
  const office = String(raw.placowkaOpis || '');
  const officeMatch = office.match(/\bw\s+([A-ZŁŚŻŹĆŃÓ][a-ząćęłńóśźż\s-]+)$/i);
  if (officeMatch && officeMatch[1]) {
    const cityToken = officeMatch[1].trim();
    hints.push(cityToken);
    // Basic Polish locative stem fallback (e.g., Olkuszu -> Olkusz, Krakowie -> Kraków, Górze -> Góra)
    const stripped = cityToken
      .replace(/(ach|ech|ów|iu|ie|u|y|e)$/i, '')
      .trim();
    if (stripped.length >= 4) hints.push(stripped);
  }

  return hints;
}

function matchMunicipality(
  voivodeship: PolandVoivodeship,
  raw: Record<string, unknown>,
  dir: Record<string, PupMunicipalityEntry[]>
): PupMunicipalityEntry {
  const list = dir[voivodeship] || [];
  if (list.length === 0) {
    return { code: '0000000', name: VOIVODESHIP_CAPITALS[voivodeship], kindCode: '1' };
  }

  const hints = extractMunicipalityHints(raw).map(stripDiacriticsLower).filter(Boolean);

  // 1) Exact match (prefer kindCode '1' / '3' over '2' when urban & rural share same name)
  for (const hint of hints) {
    const exactMatches = list.filter((g) => stripDiacriticsLower(g.name) === hint);
    if (exactMatches.length > 0) {
      return (
        exactMatches.find((g) => g.kindCode === '1') ||
        exactMatches.find((g) => g.kindCode === '3') ||
        exactMatches[0]
      );
    }
  }

  // 2) Prefix match (for inflected office locatives like Jeleniej Górze / Wałbrzychu / Katowicach)
  for (const hint of hints) {
    if (hint.length < 4) continue;
    const prefix = hint.slice(0, Math.max(4, hint.length - 1));
    const partial = list.find((g) => stripDiacriticsLower(g.name).startsWith(prefix));
    if (partial) return partial;
  }

  // 3) Fallback deterministically to voivodeship capital gmina
  const capitalNorm = stripDiacriticsLower(VOIVODESHIP_CAPITALS[voivodeship]);
  return (
    list.find((g) => stripDiacriticsLower(g.name) === capitalNorm && g.kindCode === '1') ||
    list.find((g) => stripDiacriticsLower(g.name) === capitalNorm) ||
    list[0]
  );
}

function readPupCache(): PupSyncCache {
  try {
    if (fs.existsSync(PUP_CACHE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PUP_CACHE_FILE, 'utf8')) as Partial<PupSyncCache>;
      return {
        offers: Array.isArray(parsed.offers) ? parsed.offers : [],
        report: parsed.report ?? null,
      };
    }
  } catch {
    // Ignore corrupted cache
  }
  return { offers: [], report: null };
}

function writePupCache(cache: PupSyncCache): void {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
  fs.writeFileSync(PUP_CACHE_FILE, JSON.stringify(cache, null, 2), 'utf8');
}

export function getPupSnapshot(): {
  offers: PupJobOffer[];
  report: PupSyncReport | null;
} {
  const cache = readPupCache();
  const todayYmd = getWarsawTodayYmd();
  const activeOffers = cache.offers.filter(
    (o) => o.is_active && o.country_code === 'PL' && (!o.expires_at || o.expires_at >= todayYmd)
  );
  return { offers: activeOffers, report: cache.report };
}

let activePupSyncPromise: Promise<{
  offers: PupJobOffer[];
  report: PupSyncReport;
}> | null = null;

export async function runPupSync(): Promise<{
  offers: PupJobOffer[];
  report: PupSyncReport;
}> {
  if (activePupSyncPromise) {
    return activePupSyncPromise;
  }

  activePupSyncPromise = (async () => {
    const dir = loadMunicipalitiesDirectory();
    const todayYmd = getWarsawTodayYmd();
    const updatedAtIso = new Date().toISOString();

    const pagesToFetch = [0, 1, 2, 3, 4, 5];
    let sourceTotalAvailable = 0;
    const rawItems: Array<Record<string, unknown>> = [];

    const pageResults = await Promise.all(
      pagesToFetch.map(async (page) => {
        try {
          const url = `https://oferty.praca.gov.pl/portal-api/v3/oferta/wyszukiwanie?page=${page}&size=100&sort=dataDodaniaCbop,desc`;
          const res = await fetch(url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              'User-Agent': 'MTCWorkPupSync/1.0',
            },
            body: JSON.stringify({
              kryteria: [{ rodzaj: 'DODANE_PRZEZ', wartosc: 'PUP' }],
            }),
            signal: AbortSignal.timeout(12000),
          });
          if (!res.ok) return null;
          return (await res.json()) as {
            payload?: {
              ofertyPracyPage?: {
                totalElements?: number;
                content?: Array<Record<string, unknown>>;
              };
            };
          };
        } catch {
          return null;
        }
      })
    );

    for (const payloadWrapper of pageResults) {
      const pageObj = payloadWrapper?.payload?.ofertyPracyPage;
      if (!pageObj) continue;
      if (typeof pageObj.totalElements === 'number' && pageObj.totalElements > sourceTotalAvailable) {
        sourceTotalAvailable = pageObj.totalElements;
      }
      if (Array.isArray(pageObj.content)) {
        rawItems.push(...pageObj.content);
      }
    }

    const seenIds = new Set<string>();
    const activeOffers: PupJobOffer[] = [];
    let removedExpired = 0;

    for (const raw of rawItems) {
      const id = String(raw.id || '').trim();
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);

      const addedBy = String(raw.dodanePrzez || '').toUpperCase();
      if (addedBy && addedBy !== 'PUP') continue;

      const status = String(raw.status || '').toUpperCase();
      const expiresYmd = parsePolishDateToYmd(raw.dataWaznDo);
      if (status !== 'A' || (expiresYmd && expiresYmd < todayYmd)) {
        removedExpired += 1;
        continue;
      }

      const voivodeship = detectVoivodeship(raw);
      if (!voivodeship) continue;

      const gmina = matchMunicipality(voivodeship, raw, dir);
      const title = String(raw.stanowisko || '').trim();
      if (!title) continue;

      const officeName = String(raw.placowkaOpis || `Powiatowy Urząd Pracy (${gmina.name})`).trim();
      const salaryRaw = String(raw.wynagrodzenie || '')
        .replace(/\u00a0/g, ' ')
        .trim() || 'Wg umowy / przepisów (PLN)';
      const employmentType = [raw.rodzajUmowy, raw.typPropozycji]
        .filter((v) => typeof v === 'string' && v.trim())
        .map((v) => String(v).trim())
        .join(' • ') || 'Umowa o pracę / PUP';

      const cbopDate = parsePolishDateToYmd(raw.dataDodaniaCbop) || todayYmd;

      activeOffers.push({
        id: `pup_${id}`,
        title: title.slice(0, 140),
        country_code: 'PL',
        voivodeship,
        municipality: gmina.name,
        municipality_code: gmina.code,
        office_name: officeName.slice(0, 120),
        salary_raw: salaryRaw.slice(0, 90),
        currency: 'PLN',
        employment_type: employmentType.slice(0, 90),
        source_label: 'ePraca / CBOP (PUP)',
        source_url: `https://oferty.praca.gov.pl/portal/lista-ofert/szczegoly-oferty/${id}`,
        is_active: true,
        updated_at: `${cbopDate} (${updatedAtIso.slice(11, 16)} UTC)`,
        expires_at: expiresYmd,
      });
    }

    // Strictly alphabetical / zero-priority ordering
    activeOffers.sort(
      (a, b) =>
        a.voivodeship.localeCompare(b.voivodeship, 'pl') ||
        a.municipality.localeCompare(b.municipality, 'pl') ||
        a.title.localeCompare(b.title, 'pl')
    );

    const voivCounts: Record<string, number> = {};
    for (const v of POLAND_VOIVODESHIPS) {
      voivCounts[v] = 0;
    }
    for (const offer of activeOffers) {
      voivCounts[offer.voivodeship] = (voivCounts[offer.voivodeship] || 0) + 1;
    }

    const report: PupSyncReport = {
      updated_at: updatedAtIso,
      total_active: activeOffers.length,
      removed_expired: removedExpired,
      voivodeship_counts: voivCounts,
      source_total_available: sourceTotalAvailable,
    };

    if (activeOffers.length > 0) {
      writePupCache({ offers: activeOffers, report });
    } else {
      const existing = readPupCache();
      if (existing.offers.length > 0) {
        return { offers: existing.offers, report: existing.report || report };
      }
      writePupCache({ offers: activeOffers, report });
    }

    return { offers: activeOffers, report };
  })().finally(() => {
    activePupSyncPromise = null;
  });

  return activePupSyncPromise;
}

export async function ensureInitialPupSync(): Promise<{
  offers: PupJobOffer[];
  report: PupSyncReport;
}> {
  const { offers, report } = getPupSnapshot();
  if (offers.length > 0 && report) {
    return { offers, report };
  }
  return runPupSync();
}
