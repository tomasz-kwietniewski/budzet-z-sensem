// Interfejs: stan aplikacji, przeliczanie, zapis ustawień i nawigacja między widokami.
"use strict";

BZS.stan = {
  zrodlo: null,          // "folder" | "reczny" | "demo"
  uchwyt: null, nazwaFolderu: "",
  surowe: [],            // pliki z banków: {nazwa, sciezka, bytes, zmieniony}
  import: null, operacje: [], sumy: new Map(), pelne: [],
  ustawienia: BZS.noweUstawienia(),
  niezapisane: false, widok: "miesiac", miesiac: null, zakresZen: "12", szukaj: "", grupa: null, zrobione: [],
};

BZS.WIDOKI = {
  miesiac: { nazwa: "Miesiąc", rysuj: () => BZS.ui.rysujMiesiac() },
  zen: { nazwa: "Podział budżetu", rysuj: () => BZS.ui.rysujZen() },
  odkladam: { nazwa: "Ile odkładam", rysuj: () => BZS.ui.rysujOdkladam() },
  trend: { nazwa: "Trend", rysuj: () => BZS.ui.rysujTrend() },
  rosnie: { nazwa: "Co rośnie", rysuj: () => BZS.ui.rysujRosnie() },
  automat: { nazwa: "Z automatu", rysuj: () => BZS.ui.rysujAutomat() },
  poduszka: { nazwa: "Poduszka", rysuj: () => BZS.ui.rysujPoduszka() },
  inflacja: { nazwa: "Inflacja", rysuj: () => BZS.ui.rysujInflacja() },
  poprawki: { nazwa: "Do poprawy", rysuj: () => BZS.ui.rysujPoprawki() },
  ustawienia: { nazwa: "Konta i ustawienia", rysuj: () => BZS.ui.rysujUstawienia() },
};

/** Wczytuje pliki z banków (i ewentualnie ustawienia), przelicza i pokazuje aplikację. */
BZS.ui.zaladuj = async function (pliki, ustawienia, zrodlo) {
  const s = BZS.stan;
  s.surowe = pliki;
  if (ustawienia) s.ustawienia = ustawienia;
  s.zrodlo = zrodlo;
  s.niezapisane = false;
  await BZS.ui.importuj();
  if (!s.operacje.length && !s.import.nieznane.length) s.widok = "ustawienia";
  else if (s.import.nieznane.length || !Object.keys(s.ustawienia.konta).length) s.widok = "ustawienia";
  BZS.ui.rysuj();
};

BZS.ui.importuj = async function () {
  const s = BZS.stan;
  s.import = await BZS.importuj(s.surowe, s.ustawienia.formaty);
  BZS.ui.przelicz();
};

BZS.ui.przelicz = function () {
  const s = BZS.stan;
  const okresy = {};
  for (const p of s.import.pliki) for (const [k, o] of Object.entries(p.okresy || {})) (okresy[k] = okresy[k] || []).push(o);
  s.operacje = BZS.klasyfikuj(BZS.scal(s.import.pliki), s.ustawienia, { okresy });
  s.sumy = BZS.sumyMiesieczne(s.operacje, s.ustawienia);
  s.pelne = BZS.pelneMiesiace(s.operacje);
  const miesiace = [...s.sumy.keys()].sort();
  if (!s.miesiac || !s.sumy.has(s.miesiac)) s.miesiac = s.pelne[s.pelne.length - 1] || miesiace[miesiace.length - 1] || null;
};

/** Po każdej zmianie ustawień: przeliczenie, zapis (folder) albo przypomnienie o zapisie (tryb ręczny). */
BZS.ui.zmianaUstawien = function (bezPrzeliczenia) {
  const s = BZS.stan;
  if (!bezPrzeliczenia) BZS.ui.przelicz();
  if (s.zrodlo === "folder" && s.uchwyt) {
    BZS.zapiszDoFolderu(s.uchwyt, s.ustawienia).then(() => { s.niezapisane = false; BZS.ui.rysujPasek(); })
      .catch((e) => { s.niezapisane = true; BZS.ui.komunikat("Nie udało się zapisać ustawień w folderze: " + e.message); BZS.ui.rysujPasek(); });
  } else if (s.zrodlo !== "demo") s.niezapisane = true;
  BZS._bazaZapisz("ustawienia", s.ustawienia);
  BZS.ui.rysuj();
};

BZS.ui.liczbaDoPoprawy = () => BZS.stan.operacje.filter((o) => o.doPoprawy).length + (BZS.stan.import ? BZS.stan.import.nieznane.length : 0);

BZS.ui.rysujPasek = function () {
  const s = BZS.stan, ui = BZS.ui;
  const zrodlo = s.zrodlo === "folder" ? `Folder: <b>${ui.esc(s.nazwaFolderu)}</b>, ustawienia zapisują się same`
    : s.zrodlo === "demo" ? "Przykładowe dane fikcyjnej rodziny (nic nie jest zapisywane)"
      : "Tryb ręczny: ustawienia zapisz przyciskiem obok";
  ui.$("#pasek").innerHTML = `<span class="zrodlo">${zrodlo}<span class="stan-sieci" data-stan-sieci></span></span>
    ${s.zrodlo === "reczny" ? `<button type="button" class="przycisk ${s.niezapisane ? "glowny" : ""}" id="zapisz-ust">${s.niezapisane ? "Zapisz ustawienia (są zmiany)" : "Zapisz ustawienia"}</button>` : ""}
    <button type="button" class="przycisk" id="dodaj-pliki">+ Pliki z banku</button>
    <button type="button" class="przycisk" id="na-start">Zmień folder</button>`;
  ui.stanSieci();
  const z = ui.$("#zapisz-ust");
  if (z) z.onclick = () => { BZS.pobierz(BZS.PLIK_USTAWIEN, JSON.stringify(s.ustawienia, null, 1)); s.niezapisane = false; BZS.ui.rysujPasek(); };
  ui.$("#dodaj-pliki").onclick = () => ui.$("#wybor-plikow").click();
  ui.$("#na-start").onclick = () => { if (!s.niezapisane || confirm("Masz niezapisane zmiany ustawień. Wyjść mimo to?")) BZS.ui.start(); };
};

BZS.ui.rysuj = function () {
  const s = BZS.stan, ui = BZS.ui;
  ui.$("#start").hidden = true;
  ui.$("#aplikacja").hidden = false;
  ui.rysujPasek();
  const ile = ui.liczbaDoPoprawy();
  ui.$("#zakladki").innerHTML = Object.entries(BZS.WIDOKI).map(([id, w]) =>
    `<button type="button" role="tab" data-w="${id}" aria-selected="${id === s.widok}">${w.nazwa}${id === "poprawki" && ile ? ` <span class="licznik">${ile}</span>` : ""}</button>`).join("");
  for (const b of ui.$("#zakladki").querySelectorAll("button")) b.onclick = () => { s.widok = b.dataset.w; BZS.ui.rysuj(); };
  const tresc = ui.$("#tresc");
  tresc.innerHTML = "";
  BZS.WIDOKI[s.widok].rysuj();
};

// Pliki dodawane przyciskiem „+ Pliki z banku”: w trybie folderu trafiają do wyciagi/, w ręcznym do pamięci.
BZS.ui.dodajPliki = async function (lista) {
  const s = BZS.stan;
  if (!lista.length) return;
  if (s.zrodlo === "folder" && s.uchwyt) {
    await BZS.dodajDoFolderu(s.uchwyt, lista);
    const f = await BZS.czytajFolder(s.uchwyt);
    s.surowe = f.pliki;
  } else {
    const w = await BZS.czytajWybranePliki(lista);
    const nazwy = new Set(w.pliki.map((p) => p.sciezka));
    s.surowe = [...s.surowe.filter((p) => !nazwy.has(p.sciezka)), ...w.pliki];
    if (w.ustawienia) s.ustawienia = w.ustawienia;
    if (s.zrodlo === "demo") s.zrodlo = "reczny";
  }
  await BZS.ui.importuj();
  BZS.ui.rysuj();
  BZS.ui.komunikat(`Dodano plików: ${lista.length}`);
};

BZS.ui.inicjuj = function () {
  const ui = BZS.ui;
  ui.motyw.pokaz();
  const wybor = ui.$("#wybor-plikow");
  wybor.onchange = () => { ui.dodajPliki([...wybor.files]); wybor.value = ""; };
  window.addEventListener("beforeunload", (e) => { if (BZS.stan.niezapisane) { e.preventDefault(); e.returnValue = ""; } });
  ui.start();
};

if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", () => BZS.ui.inicjuj());
