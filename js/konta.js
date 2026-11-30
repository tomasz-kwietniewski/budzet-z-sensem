// Konta klienta: role i wykrywanie rachunków własnych.
"use strict";

BZS.ROLE = {
  codzienne: "Codzienne - z niego wydajesz (także karta kredytowa)",
  oszczednosci: "Oszczędności - fundusz awaryjny, wydatków nieregularnych, poduszka, cele",
  emerytura: "Emerytura - IKE, IKZE, PPK",
  inwestycje: "Inwestycje - pozostałe",
  partner: "Konto partnera (poza importem)",
  firma: "Konto firmowe",
  poza: "Poza budżetem",
};
BZS.ROLE_ODLOZONE = ["oszczednosci", "emerytura", "inwestycje"];

/** Nowe, puste ustawienia (jedyny stan narzędzia, zapisywany do budzet-ustawienia.json). */
BZS.noweUstawienia = () => ({ wersja: 1, konta: {}, reguly: [], decyzje: {}, formaty: [], czesci: {},
  kategorieWlasne: {}, prog: 500000 });

/** Rola konta: z ustawień; konto z plików bez ustawionej roli jest codzienne; obce konto - brak roli. */
BZS.rolaKonta = function (id, ustawienia, kontaZPlikow) {
  const k = id && ustawienia.konta[id];
  if (k && k.rola) return k.rola;
  return kontaZPlikow && kontaZPlikow.has(id) ? "codzienne" : null;
};

/** Część zen dla odłożonych na konto (emerytura do „Emerytury”, reszta do „Celów długoterminowych”,
 *  chyba że klient przypisał konto inaczej, np. fundusz wydatków nieregularnych). */
BZS.czescKonta = function (id, ustawienia) {
  const k = ustawienia.konta[id] || {};
  if (k.czesc) return k.czesc;
  return k.rola === "emerytura" ? "Emerytura" : "Cele długoterminowe";
};

/**
 * Konta do kreatora: rachunki z plików (z bankiem i liczbą operacji) oraz rachunki kontrahentów,
 * które wyglądają na własne (przelewy w obie strony, w opisie słowa „własny” albo to samo nazwisko).
 */
BZS.wykryjKonta = function (pliki, operacje) {
  const zPlikow = {};
  for (const p of pliki) {
    for (const [id, nazwa] of Object.entries(p.konta || {})) {
      zPlikow[id] = zPlikow[id] || { id, nazwa, bank: p.bank, liczba: 0, zPliku: true };
    }
  }
  for (const o of operacje) if (zPlikow[o.konto]) zPlikow[o.konto].liczba++;
  const kandydaci = {};
  for (const o of operacje) {
    const n = o.nrbKontrahenta;
    if (!n || zPlikow[n]) continue;
    const k = kandydaci[n] = kandydaci[n] || { id: n, nazwa: "", wplywy: 0, wyplaty: 0, wlasny: 0, liczba: 0 };
    k.liczba++;
    if (o.kwotaGr > 0) k.wplywy++; else k.wyplaty++;
    if (/W[ŁL]ASN|OSZCZ|IKE|IKZE|LOKAT|MAKLER/i.test(o.opis) || BZS.WEWNETRZNE.includes(o.kategoriaBanku)) k.wlasny++;
    if (!k.nazwa && o.kontrahent) k.nazwa = o.kontrahent;
  }
  const podejrzane = Object.values(kandydaci).filter((k) => k.wlasny > 0 || (k.wplywy > 0 && k.wyplaty > 0 && k.liczba >= 3))
    .sort((a, b) => b.liczba - a.liczba).map((k) => ({ id: k.id, nazwa: k.nazwa || "Rachunek ..." + k.id.slice(-4),
      liczba: k.liczba, zPliku: false }));
  return [...Object.values(zPlikow), ...podejrzane];
};
