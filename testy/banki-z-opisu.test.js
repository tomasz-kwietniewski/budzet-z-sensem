"use strict";
// Banki „z opisu” (PKO BP, ING, Millennium, Alior, BNP Paribas): formaty z publicznych źródeł, próbki syntetyczne.
const test = require("node:test");
const assert = require("node:assert/strict");
const { zaladuj, probka, jak } = require("./zaladuj");
const { zbudujXlsx } = require("./zip-testowy");

const BZS = zaladuj();

async function jeden(nazwa, sciezka, bytes) {
  const w = await BZS.importuj([{ nazwa, sciezka, bytes: bytes || probka(nazwa) }], []);
  assert.equal(w.bledy.length, 0, JSON.stringify(w.bledy));
  assert.equal(w.pliki.length, 1, `nie rozpoznano ${nazwa}`);
  return w.pliki[0];
}

test("PKO BP: blokada pominięta, pola Klucz: wartość, konto z podfolderu, okres z nazwy", async () => {
  const p = await jeden("pko-zestawienie.csv", "wyciagi/pko-glowne/pko-zestawienie.csv");
  assert.equal(p.bank, "pko");
  assert.deepEqual(Object.keys(p.konta), ["folder:pko-glowne"]);
  assert.equal(p.operacje.length, 3);
  const [karta, czynsz, pensja] = p.operacje;
  assert.deepEqual([karta.kwotaGr, karta.data], [-7021, "2026-11-12"]);
  assert.match(karta.opis, /PIEKARNIA ZIARNO/);
  assert.equal(BZS.sprzedawca(karta).startsWith("PIEKARNIA ZIARNO"), true);
  assert.deepEqual([czynsz.nrbKontrahenta, czynsz.kontrahent], ["00100000000000000000000000", "JAN KOWALSKI"]);
  assert.match(czynsz.opis, /CZYNSZ 11\/2026/);
  assert.equal(pensja.kwotaGr, 800000);
  const p2 = await jeden("Zestawienie 01.11.2026 - 30.11.2026.csv", "pko.csv", probka("pko-zestawienie.csv"));
  assert.deepEqual(jak(p2.okresy.pko), ["2026-11-01", "2026-11-30"]);
});

test("ING: wstęp i stopka pominięte, rachunek z wstępu, wiersz samej blokady pominięty", async () => {
  const p = await jeden("ing-lista-transakcji.csv");
  assert.equal(p.bank, "ing");
  assert.deepEqual(Object.keys(p.konta), ["00105000000000000000000001"]);
  assert.deepEqual(jak(p.operacje.map((o) => [o.data, o.kwotaGr, o.waluta])), [["2026-11-03", -4510, "PLN"], ["2026-11-05", 12000, "PLN"]]);
  assert.equal(p.operacje[1].nrbKontrahenta, "00100000000000000000000000");
});

test("Millennium: obciążenia i uznania, rachunek z kolumny (z PL)", async () => {
  const p = await jeden("millennium-historia.csv");
  assert.equal(p.bank, "millennium");
  assert.deepEqual(jak(p.operacje.map((o) => o.kwotaGr)), [-2495, 25000]);
  assert.equal(p.operacje[0].konto, "00116000000000000000000001");
  assert.equal(p.operacje[1].nrbKontrahenta, "00100000000000000000000000");
});

test("Alior: własny rachunek z kierunku, kwota w walucie rachunku", async () => {
  const p = await jeden("alior-historia.csv");
  assert.equal(p.bank, "alior");
  const [karta, wplyw, hotel] = p.operacje;
  assert.deepEqual([karta.konto, karta.kwotaGr, karta.data], ["00249000000000000000000001", -5820, "2026-11-04"]);
  assert.deepEqual([wplyw.konto, wplyw.nrbKontrahenta, wplyw.kontrahent], ["00249000000000000000000001", "00100000000000000000000000", "ANNA NOWAK"]);
  assert.deepEqual([hotel.kwotaGr, hotel.waluta], [-4310, "PLN"]);
});

test("BNP Paribas XLSX: odrzucone pominięte, daty Excela, konto z produktu, nierozliczona", async () => {
  const nag = ["Data transakcji", "Data zaksięgowania", "Data odrzucenia", "Kwota", "Waluta", "Nadawca", "Odbiorca", "Opis", "Produkt",
    "Typ transakcji", "Kwota zlecenia", "Waluta zlecenia", "Status", "Saldo po transakcji"];
  const xlsx = await zbudujXlsx([nag,
    [{ data: 46328 }, { data: 46329 }, "", -45.5, "PLN", "", "SKLEP ABC", "Zakup", "Konto Otwarte", "Transakcja kartą", -45.5, "PLN", "Zrealizowana", 954.5],
    ["2026-11-06", "", "2026-11-07", -99, "PLN", "", "SKLEP XYZ", "Zakup", "Konto Otwarte", "Transakcja kartą", -99, "PLN", "Odrzucona", ""],
    ["2026-11-08", "", "", 1200, "PLN", "ANNA NOWAK", "", "Zwrot", "Konto Otwarte", "Przelew przychodzący", 1200, "PLN", "W realizacji", ""]]);
  const p = await jeden("Zestawienie operacji.xlsx", "wyciagi/bnp/Zestawienie operacji.xlsx", xlsx);
  assert.equal(p.bank, "bnp");
  assert.deepEqual(Object.keys(p.konta), ["bnp:bnp:Konto Otwarte"]);
  assert.deepEqual(jak(p.operacje.map((o) => [o.data, o.kwotaGr, o.nierozliczona])),
    [["2026-11-02", -4550, false], ["2026-11-08", 120000, true]]);
  assert.equal(p.operacje[1].kontrahent, "ANNA NOWAK");
});

test("pusty wzorzec BNP (sam nagłówek) jest rozpoznany, bez operacji i bez błędu", async () => {
  const nag = ["Data transakcji", "Data zaksięgowania", "Data odrzucenia", "Kwota", "Waluta", "Nadawca", "Odbiorca", "Opis", "Produkt"];
  const p = await jeden("wzorzec.xlsx", "wzorzec.xlsx", await zbudujXlsx([nag]));
  assert.equal(p.operacje.length, 0);
});

test("rozpoznanie nie myli banków: każda próbka trafia do swojego parsera", async () => {
  const pliki = ["mbank-lista-operacji.csv", "pekao.csv", "erste-sredniki.csv", "erste-przecinki.csv", "nest.csv", "zen.csv",
    "revolut_2025-01-01_do_2025-12-31.csv", "pko-zestawienie.csv", "ing-lista-transakcji.csv", "millennium-historia.csv", "alior-historia.csv"];
  const w = await BZS.importuj(pliki.map((n) => ({ nazwa: n, bytes: probka(n) })), []);
  assert.deepEqual(jak(w.pliki.map((p) => p.bank)), ["mbank", "pekao", "erste", "erste", "nest", "zen", "revolut", "pko", "ing", "millennium", "alior"]);
});
