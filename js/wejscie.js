// Wczytywanie tekstu z plików banków: kodowanie, CSV, kwoty i daty.
"use strict";

/** Bajty pliku na tekst: UTF-8 (z BOM i bez), a gdy to nie jest poprawny UTF-8 - Windows-1250. */
BZS.dekoduj = function (bytes) {
  let b = bytes;
  if (b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) b = b.subarray(3);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(b);
  } catch (e) {
    return new TextDecoder("windows-1250").decode(b);
  }
};

/** Separator CSV: średnik, przecinek albo tabulator - ten, którego jest najwięcej poza cudzysłowami. */
BZS.wykryjSeparator = function (tekst) {
  const linie = tekst.split(/\r?\n/).filter((l) => l.trim()).slice(0, 40);
  const licz = { ";": 0, ",": 0, "\t": 0 };
  for (const l of linie) {
    let wCudz = false;
    for (const z of l) {
      if (z === '"') wCudz = !wCudz;
      else if (!wCudz && z in licz) licz[z]++;
    }
  }
  return Object.keys(licz).sort((a, b) => licz[b] - licz[a])[0];
};

/** CSV na tablicę wierszy (cudzysłowy, podwojony cudzysłów, nowe linie w polach). */
BZS.csv = function (tekst, sep) {
  const s = sep || BZS.wykryjSeparator(tekst);
  const wiersze = [];
  let wiersz = [], pole = "", wCudz = false;
  for (let i = 0; i < tekst.length; i++) {
    const z = tekst[i];
    if (wCudz) {
      if (z === '"') {
        if (tekst[i + 1] === '"') { pole += '"'; i++; } else wCudz = false;
      } else pole += z;
    } else if (z === '"') wCudz = true;
    else if (z === s) { wiersz.push(pole); pole = ""; }
    else if (z === "\n" || z === "\r") {
      if (z === "\r" && tekst[i + 1] === "\n") i++;
      wiersz.push(pole); wiersze.push(wiersz); wiersz = []; pole = "";
    } else pole += z;
  }
  if (pole !== "" || wiersz.length) { wiersz.push(pole); wiersze.push(wiersz); }
  return wiersze;
};

/** Tekst kwoty na grosze: „-1 800,00 PLN”, „1.234,56”, „1,234.56”, „5001”, „-12.5”. NaN, gdy to nie kwota. */
BZS.kwotaGr = function (tekst) {
  if (typeof tekst === "number") return Math.round(tekst * 100);
  let s = String(tekst || "").replace(/[\s  ]/g, "").replace(/[A-Za-zł]+\.?$/i, "").replace(/^[A-Za-zł]+/i, "");
  s = s.replace(/[^\d,.\-+]/g, "");
  if (!/\d/.test(s)) return NaN;
  const ujemna = s.includes("-");
  s = s.replace(/[-+]/g, "");
  const przecinek = s.lastIndexOf(","), kropka = s.lastIndexOf(".");
  let dziesietny = "";
  if (przecinek >= 0 && kropka >= 0) dziesietny = przecinek > kropka ? "," : ".";
  else if (przecinek >= 0) dziesietny = ",";
  else if (kropka >= 0) dziesietny = (s.match(/\./g).length === 1 && !/^\d{1,3}\.\d{3}$/.test(s)) ? "." : "";
  let calosc = s, ulamek = "";
  if (dziesietny) {
    const i = s.lastIndexOf(dziesietny);
    calosc = s.slice(0, i); ulamek = s.slice(i + 1);
  }
  calosc = calosc.replace(/[,.]/g, "") || "0";
  ulamek = (ulamek + "00").slice(0, 2);
  const gr = parseInt(calosc, 10) * 100 + parseInt(ulamek, 10);
  return ujemna ? -gr : gr;
};

const MIESIACE_SKROTY = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11,
  dec: 12, sty: 1, lut: 2, kwi: 4, maj: 5, cze: 6, lip: 7, sie: 8, wrz: 9, "paź": 10, paz: 10, lis: 11, gru: 12 };

/** Tekst daty na „RRRR-MM-DD”: RRRR-MM-DD, DD-MM-RRRR, DD.MM.RRRR, DD/MM/RRRR, RRRRMMDD, „5 Nov 2026”,
 *  „5 lis 2026”, RRRR-MM-DD z godziną. Pusty tekst, gdy nie rozpoznano. */
BZS.data = function (tekst) {
  const t = String(tekst || "").trim();
  const dwa = (n) => String(n).padStart(2, "0");
  const ok = (r, m, d) => (m >= 1 && m <= 12 && d >= 1 && d <= 31) ? `${r}-${dwa(m)}-${dwa(d)}` : "";
  let m = t.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
  if (m) return ok(m[1], +m[2], +m[3]);
  m = t.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{4})/);
  if (m) return ok(m[3], +m[2], +m[1]);
  m = t.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (m) return ok(m[1], +m[2], +m[3]);
  m = t.match(/^(\d{1,2})\s+([A-Za-ząćęłńóśźż]{3})[a-ząćęłńóśźż]*\.?\s+(\d{4})/i);
  if (m && MIESIACE_SKROTY[m[2].toLowerCase()]) return ok(m[3], MIESIACE_SKROTY[m[2].toLowerCase()], +m[1]);
  return "";
};
