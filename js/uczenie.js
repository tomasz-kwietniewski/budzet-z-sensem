// Uczenie: nazwa sprzedawcy z opisu, klucz reguły z kliknięcia „to jest X”, słownik z historii.
// Wzór: budzet-domowy/budzet/klasyfikacja.py (SlownikSprzedawcow, UczenieKontrahentow, _BRAMKI).
"use strict";

// Pośrednicy płatności: jeden rachunek obsługuje wiele sklepów, więc numer rachunku nic nie mówi o celu.
BZS.BRAMKI = /^\s*(PAYPRO|PAYPO|PAYU|BLUE MEDIA|AUTOPAY|DOTPAY|PRZELEWY24|TPAY|KRAJOWY INTEGRATOR|ZEN\.COM|THE CURRENCY CLOUD|REVOLUT|ALLEGRO|PAYPAL|STRIPE|ADYEN|ESPAGO|IMOJE)|\bIMOJE\b|\bPRZELEWY24\b|\bPAYU\b|\bTPAY\b/i;
BZS.czyBramka = (op) => BZS.BRAMKI.test(op.kontrahent || "") || BZS.BRAMKI.test(op.opis);

const SZUM_OPISU = [
  /ZAKUP PRZY U[ŻZ]YCIU KARTY( W KRAJU| ZA GRANIC[AĄ])?/g, /P[ŁL]ATNO[ŚS][ĆC] KART[ĄA]/g, /TRANSAKCJA KART[ĄA] P[ŁL]ATNICZ[ĄA]/g,
  /TRANSAKCJA NIEROZLICZONA/g, /\bDOP\.?\s*MC\b/g, /\bMC\b/g, /\bBLIK\b/g, /ZAKUP BLIK/g, /\bPRZELEW (ZEWN[ĘE]TRZNY|WEWN[ĘE]TRZNY|KRAJOWY|PRZYCHODZ[ĄA]CY|WYCHODZ[ĄA]CY)\b/g,
  /\bE-?COMMERCE\b/g, /\bREF:?\s*\S+/g, /\(US[ŁL]UGODAWCA\)|\((CARD PAYMENT|TOP-UP|TRANSFER)\)/g,
  /\d+[.,]\d{2}\s*(PLN|EUR|USD|GBP|CHF)\b/g, /\b\d{2}[-./]\d{2}[-./]\d{2,4}\b/g, /\b\d{4}[-./]\d{2}[-./]\d{2}\b/g,
  /[*X]{2,}\d*/g, /\b\d{4,}\b/g,
];
const POMIJANE_SLOWA = new Set(["ZAKUP", "ZWROT", "ANULOWANIE", "KOREKTA", "PRZY", "KARTY", "KRAJU", "INTERNET",
  "TRANSAKCJA", "PRZELEW", "SKLEP", "WARSZAWA", "POLSKA", "POLAND", "KRAKÓW", "WROCŁAW", "POZNAŃ", "GDAŃSK", "ŁÓDŹ",
  "CARD", "NULL", "PAYMENT", "PLN"]);

/** Nazwa sprzedawcy lub odbiorcy do reguły: kontrahent z pliku, a gdy go nie ma - opis bez szumu. */
BZS.sprzedawca = function (op) {
  let t = (op.kontrahent || op.opis || "").toUpperCase();
  if (!op.kontrahent) for (const re of SZUM_OPISU) t = t.replace(re, " ");
  t = t.replace(/\(.*?\)/g, " ").replace(/[^A-ZĄĆĘŁŃÓŚŹŻ0-9.&\- ]/g, " ");
  const slowa = t.split(/\s+/).filter((w) => w.length >= 2 && !POMIJANE_SLOWA.has(w) && /[A-ZĄĆĘŁŃÓŚŹŻ]{2}/.test(w));
  return slowa.slice(0, 3).join(" ");
};

/** Klucz reguły dla operacji: rachunek kontrahenta, a dla bramek płatności i operacji bez rachunku - sprzedawca. */
BZS.kluczReguly = function (op) {
  if (op.nrbKontrahenta && !BZS.czyBramka(op)) return { nrb: op.nrbKontrahenta };
  return { sprzedawca: BZS.sprzedawca(op) };
};

BZS.opisKlucza = (klucz) => klucz.nrb ? "rachunek ..." + klucz.nrb.slice(-6) : klucz.sprzedawca ? `„${klucz.sprzedawca}”` : `tytuł „${klucz.tytul}”`;

BZS.pasujeRegula = function (r, op) {
  const k = r.klucz || {};
  if (k.nrb) return op.nrbKontrahenta === k.nrb && !BZS.czyBramka(op);
  if (k.sprzedawca) return !!k.sprzedawca && BZS.sprzedawca(op) === k.sprzedawca;
  if (k.tytul) return op.opis.toUpperCase().includes(String(k.tytul).toUpperCase());
  return false;
};

/** Zapamiętuje regułę „to jest X” (zastępuje wcześniejszą regułę z tym samym kluczem). */
BZS.dodajRegule = function (ustawienia, op, kategoria, typ) {
  const klucz = BZS.kluczReguly(op);
  const ten = (r) => JSON.stringify(r.klucz) === JSON.stringify(klucz) && r.zrodlo !== "import";
  ustawienia.reguly = ustawienia.reguly.filter((r) => !ten(r));
  ustawienia.reguly.unshift({ klucz, kategoria, ...(typ ? { typ } : {}), zrodlo: "klient" });
  return klucz;
};

/**
 * Słownik z historii: sprzedawca, który w innych operacjach miał już kategorię (z banku albo nadaną przez
 * klienta), dostaje ją też w operacjach bez kategorii. Wymaga min. 2 operacji i 80% zgodności.
 */
BZS.slownikSprzedawcow = function (operacje) {
  const licznik = {};
  for (const o of operacje) {
    if (o.kwotaGr >= 0 || o.typ !== "wydatek" || !o.kategoria || o.kategoria === "Bez kategorii" || o.kategoria === "Gotówka") continue;
    const s = BZS.sprzedawca(o);
    if (!s) continue;
    const c = licznik[s] = licznik[s] || {};
    c[o.kategoria] = (c[o.kategoria] || 0) + 1;
  }
  const slownik = {};
  for (const [s, c] of Object.entries(licznik)) {
    const [kat, n] = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
    const razem = Object.values(c).reduce((a, b) => a + b, 0);
    if (n >= 2 && n / razem >= 0.8) slownik[s] = { kategoria: kat, n, razem };
  }
  return slownik;
};

/** Kategoria po rachunku odbiorcy znana z historii (min. 2 zgodne płatności, 80%; bez bramek płatności). */
BZS.wiedzaORachunkach = function (operacje) {
  const licznik = {};
  for (const o of operacje) {
    if (!o.nrbKontrahenta || o.kwotaGr >= 0 || BZS.czyBramka(o) || o.typ !== "wydatek" || !o.kategoria || o.kategoria === "Bez kategorii") continue;
    const c = licznik[o.nrbKontrahenta] = licznik[o.nrbKontrahenta] || {};
    c[o.kategoria] = (c[o.kategoria] || 0) + 1;
  }
  const wiedza = {};
  for (const [nrb, c] of Object.entries(licznik)) {
    const [kat, n] = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
    const razem = Object.values(c).reduce((a, b) => a + b, 0);
    if (n >= 2 && n / razem >= 0.8) wiedza[nrb] = { kategoria: kat, n, razem };
  }
  return wiedza;
};
