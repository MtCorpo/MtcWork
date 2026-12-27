import React, { useState } from 'react';
import { LocateFixed, BusFront, ChevronDown, ChevronUp, Navigation, MapPin } from 'lucide-react';

type Props = {
  destination: string;
  onRecenter: () => void;
};

const tabs = {
  legendy: 'Wybierz punkt na mapie lub zlecenie, aby zobaczyć cel i przygotować dojazd.',
  historia: 'Historia trasy pojawi się po wybraniu punktu docelowego.',
  ciekawostki: 'Informacje o punktach usługowych i miejscach w pobliżu będą dostępne po wskazaniu celu.',
};

export function MtcWorkNavigationOverlay({ destination, onRecenter }: Props) {
  const [activeTab, setActiveTab] = useState<keyof typeof tabs>('legendy');
  const [mode, setMode] = useState('Transport');
  const [progress, setProgress] = useState(0);
  const [open, setOpen] = useState(false);
  const modes = ['Transport', 'Samochód', 'Pieszo', 'Rower'];

  const startNavigation = () => {
    const query = encodeURIComponent(destination);
    const travelMode = mode === 'Pieszo' ? 'walking' : mode === 'Rower' ? 'bicycling' : 'driving';
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${query}&travelmode=${travelMode}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <section aria-label="Nakładka nawigacji MTC Work" className="relative z-10 mx-0 mb-3 rounded-[26px] border border-cyan-300/30 bg-slate-950 p-3.5 text-slate-50 shadow-2xl shadow-black/40">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-2 text-left">
          {open ? <ChevronUp className="h-4 w-4 shrink-0 text-cyan-300" /> : <ChevronDown className="h-4 w-4 shrink-0 text-cyan-300" />}
          <span className="min-w-0">
            <span className="block text-[10px] font-bold tracking-[0.16em] text-slate-400">MTCWORK &amp; CREW • NAWIGACJA</span>
            <span className="block truncate text-xs font-extrabold text-white">{open ? 'Zwiń panel nawigacji' : `Rozwiń nawigację: ${destination}`}</span>
          </span>
        </button>
        <button type="button" onClick={onRecenter} aria-label="Wyśrodkuj mapę" className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10">
          <LocateFixed className="h-4 w-4 text-sky-300" />
        </button>
      </div>
      {open && (<div className="mt-3">
      <div className="grid grid-cols-[84px_1fr] gap-3">
        <div className="flex min-h-[68px] items-center justify-center rounded-xl border border-sky-400/40 bg-gradient-to-br from-slate-700 to-slate-950 text-center text-[10px] text-sky-200">
          <MapPin className="mr-1 h-4 w-4" /> Mapa
        </div>
        <div className="flex flex-wrap content-start gap-1.5">
          {(Object.keys(tabs) as Array<keyof typeof tabs>).map((tab) => (
            <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={`rounded-full border px-3 py-1.5 text-xs capitalize transition ${activeTab === tab ? 'border-blue-300 bg-blue-600 text-white shadow-lg shadow-blue-500/30' : 'border-white/15 bg-white/10 text-slate-200'}`}>
              {tab === 'legendy' ? 'Legendy' : tab === 'historia' ? 'Historia' : 'Ciekawostki'}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-3">
        <div className="text-xs text-slate-400">Trasa podróży</div>
        <div className="mt-0.5 truncate text-lg font-bold">{destination}</div>
        <p className="mt-1 min-h-8 text-xs leading-relaxed text-slate-300">{tabs[activeTab]}</p>
      </div>
      <div className="my-3">
        <input aria-label="Postęp trasy" type="range" min="0" max="100" value={progress} onChange={(event) => setProgress(Number(event.target.value))} className="h-1 w-full cursor-pointer accent-sky-400" />
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => setMode(modes[(modes.indexOf(mode) + 1) % modes.length])} className="flex h-11 flex-1 items-center justify-between rounded-full border border-white/15 bg-slate-900/80 px-4 text-sm">
          <span className="flex items-center gap-2"><BusFront className="h-4 w-4 text-sky-300" />{mode}</span><ChevronDown className="h-4 w-4" />
        </button>
        <button type="button" onClick={startNavigation} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-blue-700 shadow-lg shadow-blue-600/40" aria-label="Rozpocznij nawigację">
          <Navigation className="h-5 w-5" />
        </button>
      </div>
      </div>)}
    </section>
  );
}
