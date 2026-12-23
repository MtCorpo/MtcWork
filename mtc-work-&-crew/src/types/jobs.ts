import type { GigMode } from '../lib/gigRules';

export type AnnouncementModule = 'DAM_PRACE' | 'SZUKAM_ZAJECIA';
export type BottomTab = 'MAP_JOBS' | 'POST_AD' | 'PUP' | 'LEGAL_SHIELD' | 'PROFILE' | 'MTC_OS';
export type AppLanguage = 'pl' | 'en' | 'de' | 'fr' | 'nl' | 'se' | 'no';

export type JobStatus = 'OPEN' | 'ACCEPTED' | 'FROZEN' | 'COMPLETED';

export type SocialAuthProviderId = 'google' | 'microsoft' | 'facebook' | 'apple' | 'twitter';

export const ADMIN_EMAIL = 'mtcgrupa@hotmail.com';
export const ADMIN_EMAILS = ['mtcgrupa@hotmail.com', 'rec.global2@gmail.com'];

export interface DamPraceProfileData {
  companyOrName: string;
  bio: string;
  defaultCity: string;
  preferredContact: string;
}

export interface SzukamPracyProfileData {
  headline: string;
  skillsText: string;
  hourlyRatePln: number;
  availability: string;
  bio: string;
  availableNow: boolean;
}

export interface UserProfileDoc {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  phone: string;
  city: string;
  activeRole: AnnouncementModule;
  providerId: string;
  damPrace: DamPraceProfileData;
  szukamPracy: SzukamPracyProfileData;
}

export interface CourierPresence {
  uid: string;
  displayName: string;
  city: string;
  lat: number;
  lng: number;
  expiresAtMs: number;
}

export interface PublicProfileSummary {
  uid: string;
  displayName: string;
  photoURL: string;
  city: string;
  activeRole: AnnouncementModule;
  headline: string;
  hourlyRatePln: number;
  availableNow: boolean;
}

export interface JobItem {
  id: string;
  ownerUid?: string;
  assigneeUid?: string;
  moduleType: AnnouncementModule;
  title: string;
  city: string;
  voivodeship?: 'małopolskie' | 'śląskie';
  countryCode?: GlobalCountryCode;
  gigMode?: GigMode;
  workSchedule?: WorkScheduleInfo;
  settlementMode?: SettlementMode;
  distanceKm: number;
  tag: string;
  whenLabel: string;
  priceLabel: string;
  baseAmountPln: number;
  finalizedAmountPln?: number;
  blikSupportText: string;
  status: JobStatus;
  autoDeleteOnComplete?: boolean;
  frozenReason?: string;
  isUserPosted?: boolean;
  counterpartyName: string;
  counterpartyRole: 'Zleceniodawca' | 'Wykonawca';
  contactPhone?: string;
  pinX: string;
  pinY: string;
  pinBadge: string;
  pinColor: 'amber' | 'blue' | 'emerald';
  lat: number;
  lng: number;
}

export type ProposalStatus = 'PENDING' | 'ACCEPTED' | 'COUNTERED';

export interface ChatMessage {
  id: string;
  sender: 'ME' | 'PARTNER' | 'SYSTEM';
  senderName: string;
  senderUid?: string;
  text?: string;
  imageUrl?: string;
  imageCaption?: string;
  proposal?: {
    amountPln: number;
    note?: string;
    status: ProposalStatus;
  };
  timingProposal?: {
    timingLabel: string;
    note?: string;
    status: ProposalStatus;
  };
  timestamp: string;
}

export interface ChatThread {
  jobId: string;
  negotiationStatus: 'NEGOTIATING' | 'FINALIZED';
  agreedAmountPln?: number;
  timingStatus?: 'NEGOTIATING' | 'FINALIZED';
  agreedTimingLabel?: string;
  messages: ChatMessage[];
}

export type ReviewPartyRole = 'WORKER_TO_CLIENT' | 'CLIENT_TO_WORKER';

export interface ReviewItem {
  id: string;
  jobId: string;
  jobTitle: string;
  partyRole: ReviewPartyRole;
  authorUid?: string;
  authorName: string;
  targetName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export type NotificationType =
  | 'NEW_JOB'
  | 'JOB_ACCEPTED'
  | 'PRICE_PROPOSAL'
  | 'JOB_FROZEN'
  | 'JOB_COMPLETED_DELETED'
  | 'SYSTEM';

export interface JobNotificationItem {
  id: string;
  authorUid?: string;
  recipientUid: string;
  targetRole: AnnouncementModule | 'ALL';
  type: NotificationType;
  title: string;
  body: string;
  jobId?: string;
  city?: string;
  isRead: boolean;
  createdAt: string;
}

export type PaymentMethodType =
  | 'BLIK_PHONE'
  | 'BLIK_CODE'
  | 'BLIK_BANK'
  | 'BLIK_REVOLUT'
  | 'SMS_PREMIUM';

export interface PaymentEventItem {
  id: string;
  uid?: string;
  payerName: string;
  method: PaymentMethodType;
  providerLabel: string;
  amountPln: number;
  jobId?: string;
  jobTitle?: string;
  status: 'CONFIRMED' | 'PENDING_SMS';
  createdAt: string;
}

export interface JobCompletionRecord {
  id: string;
  jobId: string;
  jobTitle: string;
  moduleType: AnnouncementModule;
  amountPln: number;
  city: string;
  counterpartyName?: string;
  completedByUid?: string;
  autoDeleted: boolean;
  createdAt: string;
}

export type MtcOsAgentScope =
  | 'DAM_PRACE'
  | 'SZUKAM_ZAJECIA'
  | 'PLATNOSCI'
  | 'MODERACJA'
  | 'POWIADOMIENIA';

export interface MtcOsAgentItem {
  id: string;
  name: string;
  scope: MtcOsAgentScope;
  status: 'ACTIVE' | 'PAUSED';
  mode: 'AUTO' | 'SUPERVISED';
  tasksHandled: number;
  description: string;
}

export type AbroadCountryCode = 'DE' | 'NL' | 'SE' | 'NO';
export type GlobalCountryCode = 'PL' | 'FR' | AbroadCountryCode;
export type AbroadCurrency = 'EUR' | 'SEK' | 'NOK';

export type SettlementMode = 'DIRECT' | 'MTC_SUBACCOUNT';
export type PayoutMode = 'INSTANT' | 'WEEKLY';
export type CreatorSupportPreset = 'NONE' | '5_PLN' | '10_PLN' | 'CUSTOM';

export interface WorkScheduleInfo {
  dateLabel: string;
  startTime: string;
  endTime: string;
  hoursCount: number;
  shiftMode: 'DAY' | 'NIGHT' | 'FLEX';
  checkedInAt?: string;
  checkedOutAt?: string;
  actualMinutesWorked?: number;
}

export type SubAccountTxType =
  | 'TOP_UP'
  | 'JOB_PAYMENT_OUT'
  | 'JOB_EARNING_IN'
  | 'LIMIT_FEE'
  | 'CREATOR_TIP'
  | 'INSTANT_PAYOUT'
  | 'WEEKLY_PAYOUT'
  | 'DIRECT_SETTLEMENT_LOG';

export interface SubAccountTransaction {
  id: string;
  accountKey: string;
  type: SubAccountTxType;
  amountPln: number;
  direction: 'IN' | 'OUT' | 'INFO';
  label: string;
  jobId?: string;
  settlementMode?: SettlementMode;
  bankMasked?: string;
  createdAt: string;
}

export interface SubAccountWallet {
  accountKey: string;
  availableBalancePln: number;
  pendingWeeklyPln: number;
  totalEarnedPln: number;
  totalPaidOutPln: number;
  totalCreatorTipsPln: number;
  totalLimitFeesPln: number;
  bankName: string;
  linkedBankIbanMasked: string;
  payoutMode: PayoutMode;
  nextWeeklyPayoutDate: string;
  creatorSupportPreset: CreatorSupportPreset;
  customSupportPln: number;
  transactions: SubAccountTransaction[];
  updatedAt: string;
}

export interface NormalizedAbroadOffer {
  id: string;
  title: string;
  country_code: AbroadCountryCode;
  location: string;
  salary_raw: string;
  currency: AbroadCurrency;
  source_label: string;
  source_url: string;
  updated_at: string;
  is_active: boolean;
  expires_at?: string;
  employer?: string;
  lat?: number;
  lng?: number;
  coord_source?: 'UPSTREAM' | 'GEOCODED' | 'COUNTRY_CENTER';
}

export type MtcOsAppId = 'MTC_WORK' | 'MTC_CREW' | 'MTC_OS';

export interface MtcOsGatewayPolicy {
  freeLimitMode: 'FREE_LIMIT_NO_FEE' | 'REPLACE_TIPS_WITH_LIMIT';
  monthlyFreeTxLimit: number;
  monthlyFreeAmountPln: number;
  settlementFeePercent: number;
  updatedAt: string;
}

export interface MtcOsGatewayEntry {
  id: string;
  appId: MtcOsAppId;
  planId: string;
  paymentMethod: PaymentMethodType | 'PLAN_GATEWAY';
  amountPln: number;
  currency: 'PLN' | 'EUR' | 'SEK' | 'NOK';
  amountOriginal: number;
  monthKey: string; // YYYY-MM
  payerLabel: string;
  status: 'RECORDED' | 'PENDING_VERIFICATION';
  note?: string;
  createdAt: string;
}

export interface MtcOsMonthlyVerification {
  monthKey: string;
  status: 'DO_WERYFIKACJI' | 'ZWERYFIKOWANE';
  verifiedBy?: string;
  verifiedAt?: string;
  note?: string;
}

export interface MtcOsMonthlyStatement {
  monthKey: string;
  totalCount: number;
  grossSumPln: number;
  byApp: Record<MtcOsAppId, { count: number; sumPln: number }>;
  freeTxRemaining: number;
  freeAmountRemainingPln: number;
  billableTxCount: number;
  estimatedSettlementFeePln: number;
  verification: MtcOsMonthlyVerification;
}

export interface MtcOsLedgerSnapshot {
  policy: MtcOsGatewayPolicy;
  entries: MtcOsGatewayEntry[];
  verifications: Record<string, MtcOsMonthlyVerification>;
  statements: MtcOsMonthlyStatement[];
}

export const COUNTRY_CENTERS: Record<GlobalCountryCode, { lat: number; lng: number; zoom: number; flag: string; label: string }> = {
  PL: { lat: 52.0693, lng: 19.4803, zoom: 6, flag: 'PL', label: 'Polska' },
  DE: { lat: 51.1657, lng: 10.4515, zoom: 6, flag: 'DE', label: 'Niemcy' },
  FR: { lat: 46.2276, lng: 2.2137, zoom: 6, flag: 'FR', label: 'Francja' },
  NL: { lat: 52.1326, lng: 5.2913, zoom: 7, flag: 'NL', label: 'Holandia' },
  SE: { lat: 60.1282, lng: 18.6435, zoom: 5, flag: 'SE', label: 'Szwecja' },
  NO: { lat: 60.472, lng: 8.4689, zoom: 5, flag: 'NO', label: 'Norwegia' },
};

export type ListingPackageId = 'PACK_5' | 'PACK_20' | 'PRO_UNLIMITED';

export interface ListingPackageDef {
  id: ListingPackageId;
  code: string;
  extraCredits: number;
  unlimitedDays: number;
  pricePln: number;
  priceEur: number;
  popular?: boolean;
}

export const LISTING_PACKAGES: ListingPackageDef[] = [
  {
    id: 'PACK_5',
    code: '+5',
    extraCredits: 5,
    unlimitedDays: 0,
    pricePln: 19,
    priceEur: 4.5,
  },
  {
    id: 'PACK_20',
    code: '+20',
    extraCredits: 20,
    unlimitedDays: 0,
    pricePln: 49,
    priceEur: 11.5,
    popular: true,
  },
  {
    id: 'PRO_UNLIMITED',
    code: 'UNLIMITED',
    extraCredits: 0,
    unlimitedDays: 30,
    pricePln: 129,
    priceEur: 30,
  },
];

export interface QuotaPurchaseRecord {
  id: string;
  packageId: ListingPackageId;
  amountPln: number;
  currency: 'PLN' | 'EUR' | 'SEK' | 'NOK';
  creditsAdded: number;
  unlimitedDays: number;
  purchasedAt: string;
}

export interface PostingQuotaState {
  accountKey: string;
  monthKey: string;
  freeMonthlyLimit: number;
  usedThisMonth: number;
  extraCredits: number;
  unlimitedUntil: string | null;
  isUnlimitedActive: boolean;
  freeRemaining: number;
  totalRemaining: number; // -1 when unlimited
  recentPurchases: QuotaPurchaseRecord[];
}

export interface AbroadMorningReport {
  id: string;
  sync_mode: 'FOREIGN_ONLY_DE_NL_SE_NO';
  schedule_label: string;
  warsaw_date: string;
  updated_at: string;
  active_by_country: Record<AbroadCountryCode, number>;
  total_active: number;
  added_today: number;
  deactivated_or_removed: number;
  skipped_domestic_or_local: number;
  sources_checked: string[];
}

export const POLAND_VOIVODESHIPS = [
  'Dolnośląskie',
  'Kujawsko-Pomorskie',
  'Lubelskie',
  'Lubuskie',
  'Łódzkie',
  'Małopolskie',
  'Mazowieckie',
  'Opolskie',
  'Podkarpackie',
  'Podlaskie',
  'Pomorskie',
  'Śląskie',
  'Świętokrzyskie',
  'Warmińsko-Mazurskie',
  'Wielkopolskie',
  'Zachodniopomorskie',
] as const;

export type PolandVoivodeship = (typeof POLAND_VOIVODESHIPS)[number];

export interface PupMunicipalityEntry {
  code: string;
  name: string;
  kindCode: '1' | '2' | '3' | string;
}

export interface PupJobOffer {
  id: string;
  title: string;
  country_code: 'PL';
  voivodeship: PolandVoivodeship;
  municipality: string;
  municipality_code: string;
  office_name: string;
  salary_raw: string;
  currency: 'PLN';
  employment_type: string;
  source_label: string;
  source_url: string;
  is_active: boolean;
  updated_at: string;
  expires_at?: string;
}

export interface PupSyncReport {
  updated_at: string;
  total_active: number;
  removed_expired: number;
  voivodeship_counts: Record<string, number>;
  source_total_available: number;
}

export interface FacebookAutoPublishTarget {
  id: string;
  name: string;
  kind: 'PAGE' | 'GROUP';
  url: string;
  enabled: boolean;
}

export interface FacebookPublishedPost {
  id: string;
  jobId: string;
  jobTitle: string;
  city: string;
  priceLabel: string;
  messageText: string;
  targets: Array<{
    id: string;
    name: string;
    kind: 'PAGE' | 'GROUP';
    url: string;
    status: 'PUBLISHED_API' | 'QUEUED_FOR_GROUP';
  }>;
  publishedAt: string;
}

export const MTCWORK_FACEBOOK_PAGE_URL = 'https://www.facebook.com/MTCwork';

export const DEFAULT_FACEBOOK_TARGETS: FacebookAutoPublishTarget[] = [
  {
    id: 'fb-page-mtcwork',
    name: 'Profil główny MTC WORK',
    kind: 'PAGE',
    url: MTCWORK_FACEBOOK_PAGE_URL,
    enabled: true,
  },
  {
    id: 'fb-group-mtc-lokalnie',
    name: 'Grupa: Praca i Szybkie Zlecenia — MTC WORK',
    kind: 'GROUP',
    url: 'https://www.facebook.com/MTCwork/groups',
    enabled: true,
  },
  {
    id: 'fb-group-mtc-1dzien',
    name: 'Grupa: Zlecenia 1 dzień / 1 noc (Polska)',
    kind: 'GROUP',
    url: 'https://www.facebook.com/groups/search/groups/?q=MTC%20WORK',
    enabled: true,
  },
];

export const CURRENT_USER_NAME = 'Ty (Użytkownik MTC)';

export const CREATOR_INFO = {
  name: 'Daniel Leśniak',
  contactPhone: '667 040 109',
  email: 'mtcgrupa@hotmail.com',
  facebookPageUrl: MTCWORK_FACEBOOK_PAGE_URL,
  blikPhone: '789 967 533',
  donationTitle: 'Darowizna na cele osobiste - Daniel Leśniak',
  smsNumber: '7555',
  smsPrefix: 'MTC.WORK',
  smsPremiumLabel: 'W trakcie uruchamiania (wkrótce)',
  smsEnabled: false,
  adminEmail: ADMIN_EMAIL,
};

export const INITIAL_MTC_OS_AGENTS: MtcOsAgentItem[] = [
  {
    id: 'agent-dispatch-dam-prace',
    name: 'Agent Dyspozytor: Dam Pracę',
    scope: 'DAM_PRACE',
    status: 'ACTIVE',
    mode: 'AUTO',
    tasksHandled: 128,
    description: 'Dopasowuje nowe zlecenia lokalne do aktywnych wykonawców i wysyła powiadomienia.',
  },
  {
    id: 'agent-worker-match',
    name: 'Agent Czas Wolny & Zlecenia',
    scope: 'SZUKAM_ZAJECIA',
    status: 'ACTIVE',
    mode: 'AUTO',
    tasksHandled: 94,
    description: 'Promuje dostępne osoby w czasie wolnym i powiadamia zleceniodawców w promieniu 25 km.',
  },
  {
    id: 'agent-blik-settlement',
    name: 'Agent Płatności BLIK / Revolut / SMS',
    scope: 'PLATNOSCI',
    status: 'ACTIVE',
    mode: 'AUTO',
    tasksHandled: 63,
    description: 'Obsługuje szybkie przelewy BLIK na telefon, banki polskie, Revolut i wsparcie SMS.',
  },
  {
    id: 'agent-auto-cleanup',
    name: 'Agent Auto-Zamrażania i Kasowania',
    scope: 'MODERACJA',
    status: 'ACTIVE',
    mode: 'AUTO',
    tasksHandled: 41,
    description: 'Archiwizuje bilans i automatycznie usuwa ogłoszenia po zrealizowaniu lub zamrożeniu.',
  },
  {
    id: 'agent-push-alerts',
    name: 'Agent Powiadomień Ofert Pracy',
    scope: 'POWIADOMIENIA',
    status: 'ACTIVE',
    mode: 'SUPERVISED',
    tasksHandled: 215,
    description: 'Rozdziela alerty ofert osobno dla zleceniodawców i zleceniobiorców.',
  },
];

export const INITIAL_NOTIFICATIONS: JobNotificationItem[] = [
  {
    id: 'notif-seed-worker-1',
    recipientUid: 'ALL',
    targetRole: 'SZUKAM_ZAJECIA',
    type: 'NEW_JOB',
    title: 'Nowe zlecenie w Olkuszu: 140 zł',
    body: 'Wymiana gniazdka i montaż lampy (Elektryka / Usterka) czeka na wykonawcę.',
    jobId: 'j-1',
    city: 'Olkusz',
    isRead: false,
    createdAt: '10 min temu',
  },
  {
    id: 'notif-seed-worker-2',
    recipientUid: 'ALL',
    targetRole: 'SZUKAM_ZAJECIA',
    type: 'NEW_JOB',
    title: 'Praca na 1 dzień w Wolbromiu: 260 zł',
    body: 'Pomoc na magazynie — termin: Jutro. Możesz wysłać zgłoszenie lub negocjować stawkę.',
    jobId: 'j-3',
    city: 'Wolbrom',
    isRead: false,
    createdAt: '35 min temu',
  },
  {
    id: 'notif-seed-client-1',
    recipientUid: 'ALL',
    targetRole: 'DAM_PRACE',
    type: 'NEW_JOB',
    title: 'Dostępny wykonawca w czasie wolnym: Olkusz',
    body: 'Kamil Kowalczyk (Złota rączka, 50 zł/h) ma wolny termin po 16:00 i w weekendy.',
    jobId: 'w-1',
    city: 'Olkusz',
    isRead: false,
    createdAt: '18 min temu',
  },
  {
    id: 'notif-seed-client-2',
    recipientUid: 'ALL',
    targetRole: 'DAM_PRACE',
    type: 'SYSTEM',
    title: 'Auto-kasowanie po realizacji aktywne',
    body: 'Twoje ogłoszenia są automatycznie rozliczane w bilansie i usuwane po zakończeniu pracy.',
    city: 'Olkusz',
    isRead: true,
    createdAt: 'Dziś',
  },
];

export const INITIAL_JOBS: JobItem[] = [
  // MODUŁ 1: DAM PRACĘ (Bezpośrednie drobne zlecenia i krótkie zmiany — bez biur pracy i fabryk)
  {
    id: 'j-1',
    moduleType: 'DAM_PRACE',
    title: 'Pomalowanie płotu drewnianego (pędzle i farba na miejscu)',
    city: 'Olkusz — Centrum',
    voivodeship: 'małopolskie',
    countryCode: 'PL',
    gigMode: 'ONE_TIME',
    workSchedule: {
      dateLabel: 'Dziś / Jutro',
      startTime: '10:00',
      endTime: '16:00',
      hoursCount: 6,
      shiftMode: 'DAY',
    },
    settlementMode: 'MTC_SUBACCOUNT',
    distanceKm: 1.4,
    tag: 'Jednorazowe • Malowanie / Ogród • Płot',
    whenLabel: 'Jednorazowo • 10:00–16:00 (6 h)',
    priceLabel: '240 ZŁ / ZLECENIE',
    baseAmountPln: 240,
    blikSupportText: 'Datek BLIK',
    status: 'OPEN',
    autoDeleteOnComplete: false,
    counterpartyName: 'Marek Kowalski',
    counterpartyRole: 'Zleceniodawca',
    contactPhone: '+48600111222',
    pinX: '55%',
    pinY: '36%',
    pinBadge: 'Olkusz: 240 zł',
    pinColor: 'amber',
    lat: 50.2812,
    lng: 19.5597,
  },
  {
    id: 'j-2',
    moduleType: 'DAM_PRACE',
    title: 'Posprzątanie piwnicy i wyniesienie kartonów',
    city: 'Bukowno',
    voivodeship: 'małopolskie',
    countryCode: 'PL',
    gigMode: 'ONE_TIME',
    workSchedule: {
      dateLabel: 'Dziś',
      startTime: '15:00',
      endTime: '19:00',
      hoursCount: 4,
      shiftMode: 'FLEX',
    },
    settlementMode: 'MTC_SUBACCOUNT',
    distanceKm: 6.8,
    tag: 'Jednorazowe • Sprzątanie / Piwnica • Pomoc',
    whenLabel: 'Jednorazowo • 15:00–19:00 (4 h)',
    priceLabel: '180 ZŁ / ZLECENIE',
    baseAmountPln: 180,
    blikSupportText: 'Datek BLIK',
    status: 'OPEN',
    autoDeleteOnComplete: false,
    counterpartyName: 'Anna Nowak',
    counterpartyRole: 'Zleceniodawca',
    contactPhone: '+48600555666',
    pinX: '42%',
    pinY: '48%',
    pinBadge: 'Bukowno: 180 zł',
    pinColor: 'amber',
    lat: 50.2683,
    lng: 19.4614,
  },
  {
    id: 'j-3',
    moduleType: 'DAM_PRACE',
    title: 'Zmiana nocna — obsługa sali / pilnowanie obiektu (1 noc)',
    city: 'Wolbrom',
    voivodeship: 'małopolskie',
    countryCode: 'PL',
    gigMode: 'NIGHT_SHIFT',
    workSchedule: {
      dateLabel: 'Sobota (noc)',
      startTime: '22:00',
      endTime: '06:00',
      hoursCount: 8,
      shiftMode: 'NIGHT',
    },
    settlementMode: 'MTC_SUBACCOUNT',
    distanceKm: 16.5,
    tag: 'Zmiana nocna • 8 godzin • Zastępstwo',
    whenLabel: 'Zmiana nocna • 22:00–06:00 (8 h)',
    priceLabel: '320 ZŁ / 1 NOC',
    baseAmountPln: 320,
    blikSupportText: 'Datek BLIK',
    status: 'OPEN',
    autoDeleteOnComplete: false,
    counterpartyName: 'Dom Gościnny Zielona',
    counterpartyRole: 'Zleceniodawca',
    contactPhone: '+48600222333',
    pinX: '74%',
    pinY: '26%',
    pinBadge: 'Wolbrom: 320 zł',
    pinColor: 'blue',
    lat: 50.3822,
    lng: 19.7597,
  },
  {
    id: 'j-4',
    moduleType: 'DAM_PRACE',
    title: 'Zmiana 8 godzin — zastępstwo w sklepie lokalnym',
    city: 'Katowice',
    voivodeship: 'śląskie',
    countryCode: 'PL',
    gigMode: 'SHIFT_8H',
    workSchedule: {
      dateLabel: 'Jutro',
      startTime: '08:00',
      endTime: '16:00',
      hoursCount: 8,
      shiftMode: 'DAY',
    },
    settlementMode: 'DIRECT',
    distanceKm: 36.0,
    tag: '8 godzin • Zastępstwo • Pomoc',
    whenLabel: 'Czas określony • 08:00–16:00 (8 h)',
    priceLabel: '260 ZŁ / 8 H',
    baseAmountPln: 260,
    blikSupportText: 'Datek BLIK',
    status: 'OPEN',
    autoDeleteOnComplete: false,
    counterpartyName: 'Sklep Osiedlowy Tomasz',
    counterpartyRole: 'Zleceniodawca',
    contactPhone: '+48600333444',
    pinX: '24%',
    pinY: '66%',
    pinBadge: 'Katowice: 260 zł',
    pinColor: 'amber',
    lat: 50.2649,
    lng: 19.0238,
  },
  {
    id: 'j-5',
    moduleType: 'DAM_PRACE',
    title: 'Sprzątanie mieszkania i podlanie ogrodu — raz w tygodniu',
    city: 'Kraków — Podgórze',
    voivodeship: 'małopolskie',
    countryCode: 'PL',
    gigMode: 'WEEKLY_ONCE',
    workSchedule: {
      dateLabel: 'Każda sobota',
      startTime: '09:00',
      endTime: '13:00',
      hoursCount: 4,
      shiftMode: 'FLEX',
    },
    settlementMode: 'MTC_SUBACCOUNT',
    distanceKm: 41.0,
    tag: 'Raz w tygodniu • Sprzątanie / Ogród',
    whenLabel: 'Raz w tygodniu • sob. 09:00–13:00 (4 h)',
    priceLabel: '200 ZŁ / TYDZ.',
    baseAmountPln: 200,
    blikSupportText: 'Datek BLIK',
    status: 'OPEN',
    autoDeleteOnComplete: false,
    counterpartyName: 'Karolina Nowak',
    counterpartyRole: 'Zleceniodawca',
    contactPhone: '+48600712345',
    pinX: '84%',
    pinY: '62%',
    pinBadge: 'Kraków: 200 zł',
    pinColor: 'emerald',
    lat: 50.0413,
    lng: 19.9499,
  },

  // MODUŁ 2: SZUKAM ZAJĘCIA (Osoby dostępne na drobne zlecenia, 8h, nocne, raz w tygodniu)
  {
    id: 'w-1',
    moduleType: 'SZUKAM_ZAJECIA',
    title: 'Pomaluję płot, pomogę w ogrodzie lub posprzątam piwnicę',
    city: 'Olkusz',
    voivodeship: 'małopolskie',
    countryCode: 'PL',
    gigMode: 'ONE_TIME',
    workSchedule: {
      dateLabel: 'Dziś / Jutro',
      startTime: '15:00',
      endTime: '21:00',
      hoursCount: 6,
      shiftMode: 'FLEX',
    },
    settlementMode: 'MTC_SUBACCOUNT',
    distanceKm: 1.2,
    tag: 'Jednorazowe • Malowanie / Ogród • Sprzątanie / Piwnica',
    whenLabel: 'Jednorazowo • po 15:00',
    priceLabel: '50 zł/h',
    baseAmountPln: 50,
    blikSupportText: 'Datek BLIK',
    status: 'OPEN',
    autoDeleteOnComplete: false,
    counterpartyName: 'Kamil Kowalczyk',
    counterpartyRole: 'Wykonawca',
    contactPhone: '+48600777888',
    pinX: '58%',
    pinY: '42%',
    pinBadge: 'Kamil (Olkusz): 50 zł/h',
    pinColor: 'emerald',
    lat: 50.279,
    lng: 19.565,
  },
  {
    id: 'w-2',
    moduleType: 'SZUKAM_ZAJECIA',
    title: 'Sprzątanie mieszkań, piwnic i strychów — raz w tygodniu lub jednorazowo',
    city: 'Bukowno',
    voivodeship: 'małopolskie',
    countryCode: 'PL',
    gigMode: 'WEEKLY_ONCE',
    workSchedule: {
      dateLabel: 'Piątki / Soboty',
      startTime: '09:00',
      endTime: '15:00',
      hoursCount: 6,
      shiftMode: 'DAY',
    },
    settlementMode: 'MTC_SUBACCOUNT',
    distanceKm: 6.5,
    tag: 'Raz w tygodniu • Jednorazowe • Sprzątanie / Piwnica',
    whenLabel: 'Raz w tygodniu / jednorazowo',
    priceLabel: '45 zł/h',
    baseAmountPln: 45,
    blikSupportText: 'Datek BLIK',
    status: 'OPEN',
    autoDeleteOnComplete: false,
    counterpartyName: 'Magdalena Zielińska',
    counterpartyRole: 'Wykonawca',
    contactPhone: '+48600444555',
    pinX: '40%',
    pinY: '54%',
    pinBadge: 'Magdalena (Bukowno): 45 zł/h',
    pinColor: 'emerald',
    lat: 50.266,
    lng: 19.458,
  },
  {
    id: 'w-3',
    moduleType: 'SZUKAM_ZAJECIA',
    title: 'Chętnie wezmę zmianę nocną 8 h (raz w tygodniu / zastępstwo)',
    city: 'Wolbrom',
    voivodeship: 'małopolskie',
    countryCode: 'PL',
    gigMode: 'NIGHT_SHIFT',
    workSchedule: {
      dateLabel: 'Noce / Weekendy',
      startTime: '22:00',
      endTime: '06:00',
      hoursCount: 8,
      shiftMode: 'NIGHT',
    },
    settlementMode: 'DIRECT',
    distanceKm: 15.8,
    tag: 'Zmiana nocna • Raz w tygodniu • 8 godzin • Zastępstwo',
    whenLabel: 'Zmiana nocna • 22:00–06:00',
    priceLabel: '55 zł/h',
    baseAmountPln: 55,
    blikSupportText: 'Datek BLIK',
    status: 'OPEN',
    autoDeleteOnComplete: false,
    counterpartyName: 'Piotr Wiśniewski',
    counterpartyRole: 'Wykonawca',
    contactPhone: '+48600888999',
    pinX: '72%',
    pinY: '30%',
    pinBadge: 'Piotr (Wolbrom): 55 zł/h',
    pinColor: 'blue',
    lat: 50.38,
    lng: 19.754,
  },
  {
    id: 'w-4',
    moduleType: 'SZUKAM_ZAJECIA',
    title: 'Zastępstwo na zmianę 8 godzin — sklep, recepcja, drobna pomoc',
    city: 'Katowice',
    voivodeship: 'śląskie',
    countryCode: 'PL',
    gigMode: 'SHIFT_8H',
    workSchedule: {
      dateLabel: 'Elastycznie',
      startTime: '08:00',
      endTime: '16:00',
      hoursCount: 8,
      shiftMode: 'DAY',
    },
    settlementMode: 'MTC_SUBACCOUNT',
    distanceKm: 34.0,
    tag: '8 godzin • Zastępstwo • Pomoc',
    whenLabel: 'Zmiana 8 h • elastycznie',
    priceLabel: '42 zł/h',
    baseAmountPln: 42,
    blikSupportText: 'Datek BLIK',
    status: 'OPEN',
    autoDeleteOnComplete: false,
    counterpartyName: 'Natalia Nowakowska',
    counterpartyRole: 'Wykonawca',
    contactPhone: '+48600999000',
    pinX: '28%',
    pinY: '62%',
    pinBadge: 'Natalia (Katowice): 42 zł/h',
    pinColor: 'emerald',
    lat: 50.261,
    lng: 19.03,
  },
];

export const INITIAL_REVIEWS: ReviewItem[] = [
  {
    id: 'rev-seed-1',
    jobId: 'seed-101',
    jobTitle: 'Naprawa wyłącznika różnicowoprądowego',
    partyRole: 'WORKER_TO_CLIENT',
    authorName: 'Piotr W.',
    targetName: 'Marek Kowalski',
    rating: 5,
    comment: 'Konkretny zleceniodawca, szybkie rozliczenie na miejscu i jasny opis usterki.',
    createdAt: '2 dni temu',
  },
  {
    id: 'rev-seed-2',
    jobId: 'seed-102',
    jobTitle: 'Odświeżenie przedpokoju',
    partyRole: 'WORKER_TO_CLIENT',
    authorName: 'Krzysztof B.',
    targetName: 'Anna Nowak',
    rating: 5,
    comment: 'Farby i folie były już przygotowane. Świetny kontakt przez czat.',
    createdAt: '5 dni temu',
  },
  {
    id: 'rev-seed-3',
    jobId: 'seed-103',
    jobTitle: 'Rozładunek palet na magazynie',
    partyRole: 'WORKER_TO_CLIENT',
    authorName: 'Damian K.',
    targetName: 'Logistyka Wolbrom Sp. z o.o.',
    rating: 4,
    comment: 'Praca zgodnie z ustaleniami, wypłata od razu po zmianie.',
    createdAt: 'Tydzień temu',
  },
  {
    id: 'rev-seed-4',
    jobId: 'seed-104',
    jobTitle: 'Skręcanie szafy PAX',
    partyRole: 'CLIENT_TO_WORKER',
    authorName: 'Ewa M.',
    targetName: 'Kamil Kowalczyk',
    rating: 5,
    comment: 'Kamil przyszedł po swojej pracy o 17:00 i skręcił całą szafę w 2 godziny. Super!',
    createdAt: '3 dni temu',
  },
  {
    id: 'rev-seed-5',
    jobId: 'seed-105',
    jobTitle: 'Mycie okien przed świętami',
    partyRole: 'CLIENT_TO_WORKER',
    authorName: 'Karolina S.',
    targetName: 'Magdalena Zielińska',
    rating: 5,
    comment: 'Bardzo dokładnie, punktualnie i w miłej atmosferze.',
    createdAt: '4 dni temu',
  },
  {
    id: 'rev-seed-6',
    jobId: 'seed-106',
    jobTitle: 'Montaż półek i regulacja zawiasów',
    partyRole: 'CLIENT_TO_WORKER',
    authorName: 'Ewa M.',
    targetName: CURRENT_USER_NAME,
    rating: 5,
    comment: 'Punktualnie, czysto i bardzo sprawnie. Polecam do kolejnych zleceń.',
    createdAt: '3 dni temu',
  },
];
