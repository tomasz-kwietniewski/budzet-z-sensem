// Formaty opisane przez klienta w kreatorze kolumn: propozycja kolumn, odczyt wg opisu, anonimizacja podglądu.
// Opis formatu nie zawiera danych: tylko nagłówki (do rozpoznania) i numery kolumn.
"use strict";

BZS._wierszeWejscia = (wejscie) => wejscie.wiersze || BZS.csv(wejscie.tekst || "");
BZS._komorka = (w, i) => (i === null || i === undefined || i < 0 ? "" : w[i] === undefined ? "" : w[i]);
BZS._jakData = (v) => (typeof v === "number" && v > 20000 && v < 80000 ? BZS._dataSeryjna(v) : BZS.data(v));

/** Propozycja formatu na podstawie pierwszych wierszy pliku (do pokazania w kreatorze). */
BZS.formatZWierszy = function (wiersze) {
  let naglowek = -1;
  for (let i = 0; i < Math.min(wiersze.length - 1, 40); i++) {
    const w = wiersze[i] || [], nast = wiersze[i + 1] || [];
    if (w.filter((x) => String(x).trim()).length >= 3 && nast.some((x) => BZS._jakData(x))) { naglowek = i; break; }
  }
  const nag = (wiersze[naglowek] || []).map((x) => String(x).trim());
  const dane = wiersze.slice(naglowek + 1, naglowek + 15);
  const szukaj = (re) => nag.findIndex((h) => re.test(h));
  const liczbowa = (i) => dane.filter((w) => Number.isFinite(BZS.kwotaGr(BZS._komorka(w, i)))).length >= Math.min(2, dane.length);
  let data = szukaj(/^data/i);
  if (data < 0) data = nag.findIndex((_, i) => dane.some((w) => BZS._jakData(BZS._komorka(w, i))));
  const kolumny = {
    data,
    kwota: szukaj(/kwota|amount|warto/i),
    obciazenia: szukaj(/obci[aą]|wydatk|debet|winien/i),
    uznania: szukaj(/uznani|wp[lł]yw|kredyt|ma$/i),
    opis: szukaj(/opis|tytu|szczeg|description/i),
    kontrahent: szukaj(/kontrahent|odbiorca|nadawca|nazwa|beneficjent/i),
    nrbKontrahenta: szukaj(/rachun.*kontrah|konto.*kontrah|iban/i),
    kategoria: szukaj(/kategor/i),
  };
  if (kolumny.kwota >= 0 && !liczbowa(kolumny.kwota)) kolumny.kwota = -1;
  if (kolumny.kwota < 0 && kolumny.obciazenia < 0) kolumny.kwota = nag.findIndex((_, i) => i !== data && liczbowa(i));
  return { naglowek, rozpoznanie: nag.filter(Boolean), kolumny };
};

/** Indeks wiersza nagłówka zgodnego z opisem formatu albo -1. */
BZS._naglowekFormatu = function (wiersze, format) {
  const wzor = format.rozpoznanie.join("|");
  return wiersze.slice(0, 60).findIndex((w) => (w || []).map((x) => String(x).trim()).filter(Boolean).join("|") === wzor);
};

BZS.dopasujFormat = function (wejscie, formaty) {
  if (!formaty.length) return null;
  const wiersze = BZS._wierszeWejscia(wejscie);
  return formaty.find((f) => BZS._naglowekFormatu(wiersze, f) >= 0) || null;
};

BZS.czytajWgFormatu = function (wejscie, format) {
  const wiersze = BZS._wierszeWejscia(wejscie);
  const start = BZS._naglowekFormatu(wiersze, format);
  const k = format.kolumny;
  const konto = format.konto || (wejscie.folder ? "folder:" + wejscie.folder : "format:" + format.nazwa);
  const kontoNazwa = format.nazwa + (wejscie.folder ? " (" + wejscie.folder + ")" : "");
  const operacje = [];
  for (const w of wiersze.slice(start + 1)) {
    const data = BZS._jakData(BZS._komorka(w, k.data));
    if (!data) continue;
    let kwotaGr;
    if (k.kwota >= 0) kwotaGr = BZS.kwotaGr(BZS._komorka(w, k.kwota));
    else {
      const ob = BZS.kwotaGr(BZS._komorka(w, k.obciazenia)), uz = BZS.kwotaGr(BZS._komorka(w, k.uznania));
      kwotaGr = (Number.isFinite(uz) ? Math.abs(uz) : 0) - (Number.isFinite(ob) ? Math.abs(ob) : 0);
    }
    if (!Number.isFinite(kwotaGr) || kwotaGr === 0) continue;
    const kontrahent = String(BZS._komorka(w, k.kontrahent));
    operacje.push(BZS.op({
      data, kwotaGr, opis: `${BZS._komorka(w, k.opis)} ${kontrahent}`, kontrahent, konto, kontoNazwa,
      nrbKontrahenta: BZS._komorka(w, k.nrbKontrahenta), kategoriaBanku: String(BZS._komorka(w, k.kategoria)).trim(),
      bank: "wlasny",
    }));
  }
  return { konta: { [konto]: kontoNazwa }, operacje, okresy: BZS.okresyZDat(operacje) };
};

/** Podgląd pliku do wysłania: nagłówek bez zmian, w pozostałych wierszach litery i cyfry losowe. */
BZS.anonimizuj = function (wiersze, naglowek) {
  const litery = "abcdefghijklmnopqrstuvwxyz";
  const zmien = (s) => String(s).replace(/[0-9]/g, () => String(Math.floor(Math.random() * 10)))
    .replace(/[A-Za-ząćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, (z) => {
      const l = litery[Math.floor(Math.random() * 26)];
      return z === z.toUpperCase() ? l.toUpperCase() : l;
    });
  return wiersze.map((w, i) => (i === naglowek ? w : (w || []).map(zmien)));
};
