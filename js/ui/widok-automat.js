// Widok „Z automatu”: płatności powtarzalne z kosztem miesięcznym i rocznym, częścią budżetu i ostatnią płatnością.
"use strict";

BZS.ui.rysujAutomat = function () {
  const ui = BZS.ui, s = BZS.stan, t = ui.$("#tresc");
  const lista = BZS.powtarzalne(s.operacje, s.ustawienia);
  const aktywne = lista.filter((p) => p.aktywna), dawne = lista.filter((p) => !p.aktywna);
  const suma = (xs, pole) => xs.reduce((a, p) => a + p[pole], 0);
  const zachcianki = aktywne.filter((p) => p.czesc === "Zachcianki");
  const wiersz = (p) => `<div class="czesc">
      <span class="gn">${ui.esc(p.nazwa)}</span><span class="gk">${ui.esc(BZS.zl(p.rocznie))} rocznie</span>
      <span class="gp">${ui.esc(p.cykl)} po ok. ${ui.esc(BZS.zl(p.kwota))} (${ui.esc(BZS.zl(p.miesiecznie))} miesięcznie),
        ostatnio ${ui.dataPl(p.ostatnia)}, płatności: ${p.liczba}; część: ${ui.esc(p.czesc)}</span>
      <span class="gp"><button type="button" class="kategoria" data-id="${ui.esc(p.id)}">${ui.esc(p.kategoria)}</button></span></div>`;
  t.innerHTML = `
    <div class="kafle">
      ${ui.kafel("Z automatu rocznie", BZS.zl(suma(aktywne, "rocznie")), "wydatki", `${ui.esc(BZS.zl(suma(aktywne, "miesiecznie")))} miesięcznie, pozycji: ${aktywne.length}`)}
      ${ui.kafel("W tym zachcianki", BZS.zl(suma(zachcianki, "rocznie")), "odlozone", `rocznie, pozycji: ${zachcianki.length}`)}
    </div>
    <section class="karta">
      <h3>Płatności powtarzalne</h3>
      <p class="pod">Ten sam odbiorca i podobna kwota: co miesiąc (co najmniej 3 razy), co kwartał albo co rok (co najmniej 2 razy).
        Od największego kosztu rocznego. Abonament na rozrywkę to zwykle zachcianka, a rachunek (telefon, internet, prąd) to stałe
        zobowiązanie; przypisanie kategorii do części zmienisz w zakładce „Konta i ustawienia”. Kliknij kategorię, żeby ją zmienić.
        W skali roku drobne abonamenty potrafią dać sporą kwotę.</p>
      ${aktywne.map(wiersz).join("") || `<p class="pusto">Nie znalazłem płatności powtarzalnych. Potrzeba co najmniej 3 miesięcy danych.</p>`}
    </section>
    ${dawne.length ? `<section class="karta"><h3>Chyba zakończone</h3>
      <p class="pod">Płaciłeś je regularnie, ale ostatnia płatność była dawno (dłużej niż półtora zwykłego odstępu).</p>
      ${dawne.map(wiersz).join("")}</section>` : ""}`;
  ui.podepnijKategorie(t);
};
