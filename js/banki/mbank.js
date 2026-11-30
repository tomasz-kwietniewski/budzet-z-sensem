// mBank „Lista operacji” (CSV, średnik, z kategoriami). Wzór: budzet-domowy/budzet/parsery.py.
// Eksport: Historia > zaznacz rachunki > okres > Eksportuj listę (CSV).
"use strict";

BZS.banki.push({
  id: "mbank",
  nazwa: "mBank (Lista operacji)",
  sprawdzony: true,
  rozpoznaj: ({ tekst }) => !!tekst && /^#Data operacji;#Opis operacji;#Rachunek;#Kategoria;#Kwota/m.test(tekst),
  czytaj({ tekst }) {
    const linie = tekst.split(/\r?\n/);
    const start = linie.findIndex((l) => l.startsWith("#Data operacji"));
    const konta = {};
    let okres = null;
    for (let i = 0; i < start; i++) {
      const m = linie[i].match(/^\s*(.+?) - (\d{26});\s*$/);
      if (m) konta[m[2]] = m[1].trim();
      if (/^#Za okres/.test(linie[i])) {
        const o = (linie[i + 1] || "").match(/(\d{2}\.\d{2}\.\d{4})\s*;\s*(\d{2}\.\d{2}\.\d{4})/);
        if (o) okres = [BZS.data(o[1]), BZS.data(o[2])];
      }
    }
    if (!Object.keys(konta).length) throw new BZS.BladFormatu("Lista operacji mBanku bez listy rachunków w nagłówku.");
    // etykieta w kolumnie #Rachunek: „<nazwa> <pierwsze 4> ... <ostatnie 4>”
    const poEtykiecie = {};
    for (const [nrb, nazwa] of Object.entries(konta)) poEtykiecie[`${nazwa} ${nrb.slice(0, 4)} ... ${nrb.slice(-4)}`] = nrb;
    const operacje = [];
    for (const w of BZS.csv(linie.slice(start + 1).join("\n"), ";")) {
      if (w.length < 5 || !w[0].trim()) continue;
      const [d, opisSurowy, rachunek, kategoria, kwota] = w;
      const nrb = poEtykiecie[BZS.normalizuj(rachunek)];
      if (!nrb) throw new BZS.BladFormatu(`Nieznany rachunek w wierszu: ${rachunek}`);
      const opis = BZS.normalizuj(opisSurowy);
      const waluta = (kwota.trim().match(/([A-Z]{3})\s*$/) || [])[1] || "PLN";
      operacje.push(BZS.op({
        data: BZS.data(d), opis, konto: nrb, kontoNazwa: konta[nrb], kategoriaBanku: kategoria.trim(),
        kwotaGr: BZS.kwotaGr(kwota), waluta, bank: "mbank", nrbKontrahenta: BZS.nrbZOpisu(opis, nrb),
        nierozliczona: opis.toLowerCase().includes("transakcja nierozliczona"),
      }));
    }
    const okresy = {};
    for (const nrb of Object.keys(konta)) okresy[nrb] = okres || BZS.okresyZDat(operacje)[nrb] || null;
    for (const k of Object.keys(okresy)) if (!okresy[k]) delete okresy[k];
    return { konta, operacje, okresy };
  },
});

/** mBank „Historia rachunku” (inny eksport, bez kategorii) - rozpoznany tylko po to, by podpowiedzieć „Listę operacji”. */
BZS.toMbankHistoria = (tekst) => !!tekst && /mBank/i.test(tekst.slice(0, 2000)) && /#Data księgowania;/.test(tekst) &&
  !/#Data operacji;#Opis operacji;#Rachunek;#Kategoria/.test(tekst);
