// Widok „Trend”: wpływy, wydatki i odłożone z ostatnich 24 pełnych miesięcy oraz tabela lat (średnio na miesiąc).
"use strict";

BZS.ui.rysujTrend = function () {
  const ui = BZS.ui, s = BZS.stan, t = ui.$("#tresc");
  if (!s.pelne.length) { t.innerHTML = `<p class="pusto">Za mało danych: potrzebny co najmniej jeden pełny miesiąc.</p>`; return; }
  const ms = s.pelne.slice(-24), pole = (p) => ms.map((m) => (s.sumy.get(m) || {})[p] || 0);
  const wykres = ui.wykres({
    etykiety: ms.map(ui.etykietaMiesiaca), opis: "Wpływy, wydatki i odłożone w kolejnych miesiącach",
    serie: [
      { nazwa: "Wpływy", kolor: "var(--wplywy)", znak: "kolo", wartosci: pole("P") },
      { nazwa: "Wydatki", kolor: "var(--wydatki)", znak: "romb", wartosci: pole("W") },
      { nazwa: "Odłożone", kolor: "var(--odlozone)", znak: "kwadrat", kreska: "7 4", wartosci: pole("O") },
    ],
  });
  const lata = BZS.sumyLat(s.sumy, s.pelne).reverse();
  const wiersze = lata.map((r) => {
    const stopa = BZS.stopaOszczednosci(r.P, r.W), n = r.miesiecy;
    return `<tr><td>${r.rok}${n < 12 ? ` <small>(${n} mies.)</small>` : ""}</td>
      <td class="liczba">${ui.esc(BZS.zl(r.P / n))}</td><td class="liczba">${ui.esc(BZS.zl(r.W / n))}</td>
      <td class="liczba">${ui.esc(BZS.zl(r.O / n))}</td><td class="liczba">${stopa === null ? "-" : BZS.procent(stopa)}</td></tr>`;
  }).join("");
  t.innerHTML = `
    <section class="karta">
      <h3>Miesiąc po miesiącu</h3>
      <p class="pod">${ui.esc(BZS.nazwaMiesiaca(ms[0]))} - ${ui.esc(BZS.nazwaMiesiaca(ms[ms.length - 1]))}
        (${BZS.odmiana(ms.length, "miesiąc", "miesiące", "miesięcy")}, najwyżej 24). Kwoty w złotych z danego miesiąca,
        bez przeliczenia na dzisiejsze ceny (to w zakładce „Inflacja”).</p>
      ${wykres}
    </section>
    <section class="karta">
      <h3>Lata, średnio na miesiąc</h3>
      <p class="pod">Średnia z pełnych miesięcy, więc rok z niepełnymi danymi da się porównać z pozostałymi.
        Stopa oszczędności to (wpływy - wydatki) / wpływy.</p>
      <div class="przewin"><table class="tabela"><thead><tr><th>Rok</th><th class="liczba">Wpływy</th><th class="liczba">Wydatki</th>
        <th class="liczba">Odłożone</th><th class="liczba">Stopa oszczędności</th></tr></thead><tbody>${wiersze}</tbody></table></div>
    </section>`;
};
