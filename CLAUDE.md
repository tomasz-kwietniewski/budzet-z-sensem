# Instrukcja dla asystenta AI (Claude Code, Codex, Gemini i inne)

Pracujesz nad „Budżetem z sensem”: budżet domowy z plików bankowych, liczony w całości w przeglądarce.
Użytkownik to zwykle osoba bez doświadczenia programistycznego, która chce dostosować narzędzie do siebie.
Odpowiadaj mu po polsku, prostymi słowami.

## Jak pracować z użytkownikiem

- Zanim zmienisz kod, powiedz w dwóch-trzech zdaniach, co zrobisz i które pliki zmienisz. Przy większej
  zmianie zapytaj, czy o to chodziło.
- Rób małe kroki. Po każdej zmianie uruchom testy (`node --test "testy/*.test.js"`) i podaj wynik.
- Powiedz, jak sprawdzić efekt: otworzyć `index.html` z dysku (dwuklik, bez serwera), kliknąć
  **Zobacz na przykładowych danych**, wejść w konkretną zakładkę. Gdy zmiana dotyczy plików banku,
  użytkownik sprawdza ją na swoim folderze budżetu.
- **Nigdy nie proś o prawdziwy wyciąg** ani o `budzet-ustawienia.json`. Do formatu banku wystarczy
  zanonimizowany opis (przepis niżej) albo sam wiersz z nazwami kolumn.
- Jeśli użytkownik nie ma Node.js (20+, nodejs.org), testów nie uruchomisz: powiedz to i poproś o sprawdzenie
  w przeglądarce. Do samego używania narzędzia Node nie jest potrzebny.
- Przypomnij, że zmiany ma tylko jego kopia: od teraz otwiera `index.html` ze swojego folderu, nie stronę budzet.finansezsensem.pl.
  W paczce ZIP kod leży w folderze `program`, a użytkownik otwiera go plikiem `Zacznij tutaj.html` obok (ten tylko przekierowuje).

## Zasady, których nie wolno złamać

1. **Zero ruchu sieciowego.** Nie dodawaj bibliotek z CDN, analityki, czcionek z sieci ani `fetch`.
   Nie zmieniaj `Content-Security-Policy` w `index.html`. Dane użytkownika nie mogą opuścić komputera.
   Zwykły link otwierany w nowej karcie (np. do strony GUS) jest w porządku.
2. **Zero danych osobowych w repozytorium.** Prawdziwe wyciągi i `budzet-ustawienia.json` są w `.gitignore`.
   Próbki w `testy/probki/` tylko syntetyczne: fikcyjne osoby (Jan Kowalski, Anna Nowak), rachunki z samych zer.
3. **Bez kroku budowania i bez modułów ES.** Klasyczne `<script src>` w `index.html` (strona musi działać
   otwarta z dysku przez `file://`). Wszystko w przestrzeni nazw `BZS`.
4. **Logika bez DOM.** Pliki `js/` poza `js/ui/` nie mogą dotykać `document` - testy ładują je w Node.
5. **Kwoty w groszach** (liczby całkowite), daty jako tekst `RRRR-MM-DD`.
6. **Kolory i marka**: wygląd w barwach Finanse z sensem (paleta „len i miedź”, fonty Bricolage Grotesque i Archivo
   z folderu `fonts/`, licencja SIL OFL obok). Zieleń marki tylko na przyciskach, linkach i nagłówkach. Dane na wykresach:
   bez zestawień czerwony/zielony/brązowy (część użytkowników to daltoniści): niebieski wpływy, bursztyn wydatki,
   róż odłożone. Kolor nigdy nie jest jedynym nośnikiem informacji. Tekst co najmniej 4,5:1 do tła (WCAG AA).
7. **Teksty po polsku**, tylko krótki dywiz `-`, bez strzałek i wielokropków. Narzędzie pokazuje liczby,
   niczego nie rekomenduje (edukacja, nie doradztwo).

## Układ

- `index.html` - jedyna strona; kolejność `<script>` to kolejność ładowania (testy czytają ją stąd).
  Każdy plik ma dopisek `?v=<wersja>` (np. `js/rdzen.js?v=1.3.1`), żeby przeglądarka nie łączyła nowych plików
  ze starymi z pamięci podręcznej. Nowy plik dopisz z tym samym dopiskiem; przy wydaniu podbij `BZS.WERSJA`
  w `js/rdzen.js` i wszystkie `?v=` naraz.
- `js/wejscie.js` (kodowanie, CSV, kwoty, daty), `js/xlsx.js` (czytnik XLSX), `js/operacja.js` (model).
- `js/banki/*.js` - parser na bank; `js/import.js` - rozpoznanie po treści (także pliku GUS); `js/format-wlasny.js` - kreator kolumn.
  Banki „z opisu” (PKO BP, ING, Millennium, Alior, BNP) czytają kolumny po nazwach przez `BZS.naglowek` (`js/operacja.js`);
  źródła formatów są w komentarzu na początku każdego pliku. Po pierwszym prawdziwym pliku klienta ustaw `sprawdzony: true`.
- `js/scalanie.js` - nakładające się pliki, identyfikatory; `dane/kategorie.js` - kategorie, grupy, części zen, wzorzec.
- `js/konta.js`, `js/uczenie.js`, `js/klasyfikacja.js` - role kont, reguły, klasyfikacja; `js/agregaty.js` - sumy i zen.
- `js/analizy.js` - odkładanie, lata, porównanie okresów, poduszka, salda; `js/powtarzalne.js` - płatności z automatu;
  `js/inflacja.js` + `dane/inflacja-gus.js` - ceny GUS; `js/reguly-wymiana.js` - eksport i import reguł.
- `js/ui/motyw.js` - wygląd jasny/ciemny (ładowany w `<head>`; ustawia `data-motyw` na `<html>`, kolory w `css/styl.css`).
- `js/ui/wykres.js` - wykres liniowy SVG (każda seria: kolor, znacznik, kreska i podpis przy linii).
- `js/przechowywanie.js` - folder i zapis ustawień (pliki z banku tylko z podfolderu `wyciagi`); `js/demo.js` - dane
  przykładowe; `js/ui/*.js` - interfejs.
- `narzedzia/` - skrypty Node do utrzymania (odświeżenie tabeli GUS, budowa paczki ZIP); `paczka/` - plik startowy ZIP-a.
- `testy/` - `node --test "testy/*.test.js"`; `testy/zaladuj.js` ładuje logikę jak przeglądarka.

## Przepis: dodaj bank

1. Poproś użytkownika, żeby wrzucił plik do `wyciagi`, otworzył zakładkę **Konta i ustawienia** i przy
   nierozpoznanym pliku kliknął **Skopiuj opis formatu (zanonimizowany)**: nagłówek zostaje, w pozostałych
   wierszach litery i cyfry są losowe. Jeśli plik się wczytuje, ale źle, poproś tylko o wiersz z nazwami kolumn.
2. Zbuduj z tego syntetyczną próbkę `testy/probki/<bank>.csv` (fikcyjne dane, ten sam układ i kodowanie).
3. Dodaj `js/banki/<bank>.js` wzorem `js/banki/nest.js` (bank z numerem rachunku w pliku) albo `js/banki/pko.js`
   (kolumny po nazwach, konto z podfolderu): `BZS.banki.push({id, nazwa, sprawdzony, rozpoznaj, czytaj})`.
   `rozpoznaj` patrzy na treść (nagłówek), nie na nazwę pliku. `czytaj` zwraca `{konta, operacje, okresy}`.
4. Dopisz `<script src="js/banki/<bank>.js?v=<wersja>">` w `index.html` przed `js/import.js`.
5. Dodaj test (wzór: `testy/banki.test.js` albo `testy/banki-z-opisu.test.js`) i dopisz próbkę do testu
   „rozpoznanie nie myli banków” w `testy/banki-z-opisu.test.js`. Uruchom wszystkie testy.
6. Poproś użytkownika, żeby otworzył swój folder budżetu i sprawdził w zakładce **Miesiąc**, czy kwoty się zgadzają.

## Przepis: dodaj kategorię

Użytkownik sam dodaje własne kategorie w aplikacji (okno wyboru kategorii i sekcja „Własne kategorie” w ustawieniach);
trafiają do `ustawienia.kategorieWlasne` jako `{nazwa: grupa}`, a grupa „Przychody” oznacza kategorię wpływów
(`BZS.dodajKategorie`, `BZS.czyPrzychod` w `dane/kategorie.js`). Kategorię wbudowaną klient przenosi do innej grupy
w ustawieniach (`ustawienia.grupyKategorii`, `BZS.przeniesKategorie`). Zmieniając nazwę grupy w `BZS.GRUPY`, dopisz
starą nazwę do `BZS.STARE_GRUPY`, inaczej własne kategorie klientów z tej grupy trafią do „Bez kategorii i inne”. Kod zmieniaj tylko dla kategorii wbudowanej dla
wszystkich: `BZS.GRUPY` (wydatki) albo `BZS.PRZYCHODY` (wpływy) w `dane/kategorie.js`. Nowa kategoria wydatku trafia
domyślnie do części „Stałe zobowiązania”; inną część ustaw w `BZS.CZESC_DOMYSLNA` (tamże).

## Przepis: zmień wzorzec podziału budżetu (wewnętrznie „zen”)

Wzorzec to `BZS.WZORZEC` w `dane/kategorie.js` (kolejność jak `BZS.CZESCI`, suma 100). Zaktualizuj też opisy
z liczbami 60/20/10/10 w `js/ui/widok-zen.js` i w `README.md`. Stare nazwy części z zapisanych ustawień
mapuje `BZS.STARE_CZESCI` (przy wczytaniu w `js/przechowywanie.js`).

## Przepis: odśwież wbudowaną tabelę GUS

1. Użytkownik pobiera ze strony GUS (adres w `BZS.ADRES_GUS` w `js/inflacja.js`) plik **Tablica w formacie CSV**.
2. Uruchom `node narzedzia/gus-do-js.js <ścieżka do pliku>`. Skrypt sprawdzi plik i zapisze na nowo
   `dane/inflacja-gus.js` (wiersze „Grudzień poprzedniego roku = 100” od 2005 r. i `BZS.GUS_OSTATNI`).
3. Uruchom testy.

Użytkownik nie musi czekać na nową wersję: w zakładce **Inflacja** wczyta ten sam plik przyciskiem
**Wczytaj plik GUS (CSV)** (zapis w `ustawienia.inflacja`) albo wrzuci go do podfolderu `wyciagi`.
Zakładka sama podpowiada, gdy GUS ma już nowsze dane (`BZS.oczekiwanyGus`).

## Przepis: dodaj widok (zakładkę)

1. Policz dane w nowym pliku logiki (bez DOM) i dodaj do niego test.
2. Dodaj `js/ui/widok-<nazwa>.js` z funkcją `BZS.ui.rysuj<Nazwa>()`, która wypełnia `#tresc` (wzór: `js/ui/widok-zen.js`;
   z wykresem: `js/ui/widok-trend.js`).
3. Dopisz wpis w `BZS.WIDOKI` w `js/ui/aplikacja.js` i `<script>` w `index.html` przed `js/ui/aplikacja.js`.
   Plik logiki dopisz w `index.html` przed plikami `js/ui/`.
4. Sprawdź w przeglądarce na danych przykładowych (przycisk na ekranie startowym), także na szerokości telefonu.

## Przepis: wydanie

1. Podbij `BZS.WERSJA` i `?v=` (opis wyżej), uruchom testy, scal do `main`.
2. Na aktualnym `main`: `node narzedzia/zbuduj-zip.js`. Plik musi się nazywać `budzet-z-sensem.zip`: na ten stały adres
   (`BZS.ADRES_ZIP`) prowadzi przycisk „Pobierz na komputer”.
3. `gh release create v<wersja> budzet-z-sensem.zip --latest --title "Budżet z sensem <wersja>" --notes "..."`.
4. Sprawdź, że `gh api repos/{owner}/{repo}/releases/latest --jq .tag_name` podaje nową wersję. Wydanie zostawione jako
   szkic (draft) wygląda na gotowe, a użytkownicy dalej pobierają poprzednie (tak było z 1.3.2).
