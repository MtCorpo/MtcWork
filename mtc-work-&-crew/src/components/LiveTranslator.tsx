import React, { useState } from 'react';
import { Languages, Send, Construction } from 'lucide-react';

/**
 * Live translator — MVP UI (w budowie).
 * Czat tekstowy z wyborem języka. Silnik tłumaczenia wymaga backendowego
 * proxy i konta dostawcy (klucze API nigdy w frontendzie / repo),
 * dlatego wiadomości nie są jeszcze tłumaczone ani wysyłane do innych osób.
 */
const LANGS = [
  { code: 'pl', label: 'Polski' },
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
  { code: 'uk', label: 'Українська' },
  { code: 'zh', label: '中文' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'nl', label: 'Nederlands' },
  { code: 'sv', label: 'Svenska' },
  { code: 'no', label: 'Norsk' },
];

interface Msg { id: number; text: string; from: string; to: string }

export const LiveTranslator: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const [fromLang, setFromLang] = useState('pl');
  const [toLang, setToLang] = useState('en');
  const [draft, setDraft] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>([]);

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    setMsgs((m) => [...m, { id: Date.now(), text, from: fromLang, to: toLang }]);
    setDraft('');
  };

  return (
    <section className="rounded-2xl border border-cyan-300/25 bg-slate-950 text-white p-3 space-y-3" aria-label="Live translator — w budowie">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-extrabold">
          <Languages className="h-4 w-4 text-cyan-300" /> Live translator — czat
        </h3>
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-300/10 px-2 py-0.5 text-[10px] font-black text-amber-200">
          <Construction className="h-3 w-3" /> W BUDOWIE
        </span>
      </div>
      <p className="text-[11px] leading-relaxed text-slate-300">
        Wybierz języki i napisz wiadomość. Tłumaczenie na żywo (tekst, potem głos i wideo dla 192 krajów)
        ruszy po podpięciu silnika tłumaczeń przez bezpieczny backend — bez kluczy API w aplikacji.
        Na razie wiadomości zostają tylko na tym urządzeniu i nie są tłumaczone.
      </p>
      <div className="flex items-center gap-2 text-xs font-bold">
        <select value={fromLang} onChange={(e) => setFromLang(e.target.value)} aria-label="Język źródłowy"
          className="flex-1 rounded-xl border border-white/15 bg-slate-900 px-2 py-2">
          {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
        </select>
        <button type="button" aria-label="Zamień języki"
          onClick={() => { setFromLang(toLang); setToLang(fromLang); }}
          className="rounded-xl border border-cyan-300/40 bg-cyan-300/10 px-2.5 py-2 text-cyan-200">⇄</button>
        <select value={toLang} onChange={(e) => setToLang(e.target.value)} aria-label="Język docelowy"
          className="flex-1 rounded-xl border border-white/15 bg-slate-900 px-2 py-2">
          {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
        </select>
      </div>
      <div className={`${compact ? 'max-h-32' : 'max-h-56'} space-y-2 overflow-y-auto`} aria-live="polite">
        {msgs.length === 0 && (
          <p className="text-[11px] text-slate-400">Brak wiadomości. Przykład: „Dzień dobry, szukam pracy w okolicy”.</p>
        )}
        {msgs.map((m) => (
          <div key={m.id} className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-sm bg-cyan-300/15 border border-cyan-300/25 px-3 py-2">
            <p className="text-xs">{m.text}</p>
            <p className="mt-1 text-[10px] text-amber-200">
              {m.from.toUpperCase()} → {m.to.toUpperCase()}: tłumaczenie w budowie
            </p>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input value={draft} onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
          placeholder="Napisz wiadomość…" aria-label="Wiadomość do przetłumaczenia"
          className="flex-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-2.5 text-xs placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-300" />
        <button type="button" onClick={send}
          className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-300 px-3 py-2.5 text-xs font-black text-slate-950 hover:bg-cyan-200">
          <Send className="h-3.5 w-3.5" /> Wyślij
        </button>
      </div>
    </section>
  );
};
