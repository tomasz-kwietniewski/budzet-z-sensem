# Instrukcja dla asystenta AI (Claude Code, Codex, Gemini i inne)

Pracujesz nad „Budżetem z sensem”: budżet domowy z plików bankowych, liczony w całości w przeglądarce.
Użytkownik to zwykle osoba bez doświadczenia programistycznego, która chce dostosować narzędzie do siebie.
Odpowiadaj mu po polsku, prostymi słowami.

## Zasady, których nie wolno złamać

1. **Zero ruchu sieciowego.** Nie dodawaj bibliotek z CDN, analityki, czcionek z sieci ani `fetch`.
   Nie zmieniaj `Content-Security-Policy` w `index.html`. Dane użytkownika nie mogą opuścić komputera.
2. **Zero danych osobowych w repozytorium.** Prawdziwe wyciągi i `budzet-ustawienia.json` są w `.gitignore`.
   Próbki w `testy/probki/` tylko syntetyczne: fikcyjne osoby (Jan Kowalski, Anna Nowak), rachunki z samych zer.
3. **Bez kroku budowania i bez modułów ES.** Klasyczne `<script src>` w `index.html` (strona musi działać
   otwarta z dysku przez `file://`). Wszystko w przestrzeni nazw `BZS`.
4. **Logika bez DOM.** Pliki `js/` poza `js/ui/` nie mogą dotykać `document` - testy ładują je w Node.
5. **Kwoty w groszach** (liczby całkowite), daty jako tekst `RRRR-MM-DD`.
6. **Kolory**: bez zestawień czerwony/zielony/brązowy (część użytkowników to daltoniści). Paleta w `css/styl.css`:
   niebieski wpływy, bursztyn wydatki, róż odłożone. Kolor nigdy nie jest jedynym nośnikiem informacji.
7. **Teksty po polsku**, tylko krótki dywiz `-`, bez strzałek i wielokropków. Narzędzie pokazuje liczby,
   niczego nie rekomenduje (edukacja, nie doradztwo).

## Układ

- `index.html` - jedyna strona; kolejność `<script>` to kolejność ładowania (testy czytają ją stąd).
- `js/wejscie.js` (kodowanie, CSV, kwoty, daty), `js/xlsx.js` (czytnik XLSX), `js/operacja.js` (model).
- `js/banki/*.js` - parser na bank; `js/import.js` - rozpoznanie po treści (także pliku GUS); `js/format-wlasny.js` - kreator kolumn.
  Banki „z opisu” (PKO BP, ING, Millennium, Alior, BNP) czytają kolumny po nazwach przez `BZS.naglowek` (`js/operacja.js`);
  źródła formatów są w komentarzu na początku każdego pliku. Po pierwszym prawdziwym pliku klienta ustaw `sprawdzony: true`.
- `js/scalanie.js` - nakładające się pliki, identyfikatory; `dane/kategorie.js` - kategorie, grupy, części zen.
- `js/konta.js`, `js/uczenie.js`, `js/klasyfikacja.js` - role kont, reguły, klasyfikacja; `js/agregaty.js` - sumy i zen.
- `js/analizy.js` - odkładanie, lata, porównanie okresów, poduszka, salda; `js/powtarzalne.js` - płatności z automatu;
  `js/inflacja.js` + `dane/inflacja-gus.js` - ceny GUS; `js/reguly-wymiana.js` - eksport i import reguł.
- `js/ui/wykres.js` - wykres liniowy SVG (każda seria: kolor, znacznik, kreska i podpis przy linii).
- `js/przechowywanie.js` - folder i zapis ustawień; `js/demo.js` - dane przykładowe; `js/ui/*.js` - interfejs.
- `testy/` - `node --test "testy/*.test.js"`; `testy/zaladuj.js` ładuje logikę jak przeglądarka.

## Przepis: dodaj bank

1. Poproś użytkownika o „opis formatu” z kreatora (przycisk **Skopiuj opis formatu** - dane są tam już
   zastąpione losowymi znakami). Nigdy nie proś o prawdziwy wyciąg.
2. Zbuduj z niego syntetyczną próbkę `testy/probki/<bank>.csv` (fikcyjne dane, ten sam układ i kodowanie).
3. Dodaj `js/banki/<bank>.js` wzorem `js/banki/nest.js`: `BZS.banki.push({id, nazwa, sprawdzony, rozpoznaj, czytaj})`.
   `rozpoznaj` patrzy na treść (nagłówek), nie na nazwę pliku. `czytaj` zwraca `{konta, operacje, okresy}`.
4. Dopisz `<script src="js/banki/<bank>.js">` w `index.html` przed `js/import.js`.
5. Dodaj test w `testy/banki.test.js` (wzór dla formatu z opisu: `testy/banki-z-opisu.test.js`), dopisz próbkę
   do testu „rozpoznanie nie myli banków”, uruchom wszystkie testy, otwórz `index.html` i sprawdź import.

## Przepis: odśwież wbudowaną tabelę GUS

Pobierz ze stat.gov.pl „Miesięczne wskaźniki cen towarów i usług konsumpcyjnych od 1982 roku” (CSV) i wygeneruj
na nowo `dane/inflacja-gus.js` (wiersze „Grudzień poprzedniego roku = 100” od 2005 r., format jak w pliku).
Klient nie musi czekać na nową wersję: wystarczy, że wrzuci ten CSV do folderu budżetu.

## Przepis: dodaj widok (zakładkę)

1. Policz dane w nowym pliku logiki (bez DOM) i dodaj do niego test.
2. Dodaj `js/ui/widok-<nazwa>.js` z funkcją `BZS.ui.rysuj<Nazwa>()`, która wypełnia `#tresc` (wzór: `js/ui/widok-zen.js`).
3. Dopisz wpis w `BZS.WIDOKI` w `js/ui/aplikacja.js` i `<script>` w `index.html` przed `js/ui/aplikacja.js`.
4. Sprawdź w przeglądarce na danych przykładowych (przycisk na ekranie startowym), także na szerokości telefonu.
