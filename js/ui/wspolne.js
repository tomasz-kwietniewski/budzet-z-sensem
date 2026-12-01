// Interfejs: wspólne pomocnicze funkcje i okno wyboru kategorii.
"use strict";
BZS.ui = BZS.ui || {};

BZS.ui.$ = (sel, w) => (w || document).querySelector(sel);
BZS.ui.esc = (s) => String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, (z) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[z]));
BZS.ui.kwota = (gr) => `<span class="kw ${gr > 0 ? "plus" : "minus"}">${gr > 0 ? "+" : ""}${BZS.ui.esc(BZS.zl(gr, true))}</span>`;
BZS.ui.krotkiOpis = (s) => String(s || "").replace(/\b(PL)?\d{26}\b/g, "").replace(/\s{2,}/g, " ").trim();
BZS.ui.dataPl = (iso) => (iso ? `${+iso.slice(8)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : "");
BZS.ui.nazwaKonta = (id) => {
  const k = BZS.stan.ustawienia.konta[id];
  if (k && k.nazwa) return k.nazwa;
  const zPliku = (BZS.stan.import && BZS.stan.import.pliki || []).map((p) => p.konta && p.konta[id]).find(Boolean);
  return zPliku || "Konto ..." + String(id).slice(-4);
};

BZS.ui.komunikat = function (tekst, cofnij) {
  const el = BZS.ui.$("#komunikat");
  el.innerHTML = `<span>${BZS.ui.esc(tekst)}</span>` + (cofnij ? `<button type="button" class="przycisk maly">Cofnij</button>` : "");
  el.hidden = false;
  if (cofnij) el.querySelector("button").onclick = () => { cofnij(); el.hidden = true; };
  clearTimeout(BZS.ui._czasKom);
  BZS.ui._czasKom = setTimeout(() => { el.hidden = true; }, 7000);
};

/** Lista <option> z kategoriami w grupach (wydatki, przychody, oszczędności, specjalne). */
BZS.ui.opcjeKategorii = function (wybrana, kwotaGr) {
  const u = BZS.stan.ustawienia, o = (k) => `<option${k === wybrana ? " selected" : ""}>${BZS.ui.esc(k)}</option>`;
  const grupy = {};
  for (const k of BZS.kategorieWydatkow(u)) (grupy[BZS.grupaKategorii(k, u)] = grupy[BZS.grupaKategorii(k, u)] || []).push(k);
  const przychody = `<optgroup label="Przychody">${BZS.kategoriePrzychodow(u).map(o).join("")}</optgroup>`;
  let h = `<option value="">wybierz kategorię</option>`;
  if (kwotaGr > 0) h += przychody;
  for (const [g, lista] of Object.entries(grupy)) h += `<optgroup label="${BZS.ui.esc(g)}">${lista.map(o).join("")}</optgroup>`;
  if (kwotaGr <= 0) h += przychody;
  h += `<optgroup label="Oszczędności i inwestycje">${BZS.OSZCZEDNOSCI.map(o).join("")}</optgroup>`;
  h += `<optgroup label="Inne">${o(BZS.POZA)}${o(BZS.POMIN)}</optgroup>`;
  return h;
};

/** Lista <option> z grupami dla nowej kategorii (wpływ domyślnie w „Przychody”). */
BZS.ui.opcjeGrup = function (wybrana) {
  return [...Object.keys(BZS.GRUPY), BZS.GRUPA_PRZYCHODOW]
    .map((g) => `<option${g === wybrana ? " selected" : ""}>${BZS.ui.esc(g)}</option>`).join("");
};

/** Zrzut reguł i decyzji przed zmianą (do przycisku Cofnij). */
BZS.ui.zrzut = () => JSON.stringify({ reguly: BZS.stan.ustawienia.reguly, decyzje: BZS.stan.ustawienia.decyzje });
BZS.ui.przywroc = function (zrzut) {
  const z = JSON.parse(zrzut);
  BZS.stan.ustawienia.reguly = z.reguly;
  BZS.stan.ustawienia.decyzje = z.decyzje;
  BZS.ui.zmianaUstawien();
};

/** Okno „to jest X”: kategoria, zapamiętanie dla odbiorcy/sprzedawcy, komentarz. */
BZS.ui.wybierzKategorie = function (op) {
  const d = BZS.ui.$("#okno-kategorii");
  const klucz = BZS.kluczReguly(op);
  const moznaRegula = !!(klucz.nrb || klucz.sprzedawca);
  d.innerHTML = `<form method="dialog" class="okno">
    <h2>Kategoria operacji</h2>
    <p class="op-podsumowanie">${BZS.ui.dataPl(op.data)}, ${BZS.ui.kwota(op.kwotaGr)}<br><span class="opis">${BZS.ui.esc(BZS.ui.krotkiOpis(op.opis))}</span>
      <br><span class="pod">${BZS.ui.esc(BZS.ui.nazwaKonta(op.konto))}${op.doPoprawy ? ", " + BZS.ui.esc(op.doPoprawy) : ""}</span></p>
    <label class="pole">Kategoria <select name="kategoria" required>${BZS.ui.opcjeKategorii(op.kategoria === "Bez kategorii" ? "" : op.kategoria, op.kwotaGr)}</select></label>
    <details class="nowa-kategoria"><summary>Nie ma pasującej? Dodaj nową kategorię</summary>
      <label class="pole">Nazwa <input name="nowaNazwa" maxlength="40" placeholder="np. Zwierzęta"></label>
      <label class="pole">W grupie <select name="nowaGrupa">${BZS.ui.opcjeGrup(op.kwotaGr > 0 ? BZS.GRUPA_PRZYCHODOW : BZS.grupaKategorii(op.kategoria, BZS.stan.ustawienia))}</select></label>
      <p class="pod">Część zen budżetu dla nowej kategorii (domyślnie stałe zobowiązania) zmienisz w zakładce Konta i ustawienia.</p>
      <p class="blad" id="blad-kategorii" role="alert"></p></details>
    ${moznaRegula ? `<label class="wybor"><input type="checkbox" name="regula" checked> Zapamiętaj: ${BZS.ui.esc(BZS.opisKlucza(klucz))}
      <span class="pod">(także wcześniejsze i przyszłe operacje)</span></label>` : ""}
    <label class="pole">Komentarz (opcjonalnie) <input name="komentarz" value="${BZS.ui.esc(op.komentarz || "")}" maxlength="200"></label>
    <div class="przyciski"><button value="anuluj" type="submit" class="przycisk" formnovalidate>Anuluj</button>
      <button value="zapisz" type="submit" class="przycisk glowny">Zapisz</button></div></form>`;
  const f = d.querySelector("form"), nowa = () => f.nowaNazwa.value.replace(/\s+/g, " ").trim();
  // nowa kategoria zastępuje wybór z listy: lista przestaje być wymagana, błąd nazwy zatrzymuje zapis
  f.nowaNazwa.oninput = () => { f.kategoria.required = !nowa(); d.querySelector("#blad-kategorii").textContent = ""; };
  f.onsubmit = (e) => {
    if (e.submitter && e.submitter.value !== "zapisz") return;
    if (!nowa()) return;
    const proba = JSON.parse(JSON.stringify({ reguly: [], decyzje: {}, czesci: {}, kategorieWlasne: BZS.stan.ustawienia.kategorieWlasne || {} }));
    const blad = BZS.dodajKategorie(proba, nowa(), f.nowaGrupa.value);
    if (blad) { e.preventDefault(); d.querySelector("#blad-kategorii").textContent = blad; f.nowaNazwa.focus(); }
  };
  d.onclose = () => {
    if (d.returnValue !== "zapisz") return;
    const u = BZS.stan.ustawienia;
    if (nowa() && BZS.dodajKategorie(u, nowa(), f.nowaGrupa.value)) return;
    const kat = nowa() || f.kategoria.value, regula = f.regula && f.regula.checked, kom = f.komentarz.value.trim();
    if (!kat) return;
    const zrzut = BZS.ui.zrzut();
    if (regula && kat !== BZS.POMIN) {
      BZS.dodajRegule(u, op, kat);
      if (kom) u.decyzje[op.id] = { komentarz: kom };
      else delete u.decyzje[op.id];
    } else u.decyzje[op.id] = { kategoria: kat, ...(kom ? { komentarz: kom } : {}) };
    BZS.stan.zrobione.unshift({ tekst: `${BZS.ui.dataPl(op.data)} ${BZS.zl(op.kwotaGr, true)}: ${kat}${regula ? " (reguła)" : ""}`, zrzut });
    BZS.ui.zmianaUstawien();
    BZS.ui.komunikat(regula ? `Zapamiętano: ${BZS.opisKlucza(BZS.kluczReguly(op))} to ${kat}` : `Zapisano: ${kat}`, () => BZS.ui.przywroc(zrzut));
  };
  d.returnValue = "";
  d.showModal();
};
