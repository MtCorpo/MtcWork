import React from 'react';
import { Phone, Mail, MessagesSquare, Mic, Video, UserRound, Globe2 } from 'lucide-react';
import { LiveTranslator } from './LiveTranslator';

/**
 * Profil kontaktowy MTC Work & Crew — główne miejsce kontaktu MTC.
 * Decyzja Mikro 2026-12-27: tel. 663551361 (PL), mtcgrupa@hotmail.com,
 * rozmowy w czasie rzeczywistym przez profil z translatorem wiadomości
 * i rozmów w różnych językach, docelowo z podmiotem fizycznym.
 */
export const MTC_CONTACT_PHONE = '663551361';
export const MTC_CONTACT_PHONE_DISPLAY = '663 551 361';
export const MTC_CONTACT_EMAIL = 'mtcgrupa@hotmail.com';

const STAGES = [
  {
    icon: MessagesSquare,
    title: 'Etap 1 — czat tekstowy z translatorem',
    status: 'W BUDOWIE',
    text: 'Piszesz w swoim języku, obsługa MTC odpowiada po polsku, translator tłumaczy wiadomości na żywo (PL ⇄ języki, docelowo 192 kraje).',
  },
  {
    icon: Mic,
    title: 'Etap 2 — rozmowa głosowa z napisami',
    status: 'PLANOWANY',
    text: 'Mówisz w swoim języku, druga strona słyszy tłumaczenie i widzi napisy w czasie rzeczywistym.',
  },
  {
    icon: Video,
    title: 'Etap 3 — pełny głos i wideo',
    status: 'PLANOWANY',
    text: 'Rozmowa wideo z translatorem na żywo — jak rozmowa twarzą w twarz, bez bariery językowej.',
  },
];

export const MtcContactProfile: React.FC = () => (
  <div className="space-y-3">
    <section
      className="rounded-2xl border border-cyan-300/25 bg-slate-950 p-4 text-white space-y-3"
      aria-label="Kontakt MTC Work and Crew"
    >
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-cyan-300/15 border border-cyan-300/40 text-cyan-200">
          <UserRound className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-black leading-tight">MTC Work &amp; Crew</h2>
          <p className="text-[11px] leading-snug text-slate-300">
            Główne miejsce kontaktu MTC MicroTechCorpo — rozmowa z podmiotem
            fizycznym, w Twoim języku, przez translator wiadomości i rozmów.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <a
          href={`tel:+48${MTC_CONTACT_PHONE}`}
          className="flex items-center gap-2.5 rounded-xl border border-cyan-300/40 bg-cyan-300/10 px-3 py-3 text-sm font-black text-cyan-100 hover:bg-cyan-300/20"
        >
          <Phone className="h-4 w-4 shrink-0" />
          <span>
            {MTC_CONTACT_PHONE_DISPLAY}
            <span className="block text-[10px] font-semibold text-slate-300">
              telefon MTC (język polski)
            </span>
          </span>
        </a>
        <a
          href={`mailto:${MTC_CONTACT_EMAIL}`}
          className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/5 px-3 py-3 text-sm font-black text-white hover:bg-white/10"
        >
          <Mail className="h-4 w-4 shrink-0 text-cyan-300" />
          <span className="min-w-0 break-all">
            {MTC_CONTACT_EMAIL}
            <span className="block text-[10px] font-semibold text-slate-300">
              e-mail MTC
            </span>
          </span>
        </a>
      </div>

      <p className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-300">
        <Globe2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" />
        Kontakt w Twoim języku: napisz lub zadzwoń — translator jest warstwą
        pośrednią, po stronie MTC rozmawia człowiek. Ustalenia umów i cen
        potwierdzamy na piśmie; tłumaczenie maszynowe nie zastępuje tłumacza
        przysięgłego ani medycznego.
      </p>
    </section>

    <section
      className="rounded-2xl border border-white/10 bg-slate-950 p-4 text-white space-y-2.5"
      aria-label="Etapy live czatu z translatorem"
    >
      <h3 className="text-sm font-extrabold">Live czat z translatorem — etapy</h3>
      {STAGES.map((stage) => (
        <div
          key={stage.title}
          className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5"
        >
          <stage.icon className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold">{stage.title}</p>
            <p className="text-[11px] leading-relaxed text-slate-300">{stage.text}</p>
          </div>
          <span className="shrink-0 rounded-full border border-amber-300/40 bg-amber-300/10 px-2 py-0.5 text-[9px] font-black text-amber-200">
            {stage.status}
          </span>
        </div>
      ))}
    </section>

    <LiveTranslator />
  </div>
);
