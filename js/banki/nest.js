// Nest Bank „Historia operacji” (CSV, przecinek, kropka dziesiętna), nagłówek z numerem rachunku i okresem.
// Wzór: budzet-domowy/budzet/parsery_inne.py.
"use strict";

BZS.banki.push({
  id: "nest",
  nazwa: "Nest Bank (Historia operacji)",
  sprawdzony: true,
  rozpoznaj: ({ tekst }) => !!tekst && /^Numer rachunku:\s*\d{26}/.test(tekst) && /^Data księgowania,Data operacji,Rodzaj operacji/m.test(tekst),
  czytaj({ tekst }) {
    const linie = tekst.split(/\r?\n/);
    const nrb = linie[0].match(/(\d{26})/)[1];
    let okres = null;
    for (const l of linie.slice(0, 6)) {
      const m = l.match(/od (\d{4}-\d{2}-\d{2}) do (\d{2}\.\d{2}\.\d{4})/);
      if (m) okres = [m[1], BZS.data(m[2])];
    }
    const start = linie.findIndex((l) => l.startsWith("Data księgowania"));
    const nazwa = `Nest ${nrb.slice(-4)}`;
    const operacje = [];
    for (const w of BZS.csv(linie.slice(start + 1).join("\n"), ",")) {
      if (w.length < 8 || !w[0].trim()) continue;
      const [, dOp, rodzaj, kwota, waluta, kontrahentSur, nrbK, tytul, saldo] = w;
      const kontrahent = BZS.normalizuj(kontrahentSur.replace(/\|/g, " "));
      operacje.push(BZS.op({
        data: BZS.data(dOp), opis: `${kontrahent} ${tytul} ${rodzaj}`, kontrahent, konto: nrb, kontoNazwa: nazwa,
        kwotaGr: BZS.kwotaGr(kwota), waluta: waluta.trim() || "PLN", bank: "nest", nrbKontrahenta: nrbK, saldoGr: BZS.kwotaGr(saldo),
      }));
    }
    const okresy = BZS.okresyZDat(operacje);
    if (okres) okresy[nrb] = okres;
    return { konta: { [nrb]: nazwa }, operacje, okresy };
  },
});
