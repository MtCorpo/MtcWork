import React, { useMemo, useState } from 'react';
import {
  Bell,
  Briefcase,
  CheckCheck,
  MapPin,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  AnnouncementModule,
  JobNotificationItem,
} from '../types/jobs';

interface NotificationsModalProps {
  isOpen: boolean;
  isLoggedIn: boolean;
  defaultRoleTab: AnnouncementModule;
  notifications: JobNotificationItem[];
  onClose: () => void;
  onMarkRead: (notifId: string) => void;
  onMarkAllRead: (roleTab: AnnouncementModule) => void;
  onJumpToJob: (jobId?: string, roleTab?: AnnouncementModule) => void;
  onOpenAuth: () => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  isLoggedIn,
  defaultRoleTab,
  notifications,
  onClose,
  onMarkRead,
  onMarkAllRead,
  onJumpToJob,
  onOpenAuth,
}) => {
  const [roleTab, setRoleTab] = useState<AnnouncementModule>(defaultRoleTab);

  const damPraceUnread = useMemo(
    () =>
      notifications.filter(
        (n) => !n.isRead && (n.targetRole === 'DAM_PRACE' || n.targetRole === 'ALL')
      ).length,
    [notifications]
  );

  const workerUnread = useMemo(
    () =>
      notifications.filter(
        (n) => !n.isRead && (n.targetRole === 'SZUKAM_ZAJECIA' || n.targetRole === 'ALL')
      ).length,
    [notifications]
  );

  const visibleList = useMemo(
    () =>
      notifications.filter(
        (n) => n.targetRole === roleTab || n.targetRole === 'ALL'
      ),
    [notifications, roleTab]
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-modal-title"
    >
      <div className="bg-white dark:bg-[#111827] rounded-t-2xl sm:rounded-2xl max-w-[430px] w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden border border-transparent dark:border-[#283548]">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-[#283548] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-sky-900/50 text-blue-700 dark:text-sky-300 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 id="notifications-modal-title" className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                Powiadomienia o ofertach pracy
              </h2>
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                Osobne alerty dla Zleceniodawców i Zleceniobiorców
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij powiadomienia"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isLoggedIn ? (
          <div className="p-5 text-center space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
              <Bell className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
                Powiadomienia dostępne po zalogowaniu
              </h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Zaloguj się jako Zleceniodawca (Dam pracę) lub Zleceniobiorca (Szukam pracy /
                zlecenia), aby otrzymywać alerty o nowych zleceniach, stawkach i realizacjach.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
              className="w-full bg-[#0284c7] hover:bg-[#0369a1] text-white font-extrabold text-xs py-2.5 rounded-xl cursor-pointer"
            >
              Zaloguj się teraz
            </button>
          </div>
        ) : (
          <>
            {/* Separate Role Tabs: Zleceniodawca vs Zleceniobiorca */}
            <div className="p-2.5 bg-slate-50 dark:bg-[#1e293b] border-b border-slate-200 dark:border-[#283548] space-y-2">
              <div className="bg-[#131C2E] p-1 rounded-xl grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setRoleTab('DAM_PRACE')}
                  className={`rounded-lg py-1.5 px-2 text-center transition cursor-pointer ${
                    roleTab === 'DAM_PRACE'
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'text-slate-200 hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 font-extrabold text-[11px]">
                    <Briefcase className="w-3.5 h-3.5 shrink-0" />
                    <span>Zleceniodawca ({damPraceUnread})</span>
                  </div>
                  <div className="text-[9.5px] opacity-90 truncate">Dam pracę</div>
                </button>

                <button
                  type="button"
                  onClick={() => setRoleTab('SZUKAM_ZAJECIA')}
                  className={`rounded-lg py-1.5 px-2 text-center transition cursor-pointer ${
                    roleTab === 'SZUKAM_ZAJECIA'
                      ? 'bg-[#10A36C] text-white shadow'
                      : 'text-slate-200 hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 font-extrabold text-[11px]">
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    <span>Zleceniobiorca ({workerUnread})</span>
                  </div>
                  <div className="text-[9.5px] opacity-90 truncate">Szukam pracy</div>
                </button>
              </div>

              <div className="flex items-center justify-between px-1">
                <span className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">
                  {roleTab === 'DAM_PRACE'
                    ? 'Zgłoszenia, wykonawcy i statusy zleceń'
                    : 'Nowe oferty pracy w Twojej okolicy'}
                </span>
                <button
                  type="button"
                  onClick={() => onMarkAllRead(roleTab)}
                  className="inline-flex items-center gap-1 text-[10.5px] font-bold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Oznacz przeczytane</span>
                </button>
              </div>
            </div>

            {/* Notification Feed */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {visibleList.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500 dark:text-slate-400">
                  Brak nowych powiadomień w tej roli.
                </div>
              ) : (
                visibleList.map((notif) => (
                  <div
                    key={notif.id}
                    className={`rounded-xl border p-3 space-y-1.5 transition ${
                      notif.isRead
                        ? 'bg-white dark:bg-[#1e293b] border-slate-200 dark:border-[#283548]'
                        : roleTab === 'DAM_PRACE'
                          ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700/60 shadow-2xs'
                          : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700/60 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Sparkles
                          className={`w-3.5 h-3.5 shrink-0 ${
                            roleTab === 'DAM_PRACE' ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        />
                        <h3 className="text-xs font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
                          {notif.title}
                        </h3>
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 shrink-0">{notif.createdAt}</span>
                    </div>

                    <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">{notif.body}</p>

                    <div className="flex items-center justify-between pt-1">
                      {notif.city ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 dark:text-slate-400">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {notif.city}
                        </span>
                      ) : (
                        <span />
                      )}

                      <div className="flex items-center gap-2">
                        {!notif.isRead && (
                          <button
                            type="button"
                            onClick={() => onMarkRead(notif.id)}
                            className="text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                          >
                            Przeczytane
                          </button>
                        )}
                        {notif.jobId && (
                          <button
                            type="button"
                            onClick={() => {
                              onMarkRead(notif.id);
                              onJumpToJob(
                                notif.jobId,
                                roleTab === 'DAM_PRACE' ? 'SZUKAM_ZAJECIA' : 'DAM_PRACE'
                              );
                            }}
                            className="bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-[10px] px-2.5 py-1 rounded-lg cursor-pointer"
                          >
                            Zobacz ofertę
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
