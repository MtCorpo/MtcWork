import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Heart,
  Mail,
  MessageSquare,
  Phone,
  User,
} from 'lucide-react';
import { AppLanguage, CREATOR_INFO, JobItem, PaymentMethodType } from '../types/jobs';
import { UI_DICT } from '../lib/i18n';
import { BlikPaymentPanel } from './BlikPaymentPanel';

interface BlikBannerProps {
  selectedBlikAmount: string;
  copiedBlik: boolean;
  language?: AppLanguage;
  smsPremiumEnabled?: boolean;
  freeLimitSummary?: string;
  onSelectAmount: (preset: string) => void;
  onCopyBlik: () => void;
  onConfirmInlinePayment: (payload: {
    method: PaymentMethodType;
    providerLabel: string;
    amountPln: number;
    status: 'CONFIRMED' | 'PENDING_SMS';
    job?: JobItem | null;
  }) => void;
  onOpenLegal: (type: 'TERMS' | 'PRIVACY') => void;
}

export const BlikBanner: React.FC<BlikBannerProps> = ({
  selectedBlikAmount,
  copiedBlik,
  language = 'pl',
  smsPremiumEnabled = false,
  freeLimitSummary,
  onSelectAmount,
  onCopyBlik,
  onConfirmInlinePayment,
  onOpenLegal,
}) => {
  const t = UI_DICT[language];
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [showExpandedBlik, setShowExpandedBlik] = useState(false);
  const [showCreatorContact, setShowCreatorContact] = useState(false);
  const [inlineBlikCode, setInlineBlikCode] = useState('');
  const [customAmount, setCustomAmount] = useState('15');
  const [copiedTitle, setCopiedTitle] = useState(false);
  const [inlineFeedback, setInlineFeedback] = useState<string | null>(null);

  const parsePresetPln = (label: string) => {
    if (label === 'Inna kwota') return Math.max(1, Number(customAmount) || 15);
    const match = label.match(/\d+/);
    return match ? Number(match[0]) : 5;
  };

  const activeAmountPln = parsePresetPln(selectedBlikAmount);

  const handleCopyTitle = async () => {
    try {
      await navigator.clipboard.writeText(CREATOR_INFO.donationTitle);
    } catch {
      // Ignore clipboard restriction
    }
    setCopiedTitle(true);
    setTimeout(() => setCopiedTitle(false), 2000);
  };

  const handleInlineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inlineBlikCode.replace(/\D/g, '');
    if (cleaned.length === 6) {
      onConfirmInlinePayment({
        method: 'BLIK_CODE',
        providerLabel: 'Datek BLIK (kod 6-cyfrowy)',
        amountPln: activeAmountPln,
        status: 'CONFIRMED',
      });
      setInlineFeedback(
        `Zlecono datek ${activeAmountPln} zł przez BLIK (kod ${cleaned}). Zatwierdź w banku.`
      );
      setInlineBlikCode('');
    } else {
      setShowExpandedBlik((prev) => !prev);
    }
  };

  return (
    <section
      aria-label="Datek dla twórcy BLIK"
      className="bg-slate-50 dark:bg-[#152238] border border-slate-200 dark:border-slate-700/70 rounded-2xl overflow-hidden shadow-2xs transition-colors"
    >
      {/* Collapsible Top Tile Header */}
      <button
        type="button"
        onClick={() => setIsPanelOpen((prev) => !prev)}
        aria-expanded={isPanelOpen}
        className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-100/70 dark:hover:bg-slate-800/60 transition cursor-pointer"
      >
        <div className="min-w-0 flex items-center gap-2">
          <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500 shrink-0" />
          <div className="min-w-0">
            <div className="font-extrabold text-[12px] text-slate-900 dark:text-white flex items-center gap-1.5 leading-tight">
              <span>{t.blikTitle}</span>
              <span className="bg-[#111827] text-white text-[9.5px] font-black px-1.5 py-0.5 rounded">
                bl<span className="text-rose-400">i</span>k
              </span>
            </div>
            {!isPanelOpen && (
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {freeLimitSummary || t.blikSubtitle}
              </p>
            )}
          </div>
        </div>

        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#0284c7] dark:text-sky-400 shrink-0">
          <span>{isPanelOpen ? t.blikCollapse : t.blikExpand}</span>
          {isPanelOpen ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </span>
      </button>

      {isPanelOpen && (
        <div className="px-3 pb-3 pt-1.5 border-t border-slate-200 dark:border-slate-700/70 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10.5px] text-slate-600 dark:text-slate-300 leading-snug">
              Dobrowolne wsparcie prywatne dla twórcy (BLIK na telefon / Revolut)
            </p>
            <button
              type="button"
              onClick={() => setShowExpandedBlik((prev) => !prev)}
              className="bg-[#111827] hover:bg-slate-800 text-white font-black text-[10.5px] px-2 py-1 rounded-md tracking-tight shrink-0 inline-flex items-center gap-1 cursor-pointer"
              aria-expanded={showExpandedBlik}
            >
              <span>Banki / Revolut</span>
              {showExpandedBlik ? (
                <ChevronUp className="w-3 h-3 text-slate-300" />
              ) : (
                <ChevronDown className="w-3 h-3 text-slate-300" />
              )}
            </button>
          </div>

      {/* 4-Column Amounts matching Wzór 4 */}
      <div className="grid grid-cols-4 gap-1.5">
        {['5 zł', '10 zł', '20 zł', 'Inna kwota'].map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => {
              onSelectAmount(preset);
              setInlineFeedback(null);
            }}
            className={`text-[11px] font-bold py-1.5 px-1 rounded-lg border transition cursor-pointer tabular-nums truncate ${
              selectedBlikAmount === preset
                ? 'bg-[#0284c7] text-white border-[#0284c7] shadow-2xs'
                : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {preset}
          </button>
        ))}
      </div>

      {selectedBlikAmount === 'Inna kwota' && (
        <input
          type="number"
          min={1}
          max={100000}
          placeholder="Wpisz własną kwotę (zł)"
          value={customAmount}
          onChange={(e) => setCustomAmount(e.target.value)}
          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
        />
      )}

      {/* BLIK 6-digit input + "Datek BLIK" primary CTA */}
      <form onSubmit={handleInlineSubmit} className="flex items-center gap-2">
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          placeholder="Wpisz kod BLIK"
          value={inlineBlikCode}
          onChange={(e) => setInlineBlikCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
        />
        <button
          type="submit"
          className="bg-[#0284c7] hover:bg-sky-600 text-white font-extrabold text-xs px-3.5 py-2 rounded-xl transition cursor-pointer shrink-0 shadow-xs"
        >
          Datek BLIK
        </button>
      </form>

      {inlineFeedback && (
        <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-lg px-2.5 py-1.5">
          {inlineFeedback}
        </div>
      )}

      {/* Expandable Accelerated BLIK Panel (Banki Polskie, Revolut, App BLIK) */}
      {showExpandedBlik && (
        <BlikPaymentPanel
          initialMode="BLIK"
          initialAmountPln={activeAmountPln}
          smsPremiumEnabled={smsPremiumEnabled}
          copiedBlik={copiedBlik}
          onCopyBlik={onCopyBlik}
          onConfirmPayment={onConfirmInlinePayment}
          onClose={() => setShowExpandedBlik(false)}
        />
      )}

      {/* Collapsible Accordion: Kontakt i dane twórcy */}
      <div className="border-t border-slate-200 dark:border-slate-700 pt-1.5">
        <button
          type="button"
          onClick={() => setShowCreatorContact((prev) => !prev)}
          aria-expanded={showCreatorContact}
          className="w-full flex items-center justify-between gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white py-1 px-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>Kontakt i dane twórcy</span>
          </span>
          {showCreatorContact ? (
            <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
          )}
        </button>

        {showCreatorContact && (
          <div className="mt-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 space-y-2 text-[11px] text-slate-700 dark:text-slate-300">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                Twórca: <strong className="text-slate-950 dark:text-white">{CREATOR_INFO.name}</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <Phone className="w-3 h-3 text-slate-500" />
                Tel:{' '}
                <strong className="text-slate-950 dark:text-white tabular-nums">
                  {CREATOR_INFO.contactPhone}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <Mail className="w-3 h-3 text-slate-500" />
                E-mail:{' '}
                <strong className="text-slate-950 dark:text-white">{CREATOR_INFO.email}</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
              <span>
                BLIK na telefon:{' '}
                <strong className="text-slate-950 dark:text-white tabular-nums">
                  {CREATOR_INFO.blikPhone}
                </strong>
              </span>
              <button
                type="button"
                onClick={onCopyBlik}
                className="inline-flex items-center gap-1 text-[10px] font-bold bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 px-2 py-0.5 rounded text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                {copiedBlik ? (
                  <Check className="w-2.5 h-2.5 text-emerald-600" />
                ) : (
                  <Copy className="w-2.5 h-2.5" />
                )}
                <span>{copiedBlik ? 'Skopiowano' : 'Kopiuj numer'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="min-w-0">
                Sugerowany tytuł przelewu:{' '}
                <strong className="text-slate-950 dark:text-white">
                  &bdquo;{CREATOR_INFO.donationTitle}&rdquo;
                </strong>
              </span>
              <button
                type="button"
                onClick={() => void handleCopyTitle()}
                className="inline-flex items-center gap-1 text-[10px] font-bold bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 px-2 py-0.5 rounded text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer shrink-0"
              >
                {copiedTitle ? (
                  <Check className="w-2.5 h-2.5 text-emerald-600" />
                ) : (
                  <Copy className="w-2.5 h-2.5" />
                )}
                <span>{copiedTitle ? 'Skopiowano' : 'Kopiuj tytuł'}</span>
              </button>
            </div>

            {/* SMS Premium: shown only when enabled in Admin Panel */}
            {smsPremiumEnabled && (
              <div className="pt-1 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[10.5px]">
                  <span className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-300">
                    <MessageSquare className="w-3 h-3 text-emerald-500" />
                    <span>SMS Premium (nr {CREATOR_INFO.smsNumber}):</span>
                  </span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    Aktywne
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[5, 10, 20].map((smsAmt) => (
                    <button
                      key={`banner-sms-active-${smsAmt}`}
                      type="button"
                      onClick={() => {
                        onConfirmInlinePayment({
                          method: 'SMS_PREMIUM',
                          providerLabel: `SMS Premium (${CREATOR_INFO.smsNumber})`,
                          amountPln: smsAmt,
                          status: 'PENDING_SMS',
                        });
                        setInlineFeedback(
                          `Wyślij SMS o treści ${CREATOR_INFO.smsPrefix} pod nr ${CREATOR_INFO.smsNumber} (${smsAmt} zł + VAT).`
                        );
                      }}
                      className="text-[10.5px] font-bold py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 cursor-pointer tabular-nums"
                    >
                      SMS {smsAmt} zł
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Legal fine print + clickable modal links */}
            <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed pt-1 border-t border-slate-100 dark:border-slate-800">
              Wpłata jest dobrowolną darowizną na cele osobiste twórcy aplikacji bez świadczenia
              wzajemnego. Nie wpływa na widoczność ogłoszeń. Portal MTC Work nie odpowiada za treść
              ogłoszeń ani przebieg zleceń.
            </p>

            <div className="flex items-center gap-3 text-[10.5px] font-bold text-[#0284c7] dark:text-sky-400 pt-0.5">
              <button
                type="button"
                onClick={() => onOpenLegal('TERMS')}
                className="hover:underline cursor-pointer"
              >
                Regulamin (DSA)
              </button>
              <span className="text-slate-400">&bull;</span>
              <button
                type="button"
                onClick={() => onOpenLegal('PRIVACY')}
                className="hover:underline cursor-pointer"
              >
                Polityka Prywatności i Cookies
              </button>
            </div>
          </div>
        )}
      </div>
        </div>
      )}
    </section>
  );
};
