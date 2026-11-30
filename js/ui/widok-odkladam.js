// Widok „Ile odkładam”: nadwyżka (wpływy minus wydatki) i stopa oszczędności oddzielnie od kwot przelanych
// na oszczędności, miesiąc po miesiącu; tabela lat pracy z materiału Finanse z sensem.
"use strict";

/** Wybór okresu: ostatnie 12 pełnych miesięcy albo rok kalendarzowy. Stan trzymany w BZS.stan[klucz]. */
BZS.ui.zakres = function (klucz) {
  const s = BZS.stan, pelne = s.pelne;
  const lata = [...new Set(pelne.map((m) => m.slice(0, 4)))].reverse();
  if (!s[klucz] || (s[klucz] !== "12" && !lata.includes(s[klucz]))) s[klucz] = "12";
  const ms = s[klucz] === "12" ? pelne.slice(-12) : pelne.filter((m) => m.startsWith(s[klucz]));
  const opis = ms.length === 1 ? BZS.nazwaMiesiaca(ms[0]) : ms.length ? `${BZS.nazwaMiesiaca(ms[0])} - ${BZS.nazwaMiesiaca(ms[ms.length - 1])}` : "";
  const html = `<div class="zakres">${[["12", "ostatnie 12 miesięcy"], ...lata.map((r) => [r, r])].map(([w, nazwa]) =>
    `<button type="button" class="chip${w === s[klucz] ? " akt" : ""}" data-zakres="${w}">${nazwa}</button>`).join("")}</div>`;
  const podepnij = (t) => { for (const b of t.querySelectorAll("[data-zakres]")) b.onclick = () => { s[klucz] = b.dataset.zakres; BZS.ui.rysuj(); }; };
  return { ms, html, opis, podepnij };
};

BZS.ui.kafel = (nazwa, wartosc, klasa, dol) =>
  `<div class="kafel ${klasa}"><div class="kn">${nazwa}</div><div class="kw-duza">${BZS.ui.esc(wartosc)}</div><div class="kd">${dol || ""}</div></div>`;

BZS.ui.rysujOdkladam = function () {
  const ui = BZS.ui, s = BZS.stan, t = ui.$("#tresc");
  if (!s.pelne.length) { t.innerHTML = `<p class="pusto">Za mało danych: potrzebny co najmniej jeden pełny miesiąc.</p>`; return; }
  const z = ui.zakres("zakresOdk"), suma = BZS.sumaOkresu(s.sumy, z.ms), n = z.ms.length;
  const nadwyzka = suma.P - suma.W, stopa = BZS.stopaOszczednosci(suma.P, suma.W);
  const ostatnie = s.pelne.slice(-24);
  const wykres = ui.wykres({
    etykiety: ostatnie.map(ui.etykietaMiesiaca), opis: "Nadwyżka i kwota odłożona w kolejnych miesiącach",
    serie: [
      { nazwa: "Nadwyżka", kolor: "var(--wplywy)", znak: "kolo", wartosci: ostatnie.map((m) => { const x = s.sumy.get(m); return x ? x.P - x.W : 0; }) },
      { nazwa: "Odłożone", kolor: "var(--odlozone)", znak: "kwadrat", kreska: "7 4", wartosci: ostatnie.map((m) => (s.sumy.get(m) || { O: 0 }).O) },
    ],
  });
  const wiersz = BZS.wierszLatPracy(stopa);
  const tabela = BZS.LATA_PRACY.map(([prog, lata], i) => `<tr${i === wiersz ? ` class="ty"` : ""}>
    <td>${BZS.procent(prog, 0)}</td><td class="liczba">${lata} lat</td><td>${i === wiersz ? `<b>Ty: ${BZS.procent(stopa)}</b>` : ""}</td></tr>`).join("");
  t.innerHTML = `${z.html}
    <p class="pod">${ui.esc(z.opis)}</p>
    <div class="kafle">
      ${ui.kafel("Wpływy", BZS.zl(suma.P), "wplywy", `${ui.esc(BZS.zl(suma.P / n))} miesięcznie`)}
      ${ui.kafel("Wydatki", BZS.zl(suma.W), "wydatki", `${ui.esc(BZS.zl(suma.W / n))} miesięcznie`)}
      ${ui.kafel("Nadwyżka", BZS.zl(nadwyzka), "nadwyzka", stopa !== null ? `stopa oszczędności <b>${BZS.procent(stopa)}</b>` : "")}
      ${ui.kafel("Odłożone", BZS.zl(suma.O), "odlozone", suma.P > 0 ? `${BZS.procent(suma.O / suma.P)} wpływów` : "")}
    </div>
    <section class="karta">
      <h3>Nadwyżka a to, co odłożone</h3>
      <p class="pod"><b>Nadwyżka</b> to wpływy minus wydatki: tyle zostało, niezależnie od tego, czy leży na koncie,
        czy poszło na oszczędności. Z niej liczona jest stopa oszczędności. <b>Odłożone</b> to kwoty przelane na konta oszczędnościowe,
        emerytalne i inwestycyjne. Nadwyżka wyższa od odłożonego znaczy, że pieniądze zostają na koncie codziennym;
        niższa - że odkładasz także z wcześniejszych pieniędzy.</p>
      ${wykres}
      <p class="pod">Wykres: ${BZS.odmiana(ostatnie.length, "ostatni pełny miesiąc", "ostatnie pełne miesiące", "ostatnich pełnych miesięcy")}.</p>
    </section>
    <section class="karta">
      <h3>Ile lat pracy przy takiej stopie oszczędności</h3>
      <table class="tabela"><thead><tr><th>Stopa oszczędności</th><th class="liczba">Lata pracy</th><th></th></tr></thead><tbody>${tabela}</tbody></table>
      ${stopa !== null && wiersz < 0 ? `<p>Twoja stopa w tym okresie: <b>${BZS.procent(stopa)}</b>, poniżej pierwszego wiersza tabeli.</p>` : ""}
      <p class="pod">Model, nie prognoza: start od zera, oszczędności pracują realnie (ponad inflację) 4% rocznie, a wydatki zostają
        na tym samym poziomie. Pokazuje kierunek: im większa część wpływów zostaje, tym krócej trzeba pracować na życie z oszczędności.
        Tabela z poradnika <a href="https://finansezsensem.pl/" target="_blank" rel="noopener">Finanse z sensem</a>.</p>
    </section>`;
  z.podepnij(t);
};
