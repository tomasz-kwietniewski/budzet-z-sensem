"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { zaladuj, jak } = require("./zaladuj");

const BZS = zaladuj();
const CODZ = "11110000000000000000000001", FWN = "11110000000000000000000002", IKE = "55100000000000000000000005";

function op(data, kwotaZl, opis, extra) {
  return BZS.op({ konto: CODZ, data, kwotaGr: Math.round(kwotaZl * 100), opis, bank: "test", ...extra });
}

function miesiac(m) {
  return [
    op(m + "-01", 10000, "WYNAGRODZENIE"),
    op(m + "-02", -200, "DAROWIZNA HOSPICJUM", { kategoriaBanku: "Darowizny" }),
    op(m + "-03", -4000, "CZYNSZ", { kategoriaBanku: "Czynsz i wynajem" }),
    op(m + "-04", -1880, "SKLEP", { kategoriaBanku: "Żywność i chemia domowa" }),
    op(m + "-05", -600, "KINO", { kategoriaBanku: "Wyjścia i wydarzenia" }),
    op(m + "-06", -49, "NETFLIX", { kategoriaBanku: "VoD" }),
    op(m + "-07", -1000, "NA FWN", { nrbKontrahenta: FWN }),
    op(m + "-08", -980, "IKE", { nrbKontrahenta: IKE }),
    op(m + "-28", -300, "HOTEL", { konto: FWN, kategoriaBanku: "Podróże i wyjazdy" }),
  ];
}

test("zen: dobroczynność z wierzchu, części od reszty, wydatek z FWN nie liczy się drugi raz", () => {
  const u = BZS.noweUstawienia();
  u.konta[FWN] = { nazwa: "FWN", rola: "oszczednosci", czesc: "Wydatki nieregularne" };
  u.konta[IKE] = { nazwa: "IKE", rola: "emerytura" };
  const ops = [...miesiac("2026-01"), ...miesiac("2026-02")];
  BZS.nadajId(ops);
  BZS.klasyfikuj(ops, u);
  const z = BZS.zen(ops, ["2026-01", "2026-02"], u);
  assert.equal(z.wplywy, 2000000);
  assert.equal(z.dobr, 40000);
  assert.equal(z.baza, 1960000);
  const po = Object.fromEntries(z.czesci.map((c) => [c.nazwa, c.kwota]));
  assert.deepEqual(jak(po), { "Stałe zobowiązania": 1176000, "Oszczędności i inwestycje": 196000, "Wydatki nieregularne": 200000,
    "Zachcianki": 129800 });
  assert.equal(z.czesci[0].proc, 0.6);
  assert.equal(z.reszta, 2000000 - 40000 - 1176000 - 196000 - 200000 - 129800);
  assert.deepEqual(jak(z.czesci[3].kategorie), [["Wyjścia i wydarzenia", 120000], ["VoD", 9800]]);
});

test("zen: okres bez wpływów nie dzieli przez zero", () => {
  const ops = [op("2026-03-03", -50, "SKLEP", { kategoriaBanku: "Żywność i chemia domowa" })];
  BZS.nadajId(ops);
  BZS.klasyfikuj(ops, BZS.noweUstawienia());
  const z = BZS.zen(ops, ["2026-03"], BZS.noweUstawienia());
  assert.equal(z.czesci[0].proc, 0);
  assert.equal(z.dobrProc, 0);
});

test("sumy miesięczne, pełne miesiące i mediana typowego miesiąca", () => {
  const u = BZS.noweUstawienia();
  const ops = [];
  for (const [m, kw] of [["2025-10", 100], ["2025-11", 300], ["2025-12", 200], ["2026-01", 900]]) {
    ops.push(op(m + "-10", -kw, "SKLEP", { kategoriaBanku: "Żywność i chemia domowa" }));
  }
  ops.push(op("2026-02-14", -5, "KAWA", { kategoriaBanku: "Jedzenie poza domem" }));
  BZS.nadajId(ops);
  BZS.klasyfikuj(ops, u);
  const s = BZS.sumyMiesieczne(ops, u);
  assert.equal(s.get("2026-01").W, 90000);
  assert.equal(s.get("2026-01").grupy["Jedzenie i codzienne"], 90000);
  assert.deepEqual(jak(BZS.pelneMiesiace(ops)), ["2025-10", "2025-11", "2025-12", "2026-01"]);
  assert.equal(BZS.typowo(s, "2026-01", null, "Jedzenie i codzienne"), 20000);
  assert.equal(BZS.typowo(s, "2025-11", "W"), null);
});

test("historia grupy: 12 miesięcy wokół wybranego, okno przy krawędziach danych", () => {
  const sumy = new Map();
  for (let k = 0; k < 20; k++) {
    const m = `${2025 + Math.floor(k / 12)}-${String(k % 12 + 1).padStart(2, "0")}`;
    sumy.set(m, { grupy: k % 2 ? { "Auto i transport": 1000 * k } : {} });
  }
  const h = BZS.historiaGrupy(sumy, "2026-03", "Auto i transport");
  assert.equal(h.length, 12);
  assert.deepEqual(jak([h[0].miesiac, h[11].miesiac]), ["2025-07", "2026-06"]);
  assert.equal(h.find((x) => x.miesiac === "2025-07").kwota, 0);
  assert.equal(h.find((x) => x.miesiac === "2026-04").kwota, 15000);
  assert.equal(BZS.historiaGrupy(sumy, "2025-01", "Auto i transport")[0].miesiac, "2025-01");
  assert.equal(BZS.historiaGrupy(sumy, "2026-08", "Auto i transport").at(-1).miesiac, "2026-08");
});
