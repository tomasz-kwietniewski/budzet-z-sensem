# Budżet z sensem

Budżet domowy z plików, które pobierasz z banku. Działa w przeglądarce na komputerze, bez instalacji,
bez konta i bez abonamentu. **Wyciągi i ustawienia nie opuszczają Twojego komputera.** Strona przychodzi
z internetu tylko po to, żeby się wyświetlić; wbudowana blokada (Content-Security-Policy) nie pozwala
przeglądarce wysłać z niej żadnych danych.

**Nie musisz wierzyć na słowo.** Sprawdzisz to na trzy sposoby:

1. **Wyłącz internet.** Otwórz stronę, wyłącz Wi-Fi albo włącz tryb samolotowy i dopiero wtedy wybierz pliki
   z banku. Narzędzie działa dalej, bo niczego nie potrzebuje z sieci. Strona sama pokaże, że internet jest wyłączony.
2. **Pobierz narzędzie na komputer**: [budzet-z-sensem.zip](https://github.com/tomasz-kwietniewski/budzet-z-sensem/releases/latest/download/budzet-z-sensem.zip),
   rozpakuj i kliknij dwa razy **Zacznij tutaj**. Działa z dysku, bez żadnej strony internetowej.
3. **Kod jest otwarty** (to repozytorium): każdy programista może go przejrzeć.

Pokazuje liczby, niczego nie rekomenduje. Podział wpływu porównuje ze wzorcem 60/20/10/10
z poradnika [Finanse z sensem](https://finansezsensem.pl/).

> **Śmiało dopasuj je do siebie.** Narzędzie jest otwarte (licencja MIT) i możesz je zmieniać, jak chcesz:
> dodać swój bank, nową zakładkę, własny podział budżetu. Programować nie trzeba. Wystarczy asystent AI,
> który pracuje na plikach, np. Claude Code, Codex albo Gemini CLI: piszesz mu zwykłymi słowami, co
> zmienić, a instrukcję o narzędziu dostaje z pliku [AGENTS.md](AGENTS.md). Jak zacząć, opisuje
> [Dopasuj narzędzie do siebie](#dopasuj-narzędzie-do-siebie). Wersja bez wsparcia technicznego.

## Jak zacząć

Narzędzie działa tak samo z komputera i ze strony. Najwygodniej w Chrome albo Edge.

### Na swoim komputerze, bez internetu

1. Pobierz **[budzet-z-sensem.zip](https://github.com/tomasz-kwietniewski/budzet-z-sensem/releases/latest/download/budzet-z-sensem.zip)** (zawsze najnowsza wersja).
2. Rozpakuj go. Windows: prawy przycisk myszy, *Wyodrębnij wszystkie*. Mac: dwuklik.
3. W nowym folderze kliknij dwa razy **Zacznij tutaj**. Narzędzie otworzy się w przeglądarce.

```
budzet-z-sensem
  program              tu jest kod, nie musisz tam zaglądać (ale nie usuwaj)
  Zacznij tutaj        kliknij dwa razy
```

Dodaj otwartą stronę do zakładek, a następnym razem wejdziesz jednym kliknięciem. Jeśli zobaczysz prośbę
o rozpakowanie pliku, to znaczy, że ZIP jest otwarty, ale jeszcze nierozpakowany. Nowsza wersja nie pobiera się sama:
numer swojej znajdziesz na dole ekranu startowego, a wszystkie wydania są w [Releases](https://github.com/tomasz-kwietniewski/budzet-z-sensem/releases).

### Ze strony, bez pobierania

Otwórz **https://budzet.finansezsensem.pl**.

### Folder budżetu

1. Kliknij **Wybierz folder budżetu** i wskaż (albo utwórz) folder, np. `Mój budżet`. Niech to będzie inny folder
   niż ten z narzędziem. Przeglądarka zapyta o zgodę na zapis.
2. Pliki z banku wrzucaj do jego podfolderu `wyciagi` (narzędzie samo go utworzy) albo dodaj je
   przyciskiem **+ Pliki z banku**.

W głównym folderze narzędzie zapisze swoje ustawienia (`budzet-ustawienia.json`): Twoje konta, reguły
i decyzje. Następnym razem wystarczy **Otwórz** na ekranie startowym. Wyciągi zawsze pobierzesz z banku
jeszcze raz, a pracy włożonej w ustawienia nie, więc **kopię `budzet-ustawienia.json` trzymaj też w innym
miejscu**. Jeśli folder leży w OneDrive, iCloud albo Dropboksie, jego zawartość synchronizuje się z ich
chmurą: to Twój wybór, narzędzie samo niczego tam nie wysyła.

**Firefox i Safari** nie pozwalają stronie zapisywać w folderze. Wskazujesz folder albo pliki do odczytu,
a ustawienia zapisujesz przyciskiem **Zapisz ustawienia**. Plik `budzet-ustawienia.json` trafi do folderu
*Pobrane*: przenieś go do folderu z wyciągami (zastępując poprzedni) i następnym razem wskaż razem z nimi.
Przeglądarka trzyma też kopię roboczą, ale pewniejszy jest zapisany plik, więc zapisuj przed zamknięciem karty.

Chcesz najpierw zobaczyć, jak to działa? Na ekranie startowym jest **Zobacz na przykładowych danych**
(fikcyjna rodzina, 14 miesięcy).

Wygląd jasny albo ciemny narzędzie bierze z ustawień systemu. Zmienisz go przyciskiem w prawym górnym rogu,
a przeglądarka zapamięta wybór.

### Pierwsze uruchomienie, potem raz w miesiącu

1. **Konta i ustawienia**: nadaj kontom nazwy i oznacz konta oszczędnościowe i emerytalne. Bez tego przelew
   na oszczędności wygląda jak wydatek. Tu też wskażesz kolumny, jeśli narzędzie nie zna pliku Twojego banku
   (otworzy tę zakładkę samo).
2. **Do poprawy**: przejdź listę i nadaj kategorie. Z zaznaczonym **Zapamiętaj** narzędzie samo rozpozna
   tego odbiorcę następnym razem, więc lista z miesiąca na miesiąc się skraca.
3. Dopiero teraz **Miesiąc**, **Podział budżetu** i pozostałe zakładki pokazują wiarygodne liczby.

Raz w miesiącu pobierz z banku plik za ostatnie 2-3 miesiące i dorzuć do `wyciagi`. Starych plików
nie usuwaj: nakładające się okresy nie szkodzą.

## Jak pobrać plik z banku

Zaloguj się do banku w przeglądarce na komputerze: aplikacje na telefon zwykle nie mają eksportu do CSV.

| Bank | Co pobrać | Stan |
|---|---|---|
| mBank | Historia, zaznacz wszystkie rachunki, okres, *Eksportuj listę* (CSV): „Lista operacji” z kategoriami. „Historia rachunku” nie ma kategorii. | sprawdzony |
| Pekao | Historia operacji, okres, eksport do CSV (z kategoriami) | sprawdzony |
| Erste (dawny Santander) | historia rachunku, eksport CSV | sprawdzony |
| Nest Bank, ZEN, Revolut | historia albo zestawienie w CSV | sprawdzone |
| PKO BP | iPKO, historia rachunku, eksport do CSV | z opisu |
| ING | historia transakcji, eksport do CSV („Lista transakcji”) | z opisu |
| Millennium | historia transakcji, eksport do CSV | z opisu |
| Alior | historia operacji, eksport do CSV | z opisu |
| BNP Paribas | zestawienie operacji w XLSX | z opisu |
| Inny bank | CSV albo XLSX | wskazujesz kolumny raz, narzędzie zapamięta układ |

„Z opisu” znaczy: format znany z publicznych opisów, ale jeszcze nie z prawdziwego pliku klienta.
Jeśli plik takiego banku albo innego banku się nie wczyta, narzędzie samo otworzy zakładkę
**Konta i ustawienia** z podglądem pliku: wybierasz z list, w której kolumnie jest data, kwota i opis.
Nazwy przycisków w bankowości się zmieniają, więc szukaj słów „historia”, „eksport”, „pobierz”, „CSV”.

- Pobierz **12 miesięcy, nie 3**: inaczej wypadną ubezpieczenia, wakacje i prezenty.
- Nakładające się okresy nie szkodzą: dla każdego konta nowszy plik zastępuje starszy w swoim okresie.
- Masz więcej niż jedno konto w PKO BP, ING, Millennium, Aliorze, BNP Paribas albo w banku spoza listy? Utwórz dla
  każdego konta osobny podfolder w `wyciagi`, np. `wyciagi/pko-glowne` i `wyciagi/pko-oszczednosci`.
  Część plików nie podaje numeru rachunku i bez tego narzędzie połączy oba konta w jedno.
- **Budżet wspólny z partnerem**: wrzuć do `wyciagi` pliki z kont obojga. Przelewy między Waszymi kontami
  narzędzie rozpozna jako przesunięcia, nie wydatki. Rola „konto partnera” jest dla konta, którego
  plików nie wrzucasz.
- Operacje w obcej walucie (np. konto w euro w Revolucie albo ZEN) są pokazane osobno, poza sumami w złotych.

## Co pokazuje

| Zakładka | Co tam jest |
|---|---|
| Miesiąc | wpływy, wydatki, odłożone, grupy wydatków z kreską „typowy miesiąc” (mediana z 12 poprzednich miesięcy, czyli wartość środkowa, której pojedynczy skok nie zawyża), lista operacji od największej kwoty; po kliknięciu grupy pasek tej grupy ze strzałkami i słupkami z 12 miesięcy, żeby przejrzeć ją miesiąc po miesiącu |
| Podział budżetu | najpierw dobroczynność odjęta od wpływów, potem porównanie reszty ze wzorcem 60/20/10/10 |
| Ile odkładam | ile zostało z wpływów po wydatkach (nadwyżka i jej procent) i osobno, ile faktycznie trafiło na oszczędności; tabela, ile lat pracy przy danej stopie oszczędności, zanim da się żyć z oszczędności (model, nie prognoza) |
| Trend | 24 miesiące wpływów, wydatków i odłożonych; lata średnio na miesiąc |
| Co rośnie | kategorie z największą zmianą rok do roku, z poprawką na inflację |
| Z automatu | płatności powtarzalne (abonamenty, rachunki, polisy) z kosztem rocznym |
| Poduszka | koszty stałe, 3 i 6 miesięcy kosztów stałych, ile odkładać na wydatki nieregularne |
| Inflacja | wydatki i wpływy w dzisiejszych cenach (wskaźniki GUS), instrukcja aktualizacji danych |
| Do poprawy | to, czego narzędzie samo nie rozstrzygnęło |
| Konta i ustawienia | role kont, części budżetu dla kategorii, reguły (eksport i import), próg dużych kwot, nieznane formaty |

## Jak liczy

- **Konta**: rachunki z plików są codzienne. Oznacz konta oszczędnościowe, emerytalne (IKE, IKZE, PPK),
  inwestycyjne, partnera i firmowe. Przelew na oszczędności to „odłożone”, a nie wydatek. Gdy wrzucisz
  pliki z obu kont, ten sam przelew nie policzy się podwójnie.
- **Kategorie**: z banku (mBank, Pekao), z Twoich reguł, z historii (ten sam sprzedawca albo rachunek
  odbiorcy). Gdy wybierasz kategorię z zaznaczonym **Zapamiętaj**, powstaje reguła dla odbiorcy albo
  sprzedawcy, która działa wstecz i naprzód. Brakuje pasującej kategorii? Dodaj własną; kategoria w grupie
  „Przychody” liczy się jako wpływ.
- **Do poprawy**: operacje bez kategorii, przelewy między kontami, przy których narzędzie nie wie, na które
  konto poszły pieniądze (np. konto bez pliku w `wyciagi`), duże jednorazowe
  wpływy i wydatki (domyślnie od 5 000 zł, nieregularne; próg zmienisz w ustawieniach), wypłaty
  gotówki od 1 000 zł (bez pytania wszystkie wpadłyby do jedzenia, a takie kwoty idą często na remont
  albo większy zakup; stałą wypłatę zostawisz jednym kliknięciem) oraz płatności przez Klarnę, PayPo, Twisto i Allegro Pay, które bank
  oznaczył jako „Opłaty i odsetki” (to zwykle zakup, nie opłata). Przy dużych kwotach
  decydujesz: zostawić w budżecie (np. wakacje to wydatek nieregularny) albo „poza budżetem”
  (np. sprzedaż samochodu, darowizna dla rodziny, wkład własny), żeby jednorazowa kwota nie
  zniekształcała obrazu.
- **Podział budżetu**: najpierw dobroczynność (parę procent z wierzchu), potem podział reszty: stałe
  zobowiązania 60%, oszczędności i inwestycje 20%, wydatki nieregularne 10% i zachcianki 10%.
  Oszczędności i inwestycje to pieniądze odłożone bez planu szybkiego wydania, czyli konsumpcja
  przesunięta w przyszłość. Najpierw rośnie głównie poduszka bezpieczeństwa, a obok niej pierwsze małe
  kwoty w inwestycjach (IKE, IKZE, PPK, obligacje, giełda), żeby uczyć się systemu. Gdy poduszka jest
  wystarczająca, staje się bezpieczną częścią portfela, a całe 20% buduje dalej inwestycje. Wzorzec
  opiera się na modelu Richarda Jenkinsa, w którym poduszka i inwestycje to osobne części po 10%.
  Konto oszczędnościowe na konkretne wydatki (wakacje, ubezpieczenie auta) przypiszesz w ustawieniach
  do wydatków nieregularnych.
  Przypisanie kategorii do części zmienisz w ustawieniach (np. abonament: rachunek czy zachcianka).
- **Inflacja**: tabela wskaźników GUS jest wbudowana w narzędzie. Jak ją odświeżyć, opisuje następny punkt.
- **Reguły dla doradcy albo na drugi komputer**: *Eksportuj reguły* zapisuje `budzet-reguly.json`.
  W pliku są tylko reguły (sprzedawca, rachunek odbiorcy albo fragment tytułu przelewu, do tego kategoria)
  i przypisania kategorii do części budżetu. Bez kwot i dat. Przed zapisem widzisz listę i możesz
  odznaczyć dowolne reguły; te po numerze rachunku (mogą wskazywać osoby prywatne) są domyślnie pominięte.

## Raz na kilka miesięcy: nowe dane GUS o cenach

**Na start nie musisz nic pobierać**: dane GUS są wbudowane w narzędzie. Do tej instrukcji wrócisz, gdy
zakładka **Inflacja** podpowie, że są nowsze.

Narzędzie nie łączy się z internetem, więc nowsze wskaźniki cen pobierasz sam. GUS dopisuje kolejny
miesiąc około połowy następnego. Zakładka **Inflacja** pokazuje, do kiedy sięgają dane w użyciu,
i sama podpowie, gdy GUS ma już nowsze.

1. Otwórz stronę GUS [„Miesięczne wskaźniki cen towarów i usług konsumpcyjnych od 1982 r.”](https://stat.gov.pl/obszary-tematyczne/ceny-handel/wskazniki-cen/wskazniki-cen-towarow-i-uslug-konsumpcyjnych-pot-inflacja-/miesieczne-wskazniki-cen-towarow-i-uslug-konsumpcyjnych-od-1982-roku/).
2. Przewiń pod tabelę, do części „Pliki do pobrania”, i kliknij **Tablica w formacie CSV** (nie XLSX).
   Nazwa pliku kończy się miesiącem i rokiem ostatnich danych, np. `102026` to dane do października 2026.
3. W narzędziu, w zakładce **Inflacja**, kliknij **Wczytaj plik GUS (CSV)** i wskaż pobrany plik.
   Wskaźniki zapiszą się w ustawieniach. Możesz też wrzucić ten plik do podfolderu `wyciagi`:
   narzędzie rozpozna go po treści, nazwy nie trzeba zmieniać.

## Dopasuj narzędzie do siebie

### Bez programowania

W zakładce **Konta i ustawienia** zmienisz:

- nazwy i role kont (codzienne, oszczędności, emerytura, inwestycje, konto partnera, firmowe, poza budżetem);
- własne kategorie wydatków i wpływów (np. „Zwierzęta” w grupie „Jedzenie i codzienne”): dodasz je też w oknie
  wyboru kategorii przy operacji, przez **Nie ma pasującej? Dodaj nową kategorię**;
- grupę kategorii wbudowanej (np. „Rower” z transportu do rozrywki), gdy u Ciebie pasuje gdzie indziej;
- przypisanie kategorii wydatków do części budżetu;
- próg dużych jednorazowych kwot;
- reguły: usuniesz zbędną, wyeksportujesz albo wczytasz od kogoś;
- układ pliku banku, którego narzędzie nie zna (wskazujesz kolumny raz).

### Z asystentem AI

Gdy chcesz zmienić samo narzędzie (nowy bank, inna zakładka, inny wzorzec podziału),
możesz to zrobić z asystentem AI, który pracuje na plikach na Twoim komputerze: Claude Code, Codex,
Gemini CLI albo podobnym. To nie jest zwykły czat w przeglądarce: taki asystent czyta i zmienia pliki
w folderze, więc trzeba go zainstalować (zwykle też mieć płatne konto u jego dostawcy). Programować
nie trzeba, ale trzeba umieć otworzyć w nim folder i sprawdzić wynik w przeglądarce.

1. **Pobierz kod**: ten sam plik `budzet-z-sensem.zip` z [Releases](https://github.com/tomasz-kwietniewski/budzet-z-sensem/releases)
   co do pracy bez internetu. Rozpakuj w osobnym folderze, innym niż folder z wyciągami. Przed większą
   zmianą skopiuj ten folder obok: będziesz mieć do czego wrócić.
2. **Otwórz w asystencie folder `program`** z rozpakowanej paczki. Instrukcję dla niego zawiera plik [AGENTS.md](AGENTS.md)
   (ta sama treść jest w `CLAUDE.md`), więc asystent zna zasady narzędzia i układ plików.
3. **Napisz zwykłymi słowami, co chcesz zmienić.** Przykłady:
   - „Dodaj mój bank. Oto opis formatu:” i wklej tekst z przycisku **Skopiuj opis formatu (zanonimizowany)**,
     który pojawia się przy nierozpoznanym pliku w zakładce *Konta i ustawienia*;
   - „Pokaż w zakładce Miesiąc, ile wydajemy na jedzenie w porównaniu z zeszłym rokiem”;
   - „Zmień wzorzec podziału na 50/20/20/10”;
   - „Dodaj zakładkę, która porówna wydatki na dzieci rok do roku”;
   - „Odśwież wbudowaną tabelę GUS z pobranego pliku”.
4. **Sprawdź wynik.** Asystent uruchomi testy, jeśli masz zainstalowany Node.js; jeśli nie, napisz mu,
   że sprawdzisz zmianę w przeglądarce. Kliknij dwa razy **Zacznij tutaj**, potem
   **Zobacz na przykładowych danych**, a potem otwórz swój folder budżetu.
5. **Od tej pory używaj swojej wersji**, czyli **Zacznij tutaj** z tego folderu. Strona pod adresem
   budzet.finansezsensem.pl Twoich zmian nie ma.

Dwie zasady bezpieczeństwa:

- **Nie wklejaj asystentowi prawdziwych wyciągów.** Do opisu formatu służy przycisk, który zamienia dane
  na losowe znaki. Jeśli plik banku się wczytuje, ale źle, wystarczy asystentowi sam wiersz z nazwami kolumn.
- **Gdy komuś przekazujesz albo publikujesz swoją wersję**, sprawdź, że w folderze z kodem nie ma Twoich
  wyciągów ani `budzet-ustawienia.json`. Najprościej trzymać je w osobnym folderze budżetu.

## Czego nie robi

- Nie łączy się z bankiem i z niczym innym w internecie. Pliki pobierasz sam.
- Nie wysyła danych, nie ma kont użytkowników ani reklam.
- Nie doradza: pokazuje, gdzie idą pieniądze. Decyzje są Twoje.

## Dla programistów

Instrukcja techniczna w [AGENTS.md](AGENTS.md) (ta sama treść w `CLAUDE.md`). Testy:
`node --test "testy/*.test.js"` (Node 20+, bez zależności). Do samego używania narzędzia Node nie jest potrzebny.
