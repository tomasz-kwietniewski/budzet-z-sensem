# Budżet z sensem

Budżet domowy z plików, które pobierasz z banku. Działa w przeglądarce, bez instalacji, bez konta
i bez abonamentu. **Wyciągi i ustawienia nie opuszczają Twojego komputera**: strona ma regułę
bezpieczeństwa (Content-Security-Policy), przy której przeglądarka blokuje każdą próbę wysłania danych.

Pokazuje, ile wpływa, na co idą pieniądze, czy miesiąc był typowy i jak Twój podział wpływu wypada
wobec wzorca 60/10/10/10/10 z poradnika [Finanse z sensem](https://finansezsensem.pl/). Pokazuje liczby,
niczego nie rekomenduje.

> Wersja otwarta, bez wsparcia technicznego. Możesz ją dowolnie zmieniać (licencja MIT).

## Jak zacząć

1. Pobierz to repozytorium jako ZIP (zielony przycisk **Code**, potem **Download ZIP**) i rozpakuj.
2. Otwórz plik `index.html` w Chrome albo Edge (dwuklik).
3. Kliknij **Wybierz folder budżetu** i wskaż (albo utwórz) folder, np. `Mój budżet`.
   Pliki z banku wrzucaj do jego podfolderu `wyciagi`. Narzędzie samo zapisze tam swoje ustawienia
   (`budzet-ustawienia.json`): Twoje konta, reguły i decyzje.
4. Chcesz najpierw zobaczyć, jak to działa? **Zobacz na przykładowych danych**.

W Firefoksie i Safari wskazujesz folder albo pliki do odczytu, a ustawienia zapisujesz przyciskiem
jako plik i wczytujesz następnym razem razem z wyciągami.

## Banki

| Bank | Plik | Stan |
|---|---|---|
| mBank | „Lista operacji” (CSV, z kategoriami) | sprawdzony |
| Pekao | Lista operacji (CSV, z kategoriami) | sprawdzony |
| Erste (dawny Santander) | historia rachunku (CSV, średniki albo przecinki) | sprawdzony |
| Nest Bank, ZEN, Revolut | historia / zestawienie (CSV) | sprawdzone |
| Inny bank | CSV albo XLSX | wskazujesz kolumny raz, narzędzie zapamięta układ |

Najlepiej pobierz 12 miesięcy, nie 3, żeby w wyniku były też ubezpieczenia, wakacje i prezenty.
Nakładające się okresy nie szkodzą: dla każdego konta nowszy plik zastępuje starszy w swoim okresie.
Dwa konta w tym samym banku, którego plik nie podaje numeru rachunku? Wrzuć je do osobnych podfolderów,
np. `wyciagi/pko-glowne` i `wyciagi/pko-oszczednosci`.

## Jak liczy

- **Konta**: rachunki z plików są codzienne. Oznacz konta oszczędnościowe, emerytalne (IKE, IKZE, PPK),
  partnera i firmowe. Przelew na oszczędności to „odłożone”, a nie wydatek, i liczy się raz.
- **Kategorie**: z banku (mBank, Pekao), z Twoich reguł, z historii (ten sam sprzedawca albo rachunek
  odbiorcy). Gdy wybierasz kategorię z zaznaczonym **Zapamiętaj**, powstaje reguła dla odbiorcy albo
  sprzedawcy, która działa wstecz i naprzód.
- **Do poprawy**: operacje bez kategorii, przelewy, których drugiego konta nie znam, duże jednorazowe
  wpływy (propozycja „poza budżetem”, żeby np. sprzedaż samochodu nie zawyżała wpływów).
- **Zen budżet**: najpierw dobroczynność (parę procent z wierzchu), potem podział reszty: stałe
  zobowiązania 60%, emerytura, wydatki nieregularne, cele długoterminowe i zachcianki po 10%.
  Przypisanie kategorii do części zmienisz w ustawieniach (np. abonament: rachunek czy zachcianka).

## Dla programistów i asystentów AI

Instrukcja w [AGENTS.md](AGENTS.md). Testy: `node --test "testy/*.test.js"` (Node 20+, bez zależności).
