"use strict";
// Paczka ZIP i ekran startowy: plik startowy musi wskazywać istniejące pliki, a wersja być wszędzie ta sama.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { zaladuj, KORZEN } = require("./zaladuj.js");

const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), "utf8");

test("każdy plik w index.html istnieje i ma dopisek z aktualną wersją", () => {
  const wersja = zaladuj().WERSJA;
  const pliki = [...czytaj("index.html").matchAll(/(?:src|href)="((?:js|css|dane)\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(pliki.length > 40);
  for (const p of pliki) {
    const [plik, v] = p.split("?v=");
    assert.equal(v, wersja, p);
    assert.ok(fs.existsSync(path.join(KORZEN, plik)), plik);
  }
});

// w pobranej paczce kod leży w folderze „program” i nie ma w nim folderu „paczka”
test("„Zacznij tutaj” prowadzi do plików, które są w folderze program", { skip: !fs.existsSync(path.join(KORZEN, "paczka")) }, () => {
  const cele = [...czytaj("paczka/Zacznij tutaj.html").matchAll(/program\/([\w./-]+)/g)].map((m) => m[1]);
  assert.ok(cele.includes("index.html") && cele.includes("js/rdzen.js"));
  for (const c of cele) assert.ok(fs.existsSync(path.join(KORZEN, c)), c);
});
