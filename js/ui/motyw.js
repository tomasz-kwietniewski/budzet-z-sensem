// Interfejs: wygląd jasny albo ciemny. Ładowany w <head>, przed treścią strony, żeby nie było błysku złego tła.
// Bez wyboru użytkownika wygląd idzie za ustawieniem systemu; kliknięcie przełącznika zapamiętuje wybór w przeglądarce.
"use strict";
var BZS = globalThis.BZS = globalThis.BZS || {};
BZS.ui = BZS.ui || {};

BZS.ui.motyw = {
  KLUCZ: "budzet-z-sensem-motyw",
  system: matchMedia("(prefers-color-scheme: dark)"),
  wybrany: null,
  teraz() { return this.wybrany || (this.system.matches ? "ciemny" : "jasny"); },
  pokaz() {
    document.documentElement.dataset.motyw = this.teraz();
    for (const b of document.querySelectorAll("[data-przelacz-motyw]")) b.textContent = this.napis();
  },
  napis() { return this.teraz() === "ciemny" ? "Włącz jasny wygląd" : "Włącz ciemny wygląd"; },
  przelacz() {
    this.wybrany = this.teraz() === "ciemny" ? "jasny" : "ciemny";
    try { localStorage.setItem(this.KLUCZ, this.wybrany); } catch (e) { /* bez pamięci: wybór do zamknięcia karty */ }
    this.pokaz();
  },
  przycisk() { return `<button type="button" class="przycisk maly motyw" data-przelacz-motyw>${this.napis()}</button>`; },
};
try {
  const zapisany = localStorage.getItem(BZS.ui.motyw.KLUCZ);
  if (zapisany === "jasny" || zapisany === "ciemny") BZS.ui.motyw.wybrany = zapisany;
} catch (e) { /* przeglądarka bez localStorage: zostaje wygląd systemu */ }
BZS.ui.motyw.pokaz();
BZS.ui.motyw.system.addEventListener("change", () => BZS.ui.motyw.pokaz());
document.addEventListener("click", (e) => { if (e.target.closest("[data-przelacz-motyw]")) BZS.ui.motyw.przelacz(); });
