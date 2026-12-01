"use strict";
// Wszystkie pliki dzielą przestrzeń nazw BZS: ta sama nazwa zdefiniowana w dwóch plikach po cichu nadpisuje
// wcześniejszą funkcję (tak zniknęło podpinanie przycisków „Wybierz kategorię”, wersja 1.1.0 przed wydaniem).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const KORZEN = path.join(__dirname, "..");

test("żadna nazwa BZS.* nie jest zdefiniowana w dwóch miejscach", () => {
  const html = fs.readFileSync(path.join(KORZEN, "index.html"), "utf8");
  const pliki = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]);
  const gdzie = {};
  for (const plik of pliki) {
    const tekst = fs.readFileSync(path.join(KORZEN, plik), "utf8");
    for (const m of tekst.matchAll(/^BZS\.([A-Za-z_.]+) = /gm)) (gdzie[m[1]] = gdzie[m[1]] || []).push(plik);
  }
  const podwojne = Object.entries(gdzie).filter(([, p]) => p.length > 1).map(([n, p]) => `BZS.${n}: ${p.join(", ")}`);
  assert.deepEqual(podwojne, []);
});
