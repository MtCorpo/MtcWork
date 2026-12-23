import React, { useState } from 'react';
import { Briefcase, Loader2, Users, X } from 'lucide-react';
import {
  AnnouncementModule,
  AppLanguage,
  MTCWORK_FACEBOOK_PAGE_URL,
  SocialAuthProviderId,
} from '../types/jobs';
import { APP_LANGUAGES, UI_DICT } from '../lib/i18n';

interface LandingGateProps {
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  selectedRole: AnnouncementModule;
  onSelectRole: (role: AnnouncementModule) => void;
  onEnterAsGuest: () => void;
  onOpenLoginGraphic?: () => void;
  onSocialLogin: (provider: SocialAuthProviderId) => Promise<void>;
  isLoadingProvider: SocialAuthProviderId | null;
  authError: string | null;
}

export const LandingGate: React.FC<LandingGateProps> = ({
  language,
  onChangeLanguage,
  selectedRole,
  onSelectRole,
  onEnterAsGuest,
  onOpenLoginGraphic,
  onSocialLogin,
  isLoadingProvider,
  authError,
}) => {
  const [showLoginTiles, setShowLoginTiles] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const t = UI_DICT[language];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950 overflow-hidden">
      {/* Ambient blurred backdrop so sidebars on non-16:9 screens blend seamlessly */}
      <img
        src="./assets/aistudio/Gemini_Generated_Image_3_0d702e8c.jpeg"
        alt=""
        aria-hidden="true"
        className="fixed inset-0 w-full h-full object-cover blur-xl scale-110 opacity-70 pointer-events-none select-none"
      />

      {/* Exact aspect-locked graphic stage — no extra panel, no duplicate logo */}
      <div className="relative z-10 inline-block max-w-full max-h-screen">
        <img
          src="./assets/aistudio/Gemini_Generated_Image_3_0d702e8c.jpeg"
          alt="MTC WORK — Platforma Pracy"
          className="block max-w-full max-h-screen w-auto h-auto select-none pointer-events-none shadow-2xl"
        />

        {/* Active Facebook icon linking directly to https://www.facebook.com/MTCwork */}
        <a
          href={MTCWORK_FACEBOOK_PAGE_URL}
          target="_blank"
          rel="noopener noreferrer"
          title={t.fbProfileLabel}
          aria-label={t.fbProfileLabel}
          style={{ top: '3.4%', left: '2.4%' }}
          className="absolute z-20 h-9 px-2.5 rounded-xl bg-[#1877F2]/90 hover:bg-[#166FE5] text-white border border-white/30 backdrop-blur-sm shadow-md inline-flex items-center gap-1.5 font-extrabold text-[11px] transition"
        >
          <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0z" />
          </svg>
          <span className="hidden sm:inline">MTCwork</span>
        </a>

        {/* Activated Hotspot 1: Top-right PL / EN tile directly on the graphic */}
        <div
          style={{ top: '3.0%', left: '85.8%', width: '11.4%', height: '11.2%' }}
          className="absolute z-20"
        >
          <button
            type="button"
            onClick={() => setLangMenuOpen((prev) => !prev)}
            aria-label={`Zmień język (${language.toUpperCase()})`}
            title={`Język: ${language.toUpperCase()}`}
            className="w-full h-full min-h-[28px] rounded-xl bg-transparent hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer transition"
          />

          {langMenuOpen && (
            <div className="absolute right-0 mt-1.5 w-36 rounded-xl bg-slate-900/95 border border-white/25 backdrop-blur-md shadow-xl overflow-hidden text-xs font-bold text-white">
              {APP_LANGUAGES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => {
                    onChangeLanguage(item.code);
                    setLangMenuOpen(false);
                  }}
                  className={`w-full px-3 py-2 text-left hover:bg-white/10 cursor-pointer flex items-center justify-between ${
                    language === item.code ? 'text-amber-300' : ''
                  }`}
                >
                  <span>
                    {item.flag} {item.nativeName}
                  </span>
                  <span className="text-[10px] opacity-80">{item.short}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Activated Hotspot 2: Orange "Wchodzę jako gość" tile directly on the graphic */}
        <button
          type="button"
          onClick={onEnterAsGuest}
          aria-label={t.guestCta}
          title={t.guestCta}
          style={{ top: '78.4%', left: '34.0%', width: '32.0%', height: '7.8%' }}
          className="absolute z-20 min-h-[24px] rounded-xl bg-transparent hover:bg-white/15 active:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer transition"
        />

        {/* Activated Hotspot 3: Outlined "Zaloguj się" tile directly on the graphic */}
        <button
          type="button"
          onClick={() => {
            if (onOpenLoginGraphic) {
              onOpenLoginGraphic();
            } else {
              setShowLoginTiles(true);
            }
          }}
          aria-label={t.loginCta}
          title={t.loginCta}
          style={{ top: '88.1%', left: '34.0%', width: '32.0%', height: '7.8%' }}
          className="absolute z-20 min-h-[24px] rounded-xl bg-transparent hover:bg-white/15 active:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer transition"
        />
      </div>

      {/* Activated Social Login Tiles Sheet (opens ONLY when "Zaloguj się" tile on graphic is clicked) */}
      {showLoginTiles && (
        <div
          className="fixed inset-0 z-30 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-3"
          role="dialog"
          aria-modal="true"
          aria-label={t.chooseLoginTitle}
        >
          <div className="w-full max-w-[400px] rounded-2xl bg-[#1C2029]/95 border border-amber-400/40 p-4 shadow-2xl space-y-3 text-white">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-amber-300">{t.chooseLoginTitle}</span>
              <button
                type="button"
                onClick={() => setShowLoginTiles(false)}
                className="text-[11px] font-bold text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>{t.closeLogin}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 bg-slate-950/60 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => onSelectRole('DAM_PRACE')}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition ${
                  selectedRole === 'DAM_PRACE'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>{t.roleDamPrace}</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectRole('SZUKAM_ZAJECIA')}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition ${
                  selectedRole === 'SZUKAM_ZAJECIA'
                    ? 'bg-[#10A36C] text-white'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>{t.roleSzukam}</span>
              </button>
            </div>

            {authError && (
              <div className="bg-rose-950/80 border border-rose-500/50 text-rose-200 rounded-xl px-2.5 py-1.5 text-[11px]">
                {authError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={Boolean(isLoadingProvider)}
                onClick={() => void onSocialLogin('google')}
                className="bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-900 font-extrabold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition"
              >
                {isLoadingProvider === 'google' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                ) : (
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                )}
                <span>Google</span>
              </button>

              <button
                type="button"
                disabled={Boolean(isLoadingProvider)}
                onClick={() => void onSocialLogin('microsoft')}
                className="bg-slate-800 hover:bg-slate-700 disabled:opacity-60 border border-white/15 text-white font-extrabold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition"
              >
                {isLoadingProvider === 'microsoft' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
                ) : (
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 21 21" aria-hidden="true">
                    <rect x="1" y="1" width="9" height="9" fill="#F25022" />
                    <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
                    <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
                    <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
                  </svg>
                )}
                <span>Microsoft</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={Boolean(isLoadingProvider)}
                onClick={() => void onSocialLogin('facebook')}
                className="bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-60 text-white font-bold text-xs py-2.5 px-2 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                {isLoadingProvider === 'facebook' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0z" />
                  </svg>
                )}
                <span>Facebook</span>
              </button>

              <button
                type="button"
                disabled={Boolean(isLoadingProvider)}
                onClick={() => void onSocialLogin('apple')}
                className="bg-black hover:bg-slate-900 disabled:opacity-60 border border-white/15 text-white font-bold text-xs py-2.5 px-2 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                {isLoadingProvider === 'apple' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
                  </svg>
                )}
                <span>Apple</span>
              </button>

              <button
                type="button"
                disabled={Boolean(isLoadingProvider)}
                onClick={() => void onSocialLogin('twitter')}
                className="bg-slate-900 hover:bg-slate-800 disabled:opacity-60 border border-white/15 text-white font-bold text-xs py-2.5 px-2 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                {isLoadingProvider === 'twitter' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                )}
                <span>X</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
