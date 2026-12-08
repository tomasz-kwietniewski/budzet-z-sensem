// Budżet z sensem - rdzeń: wspólna przestrzeń nazw i drobne pomocnicze funkcje.
// Wszystkie pliki js/ (poza js/ui/) działają bez strony: testy ładują je w Node (testy/zaladuj.js).
"use strict";
var BZS = globalThis.BZS = globalThis.BZS || {};
BZS.banki = BZS.banki || [];

BZS.WERSJA = "1.3.1";
// Stały adres najnowszego ZIP-a (plik w każdym wydaniu nazywa się tak samo) i otwartego kodu.
BZS.ADRES_ZIP = "https://github.com/tomasz-kwietniewski/budzet-z-sensem/releases/latest/download/budzet-z-sensem.zip";
BZS.ADRES_KODU = "https://github.com/tomasz-kwietniewski/budzet-z-sensem";
BZS.NBSP = " ";

/** Grosze na tekst „1 234 zł” (bez groszy) albo z groszami, gdy `zGroszami`. */
BZS.zl = function (gr, zGroszami) {
  const ujemna = gr < 0, abs = Math.abs(gr);
  const zlote = zGroszami ? Math.floor(abs / 100) : Math.round(abs / 100);
  let s = String(zlote).replace(/\B(?=(\d{3})+(?!\d))/g, BZS.NBSP);
  if (zGroszami) s += "," + String(abs % 100).padStart(2, "0");
  return (ujemna && (zlote || (zGroszami && abs)) ? "-" : "") + s + BZS.NBSP + "zł";
};

BZS.procent = function (x, miejsca) {
  const m = miejsca === undefined ? 1 : miejsca;
  return (x * 100).toFixed(m).replace(".", ",").replace(/,0+$/, "") + "%";
};

BZS.MIESIACE = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień",
  "październik", "listopad", "grudzień"];
BZS.nazwaMiesiaca = (m) => BZS.MIESIACE[+m.slice(5, 7) - 1] + " " + m.slice(0, 4);
BZS.MIESIACE_D = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września",
  "października", "listopada", "grudnia"];
/** Miesiąc w dopełniaczu: „z października 2026”. */
BZS.miesiacaD = (m) => BZS.MIESIACE_D[+m.slice(5, 7) - 1] + " " + m.slice(0, 4);

/** Odmiana po liczebniku: odmiana(5, "miesiąc", "miesiące", "miesięcy") daje „5 miesięcy”. */
BZS.odmiana = function (n, jeden, kilka, wiele) {
  const d = Math.abs(n) % 10, s = Math.abs(n) % 100;
  return `${n} ${n === 1 ? jeden : d >= 2 && d <= 4 && (s < 12 || s > 14) ? kilka : wiele}`;
};

BZS.tylkoCyfry = (s) => String(s || "").replace(/\D/g, "");
BZS.normalizuj = (s) => String(s || "").replace(/\s+/g, " ").trim();

/** Ostatni 26-cyfrowy numer rachunku w tekście, inny niż `wlasny`. */
BZS.nrbZOpisu = function (opis, wlasny) {
  const kandydaci = (String(opis).match(/(?<!\d)\d{26}(?!\d)/g) || []).filter((n) => n !== wlasny);
  return kandydaci.length ? kandydaci[kandydaci.length - 1] : null;
};

/** Mediana liczb (0 dla pustej listy). */
BZS.mediana = function (xs) {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b), i = s.length >> 1;
  return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2;
};

/** Prosty, stabilny skrót tekstu (FNV-1a, 32 bity, zapis szesnastkowy). */
BZS.skrot = function (tekst) {
  let h = 0x811c9dc5;
  for (let i = 0; i < tekst.length; i++) {
    h ^= tekst.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
};
