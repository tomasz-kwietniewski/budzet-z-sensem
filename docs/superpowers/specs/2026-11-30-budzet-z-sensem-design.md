# Budżet z sensem - projekt

Stan: zatwierdzony przez Tomasza Kwietniewskiego 30.11.2026.

## 1. Po co

Tomasz prowadzi „Finanse z sensem” (finansezsensem.pl): konsultacje z finansów osobistych, w tym budżet
domowy według modelu 60/10/10/10/10. Klienci dostają materiał z kalkulatorem, do którego liczby wpisują
ręcznie. Tomasz ma dla siebie narzędzie (`C:\Users\L857K\claude\budzet-domowy`, Python), które liczy to
z wyciągów bankowych. „Budżet z sensem” to uniwersalna wersja dla klientów:

- działa na plikach z banku, które klient pobiera sam; dane nie opuszczają jego komputera, nie trzeba
  ich nikomu przekazywać (także Tomaszowi),
- bez abonamentu, bez zależności od usług zewnętrznych, bez instalacji,
- **na stałe**: klient co miesiąc dorzuca nowe pliki, narzędzie pamięta jego konta, reguły i historię,
- klient uczy narzędzie własnych reguł („to jest X” zapamiętane dla sprzedawcy albo odbiorcy) i może
  je wyeksportować bez transakcji (np. żeby doradca pomógł z regułami bez wglądu w wyciągi),
- kod otwarty: klient może go rozwijać sam albo ze swoim asystentem AI; Tomasz nie bierze na siebie
  utrzymania ani wsparcia.

**Sukces:** klient bez zacięcia technicznego, z kontem w jednym z popularnych banków, w kwadrans od
pobrania widzi swój podział wpływu wobec wzorca i wraca co miesiąc. **Porażka mimo działającego kodu:**
liczby, którym nie da się ufać (podwójnie liczone przelewy własne, blokady, odrzucone operacje), albo
pierwszy krok, na którym klient się poddaje.

**Poza zakresem:** doradztwo i rekomendacje (rama serwisu: edukacja, nie doradztwo; narzędzie pokazuje
liczby, niczego nie poleca), synchronizacja z bankiem przez API, wersja wieloosobowa, aplikacja mobilna.

## 2. Ograniczenia

- **Wyłącznie przeglądarka, bez instalacji i bez kroku budowania.** Pliki `index.html` i JS/CSS bez
  kroku budowania. Skrypty klasyczne (`<script src>`), nie moduły ES (żeby ta sama strona działała także
  otwarta z dysku przez `file://`). Zero bibliotek zewnętrznych, zero CDN.
- **Żadnego ruchu sieciowego.** `<meta http-equiv="Content-Security-Policy">` z `default-src 'self';
  connect-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; form-action 'none';
  object-src 'none'; base-uri 'none'` - przeglądarka sama blokuje każdą próbę wysyłki danych, formularzy
  i pobierania zasobów z sieci, a pozwala na lokalne style pasków wykresów. Jedyny wyjątek: zwykłe linki
  (np. do finansezsensem.pl) otwierane kliknięciem.
- **Przeglądarki i sposób uruchomienia:** pełny zapis do folderu klienta (`showDirectoryPicker`) działa
  w Chrome i Edge przez stronę na GitHub Pages (`https://`, nadal 100% lokalnie dzięki CSP). Otwarcie tej
  samej strony z dysku (`file://`) oraz w Firefoksie i Safari działa w trybie odczytu folderu i zapisu
  ustawień przez pobranie pliku (patrz 5.1).
- **Język:** interfejs po polsku. W tekstach tylko krótki dywiz, bez strzałek i wielokropków.
- **Kolory:** paleta z dashboardu Tomasza (niebieski wpływy, bursztyn wydatki, róż odłożone, szary/niebieski
  dodatkowe), bez zestawień czerwony/zielony/brązowy; kolor nigdy jedynym nośnikiem informacji. Motyw
  jasny i ciemny.
- **Dane osobowe:** w repozytorium tylko syntetyczne próbki (fikcyjne osoby, rachunki z samych zer).
- **Szerokość telefonu:** układ działa od 360 px bez poziomego przewijania (oglądanie wyników).

## 3. Podejścia (wybrane przez Tomasza: A)

- **A. Strona w folderze, otwierana z dysku** - wybrane. Zero instalacji, Windows i Mac, ta sama strona może
  stać na GitHub Pages, asystent AI zmienia małe pliki. Koszt: przepisanie parserów i klasyfikacji
  z Pythona na JS.
- B. Obecny kod Pythona u klienta (ewentualnie z Pythonem „embeddable” w folderze i plikiem `.bat`) -
  odrzucone: ostrzeżenie SmartScreen przy pobranym `.bat`, osobna ścieżka na Maca, blokady na komputerach
  służbowych, aktualizacje Pythona.
- C. Program instalowany (`.exe`) - odrzucone: podpis kodu i budowanie na dwa systemy to stałe utrzymanie.

## 4. Decyzje Tomasza (30.11.2026)

- Nazwa: **Budżet z sensem**.
- Wariant A.
- Narzędzie na stałe (comiesięczne dorzucanie plików), nie jednorazowy obraz.
- Rozwija je klient (ze swoim AI); Tomasz nie utrzymuje.
- Widoki (sekcja 6): wszystkie 7 zaproponowanych plus inflacja i porównanie z zen budżetem.
- Wzorzec 60/10/10/10/10 jest w narzędziu, z jednym zdaniem opisu i linkiem do finansezsensem.pl. Nazwy
  części z anonimowego klocka materiału: Stałe zobowiązania 60%, Emerytura 10%, Wydatki nieregularne 10%,
  Cele długoterminowe 10%, Zachcianki 10%; dobroczynność osobno, „z wierzchu”, przed podziałem.
- Abonamenty: decyduje użytkownik; domyślnie rozrywka (streaming, muzyka, gry) to zachcianki, rachunki
  (telefon, internet) to stałe zobowiązania; pokazywać koszt roczny.
- Widok zen budżetu najpierw zrobiony i sprawdzony w dashboardzie Tomasza (wdrożony 30.11, `budzet-domowy`
  main 9853b45) - jego logika jest wzorem dla tego projektu.

## 5. Jak to działa

### 5.1 Folder danych klienta i zapis

Klient trzyma wszystko w jednym folderze, np. `Mój budżet/`:
```
Mój budżet/
  wyciagi/              pliki z banków, tak jak je pobrał (CSV, XLSX), dowolne podfoldery
  budzet-ustawienia.json  konta, reguły, przypisania, decyzje z listy „Do poprawy”
```
- **Chrome/Edge (GitHub Pages, https):** przycisk „Wybierz folder budżetu” (`showDirectoryPicker`, tryb
  `readwrite`). Uchwyt zapamiętany w IndexedDB; przy kolejnym otwarciu jeden klik „Wznów” (przeglądarka
  pyta o zgodę). Narzędzie czyta wszystkie pliki z `wyciagi/` i zapisuje `budzet-ustawienia.json` po każdej
  zmianie. To najwygodniejsza droga dla klienta bez zacięcia technicznego (bez pobierania i rozpakowywania
  ZIP-a, z gwarancją braku wysyłki danych przez CSP).
- **Otwarcie z dysku (`file://`) oraz Firefox/Safari:** przeglądarki nie udostępniają `showDirectoryPicker`
  ani trwałego IndexedDB na `file://`, więc w tym trybie działa wybór folderu do odczytu (`<input type="file"
  webkitdirectory>`) albo przeciągnięcie plików; ustawienia zapisywane są przyciskiem „Zapisz ustawienia”
  (pobranie pliku `budzet-ustawienia.json`) i wczytywane przyciskiem „Wczytaj ustawienia” (albo automatycznie
  z wybranego folderu przy odczycie). Narzędzie wyraźnie przypomina o zapisie, gdy są niezapisane zmiany.
- Transakcji nie przechowujemy poza plikami banku: przy każdym otwarciu parsujemy `wyciagi/` od nowa
  (kilka lat wyciągów to kilka MB - sekundy). Plik ustawień (z polem wersji schematu, np. `wersja: 1`)
  jest jedynym stanem narzędzia.
- **Tryb demo na starcie:** na ekranie powitalnym przycisk „Zobacz na przykładowych danych” ładuje
  syntetyczny zestaw danych, żeby klient od razu zobaczył efekt przed logowaniem do banku.
- **Eksport reguł dla doradcy:** „Eksportuj reguły” zapisuje `budzet-reguly.json` (tylko reguły
  i przypisania kategorii, bez kwot, dat, numerów rachunków własnych i opisów transakcji). Ponieważ reguły
  mogą zawierać NRB albo nazwy odbiorców prywatnych, przed zapisem narzędzie pokazuje podgląd listy reguł
  z opcją pominięcia reguł po NRB i odhaczenia pojedynczych pozycji. „Importuj reguły” dokłada je
  (konflikt: wygrywa reguła klienta, pokazana lista różnic).

### 5.2 Import

- **Rozpoznanie formatu** po zawartości (nagłówek, układ pierwszych wierszy), nie po nazwie pliku.
  Kodowanie: UTF-8 (z BOM i bez) albo Windows-1250 (`TextDecoder`), wykrywane automatycznie. Separator
  `;` lub `,` wykrywany. XLSX czytany własnym, małym czytnikiem: odczyt wpisów ZIP z Central Directory
  na końcu pliku (obsługa `deflate-raw` przez `DecompressionStream` oraz wpisów nieskompresowanych),
  komórki `sharedStrings.xml` oraz `inlineStr`, daty seryjne Excela przez `styles.xml`.
- **Banki w pierwszej wersji** (opisy formatów: pamięć projektu Tomasza i parsery `budzet-domowy`):
  mBank „Lista operacji” (z kategoriami), Pekao (z kategoriami), Erste/dawny Santander (oba warianty
  separatora), PKO BP iPKO, ING, Millennium, BNP Paribas (XLSX), Alior, Revolut, ZEN, Nest.
  Dla każdego banku: syntetyczna próbka w `testy/probki/` i test. Banki, których formatu nie potwierdzono
  prawdziwym plikiem (PKO BP, ING, Millennium, Alior, BNP), oznaczone w kodzie i README jako „z opisu,
  niesprawdzone” do pierwszego zgłoszenia z prawdziwego pliku.
- **Formaty banków spoza `budzet-domowy`** (rozpoznanie z publicznych źródeł 30.11.2026, do potwierdzenia
  prawdziwym plikiem):
  - PKO BP iPKO: nagłówek `"Data operacji","Data waluty","Typ transakcji","Kwota","Waluta","Saldo po transakcji","Opis transakcji"`
    plus kolumny bez nazwy (dalsze części opisu), przecinek, cudzysłowy, Windows-1250, daty RRRR-MM-DD,
    kwota ze znakiem (źródła: github.com/OldValencia/pko-statistics `src/pkostat/ingest/statement/reader.py`,
    github.com/darekwojciechowski/look-at-the-cash-bubblin `data/demo_ipko.csv`),
  - ING: średnik, Windows-1250, ok. 20 wierszy wstępu przed nagłówkiem i jeden wiersz stopki; kolumny m.in.
    „Data transakcji”, „Data księgowania”, „Dane kontrahenta”, „Tytuł”, „Nr rachunku”, „Kwota transakcji
    (waluta rachunku)”, „Waluta” (github.com/marekk13/ing2excel),
  - Millennium: przecinek, nagłówek, daty RRRR-MM-DD; kolumny: numer rachunku, data transakcji, data
    rozliczenia, rodzaj, rachunek kontrahenta, nazwa kontrahenta, opis, obciążenia, uznania, saldo, waluta
    (github.com/firefly-iii/import-configurations `pl/millenium/default.json`),
  - Santander/Erste: przecinek, daty DD-MM-RRRR; kolumny: data księgowania, data transakcji, opis, kontrahent,
    rachunek, kwota, saldo, id (firefly-iii `pl/santander`, github.com/sado1/PL-Santander-CSV-to-Denaro;
    obecny parser Erste w `budzet-domowy` obsługuje ten układ),
  - Alior: średnik, daty RRRRMMDD; kolumny: data księgowania, data transakcji, nadawca, odbiorca, tytuł
    (może zawierać średniki), opis, kwota z przecinkiem, waluta, saldo; w tytule kod MCC
    (github.com/Szmiglo/AliorParser, 2017 - stary),
  - BNP Paribas: XLSX, jeden arkusz, nagłówek: Data transakcji, Data zaksięgowania, Data odrzucenia, Kwota,
    Waluta, Nadawca, Odbiorca, Opis, Produkt, Typ transakcji, Kwota zlecenia, Waluta zlecenia, Status, Saldo
    po transakcji (pusty wzorzec pobrany przez Tomasza; zapis kwoty i wartości „Status” nieznane).
- **Pułapki obsłużone w parserach:** blokady PKO („Blokada”, saldo „W rozliczeniu”) pomijane, bo wracają
  jako zaksięgowane; w PKO BP wyciąganie rachunku kontrahenta i tytułu z pól `Klucz: Wartość` w kolumnach
  dodatkowych; operacje odrzucone w BNP (kolumna „Data odrzucenia”/„Status”) pomijane; wstęp i stopka ING;
  Santander/Erste - pierwszy wiersz to podsumowanie z numerem rachunku; mBank „Historia rachunku” (drugi
  format eksportu, bez kategorii) - wykrywany z czytelną podpowiedzią, gdzie pobrać „Listę operacji”
  z kategoriami.
- **Nieznany format - kreator kolumn:** narzędzie pokazuje pierwsze wiersze pliku i prosi wskazać kolumny
  (data, kwota albo obciążenia/uznania, opis, opcjonalnie kontrahent, rachunek kontrahenta, kategoria,
  saldo), format daty i separator dziesiętny. Zapisuje **opis formatu** (rozpoznawane nagłówki + mapowanie)
  w ustawieniach, bez danych. Przycisk „Skopiuj opis formatu” daje tekst do wysłania autorom albo do
  wklejenia asystentowi AI - z nagłówkiem i wierszami, w których litery i cyfry są zastąpione losowymi
  (anonimizacja w narzędziu, przed skopiowaniem).
- **Nakładające się pliki i konta bez NRB w pliku:** ten sam rachunek w kilku eksportach - dla każdego
  rachunku dzień objęty nowszym plikiem (data pobrania z treści albo późniejsza data ostatniej operacji)
  bierze operacje tylko z niego (zasada z `budzet-domowy`: nowszy eksport zastępuje starszy w swoim okresie).
  Identyczne operacje w obrębie tego samego okresu nie są scalane (dwie kawy po 12 zł tego samego dnia są
  dwiema). Dla banków, które nie zapisują numeru własnego rachunku w pliku (PKO BP iPKO, Revolut, Alior,
  BNP Paribas), identyfikatorem konta jest nazwa podfolderu w `wyciagi/` (np. `wyciagi/pko-glowne/`,
  `wyciagi/pko-oszczednosci/`) albo jawne przypisanie źródła do konta w kreatorze - dzięki temu dwa konta
  z tego samego banku nie nadpisują się nawzajem.

### 5.3 Konta (kreator)

Po pierwszym imporcie narzędzie pokazuje znalezione rachunki własne (numer z pliku, bank) i rachunki
pojawiające się w przelewach, które wyglądają na własne (przelewy w obie strony z tym samym numerem).
Klient nadaje nazwę i rolę:
- **codzienne** - z niego się wydaje (domyślna dla rachunków z plików). Jeśli klient importuje wyciąg
  **karty kredytowej**, nadaje jej także rolę `codzienne`, żeby spłata karty z rachunku osobistego
  parowała się jako przesunięcie (bez podwójnego liczenia wydatków),
- **oszczędności** - fundusz awaryjny, fundusz wydatków nieregularnych (FWN), poduszka, inne cele; przelew
  z codziennego to „odłożone” (domyślnie część „Cele długoterminowe”, z **opcją przypisania konkretnego
  konta do części „Wydatki nieregularne”** dla FWN albo do „Emerytury”), wypłata - zmniejszenie odłożonych,
- **emerytura** - IKE, IKZE, PPK, konto maklerskie emerytalne; przelew to „odłożone” (część „Emerytura”),
- **inwestycje** - pozostałe inwestycje; „odłożone” (część „Cele długoterminowe”),
- **konto partnera** - w gospodarstwie, ale poza importem: wpływ to przychód, wypłata to przelew wspólny,
- **poza budżetem** - przelewy na nie i z niego to ruch kapitałowy (pomijane w podziale, pokazywane w bilansie),
- **firma** - konto firmowe (jednoosobowa działalność), działa zarówno dla konta w imporcie, jak i dla
  samego rachunku kontrahenta spoza importu (klient na JDG nie musi wrzucać firmowego wyciągu): przelew
  z niego na konto codzienne to przychód „Wynagrodzenie (z firmy)”; operacje na samym koncie firmowym poza
  budżetem domowym.

Rozstrzygnięcia (decyzja budowniczego-projektanta, wzorowane na `budzet-domowy`):
- **Przelew między dwoma kontami codziennymi** (w tym spłata importowanej karty kredytowej) to przesunięcie
  (para), bez wpływu na wydatki i przychody.
- **Przelew między kontem codziennym a kontem oszczędności/emerytury/inwestycji** to „odłożone” (wpłata:
  odłożone dodatnie, wypłata: ujemne), także gdy oba rachunki są w imporcie. Odłożone liczone **tylko po
  stronie konta codziennego** (operacja na koncie oszczędności jest drugą nogą tej samej pary i nie liczy
  się drugi raz) - tak jak `odlozone` w dashboardzie Tomasza.
- **Wydatek zapłacony wprost z konta oszczędności** (karta do subkonta) to zwykły wydatek w swojej
  kategorii; zmniejszenie oszczędności widać w saldzie, nie w „odłożonych” (jak kieszonki mBanku). Jeśli
  konto oszczędnościowe jest przypisane do części „Wydatki nieregularne” (FWN), w widoku „Zen budżet”
  wydatek zapłacony wprost z tego konta jednocześnie pomniejsza wpłaty na FWN, żeby ta sama złotówka nie
  liczyła się w „Wydatkach nieregularnych” dwa razy (raz przy wpłacie na FWN, drugi przy wydaniu).
- **Odsetki** na dowolnym koncie: przychód w kategorii „Odsetki”.
- **Konto partnera poza importem:** wpływ z niego to przychód „Od partnera”; przelew na nie to wydatek
  w kategorii „Przekazane partnerowi” (domyślnie: stałe zobowiązania, bo zwykle idzie na wspólne
  rachunki). Gdy oboje partnerzy importują swoje konta, rola „codzienne” dla obu i przelewy są parami.
- **Wynagrodzenie z tytułu i duże jednorazowe wpływy:** wpływ (`kwota > 0`) z tytułem wskazującym na
  wynagrodzenie (np. „wynagrodzenie”, „pensja”, „wypłata wynagrodzenia”, „salary”) albo z kategorią banku
  „Wynagrodzenie”/„Premia” jest jednoznacznie klasyfikowany jako przychód „Wynagrodzenie” i nigdy nie trafia
  do propozycji „poza budżetem”. Inny duży wpływ od 5 000 zł (próg zmienialny w ustawieniach), który nie
  pasuje do wzorca wynagrodzenia z historii (podobna kwota od tego samego nadawcy co miesiąc), trafia na
  listę „Do poprawy” z propozycją „poza budżetem” - nie jest przenoszony automatycznie, a sama reguła
  włącza się dopiero przy co najmniej 3 miesiącach danych w bazie (żeby przy pierwszym imporcie 1-2 miesięcy
  zwykła pensja bez słowa „wynagrodzenie” w tytule nie wpadała błędnie do „Do poprawy”).
- **Nie przenosimy** mechanizmów specyficznych dla Tomasza: projekty (wydatki wyjątkowe; zamiast tego
  klient może przypisać kategorię do części „Wydatki nieregularne” albo oznaczyć operację „poza budżetem”),
  `gotowka_na_cel`, `rola_poza_importem`, aliasy numerów rachunków, arkusze sprzed danych z banku.

### 5.4 Klasyfikacja i uczenie

Każda operacja dostaje **typ** i **kategorię**:
- typy: przychód, wydatek, odłożone, przesunięcie (między własnymi kontami codziennymi albo para),
  poza budżetem (ruch kapitałowy), do sprawdzenia;
- kolejność rozstrzygania: (1) decyzja klienta dla tej konkretnej operacji, (2) przelew własny / para,
  (3) reguła klienta, (4) reguła z importu (doradca), (5) kategoria banku przemapowana na listę narzędzia,
  (6) słownik nauczony z historii (sprzedawca, który w innych operacjach miał już kategorię),
  (7) „do sprawdzenia”.
- **Uczenie z kliknięcia:** wybranie kategorii w operacji pyta „zapamiętać dla: [odbiorca/sprzedawca]?”
  (domyślnie tak). Klucz reguły: rachunek kontrahenta (NRB), a gdy go nie ma - znormalizowana nazwa
  sprzedawcy (opis bez dat, numerów kart, kwot i identyfikatorów; logika `budzet-domowy`). Reguła działa
  wstecz i naprzód. Wyjątek dla pośredników płatności (PayU, Przelewy24, PayPro, Tpay, Blik bez nazwy
  sklepu): dla nich uczenie po NRB jest wyłączone, bo jeden rachunek obsługuje wiele sklepów; reguła
  idzie po tytule.
- **Lista kategorii:** domyślna, polska, w grupach (jak grupy w dashboardzie Tomasza), z mapą kategorii
  mBanku i Pekao na tę listę. Klient może dodać własne kategorie i zmieniać grupę.
- **Lista „Do poprawy”:** operacje bez kategorii, do sprawdzenia, przelewy własne bez pary; klient
  rozstrzyga kliknięciem, może dodać komentarz; każdą decyzję można cofnąć.
- **Pary wydatek-zwrot:** zwrot (ta sama kwota, ten sam sprzedawca, do 60 dni) dostaje kategorię wydatku,
  więc obie operacje się znoszą w tej kategorii.

### 5.5 Przypisanie do części zen budżetu

Jak w `budzet-domowy` (wdrożone 30.11.2026): każda kategoria ma część (stałe zobowiązania, zachcianki,
wydatki nieregularne, dobroczynność); kategoria bez przypisania to stałe zobowiązania; odłożone idą do
części według roli konta i jego przypisania zen (domyślnie: emerytura do „Emerytury”, oszczędności
i inwestycje do „Celów długoterminowych”, z opcją przypisania konta oszczędnościowego do „Wydatków
nieregularnych” dla FWN). Klient zmienia przypisanie kategorii i kont w ustawieniach. Procent pięciu części
od wpływów po odjęciu dobroczynności; dobroczynność jako procent wpływów.

## 6. Widoki

Każdy widok to osobny plik JS (łatwy do zmiany przez AI). Wspólny wybór okresu: miesiąc albo ostatnie
12 pełnych miesięcy / rok.

1. **Miesiąc - ile wydaję i na co:** wpływy, wydatki, odłożone, grupy wydatków, lista operacji z wyszukiwarką
   i zmianą kategorii.
2. **Czy miesiąc był typowy:** przy każdej grupie mediana z 12 poprzednich miesięcy (kreska na pasku).
3. **Ile odkładam:** wyraźne rozdzielenie **nadwyżki** (wpływy minus wydatki, z której liczony jest
   współczynnik oszczędności: `(wpływy - wydatki) / wpływy`) oraz **kwoty przelanej na oszczędności
   i inwestycje** (odłożone) w czasie; tabela „lata pracy” z materiału (10% - 59 lat, 15% - 48, 20% - 41,
   25% - 35, 30% - 31, 40% - 23, 50% - 18; przy 4% realnie rocznie) z zaznaczeniem pozycji klienta
   i zastrzeżeniem „model, nie prognoza”.
4. **Trend:** wykres 24 miesięcy (wpływy, wydatki, odłożone) i tabela lat.
5. **Co rośnie najszybciej:** kategorie z największą zmianą rok do roku (kwotowo i procentowo).
6. **Co płacę z automatu:** wykryte płatności powtarzalne (ten sam odbiorca, podobna kwota ±15%, co miesiąc
   co najmniej 3 razy albo co rok co najmniej 2 razy), z kwotą miesięczną i **roczną**, częścią zen i datą
   ostatniej płatności.
7. **Poduszka:** koszty stałe (część: stałe zobowiązania) a zmienne; ile to 3 i 6 miesięcy kosztów stałych;
   koszty nieregularne z 12 miesięcy podzielone przez 10 (zasada z materiału, z krótkim wyjaśnieniem
   w interfejsie, dlaczego przez 10, a nie 12 - 2 miesiące zapasu) jako miesięczna kwota na fundusz wydatków
   nieregularnych; stan kont w roli oszczędności, jeśli bank podaje saldo.
8. **Zen budżet:** jak w dashboardzie Tomasza: dobroczynność z wierzchu, pięć części z kreską wzorca,
   lista kategorii pod każdą częścią, „ponad wpływy” z ruchami kapitałowymi. Podpis: model 60/10/10/10/10
   w wersji z poradnika Finanse z sensem, link do finansezsensem.pl.
9. **Inflacja:** wpływy i wydatki w dzisiejszych cenach (wskaźnik GUS). Tabela GUS dołączona do wydania
   (plik JS z danymi); klient może wczytać nowszy plik CSV GUS pobrany samodzielnie ze stat.gov.pl
   (narzędzie samo nie łączy się z siecią). Format i łączenie wskaźników jak w `budzet-domowy/budzet/inflacja.py`.
   Dla miesięcy nowszych niż ostatni wpis w tabeli GUS używamy ostatniego znanego poziomu cen z wyraźną
   informacją o dacie tabeli (np. „ceny z MM.RRRR”).

## 7. Kod i repozytorium

- Repozytorium `budzet-z-sensem`, publiczne na GitHubie (`tomasz-kwietniewski/budzet-z-sensem`),
  licencja MIT, README dla klienta (jak otworzyć, jak wyeksportować wyciąg z każdego banku, czego narzędzie
  nie robi, informacja „wersja otwarta, bez wsparcia”). Lokalnie `C:\Users\L857K\claude\budzet-z-sensem`.
- Układ: `index.html`, `css/`, `js/` (wspólna przestrzeń nazw `BZS`, pliki: rdzeń, kodowanie i CSV, XLSX,
  parsery po jednym na bank, rozpoznanie formatu, model operacji, konta, klasyfikacja, uczenie, zen,
  przechowywanie, widoki po jednym), `dane/` (kategorie, mapy kategorii banków, wskaźniki GUS),
  `testy/` (próbki i testy).
- Testy: wbudowany runner Node (`node --test`, bez zależności) ładuje te same pliki JS. Test każdego
  parsera na próbce, klasyfikacji, par, nakładających się plików, zen, powtarzalnych. Weryfikacja widoków
  w przeglądarce (Ego) na syntetycznym folderze danych.
- `AGENTS.md` i `CLAUDE.md` (ta sama treść): instrukcje dla asystenta AI klienta - jak dodać bank
  (próbka, parser, test, wpis w rozpoznaniu), jak dodać widok, zasady (zero sieci, zero danych w repo,
  kolory, język).
- Dystrybucja: GitHub Pages (główna, najwygodniejsza droga dla Chrome i Edge z automatycznym zapisem do
  folderu klienta, nadal bez wysyłania danych dzięki CSP) oraz ZIP z wydań na GitHubie (Releases) do
  uruchamiania lokalnie z dysku. Link z finansezsensem.pl - osobny krok po wydaniu 1.0.

## 8. Etapy

1. **Fundament:** folder i ustawienia (oba tryby: `showDirectoryPicker` oraz fallback na `file://`/Firefox/Safari),
   tryb demo na starcie, import (CSV i XLSX, rozpoznanie, banki z kategoriami: mBank, Pekao; Erste, Revolut,
   ZEN, Nest), kreator kolumn, kreator kont (z kartą kredytową i opcją FWN), klasyfikacja i uczenie, lista
   „Do poprawy”, widoki 1, 2, 8.
2. **Banki z opisu** (PKO BP, ING, Millennium, Alior, BNP) i widoki 3, 4, 5.
3. Widoki 6, 7, 9, eksport/import reguł (z podglądem i filtrem NRB), anonimizowany opis formatu, README dla
   klienta, publikacja na GitHub Pages i wydanie 1.0 (ZIP).

## 9. Pozostawione budowniczemu

Wygląd i układ ekranów w ramach palety i zasad z sekcji 2; nazwy plików i funkcji; algorytm normalizacji
nazw sprzedawców (wzór w `budzet-domowy`); dokładny próg wykrywania płatności powtarzalnych w granicach
z widoku 6; lista domyślnych kategorii (wzór: kategorie mBanku i grupy z `budzet-domowy/budzet/dashboard.py`);
schemat pliku ustawień (z polem `wersja: 1`); stabilny identyfikator operacji (skrót z rachunku, daty
operacji, kwoty, znormalizowanego opisu i numeru kolejnego identycznej operacji tego samego dnia); operacje
w obcej walucie (kwota w PLN, gdy plik ją podaje; inaczej poza sumami PLN, pokazywane w osobnym
podsumowaniu walutowym, z opcjonalnym ręcznym kursem orientacyjnym w ustawieniach).
