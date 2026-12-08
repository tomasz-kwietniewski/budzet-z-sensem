// Przechowywanie: folder klienta (Chrome/Edge: odczyt i zapis), tryb ręczny (odczyt folderu, zapis
// ustawień przez pobranie pliku) i kopia ustawień w przeglądarce. Niczego nie wysyła - tylko pliki lokalne.
"use strict";

BZS.PLIK_USTAWIEN = "budzet-ustawienia.json";

BZS.mozeFolder = () => typeof globalThis.showDirectoryPicker === "function";

BZS._baza = function () {
  return new Promise((ok, blad) => {
    const r = indexedDB.open("budzet-z-sensem", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("stan");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => blad(r.error);
  });
};
BZS._bazaZapisz = async function (klucz, wartosc) {
  try {
    const db = await BZS._baza();
    await new Promise((ok, blad) => {
      const t = db.transaction("stan", "readwrite");
      t.objectStore("stan").put(wartosc, klucz);
      t.oncomplete = ok; t.onerror = () => blad(t.error);
    });
  } catch (e) { /* przeglądarka bez IndexedDB (np. tryb prywatny): działa dalej, bez pamięci */ }
};
BZS._bazaCzytaj = async function (klucz) {
  try {
    const db = await BZS._baza();
    return await new Promise((ok, blad) => {
      const r = db.transaction("stan").objectStore("stan").get(klucz);
      r.onsuccess = () => ok(r.result); r.onerror = () => blad(r.error);
    });
  } catch (e) { return undefined; }
};

/** Uzupełnia ustawienia wczytane z pliku o pola dodane w nowszych wersjach. */
BZS.wczytajUstawienia = function (tekst) {
  const u = JSON.parse(tekst);
  if (!u || typeof u !== "object" || u.wersja !== 1) throw new Error("To nie jest plik ustawień Budżetu z sensem.");
  const wynik = Object.assign(BZS.noweUstawienia(), u);
  // starsze ustawienia: „Emerytura”, „Cele długoterminowe” (do 1.0.1) i „Inwestycje” (1.1.x) to teraz „Oszczędności i inwestycje”
  for (const k of Object.values(wynik.konta || {})) if (BZS.STARE_CZESCI[k.czesc]) k.czesc = BZS.STARE_CZESCI[k.czesc];
  for (const [kat, c] of Object.entries(wynik.czesci || {})) if (BZS.STARE_CZESCI[c]) wynik.czesci[kat] = BZS.STARE_CZESCI[c];
  // grupy sprzed 1.3.0 („Dom i rachunki”, „Dzieci i edukacja”, „Elektronika i subskrypcje”) mają nowe nazwy
  for (const mapa of [wynik.kategorieWlasne || {}, wynik.grupyKategorii || {}]) {
    for (const [kat, g] of Object.entries(mapa)) if (BZS.STARE_GRUPY[g]) mapa[kat] = BZS.STARE_GRUPY[g];
  }
  return wynik;
};

const ROZSZERZENIA = /\.(csv|xlsx|txt)$/i;

async function zbierzPliki(katalog, sciezka, wynik) {
  for await (const [nazwa, uchwyt] of katalog.entries()) {
    if (uchwyt.kind === "directory") await zbierzPliki(uchwyt, sciezka + nazwa + "/", wynik);
    else if (ROZSZERZENIA.test(nazwa)) {
      const plik = await uchwyt.getFile();
      wynik.push({ nazwa, sciezka: sciezka + nazwa, bytes: new Uint8Array(await plik.arrayBuffer()), zmieniony: plik.lastModified });
    }
  }
}

/** Tryb folderu: wybór (przycisk), zapamiętanie uchwytu, odczyt wyciągów i ustawień. */
BZS.wybierzFolder = async function () {
  const uchwyt = await globalThis.showDirectoryPicker({ id: "budzet-z-sensem", mode: "readwrite" });
  await BZS._bazaZapisz("folder", uchwyt);
  return uchwyt;
};
BZS.zapamietanyFolder = async () => (BZS.mozeFolder() ? await BZS._bazaCzytaj("folder") : undefined);
BZS.zgodaNaFolder = async function (uchwyt) {
  const opcje = { mode: "readwrite" };
  if ((await uchwyt.queryPermission(opcje)) === "granted") return true;
  return (await uchwyt.requestPermission(opcje)) === "granted";
};
BZS.czytajFolder = async function (uchwyt) {
  let wyciagi;
  try { wyciagi = await uchwyt.getDirectoryHandle("wyciagi", { create: true }); } catch (e) { wyciagi = uchwyt; }
  const pliki = [];
  await zbierzPliki(wyciagi, "wyciagi/", pliki);
  let ustawienia = null;
  try {
    const f = await (await uchwyt.getFileHandle(BZS.PLIK_USTAWIEN)).getFile();
    ustawienia = BZS.wczytajUstawienia(await f.text());
  } catch (e) { /* brak pliku ustawień: nowy budżet */ }
  return { pliki, ustawienia, nazwa: uchwyt.name };
};
BZS.zapiszDoFolderu = async function (uchwyt, ustawienia) {
  const plik = await uchwyt.getFileHandle(BZS.PLIK_USTAWIEN, { create: true });
  const w = await plik.createWritable();
  await w.write(JSON.stringify(ustawienia, null, 1));
  await w.close();
};
/** Dodaje pliki wskazane przez klienta do folderu wyciagi/ (tryb folderu). */
BZS.dodajDoFolderu = async function (uchwyt, pliki) {
  const wyciagi = await uchwyt.getDirectoryHandle("wyciagi", { create: true });
  for (const p of pliki) {
    const h = await wyciagi.getFileHandle(p.name, { create: true });
    const w = await h.createWritable();
    await w.write(await p.arrayBuffer());
    await w.close();
  }
};

/** Tryb ręczny: pliki z <input webkitdirectory> albo przeciągnięte; plik ustawień rozpoznany po nazwie. */
BZS.czytajWybranePliki = async function (lista) {
  const pliki = [];
  let ustawienia = null;
  for (const f of lista) {
    const sciezka = f.webkitRelativePath || f.name;
    if (f.name === BZS.PLIK_USTAWIEN) { ustawienia = BZS.wczytajUstawienia(await f.text()); continue; }
    if (!ROZSZERZENIA.test(f.name)) continue;
    pliki.push({ nazwa: f.name, sciezka, bytes: new Uint8Array(await f.arrayBuffer()), zmieniony: f.lastModified });
  }
  return { pliki, ustawienia };
};

/** Pobranie pliku na dysk klienta (zapis ustawień w trybie ręcznym, eksport reguł). */
BZS.pobierz = function (nazwa, tekst) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([tekst], { type: "application/json" }));
  a.download = nazwa;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
