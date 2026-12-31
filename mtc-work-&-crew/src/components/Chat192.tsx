import React from 'react';
import { Bot, Send, Mail, HeartPulse, FileSignature, Languages, Calculator } from 'lucide-react';

// Ziomek — czat 192 kraje MTC Work & Crew (tryb demo).
// Czat: fala 1 języków PL/EN/DE/UA/ES/ZH (pełne UI + FAQ), selektor 192 krajów
// z językami urzędowymi (fale 2/3 = fallback EN + komunikat o tłumaczeniu
// maszynowym po podpięciu backendu translatora). Bez kluczy API w repo.
// Ścieżki: anonimowa telemedycyna MMT (ID sesji lokalnie, zgoda RODO,
// bez porad medycznych/diagnoz/dawkowania) oraz licencyjna pomoc AI
// (tłumaczenie wiadomości, orientacyjna wycena, rozwiązania dla licencjobiorców).
// Zasady: bez porad medycznych/regulacyjnych, bez obietnic zysku i pozwoleń,
// sporne ceny MMT A3/A4, prowizja platformy i rabat senioralny — DO POTWIERDZENIA.

type Lang = 'pl' | 'en' | 'de' | 'ua' | 'es' | 'zh';
const WAVE1: Lang[] = ['pl', 'en', 'de', 'ua', 'es', 'zh'];

// Language bridge for the globe labels (WorldGlobe3D): the chat choice is
// persisted in localStorage 'mtc-lang' and broadcast as 'mtc-lang-change'.
function readStoredLang(): Lang {
  try {
    const saved =
      window.localStorage.getItem('mtc-lang') ?? window.localStorage.getItem('mtc_chat_lang_v1');
    return saved === 'pl' || saved === 'en' || saved === 'de' || saved === 'ua' || saved === 'es' || saved === 'zh'
      ? saved
      : 'pl';
  } catch {
    return 'pl';
  }
}

function publishLang(l: Lang) {
  try {
    window.localStorage.setItem('mtc-lang', l);
    window.localStorage.setItem('mtc_chat_lang_v1', l);
  } catch {
    // Ignore storage errors; the event below still updates this tab.
  }
  window.dispatchEvent(new CustomEvent<Lang>('mtc-lang-change', { detail: l }));
}

const ADMIN = {
  emailB2B: 'mtcgrupa@hotmail.com',
  phone: '663551361',
  phoneLabel: '+48 663 551 361 (PL)',
};

// 192 kraje: kod kraju ISO -> główny język urzędowy (ISO 639-1).
// Nazwy krajów i języków lokalizuje Intl.DisplayNames w języku UI.
const COUNTRIES_RAW =
  'AL:sq AD:ca AT:de BY:be BE:nl BA:bs BG:bg HR:hr CY:el CZ:cs DK:da EE:et FI:fi FR:fr GE:ka GR:el HU:hu IS:is IE:en IT:it LV:lv LI:de LT:lt LU:fr MT:mt MD:ro MC:fr ME:cnr NL:nl MK:mk NO:no PL:pl PT:pt RO:ro RU:ru SM:it RS:sr SK:sk SI:sl ES:es SE:sv CH:de UA:uk GB:en ' +
  'AF:ps AM:hy AZ:az BH:ar BD:bn BT:dz BN:ms KH:km CN:zh IN:hi ID:id IR:fa IQ:ar IL:he JP:ja JO:ar KZ:kk KW:ar KG:ky LA:lo LB:ar MY:ms MV:dv MN:mn MM:my NP:ne KP:ko OM:ar PK:ur PH:fil QA:ar SA:ar SG:en KR:ko LK:si SY:ar TJ:tg TH:th TL:pt TR:tr TM:tk AE:ar UZ:uz VN:vi YE:ar ' +
  'DZ:ar AO:pt BJ:fr BW:en BF:fr BI:rn CV:pt CM:fr CF:fr TD:fr KM:ar CG:fr CD:fr CI:fr DJ:fr EG:ar GQ:es ER:ti SZ:en ET:am GA:fr GM:en GH:en GN:fr GW:pt KE:sw LS:st LR:en LY:ar MG:mg MW:en ML:fr MR:ar MU:en MA:ar MZ:pt NA:en NE:fr NG:en RW:rw ST:pt SN:fr SC:en SL:en SO:so ZA:en SS:en SD:ar TZ:sw TG:fr TN:ar UG:en ZM:en ZW:en ' +
  'AG:en AR:es BS:en BB:en BZ:en BO:es BR:pt CA:en CL:es CO:es CR:es CU:es DM:en DO:es EC:es SV:es GD:en GT:es GY:en HT:fr HN:es JM:en MX:es NI:es PA:es PY:es PE:es KN:en LC:en VC:en SR:nl TT:en US:en UY:es VE:es ' +
  'AU:en FJ:en KI:en MH:en FM:en NR:en NZ:en PW:en PG:en WS:en SB:en TO:to TV:en VU:en';

interface Country { code: string; langCode: string; wave: 1 | 2 | 3; uiLang: Lang | null }
const WAVE2_LANGS = new Set(['fr', 'it', 'pt', 'nl', 'cs', 'sk', 'hu', 'ro', 'bg', 'hr', 'sr', 'el', 'tr', 'ar', 'hi', 'ja', 'ko', 'vi', 'id', 'ru', 'sv', 'da', 'no', 'fi', 'et', 'lv', 'lt', 'ms', 'th', 'he', 'fa', 'ur', 'bn', 'sw']);
const LANG_TO_UI: Record<string, Lang> = { pl: 'pl', en: 'en', de: 'de', uk: 'ua', es: 'es', zh: 'zh' };
const COUNTRIES: Country[] = COUNTRIES_RAW.trim().split(/\s+/).map((pair) => {
  const [code, langCode] = pair.split(':');
  const uiLang = LANG_TO_UI[langCode] ?? null;
  return { code, langCode, uiLang, wave: uiLang ? 1 : WAVE2_LANGS.has(langCode) ? 2 : 3 };
});


interface Ui {
  title: string; sub: string; hello: string; start: string; placeholder: string; send: string;
  escalate: string; demo: string; country: string; searchCountry: string; wave: string;
  machineDemo: string; teleBtn: string; teleTitle: string; teleInfo: string; teleConsent: string;
  teleStart: string; teleEnd: string; teleHello: string; teleEnded: string; teleRefuse: string;
  teleOrganize: string; licBtn: string; licTitle: string; licInfo: string; licCalc: string;
  licTranslate: string; licSolutions: string; notBinding: string;
}

const UI: Record<Lang, Ui> = {
  pl: {
    title: 'Ziomek — wsparcie AI',
    sub: 'Wsparcie dla admina i klienta w 192 krajach. Prowadzę czat, odpowiadam z bazy wiedzy MTC i eskaluję sprawy do admina.',
    hello: 'Cześć, tu Ziomek, wsparcie AI MTC Work & Crew. Zapytaj o licencje i ich wycenę, MK Express, pracę w MTC Work, anonimową telemedycynę MMT albo kontakt. Sprawy decyzyjne przekażę adminowi.',
    start: 'Zainicjuj rozmowę — prowadzę czat',
    placeholder: 'Napisz wiadomość…', send: 'Wyślij',
    escalate: 'Przekazuję sprawę adminowi. Napisz proszę na mtcgrupa@hotmail.com albo zadzwoń: +48 663 551 361 (PL).',
    demo: 'Tryb demo: odpowiedzi z bazy wiedzy FAQ, fala 1 języków PL/EN/DE/UA/ES/ZH. Backend AI i translator w budowie.',
    country: 'Kraj / język (192 kraje)', searchCountry: 'Szukaj kraju lub języka…', wave: 'fala',
    machineDemo: 'Język {lang} jest w kolejnej fali: w demo odpowiadam po angielsku, a pełne tłumaczenie maszynowe włączy się po podpięciu backendu translatora.',
    teleBtn: 'Anonimowe połączenie telemedyczne MMT', teleTitle: 'Anonimowa telemedycyna MMT',
    teleInfo: 'Bez konta i bez danych osobowych: identyfikator sesji generuje się lokalnie w przeglądarce i w demo nigdzie nie jest wysyłany ani zapisywany. Nie udzielam porad medycznych, diagnoz ani dawkowania — tylko organizuję kontakt i eskaluję do lekarza / podmiotu fizycznego. Ceny formatów MMT A3/A4 są DO POTWIERDZENIA i ich nie podaję.',
    teleConsent: 'Zgoda RODO: zgadzam się na przetwarzanie treści tej anonimowej sesji wyłącznie w celu organizacji kontaktu telemedycznego. Nie wpisuję danych osobowych ani medycznych.',
    teleStart: 'Rozpocznij anonimową sesję', teleEnd: 'Zakończ sesję anonimową',
    teleHello: 'Anonimowa sesja telemedyczna MMT rozpoczęta. Twój identyfikator sesji: {id}. Napisz tylko, jakiego kontaktu organizacyjnego potrzebujesz (np. umówienie rozmowy z lekarzem, kraj i język) — bez danych osobowych i bez opisywania objawów. Diagnozy i dawkowanie ustala wyłącznie lekarz.',
    teleEnded: 'Sesja anonimowa zakończona, identyfikator usunięty z tej karty. Dziękuję.',
    teleRefuse: 'Nie udzielam porad medycznych, diagnoz ani dawkowania i nie oceniam objawów. Mogę tylko zorganizować kontakt z lekarzem / podmiotem fizycznym — podaj kraj i język rozmowy, bez danych osobowych. W nagłym wypadku dzwoń pod lokalny numer alarmowy.',
    teleOrganize: 'Przyjąłem zgłoszenie organizacyjne w sesji anonimowej. Eskaluję do lekarza / podmiotu fizycznego MMT; kontakt zwrotny ustali admin. Ceny A3/A4 pozostają DO POTWIERDZENIA. Kontakt admina: mtcgrupa@hotmail.com, +48 663 551 361 (PL).',
    licBtn: 'Licencje: tłumaczenie, wycena, rozwiązania', licTitle: 'Pomoc AI dla licencjobiorców',
    licInfo: 'Wszystko w zakresie wiadomości licencyjnych: tłumaczenie, orientacyjna wycena i rozwiązania dla licencjobiorców. Wycena to widełki listowe i pilotaż ambasadorski 40–60% ceny listowej — nie oferta wiążąca i bez obietnic zysku. Ceny MMT A3/A4 zablokowane (DO POTWIERDZENIA). Eskalacja: mtcgrupa@hotmail.com, +48 663 551 361 (PL).',
    licCalc: 'Policz wycenę orientacyjną', licTranslate: 'Przygotuj tłumaczenie (demo)', licSolutions: 'Rozwiązania dla licencjobiorców',
    notBinding: 'Wycena orientacyjna, nie oferta wiążąca. Bez obietnic zysku ani pozwoleń; pozwolenia i koncesje po stronie licencjobiorcy. Ostateczne warunki ustala admin w pisemnej ofercie: mtcgrupa@hotmail.com, +48 663 551 361 (PL).',
  },
  en: {
    title: 'Ziomek — AI support',
    sub: 'Support for the admin and the client across 192 countries. I run the chat, answer from the MTC knowledge base and escalate to the admin.',
    hello: 'Hi, Ziomek here, MTC Work & Crew AI support. Ask about licences and their valuation, MK Express, MTC Work jobs, anonymous MMT telemedicine or contact. I escalate decisions to the admin.',
    start: 'Start the conversation — I run the chat',
    placeholder: 'Type a message…', send: 'Send',
    escalate: 'I am escalating this to the admin. Please write to mtcgrupa@hotmail.com or call +48 663 551 361 (PL).',
    demo: 'Demo mode: FAQ knowledge-base answers, wave 1 languages PL/EN/DE/UA/ES/ZH. AI backend and translator under construction.',
    country: 'Country / language (192 countries)', searchCountry: 'Search country or language…', wave: 'wave',
    machineDemo: 'Language {lang} is in a later wave: in this demo I reply in English, and full machine translation will switch on once the translator backend is connected.',
    teleBtn: 'Anonymous MMT telemedicine connection', teleTitle: 'Anonymous MMT telemedicine',
    teleInfo: 'No account, no personal data: the session ID is generated locally in your browser and in this demo is neither sent nor stored. No medical advice, diagnoses or dosing — I only organise contact and escalate to a doctor / the physical entity. MMT A3/A4 prices are TO BE CONFIRMED and I do not quote them.',
    teleConsent: 'GDPR consent: I agree to processing of this anonymous session content solely to organise telemedicine contact. I will not enter personal or medical data.',
    teleStart: 'Start anonymous session', teleEnd: 'End anonymous session',
    teleHello: 'Anonymous MMT telemedicine session started. Your session ID: {id}. Write only what organisational contact you need (e.g. booking a doctor call, country and language) — no personal data, no symptoms. Only a doctor diagnoses and doses.',
    teleEnded: 'Anonymous session ended, ID removed from this tab. Thank you.',
    teleRefuse: 'I give no medical advice, diagnoses or dosing and do not assess symptoms. I can only organise contact with a doctor / the physical entity — give country and language, no personal data. In an emergency call your local emergency number.',
    teleOrganize: 'Organisational request received in the anonymous session. I escalate to an MMT doctor / the physical entity; the admin will arrange the callback. A3/A4 prices remain TO BE CONFIRMED. Admin: mtcgrupa@hotmail.com, +48 663 551 361 (PL).',
    licBtn: 'Licences: translation, valuation, solutions', licTitle: 'AI help for licensees',
    licInfo: 'Everything about licensing messages: translation, indicative valuation and licensee solutions. Valuation shows list ranges and the ambassador pilot at 40–60% of list — not a binding offer, no profit promises. MMT A3/A4 prices blocked (TO BE CONFIRMED). Escalation: mtcgrupa@hotmail.com, +48 663 551 361 (PL).',
    licCalc: 'Calculate indicative valuation', licTranslate: 'Prepare translation (demo)', licSolutions: 'Solutions for licensees',
    notBinding: 'Indicative valuation, not a binding offer. No profit or permit promises; permits are on the licensee. Final terms are set by the admin in a written offer: mtcgrupa@hotmail.com, +48 663 551 361 (PL).',
  },
  de: {
    title: 'Ziomek — KI-Support',
    sub: 'Support für Admin und Kunden in 192 Ländern. Ich führe den Chat, antworte aus der MTC-Wissensbasis und eskaliere an den Admin.',
    hello: 'Hallo, hier ist Ziomek, KI-Support von MTC Work & Crew. Fragen Sie zu Lizenzen und Bewertung, MK Express, MTC Work, anonymer MMT-Telemedizin oder Kontakt.',
    start: 'Gespräch starten — ich führe den Chat',
    placeholder: 'Nachricht schreiben…', send: 'Senden',
    escalate: 'Ich eskaliere an den Admin. Bitte schreiben Sie an mtcgrupa@hotmail.com oder rufen Sie an: +48 663 551 361 (PL).',
    demo: 'Demo-Modus: FAQ-Antworten, Welle 1: PL/EN/DE/UA/ES/ZH. KI-Backend und Übersetzer im Aufbau.',
    country: 'Land / Sprache (192 Länder)', searchCountry: 'Land oder Sprache suchen…', wave: 'Welle',
    machineDemo: 'Sprache {lang} ist in einer späteren Welle: In der Demo antworte ich auf Englisch; volle Maschinenübersetzung folgt nach Anschluss des Übersetzer-Backends.',
    teleBtn: 'Anonyme MMT-Telemedizin-Verbindung', teleTitle: 'Anonyme MMT-Telemedizin',
    teleInfo: 'Ohne Konto und ohne Personendaten: Die Sitzungs-ID wird lokal im Browser erzeugt und in der Demo weder gesendet noch gespeichert. Keine medizinische Beratung, Diagnosen oder Dosierung — ich organisiere nur den Kontakt und eskaliere an Arzt / physische Person. MMT-A3/A4-Preise sind ZU BESTÄTIGEN.',
    teleConsent: 'DSGVO-Einwilligung: Ich stimme der Verarbeitung dieser anonymen Sitzung nur zur Organisation des Telemedizin-Kontakts zu. Keine Personen- oder Gesundheitsdaten.',
    teleStart: 'Anonyme Sitzung starten', teleEnd: 'Anonyme Sitzung beenden',
    teleHello: 'Anonyme MMT-Telemedizin-Sitzung gestartet. Ihre Sitzungs-ID: {id}. Schreiben Sie nur, welchen organisatorischen Kontakt Sie brauchen (Land, Sprache) — keine Personendaten, keine Symptome.',
    teleEnded: 'Anonyme Sitzung beendet, ID aus diesem Tab entfernt. Danke.',
    teleRefuse: 'Keine medizinische Beratung, Diagnosen oder Dosierung. Ich organisiere nur Kontakt zu Arzt / physischer Person — Land und Sprache angeben, keine Personendaten. Im Notfall lokale Notrufnummer wählen.',
    teleOrganize: 'Organisatorische Anfrage in anonymer Sitzung erhalten. Eskalation an MMT-Arzt / physische Person; Admin regelt Rückruf. A3/A4-Preise bleiben ZU BESTÄTIGEN. Admin: mtcgrupa@hotmail.com, +48 663 551 361 (PL).',
    licBtn: 'Lizenzen: Übersetzung, Bewertung, Lösungen', licTitle: 'KI-Hilfe für Lizenznehmer',
    licInfo: 'Alles zu Lizenz-Nachrichten: Übersetzung, orientierende Bewertung und Lösungen für Lizenznehmer. Listenpreise und Botschafter-Pilot 40–60% des Listenpreises — kein bindendes Angebot, keine Gewinnversprechen. MMT A3/A4 blockiert. Eskalation: mtcgrupa@hotmail.com, +48 663 551 361 (PL).',
    licCalc: 'Orientierende Bewertung berechnen', licTranslate: 'Übersetzung vorbereiten (Demo)', licSolutions: 'Lösungen für Lizenznehmer',
    notBinding: 'Orientierende Bewertung, kein bindendes Angebot. Keine Gewinn- oder Genehmigungsversprechen; Genehmigungen beim Lizenznehmer. Endbedingungen schriftlich durch den Admin: mtcgrupa@hotmail.com, +48 663 551 361 (PL).',
  },
  ua: {
    title: 'Ziomek — підтримка AI',
    sub: 'Підтримка для адміна і клієнта у 192 країнах. Веду чат, відповідаю з бази знань MTC і ескалюю справи до адміна.',
    hello: 'Привіт, це Ziomek, підтримка AI MTC Work & Crew. Запитайте про ліцензії та їх оцінку, MK Express, роботу в MTC Work, анонімну телемедицину MMT або контакт.',
    start: 'Розпочати розмову — я веду чат',
    placeholder: 'Напишіть повідомлення…', send: 'Надіслати',
    escalate: 'Передаю справу адміну. Напишіть на mtcgrupa@hotmail.com або зателефонуйте: +48 663 551 361 (PL).',
    demo: 'Демо-режим: відповіді з бази FAQ, хвиля 1: PL/EN/DE/UA/ES/ZH. AI-бекенд і перекладач у розробці.',
    country: 'Країна / мова (192 країни)', searchCountry: 'Шукати країну або мову…', wave: 'хвиля',
    machineDemo: 'Мова {lang} — у наступній хвилі: у демо відповідаю англійською, а повний машинний переклад увімкнеться після підключення бекенду перекладача.',
    teleBtn: 'Анонімне телемедичне з’єднання MMT', teleTitle: 'Анонімна телемедицина MMT',
    teleInfo: 'Без акаунта і без персональних даних: ID сесії генерується локально у браузері і в демо нікуди не надсилається й не зберігається. Без медичних порад, діагнозів і дозування — лише організація контакту й ескалація до лікаря / фізичної особи. Ціни MMT A3/A4 — ДО ПІДТВЕРДЖЕННЯ.',
    teleConsent: 'Згода GDPR: погоджуюся на обробку змісту цієї анонімної сесії лише для організації телемедичного контакту. Не вводжу персональних чи медичних даних.',
    teleStart: 'Почати анонімну сесію', teleEnd: 'Завершити анонімну сесію',
    teleHello: 'Анонімну телемедичну сесію MMT розпочато. Ваш ID сесії: {id}. Напишіть лише, який організаційний контакт потрібен (країна, мова) — без персональних даних і симптомів.',
    teleEnded: 'Анонімну сесію завершено, ID видалено з цієї вкладки. Дякую.',
    teleRefuse: 'Медичних порад, діагнозів і дозування не надаю. Можу лише організувати контакт із лікарем / фізичною особою — вкажіть країну і мову, без персональних даних. У невідкладному випадку телефонуйте на місцевий номер екстреної допомоги.',
    teleOrganize: 'Організаційний запит в анонімній сесії отримано. Ескалюю до лікаря MMT / фізичної особи; зворотний контакт влаштує адмін. Ціни A3/A4 — ДО ПІДТВЕРДЖЕННЯ. Адмін: mtcgrupa@hotmail.com, +48 663 551 361 (PL).',
    licBtn: 'Ліцензії: переклад, оцінка, рішення', licTitle: 'AI-допомога ліцензіатам',
    licInfo: 'Все щодо ліцензійних повідомлень: переклад, орієнтовна оцінка і рішення для ліцензіатів. Ціни за прайсом і амбасадорський пілот 40–60% прайсу — не обов’язкова оферта, без обіцянок прибутку. Ціни MMT A3/A4 заблоковані. Ескалація: mtcgrupa@hotmail.com, +48 663 551 361 (PL).',
    licCalc: 'Порахувати орієнтовну оцінку', licTranslate: 'Підготувати переклад (демо)', licSolutions: 'Рішення для ліцензіатів',
    notBinding: 'Орієнтовна оцінка, не обов’язкова оферта. Без обіцянок прибутку чи дозволів; дозволи — на ліцензіаті. Остаточні умови — письмова оферта адміна: mtcgrupa@hotmail.com, +48 663 551 361 (PL).',
  },
  es: {
    title: 'Ziomek — soporte AI',
    sub: 'Soporte para el administrador y el cliente en 192 países. Llevo el chat, respondo desde la base MTC y escalo al administrador.',
    hello: 'Hola, soy Ziomek, soporte AI de MTC Work & Crew. Pregunta por licencias y su valoración, MK Express, empleo en MTC Work, telemedicina anónima MMT o contacto.',
    start: 'Iniciar la conversación — llevo el chat',
    placeholder: 'Escribe un mensaje…', send: 'Enviar',
    escalate: 'Escalo el caso al administrador. Escribe a mtcgrupa@hotmail.com o llama al +48 663 551 361 (PL).',
    demo: 'Modo demo: respuestas FAQ, ola 1: PL/EN/DE/UA/ES/ZH. Backend AI y traductor en construcción.',
    country: 'País / idioma (192 países)', searchCountry: 'Buscar país o idioma…', wave: 'ola',
    machineDemo: 'El idioma {lang} está en una ola posterior: en la demo respondo en inglés y la traducción automática completa se activará al conectar el backend traductor.',
    teleBtn: 'Conexión anónima de telemedicina MMT', teleTitle: 'Telemedicina anónima MMT',
    teleInfo: 'Sin cuenta ni datos personales: el ID de sesión se genera localmente en el navegador y en la demo no se envía ni se guarda. Sin consejos médicos, diagnósticos ni dosificación — solo organizo el contacto y escalo a un médico / persona física. Precios MMT A3/A4 POR CONFIRMAR.',
    teleConsent: 'Consentimiento RGPD: acepto el tratamiento de esta sesión anónima solo para organizar el contacto de telemedicina. No introduciré datos personales ni médicos.',
    teleStart: 'Iniciar sesión anónima', teleEnd: 'Terminar sesión anónima',
    teleHello: 'Sesión anónima de telemedicina MMT iniciada. Tu ID de sesión: {id}. Escribe solo el contacto organizativo que necesitas (país e idioma), sin datos personales ni síntomas.',
    teleEnded: 'Sesión anónima terminada, ID eliminado de esta pestaña. Gracias.',
    teleRefuse: 'No doy consejos médicos, diagnósticos ni dosificación. Solo puedo organizar contacto con un médico / persona física: indica país e idioma, sin datos personales. En emergencia llama al número local de emergencias.',
    teleOrganize: 'Solicitud organizativa recibida en sesión anónima. Escalo a un médico MMT / persona física; el administrador organizará la respuesta. Precios A3/A4 POR CONFIRMAR. Admin: mtcgrupa@hotmail.com, +48 663 551 361 (PL).',
    licBtn: 'Licencias: traducción, valoración, soluciones', licTitle: 'Ayuda AI para licenciatarios',
    licInfo: 'Todo sobre mensajes de licencias: traducción, valoración orientativa y soluciones para licenciatarios. Precios de lista y piloto embajador 40–60% de la lista — no es oferta vinculante, sin promesas de beneficio. Precios MMT A3/A4 bloqueados. Escalación: mtcgrupa@hotmail.com, +48 663 551 361 (PL).',
    licCalc: 'Calcular valoración orientativa', licTranslate: 'Preparar traducción (demo)', licSolutions: 'Soluciones para licenciatarios',
    notBinding: 'Valoración orientativa, no oferta vinculante. Sin promesas de beneficio ni permisos; los permisos son del licenciatario. Condiciones finales por escrito del administrador: mtcgrupa@hotmail.com, +48 663 551 361 (PL).',
  },
  zh: {
    title: 'Ziomek — AI 支持',
    sub: '为 192 个国家的管理员和客户提供支持。我主持聊天，依据 MTC 知识库回答，并将事项升级给管理员。',
    hello: '您好，我是 Ziomek，MTC Work & Crew AI 支持。可以询问许可证及估价、MK Express、MTC Work 工作、MMT 匿名远程医疗或联系方式。',
    start: '开始对话 — 我来主持聊天',
    placeholder: '输入消息…', send: '发送',
    escalate: '我将此事升级给管理员。请写信至 mtcgrupa@hotmail.com 或致电 +48 663 551 361（波兰）。',
    demo: '演示模式：FAQ 知识库回答，第一波语言 PL/EN/DE/UA/ES/ZH。AI 后端与翻译器建设中。',
    country: '国家 / 语言（192 个国家）', searchCountry: '搜索国家或语言…', wave: '波次',
    machineDemo: '语言 {lang} 属于后续波次：演示中我用英语回答，完整机器翻译将在翻译后端接入后启用。',
    teleBtn: 'MMT 匿名远程医疗连接', teleTitle: 'MMT 匿名远程医疗',
    teleInfo: '无需账户、无个人数据：会话 ID 在浏览器本地生成，演示中不发送也不存储。不提供医疗建议、诊断或剂量指导——仅组织联系并升级至医生／实体负责人。MMT A3/A4 价格待确认，不予报价。',
    teleConsent: 'GDPR 同意：我同意仅为组织远程医疗联系而处理本次匿名会话内容。我不会输入个人或医疗数据。',
    teleStart: '开始匿名会话', teleEnd: '结束匿名会话',
    teleHello: 'MMT 匿名远程医疗会话已开始。您的会话 ID：{id}。请仅说明所需的组织性联系（国家和语言），不要提供个人数据或症状。诊断与剂量只能由医生决定。',
    teleEnded: '匿名会话已结束，ID 已从此标签页删除。谢谢。',
    teleRefuse: '我不提供医疗建议、诊断或剂量指导，也不评估症状。我只能组织与医生／实体负责人的联系——请提供国家和语言，不要提供个人数据。紧急情况请拨打当地急救电话。',
    teleOrganize: '已在匿名会话中收到组织性请求。我将升级至 MMT 医生／实体负责人，管理员会安排回联。A3/A4 价格仍待确认。管理员：mtcgrupa@hotmail.com，+48 663 551 361（波兰）。',
    licBtn: '许可证：翻译、估价、解决方案', licTitle: '为被许可方提供的 AI 帮助',
    licInfo: '关于许可证消息的一切：翻译、参考估价和被许可方解决方案。估价为价目区间及大使试点价（价目的 40–60%）——非约束性报价，不承诺利润。MMT A3/A4 价格已锁定（待确认）。升级联系：mtcgrupa@hotmail.com，+48 663 551 361（波兰）。',
    licCalc: '计算参考估价', licTranslate: '准备翻译（演示）', licSolutions: '被许可方解决方案',
    notBinding: '参考估价，非约束性报价。不承诺利润或许可；许可与执照由被许可方负责。最终条件由管理员书面报价确定：mtcgrupa@hotmail.com，+48 663 551 361（波兰）。',
  },
};

interface Rule { keys: string[]; answer: Record<Lang, string> }

const RULES: Rule[] = [
  {
    keys: ['telemed', 'anonim', 'anonymous', 'anonym', 'анонім', 'anónimo', 'anonimo', '匿名', '远程医疗', 'lekarz', 'doctor', 'arzt', 'лікар', 'médico', 'medico', '医生'],
    answer: {
      pl: 'Anonimowa telemedycyna MMT: użyj przycisku „Anonimowe połączenie telemedyczne MMT” pod czatem. Bez konta i danych osobowych, ID sesji generuje się lokalnie, wymagana zgoda RODO. Nie udzielam porad medycznych, diagnoz ani dawkowania — tylko organizuję kontakt i eskaluję do lekarza / podmiotu fizycznego. Ceny A3/A4 DO POTWIERDZENIA. MMT: mtcorpo.github.io/Mmt',
      en: 'Anonymous MMT telemedicine: use the “Anonymous MMT telemedicine connection” button under the chat. No account or personal data, session ID generated locally, GDPR consent required. No medical advice, diagnoses or dosing — I only organise contact and escalate to a doctor / the physical entity. A3/A4 prices TO BE CONFIRMED. MMT: mtcorpo.github.io/Mmt',
      de: 'Anonyme MMT-Telemedizin: Schaltfläche unter dem Chat nutzen. Ohne Konto und Personendaten, Sitzungs-ID lokal, DSGVO-Einwilligung nötig. Keine medizinische Beratung, Diagnosen oder Dosierung — nur Kontaktorganisation und Eskalation an Arzt / physische Person. A3/A4-Preise ZU BESTÄTIGEN.',
      ua: 'Анонімна телемедицина MMT: кнопка під чатом. Без акаунта і персональних даних, ID сесії локально, потрібна згода GDPR. Без медичних порад, діагнозів і дозування — лише організація контакту й ескалація до лікаря / фізичної особи. Ціни A3/A4 — ДО ПІДТВЕРДЖЕННЯ.',
      es: 'Telemedicina anónima MMT: usa el botón bajo el chat. Sin cuenta ni datos personales, ID de sesión local, consentimiento RGPD necesario. Sin consejos médicos, diagnósticos ni dosificación — solo organizo el contacto y escalo a un médico / persona física. Precios A3/A4 POR CONFIRMAR.',
      zh: 'MMT 匿名远程医疗：使用聊天下方按钮。无需账户和个人数据，会话 ID 本地生成，需要 GDPR 同意。不提供医疗建议、诊断或剂量指导——仅组织联系并升级至医生／实体负责人。A3/A4 价格待确认。',
    },
  },
  {
    keys: ['wycen', 'valuation', 'bewertung', 'оцінк', 'valoración', 'valoracion', '估价', 'cena licencji', 'licence price', 'license price', 'precio de la licencia', '许可费', 'pilot', 'pilotaż', 'ambasador'],
    answer: {
      pl: 'Wycena licencji: użyj ścieżki „Licencje: tłumaczenie, wycena, rozwiązania” pod czatem — wybierz format i rynek (PL / EU / premium), a pokażę widełki listowe i pilotaż ambasadorski 40–60% ceny listowej. To wycena orientacyjna, nie oferta wiążąca, bez obietnic zysku. Ceny MMT A3/A4 zablokowane. Eskalacja: mtcgrupa@hotmail.com, +48 663 551 361.',
      en: 'Licence valuation: use the “Licences: translation, valuation, solutions” path under the chat — pick format and market (PL / EU / premium) for list ranges and the ambassador pilot at 40–60% of list. Indicative only, not a binding offer, no profit promises. MMT A3/A4 prices blocked. Escalation: mtcgrupa@hotmail.com, +48 663 551 361.',
      de: 'Lizenzbewertung: Pfad „Lizenzen: Übersetzung, Bewertung, Lösungen“ unter dem Chat — Format und Markt (PL / EU / Premium) wählen, Listenpreise und Botschafter-Pilot 40–60%. Nur orientierend, kein bindendes Angebot. MMT A3/A4 blockiert.',
      ua: 'Оцінка ліцензії: шлях «Ліцензії: переклад, оцінка, рішення» під чатом — формат і ринок (PL / EU / преміум), прайс і амбасадорський пілот 40–60%. Лише орієнтовно, не обов’язкова оферта. Ціни MMT A3/A4 заблоковані.',
      es: 'Valoración de licencia: usa la ruta «Licencias: traducción, valoración, soluciones» bajo el chat — formato y mercado (PL / EU / premium), precios de lista y piloto embajador 40–60%. Solo orientativa, no oferta vinculante. Precios MMT A3/A4 bloqueados.',
      zh: '许可证估价：使用聊天下方「许可证：翻译、估价、解决方案」路径——选择形式与市场（PL／EU／高端），查看价目区间和大使试点价（价目的 40–60%）。仅供参考，非约束性报价。MMT A3/A4 价格已锁定。',
    },
  },
  {
    keys: ['licenc', 'licence', 'license', 'lizenz', 'ліценз', 'franczyz', 'franchise', 'licencia', '许可证', '许可'],
    answer: {
      pl: 'MTC sprzedaje licencje na markę i konfiguracje projektowe (MMT, Ghost Drive, MK Express, huby, kioski, kafejki CBD): projekt, standardy, wyposażenie, asortyment oraz marketplace i dostawy ekspresowe. To nie franczyza — lokal prowadzi licencjobiorca, MTC nie trzyma magazynu. Płatność 20/80. Pomoc AI: tłumaczenie wiadomości licencyjnych, wycena orientacyjna i rozwiązania — ścieżka licencyjna pod czatem. Napisz format, miasto i kraj, a admin wróci z kolejnymi krokami.',
      en: 'MTC sells brand licences and project configurations (MMT, Ghost Drive, MK Express, hubs, kiosks, CBD cafés): project, standards, equipment, assortment, marketplace and express delivery. Not a franchise — the licensee runs the locale, MTC holds no warehouse. Payment 20/80. AI help with licensing-message translation, indicative valuation and solutions is in the licensing path under the chat.',
      de: 'MTC verkauft Markenizenzen und Projektkonfigurationen (MMT, Ghost Drive, MK Express, Hubs, Kioske, CBD-Cafés). Keine Franchise — der Lizenznehmer führt das Lokal, MTC hält kein Lager. Zahlung 20/80. KI-Hilfe: Übersetzung, orientierende Bewertung und Lösungen im Lizenz-Pfad unter dem Chat.',
      ua: 'MTC продає ліцензії на бренд і конфігурації проєктів (MMT, Ghost Drive, MK Express, хаби, кіоски, CBD-кафе). Це не франшиза — заклад веде ліцензіат, MTC не тримає складу. Оплата 20/80. AI-допомога: переклад, орієнтовна оцінка і рішення — у ліцензійному шляху під чатом.',
      es: 'MTC vende licencias de marca y configuraciones de proyecto (MMT, Ghost Drive, MK Express, hubs, quioscos, cafés CBD): proyecto, estándares, equipamiento, surtido, marketplace y entrega exprés. No es franquicia — el local lo lleva el licenciatario, MTC no tiene almacén. Pago 20/80. Ayuda AI: traducción, valoración orientativa y soluciones en la ruta de licencias bajo el chat.',
      zh: 'MTC 出售品牌许可证和项目配置（MMT、Ghost Drive、MK Express、枢纽、亭子、CBD 咖啡馆）：项目、标准、设备、品类、marketplace 与快递配送。不是特许经营——场所由被许可方经营，MTC 不设仓库。付款 20/80。AI 帮助：聊天下方许可证路径提供翻译、参考估价和解决方案。',
    },
  },
  {
    keys: ['mmt', 'aptek', 'pharmacy', 'cbd', 'kafejk', 'cafe', 'farmacia', '药房', '咖啡馆'],
    answer: {
      pl: 'MMT to 15 formatów lokali licencyjnych: od 8 000 do 36 000 EUR bez towaru, od 15 000 do 64 000 EUR z towarem (formaty lokali wg strony MMT; opłata licencyjna wg widełek w ścieżce licencyjnej). Ceny formatów A3 i A4 są DO POTWIERDZENIA — nie podaję ich, dopóki admin ich nie ustali. Pozwolenia i koncesje są po stronie licencjobiorcy, format musi być legalny w kraju prowadzenia. Kafejka CBD: konwersja w 24 h dopiero po uzyskaniu pozwolenia. Nie udzielam porad medycznych ani regulacyjnych.',
      en: 'MMT has 15 licensed locale formats: EUR 8,000–36,000 without goods, EUR 15,000–64,000 with goods (locale formats per the MMT site; licence fee per the valuation ranges in the licensing path). A3/A4 prices are TO BE CONFIRMED. Permits are on the licensee; CBD café conversion in 24 h only after the permit is granted. No medical or regulatory advice.',
      de: 'MMT hat 15 Lizenzformate: 8.000–36.000 EUR ohne Ware, 15.000–64.000 EUR mit Ware. A3/A4-Preise sind ZU BESTÄTIGEN. Genehmigungen liegen beim Lizenznehmer; CBD-Café-Umwandlung in 24 h erst nach Genehmigung. Keine medizinische Beratung.',
      ua: 'MMT — 15 форматів ліцензійних закладів: 8 000–36 000 EUR без товару, 15 000–64 000 EUR з товаром. Ціни A3/A4 — ДО ПІДТВЕРДЖЕННЯ. Дозволи — на ліцензіаті; конверсія CBD-кафе за 24 год лише після дозволу. Медичних порад не надаю.',
      es: 'MMT tiene 15 formatos de locales con licencia: 8.000–36.000 EUR sin mercancía, 15.000–64.000 EUR con mercancía. Precios A3/A4 POR CONFIRMAR. Permisos a cargo del licenciatario; conversión de café CBD en 24 h solo tras el permiso. Sin consejos médicos ni regulatorios.',
      zh: 'MMT 有 15 种许可场所形式：不含商品 8,000–36,000 欧元，含商品 15,000–64,000 欧元。A3/A4 价格待确认。许可与执照由被许可方负责；CBD 咖啡馆 24 小时转换仅在获得许可后。不提供医疗或法规建议。',
    },
  },
  {
    keys: ['śniadan', 'sniadan', 'breakfast', 'mk express', 'kanapk', 'dostaw', 'delivery', 'woda', 'water', 'desayuno', '早餐', '配送'],
    answer: {
      pl: 'MK Express: zawsze świeże i zdrowe śniadania, kanapki rzemieślnicze, kawa, herbata i woda MK z dostawą ekspresową z najbliższego lokalu. Pakiety od 25 zł + opłata kuriera. Zamówienie realizuje najbliższy lokal z asortymentem, dostarcza kurier MTC Work. Aplikacja: mtcorpo.github.io/Mk-express',
      en: 'MK Express: always fresh, healthy breakfasts, artisan sandwiches, coffee, tea and MK water with express delivery from the nearest locale. Packages from PLN 25 + courier fee. App: mtcorpo.github.io/Mk-express',
      de: 'MK Express: immer frische, gesunde Frühstücke, Sandwiches, Kaffee, Tee und MK-Wasser mit Expresslieferung. Pakete ab 25 zł + Kuriergebühr.',
      ua: 'MK Express: завжди свіжі та здорові сніданки, сендвічі, кава, чай і вода MK з експрес-доставкою. Пакети від 25 zł + оплата кур’єра.',
      es: 'MK Express: desayunos siempre frescos y saludables, sándwiches artesanales, café, té y agua MK con entrega exprés desde el local más cercano. Paquetes desde 25 zł + mensajero.',
      zh: 'MK Express：始终新鲜健康的早餐、手作三明治、咖啡、茶和 MK 水，由最近场所快递配送。套餐 25 兹罗提起 + 快递费。',
    },
  },
  {
    keys: ['prac', 'kurier', 'courier', 'job', 'ogłoszen', 'ogloszen', 'zleceni', 'medyk', 'medic', 'arbeit', 'робот', 'empleo', 'trabajo', '工作'],
    answer: {
      pl: 'Praca i ogłoszenia są w MTC Work & Crew: kurierzy, pomocnicy, obsługa lokali, medycy i krótkie zlecenia lokalne, np. montaż półki na jeden dzień. Znaczniki 192 stolic mają opis „oferty w trakcie rozwoju — jak będziemy w strefie naborów pracowniczych, na pewno się odezwiemy”. Nie obiecujemy zatrudnienia ani stawek. Aplikacja: mtcorpo.github.io/MtcWork',
      en: 'Jobs and listings live in MTC Work & Crew: couriers, helpers, locale staff, medics and short local gigs. The 192-capital markers say “offers under development — we will call you someday”. No employment or rate promises.',
      de: 'Jobs und Anzeigen sind in MTC Work & Crew: Kuriere, Helfer, Lokalpersonal, Mediziner und kurze lokale Aufträge. Die 192 Hauptstadt-Marker: „Angebote im Aufbau — wir rufen irgendwann an“.',
      ua: 'Робота й оголошення — у MTC Work & Crew: кур’єри, помічники, персонал закладів, медики та короткі локальні завдання. Маркери 192 столиць: «пропозиції в розробці — колись зателефонуємо».',
      es: 'Empleo y anuncios en MTC Work & Crew: mensajeros, ayudantes, personal de locales, médicos y encargos locales cortos. Marcadores de 192 capitales: «ofertas en desarrollo — algún día llamaremos». Sin promesas de empleo ni tarifas.',
      zh: '工作与招聘在 MTC Work & Crew：快递员、助手、场所人员、医务人员和短期本地任务。192 个首都标记为「优惠开发中——将来会联系」。不承诺就业或费率。',
    },
  },
  {
    keys: ['kontakt', 'contact', 'email', 'e-mail', 'mail', 'admin', 'contacto', '联系'],
    answer: {
      pl: `Kontakt admina MTC: ${ADMIN.emailB2B} (B2B), telefon ${ADMIN.phoneLabel}. Najlepsza forma kontaktu to profile z translatorem w MTC Work & Crew — rozmowa w czasie rzeczywistym w różnych językach z podmiotem fizycznym.`,
      en: `MTC admin contact: ${ADMIN.emailB2B} (B2B), phone ${ADMIN.phoneLabel}. Best contact is the translator profile in MTC Work & Crew.`,
      de: `MTC-Admin-Kontakt: ${ADMIN.emailB2B} (B2B), Telefon ${ADMIN.phoneLabel}.`,
      ua: `Контакт адміна MTC: ${ADMIN.emailB2B} (B2B), телефон ${ADMIN.phoneLabel}.`,
      es: `Contacto del administrador MTC: ${ADMIN.emailB2B} (B2B), teléfono ${ADMIN.phoneLabel}.`,
      zh: `MTC 管理员联系方式：${ADMIN.emailB2B}（B2B）、电话 ${ADMIN.phoneLabel}。`,
    },
  },
  {
    keys: ['telefon', 'phone', 'dzwon', 'call', 'rozmow', 'translator', 'tłumacz', 'tlumacz', 'anruf', 'телефон', 'дзвін', 'teléfono', 'telefono', 'llamada', '电话', '翻译'],
    answer: {
      pl: 'Rozmowy telefoniczne też prowadzę — przez numer Mikro +48 663 551 361, ze skryptami i translatorem wiadomości i rozmów w czasie rzeczywistym (fala 1: PL/EN/DE/UA/ES/ZH, dalej 192 kraje). Nie mam własnego numeru i nie odbieram połączeń przychodzących; połączenia z linku na stronie przekierowujemy przez translator i profil MTC Work & Crew, a sprawy decyzyjne eskaluję do podmiotu fizycznego.',
      en: 'I also handle phone calls — via Mikro’s number +48 663 551 361, with scripts and a real-time message/voice translator (wave 1: PL/EN/DE/UA/ES/ZH, then 192 countries). I have no own number and cannot take inbound calls; calls from the site link go through the translator and the MTC Work & Crew profile, decisions escalate to the physical person.',
      de: 'Ich führe auch Telefongespräche — über Mikros Nummer +48 663 551 361, mit Skripten und Echtzeit-Übersetzer (Welle 1: PL/EN/DE/UA/ES/ZH, dann 192 Länder). Ich habe keine eigene Nummer und nehme keine eingehenden Anrufe an.',
      ua: 'Телефонні розмови теж веду — через номер Mikro +48 663 551 361, зі скриптами і перекладачем у реальному часі (хвиля 1: PL/EN/DE/UA/ES/ZH, далі 192 країни). Власного номера не маю і вхідних дзвінків не приймаю.',
      es: 'También llevo llamadas telefónicas — por el número de Mikro +48 663 551 361, con guiones y traductor en tiempo real (ola 1: PL/EN/DE/UA/ES/ZH, luego 192 países). No tengo número propio ni recibo llamadas entrantes.',
      zh: '我也主持电话通话——通过 Mikro 的号码 +48 663 551 361，使用脚本和实时消息／语音翻译（第一波：PL/EN/DE/UA/ES/ZH，随后 192 个国家）。我没有自己的号码，也不接听来电。',
    },
  },
  {
    keys: ['zysk', 'profit', 'zarob', 'gwaranc', 'guarantee', 'gewinn', 'прибут', 'beneficio', '利润', '保证'],
    answer: {
      pl: 'Licencja MTC nie gwarantuje zysku, przychodu ani zwrotu z inwestycji. Sprzedajemy markę, projekt i system — wynik zależy od operatora, lokalizacji i pozwoleń. Szczegóły ustala admin w pisemnej ofercie.',
      en: 'An MTC licence does not guarantee profit, revenue or return on investment. We sell the brand, project and system; results depend on the operator, location and permits.',
      de: 'Eine MTC-Lizenz garantiert keinen Gewinn oder Umsatz. Wir verkaufen Marke, Projekt und System.',
      ua: 'Ліцензія MTC не гарантує прибутку чи доходу. Ми продаємо бренд, проєкт і систему.',
      es: 'Una licencia MTC no garantiza beneficio, ingresos ni retorno. Vendemos marca, proyecto y sistema; el resultado depende del operador, la ubicación y los permisos.',
      zh: 'MTC 许可证不保证利润、收入或投资回报。我们出售品牌、项目和系统；结果取决于运营者、位置和许可。',
    },
  },
  {
    keys: ['dillo', 'odzież', 'odziez', 'nfc', 'mem', 'ropa', '服装'],
    answer: {
      pl: 'Dillo Crocodillo: eco streetwear made-to-order bez magazynów i nadprodukcji, karta/tag NFC i Virtual Guardian, recykling RGE. DilloMem to generator memów i grafik AI (Free 0 zł, Pro 29 zł/mies., Studio 79 zł/mies. według strony).',
      en: 'Dillo Crocodillo: eco streetwear made-to-order, no warehouses or overproduction, NFC card/tag and Virtual Guardian, RGE recycling. DilloMem is the AI meme/graphics generator.',
      de: 'Dillo Crocodillo: Eco-Streetwear made-to-order, ohne Lager und Überproduktion, NFC-Karte/Tag, RGE-Recycling.',
      ua: 'Dillo Crocodillo: еко-стрітвір made-to-order, без складів і надвиробництва, NFC-картка/тег, переробка RGE.',
      es: 'Dillo Crocodillo: streetwear eco made-to-order, sin almacenes ni sobreproducción, tarjeta/tag NFC y Virtual Guardian, reciclaje RGE. DilloMem es el generador AI de memes y gráficos.',
      zh: 'Dillo Crocodillo：环保街头服饰按单生产，无仓库、无过度生产，NFC 卡／标签与 Virtual Guardian，RGE 回收。DilloMem 是 AI 表情包／图形生成器。',
    },
  },
];

// Widełki listowe opłaty licencyjnej (EUR netto) wg researchu cen 2026-12-27:
// ceny listowe i pilotaż ambasadorski 40–60%. Formaty MMT A3/A4 celowo
// nieobecne — zablokowane do decyzji admina.
type Market = 'pl' | 'eu' | 'premium';
interface LicFormat {
  id: string; name: Record<Lang, string>;
  ranges: Record<Market, [number, number | null] | null>; royalty: string; marketing: string;
}
const LIC_FORMATS: LicFormat[] = [
  { id: 'mmt-standard', name: { pl: 'MMT apteka standard', en: 'MMT standard pharmacy', de: 'MMT Standard-Apotheke', ua: 'MMT аптека стандарт', es: 'MMT farmacia estándar', zh: 'MMT 标准药房' }, ranges: { pl: [55000, 85000], eu: [85000, 130000], premium: [130000, 200000] }, royalty: '2–4% (leki refundowane max 1%)', marketing: '1%' },
  { id: 'mmt-flagship', name: { pl: 'MMT apteka flagship / centrum zdrowia', en: 'MMT flagship pharmacy / health centre', de: 'MMT Flagship-Apotheke / Gesundheitszentrum', ua: 'MMT аптека флагман / центр здоров’я', es: 'MMT farmacia flagship / centro de salud', zh: 'MMT 旗舰药房／健康中心' }, ranges: { pl: [90000, 130000], eu: [130000, 190000], premium: [190000, 280000] }, royalty: '2–4% (leki refundowane max 1%)', marketing: '1%' },
  { id: 'mmt-small', name: { pl: 'MMT mały punkt / paraapteka', en: 'MMT small point / parapharmacy', de: 'MMT kleiner Punkt / Parapharmazie', ua: 'MMT малий пункт / парааптека', es: 'MMT punto pequeño / parafarmacia', zh: 'MMT 小型点／药妆店' }, ranges: { pl: [25000, 40000], eu: [40000, 65000], premium: [65000, 95000] }, royalty: '4–5%', marketing: '1%' },
  { id: 'cbd-cafe', name: { pl: 'Kafejka CBD', en: 'CBD café', de: 'CBD-Café', ua: 'CBD-кафе', es: 'Café CBD', zh: 'CBD 咖啡馆' }, ranges: { pl: [25000, 45000], eu: [40000, 75000], premium: [75000, 110000] }, royalty: '5–6%', marketing: '1–2%' },
  { id: 'mk-locale', name: { pl: 'MK Express lokal', en: 'MK Express locale', de: 'MK Express Lokal', ua: 'MK Express заклад', es: 'MK Express local', zh: 'MK Express 场所' }, ranges: { pl: [30000, 50000], eu: [50000, 85000], premium: [85000, 125000] }, royalty: '6%', marketing: '1–2% (łącznie max 8%)' },
  { id: 'mk-hub', name: { pl: 'MK Express hub + 3 lokale', en: 'MK Express hub + 3 locales', de: 'MK Express Hub + 3 Lokale', ua: 'MK Express хаб + 3 заклади', es: 'MK Express hub + 3 locales', zh: 'MK Express 枢纽 + 3 个场所' }, ranges: { pl: [75000, 120000], eu: [120000, 190000], premium: [190000, 280000] }, royalty: '6% (lokale własne)', marketing: '1–2%' },
  { id: 'ghost', name: { pl: 'Ghost Drive', en: 'Ghost Drive', de: 'Ghost Drive', ua: 'Ghost Drive', es: 'Ghost Drive', zh: 'Ghost Drive' }, ranges: { pl: [40000, 70000], eu: [70000, 115000], premium: [115000, 170000] }, royalty: '5–6%', marketing: '1–2%' },
  { id: 'dillo', name: { pl: 'Dillo sklep (podstawowy)', en: 'Dillo store (basic)', de: 'Dillo Store (Basis)', ua: 'Dillo магазин (базовий)', es: 'Tienda Dillo (básica)', zh: 'Dillo 商店（基础）' }, ranges: { pl: [20000, 40000], eu: [35000, 65000], premium: [65000, 100000] }, royalty: '5–6%', marketing: '1–2%' },
  { id: 'dillo-flagship', name: { pl: 'Dillo flagship', en: 'Dillo flagship', de: 'Dillo Flagship', ua: 'Dillo флагман', es: 'Dillo flagship', zh: 'Dillo 旗舰店' }, ranges: { pl: [45000, 70000], eu: [70000, 110000], premium: [110000, 160000] }, royalty: '5–6%', marketing: '1–2%' },
  { id: 'master', name: { pl: 'Prawa master na kraj / stolicę', en: 'Master rights per country / capital', de: 'Master-Rechte Land / Hauptstadt', ua: 'Master-права на країну / столицю', es: 'Derechos master por país / capital', zh: '国家／首都主许可权' }, ranges: { pl: null, eu: [250000, 750000], premium: [750000, null] }, royalty: 'udział 30–50% w sub-licencjach', marketing: 'wg umowy' },
];

const LIC_SOLUTIONS: Record<Lang, string[]> = {
  pl: [
    'Formaty: MMT (apteka, mały punkt, kafejka CBD), MK Express lokal i hub, Ghost Drive, Dillo, prawa master — osobne konfiguracje, płatność 20/80.',
    'Hub + 3 lokale: 1 hub w gminie centralnej i 3 lokale wokół niego (radiolokacyjnie), rozwój fala po fali; wyłączność terytorialna i harmonogram otwarć w umowie.',
    'Kafejka CBD: konwersja lokalu w 24 h dopiero po uzyskaniu pozwolenia — bez pozwolenia nie startujemy, format musi być legalny w kraju prowadzenia.',
    'Subkonta: panel licencjobiorcy, subkonta pracowników i lokali satelickich, obsługa klienta wielojęzyczna Ziomka, profile z translatorem w MTC Work & Crew.',
    'Dostawy ekspresowe: marketplace i kurierzy MTC Work, MTC nie trzyma magazynu — świeże śniadania i asortyment z najbliższego lokalu.',
    'Eskalacja: sprawy decyzyjne do admina mtcgrupa@hotmail.com, +48 663 551 361 (PL). Bez obietnic zysku i pozwoleń.',
  ],
  en: [
    'Formats: MMT (pharmacy, small point, CBD café), MK Express locale and hub, Ghost Drive, Dillo, master rights — separate configurations, payment 20/80.',
    'Hub + 3 locales: 1 hub in the central municipality and 3 locales around it, wave-by-wave growth; territorial exclusivity and opening schedule in the contract.',
    'CBD café: 24 h locale conversion only after the permit is granted — no start without a permit, the format must be legal locally.',
    'Sub-accounts: licensee panel, staff and satellite-locale sub-accounts, Ziomek multilingual customer service, translator profiles in MTC Work & Crew.',
    'Express delivery: marketplace and MTC Work couriers, MTC holds no warehouse — fresh breakfasts and assortment from the nearest locale.',
    'Escalation: decisions to the admin mtcgrupa@hotmail.com, +48 663 551 361 (PL). No profit or permit promises.',
  ],
  de: [
    'Formate: MMT (Apotheke, kleiner Punkt, CBD-Café), MK Express Lokal und Hub, Ghost Drive, Dillo, Master-Rechte — getrennte Konfigurationen, Zahlung 20/80.',
    'Hub + 3 Lokale: 1 Hub in der Zentralgemeinde und 3 Lokale ringsum, Wachstum in Wellen; Gebietsexklusivität und Eröffnungsplan im Vertrag.',
    'CBD-Café: Umwandlung in 24 h erst nach Genehmigung — ohne Genehmigung kein Start.',
    'Unterkonten: Lizenznehmer-Panel, Mitarbeiter- und Satelliten-Unterkonten, mehrsprachiger Ziomek-Support, Übersetzer-Profile in MTC Work & Crew.',
    'Expresslieferung: Marketplace und MTC-Work-Kuriere, MTC ohne Lager.',
    'Eskalation: Admin mtcgrupa@hotmail.com, +48 663 551 361 (PL). Keine Gewinn- oder Genehmigungsversprechen.',
  ],
  ua: [
    'Формати: MMT (аптека, малий пункт, CBD-кафе), MK Express заклад і хаб, Ghost Drive, Dillo, master-права — окремі конфігурації, оплата 20/80.',
    'Хаб + 3 заклади: 1 хаб у центральній громаді і 3 заклади навколо, розвиток хвилями; територіальна ексклюзивність і графік відкриттів у договорі.',
    'CBD-кафе: конверсія за 24 год лише після дозволу — без дозволу не стартуємо.',
    'Суб-акаунти: панель ліцензіата, суб-акаунти персоналу і сателітних закладів, багатомовна підтримка Ziomek, профілі з перекладачем у MTC Work & Crew.',
    'Експрес-доставка: marketplace і кур’єри MTC Work, MTC без складу.',
    'Ескалація: адмін mtcgrupa@hotmail.com, +48 663 551 361 (PL). Без обіцянок прибутку чи дозволів.',
  ],
  es: [
    'Formatos: MMT (farmacia, punto pequeño, café CBD), MK Express local y hub, Ghost Drive, Dillo, derechos master — configuraciones separadas, pago 20/80.',
    'Hub + 3 locales: 1 hub en el municipio central y 3 locales alrededor, crecimiento por olas; exclusividad territorial y calendario de aperturas en el contrato.',
    'Café CBD: conversión en 24 h solo tras el permiso — sin permiso no se empieza.',
    'Subcuentas: panel del licenciatario, subcuentas de personal y locales satélite, soporte multilingüe Ziomek, perfiles con traductor en MTC Work & Crew.',
    'Entrega exprés: marketplace y mensajeros MTC Work, MTC sin almacén.',
    'Escalación: administrador mtcgrupa@hotmail.com, +48 663 551 361 (PL). Sin promesas de beneficio ni permisos.',
  ],
  zh: [
    '形式：MMT（药房、小型点、CBD 咖啡馆）、MK Express 场所与枢纽、Ghost Drive、Dillo、主许可权——独立配置，付款 20/80。',
    '枢纽 + 3 个场所：中心市镇 1 个枢纽、周边 3 个场所，逐波发展；区域独占与开业时间表写入合同。',
    'CBD 咖啡馆：24 小时转换仅在获得许可后——无许可不启动。',
    '子账户：被许可方后台、员工与卫星场所子账户、Ziomek 多语言客服、MTC Work & Crew 翻译档案。',
    '快递配送：marketplace 与 MTC Work 快递员，MTC 不设仓库。',
    '升级联系：管理员 mtcgrupa@hotmail.com，+48 663 551 361（波兰）。不承诺利润或许可。',
  ],
};

// Słownik terminów licencyjnych do pomocy w tłumaczeniu (demo, fala 1).
const LIC_GLOSSARY: { term: Record<Lang, string> }[] = [
  { term: { pl: 'licencja', en: 'licence', de: 'Lizenz', ua: 'ліцензія', es: 'licencia', zh: '许可证' } },
  { term: { pl: 'licencjobiorca', en: 'licensee', de: 'Lizenznehmer', ua: 'ліцензіат', es: 'licenciatario', zh: '被许可方' } },
  { term: { pl: 'opłata licencyjna', en: 'licence fee', de: 'Lizenzgebühr', ua: 'ліцензійна плата', es: 'cuota de licencia', zh: '许可费' } },
  { term: { pl: 'wycena orientacyjna', en: 'indicative valuation', de: 'orientierende Bewertung', ua: 'орієнтовна оцінка', es: 'valoración orientativa', zh: '参考估价' } },
  { term: { pl: 'oferta niewiążąca', en: 'non-binding offer', de: 'unverbindliches Angebot', ua: 'необов’язкова оферта', es: 'oferta no vinculante', zh: '非约束性报价' } },
  { term: { pl: 'terytorium / wyłączność', en: 'territory / exclusivity', de: 'Gebiet / Exklusivität', ua: 'територія / ексклюзивність', es: 'territorio / exclusividad', zh: '区域／独占' } },
  { term: { pl: 'hub + 3 lokale', en: 'hub + 3 locales', de: 'Hub + 3 Lokale', ua: 'хаб + 3 заклади', es: 'hub + 3 locales', zh: '枢纽 + 3 个场所' } },
  { term: { pl: 'pozwolenie / koncesja', en: 'permit / concession', de: 'Genehmigung / Konzession', ua: 'дозвіл / концесія', es: 'permiso / concesión', zh: '许可／特许' } },
  { term: { pl: 'dostawa ekspresowa', en: 'express delivery', de: 'Expresslieferung', ua: 'експрес-доставка', es: 'entrega exprés', zh: '快递配送' } },
  { term: { pl: 'subkonto', en: 'sub-account', de: 'Unterkonto', ua: 'суб-акаунт', es: 'subcuenta', zh: '子账户' } },
  { term: { pl: 'pilotaż ambasadorski', en: 'ambassador pilot', de: 'Botschafter-Pilot', ua: 'амбасадорський пілот', es: 'piloto embajador', zh: '大使试点' } },
  { term: { pl: 'bez obietnic zysku', en: 'no profit promises', de: 'keine Gewinnversprechen', ua: 'без обіцянок прибутку', es: 'sin promesas de beneficio', zh: '不承诺利润' } },
];

const LIC_TEMPLATE: Record<Lang, string> = {
  pl: 'Dzień dobry, interesuje mnie licencja MTC: format [format], miasto [miasto], kraj [kraj]. Proszę o wycenę orientacyjną (widełki listowe i pilotaż ambasadorski 40–60%), warunki terytorium i kolejne kroki. Rozumiem, że to nie oferta wiążąca i bez obietnic zysku.',
  en: 'Hello, I am interested in an MTC licence: format [format], city [city], country [country]. Please send an indicative valuation (list ranges and ambassador pilot 40–60%), territory terms and next steps. I understand this is not a binding offer and carries no profit promises.',
  de: 'Guten Tag, ich interessiere mich für eine MTC-Lizenz: Format [Format], Stadt [Stadt], Land [Land]. Bitte um orientierende Bewertung (Listenpreise und Botschafter-Pilot 40–60%), Gebietsbedingungen und nächste Schritte. Kein bindendes Angebot, keine Gewinnversprechen.',
  ua: 'Доброго дня, мене цікавить ліцензія MTC: формат [формат], місто [місто], країна [країна]. Прошу орієнтовну оцінку (прайс і амбасадорський пілот 40–60%), умови території та наступні кроки. Це не обов’язкова оферта і без обіцянок прибутку.',
  es: 'Hola, me interesa una licencia MTC: formato [formato], ciudad [ciudad], país [país]. Solicito valoración orientativa (precios de lista y piloto embajador 40–60%), condiciones de territorio y próximos pasos. No es oferta vinculante ni promete beneficio.',
  zh: '您好，我对 MTC 许可证感兴趣：形式［形式］、城市［城市］、国家［国家］。请提供参考估价（价目区间和大使试点 40–60%）、区域条件和下一步。我理解这不是约束性报价，也不承诺利润。',
};

const MEDICAL_KEYS = ['ból', 'bol', 'objaw', 'diagnoz', 'dawk', 'lek ', 'leki', 'chorob', 'gorącz', 'pain', 'symptom', 'diagnos', 'dose', 'dosage', 'medicine', 'schmerz', 'symptom', 'dosis', 'біль', 'симптом', 'діагноз', 'доз', 'dolor', 'síntoma', 'sintoma', 'diagnóstico', 'dosis', '疼痛', '症状', '诊断', '剂量', 'a3', 'a4'];

function answerFor(text: string, lang: Lang, mode: 'chat' | 'tele' | 'lic'): string {
  const low = text.toLowerCase();
  if (mode === 'tele') {
    if (low.includes('a3') || low.includes('a4')) return UI[lang].teleOrganize;
    return MEDICAL_KEYS.some((k) => low.includes(k)) ? UI[lang].teleRefuse : UI[lang].teleOrganize;
  }
  const rule = RULES.find((r) => r.keys.some((k) => low.includes(k)));
  if (rule) return rule.answer[lang];
  if (mode === 'lic') return `${UI[lang].licInfo}`;
  return UI[lang].escalate;
}

function displayName(kind: 'region' | 'language', code: string, lang: Lang): string {
  try {
    const locale = lang === 'ua' ? 'uk' : lang;
    return new Intl.DisplayNames([locale, 'en'], { type: kind }).of(code) ?? code;
  } catch {
    return code;
  }
}

function fmtEur(n: number): string {
  return `${n.toLocaleString('pl-PL').replace(/,/g, ' ')} EUR`;
}

export const Chat192: React.FC = () => {
  const [lang, setLang] = React.useState<Lang>(() => readStoredLang());
  const [input, setInput] = React.useState('');
  const [started, setStarted] = React.useState(false);
  const [countryCode, setCountryCode] = React.useState('PL');
  const [countryQuery, setCountryQuery] = React.useState('');
  const [mode, setMode] = React.useState<'chat' | 'tele' | 'lic'>('chat');
  const [teleOpen, setTeleOpen] = React.useState(false);
  const [teleConsent, setTeleConsent] = React.useState(false);
  const [anonId, setAnonId] = React.useState<string | null>(null);
  const [licOpen, setLicOpen] = React.useState(false);
  const [licFormatId, setLicFormatId] = React.useState('mk-hub');
  const [licMarket, setLicMarket] = React.useState<Market>('pl');
  const [licResult, setLicResult] = React.useState<string | null>(null);
  const [transText, setTransText] = React.useState('');
  const [transTarget, setTransTarget] = React.useState<Lang>('en');
  const [transOut, setTransOut] = React.useState<string | null>(null);
  const [msgs, setMsgs] = React.useState<{ from: 'ziomek' | 'client'; text: string }[]>([
    { from: 'ziomek', text: UI[lang].hello },
  ]);

  const ui = UI[lang];
  const country = COUNTRIES.find((c) => c.code === countryCode) ?? COUNTRIES[0];

  const resetChat = (l: Lang, extra?: string) => {
    setLang(l);
    publishLang(l);
    setMsgs([
      { from: 'ziomek', text: UI[l].hello },
      ...(extra ? [{ from: 'ziomek' as const, text: extra }] : []),
    ]);
  };

  const switchLang = (l: Lang) => {
    setStarted(true);
    resetChat(l);
  };

  const applyCountry = (code: string) => {
    const c = COUNTRIES.find((x) => x.code === code);
    if (!c) return;
    setCountryCode(code);
    setStarted(true);
    if (c.uiLang) {
      resetChat(c.uiLang);
    } else {
      const langName = displayName('language', c.langCode, 'en');
      resetChat('en', UI.en.machineDemo.replace('{lang}', `${langName} (${c.langCode}, ${UI.en.wave} ${c.wave}/3)`));
    }
  };

  const startChat = () => {
    setStarted(true);
    setMsgs((m) => (m.length ? m : [{ from: 'ziomek', text: ui.hello }]));
  };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || !started) return;
    setMsgs((m) => [...m, { from: 'client', text }, { from: 'ziomek', text: answerFor(text, lang, mode) }]);
    setInput('');
  };

  const startTele = () => {
    if (!teleConsent || anonId) return;
    let id = '';
    try {
      const buf = new Uint8Array(6);
      window.crypto.getRandomValues(buf);
      id = Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    } catch {
      id = Math.random().toString(16).slice(2, 14).toUpperCase();
    }
    const sessionId = `MMT-ANON-${id}`;
    setAnonId(sessionId);
    setMode('tele');
    setStarted(true);
    setMsgs((m) => [...m, { from: 'ziomek', text: ui.teleHello.replace('{id}', sessionId) }]);
  };

  const endTele = () => {
    setAnonId(null);
    setTeleConsent(false);
    setMode('chat');
    setMsgs((m) => [...m, { from: 'ziomek', text: ui.teleEnded }]);
  };

  const calcLicence = () => {
    const format = LIC_FORMATS.find((f) => f.id === licFormatId) ?? LIC_FORMATS[0];
    const range = format.ranges[licMarket];
    const marketLabel = licMarket === 'pl' ? 'PL' : licMarket === 'eu' ? 'EU' : 'premium';
    let text: string;
    if (!range) {
      text = `${format.name[lang]} · ${marketLabel}: — (master: EU / premium). ${ui.notBinding}`;
    } else {
      const [low, high] = range;
      const list = high === null ? `${fmtEur(low)}+` : `${fmtEur(low)}–${fmtEur(high)}`;
      const pilotLow = Math.round((low * 0.4) / 1000) * 1000;
      const pilot = high === null
        ? `${fmtEur(pilotLow)}+ (40–60%)`
        : `${fmtEur(pilotLow)}–${fmtEur(Math.round((high * 0.6) / 1000) * 1000)} (40–60%)`;
      text = `${format.name[lang]} · ${marketLabel}: ${list} · pilot 40–60%: ${pilot} · royalty ${format.royalty} · marketing ${format.marketing}. ${ui.notBinding}`;
    }
    setLicResult(text);
    setMode('lic');
    setStarted(true);
    setMsgs((m) => [...m, { from: 'ziomek', text }]);
  };

  const prepareTranslation = () => {
    const low = transText.toLowerCase();
    const matched = LIC_GLOSSARY.filter((g) =>
      WAVE1.some((l) => low.includes(g.term[l].toLowerCase().split(' / ')[0])),
    ).map((g) => `${g.term[lang]} → ${g.term[transTarget]}`);
    const out = [
      UI[transTarget].machineDemo.replace('{lang}', transTarget.toUpperCase()),
      matched.length ? matched.join('; ') : '—',
      LIC_TEMPLATE[transTarget],
    ].join('\n');
    setTransOut(out);
    setMode('lic');
  };

  const filteredCountries = COUNTRIES.filter((c) => {
    if (!countryQuery.trim()) return true;
    const q = countryQuery.trim().toLowerCase();
    return (
      c.code.toLowerCase().includes(q) ||
      c.langCode.toLowerCase().includes(q) ||
      displayName('region', c.code, lang).toLowerCase().includes(q) ||
      displayName('region', c.code, 'en').toLowerCase().includes(q) ||
      displayName('language', c.langCode, lang).toLowerCase().includes(q) ||
      displayName('language', c.langCode, 'en').toLowerCase().includes(q)
    );
  });

  return (
    <section aria-label="Czat 192 kraje — Ziomek prowadzi czat">
      <div className="rounded-2xl border border-cyan-300/25 bg-slate-950 overflow-hidden flex flex-col text-white">
          <div className="bg-slate-900 text-white px-5 py-3 border-b border-cyan-300/25 flex items-center justify-between gap-3 flex-wrap">
            <div>
              <div className="font-bold text-sm inline-flex items-center gap-2">
                <Bot className="w-4 h-4 text-cyan-300" /> {ui.title}
              </div>
              <div className="text-[11px] text-slate-300">{ui.sub}</div>
            </div>
            <div className="flex gap-1 shrink-0 flex-wrap">
              {WAVE1.map((l) => (
                <button
                  key={l}
                  onClick={() => switchLang(l)}
                  className={`px-2 py-1 rounded text-[11px] font-bold uppercase ${lang === l ? 'bg-cyan-300 text-slate-950' : 'bg-slate-900/10 text-white/85'}`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          {/* Wybór kraju / języka: 192 kraje, fale 1–3 */}
          <div className="px-4 pt-3 pb-1 bg-slate-950 space-y-2">
            <label className="text-[11px] font-bold text-cyan-200 inline-flex items-center gap-1.5">
              <Languages className="w-3.5 h-3.5" /> {ui.country} · {ui.wave} 1: PL/EN/DE/UA/ES/ZH · {ui.wave} 2–3: EN + translator (demo)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={countryQuery}
                onChange={(e) => setCountryQuery(e.target.value)}
                placeholder={ui.searchCountry}
                className="sm:w-56 rounded-lg border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-300"
              />
              <select
                value={countryCode}
                onChange={(e) => applyCountry(e.target.value)}
                className="flex-1 rounded-lg border border-white/15 px-3 py-2 text-xs text-white bg-slate-900 focus:outline-none focus:border-cyan-300"
              >
                {filteredCountries.map((c) => (
                  <option key={c.code} value={c.code}>
                    {displayName('region', c.code, lang)} ({c.code}) — {displayName('language', c.langCode, lang)} · {ui.wave} {c.wave}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-[11px] text-slate-300">
              {displayName('region', country.code, lang)} ({country.code}) — {displayName('language', country.langCode, lang)} · {ui.wave} {country.wave}/3 · {COUNTRIES.length} / 192
            </div>
          </div>

          {!started && (
            <div className="px-4 py-3 bg-slate-950">
              <button
                onClick={startChat}
                className="w-full px-4 py-3 rounded-xl bg-cyan-300 hover:bg-cyan-200 text-slate-950 text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <Bot className="w-4 h-4" /> {ui.start}
              </button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-slate-950 max-h-80 min-h-48">
            {msgs.map((m, i) => (
              <div key={i} className={m.from === 'client' ? 'flex justify-end' : 'flex justify-start'}>
                <div
                  className={`max-w-[85%] whitespace-pre-line rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.from === 'client' ? 'bg-cyan-300/20 text-white' : 'bg-slate-900 border border-white/15 text-slate-100'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          {/* Ścieżki: telemedycyna anonimowa + licencje */}
          <div className="px-4 py-3 bg-slate-900 border-t border-white/10 flex flex-wrap gap-2">
            <button
              onClick={() => { setTeleOpen((v) => !v); setLicOpen(false); }}
              className="px-3 py-2 rounded-lg bg-cyan-300 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <HeartPulse className="w-3.5 h-3.5" /> {ui.teleBtn}
            </button>
            <button
              onClick={() => { setLicOpen((v) => !v); setTeleOpen(false); setMode('lic'); }}
              className="px-3 py-2 rounded-lg bg-slate-900/5 border border-cyan-300/40 text-cyan-100 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <FileSignature className="w-3.5 h-3.5" /> {ui.licBtn}
            </button>
            {anonId && <span className="px-3 py-2 rounded-lg bg-slate-900/5 text-cyan-100 text-xs font-bold">{anonId}</span>}
          </div>

          {teleOpen && (
            <div className="px-4 pb-4 bg-slate-900 space-y-3">
              <div className="rounded-xl border border-cyan-300/30 bg-slate-900 p-4 space-y-3 text-xs text-slate-100">
                <div className="font-bold text-cyan-200 inline-flex items-center gap-2">
                  <HeartPulse className="w-4 h-4" /> {ui.teleTitle}
                </div>
                <p>{ui.teleInfo}</p>
                {!anonId ? (
                  <>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={teleConsent}
                        onChange={(e) => setTeleConsent(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>{ui.teleConsent}</span>
                    </label>
                    <button
                      onClick={startTele}
                      disabled={!teleConsent}
                      className="px-4 py-2.5 rounded-lg bg-cyan-300 text-slate-950 font-bold disabled:opacity-40"
                    >
                      {ui.teleStart}
                    </button>
                  </>
                ) : (
                  <button onClick={endTele} className="px-4 py-2.5 rounded-lg bg-slate-900/5 border border-cyan-300/40 text-cyan-100 font-bold">
                    {ui.teleEnd}: {anonId}
                  </button>
                )}
                <div className="flex flex-wrap gap-2">
                  <a href="https://mtcorpo.github.io/Mmt/" target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded bg-cyan-300 text-slate-950 font-bold">MMT — mtcorpo.github.io/Mmt</a>
                  <a href="https://mtcorpo.github.io/MtcWork" target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded bg-slate-900/5 border border-cyan-300/40 text-cyan-100 font-bold">MTC Work &amp; Crew</a>
                </div>
              </div>
            </div>
          )}

          {licOpen && (
            <div className="px-4 pb-4 bg-slate-900 space-y-3">
              <div className="rounded-xl border border-cyan-300/30 bg-slate-900 p-4 space-y-4 text-xs text-slate-100">
                <div className="font-bold text-cyan-200 inline-flex items-center gap-2">
                  <FileSignature className="w-4 h-4" /> {ui.licTitle}
                </div>
                <p>{ui.licInfo}</p>

                <div className="space-y-2">
                  <div className="font-bold text-cyan-200 inline-flex items-center gap-1.5">
                    <Calculator className="w-3.5 h-3.5" /> {ui.licCalc}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={licFormatId}
                      onChange={(e) => setLicFormatId(e.target.value)}
                      className="flex-1 rounded-lg border border-white/15 px-3 py-2 bg-slate-900 focus:outline-none focus:border-cyan-300"
                    >
                      {LIC_FORMATS.map((f) => (
                        <option key={f.id} value={f.id}>{f.name[lang]}</option>
                      ))}
                    </select>
                    <select
                      value={licMarket}
                      onChange={(e) => setLicMarket(e.target.value as Market)}
                      className="rounded-lg border border-white/15 px-3 py-2 bg-slate-900 focus:outline-none focus:border-cyan-300"
                    >
                      <option value="pl">PL</option>
                      <option value="eu">EU</option>
                      <option value="premium">premium</option>
                    </select>
                    <button onClick={calcLicence} className="px-4 py-2 rounded-lg bg-cyan-300 text-slate-950 font-bold">
                      {ui.licCalc}
                    </button>
                  </div>
                  {licResult && <div className="rounded-lg bg-slate-900 border border-white/15 p-3 whitespace-pre-line">{licResult}</div>}
                </div>

                <div className="space-y-2">
                  <div className="font-bold text-cyan-200 inline-flex items-center gap-1.5">
                    <Languages className="w-3.5 h-3.5" /> {ui.licTranslate}
                  </div>
                  <textarea
                    value={transText}
                    onChange={(e) => setTransText(e.target.value)}
                    placeholder={LIC_TEMPLATE[lang]}
                    rows={3}
                    className="w-full rounded-lg border border-white/15 px-3 py-2 focus:outline-none focus:border-cyan-300"
                  />
                  <div className="flex flex-wrap gap-2 items-center">
                    <select
                      value={transTarget}
                      onChange={(e) => setTransTarget(e.target.value as Lang)}
                      className="rounded-lg border border-white/15 px-3 py-2 bg-slate-900 uppercase focus:outline-none focus:border-cyan-300"
                    >
                      {WAVE1.map((l) => (
                        <option key={l} value={l}>{l.toUpperCase()}</option>
                      ))}
                    </select>
                    <button onClick={prepareTranslation} className="px-4 py-2 rounded-lg bg-cyan-300 text-slate-950 font-bold">
                      {ui.licTranslate}
                    </button>
                    <a href={`mailto:${ADMIN.emailB2B}`} className="px-3 py-2 rounded-lg bg-slate-900/5 border border-cyan-300/40 text-cyan-100 font-bold">{ADMIN.emailB2B}</a>
                    <a href={`tel:+48${ADMIN.phone}`} className="px-3 py-2 rounded-lg bg-slate-900/5 border border-cyan-300/40 text-cyan-100 font-bold">{ADMIN.phoneLabel}</a>
                  </div>
                  {transOut && <div className="rounded-lg bg-slate-900 border border-white/15 p-3 whitespace-pre-line">{transOut}</div>}
                </div>

                <div className="space-y-1.5">
                  <div className="font-bold text-cyan-200">{ui.licSolutions}</div>
                  <ul className="list-disc pl-5 space-y-1">
                    {LIC_SOLUTIONS[lang].map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={send} className="p-3 border-t border-white/10 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={started ? ui.placeholder : ui.start}
              disabled={!started}
              className="flex-1 rounded-lg border border-white/15 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-300 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!started}
              className="px-4 py-2.5 rounded-lg bg-cyan-300 hover:bg-cyan-200 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <Send className="w-3.5 h-3.5" /> {ui.send}
            </button>
          </form>
          <div className="px-4 pb-3 text-[11px] text-slate-300">{ui.demo}</div>
        </div>
    </section>
  );
};
