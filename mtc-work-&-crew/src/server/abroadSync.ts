import fs from 'fs';
import path from 'path';
import type {
  AbroadCountryCode,
  AbroadCurrency,
  AbroadMorningReport,
  NormalizedAbroadOffer,
} from '../types/jobs.ts';

const ALLOWED_COUNTRIES = new Set<AbroadCountryCode>(['DE', 'NL', 'SE', 'NO']);

const DOMESTIC_OR_LOCAL_BLOCKLIST =
  /\b(poland|polska|olkusz|bukowno|wolbrom|katowice|kraków|krakow|małopolsk|śląsk|slask|pup|powiatowy urząd pracy|1 dzień|1 noc)\b/i;

const DE_LOCATION_PATTERNS =
  /\b(germany|deutschland|berlin|munich|münchen|hamburg|cologne|köln|frankfurt|stuttgart|düsseldorf|dusseldorf|leipzig|dresden|nürnberg|nuremberg|hannover|bremen|dortmund|essen|bonn|mannheim|karlsruhe|augsburg|heidelberg|bochum|bielefeld|wuppertal|münster|munster|aachen|kiel|freiburg|mainz|wiesbaden|potsdam|erfurt|rostock|kassel|ulm|regensburg|ingolstadt|heilbronn|pforzheim|wolfsburg|göttingen|bremerhaven|reutlingen|koblenz|jena|trier|erlangen)\b/i;

const NL_LOCATION_PATTERNS =
  /\b(netherlands|nederland|amsterdam|rotterdam|utrecht|eindhoven|den haag|the hague|tilburg|groningen|almere|breda|nijmegen|enschede|haarlem|arnhem|zaanstad|amersfoort|apeldoorn|'s-hertogenbosch|den bosch|zwolle|maastricht|leiden|dordrecht|venlo|delft|alkmaar|hilversum|schiphol)\b/i;

const CACHE_DIR = path.resolve(process.cwd(), '.data');
const CACHE_FILE = path.join(CACHE_DIR, 'abroad_cache.json');
const GEOCODE_CACHE_FILE = path.join(CACHE_DIR, 'geocode_cache.json');
const GEOCODE_TTL_MS = 29 * 24 * 60 * 60 * 1000; // <= 30 calendar days per Google Maps Service Specific Terms
const SCHEDULE_LABEL = 'Codziennie 07:00 CET/CEST (Europe/Warsaw)';

const COUNTRY_DEFAULT_COORDS: Record<AbroadCountryCode | 'FR', { lat: number; lng: number }> = {
  DE: { lat: 51.1657, lng: 10.4515 },
  FR: { lat: 46.2276, lng: 2.2137 },
  NL: { lat: 52.1326, lng: 5.2913 },
  SE: { lat: 60.1282, lng: 18.6435 },
  NO: { lat: 60.472, lng: 8.4689 },
};

const KNOWN_CITY_COORDS: Array<{ match: RegExp; lat: number; lng: number }> = [
  // Germany
  { match: /\bberlin\b/i, lat: 52.52, lng: 13.405 },
  { match: /\b(munich|münchen|muenchen)\b/i, lat: 48.1351, lng: 11.582 },
  { match: /\bhamburg\b/i, lat: 53.5511, lng: 9.9937 },
  { match: /\b(cologne|köln|koeln)\b/i, lat: 50.9375, lng: 6.9603 },
  { match: /\bfrankfurt\b/i, lat: 50.1109, lng: 8.6821 },
  { match: /\bstuttgart\b/i, lat: 48.7758, lng: 9.1829 },
  { match: /\b(düsseldorf|dusseldorf)\b/i, lat: 51.2277, lng: 6.7735 },
  { match: /\bleipzig\b/i, lat: 51.3397, lng: 12.3731 },
  { match: /\bdresden\b/i, lat: 51.0504, lng: 13.7373 },
  { match: /\b(nürnberg|nuremberg)\b/i, lat: 49.4521, lng: 11.0767 },
  { match: /\bhannover\b/i, lat: 52.3759, lng: 9.732 },
  { match: /\bbremen\b/i, lat: 53.0793, lng: 8.8017 },
  { match: /\bdortmund\b/i, lat: 51.5136, lng: 7.4653 },
  { match: /\bessen\b/i, lat: 51.4556, lng: 7.0116 },
  { match: /\bbonn\b/i, lat: 50.7374, lng: 7.0982 },
  { match: /\bmannheim\b/i, lat: 49.4875, lng: 8.466 },
  { match: /\bkarlsruhe\b/i, lat: 49.0069, lng: 8.4037 },
  { match: /\baugsburg\b/i, lat: 48.3705, lng: 10.8978 },
  { match: /\bheidelberg\b/i, lat: 49.3988, lng: 8.6724 },
  { match: /\b(münster|munster)\b/i, lat: 51.9607, lng: 7.6261 },
  { match: /\baachen\b/i, lat: 50.7753, lng: 6.0839 },
  { match: /\bkiel\b/i, lat: 54.3233, lng: 10.1228 },
  { match: /\bfreiburg\b/i, lat: 47.999, lng: 7.8421 },
  { match: /\bmainz\b/i, lat: 49.9929, lng: 8.2473 },
  { match: /\bwiesbaden\b/i, lat: 50.0782, lng: 8.2398 },
  { match: /\bpotsdam\b/i, lat: 52.3906, lng: 13.0645 },
  { match: /\brostock\b/i, lat: 54.0924, lng: 12.0991 },
  // Netherlands
  { match: /\bamsterdam\b/i, lat: 52.3676, lng: 4.9041 },
  { match: /\brotterdam\b/i, lat: 51.9244, lng: 4.4777 },
  { match: /\butrecht\b/i, lat: 52.0907, lng: 5.1214 },
  { match: /\beindhoven\b/i, lat: 51.4416, lng: 5.4697 },
  { match: /\b(den haag|the hague)\b/i, lat: 52.0705, lng: 4.3007 },
  { match: /\btilburg\b/i, lat: 51.5555, lng: 5.0913 },
  { match: /\bgroningen\b/i, lat: 53.2194, lng: 6.5665 },
  { match: /\bbreda\b/i, lat: 51.5719, lng: 4.7683 },
  { match: /\bnijmegen\b/i, lat: 51.8126, lng: 5.8372 },
  { match: /\benschede\b/i, lat: 52.2215, lng: 6.8937 },
  { match: /\bhaarlem\b/i, lat: 52.3874, lng: 4.6462 },
  { match: /\barnhem\b/i, lat: 51.9851, lng: 5.8987 },
  { match: /\bzwolle\b/i, lat: 52.5168, lng: 6.083 },
  { match: /\bmaastricht\b/i, lat: 50.8514, lng: 5.691 },
  { match: /\bleiden\b/i, lat: 52.1601, lng: 4.497 },
  { match: /\bvenlo\b/i, lat: 51.3704, lng: 6.1724 },
  { match: /\bdelft\b/i, lat: 52.0116, lng: 4.3571 },
  // Sweden
  { match: /\bstockholm\b/i, lat: 59.3293, lng: 18.0686 },
  { match: /\b(göteborg|gothenburg|goteborg)\b/i, lat: 57.7089, lng: 11.9746 },
  { match: /\b(malmö|malmo)\b/i, lat: 55.605, lng: 13.0038 },
  { match: /\buppsala\b/i, lat: 59.8586, lng: 17.6389 },
  { match: /\b(västerås|vasteras)\b/i, lat: 59.6099, lng: 16.5448 },
  { match: /\b(örebro|orebro)\b/i, lat: 59.2753, lng: 15.2134 },
  { match: /\blinköping\b/i, lat: 58.4108, lng: 15.6214 },
  { match: /\bhelsingborg\b/i, lat: 56.0465, lng: 12.6945 },
  { match: /\b(jönköping|jonkoping)\b/i, lat: 57.7826, lng: 14.1618 },
  { match: /\bnorrköping\b/i, lat: 58.5877, lng: 16.1924 },
  { match: /\bumeå\b/i, lat: 63.8258, lng: 20.263 },
  { match: /\blund\b/i, lat: 55.7047, lng: 13.191 },
  // Norway
  { match: /\boslo\b/i, lat: 59.9139, lng: 10.7522 },
  { match: /\bbergen\b/i, lat: 60.3913, lng: 5.3221 },
  { match: /\btrondheim\b/i, lat: 63.4305, lng: 10.3951 },
  { match: /\bstavanger\b/i, lat: 58.97, lng: 5.7331 },
  { match: /\bdrammen\b/i, lat: 59.7441, lng: 10.2045 },
  { match: /\bkristiansand\b/i, lat: 58.1599, lng: 8.0182 },
  { match: /\btromsø\b/i, lat: 69.6492, lng: 18.9553 },
  { match: /\bfredrikstad\b/i, lat: 59.2181, lng: 10.9298 },
  { match: /\bsandnes\b/i, lat: 58.8524, lng: 5.7352 },
  { match: /\bålesund\b/i, lat: 62.4722, lng: 6.1495 },
  // France (for global user-posted temp work pins)
  { match: /\bparis\b/i, lat: 48.8566, lng: 2.3522 },
  { match: /\blyon\b/i, lat: 45.764, lng: 4.8357 },
  { match: /\bmarseille\b/i, lat: 43.2965, lng: 5.3698 },
  { match: /\btoulouse\b/i, lat: 43.6047, lng: 1.4442 },
  { match: /\bnice\b/i, lat: 43.7102, lng: 7.262 },
  { match: /\bnantes\b/i, lat: 47.2184, lng: -1.5536 },
  { match: /\bstrasbourg\b/i, lat: 48.5734, lng: 7.7521 },
  { match: /\bbordeaux\b/i, lat: 44.8378, lng: -0.5792 },
  { match: /\blille\b/i, lat: 50.6292, lng: 3.0573 },
  { match: /\brennes\b/i, lat: 48.1173, lng: -1.6778 },
];

interface GeocodeCacheEntry {
  lat: number;
  lng: number;
  cachedAt: number;
}

function readGeocodeCache(): Record<string, GeocodeCacheEntry> {
  try {
    if (fs.existsSync(GEOCODE_CACHE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(GEOCODE_CACHE_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed as Record<string, GeocodeCacheEntry>;
    }
  } catch {
    // Ignore corrupt geocode cache
  }
  return {};
}

function writeGeocodeCache(cache: Record<string, GeocodeCacheEntry>): void {
  try {
    if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });
    fs.writeFileSync(GEOCODE_CACHE_FILE, JSON.stringify(cache, null, 2), 'utf8');
  } catch {
    // Ignore write failure
  }
}

export async function geocodeLocationServerSide(
  locationQuery: string,
  countryCode: AbroadCountryCode | 'FR'
): Promise<{ lat: number; lng: number; coord_source: 'GEOCODED' | 'COUNTRY_CENTER' }> {
  const cleanQuery = `${locationQuery.trim()}, ${countryCode}`.slice(0, 120);
  const cacheKey = cleanQuery.toLowerCase();
  const now = Date.now();
  const geoCache = readGeocodeCache();
  const cached = geoCache[cacheKey];
  if (cached && now - cached.cachedAt < GEOCODE_TTL_MS && Number.isFinite(cached.lat) && Number.isFinite(cached.lng)) {
    return { lat: cached.lat, lng: cached.lng, coord_source: 'GEOCODED' };
  }

  // Prefer city centroid dictionary first (zero API cost & zero emission)
  const matchedCity = KNOWN_CITY_COORDS.find((entry) => entry.match.test(locationQuery));
  if (matchedCity) {
    return { lat: matchedCity.lat, lng: matchedCity.lng, coord_source: 'GEOCODED' };
  }

  // Optional live Google Geocoding REST API call only when a server key is configured
  const serverApiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (serverApiKey && locationQuery.trim().length >= 2) {
    try {
      const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
      url.searchParams.set('address', locationQuery.trim());
      url.searchParams.set('components', `country:${countryCode}`);
      url.searchParams.set('key', serverApiKey);
      const res = await fetch(url.toString(), { signal: AbortSignal.timeout(6000) });
      if (res.ok) {
        const json = (await res.json()) as {
          status?: string;
          results?: Array<{ geometry?: { location?: { lat?: number; lng?: number } } }>;
        };
        const loc = json.results?.[0]?.geometry?.location;
        if (json.status === 'OK' && typeof loc?.lat === 'number' && typeof loc?.lng === 'number') {
          geoCache[cacheKey] = { lat: loc.lat, lng: loc.lng, cachedAt: now };
          writeGeocodeCache(geoCache);
          return { lat: loc.lat, lng: loc.lng, coord_source: 'GEOCODED' };
        }
      }
    } catch {
      // Fall back to country centroid
    }
  }

  const fallback = COUNTRY_DEFAULT_COORDS[countryCode];
  return { lat: fallback.lat, lng: fallback.lng, coord_source: 'COUNTRY_CENTER' };
}

interface AbroadSyncCache {
  offers: NormalizedAbroadOffer[];
  report: AbroadMorningReport | null;
  lastScheduledDate: string | null;
  addedTodayByDate: Record<string, string[]>;
  deactivatedTodayByDate: Record<string, string[]>;
}

interface RawCandidate {
  id: string;
  title: string;
  country_code: string;
  location: string;
  salary_raw: string;
  currency: AbroadCurrency;
  source_label: string;
  source_url: string;
  expires_at?: string;
  employer?: string;
  upstream_inactive?: boolean;
  published_ms?: number;
  lat?: number;
  lng?: number;
  coord_source?: 'UPSTREAM' | 'GEOCODED' | 'COUNTRY_CENTER';
}

function getWarsawDateAndHour(now = new Date()): { date: string; hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Warsaw',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  const date = `${map.year}-${map.month}-${map.day}`;
  const hour = Number(map.hour === '24' ? '0' : map.hour);
  const minute = Number(map.minute || '0');
  return { date, hour, minute };
}

function readCache(): AbroadSyncCache {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const raw = fs.readFileSync(CACHE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<AbroadSyncCache>;
      return {
        offers: Array.isArray(parsed.offers) ? parsed.offers : [],
        report: parsed.report ?? null,
        lastScheduledDate: parsed.lastScheduledDate ?? null,
        addedTodayByDate: parsed.addedTodayByDate ?? {},
        deactivatedTodayByDate: parsed.deactivatedTodayByDate ?? {},
      };
    }
  } catch {
    // Ignore corrupted cache and rebuild cleanly
  }
  return {
    offers: [],
    report: null,
    lastScheduledDate: null,
    addedTodayByDate: {},
    deactivatedTodayByDate: {},
  };
}

function writeCache(cache: AbroadSyncCache): void {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2), 'utf8');
}

function stripHtml(input: string): string {
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractSalarySnippet(text: string, currency: AbroadCurrency): string | null {
  const clean = stripHtml(text);
  if (!clean) return null;

  if (currency === 'EUR') {
    const eurMatch =
      clean.match(/(?:€\s?\d[\d.,\s]*(?:[-–]\s*€?\s?\d[\d.,\s]*)?(?:\s?(?:k|K|\/\s?(?:h|hr|hour|month|Monat|Jahr|jaar|uur|maand)))?)/i) ||
      clean.match(/(?:\d[\d.,\s]{1,10}(?:[-–]\s*\d[\d.,\s]{1,10})?\s?(?:EUR|€)(?:\s?\/\s?(?:h|hr|Std|Monat|uur|maand))?)/i);
    if (eurMatch && /\d/.test(eurMatch[0])) {
      return eurMatch[0].trim().slice(0, 60);
    }
  } else if (currency === 'SEK') {
    const sekMatch = clean.match(
      /(?:\d[\d\s.,]{1,10}(?:[-–]\s*\d[\d\s.,]{1,10})?\s?(?:SEK|kr)(?:\s?\/\s?(?:tim|h|mån|månad))?)/i
    );
    if (sekMatch && /\d/.test(sekMatch[0])) {
      return sekMatch[0].trim().slice(0, 60);
    }
  } else if (currency === 'NOK') {
    const nokMatch = clean.match(
      /(?:(?:NOK|kr)\s?\d[\d\s.,]{1,10}(?:[-–]\s*\d[\d\s.,]{1,10})?|\d[\d\s.,]{1,10}(?:[-–]\s*\d[\d\s.,]{1,10})?\s?(?:NOK|kr)(?:\s?\/\s?(?:t|time|år|mnd))?)/i
    );
    if (nokMatch && /\d/.test(nokMatch[0])) {
      return nokMatch[0].trim().slice(0, 60);
    }
  }
  return null;
}

async function fetchSwedenOffers(): Promise<{
  candidates: RawCandidate[];
  skipped: number;
  sourceName: string;
}> {
  const sourceName = 'Arbetsförmedlingen Platsbanken (SE)';
  const urls = [
    'https://jobsearch.api.jobtechdev.se/search?q=lager+bygg+mont%C3%B6r+elektriker+chauff%C3%B6r&limit=20',
    'https://jobsearch.api.jobtechdev.se/search?limit=25',
  ];
  const seen = new Set<string>();
  const candidates: RawCandidate[] = [];
  let skipped = 0;

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: { Accept: 'application/json', 'User-Agent': 'MTCWorkSync/1.0' },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as { hits?: Array<Record<string, unknown>> };
      const hits = Array.isArray(json.hits) ? json.hits : [];
      for (const hit of hits) {
        const hitId = String(hit.id || '');
        if (!hitId || seen.has(hitId)) continue;
        seen.add(hitId);

        const addr = (hit.workplace_address || {}) as Record<string, unknown>;
        const countryCodeRaw = String(addr.country_code || '199');
        const countryText = String(addr.country || 'Sverige');
        const city = String(addr.municipality || addr.city || addr.region || 'Szwecja').trim();
        const region = String(addr.region || '').trim();
        const location = region && !city.toLowerCase().includes(region.toLowerCase()) ? `${city}, ${region}` : city;

        // Platsbanken country code '199' or 'SE' = Sweden; skip jobs abroad outside SE
        const isSweden =
          countryCodeRaw === '199' ||
          countryCodeRaw.toUpperCase() === 'SE' ||
          /sverige|sweden/i.test(countryText);

        if (!isSweden) {
          skipped += 1;
          continue;
        }

        const descObj = (hit.description || {}) as Record<string, unknown>;
        const salaryTypeObj = (hit.salary_type || {}) as Record<string, unknown>;
        const salaryRaw =
          (typeof hit.salary_description === 'string' && hit.salary_description.trim()) ||
          extractSalarySnippet(String(descObj.text || ''), 'SEK') ||
          (typeof salaryTypeObj.label === 'string' && salaryTypeObj.label.trim()) ||
          'Wg umowy / taryfy (SEK)';

        const employerObj = (hit.employer || {}) as Record<string, unknown>;
        const deadline = typeof hit.application_deadline === 'string' ? hit.application_deadline : undefined;
        const removed = Boolean(hit.removed);

        const rawCoords = addr.coordinates;
        let lat: number | undefined;
        let lng: number | undefined;
        if (Array.isArray(rawCoords) && rawCoords.length === 2) {
          const maybeLng = Number(rawCoords[0]);
          const maybeLat = Number(rawCoords[1]);
          if (Number.isFinite(maybeLat) && Number.isFinite(maybeLng) && maybeLat >= 54 && maybeLat <= 70 && maybeLng >= 10 && maybeLng <= 25) {
            lat = maybeLat;
            lng = maybeLng;
          }
        }

        candidates.push({
          id: `se_${hitId}`,
          title: String(hit.headline || '').trim(),
          country_code: 'SE',
          location: location || 'Szwecja',
          salary_raw: salaryRaw.slice(0, 80),
          currency: 'SEK',
          source_label: 'Arbetsförmedlingen Platsbanken',
          source_url: String(hit.webpage_url || `https://arbetsformedlingen.se/platsbanken/annonser/${hitId}`),
          expires_at: deadline,
          employer: typeof employerObj.name === 'string' ? employerObj.name.trim() : undefined,
          upstream_inactive: removed,
          lat,
          lng,
          coord_source: lat !== undefined && lng !== undefined ? 'UPSTREAM' : undefined,
        });
      }
    } catch {
      // Keep resilience if one query fails
    }
  }

  return { candidates, skipped, sourceName };
}

async function fetchNorwayOffers(): Promise<{
  candidates: RawCandidate[];
  skipped: number;
  sourceName: string;
}> {
  const sourceName = 'NAV Arbeidsplassen (NO)';
  const urls = [
    'https://arbeidsplassen.nav.no/stillinger/api/search?q=lager+OR+bygg+OR+mont%C3%B8r+OR+sj%C3%A5f%C3%B8r&size=20',
    'https://arbeidsplassen.nav.no/stillinger/api/search?size=25',
  ];
  const seen = new Set<string>();
  const candidates: RawCandidate[] = [];
  let skipped = 0;

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: { Accept: 'application/json', 'User-Agent': 'MTCWorkSync/1.0' },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as {
        hits?: { hits?: Array<{ _id?: string; _source?: Record<string, unknown> }> };
      };
      const hits = json.hits?.hits ?? [];
      for (const item of hits) {
        const id = String(item._id || '');
        const src = item._source || {};
        if (!id || seen.has(id)) continue;
        seen.add(id);

        const locList = Array.isArray(src.locationList) ? (src.locationList as Array<Record<string, unknown>>) : [];
        const firstLoc = locList[0] || {};
        const countryRaw = String(firstLoc.country || 'NORGE').trim();
        if (!/^(norge|norway|no)$/i.test(countryRaw)) {
          skipped += 1;
          continue;
        }

        const city = String(firstLoc.city || firstLoc.municipal || '').trim();
        const county = String(firstLoc.county || '').trim();
        const location =
          city && county && city.toLowerCase() !== county.toLowerCase()
            ? `${city}, ${county}`
            : city || county || 'Norwegia';

        const props = (src.properties || {}) as Record<string, unknown>;
        const adText = String(props.adtext || '');
        const salaryRaw =
          extractSalarySnippet(`${String(src.title || '')} ${adText}`, 'NOK') ||
          'Wg stawki norweskiej (NOK)';

        const employerObj = (src.employer || {}) as Record<string, unknown>;
        const statusStr = String(src.status || 'ACTIVE').toUpperCase();
        const expiresAt = typeof src.expires === 'string' ? src.expires : undefined;

        candidates.push({
          id: `no_${id}`,
          title: String(src.title || '').trim(),
          country_code: 'NO',
          location,
          salary_raw: salaryRaw.slice(0, 80),
          currency: 'NOK',
          source_label: 'NAV Arbeidsplassen',
          source_url: `https://arbeidsplassen.nav.no/stillinger/stilling/${id}`,
          expires_at: expiresAt,
          employer: typeof employerObj.name === 'string' ? employerObj.name.trim() : undefined,
          upstream_inactive: statusStr !== 'ACTIVE',
        });
      }
    } catch {
      // Keep resilience
    }
  }

  return { candidates, skipped, sourceName };
}

async function fetchGermanyAndNetherlandsOffers(): Promise<{
  candidates: RawCandidate[];
  skipped: number;
  sources: string[];
}> {
  const candidates: RawCandidate[] = [];
  let skipped = 0;
  const seenUrls = new Set<string>();
  const sources = ['Arbeitnow DE & NL', 'Jobicy NL'];

  // 1. Arbeitnow public feed (pages 1..3) -> extract strictly DE and NL
  for (let page = 1; page <= 3; page++) {
    try {
      const res = await fetch(`https://www.arbeitnow.com/api/job-board-api?page=${page}`, {
        headers: { Accept: 'application/json', 'User-Agent': 'MTCWorkSync/1.0' },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as { data?: Array<Record<string, unknown>> };
      const rows = Array.isArray(json.data) ? json.data : [];
      for (const row of rows) {
        const url = String(row.url || '').trim();
        const slug = String(row.slug || '').trim();
        const title = String(row.title || '').trim();
        const location = String(row.location || '').trim();
        const description = String(row.description || '');
        const company = String(row.company_name || '').trim();
        const createdAtSec = Number(row.created_at || 0);
        const publishedMs = createdAtSec > 0 ? createdAtSec * 1000 : Date.now();

        if (!url || !title || seenUrls.has(url)) continue;
        seenUrls.add(url);

        if (DOMESTIC_OR_LOCAL_BLOCKLIST.test(`${title} ${location} ${company}`)) {
          skipped += 1;
          continue;
        }

        const isNl =
          url.includes('arbeitnow.nl/') ||
          NL_LOCATION_PATTERNS.test(location);
        const isDe =
          !isNl &&
          (DE_LOCATION_PATTERNS.test(location) ||
            (url.includes('arbeitnow.com/') && /\b(m\/w\/d|w\/m\/d|f\/m\/d)\b/i.test(title) && !/remote|usa|uk|spain|france|italy|austria|swiss/i.test(location)));

        if (!isNl && !isDe) {
          skipped += 1;
          continue;
        }

        const countryCode: AbroadCountryCode = isNl ? 'NL' : 'DE';
        const salaryRaw =
          extractSalarySnippet(description, 'EUR') ||
          'Stawka wg oferty (EUR)';

        candidates.push({
          id: `${countryCode.toLowerCase()}_${slug.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 96)}`,
          title,
          country_code: countryCode,
          location: location || (countryCode === 'NL' ? 'Holandia' : 'Niemcy'),
          salary_raw: salaryRaw.slice(0, 80),
          currency: 'EUR',
          source_label: countryCode === 'NL' ? 'Arbeitnow NL' : 'Arbeitnow DE',
          source_url: url,
          employer: company || undefined,
          published_ms: publishedMs,
        });
      }
    } catch {
      // Keep resilience
    }
  }

  // 2. Jobicy NL feed for additional Netherlands offers
  try {
    const res = await fetch('https://jobicy.com/api/v2/remote-jobs?count=15&geo=netherlands', {
      headers: { Accept: 'application/json', 'User-Agent': 'MTCWorkSync/1.0' },
      signal: AbortSignal.timeout(12000),
    });
    if (res.ok) {
      const json = (await res.json()) as { jobs?: Array<Record<string, unknown>> };
      const rows = Array.isArray(json.jobs) ? json.jobs : [];
      for (const row of rows) {
        const url = String(row.url || '').trim();
        const title = String(row.jobTitle || '').trim();
        const geo = String(row.jobGeo || '').trim();
        const company = String(row.companyName || '').trim();
        const idNum = String(row.id || '');
        if (!url || !title || seenUrls.has(url)) continue;
        seenUrls.add(url);

        if (!/netherlands|nederland/i.test(geo) || DOMESTIC_OR_LOCAL_BLOCKLIST.test(`${title} ${geo}`)) {
          skipped += 1;
          continue;
        }

        const salMin = Number(row.salaryMin || 0);
        const salMax = Number(row.salaryMax || 0);
        const salCurr = String(row.salaryCurrency || '').toUpperCase();
        const salPeriod = String(row.salaryPeriod || 'yearly');
        let salaryRaw = 'Stawka wg oferty (EUR)';
        if (salCurr === 'EUR' && (salMin > 0 || salMax > 0)) {
          salaryRaw =
            salMin > 0 && salMax > 0
              ? `${salMin}–${salMax} EUR/${salPeriod === 'yearly' ? 'rok' : salPeriod}`
              : `${salMin || salMax} EUR`;
        }

        candidates.push({
          id: `nl_jobicy_${idNum || Math.random().toString(36).slice(2, 8)}`,
          title: stripHtml(title),
          country_code: 'NL',
          location: 'Holandia (Netherlands)',
          salary_raw: salaryRaw.slice(0, 80),
          currency: 'EUR',
          source_label: 'Jobicy NL',
          source_url: url,
          employer: company || undefined,
          published_ms: typeof row.pubDate === 'string' ? Date.parse(row.pubDate) : Date.now(),
        });
      }
    }
  } catch {
    // Keep resilience
  }

  return { candidates, skipped, sources };
}

export function resolveCoordsSync(
  location: string,
  countryCode: AbroadCountryCode,
  upstreamLat?: number,
  upstreamLng?: number
): { lat: number; lng: number; coord_source: 'UPSTREAM' | 'GEOCODED' | 'COUNTRY_CENTER' } {
  if (typeof upstreamLat === 'number' && typeof upstreamLng === 'number' && Number.isFinite(upstreamLat) && Number.isFinite(upstreamLng)) {
    return { lat: upstreamLat, lng: upstreamLng, coord_source: 'UPSTREAM' };
  }
  const matched = KNOWN_CITY_COORDS.find((entry) => entry.match.test(location));
  if (matched) {
    return { lat: matched.lat, lng: matched.lng, coord_source: 'GEOCODED' };
  }
  const geoCache = readGeocodeCache();
  const cached = geoCache[`${location.trim()}, ${countryCode}`.slice(0, 120).toLowerCase()];
  if (cached && Date.now() - cached.cachedAt < GEOCODE_TTL_MS && Number.isFinite(cached.lat) && Number.isFinite(cached.lng)) {
    return { lat: cached.lat, lng: cached.lng, coord_source: 'GEOCODED' };
  }
  const fallback = COUNTRY_DEFAULT_COORDS[countryCode];
  return { lat: fallback.lat, lng: fallback.lng, coord_source: 'COUNTRY_CENTER' };
}

export function getAbroadSnapshot(): {
  offers: NormalizedAbroadOffer[];
  report: AbroadMorningReport | null;
  schedule_label: string;
} {
  const cache = readCache();
  const activeOffers = cache.offers
    .filter((o) => o.is_active)
    .map((o) => {
      if (typeof o.lat === 'number' && typeof o.lng === 'number') return o;
      const resolved = resolveCoordsSync(o.location, o.country_code);
      return { ...o, lat: resolved.lat, lng: resolved.lng, coord_source: resolved.coord_source };
    });
  return {
    offers: activeOffers,
    report: cache.report,
    schedule_label: SCHEDULE_LABEL,
  };
}

let activeSyncPromise: Promise<{
  offers: NormalizedAbroadOffer[];
  report: AbroadMorningReport;
}> | null = null;

export async function runAbroadSync(
  trigger: 'SCHEDULED_07_00' | 'MANUAL' | 'BOOT' = 'MANUAL'
): Promise<{
  offers: NormalizedAbroadOffer[];
  report: AbroadMorningReport;
}> {
  if (activeSyncPromise) {
    return activeSyncPromise;
  }

  activeSyncPromise = (async () => {
    const now = new Date();
    const nowMs = now.getTime();
    const updatedAtIso = now.toISOString();
    const { date: warsawDate } = getWarsawDateAndHour(now);
    const cache = readCache();

    const [seRes, noRes, deNlRes] = await Promise.all([
      fetchSwedenOffers(),
      fetchNorwayOffers(),
      fetchGermanyAndNetherlandsOffers(),
    ]);

    const allCandidates = [...deNlRes.candidates, ...seRes.candidates, ...noRes.candidates];
    let skippedDomesticOrLocal = seRes.skipped + noRes.skipped + deNlRes.skipped;

    // Limit stale postings older than 45 days
    const maxAgeMs = 45 * 24 * 60 * 60 * 1000;
    const freshActiveMap = new Map<string, NormalizedAbroadOffer>();
    let expiredFilteredCount = 0;

    for (const cand of allCandidates) {
      if (!ALLOWED_COUNTRIES.has(cand.country_code as AbroadCountryCode)) {
        skippedDomesticOrLocal += 1;
        continue;
      }
      if (DOMESTIC_OR_LOCAL_BLOCKLIST.test(`${cand.title} ${cand.location} ${cand.source_label}`)) {
        skippedDomesticOrLocal += 1;
        continue;
      }
      if (!cand.source_url.startsWith('http')) {
        continue;
      }

      const expiresMs = cand.expires_at ? Date.parse(cand.expires_at) : NaN;
      const isExpired = Number.isFinite(expiresMs) && expiresMs <= nowMs;
      const isTooOld =
        typeof cand.published_ms === 'number' &&
        Number.isFinite(cand.published_ms) &&
        nowMs - cand.published_ms > maxAgeMs;

      if (cand.upstream_inactive || isExpired || isTooOld) {
        expiredFilteredCount += 1;
        continue;
      }

      // Cap per country to keep board fast, balanced, and clean (up to 35 per country)
      const countryCode = cand.country_code as AbroadCountryCode;
      const currentCountryCount = Array.from(freshActiveMap.values()).filter(
        (o) => o.country_code === countryCode
      ).length;
      if (currentCountryCount >= 35) continue;

      const resolved = resolveCoordsSync(cand.location, countryCode, cand.lat, cand.lng);

      freshActiveMap.set(cand.id, {
        id: cand.id,
        title: cand.title.slice(0, 140),
        country_code: countryCode,
        location: cand.location.slice(0, 80),
        salary_raw: cand.salary_raw.slice(0, 80),
        currency: cand.currency,
        source_label: cand.source_label.slice(0, 80),
        source_url: cand.source_url,
        updated_at: updatedAtIso,
        is_active: true,
        expires_at: cand.expires_at,
        employer: cand.employer?.slice(0, 80),
        lat: resolved.lat,
        lng: resolved.lng,
        coord_source: resolved.coord_source,
      });
    }

    const previousById = new Map(cache.offers.map((o) => [o.id, o]));
    const addedSetToday = new Set(cache.addedTodayByDate[warsawDate] ?? []);
    const deactivatedSetToday = new Set(cache.deactivatedTodayByDate[warsawDate] ?? []);

    // Any new offer ID not previously active in cache counts as added today
    for (const [id] of freshActiveMap) {
      const prev = previousById.get(id);
      if (!prev || !prev.is_active) {
        addedSetToday.add(id);
      }
    }

    // Any previously active offer missing or expired now becomes is_active: false
    const deactivatedRecords: NormalizedAbroadOffer[] = [];
    for (const prev of cache.offers) {
      if (!freshActiveMap.has(prev.id)) {
        if (prev.is_active) {
          deactivatedSetToday.add(prev.id);
        }
        deactivatedRecords.push({
          ...prev,
          is_active: false,
          updated_at: updatedAtIso,
        });
      }
    }

    const activeOffers = Array.from(freshActiveMap.values());
    const activeByCountry: Record<AbroadCountryCode, number> = {
      DE: activeOffers.filter((o) => o.country_code === 'DE').length,
      NL: activeOffers.filter((o) => o.country_code === 'NL').length,
      SE: activeOffers.filter((o) => o.country_code === 'SE').length,
      NO: activeOffers.filter((o) => o.country_code === 'NO').length,
    };

    const report: AbroadMorningReport = {
      id: `report_${warsawDate}`,
      sync_mode: 'FOREIGN_ONLY_DE_NL_SE_NO',
      schedule_label: SCHEDULE_LABEL,
      warsaw_date: warsawDate,
      updated_at: updatedAtIso,
      active_by_country: activeByCountry,
      total_active: activeOffers.length,
      added_today: addedSetToday.size,
      deactivated_or_removed: deactivatedSetToday.size + expiredFilteredCount,
      skipped_domestic_or_local: skippedDomesticOrLocal,
      sources_checked: [...deNlRes.sources, seRes.sourceName, noRes.sourceName],
    };

    const nextCache: AbroadSyncCache = {
      offers: [...activeOffers, ...deactivatedRecords.slice(0, 80)],
      report,
      lastScheduledDate:
        trigger === 'SCHEDULED_07_00' ? warsawDate : cache.lastScheduledDate || warsawDate,
      addedTodayByDate: { [warsawDate]: Array.from(addedSetToday) },
      deactivatedTodayByDate: { [warsawDate]: Array.from(deactivatedSetToday) },
    };

    writeCache(nextCache);

    return {
      offers: activeOffers,
      report,
    };
  })().finally(() => {
    activeSyncPromise = null;
  });

  return activeSyncPromise;
}

export async function ensureInitialAbroadSync(): Promise<{
  offers: NormalizedAbroadOffer[];
  report: AbroadMorningReport;
}> {
  const { offers, report } = getAbroadSnapshot();
  const { date: todayWarsaw } = getWarsawDateAndHour();
  if (offers.length > 0 && report && report.warsaw_date === todayWarsaw) {
    return { offers, report };
  }
  return runAbroadSync('BOOT');
}

export function startDailySevenAmScheduler(): () => void {
  const checkSchedule = async () => {
    try {
      const { date, hour } = getWarsawDateAndHour();
      const cache = readCache();
      if (hour >= 7 && cache.lastScheduledDate !== date) {
        await runAbroadSync('SCHEDULED_07_00');
      }
    } catch {
      // Non-fatal background scheduler error
    }
  };

  void ensureInitialAbroadSync();
  const timer = setInterval(() => {
    void checkSchedule();
  }, 60_000);

  return () => clearInterval(timer);
}
