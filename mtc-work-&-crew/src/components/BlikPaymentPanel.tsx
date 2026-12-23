import React, { useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  MessageSquare,
  Phone,
  ShieldCheck,
  Smartphone,
  X,
  Zap,
} from 'lucide-react';
import { CREATOR_INFO, JobItem, PaymentMethodType } from '../types/jobs';

const POLISH_BANKS = [
  { id: 'pko', label: 'PKO BP (IKO)', badge: 'IKO', color: 'bg-[#003574] text-white' },
  { id: 'mbank', label: 'mBank', badge: 'mB', color: 'bg-[#E31E24] text-white' },
  { id: 'ing', label: 'ING Bank', badge: 'ING', color: 'bg-[#FF6200] text-white' },
  { id: 'santander', label: 'Santander', badge: 'SAN', color: 'bg-[#EC0000] text-white' },
  { id: 'pekao', label: 'Pekao (PeoPay)', badge: 'PEO', color: 'bg-[#C4161C] text-white' },
  { id: 'millennium', label: 'Millennium', badge: 'MIL', color: 'bg-[#B0004E] text-white' },
  { id: 'alior', label: 'Alior Bank', badge: 'ALR', color: 'bg-[#7A173B] text-white' },
  { id: 'bnp', label: 'BNP Paribas', badge: 'BNP', color: 'bg-[#00915A] text-white' },
  { id: 'velobank', label: 'VeloBank', badge: 'VEL', color: 'bg-[#0B3B2E] text-white' },
  { id: 'creditagricole', label: 'Credit Agricole', badge: 'CA', color: 'bg-[#007D84] text-white' },
];

interface BlikPaymentPanelProps {
  initialMode?: 'BLIK' | 'SMS';
  initialAmountPln?: number;
  smsPremiumEnabled?: boolean;
  contextJob?: JobItem | null;
  copiedBlik: boolean;
  onCopyBlik: () => void;
  onConfirmPayment: (payload: {
    method: PaymentMethodType;
    providerLabel: string;
    amountPln: number;
    status: 'CONFIRMED' | 'PENDING_SMS';
    job?: JobItem | null;
  }) => void;
  onClose?: () => void;
}

export const BlikPaymentPanel: React.FC<BlikPaymentPanelProps> = ({
  initialMode = 'BLIK',
  initialAmountPln = 5,
  smsPremiumEnabled = false,
  contextJob = null,
  copiedBlik,
  onCopyBlik,
  onConfirmPayment,
  onClose,
}) => {
  const [channel, setChannel] = useState<'BLIK' | 'SMS'>(
    smsPremiumEnabled && initialMode === 'SMS' ? 'SMS' : 'BLIK'
  );
  const [amountPln, setAmountPln] = useState<number>(initialAmountPln || 5);
  const [customAmount, setCustomAmount] = useState<string>(String(initialAmountPln || 5));
  const [blikCode, setBlikCode] = useState<string>('');
  const [selectedBank, setSelectedBank] = useState<string | null>(null);
  const [revolutSelected, setRevolutSelected] = useState<boolean>(false);
  const [copiedTitle, setCopiedTitle] = useState<boolean>(false);
  const [confirmedMsg, setConfirmedMsg] = useState<string | null>(null);

  const selectPresetAmount = (val: number) => {
    setAmountPln(val);
    setCustomAmount(String(val));
    setConfirmedMsg(null);
  };

  const effectiveAmount = Math.max(1, Math.min(100000, Number(customAmount) || amountPln || 5));

  const handleCopyTitle = async () => {
    try {
      await navigator.clipboard.writeText(CREATOR_INFO.donationTitle);
    } catch {
      // Ignore clipboard failure
    }
    setCopiedTitle(true);
    setTimeout(() => setCopiedTitle(false), 2000);
  };

  const handlePayWithCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = blikCode.replace(/\D/g, '');
    if (cleaned.length !== 6) return;
    setConfirmedMsg(
      `Wysłano autoryzację kodu BLIK (${cleaned.slice(0, 3)} ${cleaned.slice(3)}) na ${effectiveAmount} zł. Zatwierdź w aplikacji bankowej.`
    );
    onConfirmPayment({
      method: 'BLIK_CODE',
      providerLabel: 'Datek BLIK (kod 6-cyfrowy)',
      amountPln: effectiveAmount,
      status: 'CONFIRMED',
      job: contextJob,
    });
    setBlikCode('');
  };

  const handlePayWithBank = (bankLabel: string) => {
    setSelectedBank(bankLabel);
    setRevolutSelected(false);
    setConfirmedMsg(
      `Uruchomiono przyspieszony BLIK przez ${bankLabel} (${effectiveAmount} zł → tel. ${CREATOR_INFO.blikPhone}, tytuł: ${CREATOR_INFO.donationTitle}).`
    );
    onConfirmPayment({
      method: 'BLIK_BANK',
      providerLabel: `Datek BLIK • ${bankLabel}`,
      amountPln: effectiveAmount,
      status: 'CONFIRMED',
      job: contextJob,
    });
  };

  const handlePayWithRevolut = () => {
    setRevolutSelected(true);
    setSelectedBank(null);
    setConfirmedMsg(
      `Aktywowano BLIK Revolut na telefon ${CREATOR_INFO.blikPhone} (${effectiveAmount} zł). Potwierdź w aplikacji Revolut.`
    );
    onConfirmPayment({
      method: 'BLIK_REVOLUT',
      providerLabel: 'Datek BLIK Revolut',
      amountPln: effectiveAmount,
      status: 'CONFIRMED',
      job: contextJob,
    });
  };

  const handlePayPhoneTransfer = () => {
    setConfirmedMsg(
      `Przelew BLIK na telefon ${CREATOR_INFO.blikPhone} (${effectiveAmount} zł) przygotowany — tytuł: „${CREATOR_INFO.donationTitle}”.`
    );
    onConfirmPayment({
      method: 'BLIK_PHONE',
      providerLabel: `Datek BLIK na tel. (${CREATOR_INFO.blikPhone})`,
      amountPln: effectiveAmount,
      status: 'CONFIRMED',
      job: contextJob,
    });
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-3 space-y-3 shadow-lg text-slate-900 dark:text-slate-100">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="bg-[#12161F] text-white text-[10px] font-black px-2 py-0.5 rounded">
              bl<span className="text-rose-400">i</span>k
            </span>
            <h3 className="text-xs font-extrabold truncate">
              Datek BLIK — przyspieszone wsparcie
            </h3>
          </div>
          {contextJob ? (
            <p className="text-[10.5px] text-slate-600 dark:text-slate-400 truncate mt-0.5">
              Przy ogłoszeniu: <strong>{contextJob.title}</strong>
            </p>
          ) : (
            <p className="text-[10.5px] text-slate-600 dark:text-slate-400 mt-0.5">
              Dobrowolne wsparcie prywatne dla twórcy (BLIK na telefon / Revolut)
            </p>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij panel wsparcia"
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Mode Switcher (SMS Premium tab appears only when enabled in Admin) */}
      {smsPremiumEnabled && (
        <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => {
              setChannel('BLIK');
              setConfirmedMsg(null);
            }}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              channel === 'BLIK'
                ? 'bg-[#12161F] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-rose-400" />
            <span>Datek BLIK</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setChannel('SMS');
              setConfirmedMsg(null);
            }}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              channel === 'SMS'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>SMS Premium</span>
          </button>
        </div>
      )}

      {/* Amount Selection */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
          <span>Kwota darowizny:</span>
          <span className="text-emerald-700 dark:text-emerald-400 font-extrabold tabular-nums">
            {effectiveAmount} zł
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[5, 10, 20, 50].map((val) => (
            <button
              key={`amt-${val}`}
              type="button"
              onClick={() => selectPresetAmount(val)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border tabular-nums transition cursor-pointer ${
                effectiveAmount === val
                  ? 'bg-[#0284c7] border-[#0284c7] text-white'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              {val} zł
            </button>
          ))}
          <input
            type="number"
            min={1}
            max={100000}
            value={customAmount}
            onChange={(e) => setCustomAmount(e.target.value)}
            aria-label="Własna kwota w zł"
            className="w-20 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1 text-[11px] font-bold tabular-nums focus:outline-none focus:border-sky-500"
          />
        </div>
      </div>

      {!smsPremiumEnabled || channel === 'BLIK' ? (
        <div className="space-y-3">
          {/* 1. Aplikacja BLIK: 6-cyfrowy kod BLIK + BLIK na telefon */}
          <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-rose-500" />
                <span>Aplikacja BLIK (Kod 6-cyfrowy)</span>
              </span>
              <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-1.5 py-0.5 rounded">
                Aktywny
              </span>
            </div>

            <form onSubmit={handlePayWithCode} className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Wpisz 6 cyfr kodu BLIK"
                value={blikCode}
                onChange={(e) => setBlikCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-2.5 py-2 text-xs font-extrabold tracking-widest tabular-nums focus:outline-none focus:border-sky-500"
              />
              <button
                type="submit"
                disabled={blikCode.length !== 6}
                className="bg-[#0284c7] hover:bg-sky-600 disabled:opacity-45 text-white font-extrabold text-[11px] px-3 py-2 rounded-lg transition cursor-pointer shrink-0"
              >
                Datek BLIK
              </button>
            </form>

            {/* BLIK na telefon + sugerowany tytuł */}
            <div className="pt-1.5 border-t border-slate-200/80 dark:border-slate-700 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="text-[11px] text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Phone className="w-3 h-3 text-slate-500" />
                  <span>BLIK na tel.:</span>
                  <strong className="text-slate-950 dark:text-white tabular-nums">
                    {CREATOR_INFO.blikPhone}
                  </strong>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onCopyBlik}
                    className="inline-flex items-center gap-1 text-[10px] font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {copiedBlik ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedBlik ? 'Skopiowano' : 'Kopiuj numer'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePayPhoneTransfer}
                    className="text-[10px] font-extrabold bg-amber-400 hover:bg-amber-300 text-slate-950 px-2 py-1 rounded-md cursor-pointer"
                  >
                    Wyślij na telefon
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10.5px] text-slate-600 dark:text-slate-300">
                <span className="truncate">
                  Tytuł: <strong>{CREATOR_INFO.donationTitle}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyTitle()}
                  className="inline-flex items-center gap-1 text-[10px] font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 px-2 py-0.5 rounded-md cursor-pointer shrink-0"
                >
                  {copiedTitle ? <Check className="w-2.5 h-2.5 text-emerald-600" /> : <Copy className="w-2.5 h-2.5" />}
                  <span>{copiedTitle ? 'Skopiowano' : 'Kopiuj tytuł'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* 2. BLIK Revolut */}
          <div className="bg-slate-900 dark:bg-slate-950 text-white rounded-xl p-2.5 flex items-center justify-between gap-2 border border-slate-800">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-white text-slate-950 font-black text-xs flex items-center justify-center shrink-0">
                R
              </span>
              <div className="min-w-0">
                <div className="text-[11.5px] font-extrabold truncate">
                  BLIK Revolut &bull; Szybki przelew P2P
                </div>
                <div className="text-[10px] text-slate-300 truncate">
                  Kod BLIK w Revolut lub na nr +48 {CREATOR_INFO.blikPhone}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handlePayWithRevolut}
              className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-extrabold transition cursor-pointer shrink-0 ${
                revolutSelected
                  ? 'bg-emerald-500 text-white'
                  : 'bg-white hover:bg-slate-100 text-slate-950'
              }`}
            >
              {revolutSelected ? 'Wybrano' : 'Płać Revolut'}
            </button>
          </div>

          {/* 3. Polskie Banki BLIK */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-sky-600" />
                <span>Banki Polskie — Przyspieszony BLIK</span>
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">Wybierz bank</span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {POLISH_BANKS.map((bank) => {
                const isSelected = selectedBank === bank.label;
                return (
                  <button
                    key={bank.id}
                    type="button"
                    onClick={() => handlePayWithBank(bank.label)}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-left transition cursor-pointer ${
                      isSelected
                        ? 'bg-sky-50 dark:bg-sky-950/60 border-sky-500 ring-1 ring-sky-400'
                        : 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-md text-[8.5px] font-black flex items-center justify-center shrink-0 ${bank.color}`}
                    >
                      {bank.badge}
                    </span>
                    <span className="text-[10.5px] font-bold truncate">{bank.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Active SMS Premium module when enabled in Admin */
        <div className="bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold">SMS Premium</span>
            <span className="text-[10px] font-bold bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 px-2 py-0.5 rounded">
              Aktywne (nr {CREATOR_INFO.smsNumber})
            </span>
          </div>

          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Wyślij SMS o treści <strong>{CREATOR_INFO.smsPrefix}</strong> pod numer{' '}
            <strong>{CREATOR_INFO.smsNumber}</strong> lub kliknij wybraną kwotę poniżej.
          </p>

          <div className="grid grid-cols-3 gap-1.5">
            {[5, 10, 20].map((val) => (
              <button
                key={`active-sms-${val}`}
                type="button"
                onClick={() => {
                  setConfirmedMsg(
                    `Przygotowano SMS Premium (${val} zł + VAT) na nr ${CREATOR_INFO.smsNumber} o treści ${CREATOR_INFO.smsPrefix}.`
                  );
                  onConfirmPayment({
                    method: 'SMS_PREMIUM',
                    providerLabel: `SMS Premium (${CREATOR_INFO.smsNumber})`,
                    amountPln: val,
                    status: 'PENDING_SMS',
                    job: contextJob,
                  });
                }}
                className="bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-slate-800 border border-emerald-400 dark:border-emerald-700 text-slate-900 dark:text-slate-100 font-bold text-[11px] py-2 rounded-lg cursor-pointer transition tabular-nums"
              >
                SMS {val} zł
              </button>
            ))}
          </div>
        </div>
      )}

      {confirmedMsg && (
        <div className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 rounded-xl p-2.5 text-[11px] flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <span className="leading-snug font-semibold">{confirmedMsg}</span>
        </div>
      )}

      <div className="flex items-start gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
        <span>
          Wpłata jest dobrowolną darowizną na cele osobiste twórcy aplikacji bez świadczenia
          wzajemnego. Nie wpływa na widoczność ogłoszeń.
        </span>
      </div>
    </div>
  );
};

interface BlikPaymentModalProps extends BlikPaymentPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BlikPaymentModal: React.FC<BlikPaymentModalProps> = ({
  isOpen,
  onClose,
  ...props
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Panel Datek BLIK"
    >
      <div className="w-full max-w-[430px] max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl">
        <BlikPaymentPanel {...props} onClose={onClose} />
      </div>
    </div>
  );
};
