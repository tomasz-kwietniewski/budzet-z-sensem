"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { zaladuj, jak } = require("./zaladuj");

const BZS = zaladuj();

test("demo: oba pliki rozpoznane, przelewy własne sparowane, słownik uczy Erste, sensowny zen", async () => {
  const d = BZS.demo("2026-10");
  const imp = await BZS.importuj(d.pliki, []);
  assert.equal(imp.bledy.length + imp.nieznane.length, 0, JSON.stringify(imp.bledy));
  assert.deepEqual(jak(imp.pliki.map((p) => p.bank)), ["mbank", "erste"]);
  const okresy = {};
  for (const p of imp.pliki) for (const [k, o] of Object.entries(p.okresy)) (okresy[k] = okresy[k] || []).push(o);
  const ops = BZS.klasyfikuj(BZS.scal(imp.pliki), d.ustawienia, { okresy });
  const do_poprawy = ops.filter((o) => o.doPoprawy);
  // przelewy między kontami nie są ani wydatkiem, ani przychodem
  assert.ok(ops.filter((o) => /ZASILENIE KONTA/.test(o.opis)).every((o) => o.typ === "przesuniecie"));
  // supermarket z Erste nauczony z kategorii mBanku
  assert.ok(ops.filter((o) => o.bank === "erste" && /SUPERMARKET/.test(o.opis)).every((o) => o.kategoria === "Żywność i chemia domowa"));
  // na liście do poprawy: piekarnia bez historii i duży wpływ ze sprzedaży roweru
  assert.ok(do_poprawy.some((o) => /PIEKARNIA/.test(o.opis)));
  assert.ok(do_poprawy.some((o) => /SPRZEDAŻ ROWERU/.test(o.opis) && o.propozycja === "Poza budżetem"));
  const pelne = BZS.pelneMiesiace(ops).slice(-12);
  assert.equal(pelne.length, 12);
  const z = BZS.zen(ops, pelne, d.ustawienia);
  const proc = Object.fromEntries(z.czesci.map((c) => [c.nazwa, Math.round(c.proc * 100)]));
  assert.ok(proc["Stałe zobowiązania"] > 40 && proc["Stałe zobowiązania"] < 80, JSON.stringify(proc));
  assert.ok(proc["Oszczędności i inwestycje"] >= 3 && proc["Oszczędności i inwestycje"] <= 6, JSON.stringify(proc));
  assert.ok(proc["Wydatki nieregularne"] >= 8, JSON.stringify(proc));
  assert.ok(Math.abs(z.dobrProc - 100 / 8600) < 0.005);
});
