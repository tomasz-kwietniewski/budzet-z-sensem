// Eksport i import reguł („budzet-reguly.json”): same reguły i przypisania kategorii do części zen budżetu,
// bez kwot, dat, opisów transakcji i numerów własnych rachunków. Reguły po numerze rachunku odbiorcy
// mogą wskazywać osobę prywatną, dlatego przed zapisem klient widzi listę i może je pominąć.
"use strict";

BZS.PLIK_REGUL = "budzet-reguly.json";

/** Reguły klienta do eksportu (reguły z importu nie wracają do pliku). */
BZS.regulyDoEksportu = (ustawienia) => ustawienia.reguly.filter((r) => r.zrodlo !== "import");

/** wybrane: indeksy z BZS.regulyDoEksportu; bezNrb: pomiń reguły po rachunku. */
BZS.eksportujReguly = function (ustawienia, { wybrane, bezNrb } = {}) {
  const reguly = BZS.regulyDoEksportu(ustawienia)
    .filter((r, i) => (!wybrane || wybrane.has(i)) && !(bezNrb && r.klucz.nrb))
    .map((r) => ({ klucz: r.klucz, kategoria: r.kategoria, ...(r.typ ? { typ: r.typ } : {}) }));
  return { wersja: 1, typ: "budzet-reguly", reguly, czesci: { ...ustawienia.czesci }, kategorieWlasne: { ...ustawienia.kategorieWlasne },
    grupyKategorii: { ...(ustawienia.grupyKategorii || {}) } };
};

/**
 * Dokłada reguły z pliku. Reguła klienta z tym samym kluczem wygrywa (różnica trafia na listę), wcześniej
 * zaimportowana reguła z tym samym kluczem jest zastępowana. Przypisania części tylko dla kategorii,
 * których klient sam nie przypisał. Zwraca {dodane, zastapione, konflikty: [{opis, twoja, zPliku}]}.
 */
BZS.importujReguly = function (ustawienia, dane) {
  if (!dane || dane.typ !== "budzet-reguly" || !Array.isArray(dane.reguly)) {
    throw new BZS.BladFormatu("To nie jest plik reguł z Budżetu z sensem (budzet-reguly.json).");
  }
  const klucz = (r) => JSON.stringify(r.klucz);
  const wynik = { dodane: 0, zastapione: 0, konflikty: [] };
  for (const r of dane.reguly) {
    if (!r || !r.klucz || !r.kategoria || !(r.klucz.nrb || r.klucz.sprzedawca || r.klucz.tytul)) continue;
    const twoja = ustawienia.reguly.find((x) => x.zrodlo !== "import" && klucz(x) === klucz(r));
    if (twoja) {
      if (twoja.kategoria !== r.kategoria) wynik.konflikty.push({ opis: BZS.opisKlucza(r.klucz), twoja: twoja.kategoria, zPliku: r.kategoria });
      continue;
    }
    const przed = ustawienia.reguly.length;
    ustawienia.reguly = ustawienia.reguly.filter((x) => !(x.zrodlo === "import" && klucz(x) === klucz(r)));
    if (ustawienia.reguly.length < przed) wynik.zastapione++; else wynik.dodane++;
    ustawienia.reguly.push({ klucz: r.klucz, kategoria: r.kategoria, ...(r.typ ? { typ: r.typ } : {}), zrodlo: "import" });
  }
  for (const [kat, czesc] of Object.entries(dane.czesci || {})) {
    if (!(kat in ustawienia.czesci) && [...BZS.CZESCI, BZS.DOBROCZYNNOSC].includes(czesc)) ustawienia.czesci[kat] = czesc;
  }
  const grupa = (g) => BZS.STARE_GRUPY[g] || g;
  for (const [kat, g] of Object.entries(dane.kategorieWlasne || {})) {
    if (!(kat in ustawienia.kategorieWlasne) && BZS.czyGrupa(grupa(g))) ustawienia.kategorieWlasne[kat] = grupa(g);
  }
  // przeniesienia kategorii wbudowanych tylko tam, gdzie klient sam niczego nie przeniósł
  ustawienia.grupyKategorii = ustawienia.grupyKategorii || {};
  for (const [kat, g] of Object.entries(dane.grupyKategorii || {})) {
    if (!(kat in ustawienia.grupyKategorii) && grupa(g) in BZS.GRUPY) ustawienia.grupyKategorii[kat] = grupa(g);
  }
  return wynik;
};
