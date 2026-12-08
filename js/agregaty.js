// Sumy miesięczne i zen budżet. Kwoty dodatnie: wpływy, wydatki (ile wydano), odłożone (ile odłożono).
"use strict";

/** Mapa „RRRR-MM” na sumy miesiąca: P wpływy, W wydatki, O odłożone, grupy i kategorie wydatków. */
BZS.sumyMiesieczne = function (operacje, ustawienia) {
  const mapa = new Map();
  for (const o of operacje) {
    const m = o.data.slice(0, 7);
    if (!mapa.has(m)) mapa.set(m, { P: 0, W: 0, O: 0, poza: 0, grupy: {}, kategorie: {}, liczba: 0 });
    const s = mapa.get(m);
    s.liczba++;
    if (o.typ === "przychod") s.P += o.kwotaGr;
    else if (o.typ === "wydatek") {
      s.W -= o.kwotaGr;
      const g = BZS.grupaKategorii(o.kategoria, ustawienia);
      s.grupy[g] = (s.grupy[g] || 0) - o.kwotaGr;
      s.kategorie[o.kategoria] = (s.kategorie[o.kategoria] || 0) - o.kwotaGr;
    } else if (o.typ === "odlozone") s.O -= o.kwotaGr;
    else if (o.typ === "poza") s.poza += o.kwotaGr;
  }
  return mapa;
};

/** Miesiące od pierwszej do ostatniej operacji; ostatni tylko, gdy dane sięgają jego ostatniego dnia. */
BZS.pelneMiesiace = function (operacje) {
  if (!operacje.length) return [];
  const daty = operacje.map((o) => o.data).sort();
  const pierwszy = daty[0].slice(0, 7), ostatniDzien = daty[daty.length - 1];
  const [r, m, d] = ostatniDzien.split("-").map(Number);
  const pelnyOstatni = d === new Date(Date.UTC(r, m, 0)).getUTCDate();
  const wynik = [];
  let [rr, mm] = pierwszy.split("-").map(Number);
  for (;;) {
    const k = `${rr}-${String(mm).padStart(2, "0")}`;
    if (k > ostatniDzien.slice(0, 7) || (k === ostatniDzien.slice(0, 7) && !pelnyOstatni)) break;
    wynik.push(k);
    mm++; if (mm > 12) { mm = 1; rr++; }
  }
  return wynik;
};

/** Mediana grupy (albo całego pola, np. „W”) z 12 miesięcy przed `miesiac`, tylko z miesięcy z danymi. */
BZS.typowo = function (sumy, miesiac, pole, grupa) {
  const wczesniej = [...sumy.keys()].filter((m) => m < miesiac).sort().slice(-12);
  if (wczesniej.length < 3) return null;
  return BZS.mediana(wczesniej.map((m) => (grupa ? sumy.get(m).grupy[grupa] || 0 : sumy.get(m)[pole])));
};

/** Wydatki grupy w 12 miesiącach wokół `miesiac` (do słupków w widoku Miesiąc): kilka miesięcy po wybranym,
 *  reszta przed nim; przy początku i końcu danych okno dosuwa się do krawędzi. Zwraca [{miesiac, kwota}]. */
BZS.historiaGrupy = function (sumy, miesiac, grupa, ile = 12) {
  const ms = [...sumy.keys()].sort(), i = ms.indexOf(miesiac);
  const start = Math.max(0, Math.min(i - 8, ms.length - ile));
  return ms.slice(start, start + ile).map((m) => ({ miesiac: m, kwota: sumy.get(m).grupy[grupa] || 0 }));
};

/**
 * Zen budżet dla listy miesięcy: dobroczynność z wierzchu (procent wpływów), cztery części od wpływów po odjęciu
 * dobroczynności. Wydatek zapłacony wprost z konta przypisanego do „Wydatków nieregularnych” (FWN) nie liczy
 * się drugi raz - te pieniądze policzono już przy wpłacie na FWN.
 */
BZS.zen = function (operacje, miesiace, ustawienia) {
  const zbior = new Set(miesiace), suma = {}, kategorie = {};
  let wplywy = 0, poza = 0;
  const fwn = (konto) => (ustawienia.konta[konto] || {}).czesc === "Wydatki nieregularne";
  for (const o of operacje) {
    if (!zbior.has(o.data.slice(0, 7))) continue;
    if (o.typ === "przychod") { wplywy += o.kwotaGr; continue; }
    if (o.typ === "poza") { poza += o.kwotaGr; continue; }
    let czesc, nazwa;
    if (o.typ === "wydatek") {
      if (fwn(o.konto)) continue;
      czesc = BZS.czescKategorii(o.kategoria, ustawienia); nazwa = o.kategoria;
    } else if (o.typ === "odlozone") { czesc = o.czesc || BZS.ODLOZONE_NA_PRZYSZLOSC; nazwa = o.kategoria; }
    else continue;
    suma[czesc] = (suma[czesc] || 0) - o.kwotaGr;
    const k = kategorie[czesc] = kategorie[czesc] || {};
    k[nazwa] = (k[nazwa] || 0) - o.kwotaGr;
  }
  const dobr = suma[BZS.DOBROCZYNNOSC] || 0, baza = wplywy - dobr;
  const czesci = BZS.CZESCI.map((nazwa, i) => {
    const kwota = suma[nazwa] || 0;
    return { nazwa, kwota, proc: baza > 0 ? kwota / baza : 0, wzorzec: BZS.WZORZEC[i] / 100,
      kategorie: Object.entries(kategorie[nazwa] || {}).sort((a, b) => b[1] - a[1]) };
  });
  const reszta = wplywy - Object.values(suma).reduce((a, b) => a + b, 0);
  return { wplywy, dobr, dobrProc: wplywy > 0 ? dobr / wplywy : 0, baza, czesci, reszta, poza, liczbaMiesiecy: miesiace.length };
};
