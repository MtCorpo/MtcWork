import React, { useMemo, useState } from 'react';
import { Check, Construction, Shirt, ShoppingBag, Sparkles, Wallet } from 'lucide-react';

type WardrobeCategory = 'WSZYSTKO' | 'GÓRA' | 'DÓŁ' | 'OBUWIE' | 'DODATKI';

type WardrobeItem = {
  id: string;
  name: string;
  category: Exclude<WardrobeCategory, 'WSZYSTKO'>;
  collection: string;
  description: string;
  tone: string;
  /** Cena paczki kolekcji Dillo Crocodillo w zł; 0 = strój podstawowy gratis. */
  pricePln: number;
  pack: string;
};

const CATEGORIES: WardrobeCategory[] = ['WSZYSTKO', 'GÓRA', 'DÓŁ', 'OBUWIE', 'DODATKI'];

const DCD_ITEMS: WardrobeItem[] = [
  { id: 'dcd-basic-free', name: 'Strój podstawowy Dillo', category: 'GÓRA', collection: 'DILLO START', description: 'Podstawowy strój awatara — gratis dla każdego.', tone: 'from-emerald-300/30 to-slate-700/70', pricePln: 0, pack: 'Start' },
  { id: 'dcd-hoodie-core', name: 'DCD Hoodie Core', category: 'GÓRA', collection: 'DCD CORE', description: 'Bluza z kapturem — cyfrowy model kolekcji.', tone: 'from-cyan-300/30 to-slate-700/70', pricePln: 3, pack: 'Paczka Core' },
  { id: 'dcd-tee-mark', name: 'DCD Graphic Tee', category: 'GÓRA', collection: 'DCD GRAPHIC', description: 'Koszulka z miejscem na grafikę i numer serii.', tone: 'from-emerald-300/25 to-slate-700/70', pricePln: 2, pack: 'Paczka Graphic' },
  { id: 'dcd-jacket-street', name: 'DCD Street Jacket', category: 'GÓRA', collection: 'DCD STREET', description: 'Kurtka streetwear do zestawów awatara.', tone: 'from-violet-300/25 to-slate-700/70', pricePln: 3, pack: 'Paczka Street' },
  { id: 'dcd-cargo-pants', name: 'DCD Cargo Pants', category: 'DÓŁ', collection: 'DCD STREET', description: 'Spodnie cargo do kompletu.', tone: 'from-amber-300/25 to-slate-700/70', pricePln: 2, pack: 'Paczka Street' },
  { id: 'dcd-sneakers', name: 'DCD Sneakers', category: 'OBUWIE', collection: 'DCD FOOTWEAR', description: 'Obuwie cyfrowe do awatara.', tone: 'from-sky-300/25 to-slate-700/70', pricePln: 2, pack: 'Paczka Street' },
  { id: 'dcd-cap', name: 'DCD Numbered Cap', category: 'DODATKI', collection: 'DCD LIMITED', description: 'Czapka z miejscem na numer limitowanej serii.', tone: 'from-yellow-300/25 to-slate-700/70', pricePln: 2, pack: 'Paczka Limited' },
  { id: 'dcd-backpack', name: 'DCD Utility Bag', category: 'DODATKI', collection: 'DCD ACCESSORIES', description: 'Torba / plecak do cyfrowego zestawu.', tone: 'from-rose-300/25 to-slate-700/70', pricePln: 3, pack: 'Paczka Akcesoria' },
];

const STORAGE_KEY = 'mtc_dcd_avatar_wardrobe_v1';

/** Grafika SVG w kodzie (bez plików zewnętrznych): krokodyl Dillo + element stroju. */
const DilloSvg: React.FC<{ tone: string }> = () => (
  <svg viewBox="0 0 120 90" className="h-16 w-20" role="img" aria-label="Dillo Crocodillo — grafika kolekcji">
    <ellipse cx="60" cy="78" rx="34" ry="6" fill="rgba(34,211,238,0.25)" />
    <path d="M25 62 Q20 38 45 32 L78 30 Q98 30 100 44 Q101 54 88 56 L55 60 Q32 70 25 62Z" fill="#10a36c" />
    <path d="M78 30 L104 38 L88 48Z" fill="#0b7a50" />
    <circle cx="72" cy="38" r="4" fill="#fff" /><circle cx="73" cy="38" r="2" fill="#0f172a" />
    <path d="M40 34 L46 24 L52 33 L58 23 L64 32" fill="none" stroke="#fbbf24" strokeWidth="4" strokeLinejoin="round" />
    <path d="M38 58 L34 72 M72 58 L76 72" stroke="#0b7a50" strokeWidth="7" strokeLinecap="round" />
    <path d="M48 42 h24 l4 14 h-32Z" fill="#0ea5e9" opacity="0.9" />
    <text x="60" y="53" textAnchor="middle" fontSize="9" fontWeight="900" fill="#fff">DILLO</text>
  </svg>
);

export const AvatarWardrobeShop: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const [isOpen, setIsOpen] = useState(embedded);
  const [category, setCategory] = useState<WardrobeCategory>('WSZYSTKO');
  const [selectedId, setSelectedId] = useState(DCD_ITEMS[0].id);
  const [equippedIds, setEquippedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });

  const visibleItems = useMemo(
    () => category === 'WSZYSTKO' ? DCD_ITEMS : DCD_ITEMS.filter((item) => item.category === category),
    [category],
  );
  const selectedItem = DCD_ITEMS.find((item) => item.id === selectedId) || DCD_ITEMS[0];

  const toggleEquip = (id: string) => {
    setEquippedIds((previous) => {
      const next = previous.includes(id) ? previous.filter((itemId) => itemId !== id) : [...previous, id];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Keep the current session usable if storage is unavailable.
      }
      return next;
    });
  };

  return (
    <section className="mx-3.5 mb-3 overflow-hidden rounded-2xl border border-cyan-300/25 bg-gradient-to-br from-slate-950 via-[#0b1c31] to-slate-950 text-white shadow-[0_12px_34px_rgba(2,8,23,0.35)]">
      <div className="flex items-center justify-between gap-3 p-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cyan-300/30 bg-cyan-300/10 text-cyan-200">
            <Shirt className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-200/75">DILLOCROCODILO • AVATAR STORE</p>
            <p className="truncate text-sm font-extrabold">Marketplace awatara Dillo Crocodillo</p>
          </div>
        </div>
        <button type="button" onClick={() => setIsOpen((value) => !value)} className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-cyan-300/40 bg-cyan-300/15 px-3 py-2 text-xs font-extrabold text-cyan-100 hover:bg-cyan-300/25">
          <ShoppingBag className="h-4 w-4" />
          {isOpen ? 'Zamknij' : 'Otwórz sklep'}
        </button>
      </div>

      {isOpen && (
        <div className="border-t border-white/10 p-3">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {CATEGORIES.map((item) => (
              <button key={item} type="button" onClick={() => setCategory(item)} className={`rounded-full border px-3 py-1.5 text-[10px] font-bold transition ${category === item ? 'border-cyan-300 bg-cyan-300 text-slate-950' : 'border-white/15 bg-white/5 text-slate-300 hover:border-cyan-300/50'}`}>
                {item}
              </button>
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <div className="rounded-2xl border border-cyan-300/20 bg-slate-900/80 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-cyan-100">Podgląd zestawu</span>
                <Sparkles className="h-4 w-4 text-cyan-300" />
              </div>
              <div className="relative mx-auto flex h-52 max-w-[220px] items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(ellipse_at_50%_35%,rgba(34,211,238,0.18),transparent_65%),linear-gradient(160deg,#10243a,#07111f)]">
                <div className="absolute bottom-5 h-2 w-24 rounded-full bg-cyan-300/20 blur-md" />
                <div className="relative flex flex-col items-center">
                  <div className="h-9 w-9 rounded-full border-2 border-cyan-100/80 bg-slate-300 shadow-[0_0_16px_rgba(34,211,238,0.35)]" />
                  <div className={`mt-1 h-16 w-14 rounded-t-2xl rounded-b-lg border border-cyan-100/40 bg-gradient-to-br ${selectedItem.tone} shadow-[0_0_18px_rgba(34,211,238,0.12)]`} />
                  <div className="flex gap-1">
                    <div className="h-14 w-5 rounded-b-lg bg-slate-500/90" />
                    <div className="h-14 w-5 rounded-b-lg bg-slate-500/90" />
                  </div>
                  <div className="mt-1 flex gap-2">
                    <div className="h-2 w-6 rounded-full bg-slate-200" />
                    <div className="h-2 w-6 rounded-full bg-slate-200" />
                  </div>
                </div>
                <span className="absolute bottom-2 left-2 rounded-md border border-cyan-300/20 bg-slate-950/75 px-2 py-1 text-[9px] text-cyan-100">Podgląd koncepcji</span>
              </div>
              <p className="mt-3 text-sm font-extrabold">{selectedItem.name}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{selectedItem.description}</p>
              <p className="mt-1 text-[11px] font-black text-cyan-200">
                {selectedItem.pack} · {selectedItem.pricePln === 0 ? 'GRATIS' : `${selectedItem.pricePln.toFixed(2).replace('.', ',')} zł`}
              </p>
              <button type="button" onClick={() => toggleEquip(selectedItem.id)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 px-3 py-2.5 text-xs font-black text-slate-950 hover:bg-cyan-200">
                {equippedIds.includes(selectedItem.id) ? <Check className="h-4 w-4" /> : <Shirt className="h-4 w-4" />}
                {equippedIds.includes(selectedItem.id) ? 'Usuń z garderoby' : 'Dodaj do garderoby'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {visibleItems.map((item) => {
                const selected = selectedId === item.id;
                const equipped = equippedIds.includes(item.id);
                return (
                  <button key={item.id} type="button" onClick={() => setSelectedId(item.id)} className={`group min-w-0 rounded-xl border p-2 text-left transition ${selected ? 'border-cyan-300 bg-cyan-300/10 shadow-[0_0_18px_rgba(34,211,238,0.12)]' : 'border-white/10 bg-white/[0.035] hover:border-cyan-300/35'}`}>
                    <div className={`relative mb-2 grid aspect-[4/3] place-items-center overflow-hidden rounded-lg border border-white/10 bg-gradient-to-br ${item.tone}`}>
                      <DilloSvg tone={item.tone} />
                      {equipped && <span className="absolute right-1 top-1 rounded-full bg-emerald-300 p-1 text-slate-950"><Check className="h-3 w-3" /></span>}
                    </div>
                    <p className="truncate text-[11px] font-extrabold">{item.name}</p>
                    <p className="mt-0.5 truncate text-[9px] font-semibold uppercase tracking-wide text-cyan-200/70">{item.collection}</p>
                    <p className="mt-1 text-[9px] text-slate-400">{equipped ? 'W garderobie' : 'Koncepcja cyfrowa'}</p>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-cyan-300/25 bg-cyan-300/5 p-2.5 text-[10px] leading-relaxed text-cyan-100/90">
            <Wallet className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              <strong>Portfel Punktów Dillo — w budowie.</strong> Strój podstawowy jest gratis,
              paczki kolekcji Dillo Crocodillo kosztują 2–3 zł i będą kupowane Punktami Dillo
              (doładowanie portfela jedną płatnością). Dziś bez prawdziwych płatności:
              przycisk garderoby tylko zapisuje wybór na tym urządzeniu.
            </span>
            <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300/40 bg-amber-300/10 px-2 py-0.5 font-black text-amber-200">
              <Construction className="h-3 w-3" /> W BUDOWIE
            </span>
          </div>
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300/20 bg-amber-300/5 p-2.5 text-[10px] leading-relaxed text-amber-100/80">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            To jest katalog startowy interfejsu. Pełne przymierzanie na poruszającym się awatarze wymaga podpięcia modeli odzieży GLB/GLTF dopasowanych do wspólnego szkieletu 3D; zakup i płatności wymagają osobnej integracji.
          </div>
        </div>
      )}
    </section>
  );
};
