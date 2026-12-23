import fs from 'fs';
import path from 'path';
import type {
  MtcOsAppId,
  MtcOsGatewayEntry,
  MtcOsGatewayPolicy,
  MtcOsLedgerSnapshot,
  MtcOsMonthlyStatement,
  MtcOsMonthlyVerification,
  PaymentMethodType,
} from '../types/jobs.ts';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const LEDGER_FILE = path.join(DATA_DIR, 'mtcos_ledger.json');

const ALLOWED_APPS = new Set<MtcOsAppId>(['MTC_WORK', 'MTC_CREW', 'MTC_OS']);
const ALLOWED_CURRENCIES = new Set(['PLN', 'EUR', 'SEK', 'NOK']);
const ALLOWED_METHODS = new Set([
  'BLIK_PHONE',
  'BLIK_CODE',
  'BLIK_BANK',
  'BLIK_REVOLUT',
  'SMS_PREMIUM',
  'PLAN_GATEWAY',
]);

interface LedgerStore {
  policy: MtcOsGatewayPolicy;
  entries: MtcOsGatewayEntry[];
  verifications: Record<string, MtcOsMonthlyVerification>;
}

const DEFAULT_POLICY: MtcOsGatewayPolicy = {
  freeLimitMode: 'FREE_LIMIT_NO_FEE',
  monthlyFreeTxLimit: 100,
  monthlyFreeAmountPln: 2000,
  settlementFeePercent: 0,
  updatedAt: new Date().toISOString(),
};

function currentMonthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function readStore(): LedgerStore {
  try {
    if (fs.existsSync(LEDGER_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(LEDGER_FILE, 'utf8')) as Partial<LedgerStore>;
      return {
        policy: {
          ...DEFAULT_POLICY,
          ...(parsed.policy || {}),
        },
        entries: Array.isArray(parsed.entries) ? parsed.entries : [],
        verifications:
          parsed.verifications && typeof parsed.verifications === 'object'
            ? parsed.verifications
            : {},
      };
    }
  } catch {
    // Rebuild cleanly if corrupt
  }
  return {
    policy: { ...DEFAULT_POLICY },
    entries: [],
    verifications: {},
  };
}

function writeStore(store: LedgerStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(LEDGER_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function buildStatements(store: LedgerStore): MtcOsMonthlyStatement[] {
  const monthBuckets = new Map<string, MtcOsGatewayEntry[]>();
  const thisMonth = currentMonthKey();
  monthBuckets.set(thisMonth, []);

  for (const entry of store.entries) {
    const key = /^\d{4}-\d{2}$/.test(entry.monthKey) ? entry.monthKey : thisMonth;
    const arr = monthBuckets.get(key) ?? [];
    arr.push(entry);
    monthBuckets.set(key, arr);
  }

  const keys = Array.from(monthBuckets.keys()).sort((a, b) => b.localeCompare(a));
  return keys.map((monthKey) => {
    const rows = monthBuckets.get(monthKey) ?? [];
    const byApp: Record<MtcOsAppId, { count: number; sumPln: number }> = {
      MTC_WORK: { count: 0, sumPln: 0 },
      MTC_CREW: { count: 0, sumPln: 0 },
      MTC_OS: { count: 0, sumPln: 0 },
    };

    let grossSumPln = 0;
    for (const r of rows) {
      const amt = Number.isFinite(r.amountPln) ? Math.max(0, r.amountPln) : 0;
      grossSumPln += amt;
      if (byApp[r.appId]) {
        byApp[r.appId].count += 1;
        byApp[r.appId].sumPln = Number((byApp[r.appId].sumPln + amt).toFixed(2));
      }
    }

    grossSumPln = Number(grossSumPln.toFixed(2));
    const totalCount = rows.length;
    const freeTxRemaining = Math.max(0, store.policy.monthlyFreeTxLimit - totalCount);
    const freeAmountRemainingPln = Number(
      Math.max(0, store.policy.monthlyFreeAmountPln - grossSumPln).toFixed(2)
    );
    const billableTxCount = Math.max(0, totalCount - store.policy.monthlyFreeTxLimit);
    const overAmountPln = Math.max(0, grossSumPln - store.policy.monthlyFreeAmountPln);
    const feeRate = Math.max(0, Math.min(25, store.policy.settlementFeePercent));
    const estimatedSettlementFeePln =
      store.policy.freeLimitMode === 'FREE_LIMIT_NO_FEE'
        ? Number(((overAmountPln * feeRate) / 100).toFixed(2))
        : Number(((grossSumPln * feeRate) / 100).toFixed(2));

    const existingVer = store.verifications[monthKey];
    const verification: MtcOsMonthlyVerification = existingVer ?? {
      monthKey,
      status: 'DO_WERYFIKACJI',
    };

    return {
      monthKey,
      totalCount,
      grossSumPln,
      byApp,
      freeTxRemaining,
      freeAmountRemainingPln,
      billableTxCount,
      estimatedSettlementFeePln,
      verification,
    };
  });
}

export function getLedgerSnapshot(): MtcOsLedgerSnapshot {
  const store = readStore();
  return {
    policy: store.policy,
    entries: store.entries.slice(0, 200),
    verifications: store.verifications,
    statements: buildStatements(store),
  };
}

export function recordLedgerEntry(input: {
  appId?: string;
  planId?: string;
  paymentMethod?: string;
  amountPln?: number;
  currency?: string;
  amountOriginal?: number;
  payerLabel?: string;
  status?: string;
  note?: string;
  monthKey?: string;
}): MtcOsLedgerSnapshot {
  const store = readStore();
  const appId: MtcOsAppId = ALLOWED_APPS.has(input.appId as MtcOsAppId)
    ? (input.appId as MtcOsAppId)
    : 'MTC_WORK';
  const currency = ALLOWED_CURRENCIES.has(String(input.currency || 'PLN').toUpperCase())
    ? (String(input.currency || 'PLN').toUpperCase() as 'PLN' | 'EUR' | 'SEK' | 'NOK')
    : 'PLN';
  const paymentMethod = ALLOWED_METHODS.has(String(input.paymentMethod || 'BLIK_PHONE'))
    ? (String(input.paymentMethod || 'BLIK_PHONE') as PaymentMethodType | 'PLAN_GATEWAY')
    : 'PLAN_GATEWAY';

  const rawAmount = Number(input.amountPln);
  if (!Number.isFinite(rawAmount) || rawAmount <= 0 || rawAmount > 100000) {
    throw new Error('Nieprawidłowa kwota (dozwolone 0.01 – 100 000 PLN).');
  }
  const amountPln = Number(rawAmount.toFixed(2));
  const rawOrig = Number(input.amountOriginal);
  const amountOriginal =
    Number.isFinite(rawOrig) && rawOrig > 0 && rawOrig <= 1000000
      ? Number(rawOrig.toFixed(2))
      : amountPln;

  const monthKey =
    typeof input.monthKey === 'string' && /^\d{4}-\d{2}$/.test(input.monthKey)
      ? input.monthKey
      : currentMonthKey();

  const entry: MtcOsGatewayEntry = {
    id: `led_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    appId,
    planId: String(input.planId || 'STANDARD').replace(/[^a-zA-Z0-9_.\- ]/g, '').slice(0, 40) || 'STANDARD',
    paymentMethod,
    amountPln,
    currency,
    amountOriginal,
    monthKey,
    payerLabel: String(input.payerLabel || 'Osoba fizyczna / Użytkownik').slice(0, 80),
    status: input.status === 'PENDING_VERIFICATION' ? 'PENDING_VERIFICATION' : 'RECORDED',
    note: input.note ? String(input.note).slice(0, 160) : undefined,
    createdAt: new Date().toISOString(),
  };

  store.entries = [entry, ...store.entries].slice(0, 1000);
  writeStore(store);
  return getLedgerSnapshot();
}

export function updateLedgerPolicy(input: {
  freeLimitMode?: string;
  monthlyFreeTxLimit?: number;
  monthlyFreeAmountPln?: number;
  settlementFeePercent?: number;
}): MtcOsLedgerSnapshot {
  const store = readStore();
  const mode =
    input.freeLimitMode === 'REPLACE_TIPS_WITH_LIMIT'
      ? 'REPLACE_TIPS_WITH_LIMIT'
      : 'FREE_LIMIT_NO_FEE';

  const txLimit = Number(input.monthlyFreeTxLimit);
  const amtLimit = Number(input.monthlyFreeAmountPln);
  const feePct = Number(input.settlementFeePercent);

  store.policy = {
    freeLimitMode: mode,
    monthlyFreeTxLimit: Number.isFinite(txLimit) ? Math.max(0, Math.min(100000, Math.round(txLimit))) : store.policy.monthlyFreeTxLimit,
    monthlyFreeAmountPln: Number.isFinite(amtLimit) ? Math.max(0, Math.min(1000000, Number(amtLimit.toFixed(2)))) : store.policy.monthlyFreeAmountPln,
    settlementFeePercent: Number.isFinite(feePct) ? Math.max(0, Math.min(25, Number(feePct.toFixed(2)))) : store.policy.settlementFeePercent,
    updatedAt: new Date().toISOString(),
  };

  writeStore(store);
  return getLedgerSnapshot();
}

export function toggleMonthVerification(input: {
  monthKey?: string;
  status?: string;
  verifiedBy?: string;
  note?: string;
}): MtcOsLedgerSnapshot {
  if (!input.monthKey || !/^\d{4}-\d{2}$/.test(input.monthKey)) {
    throw new Error('Nieprawidłowy format miesiąca (oczekiwano RRRR-MM).');
  }
  const store = readStore();
  const nextStatus = input.status === 'ZWERYFIKOWANE' ? 'ZWERYFIKOWANE' : 'DO_WERYFIKACJI';
  store.verifications[input.monthKey] = {
    monthKey: input.monthKey,
    status: nextStatus,
    verifiedBy: nextStatus === 'ZWERYFIKOWANE' ? String(input.verifiedBy || 'Administrator MTC OS').slice(0, 80) : undefined,
    verifiedAt: nextStatus === 'ZWERYFIKOWANE' ? new Date().toISOString() : undefined,
    note: input.note ? String(input.note).slice(0, 160) : undefined,
  };
  writeStore(store);
  return getLedgerSnapshot();
}
