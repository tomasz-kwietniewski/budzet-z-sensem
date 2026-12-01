"use strict";
// Własne kategorie klienta: dodawanie, grupa, typ (wydatek albo wpływ), usuwanie, eksport.
const test = require("node:test");
const assert = require("node:assert/strict");
const { zaladuj, jak } = require("./zaladuj");

const BZS = zaladuj();
const CODZ = "11110000000000000000000001";

function op(data, kwotaZl, opis) {
  return BZS.op({ konto: CODZ, data, kwotaGr: Math.round(kwotaZl * 100), opis, bank: "test" });
}

test("dodawanie: walidacja nazwy, grupy i powtórzeń (bez względu na wielkość liter)", () => {
  const u = BZS.noweUstawienia();
  assert.equal(BZS.dodajKategorie(u, "  ", "Dom i rachunki"), "Podaj nazwę kategorii.");
  assert.match(BZS.dodajKategorie(u, "x".repeat(41), "Dom i rachunki"), /40 znaków/);
  assert.equal(BZS.dodajKategorie(u, "Zwierzęta", "Nie ma takiej"), "Wybierz grupę.");
  assert.match(BZS.dodajKategorie(u, "paliwo", "Auto i transport"), /już jest/);
  assert.match(BZS.dodajKategorie(u, "Pomiń", "Dom i rachunki"), /już jest/);
  assert.equal(BZS.dodajKategorie(u, "  Zwierzęta   domowe ", "Dom i rachunki"), null);
  assert.deepEqual({ ...u.kategorieWlasne }, { "Zwierzęta domowe": "Dom i rachunki" });
  assert.match(BZS.dodajKategorie(u, "ZWIERZĘTA DOMOWE", "Dom i rachunki"), /już jest/);
});

test("własna kategoria wydatku: na liście wydatków, w swojej grupie, domyślnie stałe zobowiązania", () => {
  const u = BZS.noweUstawienia();
  BZS.dodajKategorie(u, "Zwierzęta", "Dom i rachunki");
  assert.ok(BZS.kategorieWydatkow(u).includes("Zwierzęta"));
  assert.ok(!BZS.kategoriePrzychodow(u).includes("Zwierzęta"));
  assert.equal(BZS.grupaKategorii("Zwierzęta", u), "Dom i rachunki");
  assert.equal(BZS.czescKategorii("Zwierzęta", u), "Stałe zobowiązania");
  const ops = [op("2026-03-02", -120, "SKLEP ZOOLOGICZNY")];
  BZS.nadajId(ops);
  u.decyzje[ops[0].id] = { kategoria: "Zwierzęta" };
  BZS.klasyfikuj(ops, u);
  assert.equal(ops[0].typ, "wydatek");
  assert.equal(ops[0].kategoria, "Zwierzęta");
});

test("własna kategoria w grupie Przychody liczy się jako wpływ (decyzja i reguła)", () => {
  const u = BZS.noweUstawienia();
  BZS.dodajKategorie(u, "Korepetycje", BZS.GRUPA_PRZYCHODOW);
  assert.ok(BZS.kategoriePrzychodow(u).includes("Korepetycje"));
  assert.ok(!BZS.kategorieWydatkow(u).includes("Korepetycje"));
  const ops = [op("2026-03-05", 300, "ANNA NOWAK KOREPETYCJE"), op("2026-04-05", 300, "ANNA NOWAK KOREPETYCJE")];
  BZS.nadajId(ops);
  u.decyzje[ops[0].id] = { kategoria: "Korepetycje" };
  u.reguly.push({ klucz: { tytul: "KOREPETYCJE" }, kategoria: "Korepetycje" });
  BZS.klasyfikuj(ops, u);
  assert.deepEqual(ops.map((o) => [o.typ, o.kategoria]), [["przychod", "Korepetycje"], ["przychod", "Korepetycje"]]);
  // bez własnej kategorii ta sama nazwa byłaby wydatkiem (zwrotem)
  assert.equal(BZS.typKategorii("Korepetycje", 30000, BZS.noweUstawienia()), "wydatek");
});

test("usuwanie: tylko nieużywana kategoria; eksport reguł zabiera własne kategorie", () => {
  const u = BZS.noweUstawienia();
  BZS.dodajKategorie(u, "Zwierzęta", "Dom i rachunki");
  BZS.dodajKategorie(u, "Działka", "Dom i rachunki");
  u.czesci["Działka"] = "Wydatki nieregularne";
  u.reguly.push({ klucz: { sprzedawca: "ZOO MARKET" }, kategoria: "Zwierzęta" });
  assert.equal(BZS.uzyciaKategorii(u, "Zwierzęta"), 1);
  assert.equal(BZS.usunKategorie(u, "Zwierzęta"), false);
  assert.equal(BZS.usunKategorie(u, "Działka"), true);
  assert.deepEqual({ ...u.kategorieWlasne }, { "Zwierzęta": "Dom i rachunki" });
  assert.equal(u.czesci["Działka"], undefined);
  const plik = BZS.eksportujReguly(u, {});
  assert.deepEqual({ ...plik.kategorieWlasne }, { "Zwierzęta": "Dom i rachunki" });
});

test("model 60/20/10/10: ustawienia z części Emerytura i Cele długoterminowe wczytują się jako Oszczędności i inwestycje", () => {
  assert.deepEqual(jak(BZS.CZESCI), ["Stałe zobowiązania", "Oszczędności i inwestycje", "Wydatki nieregularne", "Zachcianki"]);
  assert.equal(BZS.WZORZEC.reduce((a, b) => a + b, 0), 100);
  const stare = { ...jak(BZS.noweUstawienia()), konta: { A: { rola: "oszczednosci", czesc: "Cele długoterminowe" },
    B: { rola: "oszczednosci", czesc: "Wydatki nieregularne" }, C: { rola: "emerytura", czesc: "Emerytura" } } };
  const u = BZS.wczytajUstawienia(JSON.stringify(stare));
  assert.deepEqual([u.konta.A.czesc, u.konta.B.czesc, u.konta.C.czesc], ["Oszczędności i inwestycje", "Wydatki nieregularne", "Oszczędności i inwestycje"]);
  assert.equal(BZS.czescKonta("X", u), "Oszczędności i inwestycje");
  // ustawienia z wersji 1.1.x z częścią „Inwestycje”
  const z11 = BZS.wczytajUstawienia(JSON.stringify({ ...jak(BZS.noweUstawienia()), konta: { D: { rola: "oszczednosci", czesc: "Inwestycje" } } }));
  assert.equal(z11.konta.D.czesc, "Oszczędności i inwestycje");
});
