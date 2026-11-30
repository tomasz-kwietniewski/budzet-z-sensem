// Buduje w teście minimalny plik ZIP (np. XLSX) z wpisami nieskompresowanymi albo deflate.
"use strict";
const zlib = require("node:zlib");

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (const b of buf) {
    c = (crc ^ b) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** pliki: {nazwa: tekst}; deflate: true - kompresja deflate dla wszystkich wpisów. */
function zbudujZip(pliki, deflate) {
  const lokalne = [], centralne = [];
  let offset = 0;
  for (const [nazwa, tresc] of Object.entries(pliki)) {
    const dane = Buffer.from(tresc, "utf8");
    const spak = deflate ? zlib.deflateRawSync(dane) : dane;
    const n = Buffer.from(nazwa, "utf8");
    const crc = crc32(dane);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(deflate ? 8 : 0, 8);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(spak.length, 18); lh.writeUInt32LE(dane.length, 22);
    lh.writeUInt16LE(n.length, 26);
    lokalne.push(lh, n, spak);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(deflate ? 8 : 0, 10);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(spak.length, 20); ch.writeUInt32LE(dane.length, 24);
    ch.writeUInt16LE(n.length, 28); ch.writeUInt32LE(offset, 42);
    centralne.push(ch, n);
    offset += 30 + n.length + spak.length;
  }
  const cd = Buffer.concat(centralne);
  const koniec = Buffer.alloc(22);
  koniec.writeUInt32LE(0x06054b50, 0);
  koniec.writeUInt16LE(Object.keys(pliki).length, 8); koniec.writeUInt16LE(Object.keys(pliki).length, 10);
  koniec.writeUInt32LE(cd.length, 12); koniec.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...lokalne, cd, koniec]));
}

/** XLSX z jednym arkuszem: wiersze to tablice; tekst idzie do sharedStrings, liczby jako liczby,
 *  obiekty {data: n} jako komórka z formatem daty, {inline: "tekst"} jako inlineStr. */
function zbudujXlsx(wiersze, deflate) {
  const wspolne = [];
  const kol = (i) => String.fromCharCode(65 + i);
  const xmlEsc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const rows = wiersze.map((w, r) => `<row r="${r + 1}">` + w.map((v, c) => {
    const ref = `${kol(c)}${r + 1}`;
    if (typeof v === "number") return `<c r="${ref}"><v>${v}</v></c>`;
    if (v && v.data !== undefined) return `<c r="${ref}" s="1"><v>${v.data}</v></c>`;
    if (v && v.inline !== undefined) return `<c r="${ref}" t="inlineStr"><is><t>${xmlEsc(v.inline)}</t></is></c>`;
    wspolne.push(v);
    return `<c r="${ref}" t="s"><v>${wspolne.length - 1}</v></c>`;
  }).join("") + `</row>`).join("");
  return zbudujZip({
    "[Content_Types].xml": `<?xml version="1.0"?><Types/>`,
    "xl/workbook.xml": `<?xml version="1.0"?><workbook/>`,
    "xl/styles.xml": `<?xml version="1.0"?><styleSheet><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14" applyNumberFormat="1"/></cellXfs></styleSheet>`,
    "xl/sharedStrings.xml": `<?xml version="1.0"?><sst>${wspolne.map((s) => `<si><t>${xmlEsc(s)}</t></si>`).join("")}</sst>`,
    "xl/worksheets/sheet1.xml": `<?xml version="1.0"?><worksheet><sheetData>${rows}</sheetData></worksheet>`,
  }, deflate);
}

module.exports = { zbudujZip, zbudujXlsx };
