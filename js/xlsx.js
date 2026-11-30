// Mały czytnik XLSX (pierwszy arkusz) bez bibliotek: ZIP z katalogu centralnego, deflate przez
// DecompressionStream, teksty współdzielone, inlineStr i daty seryjne Excela.
"use strict";

BZS._zip = function (bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("To nie jest plik XLSX (brak katalogu ZIP).");
  const ile = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const wpisy = {};
  const nazwaDec = new TextDecoder("utf-8");
  for (let n = 0; n < ile; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error("Uszkodzony katalog ZIP.");
    const metoda = dv.getUint16(p + 10, true);
    const rozmiar = dv.getUint32(p + 20, true);
    const dlNazwy = dv.getUint16(p + 28, true), dlExtra = dv.getUint16(p + 30, true), dlKom = dv.getUint16(p + 32, true);
    const lokalny = dv.getUint32(p + 42, true);
    const nazwa = nazwaDec.decode(bytes.subarray(p + 46, p + 46 + dlNazwy));
    const start = lokalny + 30 + dv.getUint16(lokalny + 26, true) + dv.getUint16(lokalny + 28, true);
    wpisy[nazwa] = { metoda, dane: bytes.subarray(start, start + rozmiar) };
    p += 46 + dlNazwy + dlExtra + dlKom;
  }
  return wpisy;
};

BZS._rozpakuj = async function (wpis) {
  if (wpis.metoda === 0) return new TextDecoder("utf-8").decode(wpis.dane);
  if (wpis.metoda !== 8) throw new Error("Nieobsługiwana kompresja w pliku XLSX.");
  const strumien = new Blob([wpis.dane]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return await new Response(strumien).text();
};

BZS._xmlTekst = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, k) => {
  if (k[0] === "#") return String.fromCodePoint(k[1] === "x" || k[1] === "X" ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10));
  return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[k.toLowerCase()];
});

BZS._teksty = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => BZS._xmlTekst(m[1])).join("");

BZS._kolumna = function (ref) {
  let n = 0;
  for (const z of ref.replace(/\d+/g, "")) n = n * 26 + (z.charCodeAt(0) - 64);
  return n - 1;
};

BZS._dataSeryjna = function (n) {
  const d = new Date(Math.round((n - 25569) * 86400000));
  return d.toISOString().slice(0, 10);
};

/** Bajty XLSX na wiersze pierwszego arkusza (tekst albo liczba; daty jako „RRRR-MM-DD”). */
BZS.czytajXlsx = async function (bytes) {
  const zip = BZS._zip(bytes);
  const tekst = async (nazwa) => zip[nazwa] ? await BZS._rozpakuj(zip[nazwa]) : "";
  const wspolne = [...(await tekst("xl/sharedStrings.xml")).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => BZS._teksty(m[1]));
  // style: które indeksy formatów to daty
  const style = await tekst("xl/styles.xml");
  const wlasne = {};
  for (const m of style.matchAll(/<numFmt\s[^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g)) wlasne[m[1]] = BZS._xmlTekst(m[2]);
  const xfy = ((style.match(/<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/) || [])[1] || "");
  const formatXf = [...xfy.matchAll(/<xf\s[^>]*?numFmtId="(\d+)"/g)].map((m) => m[1]);
  const czyData = (id) => {
    const n = +id;
    if ((n >= 14 && n <= 22) || (n >= 45 && n <= 47)) return true;
    const kod = (wlasne[id] || "").replace(/"[^"]*"|\[[^\]]*\]/g, "");
    return /[dmy]/i.test(kod) && !/[h]/i.test(kod.replace(/mm(?=:)/, ""));
  };
  const arkusze = Object.keys(zip).filter((n) => /^xl\/worksheets\/sheet\d*\.xml$/.test(n)).sort();
  if (!arkusze.length) throw new Error("Plik XLSX nie ma arkusza.");
  const xml = await tekst(arkusze.includes("xl/worksheets/sheet1.xml") ? "xl/worksheets/sheet1.xml" : arkusze[0]);
  const wiersze = [];
  for (const mw of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const r = (mw[1].match(/\sr="(\d+)"/) || [])[1];
    const nr = r ? +r - 1 : wiersze.length;
    const wiersz = [];
    for (const mc of (mw[2] || "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const atr = mc[1], wnetrze = mc[2] || "";
      const ref = (atr.match(/\sr="([A-Z]+\d+)"/) || [])[1];
      const typ = (atr.match(/\st="(\w+)"/) || [])[1] || "n";
      const s = (atr.match(/\ss="(\d+)"/) || [])[1];
      const v = (wnetrze.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
      let wartosc = "";
      if (typ === "s") wartosc = wspolne[+v] || "";
      else if (typ === "inlineStr") wartosc = BZS._teksty(wnetrze);
      else if (typ === "str" || typ === "e") wartosc = v === undefined ? "" : BZS._xmlTekst(v);
      else if (typ === "b") wartosc = v === "1" ? "TRUE" : "FALSE";
      else if (v !== undefined) {
        const liczba = Number(v);
        wartosc = s !== undefined && czyData(formatXf[+s]) ? BZS._dataSeryjna(liczba) : liczba;
      }
      const k = ref ? BZS._kolumna(ref) : wiersz.length;
      while (wiersz.length < k) wiersz.push("");
      wiersz[k] = wartosc;
    }
    while (wiersze.length < nr) wiersze.push([]);
    wiersze[nr] = wiersz;
  }
  return wiersze;
};
