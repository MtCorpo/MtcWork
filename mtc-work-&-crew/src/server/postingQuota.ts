import fs from 'fs';
import path from 'path';
import {
  LISTING_PACKAGES,
  type ListingPackageDef,
  type ListingPackageId,
  type PostingQuotaState,
  type QuotaPurchaseRecord,
} from '../types/jobs.ts';
import { recordLedgerEntry } from './mtcosLedger.ts';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const QUOTA_FILE = path.join(DATA_DIR, 'posting_quota.json');

interface AccountQuotaRecord {
  usedByMonth: Record<string, number>;
  extraCredits: number;
  unlimitedUntil: string | null;
  purchases: QuotaPurchaseRecord[];
}

interface QuotaStore {
  freeMonthlyLimit: number;
  accounts: Record<string, AccountQuotaRecord>;
}

const DEFAULT_STORE: QuotaStore = {
  freeMonthlyLimit: 3,
  accounts: {},
};

function currentMonthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function sanitizeAccountKey(raw: unknown): string {
  const cleaned = String(raw || 'guest_global')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64);
  return cleaned || 'guest_global';
}

function readStore(): QuotaStore {
  try {
    if (fs.existsSync(QUOTA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(QUOTA_FILE, 'utf8')) as Partial<QuotaStore>;
      return {
        freeMonthlyLimit:
          typeof parsed.freeMonthlyLimit === 'number' && Number.isFinite(parsed.freeMonthlyLimit)
            ? Math.max(0, Math.min(1000, Math.round(parsed.freeMonthlyLimit)))
            : DEFAULT_STORE.freeMonthlyLimit,
        accounts: parsed.accounts && typeof parsed.accounts === 'object' ? parsed.accounts : {},
      };
    }
  } catch {
    // Rebuild cleanly if corrupt
  }
  return { freeMonthlyLimit: DEFAULT_STORE.freeMonthlyLimit, accounts: {} };
}

function writeStore(store: QuotaStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(QUOTA_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function getOrCreateAccount(store: QuotaStore, accountKey: string): AccountQuotaRecord {
  const existing = store.accounts[accountKey];
  if (existing) return existing;
  const created: AccountQuotaRecord = {
    usedByMonth: {},
    extraCredits: 0,
    unlimitedUntil: null,
    purchases: [],
  };
  store.accounts[accountKey] = created;
  return created;
}

function toQuotaState(store: QuotaStore, accountKey: string): PostingQuotaState {
  const acc = getOrCreateAccount(store, accountKey);
  const monthKey = currentMonthKey();
  const usedThisMonth = Math.max(0, Math.round(acc.usedByMonth[monthKey] || 0));
  const freeRemaining = Math.max(0, store.freeMonthlyLimit - usedThisMonth);
  const unlimitedMs = acc.unlimitedUntil ? Date.parse(acc.unlimitedUntil) : NaN;
  const isUnlimitedActive = Number.isFinite(unlimitedMs) && unlimitedMs > Date.now();
  const totalRemaining = isUnlimitedActive ? -1 : freeRemaining + Math.max(0, acc.extraCredits);

  return {
    accountKey,
    monthKey,
    freeMonthlyLimit: store.freeMonthlyLimit,
    usedThisMonth,
    extraCredits: Math.max(0, acc.extraCredits),
    unlimitedUntil: isUnlimitedActive ? acc.unlimitedUntil : null,
    isUnlimitedActive,
    freeRemaining,
    totalRemaining,
    recentPurchases: acc.purchases.slice(0, 10),
  };
}

export function getPostingQuota(accountKeyRaw: unknown): PostingQuotaState {
  const store = readStore();
  const key = sanitizeAccountKey(accountKeyRaw);
  return toQuotaState(store, key);
}

export function updateGlobalFreeMonthlyLimit(limitRaw: unknown): {
  freeMonthlyLimit: number;
} {
  const store = readStore();
  const parsed = Number(limitRaw);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1000) {
    throw new Error('Dozwolony limit miesięczny to liczba całkowita od 0 do 1000.');
  }
  store.freeMonthlyLimit = Math.round(parsed);
  writeStore(store);
  return { freeMonthlyLimit: store.freeMonthlyLimit };
}

export function consumePostingQuota(accountKeyRaw: unknown): {
  allowed: boolean;
  consumedSource: 'UNLIMITED' | 'FREE_MONTHLY' | 'EXTRA_CREDITS' | 'NONE';
  quota: PostingQuotaState;
} {
  const store = readStore();
  const key = sanitizeAccountKey(accountKeyRaw);
  const acc = getOrCreateAccount(store, key);
  const monthKey = currentMonthKey();
  const current = toQuotaState(store, key);

  if (current.isUnlimitedActive) {
    acc.usedByMonth[monthKey] = current.usedThisMonth + 1;
    writeStore(store);
    return {
      allowed: true,
      consumedSource: 'UNLIMITED',
      quota: toQuotaState(store, key),
    };
  }

  if (current.freeRemaining > 0) {
    acc.usedByMonth[monthKey] = current.usedThisMonth + 1;
    writeStore(store);
    return {
      allowed: true,
      consumedSource: 'FREE_MONTHLY',
      quota: toQuotaState(store, key),
    };
  }

  if (current.extraCredits > 0) {
    acc.extraCredits = Math.max(0, current.extraCredits - 1);
    acc.usedByMonth[monthKey] = current.usedThisMonth + 1;
    writeStore(store);
    return {
      allowed: true,
      consumedSource: 'EXTRA_CREDITS',
      quota: toQuotaState(store, key),
    };
  }

  return {
    allowed: false,
    consumedSource: 'NONE',
    quota: current,
  };
}

export function purchaseListingPackage(input: {
  accountKey?: unknown;
  packageId?: unknown;
  currency?: unknown;
  payerLabel?: unknown;
}): {
  quota: PostingQuotaState;
  pkg: ListingPackageDef;
  ledger: ReturnType<typeof recordLedgerEntry>;
} {
  const pkgId = String(input.packageId || '') as ListingPackageId;
  // Always look up price and credits from the authoritative server-side catalog
  const pkg = LISTING_PACKAGES.find((p) => p.id === pkgId);
  if (!pkg) {
    throw new Error('Nieznany pakiet ogłoszeń.');
  }

  const store = readStore();
  const key = sanitizeAccountKey(input.accountKey);
  const acc = getOrCreateAccount(store, key);

  const currRaw = String(input.currency || 'PLN').toUpperCase();
  const currency: 'PLN' | 'EUR' | 'SEK' | 'NOK' =
    currRaw === 'EUR' || currRaw === 'SEK' || currRaw === 'NOK' ? currRaw : 'PLN';
  const amountOriginal = currency === 'PLN' ? pkg.pricePln : pkg.priceEur;

  if (pkg.unlimitedDays > 0) {
    const existingMs = acc.unlimitedUntil ? Date.parse(acc.unlimitedUntil) : NaN;
    const baseMs = Number.isFinite(existingMs) && existingMs > Date.now() ? existingMs : Date.now();
    acc.unlimitedUntil = new Date(baseMs + pkg.unlimitedDays * 24 * 60 * 60 * 1000).toISOString();
  } else {
    acc.extraCredits = Math.max(0, acc.extraCredits) + pkg.extraCredits;
  }

  const purchase: QuotaPurchaseRecord = {
    id: `pkg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    packageId: pkg.id,
    amountPln: pkg.pricePln,
    currency,
    creditsAdded: pkg.extraCredits,
    unlimitedDays: pkg.unlimitedDays,
    purchasedAt: new Date().toISOString(),
  };

  acc.purchases = [purchase, ...acc.purchases].slice(0, 50);
  writeStore(store);

  // Mirror purchase strictly into the unified non-custodial MTC OS ledger
  const ledger = recordLedgerEntry({
    appId: 'MTC_WORK',
    planId: pkg.id,
    paymentMethod: 'PLAN_GATEWAY',
    amountPln: pkg.pricePln,
    currency,
    amountOriginal,
    payerLabel: String(input.payerLabel || key).slice(0, 80),
    status: 'RECORDED',
    note:
      pkg.unlimitedDays > 0
        ? `Pakiet globalny Bez Limitu (${pkg.unlimitedDays} dni)`
        : `Pakiet globalny +${pkg.extraCredits} ogłoszeń`,
  });

  return {
    quota: toQuotaState(store, key),
    pkg,
    ledger,
  };
}
