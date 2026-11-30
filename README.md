# Budżet z sensem

Budżet domowy z plików, które pobierasz z banku. Działa w przeglądarce, bez instalacji, bez konta
i bez abonamentu. **Wyciągi i ustawienia nie opuszczają Twojego komputera**: strona ma regułę
bezpieczeństwa (Content-Security-Policy), przy której przeglądarka blokuje każdą próbę wysłania danych.
Także wtedy, gdy otwierasz ją z internetu.

Pokazuje liczby, niczego nie rekomenduje. Podział wpływu porównuje ze wzorcem 60/10/10/10/10
z poradnika [Finanse z sensem](https://finansezsensem.pl/).

> Wersja otwarta, bez wsparcia technicznego. Możesz ją dowolnie zmieniać (licencja MIT), także z pomocą
> asystenta AI: instrukcja dla niego jest w pliku [AGENTS.md](AGENTS.md).

## Jak zacząć

**Najprościej (Chrome albo Edge):** otwórz **https://tomasz-kwietniewski.github.io/budzet-z-sensem/**,
kliknij **Wybierz folder budżetu** i wskaż (albo utwórz) folder, np. `Mój budżet`. Pliki z banku wrzucaj
do jego podfolderu `wyciagi`. Narzędzie zapisze w folderze swoje ustawienia (`budzet-ustawienia.json`):
Twoje konta, reguły i decyzje. Strona przychodzi z internetu, ale Twoje pliki czyta tylko przeglądarka.

**Bez internetu:** pobierz plik ZIP z najnowszego wydania ([Releases](https://github.com/tomasz-kwietniewski/budzet-z-sensem/releases)),
rozpakuj i otwórz `index.html` dwuklikiem.

**Firefox i Safari:** wskazujesz folder albo pliki do odczytu, a ustawienia zapisujesz przyciskiem jako
plik i wczytujesz następnym razem razem z wyciągami.

Chcesz najpierw zobaczyć, jak to działa? Na ekranie startowym jest **Zobacz na przykładowych danych**
(fikcyjna rodzina, 14 miesięcy).

## Jak pobrać plik z banku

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
Jeśli plik takiego banku się nie wczyta, narzędzie przejdzie do wskazania kolumn. Nazwy przycisków
w bankowości się zmieniają, więc szukaj słów „historia”, „eksport”, „pobierz”, „CSV”.

- Pobierz **12 miesięcy, nie 3**: inaczej wypadną ubezpieczenia, wakacje i prezenty.
- Nakładające się okresy nie szkodzą: dla każdego konta nowszy plik zastępuje starszy w swoim okresie.
- Dwa konta w banku, którego plik nie podaje numeru rachunku (PKO BP, czasem ING i Alior)? Wrzuć je do
  osobnych podfolderów, np. `wyciagi/pko-glowne` i `wyciagi/pko-oszczednosci`.

## Co pokazuje

| Zakładka | Co tam jest |
|---|---|
| Miesiąc | wpływy, wydatki, odłożone, grupy wydatków z kreską „typowy miesiąc” (mediana z 12 poprzednich), lista operacji |
| Zen budżet | dobroczynność z wierzchu, potem podział reszty wobec wzorca 60/10/10/10/10 |
| Ile odkładam | nadwyżka i stopa oszczędności osobno od kwot przelanych na oszczędności; tabela lat pracy (model, nie prognoza) |
| Trend | 24 miesiące wpływów, wydatków i odłożonych; lata średnio na miesiąc |
| Co rośnie | kategorie z największą zmianą rok do roku, z poprawką na inflację |
| Z automatu | płatności powtarzalne (abonamenty, rachunki, polisy) z kosztem rocznym |
| Poduszka | koszty stałe, 3 i 6 miesięcy kosztów stałych, ile odkładać na wydatki nieregularne |
| Inflacja | wydatki i wpływy w dzisiejszych cenach (wskaźniki GUS) |
| Do poprawy | to, czego narzędzie samo nie rozstrzygnęło |
| Konta i ustawienia | role kont, części budżetu dla kategorii, reguły (eksport i import), nieznane formaty |

## Jak liczy

- **Konta**: rachunki z plików są codzienne. Oznacz konta oszczędnościowe, emerytalne (IKE, IKZE, PPK),
  partnera i firmowe. Przelew na oszczędności to „odłożone”, a nie wydatek, i liczy się raz.
- **Kategorie**: z banku (mBank, Pekao), z Twoich reguł, z historii (ten sam sprzedawca albo rachunek
  odbiorcy). Gdy wybierasz kategorię z zaznaczonym **Zapamiętaj**, powstaje reguła dla odbiorcy albo
  sprzedawcy, która działa wstecz i naprzód.
- **Do poprawy**: operacje bez kategorii, przelewy, których drugiego konta nie znam, duże jednorazowe
  wpływy i wydatki (od 5 000 zł, nieregularne). Przy nich decydujesz: zostawić w budżecie
  (np. wakacje to wydatek nieregularny) albo „poza budżetem” (np. sprzedaż samochodu, darowizna dla
  rodziny, wkład własny), żeby jednorazowa kwota nie zniekształcała obrazu.
- **Zen budżet**: najpierw dobroczynność (parę procent z wierzchu), potem podział reszty: stałe
  zobowiązania 60%, emerytura, wydatki nieregularne, cele długoterminowe i zachcianki po 10%.
  Przypisanie kategorii do części zmienisz w ustawieniach (np. abonament: rachunek czy zachcianka).
- **Inflacja**: tabela wskaźników GUS jest w narzędziu. Nowszą pobierzesz ze stat.gov.pl („Miesięczne
  wskaźniki cen towarów i usług konsumpcyjnych od 1982 roku”, CSV) i wrzucisz do folderu budżetu.
- **Reguły dla doradcy albo na drugi komputer**: *Eksportuj reguły* zapisuje `budzet-reguly.json` bez kwot,
  dat i opisów operacji. Reguły po numerze rachunku (mogą wskazywać osoby prywatne) domyślnie pomija.

## Czego nie robi

- Nie łączy się z bankiem i z niczym innym w internecie. Pliki pobierasz sam.
- Nie wysyła danych, nie ma kont użytkowników ani reklam.
- Nie doradza: pokazuje, gdzie idą pieniądze. Decyzje są Twoje.

## Dla programistów i asystentów AI

Instrukcja w [AGENTS.md](AGENTS.md) (ta sama treść w `CLAUDE.md`). Testy: `node --test "testy/*.test.js"`
(Node 20+, bez zależności).
