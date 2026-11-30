// Analizy do widoków „Ile odkładam”, „Trend” i „Co rośnie”: sumy okresów, lata, porównanie rok do roku.
// Kwoty w groszach, dodatnie (P wpływy, W wydatki, O odłożone), jak w BZS.sumyMiesieczne.
"use strict";

/** Suma pól P, W, O i kategorii wydatków z wybranych miesięcy. */
BZS.sumaOkresu = function (sumy, miesiace) {
  const w = { P: 0, W: 0, O: 0, kategorie: {}, grupy: {}, miesiecy: 0 };
  for (const m of miesiace) {
    const s = sumy.get(m);
    w.miesiecy++;
    if (!s) continue;
    w.P += s.P; w.W += s.W; w.O += s.O;
    for (const [k, v] of Object.entries(s.kategorie)) w.kategorie[k] = (w.kategorie[k] || 0) + v;
    for (const [k, v] of Object.entries(s.grupy)) w.grupy[k] = (w.grupy[k] || 0) + v;
  }
  return w;
};

/** Stopa oszczędności: (wpływy - wydatki) / wpływy; null, gdy nie było wpływów. */
BZS.stopaOszczednosci = (P, W) => (P > 0 ? (P - W) / P : null);

/**
 * Ile lat pracy do niezależności finansowej przy danej stopie oszczędności (tabela z materiału Finanse z sensem;
 * model: start od zera, 4% realnie rocznie, wydatki na stałym poziomie). Model, nie prognoza.
 */
BZS.LATA_PRACY = [[0.10, 59], [0.15, 48], [0.20, 41], [0.25, 35], [0.30, 31], [0.40, 23], [0.50, 18]];
/** Indeks ostatniego wiersza tabeli, którego próg nie przekracza stopy (-1, gdy stopa poniżej 10%). */
BZS.wierszLatPracy = function (stopa) {
  let i = -1;
  BZS.LATA_PRACY.forEach(([prog], j) => { if (stopa !== null && stopa >= prog - 1e-9) i = j; });
  return i;
};

/** Lata kalendarzowe z pełnych miesięcy: [{rok, miesiecy, P, W, O}] od najstarszego. */
BZS.sumyLat = function (sumy, pelne) {
  const lata = {};
  for (const m of pelne) (lata[m.slice(0, 4)] = lata[m.slice(0, 4)] || []).push(m);
  return Object.entries(lata).map(([rok, ms]) => ({ rok, ...BZS.sumaOkresu(sumy, ms) }));
};

/**
 * Porównanie dwóch okresów tej samej długości (domyślnie ostatnie 12 pełnych miesięcy z 12 wcześniejszymi;
 * przy krótszej historii połowa z połową, co najmniej 3 + 3 miesiące). Kwoty to średnie miesięczne.
 * Zwraca null, gdy historii za mało.
 */
BZS.porownanieOkresow = function (sumy, pelne, ustawienia) {
  const n = Math.min(12, Math.floor(pelne.length / 2));
  if (n < 3) return null;
  const teraz = pelne.slice(-n), wczesniej = pelne.slice(-2 * n, -n);
  const a = BZS.sumaOkresu(sumy, teraz), b = BZS.sumaOkresu(sumy, wczesniej);
  const nazwy = new Set([...Object.keys(a.kategorie), ...Object.keys(b.kategorie)]);
  const kategorie = [...nazwy].map((k) => {
    const t = (a.kategorie[k] || 0) / n, w = (b.kategorie[k] || 0) / n;
    return { kategoria: k, grupa: BZS.grupaKategorii(k, ustawienia), teraz: t, wczesniej: w, zmiana: t - w, proc: w > 0 ? (t - w) / w : null };
  });
  return { n, teraz, wczesniej, P: [a.P / n, b.P / n], W: [a.W / n, b.W / n], O: [a.O / n, b.O / n], kategorie };
};

/**
 * Ostatnie znane saldo każdego konta (z plików, które je podają): {konto: {saldoGr, data}}.
 * Przy kilku operacjach z ostatniego dnia bierzemy tę, po której nie wykonano już żadnej innej
 * (jej saldo nie jest saldem „przed” żadną inną operacją tego dnia).
 */
BZS.ostatnieSalda = function (operacje) {
  const poKoncie = {};
  for (const o of operacje) {
    if (o.saldoGr === null || o.saldoGr === undefined) continue;
    const k = poKoncie[o.konto];
    if (!k || o.data > k.data) poKoncie[o.konto] = { data: o.data, ops: [o] };
    else if (o.data === k.data) k.ops.push(o);
  }
  const wynik = {};
  for (const [konto, { data, ops }] of Object.entries(poKoncie)) {
    const przed = new Set(ops.map((o) => o.saldoGr - o.kwotaGr));
    const ost = ops.find((o) => !przed.has(o.saldoGr)) || ops[0];
    wynik[konto] = { saldoGr: ost.saldoGr, data };
  }
  return wynik;
};

/**
 * Poduszka z ostatnich 12 pełnych miesięcy (albo krótszego okresu): koszty stałe (część „Stałe zobowiązania”)
 * a zmienne, 3 i 6 miesięcy kosztów stałych, wydatki nieregularne / 10 jako miesięczna wpłata na fundusz
 * wydatków nieregularnych (dzielimy przez 10, nie 12: dwa miesiące zapasu na to, czego nie przewidzisz).
 */
BZS.poduszka = function (operacje, pelne, ustawienia) {
  const ms = pelne.slice(-12), zbior = new Set(ms), n = ms.length;
  const czesci = {};
  for (const o of operacje) {
    if (o.typ !== "wydatek" || !zbior.has(o.data.slice(0, 7))) continue;
    const c = BZS.czescKategorii(o.kategoria, ustawienia);
    czesci[c] = (czesci[c] || 0) - o.kwotaGr;
  }
  const stale = czesci["Stałe zobowiązania"] || 0, nieregularne = czesci["Wydatki nieregularne"] || 0;
  const wszystkie = Object.values(czesci).reduce((a, b) => a + b, 0);
  const salda = BZS.ostatnieSalda(operacje);
  const oszczednosci = Object.entries(salda).filter(([k]) => BZS.ROLE_ODLOZONE.includes((ustawienia.konta[k] || {}).rola))
    .map(([konto, s]) => ({ konto, ...s }));
  const naMiesiac = (x) => (n ? x / n : 0);
  return {
    miesiecy: n, miesiace: ms, staleMies: naMiesiac(stale), zmienneMies: naMiesiac(wszystkie - stale), wszystkieMies: naMiesiac(wszystkie),
    trzy: naMiesiac(stale) * 3, szesc: naMiesiac(stale) * 6, nieregularneRok: n ? (nieregularne * 12) / n : 0,
    naFwn: n ? (nieregularne * 12) / n / 10 : 0, oszczednosci, sumaOszczednosci: oszczednosci.reduce((a, o) => a + o.saldoGr, 0),
  };
};
