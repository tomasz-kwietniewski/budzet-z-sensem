// Kategorie narzędzia: nazwy jak w mBanku (najpopularniejszy eksport z kategoriami), w grupach.
// Kategorie wbudowane dopisuje się do grup poniżej; klient dodaje własne w aplikacji (ustawienia.kategorieWlasne).
"use strict";

BZS.GRUPY = {
  "Jedzenie i codzienne": ["Żywność i chemia domowa", "Jedzenie poza domem", "Codzienne wydatki - inne", "Gotówka"],
  // Rachunki osobno od wyposażenia i remontu: opłaty co miesiąc to co innego niż rzadsze zakupy do domu (1.3.0).
  "Rachunki za dom": ["Czynsz i wynajem", "Prąd", "Gaz", "Ogrzewanie", "Woda i kanalizacja", "Odpady śmieci",
    "TV, internet, telefon", "Ubezpieczenie domu", "Kredyt hipoteczny"],
  "Wyposażenie i remont": ["Remont i ogród", "AGD", "Akcesoria i wyposażenie", "Usługi domowe", "Dom - inne"],
  "Dzieci i szkoła": ["Szkoła i wyprawka", "Przedszkole i opiekunka", "Zajęcia dodatkowe", "Art. dziecięce i zabawki",
    "Dzieci ubranka", "Dzieci - inne"],
  // Kursy i szkolenia dorosłych osobno od dzieci: inaczej kurs zawodowy podbija „wydatki na dzieci” (1.3.0).
  "Kursy i szkolenia": ["Szkolenia i kursy", "Edukacja"],
  "Auto i transport": ["Paliwo", "Serwis i części", "Parking i opłaty", "Przejazdy", "Ubezpieczenie auta",
    "Rata za samochód", "Auto i transport - inne", "Rower"],
  "Zdrowie i osobiste": ["Zdrowie i uroda", "Osobiste - inne"],
  "Odzież i obuwie": ["Odzież i obuwie"],
  "Wyjazdy i rozrywka": ["Podróże i wyjazdy", "Wyjścia i wydarzenia", "Rozrywka - inne", "Sport i hobby",
    "Multimedia, książki i prasa", "VoD", "Spotify", "Gry"],
  // Elektronika (rzadkie, większe zakupy) osobno od subskrypcji (małe opłaty co miesiąc) (1.3.0).
  "Elektronika": ["Elektronika"],
  "Subskrypcje": ["Subskrypcje", "Usługi w chmurze"],
  "Podatki, ubezpieczenia, opłaty": ["Podatki", "Ubezpieczenia", "Opłaty i odsetki", "Spłaty rat", "Płatności - inne"],
  "Prezenty i darowizny": ["Prezenty i wsparcie", "Darowizny", "Przekazane partnerowi"],
};
/** Nazwy grup sprzed 1.3.0 w zapisanych ustawieniach (własne kategorie, przeniesione kategorie). */
BZS.STARE_GRUPY = { "Dom i rachunki": "Rachunki za dom", "Dzieci i edukacja": "Dzieci i szkoła",
  "Elektronika i subskrypcje": "Subskrypcje" };
BZS.INNE = "Bez kategorii i inne";

BZS.PRZYCHODY = ["Wynagrodzenie", "Wynagrodzenie (z firmy)", "Premia", "Od partnera", "Odsetki", "Zwrot podatku",
  "500+", "Świadczenia", "Sprzedaż OLX/Allegro", "Prezent", "Wpływy - inne"];
// Kategorie mBanku, które opisują odkładanie pieniędzy, a nie konsumpcję.
BZS.OSZCZEDNOSCI = ["Lokaty i konto oszcz.", "Emerytura", "Obligacje", "Oszczędności i inw. - inne", "P2P lending",
  "Kryptolokaty", "Kryptowaluty", "Fundusze inwestycyjne", "Akcje"];
// Kategorie, które nie mówią, na co poszły pieniądze (przelew między kontami w mBanku).
BZS.WEWNETRZNE = ["Przelew własny", "Nieistotne - inne"];

// Zen budżet: model 60/20/10/10 w wersji z poradnika Finanse z sensem (na podstawie modelu Richarda Jenkinsa, w którym
// emerytura i cele długoterminowe to osobne części po 10%): cztery części i dobroczynność. „Oszczędności i inwestycje” to pieniądze
// odłożone, zaoszczędzone albo zainwestowane bez planu szybkiego wydania, czyli konsumpcja przesunięta w przyszłość.
// Najpierw rośnie głównie poduszka, obok niej małe kwoty w inwestycjach; pełna poduszka staje się bezpieczną częścią
// portfela, a całe 20% buduje dalej inwestycje (Tomasz 01.12.2026). Nazwa nie „Inwestycje”: poduszka to zabezpieczenie.
BZS.ODLOZONE_NA_PRZYSZLOSC = "Oszczędności i inwestycje";
BZS.CZESCI = ["Stałe zobowiązania", BZS.ODLOZONE_NA_PRZYSZLOSC, "Wydatki nieregularne", "Zachcianki"];
BZS.WZORZEC = [60, 20, 10, 10];
/** Dawne nazwy części w zapisanych ustawieniach (do 1.0.1 pięć części, w 1.1.x „Inwestycje”). */
BZS.STARE_CZESCI = { "Emerytura": BZS.ODLOZONE_NA_PRZYSZLOSC, "Cele długoterminowe": BZS.ODLOZONE_NA_PRZYSZLOSC,
  "Inwestycje": BZS.ODLOZONE_NA_PRZYSZLOSC };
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

// Własne kategorie klienta: ustawienia.kategorieWlasne = {nazwa: grupa}; grupa „Przychody” oznacza kategorię wpływów.
BZS.GRUPA_PRZYCHODOW = "Przychody";
const wlasneKat = (ustawienia) => Object.entries((ustawienia && ustawienia.kategorieWlasne) || {});

/** Wszystkie kategorie wydatków (z grup i własnych klienta). */

BZS.kategorieWydatkow = function (ustawienia) {
  const wlasne = wlasneKat(ustawienia).filter(([, g]) => g !== BZS.GRUPA_PRZYCHODOW).map(([k]) => k);
  return [...new Set([...Object.values(BZS.GRUPY).flat(), ...wlasne])];
};

BZS.kategoriePrzychodow = function (ustawienia) {
  const wlasne = wlasneKat(ustawienia).filter(([, g]) => g === BZS.GRUPA_PRZYCHODOW).map(([k]) => k);
  return [...new Set([...BZS.PRZYCHODY, ...wlasne])];
};

BZS.czyPrzychod = (kat, ustawienia) => BZS.kategoriePrzychodow(ustawienia).includes(kat);

/** Wszystkie nazwy, których nie wolno nadać nowej kategorii (wbudowane, specjalne i już dodane). */
const zajeteNazwy = (ustawienia) => [...Object.values(BZS.GRUPY).flat(), ...BZS.PRZYCHODY, ...BZS.OSZCZEDNOSCI,
  ...BZS.WEWNETRZNE, BZS.INNE, "Bez kategorii", BZS.POZA, BZS.POMIN, ...wlasneKat(ustawienia).map(([k]) => k)];

/** Dodaje własną kategorię. Zwraca null albo tekst błędu dla klienta. */
BZS.dodajKategorie = function (ustawienia, nazwa, grupa) {
  const n = String(nazwa || "").replace(/\s+/g, " ").trim();
  if (!n) return "Podaj nazwę kategorii.";
  if (n.length > 40) return "Nazwa może mieć najwyżej 40 znaków.";
  if (zajeteNazwy(ustawienia).some((k) => k.toLowerCase() === n.toLowerCase())) return `Kategoria „${n}” już jest.`;
  if (grupa !== BZS.GRUPA_PRZYCHODOW && !(grupa in BZS.GRUPY)) return "Wybierz grupę.";
  ustawienia.kategorieWlasne = ustawienia.kategorieWlasne || {};
  ustawienia.kategorieWlasne[n] = grupa;
  return null;
};

/** Ile reguł i decyzji używa kategorii (własnej kategorii w użyciu nie usuwamy). */
BZS.uzyciaKategorii = function (ustawienia, nazwa) {
  return ustawienia.reguly.filter((r) => r.kategoria === nazwa).length +
    Object.values(ustawienia.decyzje).filter((d) => d.kategoria === nazwa).length;
};

BZS.usunKategorie = function (ustawienia, nazwa) {
  if (BZS.uzyciaKategorii(ustawienia, nazwa)) return false;
  delete ustawienia.kategorieWlasne[nazwa];
  delete ustawienia.czesci[nazwa];
  return true;
};

/** Czy grupa istnieje (grupa wydatków albo „Przychody”). */
BZS.czyGrupa = (g) => g === BZS.GRUPA_PRZYCHODOW || g in BZS.GRUPY;

/** Grupa domyślna kategorii wbudowanej (bez ustawień klienta). */
BZS.grupaDomyslna = function (kat) {
  for (const [g, lista] of Object.entries(BZS.GRUPY)) if (lista.includes(kat)) return g;
  return BZS.INNE;
};

/** Grupa kategorii: własna kategoria klienta, potem kategoria wbudowana przeniesiona przez klienta
 *  (ustawienia.grupyKategorii), potem grupa domyślna. Nieznana grupa (np. z nowszej albo starszej wersji) to „Inne”. */
BZS.grupaKategorii = function (kat, ustawienia) {
  const u = ustawienia || {};
  const zapisana = (u.kategorieWlasne && u.kategorieWlasne[kat]) || (u.grupyKategorii && u.grupyKategorii[kat]);
  if (zapisana) {
    const g = BZS.STARE_GRUPY[zapisana] || zapisana;
    return BZS.czyGrupa(g) ? g : BZS.INNE;
  }
  return BZS.grupaDomyslna(kat);
};

/** Przenosi kategorię wbudowaną do innej grupy (tylko w widokach i sumach grup; kategoria się nie zmienia).
 *  Powrót do grupy domyślnej usuwa wpis. Zwraca null albo tekst błędu. */
BZS.przeniesKategorie = function (ustawienia, kat, grupa) {
  if (!BZS.kategorieWydatkow(null).includes(kat)) return "Wybierz kategorię z listy.";
  if (!(grupa in BZS.GRUPY)) return "Wybierz grupę.";
  ustawienia.grupyKategorii = ustawienia.grupyKategorii || {};
  if (grupa === BZS.grupaDomyslna(kat)) delete ustawienia.grupyKategorii[kat];
  else ustawienia.grupyKategorii[kat] = grupa;
  return null;
};

BZS.czescKategorii = function (kat, ustawienia) {
  const u = ustawienia && ustawienia.czesci && ustawienia.czesci[kat];
  return u || BZS.CZESC_DOMYSLNA[kat] || "Stałe zobowiązania";
};
