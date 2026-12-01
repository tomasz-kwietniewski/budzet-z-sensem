// Kategorie narzędzia: nazwy jak w mBanku (najpopularniejszy eksport z kategoriami), w grupach.
// Nowa kategoria: dopisz ją do grupy poniżej (w aplikacji nie ma jeszcze przycisku do dodawania kategorii).
"use strict";

BZS.GRUPY = {
  "Jedzenie i codzienne": ["Żywność i chemia domowa", "Jedzenie poza domem", "Codzienne wydatki - inne", "Gotówka"],
  "Dom i rachunki": ["Czynsz i wynajem", "Prąd", "Gaz", "Ogrzewanie", "Woda i kanalizacja", "Odpady śmieci",
    "TV, internet, telefon", "Remont i ogród", "AGD", "Akcesoria i wyposażenie", "Usługi domowe", "Dom - inne",
    "Ubezpieczenie domu", "Kredyt hipoteczny"],
  "Dzieci i edukacja": ["Szkoła i wyprawka", "Przedszkole i opiekunka", "Zajęcia dodatkowe", "Art. dziecięce i zabawki",
    "Dzieci ubranka", "Dzieci - inne", "Edukacja", "Szkolenia i kursy"],
  "Auto i transport": ["Paliwo", "Serwis i części", "Parking i opłaty", "Przejazdy", "Ubezpieczenie auta",
    "Rata za samochód", "Auto i transport - inne", "Rower"],
  "Zdrowie i osobiste": ["Zdrowie i uroda", "Odzież i obuwie", "Osobiste - inne"],
  "Wyjazdy i rozrywka": ["Podróże i wyjazdy", "Wyjścia i wydarzenia", "Rozrywka - inne", "Sport i hobby",
    "Multimedia, książki i prasa", "VoD", "Spotify", "Gry"],
  "Elektronika i subskrypcje": ["Elektronika", "Subskrypcje", "Usługi w chmurze"],
  "Podatki, ubezpieczenia, opłaty": ["Podatki", "Ubezpieczenia", "Opłaty i odsetki", "Spłaty rat", "Płatności - inne"],
  "Prezenty i darowizny": ["Prezenty i wsparcie", "Darowizny", "Przekazane partnerowi"],
};
BZS.INNE = "Bez kategorii i inne";

BZS.PRZYCHODY = ["Wynagrodzenie", "Wynagrodzenie (z firmy)", "Premia", "Od partnera", "Odsetki", "Zwrot podatku",
  "500+", "Świadczenia", "Sprzedaż OLX/Allegro", "Prezent", "Wpływy - inne"];
// Kategorie mBanku, które opisują odkładanie pieniędzy, a nie konsumpcję.
BZS.OSZCZEDNOSCI = ["Lokaty i konto oszcz.", "Emerytura", "Obligacje", "Oszczędności i inw. - inne", "P2P lending",
  "Kryptolokaty", "Kryptowaluty", "Fundusze inwestycyjne", "Akcje"];
// Kategorie, które nie mówią, na co poszły pieniądze (przelew między kontami w mBanku).
BZS.WEWNETRZNE = ["Przelew własny", "Nieistotne - inne"];

// Zen budżet (model 60/10/10/10/10 w wersji z poradnika Finanse z sensem): pięć części i dobroczynność.
BZS.CZESCI = ["Stałe zobowiązania", "Emerytura", "Wydatki nieregularne", "Cele długoterminowe", "Zachcianki"];
BZS.WZORZEC = [60, 10, 10, 10, 10];
BZS.DOBROCZYNNOSC = "Dobroczynność";
// Domyślne przypisanie kategorii wydatków do części; kategoria spoza listy to stałe zobowiązania.
// Abonamenty: rozrywka (VoD, Spotify, gry) to zachcianki, rachunki (telefon, internet) to zobowiązania.
BZS.CZESC_DOMYSLNA = {};
for (const [czesc, kategorie] of Object.entries({
  "Dobroczynność": ["Darowizny"],
  "Zachcianki": ["Jedzenie poza domem", "Wyjścia i wydarzenia", "Sport i hobby", "Multimedia, książki i prasa", "VoD",
    "Spotify", "Gry", "Rozrywka - inne"],
  "Wydatki nieregularne": ["Podróże i wyjazdy", "Ubezpieczenie auta", "Ubezpieczenie domu", "Ubezpieczenia",
    "Serwis i części", "Prezenty i wsparcie", "Odzież i obuwie", "Elektronika", "Podatki", "Rower", "Edukacja",
    "Szkolenia i kursy", "Dzieci ubranka", "Art. dziecięce i zabawki", "Remont i ogród", "AGD", "Akcesoria i wyposażenie"],
})) for (const k of kategorie) BZS.CZESC_DOMYSLNA[k] = czesc;

/** Wszystkie kategorie wydatków (z grup i własnych klienta). */
BZS.kategorieWydatkow = function (ustawienia) {
  const wlasne = Object.keys((ustawienia && ustawienia.kategorieWlasne) || {});
  return [...new Set([...Object.values(BZS.GRUPY).flat(), ...wlasne])];
};

BZS.grupaKategorii = function (kat, ustawienia) {
  const wlasna = ustawienia && ustawienia.kategorieWlasne && ustawienia.kategorieWlasne[kat];
  if (wlasna) return wlasna;
  for (const [g, lista] of Object.entries(BZS.GRUPY)) if (lista.includes(kat)) return g;
  return BZS.INNE;
};

BZS.czescKategorii = function (kat, ustawienia) {
  const u = ustawienia && ustawienia.czesci && ustawienia.czesci[kat];
  return u || BZS.CZESC_DOMYSLNA[kat] || "Stałe zobowiązania";
};
