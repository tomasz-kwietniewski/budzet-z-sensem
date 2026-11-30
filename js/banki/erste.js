// Erste Bank Polska (dawny Santander) - historia rachunku CSV, średnik albo przecinek, bez nagłówka:
// 1. wiersz to podsumowanie (data eksportu, data początku, numer rachunku, właściciel, waluta, ...),
// dalej: data księgowania, data operacji, opis, kontrahent, rachunek kontrahenta, kwota, saldo, lp.
// Wzór: budzet-domowy/budzet/parsery.py.
"use strict";

BZS._wierszeErste = function (tekst) {
  const pierwsza = tekst.split(/\r?\n/)[0] || "";
  const sep = (pierwsza.match(/;/g) || []).length >= 3 ? ";" : ",";
  return BZS.csv(tekst, sep).filter((w) => w.some((x) => x.trim()));
};

BZS.banki.push({
  id: "erste",
  nazwa: "Erste / dawny Santander (historia rachunku)",
  sprawdzony: true,
  rozpoznaj({ tekst }) {
    if (!tekst) return false;
    const w = BZS._wierszeErste(tekst.slice(0, 4000))[0] || [];
    return w.length >= 7 && /^\d{4}-\d{2}-\d{2}$/.test(w[0].trim()) && /^\d{2}-\d{2}-\d{4}$/.test(w[1].trim()) &&
      BZS.tylkoCyfry(w[2]).length === 26;
  },
  czytaj({ tekst }) {
    const wiersze = BZS._wierszeErste(tekst);
    const nrb = BZS.tylkoCyfry(wiersze[0][2]);
    const nazwa = `Erste ${nrb.slice(-4)}`;
    const operacje = [];
    for (const w of wiersze.slice(1)) {
      if (w.length < 7) continue;
      const [, dOp, opis, kontrahent, nrbK, kwota, saldo] = w;
      operacje.push(BZS.op({
        data: BZS.data(dOp), opis: `${opis} ${kontrahent}`, kontrahent, konto: nrb, kontoNazwa: nazwa,
        kwotaGr: BZS.kwotaGr(kwota), bank: "erste", nrbKontrahenta: nrbK, saldoGr: BZS.kwotaGr(saldo),
      }));
    }
    const od = BZS.data(wiersze[0][1]), ko = BZS.data(wiersze[0][0]);
    const okresy = od && ko ? { [nrb]: [od, ko] } : BZS.okresyZDat(operacje);
    return { konta: { [nrb]: nazwa }, operacje, okresy };
  },
});
