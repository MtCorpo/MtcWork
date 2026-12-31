import React, { useMemo, useState } from 'react';
import { Bike, Building2, Globe2, MessageCircle, Minus, Plus, Search, Shirt, ShoppingCart, Trash2, X } from 'lucide-react';
import pinsData from '../data/mtcPins.json';
import { MTC_SLOGAN, MICROTECHCORPO_URL } from '../data/mtcListings';

/**
 * MTC Work v02 (Mikro 2026-12-31):
 * - sklep demo: odzież Dillo + inteligentne artykuły (rowerki, hulajnogi,
 *   plecaki), katalog, ceny, koszyk — bez prawdziwej płatności;
 * - sieć MK Express: 50 hubów (po 3 w każdym województwie + 2 węzłowe),
 *   na każdy hub 3 lokale = 150 lokali, komunikaty do przychodni, montaży
 *   i innych usług, obsługa hubów, kurierzy;
 * - 192 stolice: w każdej ogłoszenia/piny MTC.
 */

interface Pin { id: string; typ: string; nazwa: string; miasto: string; kraj: string; lat: number; lng: number }
const pins = pinsData as Pin[];

const VOIVODESHIPS = [
  'dolnośląskie', 'kujawsko-pomorskie', 'lubelskie', 'lubuskie', 'łódzkie',
  'małopolskie', 'mazowieckie', 'opolskie', 'podkarpackie', 'podlaskie',
  'pomorskie', 'śląskie', 'świętokrzyskie', 'warmińsko-mazurskie',
  'wielkopolskie', 'zachodniopomorskie',
];

export interface MkHub { pin: Pin; voivodeship: string; locales: Pin[] }

export const MK_HUBS: MkHub[] = pins
  .filter((p) => p.typ === 'hub')
  .map((pin, i) => ({
    pin,
    voivodeship: i < 48 ? VOIVODESHIPS[Math.floor(i / 3)] : i === 48 ? 'łódzkie' : 'śląskie',
    locales: pins.filter((p) => p.typ === 'lokal').slice(i * 3, i * 3 + 3),
  }));

export const CAPITALS: Pin[] = pins.filter((p) => p.typ === 'stolica');

const glass = 'border border-cyan-300/25 bg-[#04101f]/92 shadow-[0_18px_50px_rgba(2,8,23,0.7)] backdrop-blur-xl';

const PanelShell: React.FC<{ title: string; subtitle: string; onClose: () => void; children: React.ReactNode }> = ({ title, subtitle, onClose, children }) => (
  <div className="absolute inset-x-2 bottom-24 top-[132px] z-50 flex flex-col overflow-hidden rounded-3xl" role="dialog" aria-label={title}>
    <div className={`flex min-h-0 flex-1 flex-col ${glass}`}>
      <div className="flex items-start justify-between gap-2 px-3.5 pt-3">
        <div>
          <div className="text-[9px] font-black uppercase tracking-[0.25em] text-amber-300">MTC Work v02</div>
          <h2 className="text-[15px] font-black text-white">{title}</h2>
          <p className="text-[10.5px] font-semibold text-slate-300">{subtitle}</p>
        </div>
        <button type="button" aria-label="Zamknij panel" onClick={onClose}
          className="shrink-0 cursor-pointer rounded-full bg-white/10 p-1.5 text-slate-100"><X className="h-4 w-4" /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3.5 pb-3.5 pt-2">{children}</div>
    </div>
  </div>
);

/* ---------------- Sklep demo ---------------- */

interface ShopItem { id: string; name: string; cat: string; price: number; icon: string; note: string }

const SHOP_ITEMS: ShopItem[] = [
  { id: 'tee-chapter', name: 'Koszulka Dillo Chapter', cat: 'Odzież Dillo', price: 350, icon: '👕', note: 'Haft, jednakowe metki, S–XXL' },
  { id: 'tee-night', name: 'Koszulka Dillo Night Croco', cat: 'Odzież Dillo', price: 350, icon: '👕', note: 'Haft, jednakowe metki, S–XXL' },
  { id: 'tee-iron', name: 'Koszulka Dillo Iron Jaw', cat: 'Odzież Dillo', price: 350, icon: '👕', note: 'Haft, jednakowe metki, S–XXL' },
  { id: 'cap-silver', name: 'Czapka Dillo Silver', cat: 'Odzież Dillo', price: 250, icon: '🧢', note: 'One Size, regulacja' },
  { id: 'cap-trucker', name: 'Czapka Dillo Trucker Patch', cat: 'Odzież Dillo', price: 220, icon: '🧢', note: 'One Size, regulacja' },
  { id: 'bike-smart', name: 'Rowerek inteligentny MTC', cat: 'Inteligentne artykuły', price: 1499, icon: '🚲', note: 'GPS, blokada w aplikacji (demo)' },
  { id: 'scooter-smart', name: 'Hulajnoga inteligentna MTC', cat: 'Inteligentne artykuły', price: 1199, icon: '🛴', note: 'GPS, zasięg miejski (demo)' },
  { id: 'backpack-smart', name: 'Plecak inteligentny MTC', cat: 'Inteligentne artykuły', price: 399, icon: '🎒', note: 'Powerbank, kieszeń NFC (demo)' },
  { id: 'backpack-dillo', name: 'Plecak Dillo kurier/hub', cat: 'Inteligentne artykuły', price: 299, icon: '🎒', note: 'Termiczny, do dostaw MK Express (demo)' },
];

export const MtcShopPanel: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [cart, setCart] = useState<Record<string, number>>(() => {
    try { return JSON.parse(localStorage.getItem('mtc-v02-cart') || '{}'); } catch { return {}; }
  });
  const [cat, setCat] = useState('Wszystkie');
  const [note, setNote] = useState('');
  const save = (next: Record<string, number>) => {
    setCart(next);
    try { localStorage.setItem('mtc-v02-cart', JSON.stringify(next)); } catch { /* demo */ }
  };
  const total = SHOP_ITEMS.reduce((s, i) => s + (cart[i.id] || 0) * i.price, 0);
  const count = Object.values(cart).reduce((s, n) => s + n, 0);
  const items = SHOP_ITEMS.filter((i) => cat === 'Wszystkie' || i.cat === cat);
  return (
    <PanelShell title="Sklep MTC" subtitle="Odzież Dillo i inteligentne artykuły · koszyk demo, bez prawdziwej płatności" onClose={onClose}>
      <div className="mb-2 flex gap-1.5" role="group" aria-label="Kategorie sklepu">
        {['Wszystkie', 'Odzież Dillo', 'Inteligentne artykuły'].map((c) => (
          <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}
            className={`cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-black ${cat === c ? 'bg-cyan-300 text-slate-950' : 'bg-white/10 text-white'}`}>{c}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {items.map((item) => (
          <article key={item.id} className="rounded-2xl bg-black/35 p-2.5" aria-label={`${item.name}, ${item.price} zł`}>
            <div className="text-3xl" aria-hidden="true">{item.icon}</div>
            <h3 className="mt-1 text-[12px] font-black leading-tight text-white">{item.name}</h3>
            <p className="text-[10px] font-semibold text-slate-300">{item.note}</p>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="text-[13px] font-black text-amber-300">{item.price} zł</span>
              <button type="button" aria-label={`Dodaj do koszyka: ${item.name}`}
                onClick={() => { save({ ...cart, [item.id]: (cart[item.id] || 0) + 1 }); setNote(''); }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-amber-300 px-2.5 py-1 text-[10.5px] font-black text-slate-950">
                <Plus className="h-3.5 w-3.5" /> Koszyk
              </button>
            </div>
          </article>
        ))}
      </div>
      <div className="mt-3 rounded-2xl bg-black/35 p-3" aria-label="Koszyk">
        <div className="flex items-center gap-2 text-[12px] font-black text-white">
          <ShoppingCart className="h-4 w-4 text-cyan-300" /> Koszyk ({count}) · razem {total} zł
        </div>
        {count === 0 && <p className="mt-1 text-[11px] font-semibold text-slate-300">Koszyk pusty — dodaj artykuł powyżej.</p>}
        {SHOP_ITEMS.filter((i) => cart[i.id]).map((item) => (
          <div key={item.id} className="mt-1.5 flex items-center gap-2 text-[11.5px] font-bold text-slate-100">
            <span aria-hidden="true">{item.icon}</span>
            <span className="min-w-0 flex-1 truncate">{item.name}</span>
            <button type="button" aria-label={`Mniej: ${item.name}`} className="cursor-pointer rounded-full bg-white/10 p-1"
              onClick={() => { const n = (cart[item.id] || 0) - 1; const next = { ...cart }; if (n <= 0) delete next[item.id]; else next[item.id] = n; save(next); }}>
              <Minus className="h-3 w-3" /></button>
            <span>{cart[item.id]}</span>
            <button type="button" aria-label={`Więcej: ${item.name}`} className="cursor-pointer rounded-full bg-white/10 p-1"
              onClick={() => save({ ...cart, [item.id]: (cart[item.id] || 0) + 1 })}><Plus className="h-3 w-3" /></button>
            <span className="w-16 text-right text-amber-200">{item.price * cart[item.id]} zł</span>
            <button type="button" aria-label={`Usuń z koszyka: ${item.name}`} className="cursor-pointer rounded-full bg-white/10 p-1"
              onClick={() => { const next = { ...cart }; delete next[item.id]; save(next); }}><Trash2 className="h-3 w-3" /></button>
          </div>
        ))}
        <button type="button" disabled={count === 0}
          onClick={() => { save({}); setNote(`Dziękujemy! Zamówienie demo przyjęte — bez płatności. ${MTC_SLOGAN}.`); }}
          className="mt-2.5 w-full cursor-pointer rounded-full bg-emerald-400 px-3 py-2 text-[12px] font-black text-slate-950 disabled:opacity-40">
          Zamów (demo, bez płatności)
        </button>
        {note && <p className="mt-2 text-[11px] font-bold text-emerald-200" role="status">{note}</p>}
        <p className="mt-1.5 text-[10px] font-semibold text-slate-400">
          Ceny odzieży Dillo jak w marketplace; artykuły inteligentne — ceny demo do decyzji. Płatność włączy się po formie prawnej i koncie MTC.
        </p>
      </div>
    </PanelShell>
  );
};

/* ---------------- Sieć MK Express + 192 stolice ---------------- */

const MESSAGE_TARGETS = ['Przychodnia', 'Montaż', 'Usługi', 'Obsługa huba', 'Kurierzy'] as const;

export const MtcNetworkPanel: React.FC<{
  onClose: () => void;
  onPickPlace: (query: string) => void;
  onMessage: (partner: string) => void;
}> = ({ onClose, onPickPlace, onMessage }) => {
  const [tab, setTab] = useState<'huby' | 'stolice'>('huby');
  const [voiv, setVoiv] = useState('Wszystkie');
  const [q, setQ] = useState('');
  const [target, setTarget] = useState<(typeof MESSAGE_TARGETS)[number]>('Obsługa huba');
  const hubs = useMemo(() => MK_HUBS.filter((h) =>
    (voiv === 'Wszystkie' || h.voivodeship === voiv) &&
    (!q.trim() || `${h.pin.miasto} ${h.voivodeship} ${h.locales.map((l) => l.miasto).join(' ')}`.toLowerCase().includes(q.trim().toLowerCase()))),
  [voiv, q]);
  const capitals = useMemo(() => CAPITALS.filter((c) =>
    !q.trim() || `${c.miasto} ${c.kraj}`.toLowerCase().includes(q.trim().toLowerCase())), [q]);
  return (
    <PanelShell title="Sieć MK Express · 192 stolice"
      subtitle={`50 hubów · 150 lokali (3 na hub) · ogłoszenia w każdej z 192 stolic · ${MTC_SLOGAN}`}
      onClose={onClose}>
      <div className="mb-2 flex gap-1.5" role="group" aria-label="Zakładki sieci">
        <button type="button" aria-pressed={tab === 'huby'} onClick={() => setTab('huby')}
          className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-black ${tab === 'huby' ? 'bg-cyan-300 text-slate-950' : 'bg-white/10 text-white'}`}>
          <Building2 className="h-3.5 w-3.5" /> Huby i lokale ({MK_HUBS.length}/{MK_HUBS.reduce((s, h) => s + h.locales.length, 0)})
        </button>
        <button type="button" aria-pressed={tab === 'stolice'} onClick={() => setTab('stolice')}
          className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-black ${tab === 'stolice' ? 'bg-cyan-300 text-slate-950' : 'bg-white/10 text-white'}`}>
          <Globe2 className="h-3.5 w-3.5" /> 192 stolice
        </button>
      </div>
      <label className="mb-2 flex items-center gap-2 rounded-xl bg-black/35 px-3 py-2">
        <Search className="h-4 w-4 shrink-0 text-cyan-300" />
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Szukaj huba, lokalu albo stolicy"
          placeholder={tab === 'huby' ? 'Szukaj huba / miasta…' : 'Szukaj stolicy / kraju…'}
          className="w-full bg-transparent text-[12px] font-semibold text-white placeholder:text-slate-400 outline-none" />
      </label>
      {tab === 'huby' ? (
        <>
          <div className="mb-2 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Województwa">
            {['Wszystkie', ...VOIVODESHIPS].map((v) => (
              <button key={v} type="button" aria-pressed={voiv === v} onClick={() => setVoiv(v)}
                className={`shrink-0 cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-black ${voiv === v ? 'bg-amber-300 text-slate-950' : 'bg-white/10 text-white'}`}>{v}</button>
            ))}
          </div>
          <div className="mb-2 flex flex-wrap items-center gap-1" aria-label="Komunikat do">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-300">Komunikat do:</span>
            {MESSAGE_TARGETS.map((t) => (
              <button key={t} type="button" aria-pressed={target === t} onClick={() => setTarget(t)}
                className={`cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-black ${target === t ? 'bg-emerald-400 text-slate-950' : 'bg-white/10 text-white'}`}>{t}</button>
            ))}
          </div>
          <p className="mb-2 text-[10.5px] font-semibold text-slate-300">
            Widocznych hubów: {hubs.length} · po 3 w każdym województwie (+2 węzłowe) · każdy hub ma 3 lokale MK Express.
          </p>
          <div className="space-y-2">
            {hubs.map((hub) => (
              <article key={hub.pin.id} className="rounded-2xl bg-black/35 p-3" aria-label={`Hub MK Express ${hub.pin.miasto}`}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[13px] font-black text-white">🏭 Hub {hub.pin.miasto}</h3>
                  <span className="rounded-full bg-cyan-400/20 px-2 py-0.5 text-[9.5px] font-black text-cyan-100">{hub.voivodeship}</span>
                </div>
                <ul className="mt-1 space-y-0.5 text-[11px] font-semibold text-slate-200">
                  {hub.locales.map((l, i) => <li key={l.id}>🏪 Lokal {i + 1}: {l.miasto} — obsługa lokalu, kurierzy</li>)}
                </ul>
                <div className="mt-2 flex gap-1.5">
                  <button type="button" onClick={() => onPickPlace(hub.pin.miasto)}
                    className="cursor-pointer rounded-full bg-white/10 px-3 py-1.5 text-[10.5px] font-black text-white">Pokaż ogłoszenia</button>
                  <button type="button" onClick={() => onMessage(`${target} — hub ${hub.pin.miasto}`)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-emerald-400 px-3 py-1.5 text-[10.5px] font-black text-slate-950">
                    <MessageCircle className="h-3.5 w-3.5" /> Komunikat: {target}
                  </button>
                </div>
              </article>
            ))}
            {hubs.length === 0 && <p className="text-[11.5px] font-bold text-slate-200">Brak hubów dla tego filtra.</p>}
          </div>
        </>
      ) : (
        <>
          <p className="mb-2 text-[10.5px] font-semibold text-slate-300">
            W każdej z 192 stolic są 3 ogłoszenia MTC (razem 576) z linkiem do{' '}
            <a href={MICROTECHCORPO_URL} target="_blank" rel="noreferrer" className="font-black text-cyan-200 underline">MicroTechCorpo</a>.
            Widocznych: {capitals.length}.
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {capitals.map((c) => (
              <button key={c.id} type="button" onClick={() => onPickPlace(c.miasto)}
                aria-label={`Stolica ${c.miasto}, ${c.kraj} — pokaż ogłoszenia`}
                className="cursor-pointer rounded-2xl bg-black/35 p-2.5 text-left">
                <span className="block truncate text-[12px] font-black text-white">📍 {c.miasto}</span>
                <span className="block truncate text-[10px] font-semibold text-slate-300">{c.kraj} · 3 ogłoszenia MTC</span>
              </button>
            ))}
          </div>
          {capitals.length === 0 && <p className="text-[11.5px] font-bold text-slate-200">Brak stolic dla tego wyszukiwania.</p>}
        </>
      )}
      <p className="mt-3 flex items-center gap-1.5 text-[10px] font-semibold text-slate-400">
        <Bike className="h-3.5 w-3.5" /> <Shirt className="h-3.5 w-3.5" />
        Model licencji, nie franczyza. Nabór w rozwoju — bez obietnic zatrudnienia i zysku.
      </p>
    </PanelShell>
  );
};
