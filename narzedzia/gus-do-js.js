// Odświeża wbudowaną tabelę inflacji (dane/inflacja-gus.js) z pliku CSV GUS.
// Użycie: node narzedzia/gus-do-js.js <pobrany plik GUS .csv>
// Plik: stat.gov.pl, „Miesięczne wskaźniki cen towarów i usług konsumpcyjnych od 1982 r.”, „Tablica w formacie CSV”.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { zaladuj } = require("../testy/zaladuj");

const plik = process.argv[2];
if (!plik) {
  console.error("Podaj ścieżkę do pliku CSV z GUS, np.: node narzedzia/gus-do-js.js pobrane/miesieczne_wskazniki.csv");
  process.exit(1);
}
const BZS = zaladuj();
const tekst = BZS.dekoduj(new Uint8Array(fs.readFileSync(plik)));
if (!BZS.czyPlikGus(tekst)) {
  console.error("To nie jest plik GUS z miesięcznymi wskaźnikami cen (szukam „Grudzień poprzedniego roku = 100”).");
  process.exit(1);
}
const tabela = BZS.tabelaZGus(tekst), ostatni = BZS.ostatniGus(tabela);
if (ostatni < BZS.GUS_OSTATNI) {
  console.error(`Plik ma dane do ${ostatni}, a narzędzie ma już do ${BZS.GUS_OSTATNI}. Nic nie zmieniam.`);
  process.exit(1);
}
const wiersze = Object.keys(tabela).sort().map((rok) =>
  `  "${rok}": [${tabela[rok].map((v) => (v === null ? "null" : v.toFixed(1))).join(", ")}],`);
const js = `// Wskaźniki cen towarów i usług konsumpcyjnych GUS, „Grudzień poprzedniego roku = 100”, od 2005 r.
// Źródło: GUS, „Miesięczne wskaźniki cen towarów i usług konsumpcyjnych od 1982 roku” (stat.gov.pl), dane publiczne.
// Wygenerowane przez narzedzia/gus-do-js.js. Nowszy plik CSV z GUS wczytany w widoku „Inflacja” (albo wrzucony
// do podfolderu wyciagi) zastępuje tę tabelę; narzędzie samo nie łączy się z siecią.
"use strict";
BZS.GUS = {
${wiersze.join("\n")}
};
BZS.GUS_OSTATNI = "${ostatni}";
`;
fs.writeFileSync(path.join(__dirname, "..", "dane", "inflacja-gus.js"), js);
console.log(`Zapisano dane/inflacja-gus.js: wskaźniki do ${ostatni}. Uruchom testy: node --test "testy/*.test.js"`);
