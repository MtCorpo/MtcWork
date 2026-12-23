import React, { useMemo } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Play,
  Square,
  Wallet,
} from 'lucide-react';
import type { JobItem } from '../types/jobs';
import { CountryFlag } from './CountryFlag';

interface WorkSchedulePanelProps {
  jobs: JobItem[];
  onCheckIn: (jobId: string) => void;
  onCheckOut: (jobId: string) => void;
  onOpenChat: (job: JobItem) => void;
  onQuickSettle: (job: JobItem) => void;
}

export const WorkSchedulePanel: React.FC<WorkSchedulePanelProps> = ({
  jobs,
  onCheckIn,
  onCheckOut,
  onOpenChat,
  onQuickSettle,
}) => {
  const scheduledJobs = useMemo(
    () =>
      jobs.filter(
        (j) =>
          j.status === 'ACCEPTED' ||
          j.isUserPosted ||
          Boolean(j.workSchedule)
      ),
    [jobs]
  );

  const totalHoursPlanned = useMemo(
    () =>
      scheduledJobs.reduce(
        (sum, j) => sum + (j.workSchedule?.hoursCount ?? 0),
        0
      ),
    [scheduledJobs]
  );

  const totalMinutesLogged = useMemo(
    () =>
      scheduledJobs.reduce(
        (sum, j) => sum + (j.workSchedule?.actualMinutesWorked ?? 0),
        0
      ),
    [scheduledJobs]
  );

  return (
    <section
      aria-label="Harmonogram i czas pracy"
      className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 space-y-2.5 shadow-2xs"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-1.5">
            <CalendarClock className="w-4 h-4 text-[#0284c7] dark:text-sky-400 shrink-0" />
            <span>Harmonogram i czas pracy</span>
          </h2>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
            Zmiany dla zleceń krótkoterminowych (praca w różnych miejscach i krajach).
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
          <span className="px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/50 text-[#0284c7] dark:text-sky-300 border border-sky-200 dark:border-sky-800/60 text-[10px] font-extrabold">
            {totalHoursPlanned} h plan
          </span>
          {totalMinutesLogged > 0 && (
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 text-[10px] font-extrabold">
              {(totalMinutesLogged / 60).toFixed(1)} h zalicz.
            </span>
          )}
        </div>
      </div>

      {scheduledJobs.length === 0 ? (
        <div className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#0f172a] border border-dashed border-slate-200 dark:border-[#283548] rounded-xl p-3 text-center">
          Brak zaplanowanych zmian. Przyjmij zlecenie lub dodaj ogłoszenie z harmonogramem godzin.
        </div>
      ) : (
        <div className="space-y-2">
          {scheduledJobs.slice(0, 6).map((job) => {
            const ws = job.workSchedule;
            const isCheckedIn = Boolean(ws?.checkedInAt && !ws?.checkedOutAt);
            const isCheckedOut = Boolean(ws?.checkedOutAt);
            const country = job.countryCode ?? 'PL';

            return (
              <div
                key={`sched-${job.id}`}
                className="bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-[#283548] rounded-xl p-2.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <CountryFlag code={country} className="w-4 h-2.5" />
                      <span className="font-extrabold text-[11.5px] text-slate-900 dark:text-slate-50 truncate">
                        {job.title}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Clock className="w-3 h-3 text-amber-500 shrink-0" />
                        <span>
                          {ws
                            ? `${ws.dateLabel} • ${ws.startTime}–${ws.endTime} (${ws.hoursCount} h)`
                            : job.whenLabel}
                        </span>
                      </span>
                      <span>&bull;</span>
                      <span>{job.city}</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                    {job.finalizedAmountPln ?? job.baseAmountPln} zł
                  </span>
                </div>

                {isCheckedIn && ws?.checkedInAt && (
                  <div className="text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-lg px-2 py-1 flex items-center gap-1.5 tabular-nums">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    <span>
                      Zmiana trwa od {new Date(ws.checkedInAt).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                )}

                {isCheckedOut && (
                  <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-lg px-2 py-1 flex items-center gap-1 tabular-nums">
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    <span>
                      Zakończono • Zarejestrowano {ws?.actualMinutesWorked ?? 0} min pracy
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  {!isCheckedIn && !isCheckedOut && (
                    <button
                      type="button"
                      onClick={() => onCheckIn(job.id)}
                      className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] px-2.5 py-1.5 rounded-lg cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                      <span>Start zmiany</span>
                    </button>
                  )}

                  {isCheckedIn && (
                    <button
                      type="button"
                      onClick={() => onCheckOut(job.id)}
                      className="inline-flex items-center gap-1 bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10px] px-2.5 py-1.5 rounded-lg cursor-pointer"
                    >
                      <Square className="w-3 h-3" />
                      <span>Zakończ zmianę</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onQuickSettle(job)}
                    className="inline-flex items-center gap-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[10px] px-2.5 py-1.5 rounded-lg cursor-pointer"
                  >
                    <Wallet className="w-3 h-3" />
                    <span>Rozlicz ekspresowo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenChat(job)}
                    className="ml-auto text-[10px] font-bold text-[#0284c7] dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    Czat
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
