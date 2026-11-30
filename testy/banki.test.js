"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { zaladuj, probka, jak } = require("./zaladuj");

const BZS = zaladuj();
const CODZ = "11114000000000000000000001", KIESZ = "11114000000000000000000002";
const PEKAO = "22124000000000000000000002", PEKAO_OSZCZ = "22124000000000000000000099";

async function jeden(nazwa, sciezka) {
  const w = await BZS.importuj([{ nazwa, sciezka, bytes: probka(nazwa) }], []);
  assert.equal(w.bledy.length, 0, JSON.stringify(w.bledy));
  assert.equal(w.pliki.length, 1, `nie rozpoznano ${nazwa}`);
  return w.pliki[0];
}

test("mBank Lista operacji: konta z nagłówka, okres, nierozliczona, rachunek kontrahenta", async () => {
  const p = await jeden("mbank-lista-operacji.csv");
  assert.equal(p.bank, "mbank");
  assert.deepEqual(Object.keys(p.konta).sort(), [CODZ, KIESZ]);
  assert.deepEqual(jak(p.okresy[CODZ]), ["2026-01-01", "2026-01-31"]);
  const [karta, przelew, wplyw, nierozl, pensja] = p.operacje;
  assert.equal(karta.kwotaGr, -8841);
  assert.equal(karta.opis, "SKLEP SPOŻYWCZY ZAKUP PRZY UŻYCIU KARTY W KRAJU");
  assert.equal(karta.kategoriaBanku, "Żywność i chemia domowa");
  assert.equal(przelew.nrbKontrahenta, KIESZ);
  assert.equal(wplyw.konto, KIESZ);
  assert.ok(nierozl.nierozliczona);
  assert.equal(pensja.kwotaGr, 900000);
});

test("mBank Historia rachunku: błąd z podpowiedzią o Liście operacji", async () => {
  const w = await BZS.importuj([{ nazwa: "h.csv", bytes: probka("mbank-historia-rachunku.csv") }], []);
  assert.equal(w.pliki.length, 0);
  assert.match(w.bledy[0].tekst, /Listę operacji/);
});

test("Pekao: własny rachunek z kierunku, data waluty, mapa kategorii", async () => {
  const p = await jeden("pekao.csv");
  const [karta, wplyw, wyj, wej] = p.operacje;
  assert.deepEqual([karta.konto, karta.kwotaGr, karta.kategoriaBanku, karta.data], [PEKAO, -3000, "Subskrypcje", "2025-03-04"]);
  assert.deepEqual([wplyw.konto, wplyw.nrbKontrahenta, wplyw.kategoriaBanku], [PEKAO, CODZ, "Wpływy - inne"]);
  assert.deepEqual([wyj.konto, wej.konto], [PEKAO, PEKAO_OSZCZ]);
});

for (const plik of ["erste-sredniki.csv", "erste-przecinki.csv"]) {
  test(`Erste (${plik}): rachunek z podsumowania, operacje, okres`, async () => {
    const p = await jeden(plik);
    const nrb = "33109000000000000000000003";
    assert.deepEqual(Object.keys(p.konta), [nrb]);
    assert.equal(p.operacje.length, 2);
    assert.equal(p.operacje[1].nrbKontrahenta, CODZ);
    assert.equal(p.operacje[1].kwotaGr, 150100);
    assert.equal(p.okresy[nrb][0], "2026-11-18");
  });
}

test("Nest: kontrahent bez kresek, okres z nagłówka", async () => {
  const p = await jeden("nest.csv");
  assert.deepEqual(jak(p.operacje.map((o) => o.kwotaGr)), [100050, -1000]);
  assert.equal(p.operacje[0].kontrahent, "KLIENT SA ul. Prosta 1");
  assert.deepEqual(jak(p.okresy["44187000000000000000000004"]), ["2024-01-01", "2025-12-31"]);
});

test("ZEN: okres z nagłówka, kwota z kropką", async () => {
  const p = await jeden("zen.csv");
  assert.equal(p.operacje.length, 1);
  assert.deepEqual([p.operacje[0].data, p.operacje[0].kwotaGr], ["2025-02-03", -1250]);
  assert.deepEqual(jak(p.okresy["55203000000000000000000005"]), ["2025-01-01", "2025-12-31"]);
});

test("Revolut: waluty z sekcji, okres z nazwy pliku", async () => {
  const p = await jeden("revolut_2025-01-01_do_2025-12-31.csv");
  const [pln, eur] = p.operacje;
  assert.deepEqual([pln.konto, pln.kwotaGr, pln.waluta], ["LT000000000000000001", -1562, "PLN"]);
  assert.deepEqual([eur.waluta, eur.kwotaGr, eur.data], ["EUR", 1000, "2025-10-09"]);
  assert.deepEqual(jak(p.okresy["LT000000000000000001"]), ["2025-01-01", "2025-12-31"]);
});

test("nieznany format (Windows-1250): trafia do kreatora z podglądem, polskie znaki czytelne", async () => {
  const w = await BZS.importuj([{ nazwa: "x.csv", sciezka: "wyciagi/moj-bank/x.csv", bytes: probka("nieznany-bank.csv") }], []);
  assert.equal(w.pliki.length, 0);
  assert.equal(w.nieznane.length, 1);
  const tekst = JSON.stringify(jak(w.nieznane[0].wiersze));
  assert.match(tekst, /Przelew przychodzący/);
});

test("folder pliku jako identyfikator konta bez numeru", () => {
  assert.equal(BZS.folderPliku("wyciagi/pko-glowne/plik.csv"), "pko-glowne");
  assert.equal(BZS.folderPliku("wyciagi/plik.csv"), "");
  assert.equal(BZS.folderPliku("plik.csv"), "");
});
