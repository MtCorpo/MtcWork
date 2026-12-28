import { useEffect, useState } from 'react';

export type MtcLang = 'pl' | 'en' | 'de' | 'ua' | 'es' | 'zh';
export const MTC_LANG_EVENT = 'mtc-lang-change';
const KEY = 'mtc_lang_v1';
const CHAT_KEY = 'mtc_chat_lang_v1';

export function readMtcLang(): MtcLang {
  try {
    const v = localStorage.getItem(CHAT_KEY) || localStorage.getItem(KEY);
    if (v === 'pl' || v === 'en' || v === 'de' || v === 'ua' || v === 'uk' || v === 'es' || v === 'zh') {
      return v === 'uk' ? 'ua' : v;
    }
  } catch { /* ignore */ }
  return 'pl';
}

export function setMtcLang(lang: MtcLang) {
  try { localStorage.setItem(CHAT_KEY, lang); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent(MTC_LANG_EVENT, { detail: lang }));
}

export function useMtcLang(): MtcLang {
  const [lang, setLang] = useState<MtcLang>(readMtcLang);
  useEffect(() => {
    const on = () => setLang(readMtcLang());
    window.addEventListener(MTC_LANG_EVENT, on);
    window.addEventListener('storage', on);
    const t = setInterval(on, 1500);
    return () => { window.removeEventListener(MTC_LANG_EVENT, on); window.removeEventListener('storage', on); clearInterval(t); };
  }, []);
  return lang;
}
