"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { zaladuj, jak } = require("./zaladuj");

const BZS = zaladuj();
const CODZ = "11110000000000000000000001", OSZCZ = "11110000000000000000000002", IKE = "55100000000000000000000005";
const PARTNER = "66100000000000000000000006", FIRMA = "77100000000000000000000007", OBCY = "00100000000000000000000000";
const BRAMKA = "99100000000000000000000009";

let n = 0;
function op(konto, kwotaZl, opis, extra) {
  n++;
  return BZS.op({ konto, data: "2026-01-05", kwotaGr: Math.round(kwotaZl * 100), opis, bank: "test", ...extra });
}
function klasyfikuj(operacje, ustawienia) {
  BZS.nadajId(operacje);
  return BZS.klasyfikuj(operacje, ustawienia || BZS.noweUstawienia());
}
const tk = (o) => [o.typ, o.kategoria];

test("przelew między dwoma kontami codziennymi z importu: przesunięcie po obu stronach", () => {
  const a = op(CODZ, -500, "PRZELEW", { nrbKontrahenta: OSZCZ }), b = op(OSZCZ, 500, "PRZELEW", { nrbKontrahenta: CODZ });
  klasyfikuj([a, b]);
  assert.deepEqual([a.typ, b.typ], ["przesuniecie", "przesuniecie"]);
});

test("konto oszczędności w imporcie: odłożone tylko po stronie codziennej, część z konta (FWN)", () => {
  const u = BZS.noweUstawienia();
  u.konta[OSZCZ] = { nazwa: "Fundusz nieregularnych", rola: "oszczednosci", czesc: "Wydatki nieregularne" };
  const a = op(CODZ, -500, "NA FWN", { nrbKontrahenta: OSZCZ }), b = op(OSZCZ, 500, "NA FWN", { nrbKontrahenta: CODZ });
  const karta = op(OSZCZ, -120, "PŁATNOŚĆ KARTĄ HOTEL", { kategoriaBanku: "Podróże i wyjazdy" });
  klasyfikuj([a, b, karta], u);
  assert.deepEqual([a.typ, a.kategoria, a.czesc], ["odlozone", "Fundusz nieregularnych", "Wydatki nieregularne"]);
  assert.equal(b.typ, "przesuniecie");
  assert.deepEqual(tk(karta), ["wydatek", "Podróże i wyjazdy"]);
});

test("emerytura poza importem, partner, firma, konto poza budżetem", () => {
  const u = BZS.noweUstawienia();
  u.konta[IKE] = { nazwa: "IKE", rola: "emerytura" };
  u.konta[PARTNER] = { nazwa: "Konto Anny", rola: "partner" };
  u.konta[FIRMA] = { nazwa: "Firma", rola: "firma" };
  const ike = op(CODZ, -1000, "WPŁATA IKE", { nrbKontrahenta: IKE });
  const doP = op(CODZ, -800, "NA RACHUNKI", { nrbKontrahenta: PARTNER });
  const odP = op(CODZ, 900, "ZWROT", { nrbKontrahenta: PARTNER });
  const zFirmy = op(CODZ, 7000, "WYPŁATA", { nrbKontrahenta: FIRMA });
  klasyfikuj([ike, doP, odP, zFirmy], u);
  assert.deepEqual([ike.typ, ike.czesc], ["odlozone", "Oszczędności i inwestycje"]);
  assert.deepEqual(tk(doP), ["wydatek", "Przekazane partnerowi"]);
  assert.deepEqual(tk(odP), ["przychod", "Od partnera"]);
  assert.deepEqual(tk(zFirmy), ["przychod", "Wynagrodzenie (z firmy)"]);
});

test("pensja z tytułu wpływu, także od progu dużych wpływów; wypływ z takim tytułem to nie pensja", () => {
  const ops = [op(CODZ, 9000, "WYNAGRODZENIE ZA 01/2026", { nrbKontrahenta: OBCY }),
    op(CODZ, -300, "WYNAGRODZENIE ZA USŁUGĘ", { nrbKontrahenta: OBCY })];
  klasyfikuj(ops);
  assert.deepEqual(tk(ops[0]), ["przychod", "Wynagrodzenie"]);
  assert.equal(ops[1].typ, "wydatek");
});

test("reguła klienta po rachunku odbiorcy i po sprzedawcy; bramka płatności nie uczy się po rachunku", () => {
  const u = BZS.noweUstawienia();
  const czynsz = op(CODZ, -1500, "OPŁATA ZA MIESZKANIE", { nrbKontrahenta: OBCY });
  const p24 = op(CODZ, -200, "PRZELEWY24 ZAMÓWIENIE KSIĘGARNIA", { nrbKontrahenta: BRAMKA });
  klasyfikuj([czynsz, p24], u);
  assert.deepEqual(jak(BZS.dodajRegule(u, czynsz, "Czynsz i wynajem")), { nrb: OBCY });
  assert.ok(BZS.dodajRegule(u, p24, "Multimedia, książki i prasa").sprzedawca);
  const nowe = [op(CODZ, -1500, "CZYNSZ LUTY", { nrbKontrahenta: OBCY }),
    op(CODZ, -90, "PRZELEWY24 SKLEP Z BUTAMI", { nrbKontrahenta: BRAMKA })];
  klasyfikuj(nowe, u);
  assert.deepEqual(tk(nowe[0]), ["wydatek", "Czynsz i wynajem"]);
  assert.notEqual(nowe[1].kategoria, "Multimedia, książki i prasa");
});

test("nazwa sprzedawcy bez szumu z opisu karty", () => {
  assert.equal(BZS.sprzedawca(BZS.op({ opis: "DOP. MC 123456******1234 PŁATNOŚĆ KARTĄ 24.95 PLN PIEKARNIA ZIARNO Lublin" })),
    "PIEKARNIA ZIARNO LUBLIN");
  assert.equal(BZS.sprzedawca(BZS.op({ opis: "SKLEP SPOŻYWCZY ZAKUP PRZY UŻYCIU KARTY W KRAJU" })), "SPOŻYWCZY");
  assert.equal(BZS.sprzedawca(BZS.op({ opis: "YouTube (Usługodawca)" })), "YOUTUBE");
  assert.equal(BZS.sprzedawca(BZS.op({ opis: "X", kontrahent: "Jan Kowalski" })), "JAN KOWALSKI");
});

test("słownik: sprzedawca z kategorią w historii nadaje ją operacji bez kategorii z innego banku", () => {
  const ops = [
    op(CODZ, -10, "PIEKARNIA ZIARNO ZAKUP PRZY UŻYCIU KARTY", { kategoriaBanku: "Żywność i chemia domowa" }),
    op(CODZ, -12, "PIEKARNIA ZIARNO ZAKUP PRZY UŻYCIU KARTY", { kategoriaBanku: "Żywność i chemia domowa", data: "2026-01-09" }),
    op(OSZCZ, -9.99, "DOP. MC PŁATNOŚĆ KARTĄ 9.99 PLN PIEKARNIA ZIARNO"),
  ];
  klasyfikuj(ops);
  assert.deepEqual(tk(ops[2]), ["wydatek", "Żywność i chemia domowa"]);
  assert.equal(ops[2].doPoprawy, null);
});

test("przelew własny bez numeru drugiego konta: para po kwocie z innego konta z importu", () => {
  const a = op(CODZ, -700, "PRZELEW WŁASNY", { kategoriaBanku: "Przelew własny" });
  const b = op(OSZCZ, 700, "ZASILENIE", { data: "2026-01-06" });
  klasyfikuj([a, b]);
  assert.deepEqual([a.typ, b.typ], ["przesuniecie", "przesuniecie"]);
});

test("wpływ z własną kategorią z banku to przychód, a wpływ w kategorii wydatków to zwrot", () => {
  const ops = [op(CODZ, 600, "OD DZIADKÓW", { kategoriaBanku: "Wpływ od dziadków" }),
    op(CODZ, 80, "ZWROT TOWARU", { kategoriaBanku: "Odzież i obuwie" })];
  klasyfikuj(ops);
  assert.deepEqual(tk(ops[0]), ["przychod", "Wpływ od dziadków"]);
  assert.deepEqual(tk(ops[1]), ["wydatek", "Odzież i obuwie"]);
});

test("zwrot od sprzedawcy pomniejsza wydatek w tej samej kategorii", () => {
  const zakup = op(CODZ, -199, "SKLEP BUTY ZAKUP PRZY UŻYCIU KARTY", { kategoriaBanku: "Odzież i obuwie" });
  const zwrot = op(CODZ, 199, "SKLEP BUTY ZWROT", { data: "2026-01-20" });
  klasyfikuj([zakup, zwrot]);
  assert.deepEqual(tk(zwrot), ["wydatek", "Odzież i obuwie"]);
});

test("duży jednorazowy wpływ trafia do „Do poprawy” z propozycją poza budżetem; regularny nie", () => {
  const ops = [];
  for (const m of ["2026-01", "2026-02", "2026-03"]) ops.push(op(CODZ, 8000, "PRZELEW OD PRACODAWCY", { nrbKontrahenta: OBCY, data: m + "-10" }));
  const sprzedaz = op(CODZ, 30000, "SPRZEDAŻ SAMOCHODU", { data: "2026-03-15", nrbKontrahenta: "12100000000000000000000012" });
  klasyfikuj([...ops, sprzedaz]);
  assert.equal(ops[0].doPoprawy !== "duży jednorazowy wpływ", true);
  assert.deepEqual([sprzedaz.doPoprawy, sprzedaz.propozycja], ["duży jednorazowy wpływ", "Poza budżetem"]);
});

test("decyzja klienta dla operacji wygrywa i zdejmuje ją z listy „Do poprawy”", () => {
  const u = BZS.noweUstawienia();
  const o = op(CODZ, -45, "COŚ DZIWNEGO");
  klasyfikuj([o], u);
  assert.equal(o.doPoprawy, "bez kategorii");
  u.decyzje[o.id] = { kategoria: "Prezenty i wsparcie", komentarz: "prezent dla mamy" };
  const o2 = op(CODZ, -45, "COŚ DZIWNEGO");
  klasyfikuj([o2], u);
  assert.deepEqual([o2.typ, o2.kategoria, o2.doPoprawy, o2.komentarz], ["wydatek", "Prezenty i wsparcie", null, "prezent dla mamy"]);
});

test("kategorie banku: oszczędności, gotówka, przelew własny z nieznanym kontem, waluta", () => {
  const ops = [op(CODZ, -300, "IKE", { kategoriaBanku: "Emerytura" }), op(CODZ, -200, "BANKOMAT", { kategoriaBanku: "Wypłata gotówki" }),
    op(CODZ, -900, "PRZELEW", { kategoriaBanku: "Przelew własny", data: "2026-02-20" }), op(CODZ, -10, "EUR", { waluta: "EUR" })];
  klasyfikuj(ops);
  assert.deepEqual([ops[0].typ, ops[0].czesc], ["odlozone", "Oszczędności i inwestycje"]);
  assert.deepEqual(tk(ops[1]), ["wydatek", "Gotówka"]);
  assert.equal(ops[2].typ, "sprawdz");
  assert.ok(ops[2].doPoprawy);
  assert.equal(ops[3].typ, "waluta");
});

test("wykrywanie kont: z plików i rachunki, które wyglądają na własne", () => {
  const ops = [op(CODZ, -100, "PRZELEW WŁASNY NA OSZCZĘDNOŚCI", { nrbKontrahenta: OSZCZ }), op(CODZ, -5, "SKLEP", { nrbKontrahenta: OBCY })];
  const k = BZS.wykryjKonta([{ bank: "mbank", konta: { [CODZ]: "Codzienne" } }], ops);
  assert.deepEqual(jak(k.map((x) => [x.id, x.zPliku])), [[CODZ, true], [OSZCZ, false]]);
});

test("duży jednorazowy wydatek trafia do „Do poprawy” z propozycją poza budżetem; regularna rata nie", () => {
  const ops = [];
  for (const m of ["2026-01", "2026-02", "2026-03"]) ops.push(op(CODZ, -6000, "RATA KREDYTU", { nrbKontrahenta: OBCY, data: m + "-10", kategoriaBanku: "Spłata kredytu" }));
  const dar = op(CODZ, -80000, "DAROWIZNA", { data: "2026-03-15", kategoriaBanku: "Darowizny", nrbKontrahenta: "12100000000000000000000012" });
  const maly = op(CODZ, -4999, "SKLEP", { data: "2026-02-15", kategoriaBanku: "Odzież i obuwie" });
  klasyfikuj([...ops, dar, maly]);
  assert.equal(ops[2].doPoprawy, null);
  assert.equal(maly.doPoprawy, null);
  assert.deepEqual([dar.kategoria, dar.propozycja], ["Darowizny", "Poza budżetem"]);
  assert.match(dar.doPoprawy, /duży jednorazowy wydatek/);
  const u = BZS.noweUstawienia();
  u.decyzje[dar.id] = { kategoria: "Darowizny" };
  const dar2 = op(CODZ, -80000, "DAROWIZNA", { data: "2026-03-15", kategoriaBanku: "Darowizny", nrbKontrahenta: "12100000000000000000000012" });
  klasyfikuj([...ops.map((x) => ({ ...x })), dar2], u);
  assert.deepEqual([dar2.typ, dar2.kategoria, dar2.doPoprawy], ["wydatek", "Darowizny", null]);
});

test("Klarna i PayPo w „Opłaty i odsetki” trafiają do Do poprawy; zwykła opłata bankowa nie", () => {
  const u = BZS.noweUstawienia();
  const ops = [
    BZS.op({ konto: "11110000000000000000000001", data: "2026-03-02", kwotaGr: -9900, opis: "Klarna HTTP://KLARNA.COM/ BLIK ZAKUP", kategoriaBanku: "Opłaty i odsetki", bank: "test" }),
    BZS.op({ konto: "11110000000000000000000001", data: "2026-03-03", kwotaGr: -12000, opis: "PAYPO.PL BLIK ZAKUP E-COMMERCE", kategoriaBanku: "Opłaty i odsetki", bank: "test" }),
    BZS.op({ konto: "11110000000000000000000001", data: "2026-03-04", kwotaGr: -700, opis: "OPŁATA ZA KARTĘ", kategoriaBanku: "Opłaty i odsetki", bank: "test" }),
  ];
  BZS.nadajId(ops);
  BZS.klasyfikuj(ops, u);
  assert.match(ops[0].doPoprawy || "", /odroczona/);
  assert.match(ops[1].doPoprawy || "", /odroczona/);
  assert.equal(ops[2].doPoprawy, null);
  assert.equal(ops[0].propozycja, "Opłaty i odsetki");
  // decyzja klienta zdejmuje pozycję z listy
  u.decyzje[ops[0].id] = { kategoria: "Odzież i obuwie" };
  BZS.klasyfikuj(ops, u);
  assert.equal(ops[0].doPoprawy, null);
  assert.equal(ops[0].kategoria, "Odzież i obuwie");
});

test("wypłata gotówki od 1 000 zł trafia do Do poprawy (także powtarzalna), drobna nie", () => {
  const u = BZS.noweUstawienia();
  const wyp = (data, zl) => BZS.op({ konto: "11110000000000000000000001", data, kwotaGr: -zl * 100, opis: "WYPŁATA Z BANKOMATU", kategoriaBanku: "Wypłata gotówki", bank: "test" });
  const ops = [wyp("2026-01-10", 4000), wyp("2026-01-12", 300),
    wyp("2026-02-01", 2000), wyp("2026-03-01", 2000), wyp("2026-04-01", 2100)];
  BZS.nadajId(ops);
  BZS.klasyfikuj(ops, u);
  assert.match(ops[0].doPoprawy || "", /gotówki/);
  assert.equal(ops[0].propozycja, "Gotówka");
  assert.equal(ops[1].doPoprawy, null);
  // wykończenie domu gotówką co miesiąc wygląda jak stała wypłata, więc powtarzalne też są na liście
  assert.ok(ops.slice(2).every((o) => /gotówki/.test(o.doPoprawy || "")));
  u.decyzje[ops[2].id] = { kategoria: "Gotówka" };
  BZS.klasyfikuj(ops, u);
  assert.equal(ops[2].doPoprawy, null);
});
