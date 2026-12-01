// Ładuje pliki logiki (js/ poza js/ui/) w tej samej kolejności co index.html, w osobnym kontekście,
// i zwraca obiekt BZS. Testy działają więc na dokładnie tym kodzie, który dostaje przeglądarka.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const KORZEN = path.join(__dirname, "..");

function plikiLogiki() {
  const html = fs.readFileSync(path.join(KORZEN, "index.html"), "utf8");
  return [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1].replace(/\?.*$/, "")).filter((p) => !p.startsWith("js/ui/"));
}

function zaladuj() {
  const kontekst = vm.createContext({
    console, TextDecoder, TextEncoder, DecompressionStream, CompressionStream, Blob, Response,
    setTimeout, clearTimeout, structuredClone,
  });
  for (const plik of plikiLogiki()) {
    vm.runInContext(fs.readFileSync(path.join(KORZEN, plik), "utf8"), kontekst, { filename: plik });
  }
  return kontekst.BZS;
}

/** Bajty pliku próbki z testy/probki/. */
function probka(nazwa) {
  return new Uint8Array(fs.readFileSync(path.join(__dirname, "probki", nazwa)));
}

/** Wynik z kontekstu testowego jako zwykłe obiekty (inny „realm” ma inne prototypy tablic). */
const jak = (x) => JSON.parse(JSON.stringify(x));

module.exports = { zaladuj, probka, plikiLogiki, jak, KORZEN };
