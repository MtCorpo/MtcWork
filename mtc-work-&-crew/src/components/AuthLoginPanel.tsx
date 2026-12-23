import React from 'react';
import { Briefcase, Users, ShieldCheck, ShieldAlert, Loader2, ExternalLink } from 'lucide-react';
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

const LOGIN_GRAPHIC_LANGS: Array<{
  code: 'pl' | 'en' | 'de' | 'fr' | 'nl' | 'se' | 'no';
  label: string;
}> = [
  { code: 'pl', label: 'Polski (PL)' },
  { code: 'en', label: 'English (EN)' },
  { code: 'de', label: 'Deutsch (DE)' },
  { code: 'fr', label: 'Français (FR)' },
  { code: 'nl', label: 'Nederlands (NL)' },
  { code: 'se', label: 'Svenska (SE)' },
  { code: 'no', label: 'Norsk (NO)' },
];

export const AuthPanelModal: React.FC<AuthPanelModalProps> = ({
  isOpen,
  onClose,
  onSocialLogin,
  isLoadingProvider,
  authError,
  language = 'pl',
  onChangeLanguage,
  onEmailLogin,
  onEmailRegister,
  onPasswordReset,
  onEnterAsGuest,
  onOpenLegal,
  authNotice,
  isEmailLoading = false,
}) => {
  const [mode, setMode] = React.useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [emailFocused, setEmailFocused] = React.useState(false);
  const [passwordFocused, setPasswordFocused] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [langMenuOpen, setLangMenuOpen] = React.useState(false);
  const [localError, setLocalError] = React.useState<string | null>(null);

  if (!isOpen) return null;

  const isBusy = Boolean(isLoadingProvider) || isEmailLoading;
  const isRegister = mode === 'REGISTER';
  const displayedError = localError || authError;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    setLocalError(null);
    if (!email.trim() || !password) {
      setLocalError('Wpisz adres e-mail i hasło.');
      return;
    }
    if (isRegister) {
      if (password.length < 6) {
        setLocalError('Hasło musi mieć min. 6 znaków.');
        return;
      }
      if (onEmailRegister) {
        void onEmailRegister(email, password, '');
      } else if (onEmailLogin) {
        void onEmailLogin(email, password);
      }
    } else if (onEmailLogin) {
      void onEmailLogin(email, password);
    } else {
      void onSocialLogin('google');
    }
  };

  const handleReset = () => {
    if (isBusy) return;
    setLocalError(null);
    if (onPasswordReset) {
      void onPasswordReset(email);
    }
  };

  const handleGuest = () => {
    if (onEnterAsGuest) {
      onEnterAsGuest();
    } else {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-[#0a1424] flex flex-col items-center justify-center overflow-hidden px-1 py-1.5 gap-1.5"
      role="dialog"
      aria-modal="true"
      aria-label={isRegister ? 'Rejestracja MTC WORK' : 'Logowanie MTC WORK'}
    >
      {/* Seamless blurred ambient backdrop for wide viewports */}
      <img
        src="./assets/aistudio/1797870508164_a728f9e7.jpg"
        alt=""
        aria-hidden="true"
        className="fixed inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-55 pointer-events-none select-none"
      />

      {/* Exact aspect-locked login graphic — zero extra panels, zero added logos */}
      <form
        onSubmit={handleSubmit}
        className="relative z-10 inline-block max-w-full max-h-[calc(100dvh-54px)]"
        noValidate
      >
        <img
          src="./assets/aistudio/1797870508164_a728f9e7.jpg"
          alt="MTC WORK — Zaloguj się"
          className="block max-w-full max-h-[calc(100dvh-54px)] w-auto h-auto select-none pointer-events-none shadow-2xl rounded-sm"
        />

        {/* Top-left < Back button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Wróć"
          title="Wróć"
          style={{ top: '2.2%', left: '4.2%', width: '7.5%', height: '4.4%' }}
          className="absolute z-20 rounded-full bg-transparent hover:bg-white/15 active:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer transition"
        />

        {/* Top-right PL / EN language switcher pill */}
        <div
          style={{ top: '2.5%', left: '73.5%', width: '13.7%', height: '3.6%' }}
          className="absolute z-20"
        >
          <button
            type="button"
            onClick={() => setLangMenuOpen((prev) => !prev)}
            aria-label={`Zmień język (${language.toUpperCase()})`}
            title={`Język: ${language.toUpperCase()}`}
            className="w-full h-full rounded-md bg-transparent hover:bg-white/15 active:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer transition"
          />
          {langMenuOpen && onChangeLanguage && (
            <div className="absolute right-0 mt-1.5 w-36 rounded-xl bg-slate-950/95 border border-white/20 backdrop-blur-md shadow-2xl overflow-hidden text-xs font-bold text-white z-40">
              {LOGIN_GRAPHIC_LANGS.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => {
                    onChangeLanguage(item.code);
                    setLangMenuOpen(false);
                  }}
                  className={`w-full px-3 py-2 text-left hover:bg-white/10 cursor-pointer ${
                    language === item.code ? 'text-sky-300' : ''
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Top-right ? help icon */}
        <a
          href="mailto:wsparcie@microtechcorpo.pl"
          aria-label="Pomoc techniczna"
          title="Pomoc techniczna: wsparcie@microtechcorpo.pl"
          style={{ top: '2.4%', left: '88.8%', width: '6.8%', height: '3.8%' }}
          className="absolute z-20 rounded-full bg-transparent hover:bg-white/15 active:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer transition"
        />

        {/* Email input field directly inside the graphic's box */}
        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onFocus={() => setEmailFocused(true)}
          onBlur={() => setEmailFocused(false)}
          aria-label="E-mail służbowy / login"
          placeholder={emailFocused ? 'Twój e-mail w MTC WORK' : ''}
          style={{
            top: '47.2%',
            left: '24.6%',
            width: '55.6%',
            height: '3.4%',
            backgroundColor: email || emailFocused ? '#1B2433' : 'transparent',
          }}
          className="absolute z-20 rounded-sm px-1 text-[12px] sm:text-[13px] font-medium text-white placeholder:text-slate-400 focus:outline-none focus:ring-0 border-0"
        />

        {/* Password input field directly inside the graphic's box */}
        <input
          type={showPassword ? 'text' : 'password'}
          autoComplete={isRegister ? 'new-password' : 'current-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onFocus={() => setPasswordFocused(true)}
          onBlur={() => setPasswordFocused(false)}
          aria-label="Hasło"
          placeholder={passwordFocused ? (isRegister ? 'Min. 6 znaków' : 'Wpisz hasło') : ''}
          style={{
            top: '55.8%',
            left: '24.6%',
            width: '49.5%',
            height: '3.4%',
            backgroundColor: password || passwordFocused || showPassword ? '#1B2735' : 'transparent',
          }}
          className="absolute z-20 rounded-sm px-1 text-[12px] sm:text-[13px] font-medium text-white placeholder:text-slate-400 focus:outline-none focus:ring-0 border-0"
        />

        {/* Password visibility toggle (eye icon hotspot) */}
        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          aria-label={showPassword ? 'Ukryj hasło' : 'Pokaż hasło'}
          title={showPassword ? 'Ukryj hasło' : 'Pokaż hasło'}
          style={{ top: '55.4%', left: '74.8%', width: '6.8%', height: '4.2%' }}
          className="absolute z-20 rounded-r-lg bg-transparent hover:bg-white/10 active:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer transition"
        />

        {/* Subtle "Rejestracja" / "Logowanie" toggle tucked into empty left space opposite "Zapomniałeś hasła?" */}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => {
            setLocalError(null);
            setMode((prev) => (prev === 'LOGIN' ? 'REGISTER' : 'LOGIN'));
          }}
          style={{ top: '60.4%', left: '18.2%', height: '2.5%' }}
          className="absolute z-20 px-1 rounded text-[10.5px] sm:text-[11px] font-bold text-sky-400 hover:text-sky-300 hover:underline flex items-center cursor-pointer transition disabled:cursor-wait whitespace-nowrap"
        >
          {isRegister ? '← Logowanie' : 'Rejestracja'}
        </button>

        {/* "Zapomniałeś hasła?" link hotspot */}
        <button
          type="button"
          disabled={isBusy}
          onClick={handleReset}
          aria-label="Zapomniałeś hasła?"
          title="Zapomniałeś hasła?"
          style={{ top: '60.4%', left: '58.0%', width: '24.2%', height: '2.5%' }}
          className="absolute z-20 rounded bg-transparent hover:bg-sky-400/15 active:bg-sky-400/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer transition disabled:cursor-wait"
        />

        {/* Blue "Zaloguj się →" submit button hotspot */}
        <button
          type="submit"
          disabled={isBusy}
          aria-label={isRegister ? 'Zarejestruj się' : 'Zaloguj się'}
          title={isRegister ? 'Zarejestruj się' : 'Zaloguj się'}
          style={{ top: '64.6%', left: '18.2%', width: '63.4%', height: '4.7%' }}
          className="absolute z-20 rounded-lg bg-transparent hover:bg-white/10 active:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 cursor-pointer transition flex items-center justify-center disabled:cursor-wait"
        >
          {isEmailLoading ? (
            <span className="bg-[#1b4f8a]/95 rounded-lg px-3 py-1 inline-flex items-center gap-1.5 text-white text-xs font-bold shadow">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{isRegister ? 'Rejestracja...' : 'Logowanie...'}</span>
            </span>
          ) : isRegister ? (
            <span className="w-full h-full rounded-lg bg-gradient-to-r from-[#1d5fa8] to-[#1a4f91] border border-sky-400/80 flex items-center justify-center text-white font-extrabold text-[12.5px] sm:text-[13px] shadow">
              Zarejestruj się →
            </span>
          ) : null}
        </button>

        {/* "Zaloguj się przez MTC OS / SSO" button hotspot */}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void onSocialLogin('google')}
          aria-label="Zaloguj się przez MTC OS / SSO"
          title="Zaloguj się przez MTC OS / SSO"
          style={{ top: '76.8%', left: '18.2%', width: '63.4%', height: '4.1%' }}
          className="absolute z-20 rounded-lg bg-transparent hover:bg-white/10 active:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 cursor-pointer transition flex items-center justify-center disabled:cursor-wait"
        >
          {isLoadingProvider === 'google' && (
            <span className="bg-slate-900/90 rounded-lg px-3 py-1 inline-flex items-center gap-1.5 text-white text-xs font-bold shadow">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
              <span>Google / SSO...</span>
            </span>
          )}
        </button>

        {/* "Wejdź jako gość / tymczasowy" button hotspot */}
        <button
          type="button"
          onClick={handleGuest}
          aria-label="Wejdź jako gość / tymczasowy"
          title="Wejdź jako gość / tymczasowy"
          style={{ top: '82.4%', left: '18.2%', width: '63.4%', height: '4.1%' }}
          className="absolute z-20 rounded-lg bg-transparent hover:bg-white/10 active:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 cursor-pointer transition"
        />

        {/* Bottom "wsparcie@microtechcorpo.pl" mailto hotspot */}
        <a
          href="mailto:wsparcie@microtechcorpo.pl"
          aria-label="Pomoc techniczna wsparcie@microtechcorpo.pl"
          title="wsparcie@microtechcorpo.pl"
          style={{ top: '91.1%', left: '43.5%', width: '34.0%', height: '2.2%' }}
          className="absolute z-20 rounded bg-transparent hover:bg-sky-400/15 transition"
        />

        {/* Bottom "Regulamin" hotspot */}
        <button
          type="button"
          onClick={() => onOpenLegal?.('TERMS')}
          aria-label="Regulamin"
          title="Regulamin"
          style={{ top: '96.4%', left: '30.5%', width: '12.5%', height: '2.4%' }}
          className="absolute z-20 rounded bg-transparent hover:bg-white/15 cursor-pointer transition"
        />

        {/* Bottom "Polityka prywatności" hotspot */}
        <button
          type="button"
          onClick={() => onOpenLegal?.('PRIVACY')}
          aria-label="Polityka prywatności"
          title="Polityka prywatności"
          style={{ top: '96.4%', left: '46.5%', width: '22.5%', height: '2.4%' }}
          className="absolute z-20 rounded bg-transparent hover:bg-white/15 cursor-pointer transition"
        />

        {/* Transient error/success message ONLY when triggered */}
        {(displayedError || authNotice) && (
          <div
            role="status"
            style={{ top: '69.9%', left: '16.0%', width: '68.0%' }}
            className={`absolute z-30 rounded-lg px-2.5 py-1.5 text-[10.5px] font-bold text-center shadow-lg border backdrop-blur-md leading-tight ${
              displayedError
                ? 'bg-rose-950/90 border-rose-500/70 text-rose-100'
                : 'bg-emerald-950/90 border-emerald-500/70 text-emerald-100'
            }`}
          >
            {displayedError || authNotice}
          </div>
        )}
      </form>

      {/* Small compact Google & Social Media icon strip neatly underneath the login graphic */}
      <div
        className="relative z-20 flex items-center justify-center gap-2 px-3 py-1 rounded-full bg-[#0e1b2e]/90 border border-white/15 backdrop-blur-md shadow-xl"
        aria-label="Logowanie i rejestracja przez Google oraz Social Media"
      >
        <span className="text-[10px] font-bold text-slate-300 pr-0.5 hidden sm:inline">
          {isRegister ? 'Rejestracja:' : 'Login:'}
        </span>

        {/* Google */}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void onSocialLogin('google')}
          title="Google (logowanie / rejestracja)"
          aria-label="Kontynuuj przez Google"
          className="w-8 h-8 rounded-full bg-white hover:bg-slate-100 flex items-center justify-center shadow cursor-pointer transition disabled:opacity-60"
        >
          {isLoadingProvider === 'google' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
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
        </button>

        {/* Facebook */}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void onSocialLogin('facebook')}
          title="Facebook"
          aria-label="Kontynuuj przez Facebook"
          className="w-8 h-8 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white flex items-center justify-center shadow cursor-pointer transition disabled:opacity-60"
        >
          {isLoadingProvider === 'facebook' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0z" />
            </svg>
          )}
        </button>

        {/* Apple */}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void onSocialLogin('apple')}
          title="Apple"
          aria-label="Kontynuuj przez Apple"
          className="w-8 h-8 rounded-full bg-black hover:bg-slate-900 border border-white/25 text-white flex items-center justify-center shadow cursor-pointer transition disabled:opacity-60"
        >
          {isLoadingProvider === 'apple' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
            </svg>
          )}
        </button>

        {/* X */}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void onSocialLogin('twitter')}
          title="X (Twitter)"
          aria-label="Kontynuuj przez X"
          className="w-8 h-8 rounded-full bg-slate-900 hover:bg-slate-800 border border-white/20 text-white flex items-center justify-center shadow cursor-pointer transition disabled:opacity-60"
        >
          {isLoadingProvider === 'twitter' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          )}
        </button>

        {/* Microsoft */}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void onSocialLogin('microsoft')}
          title="Microsoft / Hotmail"
          aria-label="Kontynuuj przez Microsoft"
          className="w-8 h-8 rounded-full bg-[#1a2b42] hover:bg-[#233856] border border-white/20 flex items-center justify-center shadow cursor-pointer transition disabled:opacity-60"
        >
          {isLoadingProvider === 'microsoft' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
          ) : (
            <svg className="w-3.5 h-3.5" viewBox="0 0 21 21" aria-hidden="true">
              <rect x="1" y="1" width="9" height="9" fill="#F25022" />
              <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
              <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
              <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
};
