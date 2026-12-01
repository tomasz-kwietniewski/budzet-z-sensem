// Widok „Inflacja”: wpływy i wydatki w dzisiejszych cenach (wskaźniki cen GUS).
"use strict";

/** Tabela cen w użyciu: najnowsza z wbudowanej, zapisanej w ustawieniach i pliku GUS z folderu. */
BZS.ui.tabelaCen = function () {
  const s = BZS.stan, kand = [s.ustawienia.inflacja, s.import && s.import.gus].filter((x) => x && BZS.ostatniGus(x));
  kand.sort((a, b) => BZS.ostatniGus(b).localeCompare(BZS.ostatniGus(a)));
  return BZS.tabelaCen(kand[0]);
};

BZS.ui.rysujInflacja = function () {
  const ui = BZS.ui, s = BZS.stan, t = ui.$("#tresc");
  if (!s.pelne.length) { t.innerHTML = `<p class="pusto">Za mało danych: potrzebny co najmniej jeden pełny miesiąc.</p>`; return; }
  const tabela = ui.tabelaCen(), p = BZS.przelicznikCen(tabela), ceny = ui.etykietaMiesiaca(p.ceny);
  const realnie = (m, x) => { const k = p.mnoznik(m); return k === null ? null : x * k; };
  const ms = s.pelne.slice(-24);
  const wykres = ui.wykres({
    etykiety: ms.map(ui.etykietaMiesiaca), opis: "Wydatki w złotych z danego miesiąca i w dzisiejszych cenach",
    serie: [
      { nazwa: "Wydatki", kolor: "var(--wydatki)", znak: "romb", wartosci: ms.map((m) => (s.sumy.get(m) || { W: 0 }).W) },
      { nazwa: `W cenach ${ceny}`, kolor: "var(--tekst-2)", znak: "kwadrat", kreska: "7 4", wartosci: ms.map((m) => realnie(m, (s.sumy.get(m) || { W: 0 }).W)) },
    ],
  });
  const lata = BZS.sumyLat(s.sumy, s.pelne).map((r) => {
    const msR = s.pelne.filter((m) => m.startsWith(r.rok));
    const real = (pole) => msR.reduce((a, m) => a + (realnie(m, (s.sumy.get(m) || {})[pole] || 0) || 0), 0) / r.miesiecy;
    const gr = tabela[r.rok] && tabela[r.rok][11];
    return { ...r, Pr: real("P"), Wr: real("W"), inflacja: gr ? gr / 100 - 1 : null };
  });
  const wiersze = lata.map((r, i) => {
    const pop = lata[i - 1], zm = pop && pop.miesiecy >= 1 && pop.Wr > 0 ? r.Wr / pop.Wr - 1 : null;
    return `<tr><td class="liczba" style="text-align:left">${r.rok}${r.miesiecy < 12 ? ` <small>(${r.miesiecy} mies.)</small>` : ""}</td>
      <td class="liczba">${ui.esc(BZS.zl(r.P / r.miesiecy))}</td><td class="liczba">${ui.esc(BZS.zl(r.Pr))}</td>
      <td class="liczba">${ui.esc(BZS.zl(r.W / r.miesiecy))}</td><td class="liczba">${ui.esc(BZS.zl(r.Wr))}</td>
      <td class="liczba">${zm === null ? "-" : (zm >= 0 ? "+" : "-") + BZS.procent(Math.abs(zm))}</td>
      <td class="liczba">${r.inflacja === null ? "-" : BZS.procent(r.inflacja)}</td></tr>`;
  }).reverse().join("");
  const ost = BZS.ostatniGus(tabela), oczek = BZS.oczekiwanyGus(), stara = ost < oczek;
  const aktualizacja = `
    <section class="karta${stara ? " uwaga" : ""}">
      <h3>${stara ? "Są nowsze dane GUS" : "Jak zaktualizować dane GUS"}</h3>
      <p>Teraz w użyciu: wskaźniki cen do ${ui.esc(BZS.miesiacaD(ost))} włącznie (${tabela === BZS.GUS ? "wbudowane w narzędzie" : "z Twojego pliku"}).
        ${stara ? `GUS ma już prawdopodobnie dane do ${ui.esc(BZS.miesiacaD(oczek))}.` : "Nowszych GUS jeszcze nie opublikował."}
        Kolejny miesiąc GUS dopisuje około połowy następnego. Narzędzie nie łączy się z internetem, więc nowszy plik
        pobierasz sam. Wystarczy raz na kilka miesięcy:</p>
      <ol class="kroki">
        <li>Otwórz stronę GUS <a href="${BZS.ADRES_GUS}" target="_blank" rel="noopener">„Miesięczne wskaźniki cen towarów i usług
          konsumpcyjnych od 1982 r.”</a> (otworzy się w nowej karcie).</li>
        <li>Przewiń pod tabelę, do części „Pliki do pobrania”, i kliknij <b>Tablica w formacie CSV</b> (nie XLSX).
          Nazwa pliku kończy się miesiącem i rokiem ostatnich danych, np. <code>102026</code> to dane do października 2026.</li>
        <li>Wróć tutaj, kliknij <b>Wczytaj plik GUS (CSV)</b> i wskaż pobrany plik. Narzędzie zapamięta wskaźniki
          w ustawieniach${s.zrodlo === "reczny" ? " (zapisz je potem przyciskiem „Zapisz ustawienia” u góry)" : ""}.</li>
      </ol>
      <label class="przycisk glowny">Wczytaj plik GUS (CSV)<input type="file" id="plik-gus" accept=".csv" hidden></label>
      <p class="pod">Możesz też wrzucić ten plik do podfolderu <code>wyciagi</code> razem z wyciągami z banku: narzędzie
        rozpozna go po treści. Nazwy pliku nie trzeba zmieniać.</p>
    </section>`;
  t.innerHTML = `${stara ? aktualizacja : ""}
    <section class="karta">
      <h3>Wydatki w dzisiejszych cenach</h3>
      <p class="pod">Kwoty z wcześniejszych miesięcy przeliczone na ceny z ${ui.esc(BZS.miesiacaD(p.ceny))} (ostatni miesiąc w tabeli GUS).
        Linia przerywana pokazuje, ile te same zakupy kosztowałyby dziś. ${s.pelne[s.pelne.length - 1] > p.ceny
          ? `Miesiące nowsze niż tabela GUS liczone po cenach z ${ui.esc(BZS.miesiacaD(p.ceny))}.` : ""}</p>
      ${wykres}
    </section>
    <section class="karta">
      <h3>Lata, średnio na miesiąc</h3>
      <div class="przewin"><table class="tabela"><thead><tr><th>Rok</th><th class="liczba">Wpływy</th><th class="liczba">realnie</th>
        <th class="liczba">Wydatki</th><th class="liczba">realnie</th><th class="liczba">Wydatki realnie r/r</th>
        <th class="liczba">Inflacja</th></tr></thead><tbody>${wiersze}</tbody></table></div>
      <p class="pod">„Realnie” to kwota w cenach z ${ui.esc(BZS.miesiacaD(p.ceny))}. „Wydatki realnie r/r”: zmiana wobec poprzedniego roku
        po odjęciu wzrostu cen, czyli +3% to o 3% więcej zakupów, a nie tylko wyższe ceny. Inflacja: GUS, grudzień do grudnia poprzedniego roku.</p>
    </section>${stara ? "" : aktualizacja}`;
  ui.$("#plik-gus").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const tekst = BZS.dekoduj(new Uint8Array(await f.arrayBuffer()));
    if (!BZS.czyPlikGus(tekst)) {
      return ui.komunikat("To nie jest plik GUS z miesięcznymi wskaźnikami cen. Na stronie GUS wybierz „Tablica w formacie CSV”.");
    }
    const nowa = BZS.tabelaZGus(tekst), doKiedy = BZS.ostatniGus(nowa);
    if (!doKiedy || doKiedy < ost) {
      return ui.komunikat(`Ten plik ma dane do ${doKiedy ? BZS.miesiacaD(doKiedy) : "?"}, a w użyciu są nowsze (do ${BZS.miesiacaD(ost)}). Zostają obecne.`);
    }
    s.ustawienia.inflacja = nowa;
    ui.zmianaUstawien();
    ui.komunikat(`Wczytano wskaźniki GUS do ${BZS.miesiacaD(doKiedy)} włącznie.`);
  };
};
