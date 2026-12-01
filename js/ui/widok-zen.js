// Widok „Podział budżetu” (wewnętrznie „zen”): podział wpływu wobec wzorca 60/20/10/10, dobroczynność z wierzchu.
"use strict";

BZS.ui.rysujZen = function () {
  const ui = BZS.ui, s = BZS.stan, t = ui.$("#tresc");
  const pelne = s.pelne;
  if (!pelne.length) { t.innerHTML = `<p class="pusto">Za mało danych: potrzebny co najmniej jeden pełny miesiąc.</p>`; return; }
  const lata = [...new Set(pelne.map((m) => m.slice(0, 4)))].reverse();
  if (s.zakresZen !== "12" && !lata.includes(s.zakresZen)) s.zakresZen = "12";
  const ms = s.zakresZen === "12" ? pelne.slice(-12) : pelne.filter((m) => m.startsWith(s.zakresZen));
  const z = BZS.zen(s.operacje, ms, s.ustawienia), n = ms.length;
  const opisOkresu = n === 1 ? BZS.nazwaMiesiaca(ms[0]) : `${BZS.nazwaMiesiaca(ms[0])} - ${BZS.nazwaMiesiaca(ms[n - 1])}`;
  const max = Math.max(0.01, ...z.czesci.flatMap((c) => [c.proc, c.wzorzec]));
  const odlozone = new Set([BZS.ODLOZONE_NA_PRZYSZLOSC]);
  const wiersze = z.czesci.map((c) => {
    const roznica = Math.round((c.proc - c.wzorzec) * 1000) / 10;
    const opisR = roznica === 0 ? "tyle co wzorzec" : `${roznica > 0 ? "+" : ""}${String(roznica).replace(".", ",")} pkt wobec wzorca`;
    const kat = c.kategorie.filter(([, v]) => Math.abs(v) >= 100);
    return `<div class="czesc">
      <span class="gn">${ui.esc(c.nazwa)}</span><span class="gk">${BZS.procent(c.proc)} <small>wzorzec ${BZS.procent(c.wzorzec, 0)}</small></span>
      <span class="tor"><span class="wyp ${odlozone.has(c.nazwa) ? "odl" : ""}" style="width:${Math.max(0, c.proc) / max * 100}%"></span><span class="znacznik" style="left:calc(${c.wzorzec / max * 100}% - 1px)" title="wzorzec"></span></span>
      <span class="gp">${ui.esc(BZS.zl(c.kwota / n))} miesięcznie (${ui.esc(BZS.zl(c.kwota))} w okresie), ${opisR}; wzorzec to ${ui.esc(BZS.zl(z.baza * c.wzorzec / n))} miesięcznie</span>
      ${kat.length ? `<details><summary>Co się na to składa</summary><ul>${kat.map(([k, v]) => `<li>${ui.esc(k)}: ${ui.esc(BZS.zl(v))}</li>`).join("")}</ul></details>` : ""}
    </div>`;
  }).join("");
  const bilans = z.reszta >= 0
    ? `Nierozdzielone: <b>${ui.esc(BZS.zl(z.reszta))}</b> (${BZS.procent(z.wplywy ? z.reszta / z.wplywy : 0)} wpływów), czyli zostało na kontach codziennych.`
    : `Ponad wpływy: <b>${ui.esc(BZS.zl(-z.reszta))}</b> (${BZS.procent(z.wplywy ? -z.reszta / z.wplywy : 0)} wpływów).` +
      (z.poza ? ` Operacje poza budżetem w tym okresie (np. sprzedaż majątku, darowizny): ${z.poza > 0 ? "+" : ""}${ui.esc(BZS.zl(z.poza))}.` : "");
  t.innerHTML = `
    <div class="zakres">${[["12", "ostatnie 12 miesięcy"], ...lata.map((r) => [r, r])].map(([w, nazwa]) =>
      `<button type="button" class="chip${w === s.zakresZen ? " akt" : ""}" data-w="${w}">${nazwa}</button>`).join("")}</div>
    <section class="karta">
      <h3>Na co dzielą się wpływy</h3>
      <p class="pod">${ui.esc(opisOkresu)}. Wpływy ${ui.esc(BZS.zl(z.wplywy))}, średnio ${ui.esc(BZS.zl(z.wplywy / n))} miesięcznie.</p>
      ${z.wplywy > 0 ? `
      <p class="dobr"><b>Dobroczynność, z wierzchu:</b> ${ui.esc(BZS.zl(z.dobr))} (${ui.esc(BZS.zl(z.dobr / n))} miesięcznie), czyli <b>${BZS.procent(z.dobrProc)}</b> wpływów.
        Punkt odniesienia z poradnika: jeden procent, dwa, pięć - tyle, ile dziś naprawdę możesz.</p>
      <div class="czesci">${wiersze}</div>
      <p class="bilans">${bilans}</p>` : `<p class="pusto">Brak wpływów w tym okresie.</p>`}
      <p class="pod">Wzorzec: 60/20/10/10 w wersji z poradnika <a href="https://finansezsensem.pl/" target="_blank" rel="noopener">Finanse z sensem</a>.
        Najpierw parę procent na dobroczynność, z reszty 60% na stałe zobowiązania, 20% na oszczędności i inwestycje,
        10% na wydatki nieregularne i 10% na zachcianki. Oszczędności i inwestycje to pieniądze odłożone bez planu szybkiego
        wydania, czyli konsumpcja przesunięta w przyszłość. Najpierw rośnie głównie poduszka bezpieczeństwa, a obok niej
        pierwsze małe kwoty w inwestycjach (IKE, IKZE, PPK, obligacje, giełda), żeby uczyć się systemu. Gdy poduszka jest
        wystarczająca, staje się bezpieczną częścią portfela, a całe 20% buduje dalej inwestycje.
        Procent czterech części liczony od wpływów po odjęciu dobroczynności. Kreska na pasku to wzorzec.
        Przypisanie kategorii do części zmienisz w zakładce „Konta i ustawienia”.</p>
    </section>`;
  for (const b of t.querySelectorAll(".chip")) b.onclick = () => { s.zakresZen = b.dataset.w; ui.rysuj(); };
};
