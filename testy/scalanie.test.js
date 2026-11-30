"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { zaladuj, probka, jak } = require("./zaladuj");

const BZS = zaladuj();
const op = (konto, data, kwotaGr, opis) => BZS.op({ konto, data, kwotaGr, opis: opis || "X", bank: "test" });

test("nowszy plik zastępuje starszy w swoim okresie, poza nim zostaje stary", () => {
  const stary = { nazwa: "a", okresy: { K: ["2026-01-01", "2026-01-31"] },
    operacje: [op("K", "2026-01-10", -100, "nierozliczona"), op("K", "2026-01-05", -50)] };
  const nowy = { nazwa: "b", okresy: { K: ["2026-01-08", "2026-02-15"] },
    operacje: [op("K", "2026-01-10", -100, "rozliczona"), op("K", "2026-02-01", -70)] };
  const w = BZS.scal([stary, nowy]);
  assert.deepEqual(jak(w.map((o) => [o.data, o.opis])), [["2026-01-05", "X"], ["2026-01-10", "rozliczona"], ["2026-02-01", "X"]]);
});

test("inne konto w nowszym pliku nie zasłania starego pliku", () => {
  const a = { nazwa: "a", okresy: { K1: ["2026-01-01", "2026-01-31"] }, operacje: [op("K1", "2026-01-10", -100)] };
  const b = { nazwa: "b", okresy: { K2: ["2026-01-01", "2026-03-31"] }, operacje: [op("K2", "2026-01-10", -100)] };
  assert.equal(BZS.scal([a, b]).length, 2);
});

test("identyczne operacje w jednym pliku zostają i mają różne, stałe identyfikatory", () => {
  const plik = () => ({ nazwa: "a", okresy: { K: ["2026-01-01", "2026-01-31"] },
    operacje: [op("K", "2026-01-10", -1200, "KAWA"), op("K", "2026-01-10", -1200, "KAWA")] });
  const w1 = BZS.scal([plik()]), w2 = BZS.scal([plik()]);
  assert.equal(w1.length, 2);
  assert.notEqual(w1[0].id, w1[1].id);
  assert.deepEqual([w1[0].id, w1[1].id], [w2[0].id, w2[1].id]);
});

test("kreator: propozycja kolumn, odczyt wg zapisanego opisu formatu, konto z folderu", async () => {
  const bajty = probka("nieznany-bank.csv");
  const wiersze = BZS.csv(BZS.dekoduj(bajty));
  const f = BZS.formatZWierszy(wiersze);
  assert.equal(f.naglowek, 3);
  assert.deepEqual(jak(f.rozpoznanie), ["Data", "Opis", "Odbiorca", "Kwota PLN"]);
  assert.deepEqual([f.kolumny.data, f.kolumny.opis, f.kolumny.kontrahent, f.kolumny.kwota], [0, 1, 2, 3]);
  const format = { nazwa: "Mój bank", rozpoznanie: f.rozpoznanie, kolumny: f.kolumny };
  const w = await BZS.importuj([{ nazwa: "x.csv", sciezka: "wyciagi/moj-bank/x.csv", bytes: bajty }], [format]);
  assert.equal(w.nieznane.length, 0);
  const p = w.pliki[0];
  assert.equal(p.bank, "wlasny:Mój bank");
  assert.deepEqual(jak(p.operacje.map((o) => [o.data, o.kwotaGr, o.konto])),
    [["2026-02-01", -4510, "folder:moj-bank"], ["2026-02-03", 30000, "folder:moj-bank"]]);
});

test("kreator: osobne kolumny obciążeń i uznań", () => {
  const wiersze = [["Data", "Opis", "Obciążenia", "Uznania"], ["2026-03-01", "Sklep", "12,50", ""], ["2026-03-02", "Zwrot", "", "5,00"]];
  const f = BZS.formatZWierszy(wiersze);
  const p = BZS.czytajWgFormatu({ wiersze, folder: "" }, { nazwa: "B", rozpoznanie: f.rozpoznanie, kolumny: f.kolumny });
  assert.deepEqual(jak(p.operacje.map((o) => o.kwotaGr)), [-1250, 500]);
});

test("anonimizacja: nagłówek bez zmian, dane bez oryginalnych liter i cyfr, ten sam kształt", () => {
  const w = BZS.anonimizuj([["Data", "Kwota"], ["2026-01-05", "ANNA NOWAK -45,10"]], 0);
  assert.deepEqual(jak(w[0]), ["Data", "Kwota"]);
  assert.match(w[1][0], /^\d{4}-\d{2}-\d{2}$/);
  assert.match(w[1][1], /^[A-Z]{4} [A-Z]{5} -\d{2},\d{2}$/);
  assert.notEqual(w[1][1], "ANNA NOWAK -45,10");
});
