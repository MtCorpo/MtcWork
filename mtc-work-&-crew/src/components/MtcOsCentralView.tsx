import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  Cpu,
  Megaphone,
  PauseCircle,
  PlayCircle,
  Plus,
  Share2,
  ShieldCheck,
  Snowflake,
  Users,
  Wallet,
} from 'lucide-react';
import {
  ADMIN_EMAILS,
  AbroadMorningReport,
  FacebookAutoPublishTarget,
  FacebookPublishedPost,
  JobCompletionRecord,
  JobItem,
  MtcOsAgentItem,
  MtcOsAgentScope,
  MtcOsAppId,
  MtcOsGatewayPolicy,
  MtcOsLedgerSnapshot,
  PaymentEventItem,
  PublicProfileSummary,
  UserProfileDoc,
} from '../types/jobs';
import { FacebookPublishManager } from './FacebookPublishManager';
import { MtcOsLedgerPanel } from './MtcOsLedgerPanel';

interface MtcOsCentralViewProps {
  isAdmin: boolean;
  userEmail?: string;
  secondAddress: string;
  onSaveSecondAddress: (address: string) => void;
  onRunPromoAgent: () => void;
  jobs: JobItem[];
  completions: JobCompletionRecord[];
  payments: PaymentEventItem[];
  agents: MtcOsAgentItem[];
  publicProfiles: PublicProfileSummary[];
  adminUsers: UserProfileDoc[];
  autoDeletePolicy: boolean;
  onToggleAutoDeletePolicy: () => void;
  smsPremiumEnabled: boolean;
  onToggleSmsPremium: () => void;
  onToggleAgentStatus: (agentId: string) => void;
  onToggleAgentMode: (agentId: string) => void;
  onAddAgent: (payload: { name: string; scope: MtcOsAgentScope; description: string }) => void;
  onRunAgentCleanup: () => void;
  onFreezeToggleJob: (jobId: string) => void;
  onCompleteAndDeleteJob: (jobId: string) => void;
  onOpenAuth: () => void;
  abroadReport: AbroadMorningReport | null;
  isSyncingAbroad: boolean;
  onSyncAbroadNow: () => void;
  fbTargets: FacebookAutoPublishTarget[];
  fbAutoPublishEnabled: boolean;
  fbPublishedPosts: FacebookPublishedPost[];
  fbGraphApiConfigured: boolean;
  onToggleFbAutoPublish: () => void;
  onToggleFbTarget: (targetId: string) => void;
  onAddFbGroupTarget: (payload: { name: string; url: string }) => void;
  onRemoveFbTarget: (targetId: string) => void;
  mtcosLedger: MtcOsLedgerSnapshot | null;
  onSaveLedgerPolicy: (policy: Omit<MtcOsGatewayPolicy, 'updatedAt'>) => Promise<void>;
  onRecordLedgerEntry: (payload: {
    appId: MtcOsAppId;
    planId: string;
    amountPln: number;
    currency: 'PLN' | 'EUR' | 'SEK' | 'NOK';
    payerLabel: string;
    note?: string;
  }) => Promise<void>;
  onToggleVerifyMonth: (
    monthKey: string,
    nextStatus: 'DO_WERYFIKACJI' | 'ZWERYFIKOWANE'
  ) => Promise<void>;
  freeMonthlyLimit?: number;
  onUpdateFreeMonthlyLimit?: (limit: number) => Promise<void>;
}

type CentralSubTab = 'BILANS' | 'AGENCI' | 'OGLOSZENIA';

export const MtcOsCentralView: React.FC<MtcOsCentralViewProps> = ({
  isAdmin,
  userEmail,
  secondAddress,
  onSaveSecondAddress,
  onRunPromoAgent,
  jobs,
  completions,
  payments,
  agents,
  publicProfiles,
  adminUsers,
  autoDeletePolicy,
  onToggleAutoDeletePolicy,
  smsPremiumEnabled,
  onToggleSmsPremium,
  onToggleAgentStatus,
  onToggleAgentMode,
  onAddAgent,
  onRunAgentCleanup,
  onFreezeToggleJob,
  onCompleteAndDeleteJob,
  onOpenAuth,
  abroadReport,
  isSyncingAbroad,
  onSyncAbroadNow,
  fbTargets,
  fbAutoPublishEnabled,
  fbPublishedPosts,
  fbGraphApiConfigured,
  onToggleFbAutoPublish,
  onToggleFbTarget,
  onAddFbGroupTarget,
  onRemoveFbTarget,
  mtcosLedger,
  onSaveLedgerPolicy,
  onRecordLedgerEntry,
  onToggleVerifyMonth,
  freeMonthlyLimit,
  onUpdateFreeMonthlyLimit,
}) => {
  const [subTab, setSubTab] = useState<CentralSubTab>('BILANS');
  const [agentName, setAgentName] = useState('');
  const [agentScope, setAgentScope] = useState<MtcOsAgentScope>('DAM_PRACE');
  const [agentDesc, setAgentDesc] = useState('');
  const [secondAddrInput, setSecondAddrInput] = useState(secondAddress);

  useEffect(() => {
    setSecondAddrInput(secondAddress);
  }, [secondAddress]);

  const metrics = useMemo(() => {
    const openJobs = jobs.filter((j) => j.status === 'OPEN');
    const acceptedJobs = jobs.filter((j) => j.status === 'ACCEPTED');
    const frozenJobs = jobs.filter((j) => j.status === 'FROZEN');
    const activeSumPln = jobs.reduce((acc, j) => acc + (j.finalizedAmountPln ?? j.baseAmountPln), 0);
    const acceptedSumPln = acceptedJobs.reduce(
      (acc, j) => acc + (j.finalizedAmountPln ?? j.baseAmountPln),
      0
    );
    const completedSumPln = completions.reduce((acc, c) => acc + c.amountPln, 0);
    const paymentsSumPln = payments.reduce((acc, p) => acc + p.amountPln, 0);

    const userSource = adminUsers.length > 0 ? adminUsers : publicProfiles;
    const damPraceUsers = userSource.filter((u) => u.activeRole === 'DAM_PRACE').length;
    const workerUsers = userSource.filter((u) => u.activeRole === 'SZUKAM_ZAJECIA').length;

    return {
      openCount: openJobs.length,
      acceptedCount: acceptedJobs.length,
      frozenCount: frozenJobs.length,
      completedCount: completions.length,
      totalPostedEver: jobs.length + completions.length,
      activeSumPln,
      acceptedSumPln,
      completedSumPln,
      paymentsSumPln,
      totalUsers: userSource.length,
      damPraceUsers,
      workerUsers,
      activeAgents: agents.filter((a) => a.status === 'ACTIVE').length,
    };
  }, [jobs, completions, payments, adminUsers, publicProfiles, agents]);

  const fbShareHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    typeof window !== 'undefined' ? window.location.href : 'https://mtcwork.pl'
  )}&quote=${encodeURIComponent(
    'Szybkie lokalne zlecenia na 1 dzień / 1 noc w Małopolsce i na Śląsku — MTC WORK!'
  )}`;

  if (!isAdmin) {
    return (
      <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-3 border border-slate-800">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-amber-400" />
          <h1 className="text-sm font-extrabold">Centralna Aplikacja MTC OS</h1>
        </div>
        <p className="text-[11.5px] text-slate-300 leading-relaxed">
          Panel administracyjny MTC OS (zarządzanie agentami, bilans użytkowników i bilans zleceń)
          jest zarezerwowany wyłącznie dla kont administratora:{' '}
          <strong className="text-amber-300">{ADMIN_EMAILS.join(' lub ')}</strong>.
        </p>
        {userEmail && (
          <p className="text-[11px] text-slate-400">
            Aktualnie zalogowano jako: <strong>{userEmail}</strong>
          </p>
        )}
        <button
          type="button"
          onClick={onOpenAuth}
          className="w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs py-2.5 rounded-xl cursor-pointer"
        >
          Zaloguj się jako Administrator
        </button>
      </div>
    );
  }

  const handleCreateAgent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agentName.trim()) return;
    onAddAgent({
      name: agentName.trim(),
      scope: agentScope,
      description: agentDesc.trim() || 'Obsługa modułu MTC Work w centralnej aplikacji MTC OS.',
    });
    setAgentName('');
    setAgentDesc('');
  };

  return (
    <div className="space-y-3 pt-1 text-xs">
      {/* Central MTC OS Integration Header */}
      <section className="bg-[#0F172A] text-white rounded-2xl p-3.5 space-y-2.5 border border-slate-800 shadow-md">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <Cpu className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm font-extrabold tracking-tight truncate">
                  MTC OS Central &bull; Admin
                </h1>
                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[9.5px] font-extrabold px-1.5 py-0.5 rounded">
                  POŁĄCZONO
                </span>
              </div>
              <p className="text-[10.5px] text-slate-300 truncate">
                Aplikacja MTC Work wpięta do MTC OS &bull; {userEmail || ADMIN_EMAILS[0]}
              </p>
            </div>
          </div>
        </div>

        {/* 2. Adres + Safe FB Group Share + Promo Agent */}
        <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-2.5 space-y-2">
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={secondAddrInput}
              onChange={(e) => setSecondAddrInput(e.target.value)}
              placeholder="2. adres (np. Bukowno, ul. Kolejowa)"
              aria-label="2. adres wyświetlany na pasku lokalizacji"
              className="flex-1 min-w-0 bg-slate-900 border border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
            />
            <button
              type="button"
              onClick={() => onSaveSecondAddress(secondAddrInput.trim())}
              className="bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] px-2.5 py-1.5 rounded-lg shrink-0 cursor-pointer"
            >
              Zapisz 2. adres
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <a
              href={fbShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-[10.5px] py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition"
            >
              <Share2 className="w-3 h-3 shrink-0" />
              <span className="truncate">Publikuj na grupie FB</span>
            </a>
            <button
              type="button"
              onClick={onRunPromoAgent}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10.5px] py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Megaphone className="w-3 h-3 shrink-0" />
              <span className="truncate">Agent promocji</span>
            </button>
          </div>
        </div>

        {/* Global Auto-Delete Policy + SMS Premium Visibility Strips */}
        <div className="space-y-2">
          <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold text-amber-300">
                Auto-kasowanie po zrealizowaniu
              </div>
              <div className="text-[10px] text-slate-300">
                Zapisuje bilans i automatycznie usuwa zrealizowane ogłoszenia
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleAutoDeletePolicy}
              className={`px-2.5 py-1.5 rounded-lg font-extrabold text-[10.5px] shrink-0 cursor-pointer transition ${
                autoDeletePolicy
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-700 text-slate-300'
              }`}
            >
              {autoDeletePolicy ? 'WŁĄCZONE' : 'WYŁĄCZONE'}
            </button>
          </div>

          <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold text-sky-300">
                Moduł SMS Premium w aplikacji
              </div>
              <div className="text-[10px] text-slate-300">
                Gdy wyłączone, kafelki i przyciski SMS znikają z interfejsu
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleSmsPremium}
              className={`px-2.5 py-1.5 rounded-lg font-extrabold text-[10.5px] shrink-0 cursor-pointer transition ${
                smsPremiumEnabled
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-700 text-slate-300'
              }`}
            >
              {smsPremiumEnabled ? 'WIDOCZNE' : 'UKRYTE'}
            </button>
          </div>
        </div>

        {/* Sub-navigation */}
        <div className="bg-slate-900 p-1 rounded-xl grid grid-cols-3 gap-1 border border-slate-800">
          <button
            type="button"
            onClick={() => setSubTab('BILANS')}
            className={`py-1.5 px-1.5 rounded-lg text-[10.5px] font-extrabold cursor-pointer transition ${
              subTab === 'BILANS' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Bilans
          </button>
          <button
            type="button"
            onClick={() => setSubTab('AGENCI')}
            className={`py-1.5 px-1.5 rounded-lg text-[10.5px] font-extrabold cursor-pointer transition ${
              subTab === 'AGENCI' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Agenci ({metrics.activeAgents})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('OGLOSZENIA')}
            className={`py-1.5 px-1.5 rounded-lg text-[10.5px] font-extrabold cursor-pointer transition ${
              subTab === 'OGLOSZENIA' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Ogłoszenia ({jobs.length})
          </button>
        </div>
      </section>

      {/* SUBTAB 1: BILANS UŻYTKOWNIKÓW I ZLECEŃ */}
      {subTab === 'BILANS' && (
        <div className="space-y-3">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-1 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[10.5px] font-bold">Bilans Użytkowników</span>
                <Users className="w-4 h-4 text-blue-600 dark:text-sky-400" />
              </div>
              <div className="text-xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
                {metrics.totalUsers}
              </div>
              <div className="text-[10px] text-slate-600 dark:text-slate-300">
                Dam pracę: <strong>{metrics.damPraceUsers}</strong> &bull; Wykonawcy:{' '}
                <strong>{metrics.workerUsers}</strong>
              </div>
            </div>

            <div className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-1 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[10.5px] font-bold">Dodane Zlecenia</span>
                <Activity className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="text-xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
                {metrics.totalPostedEver}
              </div>
              <div className="text-[10px] text-slate-600 dark:text-slate-300">
                Otwarte: <strong>{metrics.openCount}</strong> &bull; Zamrożone:{' '}
                <strong>{metrics.frozenCount}</strong>
              </div>
            </div>

            <div className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-1 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[10.5px] font-bold">Przyjęte i Zrealizowane</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="text-xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                {metrics.acceptedCount + metrics.completedCount}
              </div>
              <div className="text-[10px] text-slate-600 dark:text-slate-300">
                Wartość: <strong>{metrics.acceptedSumPln + metrics.completedSumPln} zł</strong>
              </div>
            </div>

            <div className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-1 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[10.5px] font-bold">Datki BLIK</span>
                <Wallet className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              </div>
              <div className="text-xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
                {metrics.paymentsSumPln} zł
              </div>
              <div className="text-[10px] text-slate-600 dark:text-slate-300">
                Transakcji: <strong>{payments.length}</strong> &bull; Aktywne:{' '}
                <strong>{metrics.activeSumPln} zł</strong>
              </div>
            </div>
          </div>

          {/* Foreign Jobs 07:00 CET/CEST Morning Report */}
          <section className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-2 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
                Raport poranny 07:00 CET/CEST (Zagranica DE/NL/SE/NO)
              </h2>
              <button
                type="button"
                onClick={onSyncAbroadNow}
                disabled={isSyncingAbroad}
                className="bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-60 text-white font-bold text-[10.5px] px-2.5 py-1 rounded-lg cursor-pointer shrink-0"
              >
                {isSyncingAbroad ? 'Synchronizacja...' : 'Synchronizuj 07:00'}
              </button>
            </div>
            {abroadReport ? (
              <div className="space-y-1.5 text-[11px]">
                <div className="grid grid-cols-4 gap-1.5 text-center">
                  {(['DE', 'NL', 'SE', 'NO'] as const).map((code) => (
                    <div
                      key={`mtcos-rep-${code}`}
                      className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-lg py-1.5"
                    >
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">
                        {code}
                      </div>
                      <div className="font-black text-slate-900 dark:text-slate-50 tabular-nums">
                        {abroadReport.active_by_country[code]}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-600 dark:text-slate-300">
                  <span>
                    Łącznie aktywnych: <strong>{abroadReport.total_active}</strong>
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                    Dodano dziś: +{abroadReport.added_today}
                  </span>
                  <span className="text-rose-600 dark:text-rose-400 font-bold">
                    Usunięto/nieaktywne: {abroadReport.deactivated_or_removed}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Pominięto oferty krajowe (PUP / PL) i 1 dzień / 1 noc:{' '}
                  <strong>{abroadReport.skipped_domestic_or_local}</strong>
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Brak zapisanego raportu zagranicznego. Kliknij „Synchronizuj 07:00”, aby uruchomić.
              </p>
            )}
          </section>

          {/* Facebook Profile (MTCwork) & Groups Auto-Publish Manager */}
          <FacebookPublishManager
            targets={fbTargets}
            autoPublishEnabled={fbAutoPublishEnabled}
            publishedPosts={fbPublishedPosts}
            graphApiConfigured={fbGraphApiConfigured}
            onToggleAutoPublish={onToggleFbAutoPublish}
            onToggleTarget={onToggleFbTarget}
            onAddGroupTarget={onAddFbGroupTarget}
            onRemoveTarget={onRemoveFbTarget}
          />

          {/* Unified Non-Custodial MTC OS Payment Gateway & Monthly Statements */}
          <MtcOsLedgerPanel
            ledger={mtcosLedger}
            adminEmail={userEmail}
            onSavePolicy={onSaveLedgerPolicy}
            onRecordEntry={onRecordLedgerEntry}
            onToggleVerifyMonth={onToggleVerifyMonth}
            freeMonthlyLimit={freeMonthlyLimit}
            onUpdateFreeMonthlyLimit={onUpdateFreeMonthlyLimit}
          />

          {/* Registered Users List */}
          <section className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-2">
            <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-sky-400" />
              <span>Zarejestrowani użytkownicy w MTC Work ({metrics.totalUsers})</span>
            </h2>
            {(adminUsers.length > 0 ? adminUsers : publicProfiles).length === 0 ? (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Brak dodatkowych kont zsynchronizowanych z chmurą.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {(adminUsers.length > 0 ? adminUsers : publicProfiles).map((u) => (
                  <div
                    key={u.uid}
                    className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                        {u.displayName}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {u.city}
                        {'email' in u && u.email ? ` • ${u.email}` : ''}
                      </div>
                    </div>
                    <span
                      className={`text-[9.5px] font-extrabold px-2 py-0.5 rounded shrink-0 ${
                        u.activeRole === 'DAM_PRACE'
                          ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
                          : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200'
                      }`}
                    >
                      {u.activeRole === 'DAM_PRACE' ? 'Dam pracę' : 'Szukam pracy'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Completed & Auto-Deleted Archive Ledger */}
          <section className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-2">
            <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
              Bilans zrealizowanych i usuniętych ({completions.length})
            </h2>
            {completions.length === 0 ? (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Gdy zlecenie zostanie oznaczone jako zakończone, natychmiast trafi do tego bilansu
                i zniknie z mapy.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {completions.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 rounded-lg px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                        {item.jobTitle}
                      </div>
                      <div className="text-[10px] text-slate-600 dark:text-slate-400">
                        {item.city} &bull; {item.autoDeleted ? 'Usunięto z tablicy' : 'Archiwum'}
                      </div>
                    </div>
                    <span className="font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                      +{item.amountPln} zł
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent BLIK Ledger */}
          <section className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-2">
            <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
              Rejestr datków BLIK / Banki / Revolut ({payments.length})
            </h2>
            {payments.length === 0 ? (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Brak zarejestrowanych datków w bieżącej sesji.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {payments.map((pay) => (
                  <div
                    key={pay.id}
                    className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                        {pay.providerLabel}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {pay.payerName} {pay.jobTitle ? `• ${pay.jobTitle}` : ''}
                      </div>
                    </div>
                    <span className="font-extrabold text-blue-700 dark:text-sky-400 tabular-nums shrink-0">
                      {pay.amountPln} zł
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUBTAB 2: PANEL ZARZĄDZANIA AGENTAMI MTC OS */}
      {subTab === 'AGENCI' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
              Agenci obsługujący MTC Work w MTC OS
            </h2>
            <button
              type="button"
              onClick={onRunAgentCleanup}
              className="bg-slate-900 dark:bg-amber-400 hover:bg-slate-800 dark:hover:bg-amber-300 text-amber-300 dark:text-slate-950 font-bold text-[10.5px] px-2.5 py-1.5 rounded-lg cursor-pointer"
            >
              Uruchom auto-czyszczenie
            </button>
          </div>

          <div className="space-y-2">
            {agents.map((agent) => (
              <div
                key={agent.id}
                className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-2 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        agent.status === 'ACTIVE'
                          ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <Bot className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="font-extrabold text-slate-900 dark:text-slate-50 truncate">
                        {agent.name}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Moduł: <strong>{agent.scope}</strong> &bull; Obsłużono:{' '}
                        <strong className="tabular-nums">{agent.tasksHandled}</strong>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleAgentStatus(agent.id)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer shrink-0 ${
                      agent.status === 'ACTIVE'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {agent.status === 'ACTIVE' ? (
                      <>
                        <PlayCircle className="w-3 h-3" />
                        <span>AKTYWNY</span>
                      </>
                    ) : (
                      <>
                        <PauseCircle className="w-3 h-3" />
                        <span>PAUZA</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                  {agent.description}
                </p>

                <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-700/70">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    Tryb pracy w MTC OS:
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleAgentMode(agent.id)}
                    className="text-[10px] font-extrabold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 px-2 py-1 rounded cursor-pointer"
                  >
                    {agent.mode === 'AUTO' ? 'Automatyczny (AUTO)' : 'Pod nadzorem Admina'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add new MTC OS Agent */}
          <form
            onSubmit={handleCreateAgent}
            className="bg-slate-50 dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-2"
          >
            <div className="font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
              <span>Dodaj nowego agenta MTC OS</span>
            </div>
            <input
              type="text"
              required
              maxLength={80}
              placeholder="Nazwa agenta (np. Agent Dyspozytor Śląsk)"
              value={agentName}
              onChange={(e) => setAgentName(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
            />
            <select
              value={agentScope}
              onChange={(e) => setAgentScope(e.target.value as MtcOsAgentScope)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
            >
              <option value="DAM_PRACE">DAM_PRACE (Zlecenia)</option>
              <option value="SZUKAM_ZAJECIA">SZUKAM_ZAJECIA (Czas wolny)</option>
              <option value="PLATNOSCI">PLATNOSCI (BLIK / Revolut)</option>
              <option value="MODERACJA">MODERACJA (Zamrażanie i auto-kasowanie)</option>
              <option value="POWIADOMIENIA">POWIADOMIENIA (Alerty użytkowników)</option>
            </select>
            <input
              type="text"
              maxLength={240}
              placeholder="Zakres obowiązków agenta..."
              value={agentDesc}
              onChange={(e) => setAgentDesc(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              className="w-full bg-[#0284c7] hover:bg-[#0369a1] text-white font-extrabold text-xs py-2 rounded-xl cursor-pointer"
            >
              Zapisz i aktywuj agenta w MTC OS
            </button>
          </form>
        </div>
      )}

      {/* SUBTAB 3: ZARZĄDZANIE OGŁOSZENIAMI */}
      {subTab === 'OGLOSZENIA' && (
        <div className="space-y-2">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-2 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-extrabold text-slate-900 dark:text-slate-50 truncate">
                    {job.title}
                  </div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    {job.city} &bull; {job.priceLabel} &bull; {job.counterpartyName}
                  </div>
                </div>
                <span
                  className={`text-[9.5px] font-extrabold px-2 py-0.5 rounded shrink-0 ${
                    job.status === 'FROZEN'
                      ? 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200'
                      : job.status === 'ACCEPTED'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200'
                        : 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
                  }`}
                >
                  {job.status === 'FROZEN'
                    ? 'ZAMROŻONE'
                    : job.status === 'ACCEPTED'
                      ? 'PRZYJĘTE'
                      : 'AKTYWNE'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-700/70">
                <button
                  type="button"
                  onClick={() => onFreezeToggleJob(job.id)}
                  className="inline-flex items-center gap-1 bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800/60 font-bold text-[10.5px] px-2.5 py-1.5 rounded-lg cursor-pointer"
                >
                  <Snowflake className="w-3 h-3" />
                  <span>{job.status === 'FROZEN' ? 'Odmroź' : 'Zamroź'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onCompleteAndDeleteJob(job.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-200 border border-rose-200 dark:border-rose-800/60 font-bold text-[10.5px] px-2.5 py-1.5 rounded-lg cursor-pointer"
                >
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  <span>Zatwierdź zakończenie / Usuń ogłoszenie</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
