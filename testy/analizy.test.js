"use strict";
// Analizy widoków „Ile odkładam”, „Trend” i „Co rośnie”.
const test = require("node:test");
const assert = require("node:assert/strict");
const { zaladuj, jak } = require("./zaladuj");

const BZS = zaladuj();

function sumy(dane) {
  // dane: {"RRRR-MM": {P, W, O, kategorie}} w złotych
  const m = new Map();
  for (const [k, v] of Object.entries(dane)) {
    const kategorie = {};
    for (const [kat, zl] of Object.entries(v.kategorie || {})) kategorie[kat] = zl * 100;
    m.set(k, { P: (v.P || 0) * 100, W: (v.W || 0) * 100, O: (v.O || 0) * 100, poza: 0, kategorie, grupy: {}, liczba: 1 });
  }
  return m;
}
const miesiaceRoku = (r) => Array.from({ length: 12 }, (_, i) => `${r}-${String(i + 1).padStart(2, "0")}`);

test("stopa oszczędności i wiersz tabeli lat pracy", () => {
  assert.equal(BZS.stopaOszczednosci(10000, 8000), 0.2);
  assert.equal(BZS.stopaOszczednosci(0, 100), null);
  assert.equal(BZS.wierszLatPracy(0.2), 2);
  assert.equal(BZS.wierszLatPracy(0.27), 3);
  assert.equal(BZS.wierszLatPracy(0.05), -1);
  assert.equal(BZS.wierszLatPracy(0.6), 6);
  assert.equal(BZS.wierszLatPracy(null), -1);
});

test("suma okresu i lata z pełnych miesięcy (niepełny rok ma mniej miesięcy)", () => {
  const d = {};
  for (const m of [...miesiaceRoku(2025), "2026-01", "2026-02"]) d[m] = { P: 10000, W: 7000, O: 1000 };
  const s = sumy(d);
  const lata = BZS.sumyLat(s, [...s.keys()]);
  assert.deepEqual(jak(lata.map((r) => [r.rok, r.miesiecy, r.P])), [["2025", 12, 12000000], ["2026", 2, 2000000]]);
  const o = BZS.sumaOkresu(s, ["2026-01", "2026-02", "2026-03"]);
  assert.deepEqual([o.P, o.W, o.miesiecy], [2000000, 1400000, 3]);
});

test("co rośnie: 12 miesięcy wobec 12 wcześniejszych, średnio na miesiąc", () => {
  const d = {};
  for (const m of miesiaceRoku(2025)) d[m] = { W: 1500, kategorie: { "Paliwo": 500, "Żywność i chemia domowa": 1000 } };
  for (const m of miesiaceRoku(2026)) d[m] = { W: 1600, kategorie: { "Paliwo": 400, "Żywność i chemia domowa": 1150, "VoD": 50 } };
  const s = sumy(d);
  const p = BZS.porownanieOkresow(s, [...s.keys()], BZS.noweUstawienia());
  assert.equal(p.n, 12);
  const k = Object.fromEntries(p.kategorie.map((x) => [x.kategoria, x]));
  assert.deepEqual([k["Żywność i chemia domowa"].zmiana, k["Żywność i chemia domowa"].proc], [15000, 0.15]);
  assert.equal(k["Paliwo"].zmiana, -10000);
  assert.equal(k["VoD"].proc, null);
  assert.deepEqual(jak(p.W), [160000, 150000]);
});

test("co rośnie przy krótkiej historii: połowa z połową, a poniżej 6 miesięcy brak porównania", () => {
  const s = sumy(Object.fromEntries(["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07"].map((m) => [m, { W: 100 }])));
  const p = BZS.porownanieOkresow(s, [...s.keys()], BZS.noweUstawienia());
  assert.equal(p.n, 3);
  assert.deepEqual(jak(p.teraz), ["2026-05", "2026-06", "2026-07"]);
  assert.equal(BZS.porownanieOkresow(sumy({ "2026-01": {}, "2026-02": {} }), ["2026-01", "2026-02"], BZS.noweUstawienia()), null);
});

test("odmiana po liczebniku", () => {
  const m = (n) => BZS.odmiana(n, "miesiąc", "miesiące", "miesięcy");
  assert.deepEqual([1, 2, 4, 5, 12, 14, 22, 24, 25].map(m),
    ["1 miesiąc", "2 miesiące", "4 miesiące", "5 miesięcy", "12 miesięcy", "14 miesięcy", "22 miesiące", "24 miesiące", "25 miesięcy"]);
});
