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
  assert.equal(BZS.dodajKategorie(u, "  ", "Rachunki za dom"), "Podaj nazwę kategorii.");
  assert.match(BZS.dodajKategorie(u, "x".repeat(41), "Rachunki za dom"), /40 znaków/);
  assert.equal(BZS.dodajKategorie(u, "Zwierzęta", "Nie ma takiej"), "Wybierz grupę.");
  assert.match(BZS.dodajKategorie(u, "paliwo", "Auto i transport"), /już jest/);
  assert.match(BZS.dodajKategorie(u, "Pomiń", "Rachunki za dom"), /już jest/);
  assert.equal(BZS.dodajKategorie(u, "  Zwierzęta   domowe ", "Rachunki za dom"), null);
  assert.deepEqual({ ...u.kategorieWlasne }, { "Zwierzęta domowe": "Rachunki za dom" });
  assert.match(BZS.dodajKategorie(u, "ZWIERZĘTA DOMOWE", "Rachunki za dom"), /już jest/);
});

test("własna kategoria wydatku: na liście wydatków, w swojej grupie, domyślnie stałe zobowiązania", () => {
  const u = BZS.noweUstawienia();
  BZS.dodajKategorie(u, "Zwierzęta", "Rachunki za dom");
  assert.ok(BZS.kategorieWydatkow(u).includes("Zwierzęta"));
  assert.ok(!BZS.kategoriePrzychodow(u).includes("Zwierzęta"));
  assert.equal(BZS.grupaKategorii("Zwierzęta", u), "Rachunki za dom");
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
  BZS.dodajKategorie(u, "Zwierzęta", "Rachunki za dom");
  BZS.dodajKategorie(u, "Działka", "Rachunki za dom");
  u.czesci["Działka"] = "Wydatki nieregularne";
  u.reguly.push({ klucz: { sprzedawca: "ZOO MARKET" }, kategoria: "Zwierzęta" });
  assert.equal(BZS.uzyciaKategorii(u, "Zwierzęta"), 1);
  assert.equal(BZS.usunKategorie(u, "Zwierzęta"), false);
  assert.equal(BZS.usunKategorie(u, "Działka"), true);
  assert.deepEqual({ ...u.kategorieWlasne }, { "Zwierzęta": "Rachunki za dom" });
  assert.equal(u.czesci["Działka"], undefined);
  const plik = BZS.eksportujReguly(u, {});
  assert.deepEqual({ ...plik.kategorieWlasne }, { "Zwierzęta": "Rachunki za dom" });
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

test("grupy 1.3.0: rachunki osobno od remontu, kursy od dzieci, odzież od zdrowia, elektronika od subskrypcji", () => {
  const g = (k) => BZS.grupaKategorii(k, BZS.noweUstawienia());
  assert.equal(g("Prąd"), "Rachunki za dom");
  assert.equal(g("AGD"), "Wyposażenie i remont");
  assert.equal(g("Szkolenia i kursy"), "Kursy i szkolenia");
  assert.equal(g("Szkoła i wyprawka"), "Dzieci i szkoła");
  assert.equal(g("Odzież i obuwie"), "Odzież i obuwie");
  assert.equal(g("Zdrowie i uroda"), "Zdrowie i osobiste");
  assert.equal(g("Elektronika"), "Elektronika");
  assert.equal(g("Usługi w chmurze"), "Subskrypcje");
  // każda kategoria wbudowana jest w dokładnie jednej grupie
  const wszystkie = Object.values(BZS.GRUPY).flat();
  assert.equal(new Set(wszystkie).size, wszystkie.length);
});

test("ustawienia sprzed 1.3.0: stare nazwy grup przechodzą na nowe (plik ustawień i import reguł)", () => {
  const stare = { ...jak(BZS.noweUstawienia()), kategorieWlasne: { "Zwierzęta": "Dom i rachunki", "Korki": "Dzieci i edukacja" },
    grupyKategorii: { "Rower": "Elektronika i subskrypcje" } };
  const u = BZS.wczytajUstawienia(JSON.stringify(stare));
  assert.deepEqual({ ...u.kategorieWlasne }, { "Zwierzęta": "Rachunki za dom", "Korki": "Dzieci i szkoła" });
  assert.equal(BZS.grupaKategorii("Rower", u), "Subskrypcje");
  // nawet bez migracji (np. dane w pamięci) stara albo nieznana grupa nie znika z sum
  assert.equal(BZS.grupaKategorii("X", { kategorieWlasne: { X: "Dom i rachunki" } }), "Rachunki za dom");
  assert.equal(BZS.grupaKategorii("Y", { kategorieWlasne: { Y: "Grupa z przyszłości" } }), BZS.INNE);
  const cel = BZS.noweUstawienia();
  BZS.importujReguly(cel, { typ: "budzet-reguly", reguly: [], kategorieWlasne: { "Działka": "Dom i rachunki" },
    grupyKategorii: { "Rower": "Wyjazdy i rozrywka", "Paliwo": "Nie ma takiej" } });
  assert.deepEqual({ ...cel.kategorieWlasne }, { "Działka": "Rachunki za dom" });
  assert.deepEqual({ ...cel.grupyKategorii }, { "Rower": "Wyjazdy i rozrywka" });
});

test("przeniesienie kategorii wbudowanej do innej grupy, powrót do domyślnej usuwa wpis, eksport je zabiera", () => {
  const u = BZS.noweUstawienia();
  assert.equal(BZS.przeniesKategorie(u, "Rower", "Wyjazdy i rozrywka"), null);
  assert.equal(BZS.grupaKategorii("Rower", u), "Wyjazdy i rozrywka");
  assert.equal(BZS.grupaKategorii("Rower", BZS.noweUstawienia()), "Auto i transport");
  assert.deepEqual({ ...BZS.eksportujReguly(u, {}).grupyKategorii }, { "Rower": "Wyjazdy i rozrywka" });
  assert.equal(BZS.przeniesKategorie(u, "Rower", "Auto i transport"), null);
  assert.deepEqual({ ...u.grupyKategorii }, {});
  assert.equal(BZS.przeniesKategorie(u, "Nie ma takiej", "Auto i transport"), "Wybierz kategorię z listy.");
  assert.equal(BZS.przeniesKategorie(u, "Rower", "Przychody"), "Wybierz grupę.");
});
