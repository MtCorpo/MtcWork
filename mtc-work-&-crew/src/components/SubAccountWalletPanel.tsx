import React, { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  Heart,
  Landmark,
  Loader2,
  ShieldCheck,
  Wallet,
  Zap,
} from 'lucide-react';
import type { CreatorSupportPreset, PayoutMode, SubAccountWallet } from '../types/jobs';

interface SubAccountWalletPanelProps {
  wallet: SubAccountWallet | null;
  onTopUp: (amountPln: number) => Promise<void>;
  onSavePreferences: (payload: {
    bankName?: string;
    ibanLast4?: string;
    payoutMode?: PayoutMode;
    creatorSupportPreset?: CreatorSupportPreset;
    customSupportPln?: number;
  }) => Promise<void>;
  onTriggerPayout: (mode: PayoutMode) => Promise<void>;
}

export const SubAccountWalletPanel: React.FC<SubAccountWalletPanelProps> = ({
  wallet,
  onTopUp,
  onSavePreferences,
  onTriggerPayout,
}) => {
  const [bankName, setBankName] = useState(wallet?.bankName ?? '');
  const [ibanLast4, setIbanLast4] = useState('');
  const [customTipDraft, setCustomTipDraft] = useState(String(wallet?.customSupportPln ?? 15));
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [showBankEditor, setShowBankEditor] = useState(false);

  useEffect(() => {
    if (wallet) {
      setBankName(wallet.bankName === 'Niepołączone konto' ? '' : wallet.bankName);
      setCustomTipDraft(String(wallet.customSupportPln));
    }
  }, [wallet?.bankName, wallet?.customSupportPln]);

  if (!wallet) return null;

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusyAction(key);
    try {
      await fn();
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    await run('bank', async () => {
      await onSavePreferences({
        bankName: bankName.trim() || 'Bank połączony',
        ibanLast4: ibanLast4.replace(/\D/g, '').slice(-4),
      });
      setIbanLast4('');
      setShowBankEditor(false);
    });
  };

  return (
    <section
      aria-label="Subkonto MTC i ekspresowe rozliczenia"
      className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-3 shadow-2xs"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Subkonto MTC &amp; Wypłaty Ekspresowe</span>
          </h2>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
            Rozliczaj się bezpośrednio lub przez subkonto z natychmiastową wypłatą albo zbieraniem do rozliczenia tygodniowego.
          </p>
        </div>
        <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[9.5px] font-black shrink-0">
          {wallet.payoutMode === 'INSTANT' ? 'EKSPRES' : 'CO TYDZIEŃ'}
        </span>
      </div>

      {/* Balances */}
      <div className="grid grid-cols-3 gap-1.5 text-center tabular-nums">
        <div className="bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-[#283548] rounded-xl p-2">
          <div className="text-[9px] font-bold text-slate-500 dark:text-slate-400">Dostępne</div>
          <div className="text-xs font-black text-slate-900 dark:text-white mt-0.5">
            {wallet.availableBalancePln.toFixed(2)} zł
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-[#283548] rounded-xl p-2">
          <div className="text-[9px] font-bold text-slate-500 dark:text-slate-400">Do wypł. tyg.</div>
          <div className="text-xs font-black text-sky-700 dark:text-sky-400 mt-0.5">
            {wallet.pendingWeeklyPln.toFixed(2)} zł
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-[#283548] rounded-xl p-2">
          <div className="text-[9px] font-bold text-slate-500 dark:text-slate-400">Zarobione</div>
          <div className="text-xs font-black text-emerald-700 dark:text-emerald-400 mt-0.5">
            {wallet.totalEarnedPln.toFixed(2)} zł
          </div>
        </div>
      </div>

      {/* Payout Schedule Switcher */}
      <div className="space-y-1.5">
        <div className="text-[10.5px] font-extrabold text-slate-700 dark:text-slate-200">
          Tryb wypłat z subkonta:
        </div>
        <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-[#0f172a] p-1 rounded-xl">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void run('mode-instant', () => onSavePreferences({ payoutMode: 'INSTANT' }))}
            className={`py-1.5 px-2 rounded-lg text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition ${
              wallet.payoutMode === 'INSTANT'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Zap className="w-3.5 h-3.5 shrink-0" />
            <span>Wypłacaj od razu</span>
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void run('mode-weekly', () => onSavePreferences({ payoutMode: 'WEEKLY' }))}
            className={`py-1.5 px-2 rounded-lg text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition ${
              wallet.payoutMode === 'WEEKLY'
                ? 'bg-[#0284c7] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5 shrink-0" />
            <span>Rozliczaj co tydzień</span>
          </button>
        </div>
        {wallet.payoutMode === 'WEEKLY' && (
          <div className="text-[10px] text-sky-700 dark:text-sky-300 font-semibold flex items-center justify-between px-1">
            <span>Kolejne automatyczne rozliczenie tygodniowe:</span>
            <strong className="tabular-nums">{wallet.nextWeeklyPayoutDate}</strong>
          </div>
        )}
      </div>

      {/* Linked Masked Bank Account */}
      <div className="bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-[#283548] rounded-xl p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10.5px] font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5 text-[#0284c7] shrink-0" />
              <span className="truncate">{wallet.bankName}</span>
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
              {wallet.linkedBankIbanMasked}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowBankEditor((prev) => !prev)}
            className="text-[10px] font-bold text-[#0284c7] dark:text-sky-400 hover:underline shrink-0 cursor-pointer"
          >
            {showBankEditor ? 'Zamknij' : 'Połącz konto'}
          </button>
        </div>

        {showBankEditor && (
          <form onSubmit={(e) => void handleSaveBank(e)} className="space-y-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
            <div className="grid grid-cols-[1fr_110px] gap-1.5">
              <input
                type="text"
                maxLength={48}
                placeholder="Nazwa banku (np. mBank, ING, Revolut)"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder="Ostat. 4 cyfry"
                value={ibanLast4}
                onChange={(e) => setIbanLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
            <p className="text-[9.5px] text-slate-500 dark:text-slate-400">
              Ze względów bezpieczeństwa zapisujemy wyłącznie nazwę banku i 4 ostatnie cyfry rachunku (bez pełnego numeru IBAN).
            </p>
            <button
              type="submit"
              disabled={busyAction === 'bank' || ibanLast4.length < 4}
              className="w-full py-1.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-50 text-white font-extrabold text-[10.5px] cursor-pointer"
            >
              Zapisz zamaskowany rachunek
            </button>
          </form>
        )}
      </div>

      {/* Creator Support Tip Preset (0 / 5 / 10 / Custom PLN) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-[10.5px] font-extrabold text-slate-800 dark:text-slate-100">
          <span className="inline-flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 shrink-0" />
            <span>Dobrowolny datek dla twórcy (przy rozliczeniu):</span>
          </span>
          <span className="text-[9.5px] text-slate-500 tabular-nums">
            Łącznie: {wallet.totalCreatorTipsPln.toFixed(2)} zł
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {([
            { id: 'NONE', label: '0 zł' },
            { id: '5_PLN', label: '5 zł' },
            { id: '10_PLN', label: '10 zł' },
            { id: 'CUSTOM', label: 'Inna' },
          ] as Array<{ id: CreatorSupportPreset; label: string }>).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() =>
                void run(`tip-${opt.id}`, () =>
                  onSavePreferences({ creatorSupportPreset: opt.id })
                )
              }
              className={`py-1.5 px-1 rounded-lg border text-[10.5px] font-extrabold cursor-pointer transition tabular-nums ${
                wallet.creatorSupportPreset === opt.id
                  ? 'bg-rose-500 text-white border-rose-500'
                  : 'bg-slate-50 dark:bg-[#0f172a] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {wallet.creatorSupportPreset === 'CUSTOM' && (
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={1}
              max={5000}
              value={customTipDraft}
              onChange={(e) => setCustomTipDraft(e.target.value)}
              placeholder="Wpisz kwotę (zł)"
              className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-900 dark:text-slate-100 tabular-nums"
            />
            <button
              type="button"
              onClick={() =>
                void run('custom-tip', () =>
                  onSavePreferences({
                    creatorSupportPreset: 'CUSTOM',
                    customSupportPln: Math.max(1, Number(customTipDraft) || 15),
                  })
                )
              }
              className="bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10.5px] px-3 py-1.5 rounded-lg cursor-pointer"
            >
              Ustaw
            </button>
          </div>
        )}
      </div>

      {/* Quick Top-Up & Payout Actions */}
      <div className="grid grid-cols-[1fr_auto] gap-1.5">
        <div className="grid grid-cols-3 gap-1">
          {[100, 250, 500].map((amt) => (
            <button
              key={`topup-${amt}`}
              type="button"
              disabled={busyAction !== null}
              onClick={() => void run(`topup-${amt}`, () => onTopUp(amt))}
              className="py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-[10px] font-extrabold cursor-pointer tabular-nums"
            >
              +{amt} zł
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={busyAction !== null || wallet.availableBalancePln <= 0}
          onClick={() => void run('payout', () => onTriggerPayout(wallet.payoutMode))}
          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          {busyAction === 'payout' && <Loader2 className="w-3 h-3 animate-spin" />}
          <span>{wallet.payoutMode === 'WEEKLY' ? 'Rozlicz tydzień' : 'Wypłać teraz'}</span>
        </button>
      </div>

      {/* Recent Wallet Transactions */}
      {wallet.transactions.length > 0 && (
        <div className="space-y-1 max-h-36 overflow-y-auto pt-1 border-t border-slate-100 dark:border-slate-800">
          {wallet.transactions.slice(0, 8).map((tx) => (
            <div
              key={tx.id}
              className="flex items-center justify-between gap-2 text-[10px] bg-slate-50 dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 rounded-lg px-2 py-1"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                {tx.direction === 'IN' ? (
                  <ArrowDownLeft className="w-3 h-3 text-emerald-500 shrink-0" />
                ) : (
                  <ArrowUpRight className="w-3 h-3 text-amber-500 shrink-0" />
                )}
                <span className="truncate text-slate-800 dark:text-slate-200 font-medium">
                  {tx.label}
                </span>
              </div>
              <span
                className={`font-black tabular-nums shrink-0 ${
                  tx.direction === 'IN'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : tx.direction === 'INFO'
                      ? 'text-slate-500'
                      : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {tx.direction === 'IN' ? '+' : tx.direction === 'OUT' ? '-' : ''}
                {tx.amountPln.toFixed(2)} zł
              </span>
            </div>
          ))}
        </div>
      )}

      <p className="text-[9.5px] text-slate-500 dark:text-slate-400 flex items-start gap-1 leading-snug">
        <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0 mt-0.5" />
        <span>
          Tryb ewidencyjny MTC OS: zlecenia wypłat i datki twórcy są automatycznie zapisywane w rejestrze niepowierniczym do miesięcznej weryfikacji.
        </span>
      </p>
    </section>
  );
};
