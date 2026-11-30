// Bank Millennium „Historia transakcji” (CSV, przecinek, daty RRRR-MM-DD, osobno obciążenia i uznania).
// Z OPISU, NIESPRAWDZONY na prawdziwym pliku klienta. Źródło (publiczne, 30.11.2026):
// github.com/firefly-iii/import-configurations pl/millenium/default.json. Kolumny czytane po nazwach.
"use strict";

BZS.banki.push({
  id: "millennium",
  nazwa: "Millennium (z opisu)",
  sprawdzony: false,
  rozpoznaj: ({ tekst }) => {
    const p = (tekst || "").slice(0, 2000);
    return /Data rozliczenia/.test(p) && /Obci[aą][zż]enia/.test(p) && /Uznania/.test(p);
  },
  czytaj({ tekst, folder }) {
    const wiersze = BZS.csv(tekst, BZS.wykryjSeparator(tekst));
    const n = BZS.naglowek(wiersze, { data: /^Data transakcji$/, obc: /^Obci[aą][zż]enia$/, uzn: /^Uznania$/ },
      { wlasny: /^Numer rachunku/, rodzaj: /^Rodzaj/, nrb: /^Na konto|Z konta/, kontrahent: /^Odbiorca|Zleceniodawca/, opis: /^Opis$/, waluta: /^Waluta$/, saldo: /^Saldo$/ });
    if (!n) throw new BZS.BladFormatu("Millennium: nie znalazłem nagłówka z kolumnami Data transakcji, Obciążenia, Uznania.");
    const k = n.kol, operacje = [], konta = {};
    for (const w of wiersze.slice(n.i + 1)) {
      const data = BZS.data(BZS.kom(w, k.data));
      const ob = BZS.kwotaGr(BZS.kom(w, k.obc)), uz = BZS.kwotaGr(BZS.kom(w, k.uzn));
      const kwotaGr = (Number.isFinite(uz) ? Math.abs(uz) : 0) - (Number.isFinite(ob) ? Math.abs(ob) : 0);
      if (!data || !kwotaGr) continue;
      const nr = BZS.tylkoCyfry(BZS.kom(w, k.wlasny));
      const [konto, kontoNazwa] = nr.length === 26 ? [nr, `Millennium ${nr.slice(-4)}`] : BZS.kontoBezNumeru("millennium", "Millennium", folder);
      konta[konto] = kontoNazwa;
      const kontrahent = BZS.kom(w, k.kontrahent);
      operacje.push(BZS.op({
        data, kwotaGr, opis: `${kontrahent} ${BZS.kom(w, k.opis)} ${BZS.kom(w, k.rodzaj)}`, kontrahent, konto, kontoNazwa,
        nrbKontrahenta: BZS.kom(w, k.nrb), waluta: BZS.kom(w, k.waluta) || "PLN", bank: "millennium", saldoGr: BZS.kwotaGr(BZS.kom(w, k.saldo)),
      }));
    }
    return { konta, operacje, okresy: BZS.okresyZDat(operacje) };
  },
});
