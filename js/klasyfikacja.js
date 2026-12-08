// Klasyfikacja operacji: typ (przychód, wydatek, odłożone, przesunięcie, poza budżetem, do sprawdzenia),
// kategoria, część zen dla odłożonych i powód trafienia na listę „Do poprawy”.
"use strict";

BZS.TYPY = { przychod: "przychód", wydatek: "wydatek", odlozone: "odłożone", przesuniecie: "przesunięcie",
  poza: "poza budżetem", sprawdz: "do sprawdzenia", waluta: "w walucie" };
BZS.POZA = "Poza budżetem";
BZS.POMIN = "Pomiń";
const PENSJA = /\bWYNAGRODZENI|\bPENSJ|\bSALARY\b|WYP[ŁL]ATA WYNAGR/i;
const PRZYCHODY_REGULARNE = ["Wynagrodzenie", "Wynagrodzenie (z firmy)", "Premia", "Od partnera", "500+", "Świadczenia"];

/** Typ dla kategorii wybranej przez klienta albo przez regułę. */
BZS.typKategorii = function (kat, kwotaGr, ustawienia) {
  if (kat === BZS.POZA) return "poza";
  if (kat === BZS.POMIN) return "przesuniecie";
  if (BZS.OSZCZEDNOSCI.includes(kat)) return "odlozone";
  if (BZS.czyPrzychod(kat, ustawienia) && kwotaGr > 0) return "przychod";
  return "wydatek";
};

/** Pośrednicy płatności odroczonych i rat, których płatności banki oznaczają jako opłaty. */
BZS.PLATNOSC_ODROCZONA = /KLARNA|PAYPO|TWISTO|ALLEGRO ?PAY/i;
/** Wypłata gotówki od tej kwoty (w groszach) trafia do „Do poprawy”. */
BZS.PROG_GOTOWKI = 100000;

BZS._ustaw = (o, typ, kategoria, powod, extra) =>
  Object.assign(o, { typ, kategoria, powod, czesc: null, doPoprawy: null, propozycja: null, auto: null, komentarz: "" }, extra || {});

BZS._czescOdlozonych = () => BZS.ODLOZONE_NA_PRZYSZLOSC;

BZS._klasyfikujJedna = function (o, u, rola) {
  const ustaw = BZS._ustaw;
  const rw = rola(o.konto) || "codzienne";
  const rk = o.nrbKontrahenta ? rola(o.nrbKontrahenta) : null;
  const kat = o.kategoriaBanku;
  const nazwaKonta = (id) => (u.konta[id] && u.konta[id].nazwa) || "Konto ..." + String(id).slice(-4);
  if (o.waluta !== "PLN") return ustaw(o, "waluta", kat || "Inna waluta", `operacja w walucie ${o.waluta}, poza sumami w PLN`);
  if (rw === "firma") return ustaw(o, "poza", "Konto firmowe", "operacja na koncie firmowym, poza budżetem domowym");
  if (rw === "poza") return ustaw(o, "poza", BZS.POZA, "konto poza budżetem");
  if (BZS.ROLE_ODLOZONE.includes(rw)) {
    if (rk === "codzienne") return ustaw(o, "przesuniecie", "Druga strona odłożonych", "liczone po stronie konta codziennego");
    if (BZS.ROLE_ODLOZONE.includes(rk)) return ustaw(o, "przesuniecie", "Między oszczędnościami", "przelew między kontami oszczędności");
  } else {
    if (rk === "codzienne") return ustaw(o, "przesuniecie", "Przelew między kontami", "oba konta codzienne");
    if (BZS.ROLE_ODLOZONE.includes(rk)) {
      return ustaw(o, "odlozone", nazwaKonta(o.nrbKontrahenta), `przelew na/z konta ${nazwaKonta(o.nrbKontrahenta)}`,
        { czesc: BZS.czescKonta(o.nrbKontrahenta, u) });
    }
    if (rk === "partner") {
      return o.kwotaGr > 0 ? ustaw(o, "przychod", "Od partnera", "wpływ z konta partnera")
        : ustaw(o, "wydatek", "Przekazane partnerowi", "przelew na konto partnera");
    }
    if (rk === "firma") {
      return o.kwotaGr > 0 ? ustaw(o, "przychod", "Wynagrodzenie (z firmy)", "przelew z konta firmowego")
        : ustaw(o, "poza", "Przelew do firmy", "przelew na konto firmowe");
    }
    if (rk === "poza") return ustaw(o, "poza", BZS.POZA, "przelew na/z konta poza budżetem");
  }
  const pasuje = (r) => BZS.pasujeRegula(r, o);
  const r = u.reguly.find((x) => x.zrodlo !== "import" && pasuje(x)) || u.reguly.find((x) => x.zrodlo === "import" && pasuje(x));
  if (r) {
    const typ = r.typ || BZS.typKategorii(r.kategoria, o.kwotaGr, u);
    return ustaw(o, typ, r.kategoria, `reguła: ${BZS.opisKlucza(r.klucz)}`, typ === "odlozone" ? { czesc: BZS._czescOdlozonych(r.kategoria) } : {});
  }
  if (o.kwotaGr > 0 && ["", "Bez kategorii", "Wpływy - inne", "Przelew własny"].includes(kat) && PENSJA.test(o.opis)) {
    return ustaw(o, "przychod", "Wynagrodzenie", "wynagrodzenie w tytule wpływu");
  }
  if (kat === "Wypłata gotówki") return ustaw(o, "wydatek", "Gotówka", "wypłata z bankomatu");
  if (BZS.OSZCZEDNOSCI.includes(kat)) return ustaw(o, "odlozone", kat, "kategoria banku", { czesc: BZS._czescOdlozonych(kat) });
  if (BZS.WEWNETRZNE.includes(kat)) return ustaw(o, "sprawdz", "Przelew własny?", "przelew między kontami, drugie konto nieznane");
  if (kat && BZS.PRZYCHODY.includes(kat) && o.kwotaGr > 0) return ustaw(o, "przychod", kat, "kategoria banku");
  // wpływ z własną kategorią klienta w banku (np. „Wpływ od dziadków”), której nie ma wśród wydatków: to przychód,
  // a nie zwrot wydatku; zwrotem jest tylko wpływ w znanej kategorii wydatków (np. „Odzież i obuwie”)
  if (kat && kat !== "Bez kategorii" && kat !== "Wpływy - inne" && o.kwotaGr > 0 && !BZS.kategorieWydatkow(u).includes(kat)) {
    return ustaw(o, "przychod", kat, "własna kategoria wpływu w banku");
  }
  if (kat && kat !== "Bez kategorii" && kat !== "Wpływy - inne") {
    return ustaw(o, "wydatek", kat, o.kwotaGr > 0 ? "zwrot (kategoria banku)" : "kategoria banku");
  }
  if (/ODSETK/i.test(o.opis) && !/PODATEK/i.test(o.opis) && o.kwotaGr > 0) return ustaw(o, "przychod", "Odsetki", "odsetki w opisie");
  if (o.kwotaGr < 0) return ustaw(o, "wydatek", "Bez kategorii", "brak kategorii");
  return ustaw(o, "przychod", "Wpływy - inne", kat ? "kategoria banku" : "wpływ bez kategorii");
};

const dniMiedzy = (a, b) => Math.abs((Date.parse(a) - Date.parse(b)) / 86400000);

/**
 * operacje: wynik BZS.scal; ustawienia: BZS.noweUstawienia(); opcje.okresy: {konto: [[od, do], ...]} z plików
 * (do rozpoznania przelewu, którego druga strona powinna być w imporcie, a jej nie ma).
 */
BZS.klasyfikuj = function (operacje, ustawienia, opcje) {
  const u = ustawienia, okresy = (opcje && opcje.okresy) || {};
  const zPlikow = new Set(operacje.map((o) => o.konto));
  const rola = (id) => BZS.rolaKonta(id, u, zPlikow);
  for (const o of operacje) BZS._klasyfikujJedna(o, u, rola);

  // wiedza z historii: rachunek odbiorcy, potem nazwa sprzedawcy
  const wiedza = BZS.wiedzaORachunkach(operacje), slownik = BZS.slownikSprzedawcow(operacje);
  for (const o of operacje) {
    if (o.typ !== "wydatek" || o.kategoria !== "Bez kategorii") continue;
    const w = o.nrbKontrahenta && !BZS.czyBramka(o) && wiedza[o.nrbKontrahenta];
    const s = !w && slownik[BZS.sprzedawca(o)];
    if (w) Object.assign(o, { kategoria: w.kategoria, powod: `ten sam rachunek odbiorcy (${w.n}/${w.razem})`, auto: "rachunek" });
    else if (s) Object.assign(o, { kategoria: s.kategoria, powod: `ten sam sprzedawca (${s.n}/${s.razem})`, auto: "sprzedawca" });
  }

  // przelew między kontami w imporcie bez numeru drugiego konta: para po kwocie (do 3 dni)
  const wolne = (o) => o.typ === "sprawdz" || (o.typ === "przychod" && o.kategoria === "Wpływy - inne") ||
    (o.typ === "wydatek" && o.kategoria === "Bez kategorii");
  const uzyte = new Set();
  for (const o of operacje) {
    if (o.typ !== "sprawdz" || uzyte.has(o)) continue;
    const pary = operacje.filter((x) => x !== o && !uzyte.has(x) && x.konto !== o.konto && x.kwotaGr === -o.kwotaGr &&
      wolne(x) && dniMiedzy(x.data, o.data) <= 3);
    if (pary.length === 1) {
      for (const [a, b] of [[o, pary[0]], [pary[0], o]]) {
        BZS._ustaw(a, "przesuniecie", "Przelew między kontami", `para po kwocie z ${b.kontoNazwa || b.konto} ${b.data}`, { auto: "para" });
      }
      uzyte.add(o); uzyte.add(pary[0]);
    }
  }

  // nogi przelewów własnych bez drugiej strony, choć jej konto jest w imporcie w tym dniu
  const nogi = operacje.filter((o) => o.typ === "przesuniecie" && o.kategoria === "Przelew między kontami" && o.nrbKontrahenta && zPlikow.has(o.nrbKontrahenta));
  for (const o of nogi) {
    const pokryte = (okresy[o.nrbKontrahenta] || []).some(([od, ko]) => o.data >= od && o.data <= ko);
    const druga = operacje.some((x) => x.konto === o.nrbKontrahenta && Math.abs(x.kwotaGr + o.kwotaGr) <= 200 && dniMiedzy(x.data, o.data) <= 5);
    if (pokryte && !druga) o.doPoprawy = "przelew między kontami bez drugiej strony w imporcie";
  }

  // zwrot od sprzedawcy: wpływ z tą samą kwotą i sprzedawcą co wydatek do 60 dni wcześniej
  for (const o of operacje) {
    if (o.typ !== "przychod" || o.kategoria !== "Wpływy - inne") continue;
    const s = BZS.sprzedawca(o);
    const w = s && operacje.find((x) => x.typ === "wydatek" && x.kwotaGr === -o.kwotaGr && x.data <= o.data &&
      dniMiedzy(x.data, o.data) <= 60 && BZS.sprzedawca(x) === s);
    if (w) BZS._ustaw(o, "wydatek", w.kategoria, `zwrot za wydatek z ${w.data}`, { auto: "zwrot" });
  }

  // duży jednorazowy wpływ: propozycja „poza budżetem” (dopiero przy co najmniej 3 miesiącach danych)
  const miesiace = new Set(operacje.map((o) => o.data.slice(0, 7)));
  if (miesiace.size >= 3) {
    const zrodlo = (o) => o.nrbKontrahenta || BZS.sprzedawca(o);
    for (const o of operacje) {
      if (o.typ !== "przychod" || o.kwotaGr < (u.prog || 500000) || PRZYCHODY_REGULARNE.includes(o.kategoria)) continue;
      const z = zrodlo(o);
      const podobne = new Set(operacje.filter((x) => x.typ === "przychod" && zrodlo(x) === z &&
        Math.abs(x.kwotaGr - o.kwotaGr) <= o.kwotaGr * 0.25).map((x) => x.data.slice(0, 7)));
      if (podobne.size < 3) Object.assign(o, { doPoprawy: "duży jednorazowy wpływ", propozycja: BZS.POZA });
    }
    // duży jednorazowy wydatek (zakup auta, darowizna rodzinie, wkład własny): klient decyduje, czy to część
    // budżetu (np. wakacje to wydatek nieregularny), czy ruch poza budżetem; regularne raty i czynsz nie trafiają
    for (const o of operacje) {
      if (o.typ !== "wydatek" || -o.kwotaGr < (u.prog || 500000) || o.auto === "zwrot") continue;
      const z = zrodlo(o), kw = -o.kwotaGr;
      const podobne = new Set(operacje.filter((x) => x.typ === "wydatek" && zrodlo(x) === z &&
        Math.abs(-x.kwotaGr - kw) <= kw * 0.25).map((x) => x.data.slice(0, 7)));
      if (podobne.size < 3) Object.assign(o, { doPoprawy: "duży jednorazowy wydatek: w budżecie czy poza nim?", propozycja: BZS.POZA });
    }
  }

  // Płatność odroczona albo na raty (Klarna, PayPo, Twisto, Allegro Pay), którą bank oznaczył jako „Opłaty i odsetki”:
  // to zwykle zakup (ubrania, sprzęt), a nie opłata bankowa. Klient wybiera kategorię albo zostawia opłatę.
  for (const o of operacje) {
    if (o.doPoprawy || o.typ !== "wydatek" || o.kwotaGr >= 0 || o.kategoria !== "Opłaty i odsetki" || o.powod !== "kategoria banku") continue;
    if (BZS.PLATNOSC_ODROCZONA.test(o.opis)) Object.assign(o, { doPoprawy: "płatność odroczona albo rata: to zwykle zakup, nie opłata", propozycja: o.kategoria });
  }
  // Duża wypłata gotówki: bez pytania wszystko z bankomatu wpada do „Jedzenie i codzienne”, a takie kwoty idą często
  // na remont, wykonawcę albo większy zakup. Nie pomijamy wypłat powtarzalnych: wykończenie domu potrafi iść gotówką
  // co miesiąc przez pół roku i wygląda wtedy jak stała wypłata. Stałą wypłatę (np. dla opiekunki) klient zostawia
  // jednym kliknięciem „Zostaw: Gotówka”.
  for (const o of operacje) {
    if (o.doPoprawy || o.typ !== "wydatek" || o.kategoria !== "Gotówka" || -o.kwotaGr < BZS.PROG_GOTOWKI) continue;
    Object.assign(o, { doPoprawy: "duża wypłata gotówki: na co poszła?", propozycja: o.kategoria });
  }

  // lista „Do poprawy”
  for (const o of operacje) {
    if (o.doPoprawy) continue;
    if (o.typ === "sprawdz") o.doPoprawy = "przelew między kontami: nie wiem, na które konto";
    else if (o.typ === "wydatek" && o.kategoria === "Bez kategorii") o.doPoprawy = "bez kategorii";
    else if (o.typ === "przychod" && o.kategoria === "Wpływy - inne" && !o.kategoriaBanku && o.kwotaGr >= 5000) o.doPoprawy = "wpływ bez kategorii";
  }

  // decyzje klienta dla konkretnych operacji wygrywają ze wszystkim
  for (const o of operacje) {
    const d = u.decyzje[o.id];
    if (!d) continue;
    if (d.kategoria) {
      const typ = BZS.typKategorii(d.kategoria, o.kwotaGr, u);
      BZS._ustaw(o, typ, d.kategoria, "Twoja decyzja", typ === "odlozone" ? { czesc: BZS._czescOdlozonych(d.kategoria) } : {});
    }
    o.komentarz = d.komentarz || "";
  }
  return operacje;
};
