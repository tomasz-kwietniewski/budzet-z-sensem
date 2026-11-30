// Tryb demo: syntetyczny budżet fikcyjnej rodziny (Jan i Anna Kowalscy), 14 miesięcy, w formacie prawdziwych
// eksportów (mBank „Lista operacji” i Erste), żeby klient zobaczył narzędzie przed logowaniem do banku.
"use strict";

BZS.DEMO_KONTA = {
  mbank: "11114000000000000000000001", fwn: "11114000000000000000000002",
  erste: "33109000000000000000000003", ike: "55102000000000000000000005", pracodawca: "88100000000000000000000008",
  czynsz: "77100000000000000000000007",
};

BZS.demo = function (doMiesiaca) {
  let ziarno = 20261130;
  const los = () => ((ziarno = (ziarno * 1103515245 + 12345) % 2147483648) / 2147483648);
  const kw = (srednio, rozrzut) => Math.round((srednio * (1 + (los() - 0.5) * 2 * (rozrzut || 0.2))) * 100) / 100;
  const K = BZS.DEMO_KONTA;
  const koniec = doMiesiaca || "2026-10";
  const miesiace = [];
  let [r, m] = koniec.split("-").map(Number);
  for (let i = 0; i < 14; i++) { miesiace.unshift(`${r}-${String(m).padStart(2, "0")}`); m--; if (!m) { m = 12; r--; } }
  const mb = [], er = [];
  const etykieta = { [K.mbank]: "Codzienne 1111 ... 0001", [K.fwn]: "Fundusz wydatków nieregularnych 1111 ... 0002" };
  const zl = (x) => x.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d),)/g, " ");
  const M = (konto, dzien, mies, opis, kat, kwota) => mb.push(`${mies}-${String(dzien).padStart(2, "0")};"${opis}";"${etykieta[konto]}";"${kat}";${zl(kwota)} PLN;;`);
  const E = (dzien, mies, opis, kontr, nrb, kwota) => er.push({ d: `${String(dzien).padStart(2, "0")}-${mies.slice(5)}-${mies.slice(0, 4)}`, opis, kontr, nrb, kwota });
  for (const mies of miesiace) {
    const nr = +mies.slice(5);
    M(K.mbank, 10, mies, `PRACODAWCA SP. Z O.O. WYNAGRODZENIE ${mies} ${K.pracodawca}`, "Wynagrodzenie", 8600);
    M(K.mbank, 11, mies, `WSPÓLNOTA MIESZKANIOWA CZYNSZ ${K.czynsz}`, "Czynsz i wynajem", -2750);
    M(K.mbank, 12, mies, `JAN KOWALSKI PRZELEW WŁASNY ${K.fwn}`, "Przelew własny", -700);
    M(K.fwn, 12, mies, `JAN KOWALSKI PRZELEW WŁASNY ${K.mbank}`, "Przelew własny", 700);
    M(K.mbank, 12, mies, `PRZELEW NA IKE ${K.ike}`, "Emerytura", -400);
    M(K.mbank, 15, mies, "FUNDACJA HOSPICJUM DAROWIZNA", "Darowizny", -100);
    M(K.mbank, new Date(Date.UTC(+mies.slice(0, 4), nr, 0)).getUTCDate(), mies, "OPŁATA ZA KARTĘ", "Opłaty i odsetki", -7);
    M(K.mbank, 5, mies, "NETFLIX.COM ZAKUP PRZY UŻYCIU KARTY", "VoD", -49);
    M(K.mbank, 6, mies, "SIEĆ KOMÓRKOWA ABONAMENT", "TV, internet, telefon", -kw(129, 0.05));
    if (nr % 2 === 0) M(K.mbank, 20, mies, "ENERGIA DLA DOMU PRĄD", "Prąd", -kw(310, 0.15));
    for (const dz of [3, 10, 17, 24]) M(K.mbank, dz, mies, "SUPERMARKET ZAKUP PRZY UŻYCIU KARTY W KRAJU", "Żywność i chemia domowa", -kw(380, 0.3));
    M(K.mbank, 8, mies, "STACJA PALIW ZAKUP PRZY UŻYCIU KARTY", "Paliwo", -kw(260, 0.2));
    M(K.mbank, 22, mies, "STACJA PALIW ZAKUP PRZY UŻYCIU KARTY", "Paliwo", -kw(240, 0.2));
    if (los() < 0.7) M(K.mbank, 14, mies, "PIZZERIA ZAKUP PRZY UŻYCIU KARTY", "Jedzenie poza domem", -kw(110, 0.4));
    if (nr === 3) M(K.mbank, 9, mies, "UBEZPIECZYCIEL OC AC", "Ubezpieczenie auta", -1650);
    if (nr === 12) M(K.mbank, 6, mies, "SKLEP Z ZABAWKAMI ZAKUP PRZY UŻYCIU KARTY", "Prezenty i wsparcie", -kw(900, 0.1));
    if (nr === 7) M(K.fwn, 3, mies, "BIURO PODRÓŻY WAKACJE ZAKUP PRZY UŻYCIU KARTY", "Podróże i wyjazdy", -4200);
    if (nr === 9) M(K.mbank, 2, mies, "SKLEP SZKOLNY WYPRAWKA", "Szkoła i wyprawka", -kw(650, 0.1));
    // drugie konto (Erste, bez kategorii): część zakupów u tych samych sprzedawców, część nowych
    E(7, mies, "DOP. MC 123456******0000 PŁATNOŚĆ KARTĄ 41.20 PLN SUPERMARKET", "", "", -kw(95, 0.4));
    E(19, mies, "DOP. MC 123456******0000 PŁATNOŚĆ KARTĄ 18.50 PLN PIEKARNIA ZIARNO", "", "", -kw(24, 0.3));
    if (los() < 0.5) E(25, mies, "DOP. MC 123456******0000 PŁATNOŚĆ KARTĄ 89.99 PLN SKLEP ODZIEZOWY", "", "", -kw(160, 0.5));
    E(28, mies, "ZASILENIE KONTA", "JAN KOWALSKI", K.mbank, 300);
    M(K.mbank, 28, mies, `JAN KOWALSKI ZASILENIE KONTA ${K.erste}`, "Przelew własny", -300);
  }
  const ost = miesiace[miesiace.length - 1];
  E(16, ost, "SPRZEDAŻ ROWERU", "ANNA NOWAK", "00100000000000000000000000", 6200);
  const naglowekMb = ["mBank S.A. Bankowość Detaliczna;", "", "#Klient;", "JAN KOWALSKI;", "", "Lista operacji;", "", "#Za okres:;",
    `01.${miesiace[0].slice(5)}.${miesiace[0].slice(0, 4)};${new Date(Date.UTC(+ost.slice(0, 4), +ost.slice(5), 0)).getUTCDate()}.${ost.slice(5)}.${ost.slice(0, 4)};`,
    "", "      #dla rachunków:;", `      Codzienne - ${K.mbank};`, `      Fundusz wydatków nieregularnych - ${K.fwn};`, "",
    "#Data operacji;#Opis operacji;#Rachunek;#Kategoria;#Kwota;"];
  mb.sort();
  const nrbSpacje = K.erste.replace(/^(\d{2})(\d{4})(\d{4})(\d{4})(\d{4})(\d{4})(\d{4})$/, "$1 $2 $3 $4 $5 $6 $7");
  const ostDzien = new Date(Date.UTC(+ost.slice(0, 4), +ost.slice(5), 0)).getUTCDate();
  const naglowekEr = `${ost}-${ostDzien};01-${miesiace[0].slice(5)}-${miesiace[0].slice(0, 4)};'${nrbSpacje};JAN KOWALSKI;PLN;0,00;0,00;0;`;
  er.sort((a, b) => b.d.split("-").reverse().join("").localeCompare(a.d.split("-").reverse().join("")));
  const wierszeEr = er.map((e) => `${e.d};${e.d};${e.opis};${e.kontr};${e.nrb};${zl(e.kwota)};0,00;1;`);
  const enc = new TextEncoder();
  const ustawienia = BZS.noweUstawienia();
  ustawienia.konta[K.mbank] = { nazwa: "mBank codzienne", rola: "codzienne" };
  ustawienia.konta[K.fwn] = { nazwa: "Fundusz wydatków nieregularnych", rola: "oszczednosci", czesc: "Wydatki nieregularne" };
  ustawienia.konta[K.erste] = { nazwa: "Erste (Anna)", rola: "codzienne" };
  ustawienia.konta[K.ike] = { nazwa: "IKE", rola: "emerytura" };
  return {
    pliki: [
      { nazwa: "lista_operacji_demo.csv", sciezka: "wyciagi/lista_operacji_demo.csv", bytes: enc.encode([...naglowekMb, ...mb].join("\n")) },
      { nazwa: "historia_erste_demo.csv", sciezka: "wyciagi/historia_erste_demo.csv", bytes: enc.encode([naglowekEr, ...wierszeEr].join("\n")) },
    ],
    ustawienia,
  };
};
