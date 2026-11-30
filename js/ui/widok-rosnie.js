// Widok „Co rośnie”: kategorie wydatków z największą zmianą wobec wcześniejszego okresu tej samej długości.
"use strict";

BZS.ui.rysujRosnie = function () {
  const ui = BZS.ui, s = BZS.stan, t = ui.$("#tresc");
  const p = BZS.porownanieOkresow(s.sumy, s.pelne, s.ustawienia);
  if (!p) { t.innerHTML = `<p class="pusto">Za mało historii: do porównania potrzeba co najmniej 6 pełnych miesięcy (najlepiej 24).</p>`; return; }
  const okres = (ms) => `${BZS.nazwaMiesiaca(ms[0])} - ${BZS.nazwaMiesiaca(ms[ms.length - 1])}`;
  const PROG = 2000; // pomijamy zmiany poniżej 20 zł miesięcznie
  const rosnie = p.kategorie.filter((k) => k.zmiana >= PROG).sort((a, b) => b.zmiana - a.zmiana).slice(0, 10);
  const spada = p.kategorie.filter((k) => k.zmiana <= -PROG).sort((a, b) => a.zmiana - b.zmiana).slice(0, 6);
  const max = Math.max(1, ...[...rosnie, ...spada].flatMap((k) => [k.teraz, k.wczesniej]));
  const zmianaTekst = (k) => `${k.zmiana > 0 ? "+" : "-"}${BZS.zl(Math.abs(k.zmiana))} miesięcznie` +
    (k.proc === null ? ", nowa kategoria" : `, ${k.zmiana > 0 ? "+" : "-"}${BZS.procent(Math.abs(k.proc), 0)}`);
  const lista = (xs) => xs.map((k) => `<div class="czesc">
      <span class="gn">${ui.esc(k.kategoria)} <small class="pod-inline">${ui.esc(k.grupa)}</small></span><span class="gk">${ui.esc(zmianaTekst(k))}</span>
      <span class="tor" title="wcześniej"><span class="wyp poprz" style="width:${k.wczesniej / max * 100}%"></span></span>
      <span class="tor" title="teraz"><span class="wyp" style="width:${k.teraz / max * 100}%"></span></span>
      <span class="gp">było ${ui.esc(BZS.zl(k.wczesniej))}, jest ${ui.esc(BZS.zl(k.teraz))} miesięcznie (górny pasek: wcześniej, dolny: teraz)</span></div>`).join("");
  const zW = p.W[0] - p.W[1];
  // wzrost cen między okresami (średni poziom cen GUS), żeby oddzielić „więcej kupuję” od „drożej płacę”
  const pc = BZS.przelicznikCen(BZS.ui.tabelaCen());
  const sredniPoziom = (ms) => { const xs = ms.map((m) => pc.mnoznik(m)).filter((x) => x); return xs.length ? xs.reduce((a, x) => a + 1 / x, 0) / xs.length : null; };
  const [pT, pW] = [sredniPoziom(p.teraz), sredniPoziom(p.wczesniej)];
  const wzrostCen = pT && pW ? pT / pW - 1 : null;
  const realnieW = wzrostCen !== null && p.W[1] > 0 ? p.W[0] / p.W[1] / (1 + wzrostCen) - 1 : null;
  t.innerHTML = `
    <section class="karta">
      <h3>${p.n === 12 ? "Rok do roku" : `Ostatnie ${p.n} miesięcy wobec ${p.n} wcześniejszych`}</h3>
      <p class="pod">Teraz: ${ui.esc(okres(p.teraz))}. Wcześniej: ${ui.esc(okres(p.wczesniej))}. Średnio na miesiąc.</p>
      <div class="kafle">
        ${ui.kafel("Wydatki teraz", BZS.zl(p.W[0]), "wydatki", `wcześniej ${ui.esc(BZS.zl(p.W[1]))}, ${zW >= 0 ? "+" : "-"}${ui.esc(BZS.zl(Math.abs(zW)))}`)}
        ${ui.kafel("Wpływy teraz", BZS.zl(p.P[0]), "wplywy", `wcześniej ${ui.esc(BZS.zl(p.P[1]))}`)}
        ${ui.kafel("Odłożone teraz", BZS.zl(p.O[0]), "odlozone", `wcześniej ${ui.esc(BZS.zl(p.O[1]))}`)}
      </div>
      ${wzrostCen !== null ? `<p>Ceny (GUS) wzrosły w tym czasie średnio o <b>${BZS.procent(wzrostCen)}</b>, więc wydatki
        realnie, czyli po odjęciu wzrostu cen, ${realnieW >= 0 ? "wzrosły" : "spadły"} o <b>${BZS.procent(Math.abs(realnieW))}</b>.</p>` : ""}
    </section>
    <div class="siatka rowna">
      <section class="karta"><h3>Rośnie najszybciej</h3>
        ${lista(rosnie) || `<p class="pusto">Żadna kategoria nie wzrosła o 20 zł miesięcznie lub więcej.</p>`}</section>
      <section class="karta"><h3>Spada</h3>
        ${lista(spada) || `<p class="pusto">Żadna kategoria nie spadła o 20 zł miesięcznie lub więcej.</p>`}</section>
    </div>
    <p class="pod">Kwoty w złotych z danego okresu, bez przeliczenia na dzisiejsze ceny (to w zakładce „Inflacja”).
      Zmiany poniżej 20 zł miesięcznie pominięte.</p>`;
};
