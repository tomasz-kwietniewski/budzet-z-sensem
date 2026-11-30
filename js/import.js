// Import plików z banków: rozpoznanie formatu po treści (nie po nazwie), odczyt CSV albo XLSX,
// formaty opisane przez klienta w kreatorze kolumn, czytelne błędy.
"use strict";

BZS.czyXlsx = (bytes) => bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;

/** Nazwa podfolderu, w którym leży plik (np. „wyciagi/pko-glowne/plik.csv” daje „pko-glowne”), albo „”. */
BZS.folderPliku = function (sciezka) {
  const czesci = String(sciezka || "").split(/[\\/]/).filter(Boolean);
  if (czesci.length < 2) return "";
  const folder = czesci[czesci.length - 2];
  return /^wyciagi$/i.test(folder) ? "" : folder;
};

/**
 * pliki: [{nazwa, sciezka?, bytes: Uint8Array, zmieniony?: number}]
 * formaty: opisy formatów z kreatora kolumn (ustawienia.formaty)
 * Zwraca {pliki: [{nazwa, sciezka, bank, konta, operacje, okresy, zmieniony}], bledy: [{nazwa, tekst}],
 *          nieznane: [{nazwa, sciezka, wiersze}], gus: tabela wskaźników cen z pliku GUS albo null}.
 */
BZS.importuj = async function (pliki, formaty) {
  const wynik = { pliki: [], bledy: [], nieznane: [], gus: null };
  for (const p of pliki) {
    const sciezka = p.sciezka || p.nazwa;
    try {
      let tekst = null, wiersze = null;
      if (BZS.czyXlsx(p.bytes)) wiersze = await BZS.czytajXlsx(p.bytes);
      else tekst = BZS.dekoduj(p.bytes);
      // plik GUS ze wskaźnikami cen (do widoku „Inflacja”), nie wyciąg
      if (tekst && BZS.czyPlikGus && BZS.czyPlikGus(tekst)) { wynik.gus = BZS.tabelaZGus(tekst); continue; }
      const wejscie = { tekst, wiersze, nazwa: p.nazwa, folder: BZS.folderPliku(sciezka) };
      const bank = BZS.banki.find((b) => b.rozpoznaj(wejscie));
      let odczyt = null, idBanku = "";
      if (bank) { odczyt = bank.czytaj(wejscie); idBanku = bank.id; }
      else if (BZS.dopasujFormat) {
        const f = BZS.dopasujFormat(wejscie, formaty || []);
        if (f) { odczyt = BZS.czytajWgFormatu(wejscie, f); idBanku = "wlasny:" + f.nazwa; }
      }
      if (!odczyt) {
        if (BZS.toMbankHistoria(tekst)) {
          wynik.bledy.push({ nazwa: sciezka, tekst: "To „Historia rachunku” z mBanku, bez kategorii. Pobierz zamiast niej " +
            "„Listę operacji”: Historia, zaznacz rachunki, wybierz okres, Eksportuj listę (CSV)." });
        } else {
          const podglad = wiersze || BZS.csv(tekst.split(/\r?\n/).slice(0, 40).join("\n"));
          wynik.nieznane.push({ nazwa: p.nazwa, sciezka, wiersze: podglad.slice(0, 40) });
        }
        continue;
      }
      odczyt.operacje = odczyt.operacje.filter((o) => o.data && Number.isFinite(o.kwotaGr));
      wynik.pliki.push({ nazwa: p.nazwa, sciezka, bank: idBanku, zmieniony: p.zmieniony || 0, ...odczyt });
    } catch (e) {
      wynik.bledy.push({ nazwa: sciezka, tekst: e instanceof BZS.BladFormatu ? e.message : "Nie udało się odczytać pliku: " + e.message });
    }
  }
  return wynik;
};
