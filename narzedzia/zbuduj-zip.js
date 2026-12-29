// Buduje paczkę do wydania: node narzedzia/zbuduj-zip.js [ścieżka wyniku]
// W ZIP-ie są tylko dwie rzeczy do zobaczenia: „Zacznij tutaj.html” i folder „program” (kopia zacommitowanego kodu
// bez plików z export-ignore w .gitattributes). Bez folderu nadrzędnego, bo Windows przy rozpakowaniu tworzy własny.
"use strict";
const { execFileSync } = require("node:child_process");
const path = require("node:path");

const KORZEN = path.join(__dirname, "..");
const START = "paczka/Zacznij tutaj.html";

function zbudujZip(wynik) {
  execFileSync("git", ["archive", "--format=zip", "-o", path.resolve(wynik), `--add-file=${START}`, "--prefix=program/", "HEAD"],
    { cwd: KORZEN });
  return path.resolve(wynik);
}

module.exports = { zbudujZip };
if (require.main === module) {
  const brudne = execFileSync("git", ["status", "--porcelain"], { cwd: KORZEN, encoding: "utf8" }).trim();
  if (brudne) { console.error("Najpierw zacommituj zmiany, paczka powstaje z ostatniego commita:\n" + brudne); process.exit(1); }
  console.log("Zapisano: " + zbudujZip(process.argv[2] || "budzet-z-sensem.zip"));
}
