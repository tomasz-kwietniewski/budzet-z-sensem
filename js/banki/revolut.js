// Revolut „zestawienie” (CSV po polsku): osobne sekcje kont w walutach, w każdej „Wyciąg z transakcjami”.
// Okres pliku tylko w nazwie (_RRRR-MM-DD_do_RRRR-MM-DD). Wzór: budzet-domowy/budzet/parsery_inne.py.
"use strict";

BZS.banki.push({
  id: "revolut",
  nazwa: "Revolut (zestawienie CSV)",
  sprawdzony: true,
  rozpoznaj: ({ tekst }) => !!tekst && /"Numer konta \((PL |LT |GB )?IBAN\)"/.test(tekst) && /Wyciąg z transakcjami/.test(tekst),
  czytaj({ tekst, nazwa }) {
    const linie = tekst.split(/\r?\n/);
    let konto = "";
    const pl = linie.find((l) => l.startsWith('"Numer konta (PL IBAN)"'));
    if (pl) konto = BZS.tylkoCyfry(pl).slice(0, 26);
    if (konto.length !== 26) {
      const inny = linie.find((l) => l.startsWith('"Numer konta (LT IBAN)"') || l.startsWith('"Numer konta (IBAN)"'));
      konto = inny ? BZS.csv(inny, ",")[0][1].trim() : "";
    }
    if (!konto) throw new BZS.BladFormatu("Revolut: brak numeru konta w zestawieniu.");
    const operacje = [];
    let sekcja = "", wWyciagu = false;
    for (const w of BZS.csv(tekst, ",")) {
      if (!w.some((x) => x.trim())) continue;
      const pierwsza = w[0].trim();
      if (pierwsza.startsWith("Konto osobiste (")) sekcja = pierwsza;
      if (pierwsza === "Wyciąg z transakcjami") { wWyciagu = true; continue; }
      if (pierwsza.startsWith("---")) wWyciagu = false;
      if (!wWyciagu || !/^\d{1,2} \S{3} \d{4}$/.test(pierwsza)) continue;
      const waluta = sekcja.includes("(") ? sekcja.slice(sekcja.indexOf("(") + 1, sekcja.indexOf(")")) : "PLN";
      const [, opis, kat, kwota] = w;
      operacje.push(BZS.op({
        data: BZS.data(pierwsza), opis: `${opis} (${kat})`, konto, kontoNazwa: "Revolut",
        kwotaGr: BZS.kwotaGr(String(kwota).replace(/[^\d,\-\s]/g, "")), waluta, bank: "revolut",
      }));
    }
    const zNazwy = BZS.okresZNazwy(nazwa);
    return { konta: { [konto]: "Revolut" }, operacje, okresy: zNazwy ? { [konto]: zNazwy } : BZS.okresyZDat(operacje) };
  },
});
