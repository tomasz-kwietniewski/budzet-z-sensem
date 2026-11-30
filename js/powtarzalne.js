// Płatności powtarzalne („co płacę z automatu”): ten sam odbiorca, podobna kwota (±15% od mediany),
// co miesiąc co najmniej 3 razy, co kwartał co najmniej 3 razy albo co rok co najmniej 2 razy.
"use strict";

const CYKLE = [
  { nazwa: "co miesiąc", od: 24, do: 38, min: 3, wRoku: 12 },
  { nazwa: "co kwartał", od: 80, do: 100, min: 3, wRoku: 4 },
  { nazwa: "co rok", od: 330, do: 400, min: 2, wRoku: 1 },
];

/** Klucz odbiorcy: rachunek (poza bramkami płatności), a bez niego nazwa sprzedawcy. */
BZS.kluczOdbiorcy = (o) => (o.nrbKontrahenta && !BZS.czyBramka(o) ? "nrb:" + o.nrbKontrahenta : "s:" + BZS.sprzedawca(o));

BZS.powtarzalne = function (operacje, ustawienia) {
  const grupy = {};
  for (const o of operacje) {
    if (o.typ !== "wydatek" || o.kwotaGr >= 0 || o.kategoria === "Gotówka") continue;
    const k = BZS.kluczOdbiorcy(o);
    if (k === "s:") continue;
    (grupy[k] = grupy[k] || []).push(o);
  }
  const koniecDanych = operacje.reduce((m, o) => (o.data > m ? o.data : m), "");
  const dni = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000;
  const wynik = [];
  for (const [klucz, ops] of Object.entries(grupy)) {
    if (ops.length < 2) continue;
    const med = BZS.mediana(ops.map((o) => -o.kwotaGr));
    const podobne = ops.filter((o) => Math.abs(-o.kwotaGr - med) <= med * 0.15).sort((a, b) => a.data.localeCompare(b.data));
    // jedna płatność na miesiąc: dwie w tym samym miesiącu to zakupy, nie abonament
    const miesiace = new Set(podobne.map((o) => o.data.slice(0, 7)));
    if (miesiace.size < 2) continue;
    const odstepy = podobne.slice(1).map((o, i) => dni(podobne[i].data, o.data)).filter((d) => d > 5);
    if (!odstepy.length) continue;
    const typowy = BZS.mediana(odstepy);
    const cykl = CYKLE.find((c) => typowy >= c.od && typowy <= c.do && miesiace.size >= c.min);
    if (!cykl || miesiace.size < podobne.length * 0.75) continue;
    const kwota = BZS.mediana(podobne.map((o) => -o.kwotaGr));
    const ostatnia = podobne[podobne.length - 1];
    const licznik = {};
    for (const o of podobne) licznik[o.kategoria] = (licznik[o.kategoria] || 0) + 1;
    const kategoria = Object.entries(licznik).sort((a, b) => b[1] - a[1])[0][0];
    wynik.push({
      klucz, id: ostatnia.id, nazwa: ostatnia.kontrahent || BZS.sprzedawca(ostatnia) || BZS.normalizuj(ostatnia.opis).slice(0, 40),
      kategoria, czesc: BZS.czescKategorii(kategoria, ustawienia), cykl: cykl.nazwa, kwota,
      rocznie: kwota * cykl.wRoku, miesiecznie: (kwota * cykl.wRoku) / 12, ostatnia: ostatnia.data, liczba: podobne.length,
      aktywna: dni(ostatnia.data, koniecDanych) <= typowy * 1.6 + 7,
    });
  }
  return wynik.sort((a, b) => b.rocznie - a.rocznie);
};
