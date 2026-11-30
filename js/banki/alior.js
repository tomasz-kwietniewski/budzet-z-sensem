// Alior Bank „Historia operacji” (CSV, średnik). Z OPISU, NIESPRAWDZONY na prawdziwym pliku klienta.
// Źródło (publiczne, stare, 2017): github.com/Szmiglo/AliorParser - daty RRRRMMDD, kod MCC w tytule.
// Nowsze eksporty mogą mieć inne nazwy kolumn, więc czytamy je po nazwach z kilkoma wariantami.
// Własny rachunek: przy wydatku rachunek nadawcy, przy wpływie rachunek odbiorcy; bez nich podfolder w wyciagi/.
"use strict";

BZS.banki.push({
  id: "alior",
  nazwa: "Alior (z opisu)",
  sprawdzony: false,
  rozpoznaj: ({ tekst }) => {
    const p = (tekst || "").slice(0, 5000);
    return /Data transakcji/.test(p) && /nadawc/i.test(p) && /odbiorc/i.test(p) && /;/.test(p) &&
      !/Data odrzucenia|Dane kontrahenta|Rachunek źródłowy/.test(p);
  },
  czytaj({ tekst, folder }) {
    const wiersze = BZS.csv(tekst, ";");
    const n = BZS.naglowek(wiersze, { data: /^Data (transakcji|księgowania)$/, kwota: /^Kwota/ },
      { kwotaRach: /^Kwota w walucie rachunku$/, nadawca: /^(Nazwa )?nadawc(a|y)$/i, odbiorca: /^(Nazwa )?odbiorc(a|y)$/i,
        tytul: /^Tytuł|^Szczegóły/, opis: /^Opis/, waluta: /^Waluta rachunku$/, walutaOp: /^Waluta/,
        nrbNad: /rachunku nadawcy/i, nrbOdb: /rachunku odbiorcy/i, saldo: /^Saldo/ });
    if (!n) throw new BZS.BladFormatu("Alior: nie znalazłem nagłówka z kolumnami Data transakcji i Kwota.");
    const k = n.kol, operacje = [], konta = {};
    for (const w of wiersze.slice(n.i + 1)) {
      const data = BZS.data(BZS.kom(w, k.data));
      const kwotaGr = BZS.kwotaGr(BZS.kom(w, k.kwotaRach >= 0 ? k.kwotaRach : k.kwota));
      if (!data || !Number.isFinite(kwotaGr) || !kwotaGr) continue;
      const nad = BZS.tylkoCyfry(BZS.kom(w, k.nrbNad)), odb = BZS.tylkoCyfry(BZS.kom(w, k.nrbOdb));
      const [wlasny, drugi] = kwotaGr < 0 ? [nad, odb] : [odb, nad];
      const [konto, kontoNazwa] = wlasny.length === 26 ? [wlasny, `Alior ${wlasny.slice(-4)}`] : BZS.kontoBezNumeru("alior", "Alior", folder);
      konta[konto] = kontoNazwa;
      const kontrahent = kwotaGr < 0 ? BZS.kom(w, k.odbiorca) : BZS.kom(w, k.nadawca);
      operacje.push(BZS.op({
        data, kwotaGr, opis: `${kontrahent} ${BZS.kom(w, k.tytul)} ${BZS.kom(w, k.opis)}`, kontrahent, konto, kontoNazwa,
        nrbKontrahenta: drugi, waluta: BZS.kom(w, k.waluta >= 0 ? k.waluta : k.walutaOp) || "PLN", bank: "alior", saldoGr: BZS.kwotaGr(BZS.kom(w, k.saldo)),
      }));
    }
    return { konta, operacje, okresy: BZS.okresyZDat(operacje) };
  },
});
