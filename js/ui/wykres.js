// Wykres liniowy w SVG, bez bibliotek. Każda seria ma własny kolor z palety bez czerwieni i zieleni,
// własny znacznik punktów i podpis przy końcu linii, więc da się je rozróżnić także bez koloru.
"use strict";

/** Kwota w skrócie do osi: „12 tys.”, „1,5 mln”, „800”. */
BZS.zlKrotko = function (gr) {
  const zl = gr / 100, a = Math.abs(zl);
  if (a >= 1e6) return (zl / 1e6).toFixed(1).replace(".", ",").replace(",0", "") + " mln";
  if (a >= 1e3) return (zl / 1e3).toFixed(a >= 1e4 ? 0 : 1).replace(".", ",").replace(",0", "") + " tys.";
  return String(Math.round(zl));
};

/** Ładny krok osi: 1, 2 albo 5 razy potęga dziesięciu. */
BZS._krokOsi = function (zakres, ile) {
  const surowy = zakres / Math.max(1, ile), p = Math.pow(10, Math.floor(Math.log10(surowy || 1)));
  return [1, 2, 5, 10].map((x) => x * p).find((x) => x >= surowy) || p * 10;
};

/**
 * serie: [{nazwa, kolor (np. "var(--wplywy)"), wartosci: [grosze albo null], kreska?: "6 4", znak?: "kolo"|"kwadrat"|"romb"}]
 * etykiety: podpisy osi X (np. „01.26”), opis: tekst dla czytnika ekranu.
 */
BZS.ui.wykres = function ({ etykiety, serie, opis, wysokosc }) {
  // szerokość rysunku jak na ekranie, żeby napisy na telefonie nie malały razem z wykresem
  const tresc = typeof document !== "undefined" && document.querySelector("#tresc");
  const W = Math.max(320, Math.min(720, tresc ? tresc.clientWidth - 66 : 720)), waski = W < 520;
  const H = wysokosc || (waski ? 220 : 260), L = 50, R = waski ? 86 : 118, T = 14, B = 30;
  const n = etykiety.length, wszystkie = serie.flatMap((s) => s.wartosci).filter(Number.isFinite);
  if (!n || !wszystkie.length) return `<p class="pusto">Za mało danych do wykresu.</p>`;
  const krok = BZS._krokOsi(Math.max(...wszystkie, 0) - Math.min(...wszystkie, 0) || 100, 4);
  const min = Math.floor(Math.min(0, ...wszystkie) / krok) * krok, max = Math.ceil(Math.max(1, ...wszystkie) / krok) * krok;
  const x = (i) => L + (n > 1 ? (i * (W - L - R)) / (n - 1) : (W - L - R) / 2);
  const y = (v) => T + ((max - v) / (max - min || 1)) * (H - T - B);
  let s = "";
  for (let v = min; v <= max + 1e-6; v += krok) {
    s += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="w-siatka${v === 0 ? " w-zero" : ""}"/>`;
    s += `<text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" class="w-os">${BZS.ui.esc(BZS.zlKrotko(v))}</text>`;
  }
  const co = Math.max(1, Math.ceil(n / (waski ? 4 : 8)));
  etykiety.forEach((e, i) => {
    if (i % co === 0 || (i === n - 1 && (n - 1) % co >= co / 2)) s += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" class="w-os">${BZS.ui.esc(e)}</text>`;
  });
  const znak = (rodzaj, cx, cy, kolor) => rodzaj === "kwadrat" ? `<rect x="${cx - 3.5}" y="${cy - 3.5}" width="7" height="7" style="fill:${kolor}"/>`
    : rodzaj === "romb" ? `<path d="M${cx} ${cy - 5}L${cx + 5} ${cy}L${cx} ${cy + 5}L${cx - 5} ${cy}Z" style="fill:${kolor}"/>`
      : `<circle cx="${cx}" cy="${cy}" r="3.5" style="fill:${kolor}"/>`;
  const konce = [];
  for (const sr of serie) {
    const pkt = sr.wartosci.map((v, i) => (Number.isFinite(v) ? [x(i), y(v)] : null));
    const d = pkt.reduce((acc, p, i) => (p ? acc + `${acc && pkt[i - 1] ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}` : acc), "");
    s += `<path d="${d}" class="w-linia" style="stroke:${sr.kolor}"${sr.kreska ? ` stroke-dasharray="${sr.kreska}"` : ""}/>`;
    if (n <= 40) for (const p of pkt) if (p) s += znak(sr.znak, p[0], p[1], sr.kolor);
    const ost = [...pkt].reverse().find(Boolean);
    if (ost) konce.push({ y: ost[1], nazwa: sr.nazwa, kolor: sr.kolor });
  }
  konce.sort((a, b) => a.y - b.y);
  for (let i = 1; i < konce.length; i++) if (konce[i].y - konce[i - 1].y < 15) konce[i].y = konce[i - 1].y + 15;
  for (const k of konce) s += `<text x="${W - R + 8}" y="${k.y + 4}" class="w-podpis" style="fill:${k.kolor}">${BZS.ui.esc(k.nazwa)}</text>`;
  return `<figure class="wykres"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${BZS.ui.esc(opis || "")}">${s}</svg></figure>`;
};

/** Etykieta miesiąca na osi: „01.26”. */
BZS.ui.etykietaMiesiaca = (m) => `${m.slice(5, 7)}.${m.slice(2, 4)}`;
