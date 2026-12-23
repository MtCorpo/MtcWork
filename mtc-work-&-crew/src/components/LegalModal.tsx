import React from 'react';
import { X } from 'lucide-react';

interface LegalModalProps {
  type: 'TERMS' | 'PRIVACY' | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ type, onClose }) => {
  if (!type) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-md w-full max-h-[85vh] overflow-y-auto p-4 space-y-3 text-xs text-slate-700 dark:text-slate-200 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2.5">
          <h3 id="legal-modal-title" className="font-extrabold text-sm text-slate-900 dark:text-white">
            {type === 'TERMS'
              ? 'Regulamin (DSA) — MTC Work'
              : 'Polityka Prywatności i Cookies — MTC Work'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij okno"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {type === 'TERMS' ? (
          <div className="space-y-2.5 leading-relaxed text-[11.5px]">
            <h4 className="font-extrabold text-slate-900 dark:text-white text-xs">
              REGULAMIN SERWISU OGŁOSZENIOWEGO MTC WORK
            </h4>

            <div className="space-y-1">
              <p className="font-extrabold text-slate-900 dark:text-white">
                &sect; 1. Postanowienia ogólne — brak biur pracy i agencji
              </p>
              <p>
                1. Właścicielem i administratorem technicznym aplikacji internetowej MTC Work (dalej:
                &bdquo;Serwis&rdquo;) jest osoba fizyczna: Daniel Leśniak, tel.: 667 040 109, e-mail:
                mtcgrupa@hotmail.com (dalej: &bdquo;Administrator&rdquo;).
              </p>
              <p>
                2. Serwis działa cyfrowo na całym świecie jako bezpośrednia platforma drobnych zleceń
                oraz krótkich zmian na czas określony (jednorazowo — np. pomalowanie płotu lub
                posprzątanie piwnicy, zmiana 8 godzin, zmiana nocna albo pomoc raz w tygodniu).
              </p>
              <p>
                3. Administrator nie jest biurem pracy ani agencją zatrudnienia, nie pośredniczy w
                masowych wyjazdach do fabryk i nie zawiera umów o pracę. Wszystkie relacje oparte są
                na prostym regulaminie systemowym zleceniowym bezpośrednio między zleceniodawcą a
                wykonawcą.
              </p>
            </div>

            <div className="space-y-1">
              <p className="font-extrabold text-slate-900 dark:text-white">
                &sect; 2. Zasady zleceń, odrzucenie agencji i czat/wideo na żywo
              </p>
              <p>
                1. Zabrania się publikowania ofert agencji pracy, biur pośrednictwa, wyjazdów
                zarobkowych za granicę oraz wielotygodniowych prac fabrycznych i taśmowych. Takie
                ogłoszenia są automatycznie odrzucane przez system.
              </p>
              <p>
                2. Dozwolone są wyłącznie konkretne, uczciwe zadania na czas określony: jednorazowe,
                8-godzinne, zmiana nocna lub powtarzalne np. raz w tygodniu. Zlecający i wykonawca
                ustalają zakres, czas i kwotę bezpośrednio przez czat tekstowy lub rozmowę wideo na
                żywo.
              </p>
              <p>
                3. W przypadku zastępstwa osoba zlecająca potwierdza posiadanie zgody na powierzenie
                krótkiej zmiany innej osobie oraz zapewnienie bezpiecznych warunków (BHP).
              </p>
              <p>
                4. Rozmowy czat i wideo na żywo służą wyłącznie do uzgodnienia szczegółów zlecenia.
                Zabrania się ich nagrywania bez zgody drugiej strony oraz publikowania treści
                niezgodnych z prawem.
              </p>
            </div>

            <div className="space-y-1">
              <p className="font-extrabold text-slate-900 dark:text-white">
                &sect; 3. Wyłączenie odpowiedzialności Administratora
              </p>
              <p>
                1. Administrator udostępnia jedynie infrastrukturę teleinformatyczną (hosting ogłoszeń)
                i nie weryfikuje uprzednio tożsamości Użytkowników, ich kwalifikacji, stanu zdrowia,
                badań lekarskich ani wypłacalności.
              </p>
              <p>
                2. Administrator nie ponosi odpowiedzialności za treść ogłoszeń, przebieg i
                bezpieczeństwo (w tym BHP) wykonywanych zleceń ani rozliczenia finansowe, podatkowe i
                ubezpieczeniowe (ZUS/US) pomiędzy Użytkownikami.
              </p>
              <p>
                3. Wszelkie spory wynikające z realizacji zleceń rozstrzygane są wyłącznie pomiędzy
                zainteresowanymi Użytkownikami.
              </p>
            </div>

            <div className="space-y-1">
              <p className="font-extrabold text-slate-900 dark:text-white">
                &sect; 4. Zgłaszanie nielegalnych treści (Zgodność z DSA)
              </p>
              <p>
                1. Zgodnie z unijnym Aktem o usługach cyfrowych (DSA), każdy Użytkownik ma prawo
                zgłosić ogłoszenie niezgodne z prawem lub Regulaminem.
              </p>
              <p>
                2. Zgłoszenia przyjmowane są pod adresem e-mail: mtcgrupa@hotmail.com oraz
                telefonicznie: 667 040 109.
              </p>
              <p>
                3. Po potwierdzeniu naruszenia Administrator niezwłocznie usuwa ogłoszenie i może
                zablokować konto lub dostęp Użytkownika.
              </p>
            </div>

            <div className="space-y-1">
              <p className="font-extrabold text-slate-900 dark:text-white">
                &sect; 5. Dobrowolne darowizny na rzecz twórcy
              </p>
              <p>1. Korzystanie ze wszystkich funkcji Serwisu jest w 100% bezpłatne.</p>
              <p>
                2. Użytkownik może dobrowolnie przekazać darowiznę pieniężną (datek) na cele
                osobiste twórcy Serwisu (Daniela Leśniaka) za pośrednictwem przelewu na telefon BLIK
                lub (po uruchomieniu usługi) wiadomości SMS Premium.
              </p>
              <p>
                3. Wpłata stanowi dobrowolną darowiznę w rozumieniu art. 888 Kodeksu cywilnego, bez
                świadczenia wzajemnego, i nie wpływa na widoczność ogłoszeń.
              </p>
              <p>
                4. Jedna bramka ewidencyjna MTC OS pełni funkcję wyłącznie rejestracyjną
                (niepowierniczą) — odnotowuje liczbę oraz kwotę operacji i przygotowuje miesięczne
                zestawienia do weryfikacji przez osoby fizyczne.
              </p>
            </div>

            <div className="space-y-1">
              <p className="font-extrabold text-slate-900 dark:text-white">
                &sect; 6. Mapy lokalizacyjne i bez-emisyjna technologia
              </p>
              <p>
                Funkcja mapy wykorzystuje Google Maps Platform i podlega{' '}
                <a
                  href="https://maps.google.com/help/terms_maps/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0284c7] underline"
                >
                  Google Maps End User Additional Terms of Service
                </a>
                . System stosuje pamięć podręczną (cache), minimalizację przesyłu danych oraz tryb
                ciemny OLED w celu ograniczania zużycia energii.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5 leading-relaxed text-[11.5px]">
            <h4 className="font-extrabold text-slate-900 dark:text-white text-xs">
              POLITYKA PRYWATNOŚCI I COOKIES MTC WORK
            </h4>

            <div className="space-y-1">
              <p className="font-extrabold text-slate-900 dark:text-white">
                1. Administrator Danych Osobowych
              </p>
              <p>
                Administratorem danych osobowych przetwarzanych w związku z funkcjonowaniem Serwisu
                MTC Work jest Daniel Leśniak, kontakt: mtcgrupa@hotmail.com, tel. 667 040 109.
              </p>
            </div>

            <div className="space-y-1">
              <p className="font-extrabold text-slate-900 dark:text-white">
                2. Zakres i cel przetwarzania danych
              </p>
              <p>
                - Dane z profilu i ogłoszeń (np. imię/pseudonim, numer telefonu, treść zlecenia,
                miasto) &ndash; przetwarzane w celu publikacji ogłoszenia i umożliwienia kontaktu
                między użytkownikami (art. 6 ust. 1 lit. a i b RODO).
              </p>
              <p>
                - Dane lokalizacyjne (GPS) &ndash; pobierane wyłącznie za zgodą użytkownika z
                przeglądarki w celu sortowania ogłoszeń według odległości. Lokalizacja nie jest
                trwale udostępniana osobom trzecim.
              </p>
              <p>
                - Dane dotyczące darowizn &ndash; podstawowe dane transakcyjne (data, kwota,
                zanonimizowany identyfikator wpłaty) przetwarzane wyłącznie w celu wypełnienia
                obowiązków podatkowych i kontroli limitów darowizn (art. 6 ust. 1 lit. c RODO).
              </p>
            </div>

            <div className="space-y-1">
              <p className="font-extrabold text-slate-900 dark:text-white">
                3. Prawa użytkownika i okres przechowywania
              </p>
              <p>
                Dane ogłoszenia przechowywane są do momentu jego usunięcia przez użytkownika
                (zatwierdzenia zakończenia zlecenia). Każdemu użytkownikowi przysługuje prawo dostępu
                do swoich danych, ich sprostowania, usunięcia (&bdquo;prawo do bycia
                zapomnianym&rdquo;) oraz cofnięcia zgody w dowolnym momencie poprzez kontakt na
                mtcgrupa@hotmail.com.
              </p>
            </div>

            <div className="space-y-1">
              <p className="font-extrabold text-slate-900 dark:text-white">
                4. Pliki Cookies i pamięć lokalna (LocalStorage)
              </p>
              <p>
                Serwis wykorzystuje niezbędne pliki cookies oraz pamięć lokalną przeglądarki
                (LocalStorage) w celu zapamiętania ustawień profilu użytkownika, wybranych filtrów
                wyszukiwania, powiadomień o nowych zleceniach oraz poprawnego działania mapy.
                Użytkownik może w każdej chwili wyczyścić te dane w ustawieniach swojej przeglądarki.
              </p>
            </div>

            <div className="space-y-1">
              <p className="font-extrabold text-slate-900 dark:text-white">
                5. Google Maps Platform i ochrona prywatności
              </p>
              <p>
                Wyświetlanie interaktywnej mapy podlega także{' '}
                <a
                  href="https://policies.google.com/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0284c7] underline"
                >
                  Polityce Prywatności Google
                </a>
                . Współrzędne GPS użytkownika są odczytywane wyłącznie po kliknięciu przycisku
                lokalizacji w przeglądarce i nie są trwale zapisywane na serwerze.
              </p>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full bg-slate-900 dark:bg-sky-600 hover:bg-slate-800 dark:hover:bg-sky-500 text-white font-bold py-2.5 rounded-xl text-xs transition cursor-pointer"
        >
          Zamknij
        </button>
      </div>
    </div>
  );
};
