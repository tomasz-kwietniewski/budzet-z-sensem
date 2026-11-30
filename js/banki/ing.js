// ING Bank Śląski „Lista transakcji” (CSV, średnik, Windows-1250, ok. 20 wierszy wstępu i wiersz stopki).
// Z OPISU, NIESPRAWDZONY na prawdziwym pliku klienta. Źródło (publiczne, 30.11.2026): github.com/marekk13/ing2excel.
// Kolumny czytane po nazwach. Wiersze bez kwoty transakcji (same blokady) pomijamy.
// Numer własnego rachunku: pierwszy 26-cyfrowy numer we wstępie (lista wybranych rachunków), inaczej podfolder w wyciagi/.
"use strict";

BZS.banki.push({
  id: "ing",
  nazwa: "ING (Lista transakcji, z opisu)",
  sprawdzony: false,
  rozpoznaj: ({ tekst }) => !!tekst && /Data transakcji"?;.*Dane kontrahenta"?;.*Kwota transakcji/.test(tekst.slice(0, 20000)),
  czytaj({ tekst, folder }) {
    const wiersze = BZS.csv(tekst, ";");
    const n = BZS.naglowek(wiersze, { data: /^Data transakcji$/, kontrahent: /^Dane kontrahenta$/, tytul: /^Tytuł$/, kwota: /^Kwota transakcji/ },
      { nrb: /^Nr rachunku$/, szczegoly: /^Szczegóły$/, kategoria: /^Kategoria$/, saldo: /^Saldo po transakcji$/ });
    if (!n) throw new BZS.BladFormatu("ING: nie znalazłem nagłówka z kolumnami Data transakcji, Dane kontrahenta, Tytuł, Kwota transakcji.");
    const k = n.kol;
    const iWaluty = n.nag.findIndex((h, i) => i > k.kwota && /^Waluta$/.test(h));
    const wstep = wiersze.slice(0, n.i).map((w) => w.join(" "));
    const zWstepu = wstep.map((l) => (l.replace(/\s/g, "").match(/(?:^|\D)(\d{26})(?:\D|$)/) || [])[1]).find(Boolean);
    const [konto, kontoNazwa] = zWstepu ? [zWstepu, `ING ${zWstepu.slice(-4)}`] : BZS.kontoBezNumeru("ing", "ING", folder);
    const operacje = [];
    for (const w of wiersze.slice(n.i + 1)) {
      const data = BZS.data(BZS.kom(w, k.data));
      const kwotaGr = BZS.kwotaGr(BZS.kom(w, k.kwota));
      if (!data || !Number.isFinite(kwotaGr) || kwotaGr === 0) continue;
      const kontrahent = BZS.kom(w, k.kontrahent);
      operacje.push(BZS.op({
        data, kwotaGr, opis: `${kontrahent} ${BZS.kom(w, k.tytul)} ${BZS.kom(w, k.szczegoly)}`, kontrahent, konto, kontoNazwa,
        nrbKontrahenta: String(BZS.kom(w, k.nrb)).replace(/^'/, ""), waluta: BZS.kom(w, iWaluty) || "PLN",
        kategoriaBanku: BZS.kom(w, k.kategoria), bank: "ing", saldoGr: BZS.kwotaGr(BZS.kom(w, k.saldo)),
      }));
    }
    return { konta: { [konto]: kontoNazwa }, operacje, okresy: BZS.okresyZDat(operacje) };
  },
});
