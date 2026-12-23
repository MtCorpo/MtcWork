# MTC WORK & CREW — Globalna Platforma Pracy (GitHub Ready)

Nowoczesna, wielojęzyczna (`PL / EN / DE / NL / SE / NO`) platforma ogłoszeń pracy lokalnej, zagranicznej (`DE`, `NL`, `SE`, `NO`), izolowanego modułu `PUP` (16 województw / 2 479 gmin) oraz centralnej ewidencji niepowierniczej `MTC OS`.

## Konfiguracja zmiennych środowiskowych (`.env`)

Skopiuj `.env.example` do `.env` i uzupełnij własne klucze (nie commituj pliku `.env` do GitHuba):

```bash
cp .env.example .env
```

- `VITE_GOOGLE_MAPS_API_KEY` — klucz JavaScript API Google Maps Platform (wymagany do renderowania mapy; zalecane ograniczenie po domenie HTTP referrer).
- `GOOGLE_MAPS_API_KEY` — *(opcjonalnie)* serwerowy klucz Google Geocoding API dla dodatkowego geokodowania miast zagranicznych (wyniki buforowane maksymalnie 29 dni po stronie serwera).
- `FB_PAGE_ACCESS_TOKEN` / `FB_PAGE_ID` — *(opcjonalnie)* token Meta Graph API do automatycznej publikacji ofert na stronie `MTCwork`.

## Uruchomienie i wdrożenie

```bash
npm install
npm run build
npm start
```

Serwer Express uruchamia się domyślnie na porcie `3000` (`PORT=3000`) i udostępnia:
- `/api/abroad/*` — oferty zagraniczne (`DE`, `NL`, `SE`, `NO`) z harmonogramem 07:00 CET/CEST i współrzędnymi.
- `/api/pup/*` — izolowany moduł urzędów pracy (`PL`).
- `/api/chat/*` — czat i negocjacje w czasie rzeczywistym (SSE + Firestore).
- `/api/mtcos/ledger*` — jednolita, niepowiernicza bramka ewidencyjna MTC OS (zestawienia miesięczne + eksport CSV).

## Zgodność prawna i bez-emisyjna architektura

- **DSA / RODO**: przejrzysty regulamin, zgoda na lokalizację GPS wyłącznie na żądanie użytkownika, brak przechowywania cudzych środków w bramce `MTC OS`.
- **Zero-Emission Engineering**: lokalne buforowanie zewnętrznych źródeł (cache), brak ciężkich skryptów śledzących, tryb ciemny OLED oraz lekkie moduły produkcyjne.
- **Google Maps Platform**: używa wyłącznie oficjalnego `@vis.gl/react-google-maps` i `AdvancedMarker`. Zgodnie z wymogami licencyjnymi pamięć podręczna współrzędnych geokodowanych wygasa przed upływem 30 dni.
