# Budżet z sensem, etap 1 (fundament) - plan wykonania

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** działająca strona: import plików z mBanku, Pekao, Erste, Nest, ZEN, Revoluta (CSV/XLSX) i kreator
kolumn, kreator kont, klasyfikacja z uczeniem, lista „Do poprawy”, widoki „Miesiąc” i „Zen budżet”, tryb demo,
zapis ustawień w folderze klienta albo przez pobranie pliku.

**Architecture:** klasyczne skrypty w przestrzeni nazw `BZS` ładowane przez `index.html`; logika (import,
klasyfikacja, agregaty) bez DOM, testowana w Node przez załadowanie tych samych plików do kontekstu `vm`
w kolejności z `index.html`; interfejs w osobnych plikach `js/ui/`.

**Tech Stack:** HTML, CSS, JavaScript (ES2020, bez modułów i bibliotek), Node 24 `node --test` do testów.

**Spec:** `docs/superpowers/specs/2026-11-30-budzet-z-sensem-design.md`

## Global Constraints

- CSP z projektu (sekcja 2) w `index.html`; żadnych zapytań sieciowych, żadnych zewnętrznych plików.
- Skrypty klasyczne, kolejność z `index.html`; logika nie dotyka `document` (tylko `js/ui/`).
- Kwoty zawsze w groszach (liczby całkowite), daty jako tekst `RRRR-MM-DD`.
- Interfejs po polsku; tylko krótki dywiz, bez strzałek i wielokropków.
- Paleta: niebieski wpływy, bursztyn wydatki, róż odłożone, szary/błękit dodatkowe; bez czerwieni, zieleni, brązu.
- Próbki w `testy/probki/` wyłącznie syntetyczne (Jan Kowalski, Anna Nowak, rachunki z zer).
- Wzór logiki: `C:\Users\L857K\claude\budzet-domowy` (`parsery.py`, `parsery_inne.py`, `raport.scal_wg_pokrycia`,
  `klasyfikacja.py`, `dashboard.py` ZEN_DOMYSLNE) - tylko do czytania.

## Review Focus

- Ten sam przelew widziany z dwóch kont w imporcie: liczony raz (para), odłożone tylko po stronie codziennej.
- Dwa eksporty tego samego konta nakładające się okresem: operacje ze wspólnych dni tylko z nowszego pliku.
- Plik w Windows-1250 z polskimi znakami: opisy bez krzaków; plik UTF-8 z BOM tak samo.
- Nierozpoznany plik: kreator kolumn, a nie cichy błąd; zapisany opis formatu działa przy kolejnym pliku.
- Okres bez wpływów i miesiąc bez operacji: widoki bez dzielenia przez zero.

---

### Task 1: szkielet, ładowarka testów, kodowanie, CSV, XLSX
Files: `index.html`, `css/styl.css`, `js/rdzen.js`, `js/wejscie.js`, `js/xlsx.js`, `testy/zaladuj.js`,
`testy/wejscie.test.js`, `.gitattributes`.
- `BZS.dekoduj(bytes) -> string` (BOM UTF-8; UTF-8 `fatal`, inaczej `windows-1250`).
- `BZS.csv(text, sep?) -> string[][]` (cudzysłowy, `""`, nowe linie w polach; `sep` wykrywany z pierwszych linii).
- `BZS.czytajXlsx(bytes) -> Promise<Array<Array<string|number>>>` (Central Directory, stored i deflate-raw,
  sharedStrings, inlineStr, daty seryjne z formatem daty jako `RRRR-MM-DD`).
- `BZS.kwotaGr(text) -> number` (spacje, NBSP, przecinek/kropka, waluta na końcu), `BZS.data(text, wzorzec)`.
- Testy: polskie znaki w cp1250 i UTF-8 z BOM, CSV z cudzysłowem i średnikiem w polu, XLSX zbudowany
  w teście (stored i deflate) z liczbą, tekstem współdzielonym, inlineStr i datą.

### Task 2: parsery banków z `budzet-domowy` i rozpoznanie
Files: `js/banki/mbank.js`, `pekao.js`, `erste.js`, `nest.js`, `zen.js`, `revolut.js`, `js/import.js`,
`testy/probki/*` (syntetyczne), `testy/banki.test.js`.
- Każdy bank: `BZS.banki.push({id, nazwa, rozpoznaj(tekst, nazwaPliku) -> bool, czytaj(tekst, nazwaPliku) ->
  {konta: {nrb: nazwa}, operacje: Operacja[], okresy: {konto: [od, do]}}})`.
- `Operacja = {data, kwotaGr, waluta, opis, kontrahent, nrbKontrahenta, konto, kategoriaBanku, bank,
  nierozliczona}`; `konto` to NRB albo, gdy bank go nie podaje, `folder:<nazwa podfolderu>`.
- `BZS.importuj(pliki: {nazwa, sciezka, bytes}[], formaty) -> {pliki: [...], bledy: [...], nieznane: [...]}`;
  mBank „Historia rachunku” daje błąd z podpowiedzią o „Liście operacji”.
- Mapa kategorii Pekao jak `PEKAO_NA_MBANK`.

### Task 3: scalanie nakładających się plików i identyfikator operacji
Files: `js/scalanie.js`, `testy/scalanie.test.js`.
- `BZS.scal(pliki) -> Operacja[]` (nowszy plik - późniejszy koniec okresu, potem nazwa - wygrywa w swoim okresie
  per konto; identyczne operacje w jednym pliku zostają).
- `BZS.nadajId(operacje)` - `id` = skrót z konta, daty, kwoty, opisu i numeru kolejnego identycznego wiersza.

### Task 4: kreator formatu (dane)
Files: `js/format-wlasny.js`, `testy/format.test.js`.
- `BZS.formatZWierszy(wiersze) -> {naglowekIdx, kolumny}` (propozycja), `BZS.czytajWgFormatu(tekst, format)`.
- Format: `{nazwa, rozpoznanie: [nagłówki], sep, kolumny: {data, kwota | obciazenia+uznania, opis, kontrahent?,
  nrbKontrahenta?, kategoria?}, formatDaty, przecinekDziesietny}`; `BZS.anonimizuj(wiersze)`.

### Task 5: kategorie, konta, klasyfikacja, uczenie
Files: `dane/kategorie.js`, `js/konta.js`, `js/klasyfikacja.js`, `js/uczenie.js`, `testy/klasyfikacja.test.js`.
- Kategorie: lista mBanku w grupach (wzór `NADKATEGORIE`), część zen domyślna (wzór `ZEN_DOMYSLNE`),
  kategorie systemowe: „Przekazane partnerowi”, „Od partnera”, „Wynagrodzenie”, „Wynagrodzenie (z firmy)”, „Odsetki”.
- `BZS.wykryjKonta(operacje, ustawienia) -> [{konto, bank, liczba, propozycjaRoli}]`.
- `BZS.klasyfikuj(operacje, ustawienia) -> Operacja[]` z polami `typ` (przychod|wydatek|odlozone|przesuniecie|
  poza|sprawdz), `kategoria`, `czesc` (dla odłożonych), `powod`, `doPoprawy` (powód albo null); kolejność
  z projektu 5.4; role kont z 5.3; pensja z tytułu; duże wpływy od progu przy co najmniej 3 miesiącach danych;
  pary przelewów (do 5 dni, tolerancja 2 zł); zwroty (ta sama kwota i sprzedawca do 60 dni); słownik
  sprzedawców z operacji z kategorią banku (słowa 4+ liter, min. 3 trafienia, 80%); uczenie po NRB poza bramkami.
- `BZS.kluczReguly(op) -> {nrb} | {sprzedawca}`; `BZS.dodajRegule(ustawienia, op, kategoria)`.

### Task 6: agregaty i zen
Files: `js/agregaty.js`, `js/zen.js`, `testy/zen.test.js`.
- `BZS.miesiace(operacje) -> Map<RRRR-MM, {P, W, O, grupy, kategorie}>`, `BZS.pelneMiesiace`, mediana 12 m-cy.
- `BZS.zen(operacje, miesiace, ustawienia) -> {wplywy, dobr, baza, czesci: [{nazwa, kwota, proc, wzorzec,
  kategorie}], reszta, poza}` (logika jak w `budzet-domowy` szablon `sumyZen`; konto FWN: wydatek z tego konta
  pomniejsza jego wpłaty).

### Task 7: przechowywanie i demo
Files: `js/przechowywanie.js`, `js/demo.js`.
- Tryb folderu (`showDirectoryPicker`, uchwyt w IndexedDB, zapis `budzet-ustawienia.json`), tryb ręczny
  (`webkitdirectory`, przeciąganie, „Zapisz/Wczytaj ustawienia”). Ustawienia `{wersja: 1, konta, reguly,
  decyzje, formaty, kategorieWlasne, czesci, prog}`.
- `BZS.demo() -> {pliki}` - deterministyczne syntetyczne pliki (mBank i Erste, 14 miesięcy).

### Task 8: interfejs
Files: `js/ui/aplikacja.js`, `js/ui/start.js`, `js/ui/kreator-kont.js`, `js/ui/kreator-kolumn.js`,
`js/ui/do-poprawy.js`, `js/ui/widok-miesiac.js`, `js/ui/widok-zen.js`, `css/styl.css`.
- Start: wybór folderu / plików / demo; zakładki: Miesiąc, Zen budżet, Do poprawy (licznik), Ustawienia (konta,
  części kategorii, zapis). Zmiana kategorii w operacji pyta o zapamiętanie dla odbiorcy.

### Task 9: dokumentacja i weryfikacja
Files: `README.md`, `AGENTS.md`, `CLAUDE.md`.
- Weryfikacja w Ego: demo, folder z próbkami (tryb ręczny), zmiana kategorii i jej skutek w zen, szerokość 390 px,
  brak błędów w konsoli; sprawdzenie, czy `showDirectoryPicker` istnieje na `file://`.
