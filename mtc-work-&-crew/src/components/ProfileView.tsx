import React, { useEffect, useState } from 'react';
import {
  Award,
  Briefcase,
  CheckCircle2,
  Cpu,
  LogOut,
  MapPin,
  Megaphone,
  Phone,
  PlusCircle,
  Save,
  Share2,
  ShieldCheck,
  Snowflake,
  Star,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  ADMIN_EMAILS,
  AnnouncementModule,
  ChatThread,
  CREATOR_INFO,
  CURRENT_USER_NAME,
  JobCompletionRecord,
  JobItem,
  MTCWORK_FACEBOOK_PAGE_URL,
  ReviewItem,
  SocialAuthProviderId,
  UserProfileDoc,
} from '../types/jobs';
import { AuthLoginPanel } from './AuthLoginPanel';
import { type DualRatingSummary, type RoleRatingStats } from '../lib/ratings';

interface ProfileViewProps {
  authReady: boolean;
  userProfile: UserProfileDoc | null;
  isAdmin: boolean;
  secondAddress: string;
  onSaveSecondAddress: (address: string) => void;
  onRunPromoAgent: () => void;
  loginRolePreference: AnnouncementModule;
  onLoginRolePreferenceChange: (role: AnnouncementModule) => void;
  onSocialLogin: (provider: SocialAuthProviderId) => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProfile: (updated: UserProfileDoc) => Promise<void>;
  onPublishWorkerCard: (profile: UserProfileDoc) => void;
  onGoToPostAd: (moduleType: AnnouncementModule) => void;
  onOpenMtcOs: () => void;
  onFreezeToggleJob: (jobId: string) => void;
  onCompleteAndDeleteJob: (jobId: string) => void;
  isLoadingProvider: SocialAuthProviderId | null;
  authError: string | null;
  myRatingSummary: { avg: string; count: number; list: ReviewItem[] };
  myDualRating?: DualRatingSummary;
  allReviews?: ReviewItem[];
  activeNegotiationJobs: JobItem[];
  myPostedJobs: JobItem[];
  completions?: JobCompletionRecord[];
  chatsByJobId: Record<string, ChatThread>;
  onOpenChat: (job: JobItem) => void;
  onOpenReview: (job: JobItem) => void;
  onOpenLegal: (type: 'TERMS' | 'PRIVACY') => void;
  walletPanel?: React.ReactNode;
  schedulePanel?: React.ReactNode;
}

const StarStrip: React.FC<{ value: number | null; sizeClass?: string }> = ({
  value,
  sizeClass = 'w-3 h-3',
}) => {
  const filled = value !== null ? Math.round(value) : 0;
  return (
    <div className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${sizeClass} ${
            n <= filled
              ? 'fill-amber-400 text-amber-500'
              : 'text-slate-300 dark:text-slate-600'
          }`}
        />
      ))}
    </div>
  );
};

const RoleRatingBreakdownCard: React.FC<{
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  stats: RoleRatingStats;
  borderClass: string;
  barClass: string;
}> = ({ title, subtitle, icon, stats, borderClass, barClass }) => (
  <div className={`rounded-xl border p-2.5 space-y-2 ${borderClass}`}>
    <div className="flex items-start justify-between gap-1.5">
      <div className="min-w-0">
        <div className="flex items-center gap-1 text-[10.5px] font-extrabold text-slate-900 dark:text-slate-50">
          {icon}
          <span className="truncate">{title}</span>
        </div>
        <div className="text-[9.5px] text-slate-500 dark:text-slate-400 truncate">
          {subtitle}
        </div>
      </div>
    </div>

    <div className="flex items-end justify-between gap-1">
      <div>
        <div className="flex items-baseline gap-1">
          <span className="text-xl font-black text-slate-900 dark:text-slate-50 tabular-nums leading-none">
            {stats.avgLabel}
          </span>
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">/ 5.0</span>
        </div>
        <div className="mt-1">
          <StarStrip value={stats.avg} sizeClass="w-2.5 h-2.5" />
        </div>
      </div>
      <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
        {stats.count} opinii
      </span>
    </div>

    {/* Compact 5★ → 1★ distribution bars */}
    <div className="space-y-0.5 pt-1 border-t border-slate-200/70 dark:border-slate-700/60">
      {[5, 4, 3, 2, 1].map((star, idx) => {
        const count = stats.distribution[idx] || 0;
        const pct = stats.count > 0 ? Math.round((count / stats.count) * 100) : 0;
        return (
          <div key={star} className="flex items-center gap-1.5 text-[9.5px] tabular-nums">
            <span className="w-3 text-slate-600 dark:text-slate-400 font-bold">{star}</span>
            <div className="flex-1 h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-700/70 overflow-hidden">
              <div
                className={`h-full rounded-full ${barClass}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="w-4 text-right text-slate-500 dark:text-slate-400">{count}</span>
          </div>
        );
      })}
    </div>
  </div>
);

export const ProfileView: React.FC<ProfileViewProps> = ({
  authReady,
  userProfile,
  isAdmin,
  secondAddress,
  onSaveSecondAddress,
  onRunPromoAgent,
  loginRolePreference,
  onLoginRolePreferenceChange,
  onSocialLogin,
  onSignOut,
  onSaveProfile,
  onPublishWorkerCard,
  onGoToPostAd,
  onOpenMtcOs,
  onFreezeToggleJob,
  onCompleteAndDeleteJob,
  isLoadingProvider,
  authError,
  myRatingSummary,
  myDualRating,
  allReviews = [],
  activeNegotiationJobs,
  myPostedJobs,
  completions = [],
  chatsByJobId,
  onOpenChat,
  onOpenReview,
  onOpenLegal,
  walletPanel,
  schedulePanel,
}) => {
  const [draft, setDraft] = useState<UserProfileDoc | null>(userProfile);
  const [profileTab, setProfileTab] = useState<AnnouncementModule>(
    userProfile?.activeRole ?? loginRolePreference
  );
  const [isSaving, setIsSaving] = useState(false);
  const [secondAddrInput, setSecondAddrInput] = useState(secondAddress);
  const [reviewRoleFilter, setReviewRoleFilter] = useState<'ALL' | 'WORKER' | 'CLIENT'>('ALL');

  useEffect(() => {
    setDraft(userProfile);
    if (userProfile) {
      setProfileTab(userProfile.activeRole);
    }
  }, [userProfile]);

  useEffect(() => {
    setSecondAddrInput(secondAddress);
  }, [secondAddress]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setIsSaving(true);
    try {
      await onSaveProfile({
        ...draft,
        activeRole: profileTab,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSwitchProfileTab = async (role: AnnouncementModule) => {
    setProfileTab(role);
    if (draft && draft.activeRole !== role) {
      const updated = { ...draft, activeRole: role };
      setDraft(updated);
      await onSaveProfile(updated);
    }
  };

  const providerBadgeLabel = (providerId?: string) => {
    if (!providerId) return 'Google';
    if (providerId.includes('facebook')) return 'Facebook';
    if (providerId.includes('apple')) return 'Apple';
    if (providerId.includes('twitter')) return 'X';
    if (providerId.includes('microsoft')) return 'Microsoft';
    return 'Google';
  };

  const fbShareHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    typeof window !== 'undefined' ? window.location.href : 'https://mtcwork.pl'
  )}&quote=${encodeURIComponent(
    'Szybkie lokalne zlecenia na 1 dzień / 1 noc w Małopolsce i na Śląsku — MTC WORK!'
  )}`;

  return (
    <div className="space-y-4 pt-1 text-xs">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
          {userProfile ? 'Mój Profil i Konta' : 'Logowanie i Profile MTC'}
        </h1>
        <div className="flex items-center gap-1.5 flex-wrap">
          {myDualRating ? (
            <>
              <span
                title="Średnia ocena jako Wykonawca"
                className="inline-flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 font-extrabold text-[10.5px] px-2 py-1 rounded-lg tabular-nums"
              >
                <Users className="w-3 h-3" />
                <span>{myDualRating.asWorker.avgLabel}</span>
                <span className="opacity-70">({myDualRating.asWorker.count})</span>
              </span>
              <span
                title="Średnia ocena jako Zleceniodawca"
                className="inline-flex items-center gap-1 bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 text-sky-800 dark:text-sky-300 font-extrabold text-[10.5px] px-2 py-1 rounded-lg tabular-nums"
              >
                <Briefcase className="w-3 h-3" />
                <span>{myDualRating.asClient.avgLabel}</span>
                <span className="opacity-70">({myDualRating.asClient.count})</span>
              </span>
            </>
          ) : (
            <span className="inline-flex items-center gap-1 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 font-extrabold text-xs px-2.5 py-1 rounded-lg tabular-nums">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
              {myRatingSummary.avg} ({myRatingSummary.count})
            </span>
          )}
        </div>
      </div>

      {/* LOGGED OUT: Dedicated Login Panel for Dam Pracę & Szukam Pracy / Zlecenia */}
      {!userProfile ? (
        <section className="bg-slate-50 dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-2xl p-3 space-y-2.5">
          {!authReady ? (
            <div className="text-center py-4 text-slate-500 dark:text-slate-400 font-semibold">
              Sprawdzanie sesji logowania...
            </div>
          ) : (
            <AuthLoginPanel
              selectedRole={loginRolePreference}
              onSelectRole={onLoginRolePreferenceChange}
              onSocialLogin={onSocialLogin}
              isLoadingProvider={isLoadingProvider}
              authError={authError}
            />
          )}
        </section>
      ) : (
        draft && (
          <>
            {/* Authenticated Account Header */}
            <section className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-2xl p-3 shadow-2xs space-y-3">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  {draft.photoURL ? (
                    <img
                      src={draft.photoURL}
                      alt={draft.displayName}
                      className="w-11 h-11 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-blue-100 dark:bg-sky-900/50 text-blue-800 dark:text-sky-200 font-extrabold text-sm flex items-center justify-center shrink-0">
                      {draft.displayName.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-sm text-slate-900 dark:text-slate-50 truncate">
                        {draft.displayName}
                      </span>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    </div>
                    <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                      {draft.email}
                    </div>
                    <div className="inline-flex items-center gap-1 mt-0.5 text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-1.5 py-0.5 rounded">
                      <UserCheck className="w-3 h-3 text-blue-600 dark:text-sky-400" />
                      <span>Konto: {providerBadgeLabel(draft.providerId)}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[10.5px] px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Wyloguj</span>
                </button>
              </div>

              {/* Dual Role Profile Switcher */}
              <div className="bg-[#131C2E] p-1 rounded-xl grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => void handleSwitchProfileTab('DAM_PRACE')}
                  className={`rounded-lg py-2 px-2 text-center transition cursor-pointer ${
                    profileTab === 'DAM_PRACE'
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'text-slate-200 hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 font-extrabold text-[11px]">
                    <Briefcase className="w-3.5 h-3.5 shrink-0" />
                    <span>PROFIL: DAM PRACĘ</span>
                  </div>
                  <div className="text-[9.5px] opacity-90 truncate">Zleceniodawca</div>
                </button>

                <button
                  type="button"
                  onClick={() => void handleSwitchProfileTab('SZUKAM_ZAJECIA')}
                  className={`rounded-lg py-2 px-2 text-center transition cursor-pointer ${
                    profileTab === 'SZUKAM_ZAJECIA'
                      ? 'bg-[#10A36C] text-white shadow'
                      : 'text-slate-200 hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 font-extrabold text-[11px]">
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    <span>SZUKAM PRACY / ZLECENIA</span>
                  </div>
                  <div className="text-[9.5px] opacity-90 truncate">Wykonawca i czas wolny</div>
                </button>
              </div>
            </section>

            {/* ADMIN MTC OS CENTRAL + 2. ADRES + PROMOCJA FB CARD */}
            {isAdmin && (
              <section className="bg-[#0F172A] text-white rounded-2xl p-3.5 space-y-3 border border-slate-800 shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="font-extrabold text-xs text-amber-300 truncate">
                        Panel Administratora MTC OS
                      </div>
                      <div className="text-[10px] text-slate-300 truncate">
                        {draft.email || ADMIN_EMAILS.join(' • ')}
                      </div>
                    </div>
                  </div>
                  <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[9.5px] font-extrabold px-2 py-0.5 rounded">
                    ADMIN
                  </span>
                </div>

                {/* 2. Adres Editor */}
                <div className="bg-slate-800/70 border border-slate-700 rounded-xl p-2.5 space-y-1.5">
                  <label htmlFor="admin-second-addr" className="block text-[10.5px] font-bold text-amber-300">
                    2. adres wyświetlany na pasku lokalizacji
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="admin-second-addr"
                      type="text"
                      value={secondAddrInput}
                      onChange={(e) => setSecondAddrInput(e.target.value)}
                      placeholder="np. Bukowno, ul. Kolejowa 12"
                      className="flex-1 min-w-0 bg-slate-900 border border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      onClick={() => onSaveSecondAddress(secondAddrInput.trim())}
                      className="bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] px-2.5 py-1.5 rounded-lg shrink-0 cursor-pointer"
                    >
                      Zapisz
                    </button>
                  </div>
                </div>

                {/* Promo Agent & Safe FB Group Share */}
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={fbShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-[11px] py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition"
                  >
                    <Share2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Publikuj na grupie FB</span>
                  </a>
                  <button
                    type="button"
                    onClick={onRunPromoAgent}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Megaphone className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Agent promocji</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onOpenMtcOs}
                  className="w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Cpu className="w-4 h-4" />
                  <span>Otwórz Centralną Aplikację MTC OS</span>
                </button>
              </section>
            )}

            {/* PROFILE EDITOR FORM */}
            <form
              onSubmit={handleSave}
              className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-2xl p-3 space-y-2.5 shadow-2xs"
            >
              {profileTab === 'DAM_PRACE' ? (
                <>
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
                      Profil Zleceniodawcy — Dam pracę
                    </h2>
                    <button
                      type="button"
                      onClick={() => onGoToPostAd('DAM_PRACE')}
                      className="text-[11px] font-bold text-[#0284c7] dark:text-sky-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Wystaw zlecenie</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
                        Imię / Firma
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={draft.damPrace.companyOrName}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            damPrace: { ...draft.damPrace, companyOrName: e.target.value },
                          })
                        }
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
                        Domyślne miasto
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={draft.damPrace.defaultCity}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            city: e.target.value,
                            damPrace: { ...draft.damPrace, defaultCity: e.target.value },
                          })
                        }
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
                      Preferowany kontakt z wykonawcą
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={draft.damPrace.preferredContact}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          damPrace: { ...draft.damPrace, preferredContact: e.target.value },
                        })
                      }
                      placeholder="np. Czat w aplikacji / telefon po akceptacji"
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
                      Opis zleceń i wymagań
                    </label>
                    <textarea
                      rows={2}
                      maxLength={400}
                      value={draft.damPrace.bio}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          damPrace: { ...draft.damPrace, bio: e.target.value },
                        })
                      }
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  <div className="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl p-2.5 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Twoje wystawione ogłoszenia:
                    </span>
                    <span className="font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                      {myPostedJobs.length}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
                      Profil Wykonawcy — Szukam pracy / zlecenia
                    </h2>
                    <label className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 px-2 py-1 rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.szukamPracy.availableNow}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            szukamPracy: {
                              ...draft.szukamPracy,
                              availableNow: e.target.checked,
                            },
                          })
                        }
                        className="accent-emerald-600"
                      />
                      <span>Dostępny</span>
                    </label>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
                      Nagłówek (czym się zajmujesz?)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={draft.szukamPracy.headline}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          szukamPracy: { ...draft.szukamPracy, headline: e.target.value },
                        })
                      }
                      placeholder="np. Złota rączka • montaż mebli, elektryka"
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
                        Stawka bazowa (zł/h)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={10000}
                        value={draft.szukamPracy.hourlyRatePln}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            szukamPracy: {
                              ...draft.szukamPracy,
                              hourlyRatePln: Number(e.target.value) || 0,
                            },
                          })
                        }
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
                        Miasto działania
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={draft.city}
                        onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
                      Kiedy masz czas wolny?
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={draft.szukamPracy.availability}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          szukamPracy: { ...draft.szukamPracy, availability: e.target.value },
                        })
                      }
                      placeholder="np. Po 16:00 i w weekendy"
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
                      Umiejętności i doświadczenie
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      value={draft.szukamPracy.skillsText}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          szukamPracy: { ...draft.szukamPracy, skillsText: e.target.value },
                        })
                      }
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
                      O mnie (widoczne przy ogłoszeniach)
                    </label>
                    <textarea
                      rows={2}
                      maxLength={400}
                      value={draft.szukamPracy.bio}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          szukamPracy: { ...draft.szukamPracy, bio: e.target.value },
                        })
                      }
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => onPublishWorkerCard(draft)}
                    className="w-full bg-[#10A36C] hover:bg-emerald-600 text-white font-extrabold text-[11px] py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Opublikuj wizytówkę na mapie (Czas wolny)</span>
                  </button>
                </>
              )}

              <button
                type="submit"
                disabled={isSaving}
                className="w-full bg-slate-900 dark:bg-[#0284c7] hover:bg-slate-800 dark:hover:bg-[#0369a1] disabled:opacity-60 text-white font-bold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Zapisywanie...' : 'Zapisz zmiany profilu'}</span>
              </button>
            </form>
          </>
        )
      )}

      {/* Subkonto MTC & Harmonogram pracy */}
      {walletPanel}
      {schedulePanel}

      {/* Ratings & Reviews Summary: Dual Averages for Workers & Clients */}
      {(() => {
        const fallbackStats: RoleRatingStats = {
          avg: myRatingSummary.count > 0 ? Number(myRatingSummary.avg) : null,
          avgLabel: myRatingSummary.count > 0 ? myRatingSummary.avg : '—',
          count: myRatingSummary.count,
          distribution: [0, 0, 0, 0, 0],
        };
        const workerStats = myDualRating?.asWorker ?? fallbackStats;
        const clientStats = myDualRating?.asClient ?? fallbackStats;
        const overallStats = myDualRating?.overall ?? fallbackStats;
        const fullList = myDualRating?.list ?? myRatingSummary.list;
        const filteredReviews =
          reviewRoleFilter === 'WORKER'
            ? fullList.filter((r) => r.partyRole === 'CLIENT_TO_WORKER')
            : reviewRoleFilter === 'CLIENT'
              ? fullList.filter((r) => r.partyRole === 'WORKER_TO_CLIENT')
              : fullList;

        return (
          <section className="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 rounded-2xl p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span className="truncate">{userProfile?.displayName || CURRENT_USER_NAME}</span>
                </div>
                <div className="text-[10.5px] text-slate-600 dark:text-slate-400">
                  Średnie oceny jako Wykonawca i Zleceniodawca
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-base font-black text-slate-900 dark:text-slate-50 tabular-nums leading-tight">
                  {overallStats.avgLabel} / 5.0
                </div>
                <div className="text-[10px] text-slate-600 dark:text-slate-400 tabular-nums">
                  Łącznie: {overallStats.count} opinii
                </div>
              </div>
            </div>

            {/* Separate Side-by-Side Cards: Worker vs Client Average Ratings */}
            <div className="grid grid-cols-2 gap-2">
              <RoleRatingBreakdownCard
                title="Wykonawca"
                subtitle="Oceny od zleceniodawców"
                icon={<Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                stats={workerStats}
                borderClass="bg-white/95 dark:bg-[#13232c] border-emerald-200 dark:border-emerald-800/60"
                barClass="bg-emerald-500"
              />
              <RoleRatingBreakdownCard
                title="Zleceniodawca"
                subtitle="Oceny od wykonawców"
                icon={<Briefcase className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />}
                stats={clientStats}
                borderClass="bg-white/95 dark:bg-[#122033] border-sky-200 dark:border-sky-800/60"
                barClass="bg-sky-500"
              />
            </div>

            {/* Filterable Reviews List */}
            <div className="space-y-2 pt-1.5 border-t border-amber-200/80 dark:border-amber-800/40">
              <div className="flex items-center gap-1 bg-white/70 dark:bg-slate-900/60 p-0.5 rounded-xl border border-amber-200/60 dark:border-slate-700/60">
                {(
                  [
                    { id: 'ALL' as const, label: `Wszystkie (${overallStats.count})` },
                    { id: 'WORKER' as const, label: `Wykonawca (${workerStats.count})` },
                    { id: 'CLIENT' as const, label: `Zleceniodawca (${clientStats.count})` },
                  ]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setReviewRoleFilter(tab.id)}
                    className={`flex-1 py-1.5 px-1.5 rounded-lg text-[10px] font-bold cursor-pointer transition ${
                      reviewRoleFilter === tab.id
                        ? 'bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {filteredReviews.length === 0 ? (
                <p className="text-[11px] text-slate-600 dark:text-slate-400 bg-white/80 dark:bg-[#1e293b] rounded-xl p-2.5 text-center">
                  Brak opinii w tej kategorii. Wystawiaj i zbieraj oceny po każdym zakończonym zleceniu.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {filteredReviews.slice(0, 6).map((rev) => {
                    const isWorkerRating = rev.partyRole === 'CLIENT_TO_WORKER';
                    return (
                      <div
                        key={rev.id}
                        className="bg-white/95 dark:bg-[#1e293b] border border-slate-200/80 dark:border-[#283548] rounded-xl p-2.5 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-bold text-slate-900 dark:text-slate-100 text-[11px] truncate">
                              {rev.authorName}
                            </span>
                            <span
                              className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                                isWorkerRating
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                              }`}
                            >
                              {isWorkerRating ? 'Wykonawca' : 'Zleceniodawca'}
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-extrabold tabular-nums text-[11px] shrink-0">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                            {rev.rating}.0
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {rev.jobTitle} &bull; {rev.createdAt}
                        </div>
                        <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-snug">
                          {rev.comment}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        );
      })()}

      {/* My Posted Ads (Freeze / Immediate Complete & Archive Delete) */}
      {myPostedJobs.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
            Moje dodane ogłoszenia ({myPostedJobs.length})
          </h2>
          {myPostedJobs.map((job) => (
            <div
              key={`mine-${job.id}`}
              className="border border-slate-200 dark:border-[#283548] rounded-xl p-2.5 bg-white dark:bg-[#1e293b] space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 dark:text-slate-50 truncate">
                    {job.title}
                  </div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    {job.city} &bull; {job.priceLabel} &bull;{' '}
                    {job.autoDeleteOnComplete !== false ? 'Auto-kasowanie po realizacji' : 'Ręczne'}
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
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onFreezeToggleJob(job.id)}
                  className="inline-flex items-center gap-1 bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800/60 font-bold text-[10.5px] px-2.5 py-1.5 rounded-lg cursor-pointer"
                >
                  <Snowflake className="w-3 h-3" />
                  <span>{job.status === 'FROZEN' ? 'Odmroź' : 'Zamroź'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onCompleteAndDeleteJob(job.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-200 border border-rose-200 dark:border-rose-800/60 font-bold text-[10.5px] px-2.5 py-1.5 rounded-lg cursor-pointer"
                >
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  <span>Zatwierdź zakończenie / Usuń ogłoszenie</span>
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Active Chats & Negotiations */}
      <section className="space-y-2">
        <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
          Aktywne czaty i negocjacje ({activeNegotiationJobs.length})
        </h2>
        {activeNegotiationJobs.length === 0 ? (
          <p className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3">
            Przyjmij zlecenie, skontaktuj się z osobą w czasie wolnym lub dodaj własne ogłoszenie,
            aby rozpocząć czat i negocjację ceny.
          </p>
        ) : (
          activeNegotiationJobs.map((job) => {
            const thread = chatsByJobId[job.id];
            return (
              <div
                key={job.id}
                className="border border-slate-200 dark:border-[#283548] rounded-xl p-2.5 flex items-center justify-between gap-2 bg-white dark:bg-[#1e293b]"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 dark:text-slate-50 truncate">
                    {job.title}
                  </div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                    {job.counterpartyName} &bull;{' '}
                    {thread?.negotiationStatus === 'FINALIZED'
                      ? `Ustalono: ${thread.agreedAmountPln} zł`
                      : job.priceLabel}
                    {thread?.timingStatus === 'FINALIZED' && thread.agreedTimingLabel
                      ? ` • Termin: ${thread.agreedTimingLabel}`
                      : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenChat(job)}
                    className="bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-[10.5px] px-2.5 py-1.5 rounded-lg cursor-pointer"
                  >
                    Czat
                  </button>
                  {(job.status === 'ACCEPTED' || job.status === 'COMPLETED') && (
                    <button
                      type="button"
                      onClick={() => onOpenReview(job)}
                      className="bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 font-bold text-[10.5px] px-2 py-1.5 rounded-lg cursor-pointer"
                    >
                      Oceń
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* Zakończone zlecenia do oceny */}
      {completions.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
            Zakończone zlecenia ({completions.length})
          </h2>
          <div className="space-y-1.5">
            {completions.slice(0, 8).map((cmp) => {
              const jobReviews = allReviews.filter((r) => r.jobId === cmp.jobId);
              const myReview = jobReviews.find((r) =>
                cmp.moduleType === 'DAM_PRACE'
                  ? r.partyRole === 'CLIENT_TO_WORKER'
                  : r.partyRole === 'WORKER_TO_CLIENT'
              );
              const reviewStub: JobItem = {
                id: cmp.jobId,
                moduleType: cmp.moduleType,
                title: cmp.jobTitle,
                city: cmp.city,
                distanceKm: 0,
                tag: 'Zakończone',
                whenLabel: cmp.createdAt,
                priceLabel: `${cmp.amountPln} zł`,
                baseAmountPln: cmp.amountPln,
                blikSupportText: 'BLIK',
                status: 'COMPLETED',
                isUserPosted: cmp.moduleType === 'DAM_PRACE',
                counterpartyName: cmp.counterpartyName || 'Partner MTC Work',
                counterpartyRole: cmp.moduleType === 'DAM_PRACE' ? 'Wykonawca' : 'Zleceniodawca',
                pinX: '50%',
                pinY: '50%',
                pinBadge: `${cmp.amountPln} zł`,
                pinColor: 'emerald',
                lat: 50.2812,
                lng: 19.5597,
              };
              return (
                <div
                  key={cmp.id}
                  className="border border-emerald-200 dark:border-emerald-800/50 bg-emerald-50/60 dark:bg-emerald-950/25 rounded-xl p-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                      {cmp.jobTitle}
                    </div>
                    <div className="text-[10.5px] text-slate-600 dark:text-slate-400 truncate">
                      {cmp.city} &bull; {cmp.amountPln} zł &bull;{' '}
                      {cmp.counterpartyName || 'Partner'} &bull; {cmp.createdAt}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenReview(reviewStub)}
                    className={`font-extrabold text-[10.5px] px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                      myReview
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                    }`}
                  >
                    <Star
                      className={`w-3 h-3 ${
                        myReview ? 'fill-white text-white' : 'fill-slate-950 text-slate-950'
                      }`}
                    />
                    <span>{myReview ? `Oceniono ${myReview.rating}/5` : 'Oceń'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Creator & Contact */}
      <section className="space-y-2">
        <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50">Twórca i Kontakt</h2>
        <div className="border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-1.5 bg-slate-50 dark:bg-[#1e293b] text-slate-700 dark:text-slate-200">
          <div>
            Twórca platformy: <strong>{CREATOR_INFO.name}</strong>
          </div>
          <div className="flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span>Kontakt:</span>
            <strong className="tabular-nums">{CREATOR_INFO.contactPhone}</strong>
          </div>
          <div>
            E-mail: <strong>{CREATOR_INFO.email}</strong>
          </div>
          <div>
            Facebook MTC WORK:{' '}
            <a
              href={MTCWORK_FACEBOOK_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#1877F2] dark:text-sky-400 hover:underline"
            >
              facebook.com/MTCwork
            </a>
          </div>
          <div>
            Datek BLIK na telefon:{' '}
            <strong className="tabular-nums">{CREATOR_INFO.blikPhone}</strong>
          </div>
          <div>
            SMS Premium: <strong>{CREATOR_INFO.smsPremiumLabel}</strong>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onOpenLegal('TERMS')}
            className="flex-1 border border-slate-300 dark:border-[#283548] rounded-xl py-2 font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Regulamin (DSA)
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('PRIVACY')}
            className="flex-1 border border-slate-300 dark:border-[#283548] rounded-xl py-2 font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Polityka Prywatności i Cookies
          </button>
        </div>
      </section>
    </div>
  );
};
