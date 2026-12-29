// Interfejs: ekran startowy - wybór folderu budżetu, plików albo danych przykładowych.
"use strict";

BZS.ui.start = async function () {
  const ui = BZS.ui, s = BZS.stan;
  ui.$("#aplikacja").hidden = true;
  const el = ui.$("#start");
  el.hidden = false;
  const zapamietany = await BZS.zapamietanyFolder();
  const folder = BZS.mozeFolder(), zDysku = location.protocol === "file:";
  el.innerHTML = `
    <div class="powitanie">
      <div class="gora-startu"><a class="marka-nad" href="https://finansezsensem.pl/" target="_blank" rel="noopener">Finanse z sensem</a>
        ${ui.motyw.przycisk()}</div>
      <h1>Budżet z sensem</h1>
      <p class="lead">Twój budżet domowy z plików, które pobierasz z banku. Wszystko liczy się w tej przeglądarce:
        wyciągi i ustawienia nie opuszczają Twojego komputera, a strona nie ma jak ich wysłać.</p>
      ${zDysku ? "" : ui.zaufanie()}
      <div class="karty-startu">
        ${zapamietany ? `<div class="karta-startu glowna"><h2>Wróć do swojego budżetu</h2>
          <p>Folder <b>${ui.esc(zapamietany.name)}</b></p>
          <button type="button" class="przycisk glowny" id="wznow">Otwórz</button></div>` : ""}
        ${folder ? `<div class="karta-startu${zapamietany ? "" : " glowna"}"><h2>${zapamietany ? "Inny folder" : "Zacznij od folderu"}</h2>
          <p>Wybierz (albo utwórz) folder, np. <i>Mój budżet</i>. Pliki z banku wrzucaj do jego podfolderu <i>wyciagi</i>,
            a ustawienia narzędzie zapisze samo w głównym folderze.</p>
          <button type="button" class="przycisk${zapamietany ? "" : " glowny"}" id="wybierz-folder">Wybierz folder budżetu</button></div>` : ""}
        <div class="karta-startu"><h2>${folder ? "Bez zapisu w folderze" : "Wybierz folder albo pliki"}</h2>
          <p>Wskaż folder z wyciągami albo przeciągnij pliki. ${folder ? "" : "Ta przeglądarka nie zapisuje do folderu, więc "}Ustawienia
            zapiszesz przyciskiem jako plik <i>${BZS.PLIK_USTAWIEN}</i> i wczytasz go następnym razem razem z wyciągami.</p>
          <label class="przycisk">Wybierz folder (odczyt)<input type="file" id="folder-odczyt" webkitdirectory hidden></label>
          <label class="przycisk">Wybierz pliki<input type="file" id="pliki-odczyt" multiple accept=".csv,.xlsx,.txt,.json" hidden></label>
          <div class="upusc" id="upusc">albo upuść tu pliki z banku</div></div>
        <div class="karta-startu"><h2>Najpierw zobacz</h2>
          <p>Przykładowy budżet fikcyjnej rodziny: 14 miesięcy z dwóch banków. Nic nie trzeba pobierać.</p>
          <button type="button" class="przycisk" id="demo">Zobacz na przykładowych danych</button></div>
      </div>
      ${zDysku ? ui.zDysku() : ""}
      ${ui.zachetaAI()}
      <details class="jak"><summary>Jak pobrać plik z banku</summary>
        <ul>
          <li><b>mBank</b>: Historia, zaznacz wszystkie rachunki, wybierz okres, <i>Eksportuj listę</i> (CSV). To „Lista operacji” z kategoriami.</li>
          <li><b>Pekao</b>: Historia operacji, wybierz okres, eksport do CSV (z kategoriami).</li>
          <li><b>Erste (dawny Santander)</b>: Historia rachunku, eksport CSV.</li>
          <li><b>Nest Bank, ZEN, Revolut</b>: historia lub zestawienie w CSV.</li>
          <li><b>PKO BP, ING, Millennium, Alior</b>: historia operacji, eksport do CSV. <b>BNP Paribas</b>: zestawienie operacji w XLSX.
            Te formaty znamy z opisów: gdy plik się nie wczyta, narzędzie przejdzie do wskazania kolumn.</li>
          <li><b>Inny bank</b>: pobierz CSV albo XLSX. Narzędzie poprosi o wskazanie kolumn i zapamięta ten układ.</li>
        </ul>
        <p>Najlepiej pobierz 12 miesięcy, nie 3: inaczej wypadną ubezpieczenia, wakacje i prezenty. Nakładające się okresy
          nie szkodzą, nowszy plik wygrywa. Dwa konta z banku, którego plik nie podaje numeru rachunku (np. PKO BP)?
          Wrzuć je do osobnych podfolderów w <i>wyciagi</i>.</p></details>
      <p class="stopka">Wersja ${BZS.WERSJA}. Narzędzie otwarte i bezpłatne, bez wsparcia technicznego. Pokazuje liczby, niczego nie rekomenduje.
        Model podziału budżetu z poradnika <a href="https://finansezsensem.pl/" target="_blank" rel="noopener">Finanse z sensem</a>.
        Jeśli chcesz omówić swój budżet i plan na nadwyżki, możesz <a href="https://finansezsensem.pl/umow-rozmowe.html" target="_blank" rel="noopener">umówić bezpłatną rozmowę jeden na jeden</a>.</p>
    </div>`;
  ui.stanSieci();
  const blad = (e) => { if (e && e.name !== "AbortError") ui.komunikat("Nie udało się otworzyć: " + e.message); };
  const otworzFolder = async (uchwyt) => {
    if (!(await BZS.zgodaNaFolder(uchwyt))) return ui.komunikat("Bez zgody przeglądarki nie odczytam folderu.");
    const f = await BZS.czytajFolder(uchwyt);
    s.uchwyt = uchwyt; s.nazwaFolderu = f.nazwa; s.zrobione = [];
    await ui.zaladuj(f.pliki, f.ustawienia || BZS.noweUstawienia(), "folder");
    if (!f.pliki.length) ui.komunikat("Folder nie ma jeszcze plików z banku. Dodaj je przyciskiem „+ Pliki z banku” albo wrzuć do podfolderu wyciagi.");
  };
  if (zapamietany) ui.$("#wznow").onclick = () => otworzFolder(zapamietany).catch(blad);
  if (folder) ui.$("#wybierz-folder").onclick = () => BZS.wybierzFolder().then(otworzFolder).catch(blad);
  const zPlikow = async (lista) => {
    const w = await BZS.czytajWybranePliki(lista);
    s.uchwyt = null; s.nazwaFolderu = ""; s.zrobione = [];
    const zKopii = !w.ustawienia && (await BZS._bazaCzytaj("ustawienia"));
    await ui.zaladuj(w.pliki, w.ustawienia || (zKopii ? Object.assign(BZS.noweUstawienia(), zKopii) : BZS.noweUstawienia()), "reczny");
    if (zKopii) ui.komunikat("Wczytano ustawienia zapamiętane w tej przeglądarce. Pamiętaj o zapisie do pliku.");
  };
  for (const id of ["#folder-odczyt", "#pliki-odczyt"]) {
    const inp = ui.$(id);
    inp.onchange = () => zPlikow([...inp.files]).catch(blad);
  }
  const strefa = ui.$("#upusc");
  strefa.ondragover = (e) => { e.preventDefault(); strefa.classList.add("nad"); };
  strefa.ondragleave = () => strefa.classList.remove("nad");
  strefa.ondrop = (e) => { e.preventDefault(); strefa.classList.remove("nad"); zPlikow([...e.dataTransfer.files]).catch(blad); };
  ui.$("#demo").onclick = () => { const d = BZS.demo(); s.zrobione = []; ui.zaladuj(d.pliki, d.ustawienia, "demo").then(() => { s.widok = "zen"; ui.rysuj(); }); };
};

/** Ramka w wersji pobranej na komputer (zamiast „Sprawdź to sam”): jak wrócić i skąd wziąć nowszą wersję. */
BZS.ui.zDysku = function () {
  return `<section class="zaufanie" aria-label="Wersja na Twoim komputerze">
    <h2>Ta wersja działa z Twojego komputera</h2>
    <p>Internet nie jest potrzebny: możesz go wyłączyć i liczyć dalej. Nic nie jest wysyłane, a przeglądarka blokuje
      narzędziu każde połączenie wychodzące.</p>
    <ul>
      <li><b>Żeby wrócić następnym razem</b>, dodaj tę stronę do zakładek (Ctrl+D, na Macu Cmd+D) albo znów kliknij
        dwa razy <i>Zacznij tutaj</i> w rozpakowanym folderze.</li>
      <li><b>Nie przenoś i nie usuwaj</b> rozpakowanego folderu, bo zakładka przestanie działać. Pliki z banku trzymaj
        w osobnym folderze budżetu.</li>
      <li><b>Nowsza wersja</b> sama się nie pobierze. Masz teraz ${BZS.WERSJA}, a najnowsza jest zawsze na stronie
        <a href="https://budzet.finansezsensem.pl/" target="_blank" rel="noopener">budzet.finansezsensem.pl</a>.</li>
    </ul>
    <p class="przyciski-lewo"><a class="przycisk" href="${BZS.ADRES_KODU}" target="_blank" rel="noopener">Zobacz kod</a></p>
  </section>`;
};

/** Ramka „Twoje dane zostają u Ciebie” na stronie w internecie: jak to sprawdzić samemu, bez wiary na słowo. */
BZS.ui.zaufanie = function () {
  return `<section class="zaufanie" aria-label="Twoje dane zostają u Ciebie">
    <h2>Twoje dane zostają u Ciebie. Sprawdź to sam</h2>
    <p class="stan-sieci" data-stan-sieci></p>
    <ol>
      <li><b>Wyłącz internet.</b> Gdy strona jest już otwarta, wyłącz Wi-Fi albo włącz tryb samolotowy i dopiero wtedy wybierz
        pliki z banku. Narzędzie działa dalej, bo niczego nie potrzebuje z sieci i nie ma dokąd wysłać danych.</li>
      <li><b>Albo pobierz je na komputer</b> i otwieraj z dysku, bez żadnej strony internetowej. Pobierasz raz, a nowszą wersję
        tylko wtedy, gdy chcesz.</li>
      <li><b>Kod jest otwarty</b>: każdy programista może go przejrzeć. Strona ma też regułę bezpieczeństwa, przy której
        przeglądarka blokuje każde połączenie wychodzące z narzędzia.</li>
    </ol>
    <p class="przyciski-lewo"><a class="przycisk" href="${BZS.ADRES_ZIP}">Pobierz na komputer (ZIP)</a>
      <a class="przycisk" href="${BZS.ADRES_KODU}" target="_blank" rel="noopener">Zobacz kod</a></p>
    <p class="pod"><b>Po pobraniu:</b> rozpakuj plik (Windows: prawy przycisk myszy, „Wyodrębnij wszystkie”; Mac: dwuklik),
      a potem w nowym folderze kliknij dwa razy <b>Zacznij tutaj</b>. Narzędzie otworzy się w przeglądarce.</p>
  </section>`;
};

/** Napis o stanie sieci na ekranie startowym i na pasku: zmienia się od razu po wyłączeniu internetu. */
BZS.ui.stanSieci = function () {
  const tekst = location.protocol === "file:" ? "Działasz na wersji pobranej na komputer: strona nie przychodzi z internetu."
    : navigator.onLine === false ? "Internet jest wyłączony, a narzędzie działa normalnie." : "";
  for (const el of document.querySelectorAll("[data-stan-sieci]")) { el.textContent = tekst; el.hidden = !tekst; }
};
addEventListener("online", () => BZS.ui.stanSieci());
addEventListener("offline", () => BZS.ui.stanSieci());

/** Zachęta do samodzielnych zmian z asystentem AI (instrukcja krok po kroku w README). */
BZS.ui.zachetaAI = function () {
  return `<section class="zaufanie zacheta" aria-label="Dopasuj narzędzie do siebie">
    <h2>Dopasuj narzędzie do siebie</h2>
    <p>Brakuje Twojego banku, chcesz innej zakładki albo własnego podziału budżetu? Zmień to sam. Narzędzie jest otwarte,
      a programować nie trzeba: wystarczy asystent AI, który pracuje na plikach, np. <b>Claude Code</b>, <b>Codex</b>
      albo <b>Gemini CLI</b>. Pobierasz narzędzie na komputer, otwierasz folder w asystencie i piszesz zwykłymi słowami,
      co ma się zmienić. Asystent dostaje gotową instrukcję o budowie narzędzia (plik <i>AGENTS.md</i>).</p>
    <p class="przyciski-lewo"><a class="przycisk" href="${BZS.ADRES_KODU}#z-asystentem-ai" target="_blank" rel="noopener">Jak to zrobić krok po kroku</a>
      ${location.protocol === "file:" ? "" : `<a class="przycisk" href="${BZS.ADRES_ZIP}">Pobierz na komputer (ZIP)</a>`}</p>
    <p class="pod">Asystentowi nie dawaj prawdziwych wyciągów: do opisu formatu banku służy przycisk, który zamienia dane na losowe znaki.</p>
  </section>`;
};
