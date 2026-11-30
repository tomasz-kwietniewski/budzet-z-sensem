// Widok „Poduszka”: koszty stałe a zmienne, 3 i 6 miesięcy kosztów stałych, miesięczna wpłata na fundusz
// wydatków nieregularnych (wydatki nieregularne z roku / 10) i stan kont oszczędnościowych, jeśli bank go podaje.
"use strict";

BZS.ui.rysujPoduszka = function () {
  const ui = BZS.ui, s = BZS.stan, t = ui.$("#tresc");
  const d = BZS.poduszka(s.operacje, s.pelne, s.ustawienia);
  if (!d.miesiecy) { t.innerHTML = `<p class="pusto">Za mało danych: potrzebny co najmniej jeden pełny miesiąc.</p>`; return; }
  const okres = `${BZS.nazwaMiesiaca(d.miesiace[0])} - ${BZS.nazwaMiesiaca(d.miesiace[d.miesiecy - 1])}`;
  const udzial = d.wszystkieMies > 0 ? d.staleMies / d.wszystkieMies : 0;
  const naIle = d.staleMies > 0 ? d.sumaOszczednosci / d.staleMies : 0;
  t.innerHTML = `
    <p class="pod">${ui.esc(okres)} (${BZS.odmiana(d.miesiecy, "pełny miesiąc", "pełne miesiące", "pełnych miesięcy")}), średnio na miesiąc.</p>
    <div class="kafle">
      ${ui.kafel("Koszty stałe", BZS.zl(d.staleMies), "wydatki", `${BZS.procent(udzial, 0)} wydatków, miesięcznie`)}
      ${ui.kafel("Pozostałe wydatki", BZS.zl(d.zmienneMies), "nadwyzka", "miesięcznie: zachcianki, nieregularne, dobroczynność")}
      ${ui.kafel("3 miesiące stałych", BZS.zl(d.trzy), "odlozone", "minimalna poduszka")}
      ${ui.kafel("6 miesięcy stałych", BZS.zl(d.szesc), "odlozone", "spokojniejsza poduszka")}
    </div>
    <section class="karta">
      <h3>Koszty stałe a pozostałe</h3>
      <div class="czesc"><span class="gn">Koszty stałe (część „Stałe zobowiązania”)</span><span class="gk">${ui.esc(BZS.zl(d.staleMies))}</span>
        <span class="tor"><span class="wyp" style="width:${udzial * 100}%"></span></span>
        <span class="gp">To trzeba zapłacić także wtedy, gdy wpływy staną: mieszkanie, rachunki, jedzenie, raty. Na tej kwocie opiera się poduszka.</span></div>
      <p class="pod">Co jest kosztem stałym, decyduje przypisanie kategorii do części zen budżetu (zakładka „Konta i ustawienia”).</p>
    </section>
    <section class="karta">
      <h3>Fundusz wydatków nieregularnych</h3>
      <p>Wydatki nieregularne w roku: <b>${ui.esc(BZS.zl(d.nieregularneRok))}</b>${d.miesiecy < 12 ? " (przeliczone na rok)" : ""}.
        Miesięcznie odkładaj na nie około <b>${ui.esc(BZS.zl(d.naFwn))}</b>.</p>
      <p class="pod">Dzielimy przez 10, a nie przez 12: dwa miesiące zapasu na to, czego nie da się przewidzieć (awaria, większy prezent,
        droższe ubezpieczenie). Wydatki nieregularne to ubezpieczenia, wyjazdy, prezenty, przeglądy auta i podobne.</p>
    </section>
    <section class="karta">
      <h3>Ile już masz</h3>
      ${d.oszczednosci.length ? `<ul class="pliki">${d.oszczednosci.map((o) => `<li><b>${ui.esc(ui.nazwaKonta(o.konto))}</b>: ${ui.esc(BZS.zl(o.saldoGr))}
          <span class="pod">saldo z pliku z dnia ${ui.dataPl(o.data)}</span></li>`).join("")}</ul>
        <p>Razem <b>${ui.esc(BZS.zl(d.sumaOszczednosci))}</b>, czyli około <b>${String(Math.round(naIle * 10) / 10).replace(".", ",")}</b> miesiąca kosztów stałych.</p>`
        : `<p class="pusto">Nie znam stanu kont oszczędnościowych. Saldo podają pliki z Erste, Nest Banku i banków „z opisu”;
          konto trzeba też oznaczyć jako oszczędnościowe w zakładce „Konta i ustawienia”.</p>`}
    </section>`;
};
