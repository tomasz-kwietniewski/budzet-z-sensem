// Widok „Do poprawy”: operacje, z którymi narzędzie sobie nie poradziło, i decyzje z tej sesji z „Cofnij”.
"use strict";

BZS.ui.rysujPoprawki = function () {
  const ui = BZS.ui, s = BZS.stan, t = ui.$("#tresc");
  const lista = s.operacje.filter((o) => o.doPoprawy).sort((a, b) => Math.abs(b.kwotaGr) - Math.abs(a.kwotaGr));
  const nieznane = s.import.nieznane.length;
  t.innerHTML = `
    ${nieznane ? `<section class="karta uwaga"><h3>Nierozpoznane pliki: ${nieznane}</h3>
      <p>Opisz ich kolumny w zakładce „Konta i ustawienia”, a narzędzie zapamięta ten układ.</p>
      <button type="button" class="przycisk glowny" id="do-kreatora">Opisz kolumny</button></section>` : ""}
    <section class="karta">
      <h3>Do poprawy: ${lista.length}</h3>
      <p class="pod">Od największych kwot. Wybierz kategorię - zaznaczone „Zapamiętaj” tworzy regułę dla odbiorcy albo sprzedawcy,
        więc ta sama sytuacja w kolejnych miesiącach rozstrzygnie się sama.</p>
      <ul class="poprawki">${lista.map((o) => `<li>
        <div class="pp-gora"><span class="od">${ui.dataPl(o.data)}</span>${ui.kwota(o.kwotaGr)}</div>
        <div class="oo">${ui.esc(ui.krotkiOpis(o.opis))}<span class="pod">${ui.esc(ui.nazwaKonta(o.konto))}, ${ui.esc(o.doPoprawy)}${o.komentarz ? ", " + ui.esc(o.komentarz) : ""}</span></div>
        <div class="pp-akcje">
          ${o.propozycja && o.kategoria !== "Bez kategorii" ? `<button type="button" class="przycisk" data-zostaw="${o.id}">Zostaw: ${ui.esc(o.kategoria)}</button>` : ""}
          ${o.propozycja && o.propozycja !== o.kategoria ? `<button type="button" class="przycisk" data-prop="${o.id}">${ui.esc(o.propozycja)}</button>` : ""}
          <button type="button" class="przycisk glowny kategoria" data-id="${o.id}">Wybierz kategorię</button></div></li>`).join("") ||
        `<li class="pusto">Nic do poprawy. Wszystkie operacje mają kategorię.</li>`}</ul>
    </section>
    ${s.zrobione.length ? `<section class="karta"><h3>Zrobione w tej sesji</h3><ul class="zrobione">${s.zrobione.map((z, i) =>
      `<li><span>${ui.esc(z.tekst)}</span><button type="button" class="przycisk maly" data-cofnij="${i}">Cofnij</button></li>`).join("")}</ul></section>` : ""}`;
  const poId = new Map(s.operacje.map((o) => [o.id, o]));
  for (const b of t.querySelectorAll("[data-prop]")) b.onclick = () => {
    const o = poId.get(b.dataset.prop), zrzut = ui.zrzut();
    s.ustawienia.decyzje[o.id] = { kategoria: o.propozycja };
    s.zrobione.unshift({ tekst: `${ui.dataPl(o.data)} ${BZS.zl(o.kwotaGr, true)}: ${o.propozycja}`, zrzut });
    ui.zmianaUstawien();
    ui.komunikat(`Zapisano: ${o.propozycja}`, () => ui.przywroc(zrzut));
  };
  for (const b of t.querySelectorAll("[data-zostaw]")) b.onclick = () => {
    const o = poId.get(b.dataset.zostaw), zrzut = ui.zrzut();
    s.ustawienia.decyzje[o.id] = { kategoria: o.kategoria };
    s.zrobione.unshift({ tekst: `${ui.dataPl(o.data)} ${BZS.zl(o.kwotaGr, true)}: zostaje ${o.kategoria}`, zrzut });
    ui.zmianaUstawien();
    ui.komunikat(`Zostaje w budżecie: ${o.kategoria}`, () => ui.przywroc(zrzut));
  };
  for (const b of t.querySelectorAll("[data-cofnij]")) b.onclick = () => {
    const [z] = s.zrobione.splice(+b.dataset.cofnij, 1);
    ui.przywroc(z.zrzut);
  };
  const k = ui.$("#do-kreatora"); if (k) k.onclick = () => { s.widok = "ustawienia"; ui.rysuj(); };
  ui.podepnijKategorie(t);
};
