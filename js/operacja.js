// Model operacji: jeden wiersz z wyciągu, po odczytaniu przez parser banku.
"use strict";

/**
 * Operacja z pliku banku. Kwota w groszach (ujemna = obciążenie), data „RRRR-MM-DD”.
 * `konto` to numer własnego rachunku (26 cyfr albo inny identyfikator, np. IBAN LT), a gdy bank go
 * nie podaje - „folder:<nazwa podfolderu w wyciagi/>”.
 */
BZS.op = function (o) {
  return {
    data: o.data,
    kwotaGr: o.kwotaGr,
    waluta: o.waluta || "PLN",
    opis: BZS.normalizuj(o.opis),
    kontrahent: BZS.normalizuj(o.kontrahent || ""),
    nrbKontrahenta: o.nrbKontrahenta && BZS.tylkoCyfry(o.nrbKontrahenta).length === 26 ? BZS.tylkoCyfry(o.nrbKontrahenta) : null,
    konto: o.konto,
    kontoNazwa: o.kontoNazwa || "",
    kategoriaBanku: o.kategoriaBanku || "",
    bank: o.bank,
    nierozliczona: !!o.nierozliczona,
    saldoGr: Number.isFinite(o.saldoGr) ? o.saldoGr : null,
  };
};

/** Okres od pierwszej do ostatniej daty operacji, osobno dla każdego konta. */
BZS.okresyZDat = function (operacje) {
  const okresy = {};
  for (const o of operacje) {
    const [od, ko] = okresy[o.konto] || [o.data, o.data];
    okresy[o.konto] = [o.data < od ? o.data : od, o.data > ko ? o.data : ko];
  }
  return okresy;
};

/** Okres z nazwy pliku „..._RRRR-MM-DD_(do_)RRRR-MM-DD...” albo null. */
BZS.okresZNazwy = function (nazwa) {
  const m = String(nazwa).match(/(\d{4}-\d{2}-\d{2})_(?:do_)?(\d{4}-\d{2}-\d{2})/);
  return m ? [m[1], m[2]] : null;
};

/** Błąd formatu pliku z czytelnym komunikatem dla klienta. */
BZS.BladFormatu = class BladFormatu extends Error {};

/**
 * Szuka wiersza nagłówka, w którym są wszystkie wymagane kolumny (wyrażenia regularne na nazwę kolumny).
 * Parsery „z opisu” czytają kolumny po nazwach, nie po pozycjach, więc przestawiona albo dodatkowa
 * kolumna w eksporcie banku nie psuje odczytu. Zwraca {i, kol: {klucz: indeks albo -1}, nag} albo null.
 */
BZS.naglowek = function (wiersze, wymagane, opcjonalne) {
  for (let i = 0; i < Math.min(wiersze.length, 60); i++) {
    const nag = (wiersze[i] || []).map((x) => String(x === null || x === undefined ? "" : x).replace(/^﻿/, "").trim());
    const kol = {};
    let ok = true;
    for (const [k, re] of Object.entries(wymagane)) {
      kol[k] = nag.findIndex((h) => re.test(h));
      if (kol[k] < 0) { ok = false; break; }
    }
    if (!ok) continue;
    for (const [k, re] of Object.entries(opcjonalne || {})) kol[k] = nag.findIndex((h) => re.test(h));
    return { i, kol, nag };
  }
  return null;
};

/** Komórka wiersza: liczba bez zmian, tekst przycięty, pusty tekst, gdy kolumny nie ma. */
BZS.kom = (w, j) => (j === undefined || j < 0 || w[j] === undefined || w[j] === null ? "" : typeof w[j] === "number" ? w[j] : String(w[j]).trim());

/** Konto dla banków, które nie zapisują numeru własnego rachunku: podfolder w wyciagi/ albo nazwa banku. */
BZS.kontoBezNumeru = (id, nazwa, folder) => (folder ? ["folder:" + folder, `${nazwa} (${folder})`] : [id, nazwa]);
