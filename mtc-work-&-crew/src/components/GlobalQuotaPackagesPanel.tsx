import React, { useState } from 'react';
import { CheckCircle2, Infinity as InfinityIcon, Loader2, PackagePlus, ShieldCheck } from 'lucide-react';
import {
  AppLanguage,
  LISTING_PACKAGES,
  ListingPackageDef,
  ListingPackageId,
  PostingQuotaState,
} from '../types/jobs';
import { UI_DICT } from '../lib/i18n';

interface GlobalQuotaPackagesPanelProps {
  quota: PostingQuotaState | null;
  language: AppLanguage;
  onPurchasePackage: (pkgId: ListingPackageId, currency: 'PLN' | 'EUR') => Promise<void>;
  compact?: boolean;
}

export const GlobalQuotaPackagesPanel: React.FC<GlobalQuotaPackagesPanelProps> = ({
  quota,
  language,
  onPurchasePackage,
  compact = false,
}) => {
  const t = UI_DICT[language];
  const [confirmPkgId, setConfirmPkgId] = useState<ListingPackageId | null>(null);
  const [purchasingId, setPurchasingId] = useState<ListingPackageId | null>(null);

  const isPl = language === 'pl';
  const currency: 'PLN' | 'EUR' = isPl ? 'PLN' : 'EUR';

  const freeLimit = quota?.freeMonthlyLimit ?? 3;
  const used = quota?.usedThisMonth ?? 0;
  const freeLeft = quota?.freeRemaining ?? freeLimit;
  const extra = quota?.extraCredits ?? 0;
  const isUnlimited = Boolean(quota?.isUnlimitedActive);
  const isExhausted = Boolean(quota && !quota.isUnlimitedActive && quota.totalRemaining <= 0);
  const pctUsed = freeLimit > 0 ? Math.min(100, Math.round((used / freeLimit) * 100)) : 100;

  const describePack = (pkg: ListingPackageDef) => {
    if (pkg.id === 'PACK_5') return t.quotaPack5Desc;
    if (pkg.id === 'PACK_20') return t.quotaPack20Desc;
    return t.quotaPackProDesc;
  };

  const handleConfirm = async (pkgId: ListingPackageId) => {
    setPurchasingId(pkgId);
    try {
      await onPurchasePackage(pkgId, currency);
      setConfirmPkgId(null);
    } finally {
      setPurchasingId(null);
    }
  };

  return (
    <section
      aria-label={t.quotaTitle}
      className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-2.5 shadow-2xs"
    >
      {/* Quota Header & Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <PackagePlus className="w-4 h-4 text-[#0284c7] dark:text-sky-400 shrink-0" />
            <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50 truncate">
              {t.quotaTitle}
            </h2>
          </div>
          {isUnlimited ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 text-[9.5px] font-extrabold shrink-0">
              <InfinityIcon className="w-3 h-3" />
              <span>PRO</span>
            </span>
          ) : (
            <span
              className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold tabular-nums shrink-0 ${
                isExhausted
                  ? 'bg-rose-100 dark:bg-rose-900/50 text-rose-800 dark:text-rose-200'
                  : 'bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-200'
              }`}
            >
              {used}/{freeLimit}
            </span>
          )}
        </div>

        {isUnlimited && quota?.unlimitedUntil ? (
          <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-lg px-2.5 py-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>
              {t.quotaUnlimitedActive}:{' '}
              <strong>{new Date(quota.unlimitedUntil).toLocaleDateString()}</strong>
            </span>
          </div>
        ) : (
          <>
            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  isExhausted ? 'bg-rose-500' : freeLeft <= 1 ? 'bg-amber-400' : 'bg-[#0284c7]'
                }`}
                style={{ width: `${pctUsed}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-600 dark:text-slate-300 tabular-nums">
              <span>
                {t.quotaFreeLeft}: <strong>{freeLeft}</strong> / {freeLimit}
              </span>
              <span>
                {t.quotaExtraCredits}:{' '}
                <strong className="text-emerald-700 dark:text-emerald-400">+{extra}</strong>
              </span>
            </div>

            {isExhausted && (
              <div className="text-[10.5px] font-semibold text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-lg px-2.5 py-1.5">
                {t.quotaExhausted}
              </div>
            )}
          </>
        )}
      </div>

      {/* Add-on Global Listing Packages */}
      {(!compact || isExhausted || extra === 0) && (
        <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
          <div className="text-[10.5px] font-extrabold text-slate-700 dark:text-slate-200">
            {t.quotaPackagesTitle}
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {LISTING_PACKAGES.map((pkg) => {
              const priceLabel = isPl ? `${pkg.pricePln} zł` : `${pkg.priceEur.toFixed(2)} €`;
              const isConfirming = confirmPkgId === pkg.id;
              const isBusy = purchasingId === pkg.id;

              return (
                <div
                  key={pkg.id}
                  className={`relative rounded-xl border p-2 flex flex-col justify-between gap-1.5 transition ${
                    pkg.popular
                      ? 'border-[#0284c7] bg-sky-50/70 dark:bg-sky-950/35'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0f172a]'
                  }`}
                >
                  {pkg.popular && (
                    <span className="self-start text-[8.5px] font-black px-1.5 py-0.5 rounded bg-[#0284c7] text-white tracking-wide">
                      {t.quotaPopular}
                    </span>
                  )}
                  <div className="space-y-0.5">
                    <div className="text-[12px] font-black text-slate-900 dark:text-white leading-tight">
                      {pkg.id === 'PRO_UNLIMITED' ? 'PRO ∞' : pkg.code}
                    </div>
                    <div className="text-[11px] font-extrabold text-[#0284c7] dark:text-sky-400 tabular-nums">
                      {priceLabel}
                    </div>
                    <p className="text-[9.5px] text-slate-600 dark:text-slate-300 leading-tight">
                      {describePack(pkg)}
                    </p>
                  </div>

                  {isConfirming ? (
                    <div className="space-y-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleConfirm(pkg.id)}
                        className="w-full py-1 px-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-[9.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        {isBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                        <span>{t.quotaConfirmBtn}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmPkgId(null)}
                        className="w-full py-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[9.5px] font-bold cursor-pointer"
                      >
                        {t.quotaCancelBtn}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmPkgId(pkg.id)}
                      className={`w-full py-1.5 px-1.5 rounded-lg text-[10px] font-extrabold cursor-pointer transition ${
                        pkg.popular
                          ? 'bg-[#0284c7] hover:bg-[#0369a1] text-white'
                          : 'bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 text-white'
                      }`}
                    >
                      {t.quotaActivate}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <p className="text-[9.5px] text-slate-500 dark:text-slate-400 flex items-start gap-1 leading-snug pt-0.5">
            <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0 mt-0.5" />
            <span>{t.quotaLedgerNote}</span>
          </p>
        </div>
      )}
    </section>
  );
};
