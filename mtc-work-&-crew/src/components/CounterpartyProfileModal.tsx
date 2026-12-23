import React, { useState } from 'react';
import { Briefcase, Star, UserCheck, Users, X } from 'lucide-react';
import { ReviewItem } from '../types/jobs';
import { computeDualRatingSummary, type RoleRatingStats } from '../lib/ratings';

interface CounterpartyProfileModalProps {
  profileName: string | null;
  roleLabel?: string;
  reviews: ReviewItem[];
  onClose: () => void;
}

const StarRow: React.FC<{ value: number | null; sizeClass?: string }> = ({
  value,
  sizeClass = 'w-3 h-3',
}) => {
  const filled = value !== null ? Math.round(value) : 0;
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`${sizeClass} ${
            i <= filled
              ? 'fill-amber-400 text-amber-500'
              : 'text-slate-300 dark:text-slate-600'
          }`}
        />
      ))}
    </div>
  );
};

const MiniRoleCard: React.FC<{
  title: string;
  icon: React.ReactNode;
  stats: RoleRatingStats;
  accentClass: string;
}> = ({ title, icon, stats, accentClass }) => (
  <div className={`rounded-xl border p-2.5 space-y-1 ${accentClass}`}>
    <div className="flex items-center gap-1 text-[10px] font-extrabold text-slate-700 dark:text-slate-200">
      {icon}
      <span className="truncate">{title}</span>
    </div>
    <div className="flex items-baseline gap-1">
      <span className="text-lg font-extrabold text-slate-900 dark:text-slate-50 tabular-nums leading-none">
        {stats.avgLabel}
      </span>
      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">/ 5.0</span>
    </div>
    <StarRow value={stats.avg} sizeClass="w-2.5 h-2.5" />
    <div className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
      {stats.count === 0 ? 'Brak ocen' : `${stats.count} opinii`}
    </div>
  </div>
);

export const CounterpartyProfileModal: React.FC<CounterpartyProfileModalProps> = ({
  profileName,
  roleLabel = 'Profil użytkownika MTC',
  reviews,
  onClose,
}) => {
  const [filter, setFilter] = useState<'ALL' | 'WORKER' | 'CLIENT'>('ALL');

  if (!profileName) return null;

  const summary = computeDualRatingSummary(reviews, [profileName]);
  const visibleReviews =
    filter === 'WORKER'
      ? summary.list.filter((r) => r.partyRole === 'CLIENT_TO_WORKER')
      : filter === 'CLIENT'
        ? summary.list.filter((r) => r.partyRole === 'WORKER_TO_CLIENT')
        : summary.list;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="counterparty-profile-title"
    >
      <div className="bg-white dark:bg-[#111827] rounded-t-2xl sm:rounded-2xl max-w-[430px] w-full max-h-[85vh] overflow-y-auto p-4 space-y-3.5 text-xs text-slate-700 dark:text-slate-200 shadow-2xl border border-transparent dark:border-[#283548]">
        <div className="flex items-start justify-between border-b border-slate-200 dark:border-[#283548] pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-sky-900/50 border border-blue-200 dark:border-sky-800 flex items-center justify-center text-blue-700 dark:text-sky-300 font-extrabold text-sm">
              {profileName.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <h3
                id="counterparty-profile-title"
                className="font-extrabold text-sm text-slate-900 dark:text-slate-50"
              >
                {profileName}
              </h3>
              <div className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <UserCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>{roleLabel}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij profil"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dual Average Ratings: Worker & Client */}
        <div className="grid grid-cols-2 gap-2">
          <MiniRoleCard
            title="Jako Wykonawca"
            icon={<Users className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />}
            stats={summary.asWorker}
            accentClass="bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/50"
          />
          <MiniRoleCard
            title="Jako Zleceniodawca"
            icon={<Briefcase className="w-3 h-3 text-sky-600 dark:text-sky-400 shrink-0" />}
            stats={summary.asClient}
            accentClass="bg-sky-50/70 dark:bg-sky-950/25 border-sky-200 dark:border-sky-800/50"
          />
        </div>

        <div className="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl px-3 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
              Średnia łączna:
            </span>
            <StarRow value={summary.overall.avg} />
          </div>
          <span className="font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
            {summary.overall.avgLabel} ({summary.overall.count})
          </span>
        </div>

        {/* Filter tabs */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#1e293b] p-1 rounded-xl">
          {(
            [
              { id: 'ALL' as const, label: `Wszystkie (${summary.overall.count})` },
              { id: 'WORKER' as const, label: `Wykonawca (${summary.asWorker.count})` },
              { id: 'CLIENT' as const, label: `Zleceniodawca (${summary.asClient.count})` },
            ]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`flex-1 py-1.5 px-1.5 rounded-lg text-[10px] font-bold cursor-pointer transition ${
                filter === tab.id
                  ? 'bg-white dark:bg-[#0284c7] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {visibleReviews.length === 0 ? (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3">
              Brak pisemnych opinii w tej kategorii. Zostań pierwszą osobą po zakończeniu zlecenia.
            </p>
          ) : (
            visibleReviews.map((rev) => {
              const isWorkerRating = rev.partyRole === 'CLIENT_TO_WORKER';
              return (
                <div
                  key={rev.id}
                  className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-1 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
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
                    <span className="inline-flex items-center gap-0.5 font-extrabold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                      {rev.rating}.0
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Zlecenie: {rev.jobTitle} &bull; {rev.createdAt}
                  </div>
                  <p className="text-[11.5px] text-slate-700 dark:text-slate-300 leading-relaxed pt-0.5">
                    {rev.comment}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
