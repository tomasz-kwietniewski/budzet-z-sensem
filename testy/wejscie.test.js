"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { zaladuj, jak } = require("./zaladuj");
const { zbudujXlsx } = require("./zip-testowy");

const BZS = zaladuj();

test("kodowanie: UTF-8 z BOM, bez BOM i Windows-1250", () => {
  const tekst = "Żółć gęślą jaźń";
  const utf8 = new TextEncoder().encode(tekst);
  assert.equal(BZS.dekoduj(utf8), tekst);
  assert.equal(BZS.dekoduj(new Uint8Array([0xef, 0xbb, 0xbf, ...utf8])), tekst);
  // „Żółć” w Windows-1250
  assert.equal(BZS.dekoduj(new Uint8Array([0xaf, 0xf3, 0xb3, 0xe6])), "Żółć");
});

test("CSV: cudzysłowy, separator w polu, podwojony cudzysłów, wykrycie separatora", () => {
  const w = BZS.csv('a;"b;c";"d ""e"""\r\n1;2;3\n');
  assert.deepEqual(jak(w), [["a", "b;c", 'd "e"'], ["1", "2", "3"]]);
  assert.equal(BZS.wykryjSeparator('"Data","Kwota","Opis, z przecinkiem"\n"2026-01-01","-10.00","x"'), ",");
  assert.equal(BZS.wykryjSeparator("a;b;c\n1;2;3"), ";");
});

test("kwoty w groszach", () => {
  assert.equal(BZS.kwotaGr("-1 800,00 PLN"), -180000);
  assert.equal(BZS.kwotaGr("5001,00"), 500100);
  assert.equal(BZS.kwotaGr("2 000,50"), 200050);
  assert.equal(BZS.kwotaGr("1.234,56"), 123456);
  assert.equal(BZS.kwotaGr("1,234.56"), 123456);
  assert.equal(BZS.kwotaGr("-12.5"), -1250);
  assert.equal(BZS.kwotaGr("+300"), 30000);
  assert.equal(BZS.kwotaGr("-50.00"), -5000);
  assert.equal(BZS.kwotaGr(-12.34), -1234);
  assert.ok(Number.isNaN(BZS.kwotaGr("brak")));
});

test("daty w różnych zapisach", () => {
  assert.equal(BZS.data("2026-11-05"), "2026-11-05");
  assert.equal(BZS.data("05-11-2026"), "2026-11-05");
  assert.equal(BZS.data("5.11.2026"), "2026-11-05");
  assert.equal(BZS.data("20261105"), "2026-11-05");
  assert.equal(BZS.data("5 Nov 2026"), "2026-11-05");
  assert.equal(BZS.data("5 lis 2026"), "2026-11-05");
  assert.equal(BZS.data("2026-11-05 13:45:00"), "2026-11-05");
  assert.equal(BZS.data("Opis"), "");
});

for (const deflate of [false, true]) {
  test(`XLSX (${deflate ? "deflate" : "bez kompresji"}): tekst, liczba, inlineStr, data`, async () => {
    const bajty = zbudujXlsx([
      ["Data transakcji", "Kwota", "Opis"],
      [{ data: 46331 }, -123.45, { inline: "Sklep & Spółka" }],
      ["2026-11-02", 2500, "Wynagrodzenie"],
    ], deflate);
    const w = await BZS.czytajXlsx(bajty);
    assert.deepEqual(jak(w[0]), ["Data transakcji", "Kwota", "Opis"]);
    assert.equal(w[1][0], "2026-11-05");
    assert.equal(w[1][1], -123.45);
    assert.equal(w[1][2], "Sklep & Spółka");
    assert.deepEqual(jak(w[2]), ["2026-11-02", 2500, "Wynagrodzenie"]);
  });
}
