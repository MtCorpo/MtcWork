import React, { useEffect, useState } from 'react';
import { CheckCircle2, Heart, Loader2, ShieldCheck, Wallet, X, Zap } from 'lucide-react';
import type { JobItem, SettlementMode, SubAccountWallet } from '../types/jobs';

interface ExpressSettlementModalProps {
  job: JobItem | null;
  agreedAmountPln?: number;
  wallet: SubAccountWallet | null;
  quotaExhausted?: boolean;
  onClose: () => void;
  onConfirmSettle: (payload: {
    jobId: string;
    jobTitle: string;
    agreedAmountPln: number;
    settlementMode: SettlementMode;
    creatorTipPln: number;
    includeLimitFee: boolean;
    role: 'EMPLOYER' | 'WORKER';
  }) => Promise<void>;
}

const LIMIT_FEE_PLN = 4.99;

export const ExpressSettlementModal: React.FC<ExpressSettlementModalProps> = ({
  job,
  agreedAmountPln,
  wallet,
  quotaExhausted = false,
  onClose,
  onConfirmSettle,
}) => {
  const [mode, setMode] = useState<SettlementMode>('MTC_SUBACCOUNT');
  const [role, setRole] = useState<'EMPLOYER' | 'WORKER'>('WORKER');
  const [amountInput, setAmountInput] = useState('150');
  const [tipPreset, setTipPreset] = useState<'0' | '5' | '10' | 'CUSTOM'>('5');
  const [customTip, setCustomTip] = useState('15');
  const [includeLimitFee, setIncludeLimitFee] = useState(quotaExhausted);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (job) {
      setAmountInput(String(agreedAmountPln ?? job.finalizedAmountPln ?? job.baseAmountPln));
      setRole(job.isUserPosted ? 'EMPLOYER' : 'WORKER');
      if (wallet?.creatorSupportPreset === 'NONE') setTipPreset('0');
      else if (wallet?.creatorSupportPreset === '10_PLN') setTipPreset('10');
      else if (wallet?.creatorSupportPreset === 'CUSTOM') {
        setTipPreset('CUSTOM');
        setCustomTip(String(wallet.customSupportPln || 15));
      } else {
        setTipPreset('5');
      }
      setIncludeLimitFee(quotaExhausted);
    }
  }, [job?.id, agreedAmountPln, quotaExhausted, wallet?.creatorSupportPreset, wallet?.customSupportPln]);

  if (!job) return null;

  const baseAmount = Math.max(1, Number(amountInput) || 0);
  const creatorTipPln =
    tipPreset === '0'
      ? 0
      : tipPreset === '5'
        ? 5
        : tipPreset === '10'
          ? 10
          : Math.max(0, Number(customTip) || 0);
  const feePln = includeLimitFee ? LIMIT_FEE_PLN : 0;
  const totalWithFees = Math.round((baseAmount + creatorTipPln + feePln) * 100) / 100;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (baseAmount <= 0) return;
    setSubmitting(true);
    try {
      await onConfirmSettle({
        jobId: job.id,
        jobTitle: job.title,
        agreedAmountPln: baseAmount,
        settlementMode: mode,
        creatorTipPln,
        includeLimitFee,
        role,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Ekspresowe rozliczenie zlecenia"
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-[400px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#283548] rounded-2xl p-4 space-y-3 shadow-2xl text-slate-900 dark:text-slate-50"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Rozliczenie ekspresowe zlecenia</span>
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {job.title} &bull; {job.city}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Settlement Mode */}
        <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-[#1e293b] p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setMode('MTC_SUBACCOUNT')}
            className={`py-2 px-2 rounded-lg text-[10.5px] font-extrabold cursor-pointer transition inline-flex items-center justify-center gap-1 ${
              mode === 'MTC_SUBACCOUNT'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Wallet className="w-3.5 h-3.5 shrink-0" />
            <span>Subkonto MTC</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('DIRECT')}
            className={`py-2 px-2 rounded-lg text-[10.5px] font-extrabold cursor-pointer transition inline-flex items-center justify-center gap-1 ${
              mode === 'DIRECT'
                ? 'bg-[#0284c7] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Bezpośrednio</span>
          </button>
        </div>

        {/* Role */}
        {mode === 'MTC_SUBACCOUNT' && (
          <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
            <button
              type="button"
              onClick={() => setRole('WORKER')}
              className={`py-1.5 rounded-lg border font-bold cursor-pointer ${
                role === 'WORKER'
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              Odbieram wypłatę
            </button>
            <button
              type="button"
              onClick={() => setRole('EMPLOYER')}
              className={`py-1.5 rounded-lg border font-bold cursor-pointer ${
                role === 'EMPLOYER'
                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              Opłacam zlecenie
            </button>
          </div>
        )}

        {/* Agreed Amount */}
        <label className="block space-y-1">
          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
            Uzgodniona kwota za pracę (PLN)
          </span>
          <input
            type="number"
            min={1}
            max={50000}
            step="1"
            required
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            className="w-full bg-slate-50 dark:bg-[#1e293b] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-black tabular-nums"
          />
        </label>

        {/* Creator Support Tip: 0 / 5 / 10 / Custom */}
        <div className="space-y-1.5">
          <div className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            <span>Dobrowolny datek dla twórcy (rozwój projektu)</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {([
              { id: '0', label: '0 zł' },
              { id: '5', label: '5 zł' },
              { id: '10', label: '10 zł' },
              { id: 'CUSTOM', label: 'Wpisz' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTipPreset(item.id)}
                className={`py-1.5 rounded-lg border text-[11px] font-extrabold cursor-pointer tabular-nums ${
                  tipPreset === item.id
                    ? 'bg-rose-500 text-white border-rose-500'
                    : 'bg-slate-50 dark:bg-[#1e293b] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {tipPreset === 'CUSTOM' && (
            <input
              type="number"
              min={1}
              max={5000}
              value={customTip}
              onChange={(e) => setCustomTip(e.target.value)}
              placeholder="Wpisz własną kwotę (zł)"
              className="w-full bg-slate-50 dark:bg-[#1e293b] border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs tabular-nums"
            />
          )}
        </div>

        {/* Optional Limit Overage Toggle */}
        <label className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-[10.5px] cursor-pointer">
          <span className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={includeLimitFee}
              onChange={(e) => setIncludeLimitFee(e.target.checked)}
              className="accent-[#0284c7]"
            />
            <span>Dolicz opłatę za przekroczony limit ogłoszeń</span>
          </span>
          <strong className="tabular-nums shrink-0">+{LIMIT_FEE_PLN.toFixed(2)} zł</strong>
        </label>

        {/* Breakdown */}
        <div className="bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-[#283548] rounded-xl p-2.5 space-y-1 text-[11px] tabular-nums">
          <div className="flex justify-between">
            <span className="text-slate-500">Kwota zlecenia:</span>
            <span className="font-bold">{baseAmount.toFixed(2)} zł</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Datek dla twórcy:</span>
            <span className="font-bold text-rose-600 dark:text-rose-400">+{creatorTipPln.toFixed(2)} zł</span>
          </div>
          {feePln > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-500">Opłata limitu:</span>
              <span className="font-bold">+{feePln.toFixed(2)} zł</span>
            </div>
          )}
          <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-800 text-xs font-black">
            <span>Razem w rozliczeniu:</span>
            <span className="text-emerald-700 dark:text-emerald-400">{totalWithFees.toFixed(2)} zł</span>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>
            {mode === 'DIRECT'
              ? 'Zatwierdź rozliczenie bezpośrednie'
              : role === 'WORKER' && wallet?.payoutMode === 'WEEKLY'
                ? 'Dodaj do rozliczenia tygodniowego'
                : 'Rozlicz ekspresowo teraz'}
          </span>
        </button>

        <p className="text-[9.5px] text-slate-500 dark:text-slate-400 flex items-start gap-1 leading-snug">
          <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0 mt-0.5" />
          <span>Zapis automatyczny w niepowierniczym rejestrze MTC OS (miesięczne zestawienia).</span>
        </p>
      </form>
    </div>
  );
};
