// Pekao „Lista operacji” (CSV, średnik, z kategoriami). Wzór: budzet-domowy/budzet/parsery_inne.py.
"use strict";

// Kategorie Pekao przełożone na nazwy kategorii mBanku (jeden słownik kategorii w narzędziu).
BZS.PEKAO_NA_MBANK = {
  "Wyposażenie": "Akcesoria i wyposażenie", "Sprzęt AGD i RTV": "AGD", "Naprawy i remonty": "Remont i ogród",
  "Internet, TV, telefon": "TV, internet, telefon", "Multimedia": "Subskrypcje", "Komputer, konsola": "Elektronika",
  "Zakupy przez internet": "Codzienne wydatki - inne", "Prezenty, upominki": "Prezenty i wsparcie",
  "Opłaty bankowe": "Opłaty i odsetki", "Artykuły spożywcze": "Żywność i chemia domowa", "Czynsz": "Czynsz i wynajem",
  "Wypłata z bankomatu": "Wypłata gotówki", "Odsetki, zwrot z inwestycji": "Odsetki", "Premia, nagroda": "Premia",
  "Przelew wewnętrzny": "Przelew własny", "Inne": "Bez kategorii",
};

BZS.banki.push({
  id: "pekao",
  nazwa: "Pekao (Lista operacji)",
  sprawdzony: true,
  rozpoznaj: ({ tekst }) => !!tekst && /^Data księgowania;Data waluty;Nadawca \/ Odbiorca;.*Rachunek źródłowy/.test(tekst),
  czytaj({ tekst }) {
    const wiersze = BZS.csv(tekst, ";");
    const operacje = [];
    for (const w of wiersze.slice(1)) {
      if (w.length < 12 || !w[0].trim()) continue;
      const [, dWal, kontrahent, , zrodlowy, docelowy, tytul, kwota, waluta, , typOp, kat] = w;
      const kwotaGr = BZS.kwotaGr(kwota);
      const z = BZS.tylkoCyfry(zrodlowy), d = BZS.tylkoCyfry(docelowy);
      const [wlasny, drugi] = kwotaGr < 0 ? [z, d] : [d, z];
      if (wlasny.length !== 26) throw new BZS.BladFormatu("Pekao: nie da się ustalić własnego rachunku w wierszu.");
      let kategoria = kat.trim();
      kategoria = kategoria === "Inne" && kwotaGr > 0 ? "Wpływy - inne" : (BZS.PEKAO_NA_MBANK[kategoria] || kategoria);
      operacje.push(BZS.op({
        data: BZS.data(dWal), opis: `${kontrahent} ${tytul} ${typOp}`, konto: wlasny, kontoNazwa: `Pekao ${wlasny.slice(-4)}`,
        kategoriaBanku: kategoria, kwotaGr, waluta: waluta.trim() || "PLN", bank: "pekao", nrbKontrahenta: drugi,
        kontrahent,
      }));
    }
    const konta = {};
    for (const o of operacje) konta[o.konto] = o.kontoNazwa;
    return { konta, operacje, okresy: BZS.okresyZDat(operacje) };
  },
});
