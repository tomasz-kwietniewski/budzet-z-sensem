// BNP Paribas „Zestawienie operacji” (XLSX, jeden arkusz). Z OPISU, NIESPRAWDZONY na pliku z operacjami:
// nagłówek z pustego wzorca pobranego z bankowości 30.11.2026 (Data transakcji, Data zaksięgowania,
// Data odrzucenia, Kwota, Waluta, Nadawca, Odbiorca, Opis, Produkt, Typ transakcji, Kwota zlecenia,
// Waluta zlecenia, Status, Saldo po transakcji). Operacje odrzucone (data odrzucenia albo status) pomijamy;
// bez daty zaksięgowania operacja jest nierozliczona. Konto: numer z kolumny „Produkt”, inaczej jej nazwa.
"use strict";

BZS.banki.push({
  id: "bnp",
  nazwa: "BNP Paribas (XLSX, z opisu)",
  sprawdzony: false,
  rozpoznaj: ({ wiersze }) => !!wiersze && !!BZS.naglowek(wiersze, { a: /^Data odrzucenia$/, b: /^Produkt$/, c: /^Kwota$/ }),
  czytaj({ wiersze, folder }) {
    const n = BZS.naglowek(wiersze, { data: /^Data transakcji$/, kwota: /^Kwota$/, odrz: /^Data odrzucenia$/, produkt: /^Produkt$/ },
      { dataKs: /^Data zaksięgowania$/, waluta: /^Waluta$/, nadawca: /^Nadawca$/, odbiorca: /^Odbiorca$/, opis: /^Opis$/,
        typ: /^Typ transakcji$/, status: /^Status$/, saldo: /^Saldo po transakcji$/ });
    if (!n) throw new BZS.BladFormatu("BNP Paribas: nie znalazłem nagłówka z kolumnami Data transakcji, Kwota, Produkt.");
    const k = n.kol, operacje = [], konta = {};
    for (const w of wiersze.slice(n.i + 1)) {
      if (BZS.kom(w, k.odrz) !== "" || /odrzuc|anulow/i.test(BZS.kom(w, k.status))) continue;
      const data = BZS._jakData(BZS.kom(w, k.data)) || BZS._jakData(BZS.kom(w, k.dataKs));
      const kwotaGr = BZS.kwotaGr(BZS.kom(w, k.kwota));
      if (!data || !Number.isFinite(kwotaGr) || !kwotaGr) continue;
      const produkt = String(BZS.kom(w, k.produkt));
      const nr = (produkt.replace(/\s/g, "").match(/\d{26}/) || [""])[0];
      const [konto, kontoNazwa] = nr ? [nr, `BNP ${nr.slice(-4)}`]
        : produkt ? ["bnp:" + (folder ? folder + ":" : "") + produkt, `BNP ${produkt}`] : BZS.kontoBezNumeru("bnp", "BNP Paribas", folder);
      konta[konto] = kontoNazwa;
      const kontrahent = String(kwotaGr < 0 ? BZS.kom(w, k.odbiorca) : BZS.kom(w, k.nadawca));
      const opis = `${kontrahent} ${BZS.kom(w, k.opis)} ${BZS.kom(w, k.typ)}`;
      operacje.push(BZS.op({
        data, kwotaGr, opis, kontrahent, konto, kontoNazwa, nrbKontrahenta: BZS.nrbZOpisu(opis, nr),
        waluta: BZS.kom(w, k.waluta) || "PLN", bank: "bnp", saldoGr: BZS.kwotaGr(BZS.kom(w, k.saldo)), nierozliczona: k.dataKs >= 0 && BZS.kom(w, k.dataKs) === "",
      }));
    }
    return { konta, operacje, okresy: BZS.okresyZDat(operacje) };
  },
});
