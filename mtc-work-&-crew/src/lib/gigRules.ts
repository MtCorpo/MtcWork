export type GigMode = 'ONE_TIME' | 'SHIFT_8H' | 'NIGHT_SHIFT' | 'WEEKLY_ONCE';

export const GIG_MODE_META: Record<
  GigMode,
  { id: GigMode; label: string; shortLabel: string; defaultHours: string; defaultStart: string; defaultEnd: string; shiftMode: 'DAY' | 'NIGHT' | 'FLEX' }
> = {
  ONE_TIME: {
    id: 'ONE_TIME',
    label: 'Jednorazowe (np. płot, piwnica, pomoc)',
    shortLabel: 'Jednorazowe',
    defaultHours: '4–6 h',
    defaultStart: '10:00',
    defaultEnd: '15:00',
    shiftMode: 'FLEX',
  },
  SHIFT_8H: {
    id: 'SHIFT_8H',
    label: 'Czas określony — 8 godzin',
    shortLabel: '8 godzin',
    defaultHours: '8 h',
    defaultStart: '08:00',
    defaultEnd: '16:00',
    shiftMode: 'DAY',
  },
  NIGHT_SHIFT: {
    id: 'NIGHT_SHIFT',
    label: 'Zmiana nocna (1 noc)',
    shortLabel: 'Zmiana nocna',
    defaultHours: '8 h (noc)',
    defaultStart: '22:00',
    defaultEnd: '06:00',
    shiftMode: 'NIGHT',
  },
  WEEKLY_ONCE: {
    id: 'WEEKLY_ONCE',
    label: 'Raz w tygodniu (stały krótki dzień)',
    shortLabel: 'Raz w tygodniu',
    defaultHours: '4–8 h / tydz.',
    defaultStart: '09:00',
    defaultEnd: '13:00',
    shiftMode: 'FLEX',
  },
};

// Strictly rejects international staffing agencies, factories, multi-week contracts & recruitment boards
const BLOCKED_AGENCY_AND_FACTORY_PATTERNS: RegExp[] = [
  /\bagencj[aęiy]\b/i,
  /\bbiur[oa]\s+pracy\b/i,
  /\bpośredni[ck]/i,
  /\bposredni[ck]/i,
  /\brekrutacj/i,
  /\bfabryk[aęiy]/i,
  /\btaśm[aęy]\s+produkc/i,
  /\btasm[aey]\s+produkc/i,
  /\bprodukcj[ai]\s+na\s+(całe|cale|dług|dlug|stałe|stale)/i,
  /\bna\s+(całe|cale)\s+tygodnie\b/i,
  /\bdługoterminow/i,
  /\bdlugoterminow/i,
  /\bwyjazd\s+zarobkow/i,
  /\brelokacj/i,
  /\bdelegowan/i,
  /\bcontract\s+work\b/i,
  /\bstaffing\s+agency\b/i,
  /\btemp\s+agency\b/i,
  /\bzeitarbeit\b/i,
  /\buitzendbureau\b/i,
  /\bbemanning\b/i,
  /\binterim\b/i,
  /\bmanpower\b/i,
  /\brandstad\b/i,
  /\badecco\b/i,
  /\botto\s+work/i,
  /\bpraca\s+za\s+granic/i,
  /\bpraca\s+w\s+fabryce\b/i,
];

export function checkDirectMicroGigAllowed(text: string): {
  allowed: boolean;
  reason?: string;
} {
  const normalized = String(text || '').trim();
  if (!normalized) return { allowed: true };
  for (const pattern of BLOCKED_AGENCY_AND_FACTORY_PATTERNS) {
    if (pattern.test(normalized)) {
      return {
        allowed: false,
        reason:
          'Odrzucono: platforma obsługuje wyłącznie bezpośrednie, krótkie zlecenia i zmiany (jednorazowo, 8 h, nocna, raz w tygodniu) — bez biur pracy, agencji i fabryk na całe tygodnie.',
      };
    }
  }
  return { allowed: true };
}
