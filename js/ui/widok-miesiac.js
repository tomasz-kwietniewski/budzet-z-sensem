// Widok „Miesiąc”: ile wpływa, ile wydaję i na co, czy miesiąc był typowy, lista operacji.
"use strict";

BZS.ui.rysujMiesiac = function () {
  const ui = BZS.ui, s = BZS.stan, t = ui.$("#tresc");
  const miesiace = [...s.sumy.keys()].sort();
  if (!miesiace.length) { t.innerHTML = `<p class="pusto">Brak operacji. Dodaj pliki z banku.</p>`; return; }
  const m = s.miesiac, i = miesiace.indexOf(m), sm = s.sumy.get(m);
  const nadwyzka = sm.P - sm.W;
  const typW = BZS.typowo(s.sumy, m, "W");
  const kafel = (nazwa, wartosc, klasa, dol) => `<div class="kafel ${klasa}"><div class="kn">${nazwa}</div><div class="kw-duza">${ui.esc(BZS.zl(wartosc))}</div><div class="kd">${dol || ""}</div></div>`;
  const grupy = Object.entries(sm.grupy).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...grupy.map(([g, v]) => Math.max(v, BZS.typowo(s.sumy, m, null, g) || 0)));
  const listaGrup = grupy.map(([g, v]) => {
    const typ = BZS.typowo(s.sumy, m, null, g);
    return `<button type="button" class="grupa${s.grupa === g ? " wybrana" : ""}" data-g="${ui.esc(g)}">
      <span class="gn">${ui.esc(g)}</span><span class="gk">${ui.esc(BZS.zl(v))}</span>
      <span class="tor"><span class="wyp" style="width:${v / max * 100}%"></span>${typ !== null ? `<span class="znacznik" style="left:calc(${typ / max * 100}% - 1px)"></span>` : ""}</span>
      <span class="gp">${typ !== null ? `typowo ${ui.esc(BZS.zl(typ))}` : "za mało historii do porównania"}</span></button>`;
  }).join("");
  const q = s.szukaj.toLowerCase();
  const ops = s.operacje.filter((o) => o.data.startsWith(m) && (!s.grupa || (o.typ === "wydatek" && BZS.grupaKategorii(o.kategoria, s.ustawienia) === s.grupa)) &&
    (!q || (o.opis + " " + o.kategoria).toLowerCase().includes(q))).sort((a, b) => b.data.localeCompare(a.data));
  t.innerHTML = `
    <div class="naglowek-widoku">
      <button type="button" class="przycisk" id="m-pop" ${i <= 0 ? "disabled" : ""} aria-label="poprzedni miesiąc">‹</button>
      <h2>${ui.esc(BZS.nazwaMiesiaca(m))}${s.pelne.includes(m) ? "" : " <small>(niepełny)</small>"}</h2>
      <button type="button" class="przycisk" id="m-nast" ${i >= miesiace.length - 1 ? "disabled" : ""} aria-label="następny miesiąc">›</button>
    </div>
    <div class="kafle">
      ${kafel("Wpływy", sm.P, "wplywy")}
      ${kafel("Wydatki", sm.W, "wydatki", typW !== null ? `typowo ${ui.esc(BZS.zl(typW))}` : "")}
      ${kafel("Odłożone", sm.O, "odlozone", "na oszczędności i emeryturę")}
      ${kafel("Nadwyżka", nadwyzka, "nadwyzka", sm.P > 0 ? `${BZS.procent(nadwyzka / sm.P, 0)} wpływów` : "")}
    </div>
    <div class="siatka">
      <section class="karta"><h3>Na co poszło</h3>
        <p class="pod">Kreska na pasku: typowy miesiąc (mediana z 12 poprzednich). Kliknij grupę, żeby zobaczyć jej operacje.</p>
        <div class="grupy">${listaGrup || `<p class="pusto">Brak wydatków.</p>`}</div></section>
      <section class="karta"><h3>Operacje${s.grupa ? `: ${ui.esc(s.grupa)} <button type="button" class="przycisk maly" id="bez-grupy">pokaż wszystkie</button>` : ""}</h3>
        <input type="search" id="szukaj" placeholder="Szukaj w opisie lub kategorii" value="${ui.esc(s.szukaj)}">
        <ul class="operacje">${ops.map((o) => `<li>
          <span class="od">${ui.dataPl(o.data)}</span>
          <span class="oo">${ui.esc(ui.krotkiOpis(o.opis).slice(0, 90))}<span class="pod">${ui.esc(ui.nazwaKonta(o.konto))}, ${ui.esc(BZS.TYPY[o.typ])}${o.komentarz ? ", " + ui.esc(o.komentarz) : ""}</span></span>
          <button type="button" class="kategoria${o.doPoprawy ? " do-poprawy" : ""}" data-id="${o.id}">${ui.esc(o.kategoria)}</button>
          ${ui.kwota(o.kwotaGr)}</li>`).join("") || `<li class="pusto">Brak operacji.</li>`}</ul></section>
    </div>`;
  ui.$("#m-pop").onclick = () => { s.miesiac = miesiace[i - 1]; ui.rysuj(); };
  ui.$("#m-nast").onclick = () => { s.miesiac = miesiace[i + 1]; ui.rysuj(); };
  for (const b of t.querySelectorAll(".grupa")) b.onclick = () => { s.grupa = s.grupa === b.dataset.g ? null : b.dataset.g; ui.rysuj(); };
  const bez = ui.$("#bez-grupy"); if (bez) bez.onclick = () => { s.grupa = null; ui.rysuj(); };
  const sz = ui.$("#szukaj");
  sz.oninput = () => { s.szukaj = sz.value; clearTimeout(ui._czasSz); ui._czasSz = setTimeout(() => { ui.rysuj(); const n = ui.$("#szukaj"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
  BZS.ui.podepnijKategorie(t);
};

/** Przyciski kategorii w liście operacji otwierają okno „to jest X”. */
BZS.ui.podepnijKategorie = function (kontener) {
  const poId = new Map(BZS.stan.operacje.map((o) => [o.id, o]));
  for (const b of kontener.querySelectorAll("button.kategoria")) b.onclick = () => BZS.ui.wybierzKategorie(poId.get(b.dataset.id));
};
