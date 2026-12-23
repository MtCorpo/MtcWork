import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Plus,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import type {
  MtcOsAppId,
  MtcOsGatewayPolicy,
  MtcOsLedgerSnapshot,
} from '../types/jobs';

interface MtcOsLedgerPanelProps {
  ledger: MtcOsLedgerSnapshot | null;
  adminEmail?: string;
  onSavePolicy: (policy: Omit<MtcOsGatewayPolicy, 'updatedAt'>) => Promise<void>;
  onRecordEntry: (payload: {
    appId: MtcOsAppId;
    planId: string;
    amountPln: number;
    currency: 'PLN' | 'EUR' | 'SEK' | 'NOK';
    payerLabel: string;
    note?: string;
  }) => Promise<void>;
  onToggleVerifyMonth: (monthKey: string, nextStatus: 'DO_WERYFIKACJI' | 'ZWERYFIKOWANE') => Promise<void>;
  freeMonthlyLimit?: number;
  onUpdateFreeMonthlyLimit?: (limit: number) => Promise<void>;
}

function csvSafeCell(value: string | number): string {
  const s = String(value ?? '');
  const trimmed = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${trimmed.replace(/"/g, '""')}"`;
}

export const MtcOsLedgerPanel: React.FC<MtcOsLedgerPanelProps> = ({
  ledger,
  onSavePolicy,
  onRecordEntry,
  onToggleVerifyMonth,
  freeMonthlyLimit = 3,
  onUpdateFreeMonthlyLimit,
}) => {
  const [appFilter, setAppFilter] = useState<'ALL' | MtcOsAppId>('ALL');
  const [mode, setMode] = useState<'FREE_LIMIT_NO_FEE' | 'REPLACE_TIPS_WITH_LIMIT'>(
    ledger?.policy.freeLimitMode ?? 'FREE_LIMIT_NO_FEE'
  );
  const [freeTxLimit, setFreeTxLimit] = useState(String(ledger?.policy.monthlyFreeTxLimit ?? 100));
  const [freeAmtLimit, setFreeAmtLimit] = useState(String(ledger?.policy.monthlyFreeAmountPln ?? 2000));
  const [feePct, setFeePct] = useState(String(ledger?.policy.settlementFeePercent ?? 0));
  const [freePostsDraft, setFreePostsDraft] = useState(String(freeMonthlyLimit));
  const [savingPolicy, setSavingPolicy] = useState(false);

  useEffect(() => {
    setFreePostsDraft(String(freeMonthlyLimit));
  }, [freeMonthlyLimit]);

  const [newAppId, setNewAppId] = useState<MtcOsAppId>('MTC_WORK');
  const [newPlanId, setNewPlanId] = useState('PLAN_STANDARD');
  const [newAmount, setNewAmount] = useState('25');
  const [newCurrency, setNewCurrency] = useState<'PLN' | 'EUR' | 'SEK' | 'NOK'>('PLN');
  const [newPayer, setNewPayer] = useState('Osoba fizyczna');
  const [submittingEntry, setSubmittingEntry] = useState(false);

  const filteredEntries = useMemo(() => {
    const list = ledger?.entries ?? [];
    if (appFilter === 'ALL') return list;
    return list.filter((e) => e.appId === appFilter);
  }, [ledger?.entries, appFilter]);

  const handleSavePolicySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPolicy(true);
    try {
      await onSavePolicy({
        freeLimitMode: mode,
        monthlyFreeTxLimit: Math.max(0, Number(freeTxLimit) || 0),
        monthlyFreeAmountPln: Math.max(0, Number(freeAmtLimit) || 0),
        settlementFeePercent: Math.max(0, Math.min(25, Number(feePct) || 0)),
      });
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleRecordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(newAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    setSubmittingEntry(true);
    try {
      await onRecordEntry({
        appId: newAppId,
        planId: newPlanId.trim() || 'PLAN_STANDARD',
        amountPln: amt,
        currency: newCurrency,
        payerLabel: newPayer.trim() || 'Osoba fizyczna',
        note: `Wpis bramki ewidencyjnej (${newAppId})`,
      });
      setNewAmount('25');
    } finally {
      setSubmittingEntry(false);
    }
  };

  const handleExportCsv = () => {
    if (!ledger) return;
    const header = [
      'Miesiąc',
      'Liczba operacji',
      'Suma brutto (PLN)',
      'MTC_WORK (liczba/PLN)',
      'MTC_CREW (liczba/PLN)',
      'MTC_OS (liczba/PLN)',
      'Pozostały limit operacji',
      'Pozostały limit kwoty (PLN)',
      'Opłata rozliczeniowa (PLN)',
      'Status weryfikacji',
    ].map(csvSafeCell);

    const rows = ledger.statements.map((st) =>
      [
        st.monthKey,
        st.totalCount,
        st.grossSumPln.toFixed(2),
        `${st.byApp.MTC_WORK.count} / ${st.byApp.MTC_WORK.sumPln.toFixed(2)}`,
        `${st.byApp.MTC_CREW.count} / ${st.byApp.MTC_CREW.sumPln.toFixed(2)}`,
        `${st.byApp.MTC_OS.count} / ${st.byApp.MTC_OS.sumPln.toFixed(2)}`,
        st.freeTxRemaining,
        st.freeAmountRemainingPln.toFixed(2),
        st.estimatedSettlementFeePln.toFixed(2),
        st.verification.status,
      ].map(csvSafeCell)
    );

    const csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mtc-os-zestawienie-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-3 shadow-2xs">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-1.5">
            <Scale className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Jedna bramka płatności MTC OS (niepowiernicza)</span>
          </h2>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
            Wyłącznie rejestruje liczbę i wysokość opłat ze wszystkich planów i aplikacji — nie
            przetrzymuje środków. Miesięczne zestawienia do weryfikacji przez osoby fizyczne.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={!ledger || ledger.statements.length === 0}
          className="inline-flex items-center gap-1 bg-slate-900 dark:bg-sky-600 hover:bg-slate-800 dark:hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-[10px] px-2.5 py-1.5 rounded-lg shrink-0 cursor-pointer"
        >
          <Download className="w-3 h-3" />
          <span>CSV</span>
        </button>
      </div>

      {/* Free-tier limit / metering policy */}
      <form
        onSubmit={(e) => void handleSavePolicySubmit(e)}
        className="bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-[#283548] rounded-xl p-2.5 space-y-2"
      >
        <div className="text-[10.5px] font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>Polityka darmowego limitu i dawkowania dla twórcy</span>
        </div>

        <select
          value={mode}
          onChange={(e) =>
            setMode(
              e.target.value === 'REPLACE_TIPS_WITH_LIMIT'
                ? 'REPLACE_TIPS_WITH_LIMIT'
                : 'FREE_LIMIT_NO_FEE'
            )
          }
          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-900 dark:text-slate-100"
        >
          <option value="FREE_LIMIT_NO_FEE">Darmowy limit bez prowizji (datki opcjonalne)</option>
          <option value="REPLACE_TIPS_WITH_LIMIT">Zastąp datki sztywnym limitem rozliczeniowym</option>
        </select>

        <div className="grid grid-cols-3 gap-1.5">
          <label className="space-y-0.5 text-[9.5px] font-bold text-slate-500 dark:text-slate-400">
            <span>Limit operacji/mc</span>
            <input
              type="number"
              min={0}
              max={100000}
              value={freeTxLimit}
              onChange={(e) => setFreeTxLimit(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-900 dark:text-slate-100 tabular-nums"
            />
          </label>
          <label className="space-y-0.5 text-[9.5px] font-bold text-slate-500 dark:text-slate-400">
            <span>Limit PLN/mc</span>
            <input
              type="number"
              min={0}
              max={1000000}
              value={freeAmtLimit}
              onChange={(e) => setFreeAmtLimit(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-900 dark:text-slate-100 tabular-nums"
            />
          </label>
          <label className="space-y-0.5 text-[9.5px] font-bold text-slate-500 dark:text-slate-400">
            <span>Rozliczenie %</span>
            <input
              type="number"
              min={0}
              max={25}
              step="0.5"
              value={feePct}
              onChange={(e) => setFeePct(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-900 dark:text-slate-100 tabular-nums"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={savingPolicy}
          className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-extrabold text-[10.5px] py-1.5 rounded-lg cursor-pointer"
        >
          {savingPolicy ? 'Zapisywanie...' : 'Zapisz zasady limitu MTC OS'}
        </button>

        {onUpdateFreeMonthlyLimit && (
          <div className="pt-2 mt-1 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
            <label className="text-[10px] font-bold text-slate-700 dark:text-slate-300">
              Darmowe ogłoszenia / mies. (globalnie):
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={0}
                max={1000}
                value={freePostsDraft}
                onChange={(e) => setFreePostsDraft(e.target.value)}
                className="w-16 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-900 dark:text-slate-100 tabular-nums"
              />
              <button
                type="button"
                onClick={() => void onUpdateFreeMonthlyLimit(Math.max(0, Number(freePostsDraft) || 0))}
                className="bg-sky-600 hover:bg-sky-500 text-white font-bold text-[10px] px-2.5 py-1 rounded-lg cursor-pointer shrink-0"
              >
                Zapisz
              </button>
            </div>
          </div>
        )}
      </form>

      {/* Cross-app gateway payment registration */}
      <form
        onSubmit={(e) => void handleRecordSubmit(e)}
        className="bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-[#283548] rounded-xl p-2.5 space-y-2"
      >
        <div className="text-[10.5px] font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5 text-sky-500 shrink-0" />
          <span>Zarejestruj opłatę planu (dowolna aplikacja MTC)</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <select
            value={newAppId}
            onChange={(e) => setNewAppId(e.target.value as MtcOsAppId)}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-900 dark:text-slate-100"
          >
            <option value="MTC_WORK">MTC_WORK</option>
            <option value="MTC_CREW">MTC_CREW</option>
            <option value="MTC_OS">MTC_OS</option>
          </select>
          <input
            type="text"
            value={newPlanId}
            onChange={(e) => setNewPlanId(e.target.value)}
            placeholder="Plan (np. STARTER)"
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-900 dark:text-slate-100"
          />
          <input
            type="number"
            min={0.5}
            step="0.5"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            placeholder="Kwota"
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-900 dark:text-slate-100 tabular-nums"
          />
          <select
            value={newCurrency}
            onChange={(e) => setNewCurrency(e.target.value as 'PLN' | 'EUR' | 'SEK' | 'NOK')}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-900 dark:text-slate-100"
          >
            <option value="PLN">PLN</option>
            <option value="EUR">EUR</option>
            <option value="SEK">SEK</option>
            <option value="NOK">NOK</option>
          </select>
        </div>
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={newPayer}
            onChange={(e) => setNewPayer(e.target.value)}
            placeholder="Podmiot / osoba fizyczna"
            className="flex-1 min-w-0 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={submittingEntry}
            className="bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-60 text-white font-bold text-[10.5px] px-3 py-1.5 rounded-lg shrink-0 cursor-pointer"
          >
            Zapisz wpis
          </button>
        </div>
      </form>

      {/* Monthly Settlement Statements */}
      <div className="space-y-1.5">
        <div className="text-[10.5px] font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-1.5">
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
          <span>Miesięczne zestawienia do weryfikacji (osoby fizyczne)</span>
        </div>

        {(ledger?.statements ?? []).length === 0 ? (
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Brak wpisów w bramce ewidencyjnej MTC OS.
          </p>
        ) : (
          <div className="space-y-1.5">
            {ledger!.statements.map((st) => {
              const verified = st.verification.status === 'ZWERYFIKOWANE';
              return (
                <div
                  key={st.monthKey}
                  className="bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-[#283548] rounded-xl p-2.5 space-y-1.5 text-[10.5px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-slate-900 dark:text-white tabular-nums">
                      Okres {st.monthKey}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void onToggleVerifyMonth(
                          st.monthKey,
                          verified ? 'DO_WERYFIKACJI' : 'ZWERYFIKOWANE'
                        )
                      }
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-extrabold text-[9.5px] cursor-pointer transition ${
                        verified
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200'
                          : 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{verified ? 'ZWERYFIKOWANE' : 'DO WERYFIKACJI'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1 text-center tabular-nums">
                    <div className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 rounded-lg py-1">
                      <div className="text-[9px] text-slate-500">Operacji</div>
                      <div className="font-black text-slate-900 dark:text-white">{st.totalCount}</div>
                    </div>
                    <div className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 rounded-lg py-1">
                      <div className="text-[9px] text-slate-500">Suma brutto</div>
                      <div className="font-black text-sky-700 dark:text-sky-400">
                        {st.grossSumPln.toFixed(2)} zł
                      </div>
                    </div>
                    <div className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 rounded-lg py-1">
                      <div className="text-[9px] text-slate-500">Rozliczenie</div>
                      <div className="font-black text-emerald-700 dark:text-emerald-400">
                        {st.estimatedSettlementFeePln.toFixed(2)} zł
                      </div>
                    </div>
                  </div>

                  <div className="text-[9.5px] text-slate-500 dark:text-slate-400 flex flex-wrap justify-between gap-1 tabular-nums">
                    <span>
                      Pozostały limit: {st.freeTxRemaining} op. / {st.freeAmountRemainingPln.toFixed(0)} zł
                    </span>
                    <span>
                      WORK: {st.byApp.MTC_WORK.count} • CREW: {st.byApp.MTC_CREW.count} • OS: {st.byApp.MTC_OS.count}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* App Filter + Recent Entries */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1 flex-wrap">
          {(['ALL', 'MTC_WORK', 'MTC_CREW', 'MTC_OS'] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setAppFilter(code)}
              className={`px-2 py-0.5 rounded-md text-[9.5px] font-extrabold border cursor-pointer ${
                appFilter === code
                  ? 'bg-slate-900 dark:bg-sky-500 text-white border-slate-900 dark:border-sky-400'
                  : 'bg-white dark:bg-[#0f172a] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {code === 'ALL' ? 'Wszystkie' : code}
            </button>
          ))}
        </div>

        <div className="space-y-1 max-h-36 overflow-y-auto">
          {filteredEntries.slice(0, 12).map((entry) => (
            <div
              key={entry.id}
              className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-[10px]"
            >
              <div className="min-w-0">
                <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                  {entry.appId} • {entry.planId}
                </div>
                <div className="text-[9.5px] text-slate-500 truncate">
                  {entry.payerLabel} • {entry.monthKey}
                </div>
              </div>
              <span className="font-black text-sky-700 dark:text-sky-400 tabular-nums shrink-0">
                {entry.amountPln.toFixed(2)} {entry.currency}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
