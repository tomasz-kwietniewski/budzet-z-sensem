// PKO BP iPKO „Zestawienie operacji” (CSV, przecinek, cudzysłowy, zwykle Windows-1250).
// Z OPISU, NIESPRAWDZONY na prawdziwym pliku klienta. Źródła (publiczne, 30.11.2026):
// github.com/OldValencia/pko-statistics (anonimowe wiersze z prawdziwego eksportu),
// github.com/darekwojciechowski/look-at-the-cash-bubblin data/demo_ipko.csv.
// Po kolumnie „Opis transakcji” są kolumny bez nazwy z polami „Klucz: wartość” (Tytuł, Nazwa odbiorcy,
// Rachunek odbiorcy, Lokalizacja: Adres: X Miasto: Y Kraj: Z, Data wykonania operacji...).
// Blokady („Blokada”, saldo „W rozliczeniu”) pomijamy: wracają później jako operacje zaksięgowane.
// Plik nie podaje numeru własnego rachunku: konto to podfolder w wyciagi/ (np. wyciagi/pko-glowne/).
"use strict";

BZS.szczegolyPko = function (pola) {
  const d = {};
  for (const p of pola) {
    const s = String(p || "").trim().replace(/^'/, "");
    const i = s.indexOf(": ");
    if (i > 0) d[s.slice(0, i).trim()] = s.slice(i + 2).trim();
  }
  return d;
};

BZS.banki.push({
  id: "pko",
  nazwa: "PKO BP (iPKO, z opisu)",
  sprawdzony: false,
  rozpoznaj: ({ tekst }) => !!tekst && /^﻿?"?Data operacji"?,"?Data waluty"?,"?Typ transakcji"?,"?Kwota"?,"?Waluta"?/.test(tekst),
  czytaj({ tekst, nazwa, folder }) {
    const wiersze = BZS.csv(tekst, ",");
    const n = BZS.naglowek(wiersze, { data: /^Data operacji$/, typ: /^Typ transakcji$/, kwota: /^Kwota$/, opis: /^Opis transakcji$/ },
      { dataWal: /^Data waluty$/, waluta: /^Waluta$/, saldo: /^Saldo po transakcji$/ });
    if (!n) throw new BZS.BladFormatu("PKO BP: nie znalazłem nagłówka z kolumnami Data operacji, Typ transakcji, Kwota, Opis transakcji.");
    const [konto, kontoNazwa] = BZS.kontoBezNumeru("pko", "PKO BP", folder);
    const k = n.kol, operacje = [];
    for (const w of wiersze.slice(n.i + 1)) {
      const typ = BZS.kom(w, k.typ);
      if (typ === "Blokada" || BZS.kom(w, k.saldo) === "W rozliczeniu") continue;
      const data = BZS.data(BZS.kom(w, k.data) || BZS.kom(w, k.dataWal));
      const kwotaGr = BZS.kwotaGr(BZS.kom(w, k.kwota));
      if (!data || !Number.isFinite(kwotaGr)) continue;
      const pola = w.slice(k.opis), d = BZS.szczegolyPko(pola);
      const lok = (d["Lokalizacja"] || "").replace(/Kraj:.*$/, "").replace(/Adres:|Miasto:/g, " ");
      const kontrahent = d["Nazwa odbiorcy"] || d["Nazwa nadawcy"] || (d["Lokalizacja"] ? lok : "");
      const tytul = Object.keys(d).length ? (d["Tytuł"] || "") : pola.filter((x) => String(x).trim()).join(" ");
      operacje.push(BZS.op({
        data, kwotaGr, opis: `${kontrahent} ${tytul} ${typ}`, kontrahent, konto, kontoNazwa,
        nrbKontrahenta: d["Rachunek odbiorcy"] || d["Rachunek nadawcy"] || "",
        waluta: BZS.kom(w, k.waluta) || "PLN", bank: "pko", saldoGr: BZS.kwotaGr(BZS.kom(w, k.saldo)),
      }));
    }
    const m = String(nazwa).match(/(\d{2})\.(\d{2})\.(\d{4})\s*-\s*(\d{2})\.(\d{2})\.(\d{4})/);
    const okresy = m ? { [konto]: [`${m[3]}-${m[2]}-${m[1]}`, `${m[6]}-${m[5]}-${m[4]}`] } : BZS.okresyZDat(operacje);
    return { konta: { [konto]: kontoNazwa }, operacje, okresy };
  },
});
