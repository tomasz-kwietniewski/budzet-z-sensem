"use strict";
// Etap 3: inflacja GUS, płatności powtarzalne, poduszka, eksport i import reguł.
const test = require("node:test");
const assert = require("node:assert/strict");
const { zaladuj, jak } = require("./zaladuj");

const BZS = zaladuj();
const CODZ = "11110000000000000000000001", OSZCZ = "11110000000000000000000002", OBCY = "00100000000000000000000000";

function op(data, kwotaZl, opis, extra) {
  return BZS.op({ konto: CODZ, data, kwotaGr: Math.round(kwotaZl * 100), opis, bank: "test", ...extra });
}
function klasyfikuj(ops, u) {
  BZS.nadajId(ops);
  return BZS.klasyfikuj(ops, u || BZS.noweUstawienia());
}

const GUS = ["Nazwa zmiennej;Jednostka terytorialna;Sposób prezentacji;Rok;Miesiąc;Wartość;Flaga;;",
  "Wskaźnik cen towarów i usług konsumpcyjnych;Polska;Grudzień poprzedniego roku = 100;2025;12;110,0;;;",
  "Wskaźnik cen towarów i usług konsumpcyjnych;Polska;Grudzień poprzedniego roku = 100;2025;6;105,0;;;",
  "Wskaźnik cen towarów i usług konsumpcyjnych;Polska;Grudzień poprzedniego roku = 100;2026;1;101,0;;;",
  "Wskaźnik cen towarów i usług konsumpcyjnych;Polska;Poprzedni miesiąc = 100;2026;1;100,9;;;"].join("\n");

test("inflacja: plik GUS, poziom cen rok po roku, przelicznik na ostatnie ceny", () => {
  assert.equal(BZS.czyPlikGus(GUS), true);
  const t = BZS.tabelaZGus(GUS);
  assert.equal(BZS.ostatniGus(t), "2026-01");
  const poziom = BZS.poziomCen(t);
  assert.ok(Math.abs(poziom["2026-01"] - 111.1) < 1e-9);
  const p = BZS.przelicznikCen(t);
  assert.equal(p.ceny, "2026-01");
  assert.ok(Math.abs(p.mnoznik("2025-06") - 111.1 / 105) < 1e-9);
  assert.equal(p.mnoznik("2026-03"), 1);
  assert.equal(p.mnoznik("2025-01"), null);
});

test("inflacja: wbudowana tabela GUS ma dane i plik GUS w imporcie nie jest wyciągiem", async () => {
  assert.ok(BZS.GUS_OSTATNI >= "2026-01");
  assert.ok(BZS.poziomCen(BZS.GUS)["2020-01"] > 100);
  const w = await BZS.importuj([{ nazwa: "gus.csv", bytes: new TextEncoder().encode(GUS) }], []);
  assert.equal(w.nieznane.length + w.pliki.length + w.bledy.length, 0);
  assert.equal(BZS.ostatniGus(w.gus), "2026-01");
  assert.equal(BZS.tabelaCen(w.gus), BZS.GUS, "starszy plik klienta nie zastępuje wbudowanej tabeli");
});

test("płatności powtarzalne: abonament co miesiąc i ubezpieczenie co rok; zakupy w sklepie nie", () => {
  const ops = [];
  for (const m of ["01", "02", "03", "04", "05", "06"]) ops.push(op(`2026-${m}-07`, -49, "NETFLIX.COM", { kategoriaBanku: "VoD" }));
  ops.push(op("2025-03-10", -1200, "POLISA OC", { nrbKontrahenta: OBCY, kategoriaBanku: "Ubezpieczenie auta" }));
  ops.push(op("2026-03-12", -1260, "POLISA OC", { nrbKontrahenta: OBCY, kategoriaBanku: "Ubezpieczenie auta" }));
  for (const d of ["01-03", "01-10", "01-17", "02-02", "02-09", "03-05"]) ops.push(op(`2026-${d}`, -80, "PIEKARNIA ZIARNO", { kategoriaBanku: "Żywność i chemia domowa" }));
  klasyfikuj(ops);
  const p = BZS.powtarzalne(ops, BZS.noweUstawienia());
  assert.deepEqual(jak(p.map((x) => [x.kategoria, x.cykl, x.rocznie])), [["Ubezpieczenie auta", "co rok", 123000], ["VoD", "co miesiąc", 58800]]);
  assert.equal(p[1].czesc, "Zachcianki");
  assert.equal(p[1].aktywna, true);
  assert.ok(p[1].id);
});

test("poduszka: koszty stałe, 3 i 6 miesięcy, nieregularne / 10, ostatnie saldo konta oszczędnościowego", () => {
  const u = BZS.noweUstawienia();
  u.konta[OSZCZ] = { nazwa: "Poduszka", rola: "oszczednosci" };
  const ops = [];
  for (const m of ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"]) {
    ops.push(op(`2025-${m}-05`, -3000, "CZYNSZ", { kategoriaBanku: "Czynsz i wynajem" }));
    ops.push(op(`2025-${m}-28`, -100, "KINO", { kategoriaBanku: "Wyjścia i wydarzenia" }));
  }
  ops.push(op("2025-07-10", -6000, "HOTEL", { kategoriaBanku: "Podróże i wyjazdy" }));
  ops.push(op("2025-12-31", 500, "ODSETKI", { konto: OSZCZ, saldoGr: 2050000 }));
  ops.push(op("2025-12-31", 500, "ODSETKI", { konto: OSZCZ, saldoGr: 2000000 }));
  klasyfikuj(ops, u);
  const d = BZS.poduszka(ops, BZS.pelneMiesiace(ops), u);
  assert.equal(d.miesiecy, 12);
  assert.deepEqual([d.staleMies, d.trzy, d.szesc], [300000, 900000, 1800000]);
  assert.equal(d.naFwn, 60000);
  assert.deepEqual(jak(d.oszczednosci.map((o) => [o.konto, o.saldoGr])), [[OSZCZ, 2050000]]);
});

test("reguły: eksport bez rachunków i bez reguł z importu, import nie nadpisuje reguł klienta", () => {
  const u = BZS.noweUstawienia();
  u.reguly = [
    { klucz: { nrb: OBCY }, kategoria: "Czynsz i wynajem", zrodlo: "klient" },
    { klucz: { sprzedawca: "PIEKARNIA ZIARNO" }, kategoria: "Żywność i chemia domowa", zrodlo: "klient" },
    { klucz: { sprzedawca: "KINO" }, kategoria: "Wyjścia i wydarzenia", zrodlo: "import" },
  ];
  u.czesci = { VoD: "Stałe zobowiązania" };
  const e = BZS.eksportujReguly(u, { bezNrb: true });
  assert.deepEqual(jak(e.reguly), [{ klucz: { sprzedawca: "PIEKARNIA ZIARNO" }, kategoria: "Żywność i chemia domowa" }]);
  assert.equal(e.typ, "budzet-reguly");
  assert.equal(JSON.stringify(e).includes(OBCY), false);
  const v = BZS.noweUstawienia();
  v.reguly = [{ klucz: { sprzedawca: "PIEKARNIA ZIARNO" }, kategoria: "Jedzenie poza domem", zrodlo: "klient" }];
  v.czesci = { VoD: "Zachcianki" };
  const w = BZS.importujReguly(v, JSON.parse(JSON.stringify(BZS.eksportujReguly(u))));
  assert.deepEqual([w.dodane, w.konflikty.length], [1, 1]);
  assert.equal(v.reguly.find((r) => r.klucz.sprzedawca === "PIEKARNIA ZIARNO").kategoria, "Jedzenie poza domem");
  assert.equal(v.reguly.find((r) => r.klucz.nrb === OBCY).zrodlo, "import");
  assert.equal(v.czesci.VoD, "Zachcianki");
  assert.throws(() => BZS.importujReguly(v, { wersja: 1 }), /plik reguł/);
});

test("oczekiwany miesiąc GUS: do 15. dnia dwa miesiące wstecz, potem jeden", () => {
  assert.equal(BZS.oczekiwanyGus(new Date(2026, 11, 1)), "2026-10");
  assert.equal(BZS.oczekiwanyGus(new Date(2026, 11, 16)), "2026-11");
  assert.equal(BZS.oczekiwanyGus(new Date(2027, 0, 10)), "2026-11");
  assert.equal(BZS.oczekiwanyGus(new Date(2027, 1, 20)), "2027-01");
});
