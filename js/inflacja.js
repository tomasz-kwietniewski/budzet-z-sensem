// Inflacja: poziom cen z wskaźników GUS „Grudzień poprzedniego roku = 100” połączonych rok po roku
// (dokładniej niż mnożenie wskaźników miesiąc do miesiąca, które GUS podaje z jednym miejscem po przecinku).
// Tabela wbudowana: dane/inflacja-gus.js (odświeża ją narzedzia/gus-do-js.js). Nowszy plik CSV z GUS wczytany
// w widoku „Inflacja” (zapisany w ustawieniach) albo wrzucony do podfolderu wyciagi zastępuje ją.
"use strict";

const GRUDZIEN_GUS = "Grudzień poprzedniego roku = 100";

/** Czy tekst to plik GUS z miesięcznymi wskaźnikami cen (CSV ze średnikami). */
BZS.czyPlikGus = (tekst) => !!tekst && tekst.slice(0, 3000).includes(GRUDZIEN_GUS) && /Wskaźnik cen towarów i usług konsumpcyjnych/.test(tekst.slice(0, 3000));

/** Tabela {rok: [12 wskaźników albo null]} z pliku CSV GUS, od 2005 r. */
BZS.tabelaZGus = function (tekst) {
  const t = {};
  for (const w of BZS.csv(tekst, ";")) {
    if (w.length < 6 || w[2] !== GRUDZIEN_GUS || !String(w[5]).trim()) continue;
    const r = +w[3], m = +w[4], v = parseFloat(String(w[5]).replace(",", "."));
    if (r < 2005 || !(m >= 1 && m <= 12) || !Number.isFinite(v)) continue;
    (t[r] = t[r] || Array(12).fill(null))[m - 1] = v;
  }
  return t;
};

/** Ostatni miesiąc z danymi w tabeli („RRRR-MM”) albo null. */
BZS.ostatniGus = function (tabela) {
  let ost = null;
  for (const [r, ms] of Object.entries(tabela)) ms.forEach((v, i) => { const k = `${r}-${String(i + 1).padStart(2, "0")}`; if (v !== null && (!ost || k > ost)) ost = k; });
  return ost;
};

/** Poziom cen {RRRR-MM: liczba}, grudzień 2004 = 100. */
BZS.poziomCen = function (tabela) {
  const wynik = {}, lata = Object.keys(tabela).map(Number).sort((a, b) => a - b);
  let baza = 100;
  for (const r of lata) {
    const ms = tabela[r];
    ms.forEach((v, i) => { if (v !== null) wynik[`${r}-${String(i + 1).padStart(2, "0")}`] = (baza * v) / 100; });
    if (ms[11] === null) break;
    baza = (baza * ms[11]) / 100;
  }
  return wynik;
};

/**
 * Przelicznik na ceny z miesiąca `cel` (domyślnie ostatniego w tabeli): kwota z miesiąca m razy poziom(cel)/poziom(m).
 * Miesiące nowsze niż tabela biorą ostatni znany poziom. Zwraca {mnoznik(m), ceny: "RRRR-MM"}.
 */
BZS.przelicznikCen = function (tabela, cel) {
  const poziom = BZS.poziomCen(tabela), ost = BZS.ostatniGus(tabela);
  const ceny = cel && poziom[cel] ? cel : ost;
  const p = (m) => poziom[m] || (m > ost ? poziom[ost] : null);
  return { ceny, mnoznik: (m) => { const x = p(m); return x ? poziom[ceny] / x : null; } };
};

/** Strona GUS z plikiem CSV (instrukcja aktualizacji w widoku „Inflacja”). */
BZS.ADRES_GUS = "https://stat.gov.pl/obszary-tematyczne/ceny-handel/wskazniki-cen/wskazniki-cen-towarow-i-uslug-konsumpcyjnych-pot-inflacja-/miesieczne-wskazniki-cen-towarow-i-uslug-konsumpcyjnych-od-1982-roku/";

/**
 * Ostatni miesiąc („RRRR-MM”), który GUS powinien już mieć opublikowany: wskaźniki za miesiąc ukazują się
 * około połowy następnego, więc do 15. dnia liczymy dwa miesiące wstecz, potem jeden.
 */
BZS.oczekiwanyGus = function (dzis) {
  const d = dzis || new Date(), x = new Date(d.getFullYear(), d.getMonth() - (d.getDate() >= 16 ? 1 : 2), 1);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`;
};

/** Tabela w użyciu: z pliku GUS klienta, gdy jest nowsza niż wbudowana. */
BZS.tabelaCen = function (zKlienta) {
  if (zKlienta && BZS.ostatniGus(zKlienta) && BZS.ostatniGus(zKlienta) >= BZS.GUS_OSTATNI) return zKlienta;
  return BZS.GUS;
};
