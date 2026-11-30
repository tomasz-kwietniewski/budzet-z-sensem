// Nakładające się eksporty tego samego konta i stabilne identyfikatory operacji.
// Wzór: budzet-domowy/budzet/raport.py scal_wg_pokrycia.
"use strict";

/**
 * Banki nie dają identyfikatorów operacji, więc nie da się dopasować pojedynczych wierszy. Plik
 * wyeksportowany później (późniejszy koniec okresu, potem nowszy plik, potem nazwa) jest dla swojego
 * okresu źródłem prawdy na każdym koncie: zastępuje starsze wiersze z tych dni (np. nierozliczone
 * rozliczonymi). Dwie identyczne operacje w jednym pliku zostają obie.
 */
BZS.scal = function (pliki) {
  const koniec = (p) => Object.values(p.okresy || {}).reduce((m, [, ko]) => (ko > m ? ko : m), "");
  const kolejne = [...pliki].sort((a, b) =>
    koniec(b).localeCompare(koniec(a)) || (b.zmieniony || 0) - (a.zmieniony || 0) || String(b.nazwa).localeCompare(String(a.nazwa)));
  const pokryte = {};
  const wynik = [];
  for (const p of kolejne) {
    for (const o of p.operacje) {
      const okresy = pokryte[o.konto] || [];
      if (!okresy.some(([od, ko]) => o.data >= od && o.data <= ko)) wynik.push(o);
    }
    for (const [konto, okres] of Object.entries(p.okresy || {})) (pokryte[konto] = pokryte[konto] || []).push(okres);
  }
  wynik.sort((a, b) => a.data.localeCompare(b.data) || String(a.konto).localeCompare(String(b.konto)) || a.kwotaGr - b.kwotaGr);
  BZS.nadajId(wynik);
  return wynik;
};

/** Identyfikator: skrót z konta, daty, kwoty i opisu, plus numer kolejnej identycznej operacji. */
BZS.nadajId = function (operacje) {
  const licznik = {};
  for (const o of operacje) {
    const klucz = `${o.konto}|${o.data}|${o.kwotaGr}|${o.opis.toUpperCase()}`;
    licznik[klucz] = (licznik[klucz] || 0) + 1;
    o.id = BZS.skrot(klucz + "|" + licznik[klucz]) + BZS.skrot(klucz.split("").reverse().join("")).slice(0, 4);
  }
  return operacje;
};
