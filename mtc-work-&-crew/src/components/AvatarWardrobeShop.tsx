import React, { useMemo, useState } from 'react';
import { Check, Construction, Shirt, ShoppingBag, Sparkles, Wallet } from 'lucide-react';
import { useMtcLang, type MtcLang } from '../lib/mtcLang';

const T: Record<MtcLang, Record<string,string>> = {
 pl:{store:'Marketplace awatara Dillo Crocodillo',open:'Otwórz sklep',close:'Zamknij',preview:'Podgląd zestawu',concept:'Podgląd koncepcji',free:'GRATIS',add:'Dodaj do garderoby',remove:'Usuń z garderoby',inWardrobe:'W garderobie',digital:'Koncepcja cyfrowa',basic:'Strój podstawowy Dillo',basicDesc:'Podstawowy strój awatara — gratis dla każdego.',all:'WSZYSTKO',top:'GÓRA',bottom:'DÓŁ',shoes:'OBUWIE',acc:'DODATKI'},
 en:{store:'Dillo Crocodillo avatar marketplace',open:'Open shop',close:'Close',preview:'Outfit preview',concept:'Concept preview',free:'FREE',add:'Add to wardrobe',remove:'Remove from wardrobe',inWardrobe:'In wardrobe',digital:'Digital concept',basic:'Dillo basic outfit',basicDesc:'Basic avatar outfit — free for everyone.',all:'ALL',top:'TOP',bottom:'BOTTOM',shoes:'SHOES',acc:'ACCESSORIES'},
 de:{store:'Dillo Crocodillo Avatar-Marktplatz',open:'Shop öffnen',close:'Schließen',preview:'Outfit-Vorschau',concept:'Konzeptvorschau',free:'GRATIS',add:'Zur Garderobe',remove:'Aus Garderobe entfernen',inWardrobe:'In der Garderobe',digital:'Digitales Konzept',basic:'Dillo Basis-Outfit',basicDesc:'Basis-Outfit des Avatars — gratis für alle.',all:'ALLES',top:'OBEN',bottom:'UNTEN',shoes:'SCHUHE',acc:'ACCESSOIRES'},
 ua:{store:'Маркетплейс аватара Dillo Crocodillo',open:'Відкрити магазин',close:'Закрити',preview:'Перегляд образу',concept:'Перегляд концепції',free:'БЕЗКОШТОВНО',add:'Додати до гардероба',remove:'Прибрати з гардероба',inWardrobe:'У гардеробі',digital:'Цифрова концепція',basic:'Базовий образ Dillo',basicDesc:'Базовий образ аватара — безкоштовно для всіх.',all:'ВСЕ',top:'ВЕРХ',bottom:'НИЗ',shoes:'ВЗУТТЯ',acc:'АКСЕСУАРИ'},
 es:{store:'Mercado de avatar Dillo Crocodillo',open:'Abrir tienda',close:'Cerrar',preview:'Vista del conjunto',concept:'Vista de concepto',free:'GRATIS',add:'Añadir al armario',remove:'Quitar del armario',inWardrobe:'En el armario',digital:'Concepto digital',basic:'Conjunto básico Dillo',basicDesc:'Conjunto básico del avatar — gratis para todos.',all:'TODO',top:'ARRIBA',bottom:'ABAJO',shoes:'CALZADO',acc:'ACCESORIOS'},
 zh:{store:'Dillo Crocodillo 头像市场',open:'打开商店',close:'关闭',preview:'套装预览',concept:'概念预览',free:'免费',add:'加入衣橱',remove:'从衣橱移除',inWardrobe:'已在衣橱',digital:'数字概念',basic:'Dillo 基础套装',basicDesc:'头像基础套装——人人免费。',all:'全部',top:'上装',bottom:'下装',shoes:'鞋子',acc:'配饰'},
};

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


/** Stylizowana animacja dziecięca 3D CG (SVG): miękkie zaokrąglone formy,
 *  karykaturalne proporcje, duże oczy, pluszowe matowe materiały,
 *  ciepłe światło główne + chłodne wypełniające + konturowe, żywa paleta. */
const CuteAvatar: React.FC = () => (
  <svg viewBox="0 0 200 230" className="h-48 w-40" role="img" aria-label="Awatar Dillo — styl animacji 3D">
    <defs>
      <radialGradient id="skinG" cx="38%" cy="30%" r="80%"><stop offset="0%" stopColor="#ffe3c2"/><stop offset="70%" stopColor="#f7b98a"/><stop offset="100%" stopColor="#e88f5f"/></radialGradient>
      <linearGradient id="hoodG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#2dd4bf"/><stop offset="60%" stopColor="#0ea5a4"/><stop offset="100%" stopColor="#0369a1"/></linearGradient>
      <linearGradient id="pantsG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#818cf8"/><stop offset="100%" stopColor="#4338ca"/></linearGradient>
    </defs>
    <style>{`@keyframes mtcBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}@keyframes mtcSwingL{0%,100%{transform:rotate(14deg)}50%{transform:rotate(-14deg)}}@keyframes mtcSwingR{0%,100%{transform:rotate(-14deg)}50%{transform:rotate(14deg)}}.mtc-bob{animation:mtcBob 1.1s ease-in-out infinite}.mtc-legL{transform-origin:88px 168px;animation:mtcSwingL 1.1s ease-in-out infinite}.mtc-legR{transform-origin:112px 168px;animation:mtcSwingR 1.1s ease-in-out infinite}.mtc-armL{transform-origin:62px 118px;animation:mtcSwingR 1.1s ease-in-out infinite}.mtc-armR{transform-origin:138px 118px;animation:mtcSwingL 1.1s ease-in-out infinite}`}</style>
    <ellipse cx="100" cy="216" rx="46" ry="9" fill="rgba(34,211,238,.28)"/>
    <g className="mtc-bob">
      <g className="mtc-legL"><rect x="76" y="164" width="24" height="42" rx="12" fill="url(#pantsG)"/><ellipse cx="86" cy="208" rx="16" ry="8" fill="#f8fafc"/></g>
      <g className="mtc-legR"><rect x="100" y="164" width="24" height="42" rx="12" fill="url(#pantsG)"/><ellipse cx="114" cy="208" rx="16" ry="8" fill="#f8fafc"/></g>
      <g className="mtc-armL"><rect x="42" y="112" width="24" height="52" rx="12" fill="url(#hoodG)"/><circle cx="54" cy="166" r="11" fill="url(#skinG)"/></g>
      <g className="mtc-armR"><rect x="134" y="112" width="24" height="52" rx="12" fill="url(#hoodG)"/><circle cx="146" cy="166" r="11" fill="url(#skinG)"/></g>
      <rect x="58" y="102" width="84" height="74" rx="30" fill="url(#hoodG)"/>
      <path d="M58 118 Q100 96 142 118 L142 140 Q100 122 58 140Z" fill="rgba(255,214,150,.35)"/>
      <text x="100" y="150" textAnchor="middle" fontSize="15" fontWeight="900" fill="#fff">DILLO</text>
      <circle cx="100" cy="58" r="46" fill="url(#skinG)"/>
      <path d="M54 52 Q58 8 100 10 Q142 8 146 52 Q124 30 100 34 Q76 30 54 52Z" fill="#3b2f2f"/>
      <ellipse cx="82" cy="62" rx="10" ry="13" fill="#fff"/><ellipse cx="118" cy="62" rx="10" ry="13" fill="#fff"/>
      <circle cx="83" cy="64" r="6" fill="#1e293b"/><circle cx="119" cy="64" r="6" fill="#1e293b"/>
      <circle cx="85" cy="60" r="2.4" fill="#fff"/><circle cx="121" cy="60" r="2.4" fill="#fff"/>
      <ellipse cx="68" cy="80" rx="8" ry="5" fill="#fda4af" opacity=".8"/><ellipse cx="132" cy="80" rx="8" ry="5" fill="#fda4af" opacity=".8"/>
      <path d="M88 82 Q100 92 112 82" fill="none" stroke="#9a3412" strokeWidth="3.5" strokeLinecap="round"/>
      <path d="M56 44 Q50 92 66 104" fill="none" stroke="rgba(125,211,252,.85)" strokeWidth="4" strokeLinecap="round"/>
      <g transform="translate(128,128) scale(.42)"><path d="M25 62 Q20 38 45 32 L78 30 Q98 30 100 44 Q101 54 88 56 L55 60 Q32 70 25 62Z" fill="#22c55e"/><circle cx="72" cy="38" r="6" fill="#fff"/><circle cx="73" cy="38" r="3" fill="#0f172a"/><path d="M40 34 L46 22 L52 33 L58 21 L64 32" fill="none" stroke="#fbbf24" strokeWidth="6" strokeLinejoin="round"/></g>
    </g>
  </svg>
);

export const AvatarWardrobeShop: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const lang = useMtcLang(); const t = T[lang];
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
            <p className="truncate text-sm font-extrabold">{t.store}</p>
          </div>
        </div>
        <button type="button" onClick={() => setIsOpen((value) => !value)} className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-cyan-300/40 bg-cyan-300/15 px-3 py-2 text-xs font-extrabold text-cyan-100 hover:bg-cyan-300/25">
          <ShoppingBag className="h-4 w-4" />
          {isOpen ? t.close : t.open}
        </button>
      </div>

      {isOpen && (
        <div className="border-t border-white/10 p-3">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {CATEGORIES.map((item) => (
              <button key={item} type="button" onClick={() => setCategory(item)} className={`rounded-full border px-3 py-1.5 text-[10px] font-bold transition ${category === item ? 'border-cyan-300 bg-cyan-300 text-slate-950' : 'border-white/15 bg-white/5 text-slate-300 hover:border-cyan-300/50'}`}>
                {item==='WSZYSTKO'?t.all:item==='GÓRA'?t.top:item==='DÓŁ'?t.bottom:item==='OBUWIE'?t.shoes:t.acc}
              </button>
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <div className="rounded-2xl border border-cyan-300/20 bg-slate-900/80 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-cyan-100">{t.preview}</span>
                <Sparkles className="h-4 w-4 text-cyan-300" />
              </div>
              <div className="relative mx-auto flex h-52 max-w-[220px] items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(ellipse_at_50%_35%,rgba(34,211,238,0.18),transparent_65%),linear-gradient(160deg,#10243a,#07111f)]">
                <div className="absolute bottom-5 h-2 w-24 rounded-full bg-cyan-300/20 blur-md" />
                <CuteAvatar />
                <span className="absolute bottom-2 left-2 rounded-md border border-cyan-300/20 bg-slate-950/75 px-2 py-1 text-[9px] text-cyan-100">{t.concept}</span>
              </div>
              <p className="mt-3 text-sm font-extrabold">{selectedItem.id==='dcd-basic-free'?t.basic:selectedItem.name}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{selectedItem.id==='dcd-basic-free'?t.basicDesc:selectedItem.description}</p>
              <p className="mt-1 text-[11px] font-black text-cyan-200">
                {selectedItem.pack} · {selectedItem.pricePln === 0 ? t.free : `${selectedItem.pricePln.toFixed(2).replace('.', ',')} zł`}
              </p>
              <button type="button" onClick={() => toggleEquip(selectedItem.id)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 px-3 py-2.5 text-xs font-black text-slate-950 hover:bg-cyan-200">
                {equippedIds.includes(selectedItem.id) ? <Check className="h-4 w-4" /> : <Shirt className="h-4 w-4" />}
                {equippedIds.includes(selectedItem.id) ? t.remove : t.add}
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
                    <p className="truncate text-[11px] font-extrabold">{item.id==='dcd-basic-free'?t.basic:item.name}</p>
                    <p className="mt-0.5 truncate text-[9px] font-semibold uppercase tracking-wide text-cyan-200/70">{item.collection}</p>
                    <p className="mt-1 text-[9px] text-slate-400">{equipped ? t.inWardrobe : t.digital}</p>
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
