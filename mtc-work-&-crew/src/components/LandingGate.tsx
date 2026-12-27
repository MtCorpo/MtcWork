import React, { useState } from 'react';
import { Briefcase, Loader2, Mail, Users } from 'lucide-react';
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
  onEmailLogin?: (email: string, password: string) => Promise<void>;
  onEmailRegister?: (email: string, password: string, displayName: string) => Promise<void>;
  onPasswordReset?: (email: string) => Promise<void>;
  isEmailLoading?: boolean;
  authNotice?: string | null;
}

/**
 * Jeden cyfrowy, elegancki panel logowania spójny z interfejsem aplikacji
 * (ciemny granat + cyjan). Bez żółtego panelu graficznego na starcie.
 * Zakładki: E-mail oraz Google / social media (istniejące Firebase Auth).
 */
export const LandingGate: React.FC<LandingGateProps> = ({
  language, onChangeLanguage, selectedRole, onSelectRole, onEnterAsGuest,
  onOpenLoginGraphic, onSocialLogin, isLoadingProvider, authError,
  onEmailLogin, onEmailRegister, onPasswordReset, isEmailLoading = false, authNotice,
}) => {
  const [tab, setTab] = useState<'EMAIL' | 'SOCIAL'>('EMAIL');
  const [mode, setMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const t = UI_DICT[language];
  const busy = Boolean(isLoadingProvider) || isEmailLoading;
  const shownError = localError || authError;

  const submitEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!email.trim() || !password) { setLocalError('Wpisz adres e-mail i hasło.'); return; }
    if (mode === 'REGISTER' && password.length < 6) { setLocalError('Hasło musi mieć min. 6 znaków.'); return; }
    setLocalError(null);
    if (mode === 'REGISTER' && onEmailRegister) void onEmailRegister(email, password, '');
    else if (onEmailLogin) void onEmailLogin(email, password);
    else if (onOpenLoginGraphic) onOpenLoginGraphic();
  };

  const socialBtn = (provider: SocialAuthProviderId, label: string, classes: string) => (
    <button type="button" disabled={busy} onClick={() => void onSocialLogin(provider)}
      className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-extrabold transition disabled:opacity-60 cursor-pointer ${classes}`}>
      {isLoadingProvider === provider && <Loader2 className="h-4 w-4 animate-spin" />}
      <span>{label}</span>
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#040a18] text-white"
      style={{ backgroundImage: 'radial-gradient(ellipse at 50% 0%, rgba(34,211,238,0.22), transparent 55%), radial-gradient(ellipse at 85% 90%, rgba(59,130,246,0.16), transparent 50%)' }}>
      <div className="mx-auto flex min-h-full w-full max-w-[440px] flex-col justify-center px-4 py-8">
        <div className="mb-4 flex items-center justify-between">
          <a href={MTCWORK_FACEBOOK_PAGE_URL} target="_blank" rel="noopener noreferrer"
            className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-extrabold hover:border-cyan-300/50">
            f&nbsp; MTCwork
          </a>
          <select value={language} onChange={(e) => onChangeLanguage(e.target.value as AppLanguage)}
            aria-label="Język aplikacji"
            className="rounded-xl border border-white/15 bg-slate-950 px-2 py-1.5 text-[11px] font-extrabold">
            {APP_LANGUAGES.map((item) => (
              <option key={item.code} value={item.code}>{item.flag} {item.short}</option>
            ))}
          </select>
        </div>

        <header className="mb-5 text-center">
          <p className="text-[10px] font-black uppercase tracking-[0.35em] text-cyan-300">MicroTechCorpo</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight">
            MTC <span className="text-cyan-300">WORK</span> <span className="text-slate-400">&amp; CREW</span>
          </h1>
          <p className="mt-1 text-xs font-semibold text-slate-300">Platforma pracy lokalnej i załogi na całym świecie</p>
        </header>

        <section aria-label={t.chooseLoginTitle}
          className="rounded-3xl border border-cyan-300/25 bg-slate-950/80 p-4 shadow-[0_24px_70px_rgba(2,8,23,0.65)] backdrop-blur-xl">
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-white/[0.04] p-1.5" role="group" aria-label="Rola">
            <button type="button" onClick={() => onSelectRole('DAM_PRACE')} aria-pressed={selectedRole === 'DAM_PRACE'}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-black transition cursor-pointer ${selectedRole === 'DAM_PRACE' ? 'bg-cyan-300 text-slate-950' : 'text-slate-300 hover:bg-white/10'}`}>
              <Briefcase className="h-4 w-4" />{t.roleDamPrace}
            </button>
            <button type="button" onClick={() => onSelectRole('SZUKAM_ZAJECIA')} aria-pressed={selectedRole === 'SZUKAM_ZAJECIA'}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-black transition cursor-pointer ${selectedRole === 'SZUKAM_ZAJECIA' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'}`}>
              <Users className="h-4 w-4" />{t.roleSzukam}
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-2xl bg-white/[0.04] p-1.5" role="tablist" aria-label="Sposób logowania">
            <button type="button" role="tab" aria-selected={tab === 'EMAIL'} onClick={() => setTab('EMAIL')}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-extrabold transition cursor-pointer ${tab === 'EMAIL' ? 'bg-white text-slate-950' : 'text-slate-300 hover:bg-white/10'}`}>
              <Mail className="h-4 w-4" />E-mail
            </button>
            <button type="button" role="tab" aria-selected={tab === 'SOCIAL'} onClick={() => setTab('SOCIAL')}
              className={`rounded-xl px-2 py-2 text-xs font-extrabold transition cursor-pointer ${tab === 'SOCIAL' ? 'bg-white text-slate-950' : 'text-slate-300 hover:bg-white/10'}`}>
              Google / social media
            </button>
          </div>

          {shownError && (
            <div role="alert" className="mt-3 rounded-xl border border-rose-400/40 bg-rose-950/70 px-3 py-2 text-[11px] font-semibold text-rose-200">{shownError}</div>
          )}
          {authNotice && (
            <div className="mt-3 rounded-xl border border-emerald-400/40 bg-emerald-950/60 px-3 py-2 text-[11px] font-semibold text-emerald-200">{authNotice}</div>
          )}

          {tab === 'EMAIL' ? (
            <form onSubmit={submitEmail} noValidate className="mt-3 space-y-2.5">
              <label className="block">
                <span className="mb-1 block text-[11px] font-extrabold text-slate-300">Adres e-mail</span>
                <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="twoj@email.pl"
                  className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-3 text-sm placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-300" />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-extrabold text-slate-300">Hasło</span>
                <input type="password" autoComplete={mode === 'REGISTER' ? 'new-password' : 'current-password'}
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'REGISTER' ? 'Min. 6 znaków' : 'Wpisz hasło'}
                  className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-3 text-sm placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-300" />
              </label>
              <button type="submit" disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-300 to-sky-400 px-3 py-3 text-sm font-black text-slate-950 transition hover:brightness-110 disabled:opacity-60 cursor-pointer">
                {isEmailLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'REGISTER' ? 'Zarejestruj się' : t.loginCta}
              </button>
              <div className="flex items-center justify-between text-[11px] font-bold">
                <button type="button" disabled={busy}
                  onClick={() => { setLocalError(null); setMode(mode === 'LOGIN' ? 'REGISTER' : 'LOGIN'); }}
                  className="text-cyan-300 hover:underline cursor-pointer">
                  {mode === 'LOGIN' ? 'Nie masz konta? Rejestracja' : 'Masz konto? Logowanie'}
                </button>
                {mode === 'LOGIN' && onPasswordReset && (
                  <button type="button" disabled={busy} onClick={() => void onPasswordReset(email)}
                    className="text-slate-300 hover:underline cursor-pointer">
                    Zapomniałeś hasła?
                  </button>
                )}
              </div>
            </form>
          ) : (
            <div className="mt-3 space-y-2">
              {socialBtn('google', 'Kontynuuj z Google', 'w-full bg-white text-slate-900 hover:bg-slate-100')}
              {socialBtn('microsoft', 'Kontynuuj z Microsoft / Hotmail', 'w-full border border-white/15 bg-slate-800 text-white hover:bg-slate-700')}
              <div className="grid grid-cols-3 gap-2">
                {socialBtn('facebook', 'Facebook', 'bg-[#1877F2] text-white hover:bg-[#166FE5]')}
                {socialBtn('apple', 'Apple', 'border border-white/15 bg-black text-white hover:bg-slate-900')}
                {socialBtn('twitter', 'X', 'border border-white/15 bg-slate-900 text-white hover:bg-slate-800')}
              </div>
            </div>
          )}

          <button type="button" onClick={onEnterAsGuest}
            className="mt-4 w-full rounded-xl border border-cyan-300/40 bg-cyan-300/10 px-3 py-3 text-sm font-black text-cyan-100 transition hover:bg-cyan-300/20 cursor-pointer">
            {t.guestCta}
          </button>
          <p className="mt-3 text-center text-[10px] leading-relaxed text-slate-400">
            Po zalogowaniu przełączysz w dowolnej chwili między profilem „Dam pracę” i „Szukam pracy / zlecenia”.
          </p>
        </section>
      </div>
    </div>
  );
};
