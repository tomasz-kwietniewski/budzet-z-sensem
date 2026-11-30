// ZEN „Account Statement” (CSV, przecinek, kropka dziesiętna, daty po angielsku).
// Wzór: budzet-domowy/budzet/parsery_inne.py.
"use strict";

BZS.banki.push({
  id: "zen",
  nazwa: "ZEN (Account Statement)",
  sprawdzony: true,
  rozpoznaj: ({ tekst }) => !!tekst && /Account Statement/.test(tekst.slice(0, 300)) && /^Date,Transaction type,Description,Settlement amount/m.test(tekst),
  czytaj({ tekst }) {
    const linie = tekst.split(/\r?\n/);
    const iban = linie.slice(0, 40).find((l) => l.startsWith("Local IBAN"));
    const nrb = iban ? BZS.tylkoCyfry(iban.split(":")[1]) : "";
    if (nrb.length !== 26) throw new BZS.BladFormatu("ZEN: brak numeru rachunku („Local IBAN”) w nagłówku.");
    const d = linie.slice(0, 6).map((l) => l.match(/^Date: (.+) to (.+)$/)).find(Boolean);
    const start = linie.findIndex((l) => l.startsWith("Date,Transaction type"));
    const nazwa = `ZEN ${nrb.slice(-4)}`;
    const operacje = [];
    for (const w of BZS.csv(linie.slice(start + 1).join("\n"), ",")) {
      if (w.length < 12 || !/^\d{1,2} [A-Za-z]{3} \d{4}$/.test(w[0].trim())) continue;
      const [data, typOp, opis, kwota, waluta] = w;
      const pelny = `${opis} (${typOp})`;
      operacje.push(BZS.op({
        data: BZS.data(data), opis: pelny, konto: nrb, kontoNazwa: nazwa, kwotaGr: BZS.kwotaGr(kwota),
        waluta: waluta.trim() || "PLN", bank: "zen", nrbKontrahenta: BZS.nrbZOpisu(pelny, nrb),
      }));
    }
    return { konta: { [nrb]: nazwa }, operacje, okresy: d ? { [nrb]: [BZS.data(d[1]), BZS.data(d[2])] } : BZS.okresyZDat(operacje) };
  },
});
