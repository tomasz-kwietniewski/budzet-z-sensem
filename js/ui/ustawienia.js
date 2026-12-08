// Widok „Konta i ustawienia”: kreator kont, kreator kolumn dla nieznanych plików, części kategorii, pliki, zapis.
"use strict";

BZS.ui.rysujUstawienia = function () {
  const ui = BZS.ui, s = BZS.stan, u = s.ustawienia, t = ui.$("#tresc");
  const konta = BZS.wykryjKonta(s.import.pliki, s.operacje);
  for (const id of Object.keys(u.konta)) if (!konta.some((k) => k.id === id)) konta.push({ id, nazwa: u.konta[id].nazwa, liczba: 0, zPliku: false });
  const opcjeRoli = (wybrana, zPliku) => `<option value="">${zPliku ? "codzienne (domyślnie)" : "nie moje / brak"}</option>` +
    Object.entries(BZS.ROLE).map(([r, opis]) => `<option value="${r}"${r === wybrana ? " selected" : ""}>${ui.esc(opis)}</option>`).join("");
  const opcjeCzesci = (wybrana) => [BZS.ODLOZONE_NA_PRZYSZLOSC, "Wydatki nieregularne"].map((c) =>
    `<option${c === wybrana ? " selected" : ""}>${c}</option>`).join("");
  const wiersKonta = (k) => {
    const ust = u.konta[k.id] || {};
    const rola = ust.rola || "";
    return `<tr data-id="${ui.esc(k.id)}">
      <td><input class="nazwa-konta" value="${ui.esc(ust.nazwa || k.nazwa)}" aria-label="nazwa konta"><span class="pod">...${ui.esc(String(k.id).slice(-6))}${k.bank ? ", " + ui.esc(k.bank) : ""}, operacji: ${k.liczba}</span></td>
      <td><select class="rola-konta" aria-label="rola konta">${opcjeRoli(rola, k.zPliku)}</select>
        ${rola === "oszczednosci" ? `<label class="pod">liczone jako <select class="czesc-konta">${opcjeCzesci(BZS.czescKonta(k.id, u))}</select></label>` : ""}</td></tr>`;
  };
  const uzyte = [...new Set(s.operacje.filter((o) => o.typ === "wydatek").map((o) => o.kategoria))].sort();
  const czesciKat = uzyte.map((k) => `<tr><td>${ui.esc(k)}</td><td><select data-kat="${ui.esc(k)}">${[...BZS.CZESCI.filter((c) => c !== BZS.ODLOZONE_NA_PRZYSZLOSC), BZS.DOBROCZYNNOSC]
    .map((c) => `<option${c === BZS.czescKategorii(k, u) ? " selected" : ""}>${c}</option>`).join("")}</select></td></tr>`).join("");
  t.innerHTML = `
    ${s.import.nieznane.map((n, i) => ui.kreatorKolumn(n, i)).join("")}
    ${s.import.bledy.length ? `<section class="karta uwaga"><h3>Pliki z błędem</h3><ul>${s.import.bledy.map((b) => `<li><b>${ui.esc(b.nazwa)}</b>: ${ui.esc(b.tekst)}</li>`).join("")}</ul></section>` : ""}
    <section class="karta"><h3>Twoje konta</h3>
      <p class="pod">Rachunki z plików są domyślnie codzienne. Oznacz konta oszczędnościowe i emerytalne (także te, których nie importujesz):
        przelew na nie to „odłożone”, a nie wydatek. Konto partnera, firmowe albo poza budżetem zmienia sposób liczenia przelewów.</p>
      <table class="konta">${konta.map(wiersKonta).join("") || `<tr><td class="pusto">Brak kont. Dodaj pliki z banku.</td></tr>`}</table></section>
    <section class="karta"><h3>Kategorie a części budżetu</h3>
      <p class="pod">Domyślnie: rozrywka i jedzenie na mieście to zachcianki, wyjazdy, ubezpieczenia i prezenty to wydatki nieregularne,
        reszta to stałe zobowiązania. Abonament może być rachunkiem albo zachcianką - zdecyduj sam.</p>
      <table class="czesci-kat">${czesciKat || `<tr><td class="pusto">Brak wydatków.</td></tr>`}</table></section>
    ${ui.sekcjaWlasnychKategorii()}
    ${ui.sekcjaGrupKategorii()}
    <section class="karta"><h3>Pliki z banków</h3><ul class="pliki">${s.import.pliki.map((p) => `<li><b>${ui.esc(p.sciezka)}</b>:
      ${ui.esc(p.bank.startsWith("wlasny:") ? p.bank.slice(7) + " (układ opisany przez Ciebie)" : (BZS.banki.find((b) => b.id === p.bank) || { nazwa: p.bank }).nazwa)}, operacji: ${p.operacje.length}</li>`).join("") || `<li class="pusto">Brak.</li>`}</ul>
      ${u.formaty.length ? `<p>Opisane formaty: ${u.formaty.map((f, i) => `${ui.esc(f.nazwa)} <button type="button" class="przycisk maly" data-usun-format="${i}">usuń</button>`).join(", ")}</p>` : ""}</section>
    ${ui.sekcjaRegul()}
    <section class="karta"><h3>Zapis i próg</h3>
      <label class="pole">Duży jednorazowy wpływ albo wydatek od (zł): <input type="number" id="prog" min="500" step="500" value="${Math.round((u.prog || 500000) / 100)}"></label>
      <p class="pod">Taka nieregularna operacja (np. sprzedaż samochodu, darowizna dla rodziny, wkład własny) trafi do „Do poprawy”:
        zdecydujesz, czy liczyć ją w budżecie, czy „poza budżetem”, żeby jednorazowa kwota nie zniekształcała obrazu.</p>
      <div class="przyciski">
        <button type="button" class="przycisk" id="pobierz-ust">Zapisz ustawienia do pliku</button>
        <label class="przycisk">Wczytaj ustawienia z pliku<input type="file" id="wczytaj-ust" accept=".json" hidden></label></div></section>`;
  for (const tr of t.querySelectorAll("table.konta tr[data-id]")) {
    const id = tr.dataset.id, k = () => (u.konta[id] = u.konta[id] || {});
    tr.querySelector(".nazwa-konta").onchange = (e) => { k().nazwa = e.target.value.trim(); ui.zmianaUstawien(); };
    tr.querySelector(".rola-konta").onchange = (e) => { if (e.target.value) k().rola = e.target.value; else delete k().rola; ui.zmianaUstawien(); };
    const cz = tr.querySelector(".czesc-konta");
    if (cz) cz.onchange = (e) => { k().czesc = e.target.value; ui.zmianaUstawien(); };
  }
  for (const sel of t.querySelectorAll("select[data-kat]")) sel.onchange = () => { u.czesci[sel.dataset.kat] = sel.value; ui.zmianaUstawien(); };
  for (const b of t.querySelectorAll("[data-usun-format]")) b.onclick = async () => { u.formaty.splice(+b.dataset.usunFormat, 1); ui.zmianaUstawien(true); await ui.importuj(); ui.rysuj(); };
  ui.$("#prog").onchange = (e) => { u.prog = Math.max(50000, Math.round(+e.target.value * 100)); ui.zmianaUstawien(); };
  ui.$("#pobierz-ust").onclick = () => { BZS.pobierz(BZS.PLIK_USTAWIEN, JSON.stringify(u, null, 1)); s.niezapisane = false; ui.rysujPasek(); };
  const wcz = ui.$("#wczytaj-ust");
  wcz.onchange = async () => {
    try { s.ustawienia = BZS.wczytajUstawienia(await wcz.files[0].text()); await ui.importuj(); ui.zmianaUstawien(true); ui.komunikat("Wczytano ustawienia."); }
    catch (e) { ui.komunikat(e.message); }
  };
  ui.podepnijKreatory(t);
  ui.podepnijReguly(t);
  ui.podepnijWlasneKategorie(t);
  ui.podepnijGrupyKategorii(t);
};

/** Sekcja „Reguły”: lista z usuwaniem, eksport z podglądem i filtrem rachunków, import z listą różnic. */
/** Sekcja „Własne kategorie”: lista (grupa, usuń) i dodawanie. */
BZS.ui.sekcjaWlasnychKategorii = function () {
  const ui = BZS.ui, u = BZS.stan.ustawienia, wlasne = Object.entries(u.kategorieWlasne || {});
  const wiersz = ([k, g]) => {
    const uzyc = BZS.uzyciaKategorii(u, k);
    return `<tr><td>${ui.esc(k)}</td><td><select data-grupa-kat="${ui.esc(k)}" aria-label="grupa kategorii ${ui.esc(k)}">${ui.opcjeGrup(g)}</select></td>
      <td>${uzyc ? `<span class="pod">w użyciu: ${uzyc}</span>` : `<button type="button" class="przycisk maly" data-usun-kat="${ui.esc(k)}">usuń</button>`}</td></tr>`;
  };
  return `<section class="karta"><h3>Własne kategorie</h3>
    <p class="pod">Gdy żadna kategoria nie pasuje, dodaj własną (np. „Zwierzęta” w grupie „Jedzenie i codzienne”). Kategoria w grupie
      „Przychody” liczy się jako wpływ. Nową kategorię dodasz też w oknie wyboru kategorii przy operacji. Kategorii w użyciu
      (reguły, Twoje decyzje) nie da się usunąć: najpierw zmień kategorię tych operacji.</p>
    ${wlasne.length ? `<table class="czesci-kat">${wlasne.map(wiersz).join("")}</table>` : ""}
    <div class="pola-kreatora"><label class="pole">Nazwa <input id="nowa-kat" maxlength="40" placeholder="np. Zwierzęta"></label>
      <label class="pole">W grupie <select id="nowa-kat-grupa">${ui.opcjeGrup(Object.keys(BZS.GRUPY)[0])}</select></label></div>
    <div class="przyciski"><button type="button" class="przycisk" id="dodaj-kat">Dodaj kategorię</button></div></section>`;
};

BZS.ui.podepnijWlasneKategorie = function (t) {
  const ui = BZS.ui, u = BZS.stan.ustawienia;
  for (const sel of t.querySelectorAll("select[data-grupa-kat]")) sel.onchange = () => { u.kategorieWlasne[sel.dataset.grupaKat] = sel.value; ui.zmianaUstawien(); };
  for (const b of t.querySelectorAll("[data-usun-kat]")) b.onclick = () => {
    if (BZS.usunKategorie(u, b.dataset.usunKat)) { ui.zmianaUstawien(); ui.komunikat(`Usunięto kategorię „${b.dataset.usunKat}”.`); }
  };
  ui.$("#dodaj-kat").onclick = () => {
    const nazwa = ui.$("#nowa-kat").value, blad = BZS.dodajKategorie(u, nazwa, ui.$("#nowa-kat-grupa").value);
    if (blad) return ui.komunikat(blad);
    ui.zmianaUstawien();
    ui.komunikat(`Dodano kategorię „${nazwa.replace(/\s+/g, " ").trim()}”. Wybierzesz ją przy operacji.`);
  };
};

/** Sekcja „Grupy kategorii”: przeniesienie kategorii wbudowanej do innej grupy (np. Rower do Wyjazdów i rozrywki). */
BZS.ui.sekcjaGrupKategorii = function () {
  const ui = BZS.ui, u = BZS.stan.ustawienia, przeniesione = Object.entries(u.grupyKategorii || {});
  const kategorie = BZS.kategorieWydatkow(null);
  const wiersz = ([k, g]) => `<tr><td>${ui.esc(k)}</td><td>${ui.esc(BZS.grupaKategorii(k, u))}
    <span class="pod">(domyślnie ${ui.esc(BZS.grupaDomyslna(k))})</span></td>
    <td><button type="button" class="przycisk maly" data-przywroc-grupe="${ui.esc(k)}">przywróć</button></td></tr>`;
  return `<section class="karta"><h3>Grupy kategorii</h3>
    <p class="pod">Grupa zbiera kategorie w sumach i na wykresach. Jeśli u Ciebie kategoria pasuje gdzie indziej
      (np. „Rower” to rozrywka, a nie transport), przenieś ją. Kategoria operacji się nie zmienia, tylko grupa.</p>
    ${przeniesione.length ? `<table class="czesci-kat">${przeniesione.map(wiersz).join("")}</table>` : ""}
    <div class="pola-kreatora"><label class="pole">Kategoria <select id="przenies-kat">${kategorie.map((k) =>
      `<option>${ui.esc(k)}</option>`).join("")}</select></label>
      <label class="pole">Do grupy <select id="przenies-grupa">${Object.keys(BZS.GRUPY).map((g) =>
      `<option>${ui.esc(g)}</option>`).join("")}</select></label></div>
    <div class="przyciski"><button type="button" class="przycisk" id="przenies">Przenieś</button></div></section>`;
};

BZS.ui.podepnijGrupyKategorii = function (t) {
  const ui = BZS.ui, u = BZS.stan.ustawienia;
  for (const b of t.querySelectorAll("[data-przywroc-grupe]")) b.onclick = () => {
    delete u.grupyKategorii[b.dataset.przywrocGrupe];
    ui.zmianaUstawien();
    ui.komunikat(`„${b.dataset.przywrocGrupe}” wraca do grupy „${BZS.grupaDomyslna(b.dataset.przywrocGrupe)}”.`);
  };
  ui.$("#przenies").onclick = () => {
    const kat = ui.$("#przenies-kat").value, grupa = ui.$("#przenies-grupa").value;
    const blad = BZS.przeniesKategorie(u, kat, grupa);
    if (blad) return ui.komunikat(blad);
    ui.zmianaUstawien();
    ui.komunikat(`„${kat}” jest teraz w grupie „${grupa}”.`);
  };
};

BZS.ui.sekcjaRegul = function () {
  const ui = BZS.ui, s = BZS.stan, u = s.ustawienia;
  const twoje = u.reguly.filter((r) => r.zrodlo !== "import"), zImportu = u.reguly.length - twoje.length;
  const wiersz = (r) => `<li><span>${ui.esc(BZS.opisKlucza(r.klucz))}: <b>${ui.esc(r.kategoria)}</b>${r.zrodlo === "import" ? " <small>(z importu)</small>" : ""}</span>
    <button type="button" class="przycisk maly" data-usun-regule="${u.reguly.indexOf(r)}">usuń</button></li>`;
  return `<section class="karta"><h3>Reguły</h3>
    <p class="pod">Twoje reguły: ${twoje.length}, z importu: ${zImportu}. Reguła powstaje, gdy wybierasz kategorię z zaznaczonym „Zapamiętaj”.
      Możesz je wyeksportować (np. dla doradcy albo na drugi komputer) i wczytać cudze; Twoja reguła zawsze wygrywa z zaimportowaną.</p>
    ${u.reguly.length ? `<details><summary>Pokaż reguły</summary><ul class="zrobione">${u.reguly.map(wiersz).join("")}</ul></details>` : ""}
    ${s.konfliktyRegul && s.konfliktyRegul.length ? `<p><b>Nie zaimportowano</b> (masz własną regułę z inną kategorią):</p><ul>${s.konfliktyRegul.map((k) =>
      `<li>${ui.esc(k.opis)}: Twoja „${ui.esc(k.twoja)}”, w pliku „${ui.esc(k.zPliku)}”</li>`).join("")}</ul>` : ""}
    <div class="przyciski">
      <button type="button" class="przycisk" id="eksport-regul" ${twoje.length ? "" : "disabled"}>Eksportuj reguły</button>
      <label class="przycisk">Importuj reguły<input type="file" id="import-regul" accept=".json" hidden></label></div></section>`;
};

BZS.ui.podepnijReguly = function (t) {
  const ui = BZS.ui, s = BZS.stan, u = s.ustawienia;
  for (const b of t.querySelectorAll("[data-usun-regule]")) b.onclick = () => {
    const zrzut = ui.zrzut(), [r] = u.reguly.splice(+b.dataset.usunRegule, 1);
    ui.zmianaUstawien();
    ui.komunikat(`Usunięto regułę: ${BZS.opisKlucza(r.klucz)}`, () => ui.przywroc(zrzut));
  };
  const eks = ui.$("#eksport-regul");
  if (eks) eks.onclick = () => ui.oknoEksportuRegul();
  ui.$("#import-regul").onchange = async (e) => {
    try {
      const zrzut = ui.zrzut();
      const w = BZS.importujReguly(u, JSON.parse(await e.target.files[0].text()));
      s.konfliktyRegul = w.konflikty;
      ui.zmianaUstawien();
      ui.komunikat(`Reguły: dodane ${w.dodane}, zastąpione ${w.zastapione}, pominięte (masz własne) ${w.konflikty.length}.`, () => ui.przywroc(zrzut));
    } catch (err) { ui.komunikat(err instanceof SyntaxError ? "To nie jest plik JSON." : err.message); }
  };
};

/** Okno eksportu: lista reguł do odhaczenia i opcja pominięcia reguł po numerze rachunku. */
BZS.ui.oknoEksportuRegul = function () {
  const ui = BZS.ui, u = BZS.stan.ustawienia, d = ui.$("#okno-kategorii");
  const lista = BZS.regulyDoEksportu(u);
  d.innerHTML = `<form method="dialog" class="okno">
    <h2>Eksport reguł</h2>
    <p class="pod">Plik zawiera tylko reguły i przypisania kategorii do części budżetu: bez kwot, dat, opisów operacji i Twoich numerów kont.
      Reguła po numerze rachunku odbiorcy może jednak wskazywać osobę prywatną (np. przelewy do znajomych), dlatego takie domyślnie pomijamy.</p>
    <label class="wybor"><input type="checkbox" name="bezNrb" checked> Pomiń reguły po numerze rachunku</label>
    <div class="lista-regul">${lista.map((r, i) => `<label class="wybor"><input type="checkbox" name="r" value="${i}" data-nrb="${r.klucz.nrb ? 1 : 0}" checked>
      ${ui.esc(BZS.opisKlucza(r.klucz))}: ${ui.esc(r.kategoria)}</label>`).join("")}</div>
    <div class="przyciski"><button value="anuluj" type="submit" class="przycisk" formnovalidate>Anuluj</button>
      <button value="zapisz" type="submit" class="przycisk glowny">Zapisz plik</button></div></form>`;
  const f = d.querySelector("form");
  const odswiez = () => { for (const c of f.querySelectorAll("input[name=r]")) c.closest("label").hidden = f.bezNrb.checked && c.dataset.nrb === "1"; };
  f.bezNrb.onchange = odswiez;
  odswiez();
  d.onclose = () => {
    if (d.returnValue !== "zapisz") return;
    const wybrane = new Set([...f.querySelectorAll("input[name=r]:checked")].map((c) => +c.value));
    const dane = BZS.eksportujReguly(u, { wybrane, bezNrb: f.bezNrb.checked });
    BZS.pobierz(BZS.PLIK_REGUL, JSON.stringify(dane, null, 1));
    ui.komunikat(`Zapisano reguł: ${dane.reguly.length} (plik ${BZS.PLIK_REGUL}).`);
  };
  d.returnValue = "";
  d.showModal();
};

/** Kreator kolumn dla jednego nierozpoznanego pliku. */
BZS.ui.kreatorKolumn = function (n, i) {
  const ui = BZS.ui, f = BZS.formatZWierszy(n.wiersze);
  const nag = f.naglowek >= 0 ? n.wiersze[f.naglowek] : n.wiersze[0] || [];
  const pola = [["data", "Data operacji"], ["kwota", "Kwota (ze znakiem)"], ["obciazenia", "albo: Obciążenia"], ["uznania", "i: Uznania"],
    ["opis", "Opis / tytuł"], ["kontrahent", "Kontrahent (opcjonalnie)"], ["nrbKontrahenta", "Rachunek kontrahenta (opcjonalnie)"], ["kategoria", "Kategoria banku (opcjonalnie)"]];
  const opcje = (wyb) => `<option value="-1">brak</option>` + nag.map((h, j) => `<option value="${j}"${j === wyb ? " selected" : ""}>${j + 1}. ${ui.esc(String(h).slice(0, 30))}</option>`).join("");
  const podglad = n.wiersze.slice(Math.max(0, f.naglowek), Math.max(0, f.naglowek) + 6);
  return `<section class="karta kreator" data-nieznany="${i}"><h3>Nierozpoznany plik: ${ui.esc(n.sciezka)}</h3>
    <p class="pod">Wskaż, co jest w której kolumnie. Narzędzie zapamięta ten układ (bez danych) i rozpozna kolejne pliki z tego banku.
      Konto rozpozna po podfolderze w <i>wyciagi</i> (np. <i>wyciagi/pko-glowne</i>).</p>
    <div class="przewin"><table class="podglad">${podglad.map((w, r) => `<tr>${(w || []).map((c) => r === 0 ? `<th>${ui.esc(c)}</th>` : `<td>${ui.esc(String(c).slice(0, 40))}</td>`).join("")}</tr>`).join("")}</table></div>
    <div class="pola-kreatora">${pola.map(([k, opis]) => `<label class="pole">${opis}<select data-pole="${k}">${opcje(f.kolumny[k])}</select></label>`).join("")}
      <label class="pole">Nazwa banku<input data-pole="nazwa" value="" placeholder="np. PKO BP konto osobiste" required></label></div>
    <div class="przyciski"><button type="button" class="przycisk glowny" data-zapisz-format="${i}">Zapisz układ</button>
      <button type="button" class="przycisk" data-kopiuj-format="${i}">Skopiuj opis formatu (zanonimizowany)</button></div></section>`;
};

BZS.ui.podepnijKreatory = function (t) {
  const ui = BZS.ui, s = BZS.stan;
  for (const b of t.querySelectorAll("[data-zapisz-format]")) b.onclick = async () => {
    const i = +b.dataset.zapiszFormat, sek = t.querySelector(`[data-nieznany="${i}"]`), n = s.import.nieznane[i];
    const f = BZS.formatZWierszy(n.wiersze), kolumny = {};
    for (const sel of sek.querySelectorAll("select[data-pole]")) kolumny[sel.dataset.pole] = +sel.value;
    const nazwa = sek.querySelector("[data-pole=nazwa]").value.trim();
    if (!nazwa) return ui.komunikat("Podaj nazwę banku.");
    if (kolumny.data < 0 || (kolumny.kwota < 0 && kolumny.obciazenia < 0 && kolumny.uznania < 0)) return ui.komunikat("Wskaż co najmniej datę i kwotę.");
    s.ustawienia.formaty.push({ nazwa, rozpoznanie: f.rozpoznanie, kolumny });
    ui.zmianaUstawien(true);
    await ui.importuj();
    ui.rysuj();
    ui.komunikat(`Zapisano układ „${nazwa}”.`);
  };
  for (const b of t.querySelectorAll("[data-kopiuj-format]")) b.onclick = async () => {
    const n = s.import.nieznane[+b.dataset.kopiujFormat], f = BZS.formatZWierszy(n.wiersze);
    const wiersze = BZS.anonimizuj(n.wiersze.slice(0, Math.max(0, f.naglowek) + 6), f.naglowek);
    const tekst = "Opis formatu pliku z banku (dane zanonimizowane w narzędziu Budżet z sensem):\n" + wiersze.map((w) => (w || []).join(" | ")).join("\n");
    try { await navigator.clipboard.writeText(tekst); ui.komunikat("Skopiowano opis formatu. Dane zastąpione losowymi znakami."); }
    catch (e) { ui.komunikat("Przeglądarka nie pozwoliła skopiować. Zaznacz podgląd ręcznie."); }
  };
};
