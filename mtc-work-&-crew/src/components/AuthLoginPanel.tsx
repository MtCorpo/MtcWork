import React from 'react';
import { Briefcase, Users, ShieldCheck, ShieldAlert, Loader2, ExternalLink, Mail, X } from 'lucide-react';
import {
  ADMIN_EMAILS,
  AnnouncementModule,
  MTCWORK_FACEBOOK_PAGE_URL,
  SocialAuthProviderId,
} from '../types/jobs';

interface AuthLoginPanelProps {
  selectedRole: AnnouncementModule;
  onSelectRole: (role: AnnouncementModule) => void;
  onSocialLogin: (provider: SocialAuthProviderId) => Promise<void>;
  isLoadingProvider: SocialAuthProviderId | null;
  authError: string | null;
}

export const AuthLoginPanel: React.FC<AuthLoginPanelProps> = ({
  selectedRole,
  onSelectRole,
  onSocialLogin,
  isLoadingProvider,
  authError,
}) => {
  const isDamPrace = selectedRole === 'DAM_PRACE';

  return (
    <div className="space-y-3">
      {/* Role Selector: DAM PRACĘ vs SZUKAM PRACY / ZLECENIA */}
      <div className="bg-[#131C2E] p-1 rounded-xl grid grid-cols-2 gap-1 shadow-xs">
        <button
          type="button"
          onClick={() => onSelectRole('DAM_PRACE')}
          className={`rounded-lg py-2 px-2 text-center transition cursor-pointer ${
            isDamPrace
              ? 'bg-amber-400 text-slate-950 shadow'
              : 'bg-transparent text-slate-200 hover:bg-slate-800/80'
          }`}
        >
          <div className="flex items-center justify-center gap-1.5 font-extrabold text-[11.5px]">
            <Briefcase className="w-3.5 h-3.5 shrink-0" />
            <span>DAM PRACĘ</span>
          </div>
          <div className="text-[10px] opacity-90 truncate mt-0.5">Konto zleceniodawcy</div>
        </button>

        <button
          type="button"
          onClick={() => onSelectRole('SZUKAM_ZAJECIA')}
          className={`rounded-lg py-2 px-2 text-center transition cursor-pointer ${
            !isDamPrace
              ? 'bg-[#10A36C] text-white shadow'
              : 'bg-transparent text-slate-200 hover:bg-slate-800/80'
          }`}
        >
          <div className="flex items-center justify-center gap-1.5 font-extrabold text-[11.5px]">
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>SZUKAM PRACY</span>
          </div>
          <div className="text-[10px] opacity-90 truncate mt-0.5">Zlecenia i czas wolny</div>
        </button>
      </div>

      {/* Role Description Card */}
      <div
        className={`rounded-xl p-3 border text-[11px] leading-relaxed ${
          isDamPrace
            ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60 text-slate-800 dark:text-slate-200'
            : 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-slate-800 dark:text-slate-200'
        }`}
      >
        {isDamPrace ? (
          <div>
            <div className="font-extrabold text-slate-900 dark:text-slate-50 text-xs mb-0.5">
              Panel logowania — Dam pracę
            </div>
            Zaloguj się, aby bezpłatnie dodawać zlecenia, otrzymywać powiadomienia od wykonawców,
            zamrażać lub automatycznie usuwać zrealizowane ogłoszenia oraz oceniać współpracę.
          </div>
        ) : (
          <div>
            <div className="font-extrabold text-slate-900 dark:text-slate-50 text-xs mb-0.5">
              Panel logowania — Szukam pracy / zlecenia
            </div>
            Utwórz profil wykonawcy i osoby dostępnej w czasie wolnym: ustaw stawkę zł/h, odbieraj
            alerty o nowych ofertach pracy oraz zbieraj zweryfikowane oceny 1–5 gwiazdek.
          </div>
        )}
      </div>

      {authError && (
        <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 rounded-xl px-3 py-2 text-[11px] leading-snug">
          {authError}
        </div>
      )}

      {/* Primary Google & Microsoft (Hotmail) Login */}
      <div className="space-y-2">
        <button
          type="button"
          disabled={Boolean(isLoadingProvider)}
          onClick={() => void onSocialLogin('google')}
          className="w-full bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 active:bg-slate-100 disabled:opacity-60 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-50 font-extrabold text-xs py-2.5 px-3 rounded-xl shadow-xs flex items-center justify-center gap-2.5 transition cursor-pointer"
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
          <span>Kontynuuj z Google</span>
        </button>

        {/* Microsoft Hotmail/Outlook button for Admin & Outlook accounts */}
        <button
          type="button"
          disabled={Boolean(isLoadingProvider)}
          onClick={() => void onSocialLogin('microsoft')}
          className="w-full bg-[#1E293B] hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-[11.5px] py-2 px-3 rounded-xl shadow-xs flex items-center justify-center gap-2 transition cursor-pointer"
        >
          {isLoadingProvider === 'microsoft' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
          ) : (
            <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 21 21" aria-hidden="true">
              <rect x="1" y="1" width="9" height="9" fill="#F25022" />
              <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
              <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
              <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
            </svg>
          )}
          <span>Kontynuuj z Microsoft / Hotmail</span>
        </button>

        {/* Social Media Login Row */}
        <div className="flex items-center gap-2 py-0.5">
          <div className="h-px bg-slate-200 dark:bg-slate-700 flex-1" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            lub przez Social Media
          </span>
          <div className="h-px bg-slate-200 dark:bg-slate-700 flex-1" />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={Boolean(isLoadingProvider)}
            onClick={() => void onSocialLogin('facebook')}
            className="bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-60 text-white font-bold text-[11px] py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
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
            className="bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-[11px] py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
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
            className="bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-white font-bold text-[11px] py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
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

      {/* Admin MTC OS Central Notice */}
      <div className="bg-slate-900 text-slate-100 rounded-xl p-2.5 text-[10.5px] flex items-start gap-2 border border-slate-800">
        <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-extrabold text-amber-300">Panel Admina MTC OS:</span> konta{' '}
          <strong className="text-white">{ADMIN_EMAILS.join(' lub ')}</strong> po zalogowaniu
          automatycznie odblokowują zarządzanie agentami MTC OS, 2. adresem i bilansem platformy.
        </div>
      </div>

      <a
        href={MTCWORK_FACEBOOK_PAGE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full bg-[#1877F2]/10 hover:bg-[#1877F2]/20 border border-[#1877F2]/30 text-[#1877F2] dark:text-sky-300 font-bold text-[11px] py-2 px-3 rounded-xl flex items-center justify-between gap-2 transition"
      >
        <span className="inline-flex items-center gap-2 truncate">
          <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0z" />
          </svg>
          <span className="truncate">Oficjalny profil MTC WORK na Facebooku</span>
        </span>
        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
      </a>

      <div className="flex items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-slate-400 pt-0.5">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span>
          Po zalogowaniu przełączysz w dowolnej chwili między profilem „Dam pracę” i „Szukam
          pracy / zlecenia”.
        </span>
      </div>
    </div>
  );
};

interface AuthPanelModalProps extends AuthLoginPanelProps {
  isOpen: boolean;
  onClose: () => void;
  language?: 'pl' | 'en' | 'de' | 'fr' | 'nl' | 'se' | 'no';
  onChangeLanguage?: (lang: 'pl' | 'en' | 'de' | 'fr' | 'nl' | 'se' | 'no') => void;
  onEmailLogin?: (email: string, password: string) => Promise<void>;
  onEmailRegister?: (email: string, password: string, displayName: string) => Promise<void>;
  onPasswordReset?: (email: string) => Promise<void>;
  onEnterAsGuest?: () => void;
  onOpenLegal?: (type: 'TERMS' | 'PRIVACY') => void;
  authNotice?: string | null;
  isEmailLoading?: boolean;
}

/**
 * Ten sam cyfrowy panel logowania co na starcie (bez panelu graficznego):
 * zakładki E-mail oraz Google / social media, istniejące Firebase Auth.
 */
export const AuthPanelModal: React.FC<AuthPanelModalProps> = (props) => {
  const {
    isOpen, onClose, selectedRole, onSelectRole, onSocialLogin, isLoadingProvider,
    authError, language = 'pl', onChangeLanguage, onEmailLogin, onEmailRegister,
    onPasswordReset, onEnterAsGuest, onOpenLegal, authNotice, isEmailLoading = false,
  } = props;
  const [tab, setTab] = React.useState<'EMAIL' | 'SOCIAL'>('EMAIL');
  const [mode, setMode] = React.useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [localError, setLocalError] = React.useState<string | null>(null);

  if (!isOpen) return null;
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
    else void onSocialLogin('google');
  };

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#040a18]/97 text-white backdrop-blur-xl"
      role="dialog" aria-modal="true" aria-label="Logowanie MTC WORK"
      style={{ backgroundImage: 'radial-gradient(ellipse at 50% 0%, rgba(34,211,238,0.20), transparent 55%)' }}>
      <div className="mx-auto flex min-h-full w-full max-w-[440px] flex-col justify-center px-4 py-8">
        <section className="rounded-3xl border border-cyan-300/25 bg-slate-950/85 p-4 shadow-[0_24px_70px_rgba(2,8,23,0.65)]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-cyan-300">MicroTechCorpo</p>
              <h2 className="text-lg font-black">MTC <span className="text-cyan-300">WORK</span> &amp; CREW</h2>
            </div>
            <div className="flex items-center gap-1.5">
              {onChangeLanguage && (
                <select value={language} onChange={(e) => onChangeLanguage(e.target.value as typeof language)}
                  aria-label="Język aplikacji"
                  className="rounded-xl border border-white/15 bg-slate-900 px-2 py-1.5 text-[11px] font-extrabold">
                  {(['pl','en','de','fr','nl','se','no'] as const).map((code) => (
                    <option key={code} value={code}>{code.toUpperCase()}</option>
                  ))}
                </select>
              )}
              <button type="button" onClick={onClose} aria-label="Zamknij logowanie"
                className="rounded-xl border border-white/15 bg-white/5 p-2 text-slate-300 hover:text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-white/[0.04] p-1.5" role="tablist" aria-label="Sposób logowania">
            <button type="button" role="tab" aria-selected={tab === 'EMAIL'} onClick={() => setTab('EMAIL')}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-extrabold cursor-pointer ${tab === 'EMAIL' ? 'bg-white text-slate-950' : 'text-slate-300 hover:bg-white/10'}`}>
              <Mail className="h-4 w-4" />E-mail
            </button>
            <button type="button" role="tab" aria-selected={tab === 'SOCIAL'} onClick={() => setTab('SOCIAL')}
              className={`rounded-xl px-2 py-2 text-xs font-extrabold cursor-pointer ${tab === 'SOCIAL' ? 'bg-white text-slate-950' : 'text-slate-300 hover:bg-white/10'}`}>
              Google / social media
            </button>
          </div>

          {shownError && <div role="alert" className="mt-3 rounded-xl border border-rose-400/40 bg-rose-950/70 px-3 py-2 text-[11px] font-semibold text-rose-200">{shownError}</div>}
          {authNotice && <div className="mt-3 rounded-xl border border-emerald-400/40 bg-emerald-950/60 px-3 py-2 text-[11px] font-semibold text-emerald-200">{authNotice}</div>}

          {tab === 'EMAIL' ? (
            <form onSubmit={submitEmail} noValidate className="mt-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-white/[0.04] p-1.5" role="group" aria-label="Rola">
                <button type="button" onClick={() => onSelectRole('DAM_PRACE')} aria-pressed={selectedRole === 'DAM_PRACE'}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-black cursor-pointer ${selectedRole === 'DAM_PRACE' ? 'bg-cyan-300 text-slate-950' : 'text-slate-300 hover:bg-white/10'}`}>
                  <Briefcase className="h-4 w-4" />Dam pracę
                </button>
                <button type="button" onClick={() => onSelectRole('SZUKAM_ZAJECIA')} aria-pressed={selectedRole === 'SZUKAM_ZAJECIA'}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-black cursor-pointer ${selectedRole === 'SZUKAM_ZAJECIA' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'}`}>
                  <Users className="h-4 w-4" />Szukam pracy
                </button>
              </div>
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
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-300 to-sky-400 px-3 py-3 text-sm font-black text-slate-950 disabled:opacity-60 cursor-pointer">
                {isEmailLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'REGISTER' ? 'Zarejestruj się' : 'Zaloguj się'}
              </button>
              <div className="flex items-center justify-between text-[11px] font-bold">
                <button type="button" disabled={busy} onClick={() => { setLocalError(null); setMode(mode === 'LOGIN' ? 'REGISTER' : 'LOGIN'); }}
                  className="text-cyan-300 hover:underline cursor-pointer">
                  {mode === 'LOGIN' ? 'Nie masz konta? Rejestracja' : 'Masz konto? Logowanie'}
                </button>
                {mode === 'LOGIN' && onPasswordReset && (
                  <button type="button" disabled={busy} onClick={() => void onPasswordReset(email)}
                    className="text-slate-300 hover:underline cursor-pointer">Zapomniałeś hasła?</button>
                )}
              </div>
            </form>
          ) : (
            <div className="mt-3">
              <AuthLoginPanel selectedRole={selectedRole} onSelectRole={onSelectRole}
                onSocialLogin={onSocialLogin} isLoadingProvider={isLoadingProvider} authError={null} />
            </div>
          )}

          {onEnterAsGuest && (
            <button type="button" onClick={onEnterAsGuest}
              className="mt-4 w-full rounded-xl border border-cyan-300/40 bg-cyan-300/10 px-3 py-3 text-sm font-black text-cyan-100 hover:bg-cyan-300/20 cursor-pointer">
              Wchodzę jako gość
            </button>
          )}
          {onOpenLegal && (
            <p className="mt-3 text-center text-[10px] text-slate-400">
              <button type="button" onClick={() => onOpenLegal('TERMS')} className="hover:underline cursor-pointer">Regulamin</button>
              {' · '}
              <button type="button" onClick={() => onOpenLegal('PRIVACY')} className="hover:underline cursor-pointer">Polityka prywatności</button>
            </p>
          )}
        </section>
      </div>
    </div>
  );
};
