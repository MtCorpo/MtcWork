import React, { useState } from 'react';
import { Bell, ChevronDown, Cpu, Moon, Sun } from 'lucide-react';
import { AppLanguage, UserProfileDoc } from '../types/jobs';
import { APP_LANGUAGES, getLanguageMeta } from '../lib/i18n';
import { CountryFlag } from './CountryFlag';

interface TopBarProps {
  userProfile: UserProfileDoc | null;
  isAdmin: boolean;
  theme: 'light' | 'dark';
  language: AppLanguage;
  unreadNotificationsCount: number;
  onToggleTheme: () => void;
  onChangeLanguage: (lang: AppLanguage) => void;
  onMenuClick: () => void;
  onOpenAuth: () => void;
  onOpenNotifications: () => void;
  onOpenMtcOs: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  userProfile,
  isAdmin,
  theme,
  language,
  unreadNotificationsCount,
  onToggleTheme,
  onChangeLanguage,
  onMenuClick,
  onOpenAuth,
  onOpenNotifications,
  onOpenMtcOs,
}) => {
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const activeLang = getLanguageMeta(language);

  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#050d1e]/92 backdrop-blur-md border-b border-slate-200 dark:border-cyan-400/25 px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors shadow-sm dark:shadow-[0_6px_28px_rgba(34,211,238,0.14)]">
      {/* Brand Left: glowing MW square badge + MTC WORK / WORLD */}
      <button
        type="button"
        onClick={onMenuClick}
        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer shrink-0"
        aria-label="MTC WORK WORLD — Otwórz profil lub menu"
      >
        <span
          className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-300 via-sky-400 to-cyan-600 text-slate-950 font-black text-[13.5px] tracking-tighter flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(34,211,238,0.6)] border border-cyan-100/80"
          aria-hidden="true"
        >
          MW
        </span>
        <div className="min-w-0 leading-[1.06]">
          <div className="font-black text-[13px] tracking-wide text-slate-900 dark:text-white whitespace-nowrap">
            MTC WORK <span className="text-cyan-500 dark:text-cyan-400">/</span>
          </div>
          <div className="font-black text-[12.5px] tracking-wider text-sky-600 dark:text-cyan-300 whitespace-nowrap">
            WORLD
          </div>
        </div>
      </button>

      {/* Right Controls matching reference graphic proportions */}
      <div className="flex items-center gap-1.5 shrink-0">
        {isAdmin && (
          <button
            type="button"
            onClick={onOpenMtcOs}
            title="Panel Centralny MTC OS"
            className="bg-slate-900 dark:bg-amber-400 hover:bg-slate-800 dark:hover:bg-amber-300 text-amber-300 dark:text-slate-950 font-extrabold text-[9.5px] px-2 py-1.5 rounded-full inline-flex items-center gap-1 cursor-pointer transition whitespace-nowrap shrink-0"
          >
            <Cpu className="w-3 h-3" />
            <span>OS</span>
          </button>
        )}

        {/* Language selector pill */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setLangMenuOpen((prev) => !prev)}
            title="Language / Język"
            aria-expanded={langMenuOpen}
            className="h-8 px-2.5 rounded-full border border-slate-300 dark:border-cyan-400/40 bg-slate-50 dark:bg-[#0c1d38] hover:bg-slate-100 dark:hover:bg-[#132b50] text-slate-800 dark:text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition whitespace-nowrap"
          >
            <CountryFlag code={activeLang.flagCode} className="w-3.5 h-2.5" />
            <span>{activeLang.short}</span>
            <ChevronDown className="w-3 h-3 opacity-80" />
          </button>

          {langMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-36 rounded-2xl bg-white dark:bg-[#09152b] border border-slate-200 dark:border-cyan-400/40 shadow-2xl overflow-hidden z-40"
            >
              {APP_LANGUAGES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onChangeLanguage(item.code);
                    setLangMenuOpen(false);
                  }}
                  className={`w-full px-3 py-2 text-[11px] font-bold flex items-center justify-between hover:bg-slate-100 dark:hover:bg-cyan-950/60 cursor-pointer transition ${
                    language === item.code
                      ? 'bg-sky-50 dark:bg-cyan-950/80 text-[#0284c7] dark:text-cyan-300'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <CountryFlag code={item.flagCode} className="w-4 h-2.5" />
                    <span>{item.nativeName}</span>
                  </span>
                  <span className="text-[9.5px] opacity-70">{item.short}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications bell */}
        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label="Powiadomienia o ofertach pracy"
          className="relative w-8 h-8 rounded-full border border-slate-300 dark:border-cyan-400/30 bg-slate-50 dark:bg-[#0c1d38] hover:bg-slate-100 dark:hover:bg-[#132b50] text-slate-700 dark:text-cyan-200 flex items-center justify-center transition cursor-pointer shrink-0"
        >
          <Bell className="w-3.5 h-3.5" />
          {userProfile && unreadNotificationsCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center tabular-nums">
              {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
            </span>
          )}
        </button>

        {/* Sun / Moon theme toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Przełącz na tryb jasny' : 'Przełącz na tryb ciemny'}
          title={theme === 'dark' ? 'Tryb jasny' : 'Tryb ciemny'}
          className="w-8 h-8 rounded-full border border-slate-300 dark:border-amber-400/45 bg-slate-50 dark:bg-[#141f35] hover:bg-slate-100 dark:hover:bg-[#1f2e4a] text-slate-700 dark:text-amber-300 flex items-center justify-center transition cursor-pointer shrink-0 dark:shadow-[0_0_12px_rgba(251,191,36,0.28)]"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Primary glowing cyan Konto button */}
        {userProfile ? (
          <button
            type="button"
            onClick={onMenuClick}
            className="flex items-center gap-1.5 bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-400 hover:to-sky-400 text-slate-950 rounded-full pl-1 pr-3 py-1 text-left transition shrink-0 cursor-pointer shadow-[0_0_18px_rgba(34,211,238,0.45)] whitespace-nowrap"
          >
            {userProfile.photoURL ? (
              <img
                src={userProfile.photoURL}
                alt={userProfile.displayName}
                className="w-6 h-6 rounded-full object-cover shrink-0 border border-white/80"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="w-6 h-6 rounded-full bg-slate-950 text-cyan-300 text-[10px] font-black flex items-center justify-center shrink-0">
                {userProfile.displayName.slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="text-[11px] font-black max-w-[60px] truncate">Konto</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="bg-gradient-to-r from-cyan-400 via-sky-400 to-cyan-500 hover:from-cyan-300 hover:to-sky-400 text-slate-950 font-black text-[11.5px] px-3.5 py-1.5 rounded-full inline-flex items-center gap-1 shrink-0 shadow-[0_0_18px_rgba(34,211,238,0.5)] transition cursor-pointer whitespace-nowrap"
          >
            <span>Konto</span>
          </button>
        )}
      </div>
    </header>
  );
};
