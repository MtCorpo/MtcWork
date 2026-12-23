import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  CreatorSupportPreset,
  PayoutMode,
  SettlementMode,
  SubAccountTransaction,
  SubAccountWallet,
} from '../types/jobs.ts';
import { recordLedgerEntry } from './mtcosLedger.ts';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.join(DATA_DIR, 'sub_accounts.json');

const LIMIT_OVERAGE_FEE_PLN = 4.99;

interface SubAccountStore {
  accounts: Record<string, SubAccountWallet>;
}

function safeAccountKey(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  const cleaned = s.replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 64);
  return cleaned || 'guest_global';
}

function getNextFridayIso(): string {
  const now = new Date();
  const day = now.getDay(); // 0=Sun..6=Sat
  const diff = (5 - day + 7) % 7 || 7;
  const target = new Date(now.getTime() + diff * 24 * 60 * 60 * 1000);
  return target.toISOString().slice(0, 10);
}

function sanitizeBankLast4(raw: unknown): string | null {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length < 4) return null;
  const last4 = digits.slice(-4);
  return `PL ** **** **** **** **** ${last4}`;
}

function clampMoney(val: unknown, max = 50000): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(Math.min(max, n) * 100) / 100;
}

function defaultWallet(accountKey: string): SubAccountWallet {
  return {
    accountKey,
    availableBalancePln: 500, // Initial sandbox balance for preview testing
    pendingWeeklyPln: 0,
    totalEarnedPln: 0,
    totalPaidOutPln: 0,
    totalCreatorTipsPln: 0,
    totalLimitFeesPln: 0,
    bankName: 'Niepołączone konto',
    linkedBankIbanMasked: 'Brak połączonego rachunku',
    payoutMode: 'INSTANT',
    nextWeeklyPayoutDate: getNextFridayIso(),
    creatorSupportPreset: '5_PLN',
    customSupportPln: 15,
    transactions: [
      {
        id: `tx_seed_${accountKey}`,
        accountKey,
        type: 'TOP_UP',
        amountPln: 500,
        direction: 'IN',
        label: 'Saldo startowe subkonta MTC (środowisko testowe / ewidencyjne)',
        createdAt: new Date().toISOString(),
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}

function readStore(): SubAccountStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')) as Partial<SubAccountStore>;
      if (parsed && parsed.accounts && typeof parsed.accounts === 'object') {
        return { accounts: parsed.accounts };
      }
    }
  } catch {
    // Fallback to clean store
  }
  return { accounts: {} };
}

function writeStore(store: SubAccountStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${STORE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
}

function pushTx(wallet: SubAccountWallet, tx: Omit<SubAccountTransaction, 'id' | 'accountKey' | 'createdAt'>): void {
  wallet.transactions.unshift({
    id: `tx_${crypto.randomBytes(6).toString('hex')}`,
    accountKey: wallet.accountKey,
    createdAt: new Date().toISOString(),
    ...tx,
  });
  if (wallet.transactions.length > 80) {
    wallet.transactions = wallet.transactions.slice(0, 80);
  }
  wallet.updatedAt = new Date().toISOString();
}

function getOrCreateWallet(store: SubAccountStore, rawKey: unknown): SubAccountWallet {
  const key = safeAccountKey(rawKey);
  if (!store.accounts[key]) {
    store.accounts[key] = defaultWallet(key);
  }
  return store.accounts[key];
}

export function getSubAccountWallet(accountKey: unknown): SubAccountWallet {
  const store = readStore();
  const wallet = getOrCreateWallet(store, accountKey);
  writeStore(store);
  return wallet;
}

export function topUpSubAccount(input: {
  accountKey?: unknown;
  amountPln?: unknown;
  sourceLabel?: unknown;
}): SubAccountWallet {
  const amount = clampMoney(input.amountPln, 20000);
  if (amount <= 0) {
    throw new Error('Kwota zasilenia musi być dodatnia (maks. 20 000 zł).');
  }
  const store = readStore();
  const wallet = getOrCreateWallet(store, input.accountKey);
  wallet.availableBalancePln = Math.round((wallet.availableBalancePln + amount) * 100) / 100;
  const labelText = typeof input.sourceLabel === 'string' && input.sourceLabel.trim()
    ? input.sourceLabel.trim().slice(0, 80)
    : 'Zasilenie subkonta MTC (BLIK / przelew)';
  pushTx(wallet, {
    type: 'TOP_UP',
    amountPln: amount,
    direction: 'IN',
    label: labelText,
    bankMasked: wallet.linkedBankIbanMasked,
  });
  writeStore(store);
  return wallet;
}

export function updateSubAccountPreferences(input: {
  accountKey?: unknown;
  bankName?: unknown;
  ibanLast4?: unknown;
  payoutMode?: unknown;
  creatorSupportPreset?: unknown;
  customSupportPln?: unknown;
}): SubAccountWallet {
  const store = readStore();
  const wallet = getOrCreateWallet(store, input.accountKey);

  if (typeof input.bankName === 'string' && input.bankName.trim()) {
    wallet.bankName = input.bankName.trim().slice(0, 48);
  }
  if (input.ibanLast4 !== undefined && String(input.ibanLast4).trim() !== '') {
    const masked = sanitizeBankLast4(input.ibanLast4);
    if (!masked) {
      throw new Error('Podaj co najmniej 4 ostatnie cyfry numeru rachunku bankowego.');
    }
    wallet.linkedBankIbanMasked = masked;
  }
  if (input.payoutMode === 'INSTANT' || input.payoutMode === 'WEEKLY') {
    wallet.payoutMode = input.payoutMode as PayoutMode;
  }
  if (
    input.creatorSupportPreset === 'NONE' ||
    input.creatorSupportPreset === '5_PLN' ||
    input.creatorSupportPreset === '10_PLN' ||
    input.creatorSupportPreset === 'CUSTOM'
  ) {
    wallet.creatorSupportPreset = input.creatorSupportPreset as CreatorSupportPreset;
  }
  if (input.customSupportPln !== undefined) {
    const custom = clampMoney(input.customSupportPln, 5000);
    if (custom > 0) {
      wallet.customSupportPln = custom;
    }
  }
  wallet.nextWeeklyPayoutDate = getNextFridayIso();
  wallet.updatedAt = new Date().toISOString();
  writeStore(store);
  return wallet;
}

export interface SettleJobResult {
  wallet: SubAccountWallet;
  ledger: ReturnType<typeof recordLedgerEntry>;
  payoutTriggered: boolean;
  summary: {
    settlementMode: SettlementMode;
    agreedAmountPln: number;
    limitFeePln: number;
    creatorTipPln: number;
    totalEmployerChargePln: number;
    payoutMode: PayoutMode;
  };
}

export function settleJobExpress(input: {
  accountKey?: unknown;
  jobId?: unknown;
  jobTitle?: unknown;
  agreedAmountPln?: unknown;
  settlementMode?: unknown;
  creatorTipPln?: unknown;
  includeLimitFee?: unknown;
  role?: unknown; // 'EMPLOYER' paying out or 'WORKER' receiving
  payerLabel?: unknown;
}): SettleJobResult {
  const agreedAmount = clampMoney(input.agreedAmountPln, 50000);
  if (agreedAmount <= 0) {
    throw new Error('Uzgodniona kwota zlecenia musi być większa od 0 zł.');
  }

  const mode: SettlementMode =
    input.settlementMode === 'DIRECT' ? 'DIRECT' : 'MTC_SUBACCOUNT';
  const tipPln = clampMoney(input.creatorTipPln, 5000);
  const limitFeePln = Boolean(input.includeLimitFee) ? LIMIT_OVERAGE_FEE_PLN : 0;
  const totalEmployerCharge = Math.round((agreedAmount + tipPln + limitFeePln) * 100) / 100;
  const jobId = typeof input.jobId === 'string' ? input.jobId.slice(0, 80) : 'job_unknown';
  const jobTitle = typeof input.jobTitle === 'string' ? input.jobTitle.trim().slice(0, 90) : 'Zlecenie MTC';
  const payerLabel = typeof input.payerLabel === 'string' && input.payerLabel.trim()
    ? input.payerLabel.trim().slice(0, 64)
    : 'Użytkownik MTC';
  const role = input.role === 'EMPLOYER' ? 'EMPLOYER' : 'WORKER';

  const store = readStore();
  const wallet = getOrCreateWallet(store, input.accountKey);
  let payoutTriggered = false;

  if (mode === 'DIRECT') {
    pushTx(wallet, {
      type: 'DIRECT_SETTLEMENT_LOG',
      amountPln: agreedAmount,
      direction: 'INFO',
      label: `Rozliczenie bezpośrednie między stronami: ${jobTitle}`,
      jobId,
      settlementMode: 'DIRECT',
    });
  } else {
    if (role === 'EMPLOYER') {
      if (wallet.availableBalancePln < totalEmployerCharge) {
        throw new Error(
          `Niewystarczające saldo subkonta (${wallet.availableBalancePln.toFixed(2)} zł < ${totalEmployerCharge.toFixed(2)} zł). Zasil subkonto lub wybierz rozliczenie bezpośrednie.`
        );
      }
      wallet.availableBalancePln = Math.round((wallet.availableBalancePln - totalEmployerCharge) * 100) / 100;
      pushTx(wallet, {
        type: 'JOB_PAYMENT_OUT',
        amountPln: agreedAmount,
        direction: 'OUT',
        label: `Wypłata ekspresowa za zlecenie: ${jobTitle}`,
        jobId,
        settlementMode: 'MTC_SUBACCOUNT',
      });
    } else {
      // Worker receives the negotiated agreed amount immediately into their sub-account
      wallet.totalEarnedPln = Math.round((wallet.totalEarnedPln + agreedAmount) * 100) / 100;
      pushTx(wallet, {
        type: 'JOB_EARNING_IN',
        amountPln: agreedAmount,
        direction: 'IN',
        label: `Wpływ po akceptacji zlecenia: ${jobTitle}`,
        jobId,
        settlementMode: 'MTC_SUBACCOUNT',
      });

      if (wallet.payoutMode === 'INSTANT') {
        wallet.totalPaidOutPln = Math.round((wallet.totalPaidOutPln + agreedAmount) * 100) / 100;
        payoutTriggered = true;
        pushTx(wallet, {
          type: 'INSTANT_PAYOUT',
          amountPln: agreedAmount,
          direction: 'OUT',
          label: `Zlecenie przelewu ekspresowego na konto (${wallet.bankName})`,
          jobId,
          settlementMode: 'MTC_SUBACCOUNT',
          bankMasked: wallet.linkedBankIbanMasked,
        });
      } else {
        wallet.pendingWeeklyPln = Math.round((wallet.pendingWeeklyPln + agreedAmount) * 100) / 100;
        wallet.availableBalancePln = Math.round((wallet.availableBalancePln + agreedAmount) * 100) / 100;
      }
    }
  }

  if (limitFeePln > 0) {
    wallet.totalLimitFeesPln = Math.round((wallet.totalLimitFeesPln + limitFeePln) * 100) / 100;
    pushTx(wallet, {
      type: 'LIMIT_FEE',
      amountPln: limitFeePln,
      direction: 'OUT',
      label: `Opłata za przekroczony limit ogłoszeń (${jobTitle})`,
      jobId,
      settlementMode: mode,
    });
  }

  if (tipPln > 0) {
    wallet.totalCreatorTipsPln = Math.round((wallet.totalCreatorTipsPln + tipPln) * 100) / 100;
    pushTx(wallet, {
      type: 'CREATOR_TIP',
      amountPln: tipPln,
      direction: 'OUT',
      label: `Dobrowolny datek dla twórcy (rozwój MTC WORK)`,
      jobId,
      settlementMode: mode,
    });
  }

  writeStore(store);

  // Mirror fees & creator tips into the unified non-custodial MTC OS ledger
  let ledgerSnapshot = recordLedgerEntry({
    appId: 'MTC_WORK',
    planId: mode === 'DIRECT' ? 'DIRECT_SETTLEMENT' : 'EXPRESS_SUBACCOUNT',
    paymentMethod: 'PLAN_GATEWAY',
    amountPln: limitFeePln > 0 || tipPln > 0 ? Math.round((limitFeePln + tipPln) * 100) / 100 : agreedAmount,
    currency: 'PLN',
    amountOriginal: agreedAmount,
    payerLabel,
    status: 'RECORDED',
    note:
      `${mode === 'DIRECT' ? 'Bezpośrednio' : 'Subkonto'} • ${jobTitle}` +
      (tipPln > 0 ? ` • Datek twórcy: ${tipPln} zł` : '') +
      (limitFeePln > 0 ? ` • Opłata limitu: ${limitFeePln} zł` : ''),
  });

  return {
    wallet,
    ledger: ledgerSnapshot,
    payoutTriggered,
    summary: {
      settlementMode: mode,
      agreedAmountPln: agreedAmount,
      limitFeePln,
      creatorTipPln: tipPln,
      totalEmployerChargePln: totalEmployerCharge,
      payoutMode: wallet.payoutMode,
    },
  };
}

export function executeSubAccountPayout(input: {
  accountKey?: unknown;
  mode?: unknown;
}): SubAccountWallet {
  const store = readStore();
  const wallet = getOrCreateWallet(store, input.accountKey);
  const payoutMode: PayoutMode = input.mode === 'WEEKLY' ? 'WEEKLY' : 'INSTANT';
  const amount = payoutMode === 'WEEKLY'
    ? (wallet.pendingWeeklyPln > 0 ? wallet.pendingWeeklyPln : wallet.availableBalancePln)
    : wallet.availableBalancePln;

  if (amount <= 0) {
    throw new Error('Brak dostępnych środków do wypłaty z subkonta.');
  }

  const rounded = Math.round(amount * 100) / 100;
  wallet.availableBalancePln = Math.max(0, Math.round((wallet.availableBalancePln - rounded) * 100) / 100);
  if (payoutMode === 'WEEKLY') {
    wallet.pendingWeeklyPln = 0;
    wallet.nextWeeklyPayoutDate = getNextFridayIso();
  }
  wallet.totalPaidOutPln = Math.round((wallet.totalPaidOutPln + rounded) * 100) / 100;

  pushTx(wallet, {
    type: payoutMode === 'WEEKLY' ? 'WEEKLY_PAYOUT' : 'INSTANT_PAYOUT',
    amountPln: rounded,
    direction: 'OUT',
    label:
      payoutMode === 'WEEKLY'
        ? `Automatyczne rozliczenie tygodniowe → ${wallet.bankName}`
        : `Przelew ekspresowy → ${wallet.bankName}`,
    bankMasked: wallet.linkedBankIbanMasked,
  });

  writeStore(store);
  return wallet;
}
