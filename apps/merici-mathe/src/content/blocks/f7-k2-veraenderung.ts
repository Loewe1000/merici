// Klasse 7 · Kapitel 2, Abschnitt Streifzug Prozentuale Veränderungen (siehe f7-k2-prozent.ts).

import type { Content, Inline, Level, Mistake, Rng, WorkedLine } from "../types";
import { pick, randInt, shuffle, text } from "./util-k1b";
import { m } from "./util-k7b";
import { alsoPct, dreisatz, egap, eur, fmt, mc, mkStep as step, nf, ngap, pc, pgap, roundDiv } from "./util-f7-k2";
import { Draft, draw, selM, isInt, maxDec, r6, roundTo, mr, SALE_ITEMS, capitalize } from "./f7-k2-basis";

// ===========================================================================
// Hilfen für Lösungswege (nur in dieser Datei)
// ===========================================================================

/** Fehlerhinweis an eine Zeile des Lösungswegs (Index in worked) binden */
const at = (mk: Mistake, row: number): Mistake => ({ ...mk, row });

const TWO = "Dafür gibt es zwei Wege. Du brauchst nur einen davon.";

/** Zahl für TeX: Dezimalkomma als {,}, Tausendertrenner als dünner Abstand */
export const tm = (s: string) => s.replace(/,/g, "{,}").replace(/\s/g, "\\,");

/** Geld aus Cent (auch halbe Cent), ganze Euro ohne „,00“ */
export const em = (c: number) => (isInt(c) ? eur(Math.round(c)) : nf(c / 100) + " €");

/** Geld aus Cent als TeX mit Einheit */
export const tE = (cents: number) => tm(em(cents).replace(/\s€$/, "")) + "\\,\\text{€}";

export const aligned = (rows: string[]) => `\\begin{aligned}${rows.join(" \\\\ ")}\\end{aligned}`;

/** Dreisatz-Schema Prozentwert gesucht: 100 % ≙ G, 1 %, p % ≙ W (G und W in Cent) */
const dsEuro = (G: number, p: number, W: number): Content => dreisatz(["Prozent", "Wert"], [
  { left: ["100 %"], right: [em(G)] },
  { left: ["1 %"], right: [em(G / 100)], op: [": 100"] },
  { left: [pc(p)], right: [em(W)], op: [`· ${nf(p)}`] },
]);

/** Formel für den Prozentwert W mit Euro-Beträgen (G und W in Cent) */
const wFormula = (G: number, p: number, W: number) => aligned([
  "W &= \\frac{G \\cdot p}{100}",
  `&= \\frac{${tE(G)} \\cdot ${tm(nf(p))}}{100} = ${tE(W)}`,
]);

/** Auswahl-Lücke: jede Fehlermeldung bekommt eine Zeile im Lösungsweg */
const withRow = (g: ReturnType<typeof selM>, row: number): ReturnType<typeof selM> => ({ ...g, ...(g.mistakes ? { mistakes: g.mistakes.map((x) => ({ ...x, row })) } : {}) });

// ===========================================================================
// Streifzug: Prozentuale Veränderungen
// ===========================================================================


// pveraend-um-auf -------------------------------------------------------------

interface UmAufCtx { key: string; up: boolean; aux?: string; t: (a: string, b: string) => string; u: string; un: string; what: string; verb: string; G: number[]; xs: number[] }

const UNDAT: Record<string, string> = { Mitglieder: "Mitgliedern", Einwohner: "Einwohnern", Gäste: "Gästen", Schüler: "Schülern" };

const UMAUF_CTX: UmAufCtx[] = [
  { key: "fahrrad", up: false, t: (a, b) => `Ein Fahrrad kostete ${a}. Im Schlussverkauf kostet es ${b}.`, u: "€", un: "", what: "Der Preis", verb: "gesenkt", G: [200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900], xs: [10, 15, 20, 25, 30, 40] },
  { key: "sneaker", up: false, t: (a, b) => `Ein Paar Sneaker kostete ${a}. Jetzt kostet es ${b}.`, u: "€", un: "", what: "Der Preis", verb: "gesenkt", G: [60, 70, 80, 90, 100, 110, 120, 140, 160], xs: [10, 20, 25, 30, 40, 50] },
  { key: "monatskarte", up: true, t: (a, b) => `Eine Monatskarte kostete ${a}. Jetzt kostet sie ${b}.`, u: "€", un: "", what: "Der Preis", verb: "erhöht", G: [20, 25, 30, 35, 40, 45, 50, 60], xs: [5, 10, 15, 20] },
  { key: "verein", up: true, t: (a, b) => `Ein Ruderverein hatte ${a} Mitglieder. Ein Jahr später sind es ${b}.`, u: "", un: "Mitglieder", what: "Die Mitgliederzahl", aux: "ist", verb: "gestiegen", G: [80, 100, 120, 140, 150, 160, 180, 200, 240, 300], xs: [5, 10, 15, 20, 25] },
  { key: "dorf", up: false, t: (a, b) => `Ein Dorf hatte ${a} Einwohner. Heute sind es ${b}.`, u: "", un: "Einwohner", what: "Die Einwohnerzahl", aux: "ist", verb: "gesunken", G: [400, 500, 600, 700, 800, 900, 1000, 1200, 1500, 2000], xs: [5, 10, 15, 20] },
  { key: "miete", up: true, t: (a, b) => `Die Miete für einen Proberaum betrug ${a}. Jetzt beträgt sie ${b}.`, u: "€", un: "", what: "Die Miete", verb: "erhöht", G: [100, 150, 200, 250, 300, 350, 400, 500], xs: [5, 10, 15, 20, 25] },
];

export function umAuf(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const c = pick(rng, UMAUF_CTX);
    // x = 50 bei einer Senkung ergäbe zwei gleiche Optionen (100 % − 50 % = 50 %): ausgeschlossen
    const { G, x } = draw(() => ({ G: pick(rng, c.G), x: pick(rng, c.xs) }), (v) => isInt((v.G * v.x) / 100) && (c.up || v.x < 50));
    const W = (G * x) / 100;
    const nw = c.up ? G + W : G - W;
    const q = (v: number) => (c.u ? `${fmt(v)} ${c.u}` : fmt(v));
    const qu = (v: number) => (c.u ? `${fmt(v)} ${c.u}` : `${fmt(v)} ${c.un}`);
    const pNew = c.up ? 100 + x : 100 - x;
    // Rollen: 0 = von (alt), 1 = um (Änderung), 2 = auf (neu), 3 = falsche Richtung; je Feld neu gemischt
    const pctBase = [100, x, pNew, c.up ? 100 - x : 100 + x].map((v) => `${v} %`);
    const valBase = [G, W, nw, c.up ? G - W : G + W].map((v) => q(v));
    // Zeilen im Lösungsweg je Lücke (von, um, auf): Sätze mit Prozent und mit Werten
    const PCT_ROWS = [0, 2, 3];
    const VAL_ROWS = [0, 1, 0];
    const roleSel = (base: string[], role: number, rows: number[]) => {
      const isPct = rows === PCT_ROWS;
      const order = shuffle(rng, [0, 1, 2, 3]);
      const msg = (i: number) => {
        const r = order[i];
        if (r === 0) return "Das ist der alte Wert. Er gehört zu „von“.";
        if (r === 1) return "Das ist die Änderung. Sie gehört zu „um“.";
        if (r === 2) return "Das ist der neue Wert. Er gehört zu „auf“.";
        if (role === 0) return isPct ? "Der alte Wert ist immer 100 %. Er steht hinter „von“." : "Hinter „von“ steht die Zahl, die zuerst da war.";
        if (role === 1) return isPct ? "Hinter „um“ steht die Änderung in Prozent. Sie ist der Unterschied zu den 100 %." : "Hinter „um“ steht die Änderung. Sie ist der Unterschied zwischen alter und neuer Zahl.";
        return c.up ? "Der Wert ist gestiegen. Der neue Wert muss größer sein als der alte." : "Der Wert ist gesunken. Der neue Wert muss kleiner sein als der alte.";
      };
      return withRow(selM(order.map((r) => base[r]), order.indexOf(role), msg), rows[role]);
    };
    const worked: WorkedLine[] = [
      { title: "Gegeben und gesucht", text: "Der alte Wert ist der Grundwert G und entspricht 100 %. „von“ nennt den alten Wert, „um“ die Änderung und „auf“ den neuen Wert. Gesucht sind die Änderung in Prozent und der neue Prozentsatz.", calc: [`G = ${qu(G)}`, `neuer Wert = ${qu(nw)}`] },
      { title: "Änderung in Zahlen", text: "Die Änderung ist der Unterschied zwischen altem und neuem Wert. Sie ist der Prozentwert W.", calc: [c.up ? `${qu(nw)} − ${qu(G)} = ${qu(W)}` : `${qu(G)} − ${qu(nw)} = ${qu(W)}`] },
      { title: "Änderung in Prozent", text: "p ist die Änderung in Prozent. Teile die Änderung W durch den alten Wert G und rechne mal 100.", math: aligned(["p &= \\frac{W}{G} \\cdot 100", `&= \\frac{${tm(fmt(W))}\\,\\text{${c.u || c.un}}}{${tm(fmt(G))}\\,\\text{${c.u || c.un}}} \\cdot 100 = ${alsoPct(tm(nf(x)))}`]) },
      { title: "Neuer Prozentsatz", text: c.up ? "Bei einer Steigerung kommt die Änderung zu den 100 % dazu." : "Bei einer Senkung wird die Änderung von den 100 % abgezogen.", calc: [`100 % ${c.up ? "+" : "−"} ${x} % = ${pNew} %`] },
      { title: "Antwort", text: `${c.what} ${c.aux ?? "wurde"} von 100 % um ${x} % auf ${pNew} % ${c.verb}. In Zahlen: ${c.what} ${c.aux ?? "wurde"} von ${c.u ? q(G) : `${fmt(G)} ${UNDAT[c.un]}`} um ${qu(W)} auf ${qu(nw)} ${c.verb}.` },
    ];
    return {
      context: "um-auf: " + c.key,
      intro: [text(c.t(q(G), q(nw)))],
      steps: [{ ...step(
        "Vervollständige die beiden Sätze.",
        [
          text(`${c.what} ${c.aux ?? "wurde"} von `, roleSel(pctBase, 0, PCT_ROWS), " um ", roleSel(pctBase, 1, PCT_ROWS), " auf ", roleSel(pctBase, 2, PCT_ROWS), ` ${c.verb}.`),
          text(`${c.what} ${c.aux ?? "wurde"} von `, roleSel(valBase, 0, VAL_ROWS), " um ", roleSel(valBase, 1, VAL_ROWS), " auf ", roleSel(valBase, 2, VAL_ROWS), ` ${c.verb}.`),
        ],
        `Im Text stehen ${q(G)} und ${q(nw)}. Welcher Wert war zuerst da, welcher kam später?`,
        `Die Änderung ist ${q(W)}. Das sind ${x} % von ${q(G)}. Also von 100 % um ${x} % auf ${pNew} %.`,
        `Löse zuerst den Satz mit den Zahlen. Aus ${q(G)} und ${q(nw)} bekommst du die Prozente für den ersten Satz.`,
      ), worked }],
    };
  }
  const up = level === 2;
  const pool = up ? [2.9, 5, 8, 12, 15, 1.5, 3.2, 20, 25, 4.5, 0.8, 30, 50, 2.5, 6, 7.5] : [10, 15, 20, 25, 30, 35, 40, 45, 5, 12, 60, 8];
  // keine zwei Zeilen mit gespiegeltem Zahlenpaar (z. B. 60 % und 40 %): das Kind könnte abschreiben
  let xs = shuffle(rng, pool).slice(0, 3);
  while (xs.some((x, i) => xs.some((y, j) => i < j && Math.abs(x + y - 100) < 1e-9))) xs = shuffle(rng, pool).slice(0, 3);
  let firstGivenUm = false;
  const givenUms: boolean[] = [];
  const rows: Inline[][][] = xs.map((x, rowIdx) => {
    const auf = r6(up ? 100 + x : 100 - x);
    const givenUm = rng() < 0.5;
    givenUms.push(givenUm);
    if (rowIdx === 0) firstGivenUm = givenUm;
    const umCell: Inline[] = givenUm ? [pc(x)] : [pgap(x, [
      at(m(auf, "Das ist der neue Prozentsatz („auf“). Gefragt ist die Änderung („um“)."), rowIdx + 1),
      at(m(r6(up ? 100 - x : x + 100), up ? `Die Steigerung ist der Unterschied zwischen ${pc(auf)} und 100 %. Du hast in die falsche Richtung gerechnet.` : `Die Senkung ist der Unterschied zwischen 100 % und ${pc(auf)}. Du hast in die falsche Richtung gerechnet.`), rowIdx + 1),
    ])];
    const aufCell: Inline[] = givenUm ? [pgap(auf, [
      at(m(x, "Das ist die Änderung („um“). Gefragt ist der neue Prozentsatz („auf“)."), rowIdx + 1),
      at(m(r6(up ? 100 - x : 100 + x), up ? "Bei einer Steigerung sind es mehr als 100 %. Du hast abgezogen." : "Bei einer Senkung sind es weniger als 100 %. Du hast dazugerechnet."), rowIdx + 1),
    ])] : [pc(auf)];
    return [umCell, aufCell];
  });
  const dirW = up ? "Steigerung" : "Senkung";
  const worked: WorkedLine[] = [
    { title: "Gegeben und gesucht", text: `Der alte Wert ist der Grundwert und entspricht 100 %. „um“ ist die ${dirW}, „auf“ der neue Prozentsatz. ${up ? "Bei einer Steigerung kommt die Änderung zu den 100 % dazu." : "Bei einer Senkung wird die Änderung von den 100 % abgezogen."}` },
    ...xs.map((x, i): WorkedLine => {
      const auf = r6(up ? 100 + x : 100 - x);
      return givenUms[i]
        ? { title: `Tabellenzeile ${i + 1}`, text: `Gegeben ist die ${dirW} um ${pc(x)}. Gesucht ist der neue Prozentsatz.`, calc: [`100 % ${up ? "+" : "−"} ${pc(x)} = ${pc(auf)}`] }
        : { title: `Tabellenzeile ${i + 1}`, text: `Gegeben ist der neue Prozentsatz ${pc(auf)}. Gesucht ist die ${dirW}, also der Unterschied zu 100 %.`, calc: [up ? `${pc(auf)} − 100 % = ${pc(x)}` : `100 % − ${pc(auf)} = ${pc(x)}`] };
    }),
  ];
  const first = firstGivenUm ? `die ${dirW} um ${pc(xs[0])}` : `der neue Prozentsatz ${pc(r6(up ? 100 + xs[0] : 100 - xs[0]))}`;
  return {
    context: up ? "steigerung" : "senkung",
    steps: [{ ...step(
      "Fülle die Tabelle aus.",
      [{ t: "table", head: [[up ? "Steigerung um" : "Senkung um"], [up ? "Steigerung auf" : "Senkung auf"]], rows }],
      `Der alte Wert entspricht 100 %. In der ersten Zeile steht ${first}. Wie hängen „um“ und „auf“ bei einer ${dirW} zusammen?`,
      `Der alte Wert ist 100 %. Bei einer ${dirW} ${up ? "kommt die Änderung zu den 100 % dazu" : "wird die Änderung von den 100 % abgezogen"}. Aus dem neuen Prozentsatz findest du die Änderung als Unterschied zu 100 %.`,
      firstGivenUm
        ? (up ? `Bei einer Steigerung um ${pc(xs[0])} hängst du ${pc(xs[0])} an die 100 % an. Wie lang ist der Streifen dann?` : `Bei einer Senkung um ${pc(xs[0])} schneidest du ${pc(xs[0])} von den 100 % ab. Welcher Teil bleibt übrig?`)
        : (up ? `Die 100 % sind auf ${pc(r6(100 + xs[0]))} gewachsen. Wie viel wurde angehängt?` : `Von 100 % bleiben ${pc(r6(100 - xs[0]))} übrig. Wie viel wurde abgeschnitten?`),
    ), worked }],
  };
}

// pveraend-neuer-wert ---------------------------------------------------------

export const UP_ITEMS = [
  { key: "monatskarte", t: (G: string, p: string) => `Eine Schülermonatskarte kostet ${G}. Im neuen Jahr wird sie um ${p} teurer.`, q: "Wie viel kostet die Monatskarte jetzt?", min: 20, max: 60 },
  { key: "verein", t: (G: string, p: string) => `Der Jahresbeitrag im Schwimmverein beträgt ${G}. Er wird um ${p} erhöht.`, q: "Wie hoch ist der Beitrag jetzt?", min: 60, max: 300 },
  { key: "handy", t: (G: string, p: string) => `Ein Handyvertrag kostet ${G} im Monat. Der Preis steigt um ${p}.`, q: "Wie viel kostet der Vertrag jetzt im Monat?", min: 10, max: 40 },
  { key: "kino", t: (G: string, p: string) => `Eine Familienkarte fürs Kino kostet ${G}. Der Preis wird um ${p} erhöht.`, q: "Wie viel kostet die Familienkarte jetzt?", min: 20, max: 40 },
  { key: "freizeitpark", t: (G: string, p: string) => `Eine Jahreskarte für den Freizeitpark kostet ${G}. Sie wird um ${p} teurer.`, q: "Wie viel kostet die Jahreskarte jetzt?", min: 80, max: 200 },
];

export function neuerWert(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const vat = pick(rng, [19, 19, 7]);
    const it = vat === 19
      ? pick(rng, [{ n: "eine Kamera", a: 80, b: 400 }, { n: "einen Fahrradhelm", a: 30, b: 120 }, { n: "ein Paar Inliner", a: 50, b: 150 }, { n: "einen Kopfhörer", a: 20, b: 200 }, { n: "eine Spielekonsole", a: 250, b: 450 }, { n: "einen Rucksack", a: 25, b: 90 }])
      : pick(rng, [{ n: "ein Kochbuch", a: 12, b: 30 }, { n: "einen Jugendroman", a: 8, b: 18 }, { n: "einen Atlas", a: 15, b: 40 }, { n: "ein Lexikon", a: 20, b: 50 }, { n: "einen Korb Obst", a: 8, b: 25 }]);
    const item = it.n;
    // volle Euro: 1 % hat höchstens zwei Nachkommastellen, die Mehrwertsteuer ist ein genauer Cent-Betrag
    // Nettopreis 100 € ausgeschlossen: sonst ergäbe „19 € statt 19 %“ dieselbe Zahl
    const net = draw(() => randInt(rng, it.a, it.b - 1) * 100, (n) => n !== 10000);
    const tax = (net * vat) / 100;
    const gross = net + tax;
    const fac = vat === 19 ? "1,19" : "1,07";
    const worked1: WorkedLine[] = [
      { title: "Gegeben und gesucht", text: `Der Nettopreis ist der Grundwert G und entspricht 100 %. Die Mehrwertsteuer ist der Prozentwert W. Gesucht ist W in Euro. ${TWO}`, calc: [`G = ${eur(net)}`, `p % = ${vat} %`] },
      { title: "Weg 1: Dreisatz", text: `Rechne von 100 % auf 1 % und dann auf ${vat} %.`, show: [dsEuro(net, vat, tax)] },
      { title: "Weg 2: Formel", text: "Setze G und p in die Formel für den Prozentwert ein.", math: wFormula(net, vat, tax) },
      { title: "Antwort", text: `Die Mehrwertsteuer beträgt ${em(tax)}.` },
    ];
    const worked2: WorkedLine[] = [
      { title: "Gegeben und gesucht", text: `Der Bruttopreis ist der Nettopreis plus die Mehrwertsteuer. Gesucht ist der Bruttopreis. ${TWO}`, calc: [`Nettopreis = ${eur(net)}`, `Mehrwertsteuer = ${em(tax)}`] },
      { title: "Weg 1: Nettopreis plus Mehrwertsteuer", text: "Rechne Nettopreis und Mehrwertsteuer zusammen.", calc: [`${eur(net)} + ${em(tax)} = ${em(gross)}`] },
      { title: "Schneller: mit dem Faktor", text: `Das ist der zweite, schnellere Weg. Der Bruttopreis ist ${100 + vat} % vom Nettopreis. ${100 + vat} % von etwas berechnest du, indem du mit ${fac} malnimmst. Die Zahl ${fac} heißt Faktor.`, calc: [`100 % + ${vat} % = ${100 + vat} %`, `${100 + vat} % = ${100 + vat} : 100 = ${fac}`, `${eur(net)} · ${fac} = ${em(gross)}`] },
      { title: "Antwort", text: `Der Bruttopreis ist ${em(gross)}.` },
    ];
    return {
      context: "mwst: " + item,
      intro: [text(`Mia kauft ${item}. Der Nettopreis (Preis ohne Steuer) ist ${eur(net)}. Dazu kommen ${vat} % Mehrwertsteuer vom Nettopreis. Der Preis mit Steuer heißt Bruttopreis.`)],
      steps: [
        { ...step(
          "Wie viel Euro Mehrwertsteuer kommen dazu?",
          [text("Mehrwertsteuer: ", egap(tax, [
            at(mc(net, "Das ist der Nettopreis. Gesucht ist nur die Mehrwertsteuer."), 0),
            at(mc(gross, "Das ist der Bruttopreis. Gesucht ist nur die Mehrwertsteuer."), 0),
            at(mc(vat * 100, `Du hast ${vat} € genommen. Es sind ${vat} % vom Nettopreis.`), 1),
          ]))],
          `Auf den Nettopreis ${eur(net)} kommen ${vat} % Mehrwertsteuer. Wie viel Euro sind ${vat} % von ${eur(net)}?`,
          `${vat} % von ${eur(net)} entsprechen ${em(tax)} Mehrwertsteuer.`,
          `Schreibe G = ${eur(net)} und p % = ${vat} % auf. Wie kommst du von G zu ${vat} % davon?`,
        ), worked: worked1 },
        { ...step(
          "Wie hoch ist der Bruttopreis?",
          [text(`Nettopreis ${eur(net)} + Mehrwertsteuer ${em(tax)} = `, egap(gross, [
            at(mc(tax, "Das ist nur die Mehrwertsteuer. Der Bruttopreis ist der Nettopreis plus die Mehrwertsteuer."), 1),
            at(mc(net + vat * 100, `Du hast ${vat} € addiert. Es sind ${vat} % vom Nettopreis.`), 1),
            at(mc(net - tax, "Die Mehrwertsteuer kommt dazu. Der Preis wird größer."), 1),
          ]))],
          `Mia zahlt den Nettopreis ${eur(net)} und obendrauf die Mehrwertsteuer. Wie viel Euro zahlt sie insgesamt?`,
          `Der Bruttopreis ist ${em(gross)}.`,
          `Der Preis im Laden ist größer als ${eur(net)}. Um wie viel größer, steht in Schritt 1.`,
        ), worked: worked2 },
      ],
    };
  }
  const down = rng() < 0.6;
  if (level === 2) {
    if (rng() < 0.4) {
      const c = pick(rng, [
        { key: "werkstatt", t: "Die Rechnung der Fahrradwerkstatt beträgt" },
        { key: "waschmaschine", t: "Familie Yilmaz kauft eine Waschmaschine für" },
        { key: "klassenfahrt", t: "Die Rechnung der Jugendherberge für die Klassenfahrt beträgt" },
        { key: "heizung", t: "Die Rechnung für die Heizungswartung beträgt" },
      ]);
      const s = pick(rng, [2, 3]);
      const G = randInt(rng, 80, 1200) * 100;
      const off = (G * s) / 100;
      const sk = nf((100 - s) / 100);
      const worked: WorkedLine[] = [
        { title: "Gegeben und gesucht", text: `Skonto ist ein Preisnachlass für schnelles Bezahlen. Der Rechnungsbetrag ist der Grundwert G und entspricht 100 %. Gesucht ist der Zahlbetrag. ${TWO}`, calc: [`G = ${eur(G)}`, `p % = ${s} %`] },
        { title: "Weg 1: Dreisatz", text: `Das Skonto sind ${s} % vom Rechnungsbetrag. Rechne von 100 % auf 1 % und dann auf ${s} %.`, show: [dsEuro(G, s, off)] },
        { title: "Weg 2: Formel", text: "Setze G und p in die Formel für den Prozentwert ein. So bekommst du das Skonto.", math: wFormula(G, s, off) },
        { title: "Zahlbetrag", text: "Das Skonto wird vom Rechnungsbetrag abgezogen.", calc: [`${eur(G)} − ${em(off)} = ${em(G - off)}`] },
        { title: "Schneller: mit dem Faktor", text: `Der Zahlbetrag ist ${100 - s} % vom Rechnungsbetrag. ${100 - s} % von etwas berechnest du, indem du mit ${sk} malnimmst. Die Zahl ${sk} heißt Faktor.`, calc: [`100 % − ${s} % = ${100 - s} %`, `${100 - s} % = ${100 - s} : 100 = ${sk}`, `${eur(G)} · ${sk} = ${em(G - off)}`] },
        { title: "Antwort", text: `Man muss ${em(G - off)} überweisen.` },
      ];
      return {
        context: "skonto: " + c.key,
        intro: [text(`${c.t} ${eur(G)}. Wer innerhalb von 10 Tagen bezahlt, darf ${s} % Skonto abziehen.`)],
        steps: [{ ...step(
          "Wie viel muss man bei Zahlung mit Skonto überweisen?",
          [text("Zahlbetrag: ", egap(G - off, [at(mc(off, "Das ist das Skonto selbst. Zieh es vom Rechnungsbetrag ab."), 3), at(mc(G - s * 100, `Du hast ${s} € abgezogen. Es sind ${s} % vom Rechnungsbetrag.`), 1), at(mc(G + off, "Beim Skonto wird der Betrag kleiner."), 3)]))],
          `Der Rechnungsbetrag ${eur(G)} ist G und entspricht 100 %. Wie viel Euro sind ${s} % davon?`,
          `${s} % von ${eur(G)} entsprechen ${em(off)} Skonto. Der Zahlbetrag ist ${em(G - off)}.`,
          `Ist der Zahlbetrag größer oder kleiner als ${eur(G)}? Was machst du dann mit dem Skonto?`,
        ), worked }],
      };
    }
  }
  const ps = level === 1 ? (down ? [10, 20, 25, 30] : [10, 20, 50, 25]) : [15, 30, 35, 12, 8, 40, 5, 45];
  const p = pick(rng, ps);
  const it = pick(rng, SALE_ITEMS);
  const up = pick(rng, UP_ITEMS);
  const [lo, hi] = down ? [it.min, it.max] : [up.min, up.max];
  const G = level === 1
    ? draw(() => randInt(rng, Math.ceil(lo / 10), Math.floor(hi / 10)) * 1000, (g) => g !== 10000 && g !== p * 100 && isInt((g * p) / 100))
    : draw(() => randInt(rng, lo, hi) * 100 + pick(rng, [0, 90, 50, 95, 99, 40]), (g) => g % 100 === 0 && isInt((g * p) / 100));
  const W = (G * p) / 100;
  const nw = down ? G - W : G + W;
  const f = down ? 100 - p : 100 + p;
  const intro = down ? `${it.name} kostet ${eur(G)}. Im Schlussverkauf gibt es ${p} % Rabatt.` : up.t(eur(G), `${p} %`);
  const nwMist = [mc(W, `Das ist die Änderung. ${down ? "Zieh sie vom alten Preis ab." : "Addiere sie zum alten Preis."}`), mc(down ? G + W : G - W, down ? "Beim Rabatt wird der Preis kleiner." : "Bei einer Erhöhung wird der Preis größer."), mc(down ? G - p * 100 : G + p * 100, `Du hast ${p} € ${down ? "abgezogen" : "addiert"}. Es sind aber ${p} % vom Preis.`)];
  const fText = `${Math.floor(f / 100)},${String(f % 100).padStart(2, "0")}`.replace(/,?0+$/, "") || "0";
  const expl = `${p} % von ${eur(G)} entsprechen ${em(W)}. Der neue Preis ist ${em(nw)}.`;
  const factorLine: WorkedLine = {
    title: "Schneller: mit dem Faktor",
    text: down
      ? `Nach dem Rabatt ist der neue Preis ${f} % vom alten Preis. ${f} % von etwas berechnest du, indem du mit ${fText} malnimmst. Die Zahl ${fText} heißt Faktor.`
      : `Nach der Erhöhung ist der neue Preis ${f} % vom alten Preis. ${f} % von etwas berechnest du, indem du mit ${fText} malnimmst. Die Zahl ${fText} heißt Faktor.`,
    calc: [`100 % ${down ? "−" : "+"} ${p} % = ${f} %`, `${f} % = ${f} : 100 = ${fText}`, `${eur(G)} · ${fText} = ${em(nw)}`],
  };
  const answerLine: WorkedLine = { title: "Antwort", text: `Der neue Preis ist ${em(nw)}.` };
  const newPriceLine: WorkedLine = {
    title: "Neuer Preis",
    text: down ? "Beim Rabatt wird die Änderung vom alten Preis abgezogen." : "Bei einer Erhöhung wird die Änderung zum alten Preis addiert.",
    calc: [`${eur(G)} ${down ? "−" : "+"} ${em(W)} = ${em(nw)}`],
  };
  if (level === 1) {
    const worked1: WorkedLine[] = [
      { title: "Gegeben und gesucht", text: `Der alte Preis ist der Grundwert G und entspricht 100 %. Gesucht ist die Änderung W in Euro, hier ${down ? "der Rabatt" : "die Erhöhung"}. ${TWO}`, calc: [`G = ${eur(G)}`, `p % = ${pc(p)}`] },
      { title: "Weg 1: Dreisatz", text: `Rechne von 100 % auf 1 % und dann auf ${pc(p)}.`, show: [dsEuro(G, p, W)] },
      { title: "Weg 2: Formel", text: "Setze G und p in die Formel für den Prozentwert ein.", math: wFormula(G, p, W) },
      { title: "Antwort", text: down ? `Der Preis wird um ${em(W)} gesenkt.` : `Der Preis steigt um ${em(W)}.` },
    ];
    const worked2: WorkedLine[] = [
      { title: "Gegeben und gesucht", text: `Du kennst den alten Preis G und die Änderung W. Gesucht ist der neue Preis. ${TWO}`, calc: [`G = ${eur(G)}`, `W = ${em(W)}`] },
      newPriceLine,
      factorLine,
      answerLine,
    ];
    return {
      context: (down ? "rabatt: " + it.key : "erhoehung: " + up.key),
      intro: [text(intro)],
      steps: [
        { ...step(down ? "Um wie viel Euro wird der Preis gesenkt?" : "Um wie viel Euro steigt der Preis?", [text("Änderung: ", egap(W, [at(mc(G, "Das ist der alte Preis. Gefragt ist nur die Änderung in Euro."), 0), at(mc(p * 100, `${p} % sind nicht ${p} €.`), 1)]))], `Der alte Preis ${eur(G)} ist G und entspricht 100 %. Wie viel Euro sind ${pc(p)} davon?`, `${p} % von ${eur(G)} entsprechen ${em(W)}. Das ist ${down ? "der Rabatt" : "die Erhöhung"}.`, `Schreibe G = ${eur(G)} und p % = ${pc(p)} auf. Wie kommst du von G zu ${pc(p)} davon?`), worked: worked1 },
        { ...step(down ? `Wie viel kostet ${it.nom} jetzt?` : up.q, [text("neuer Preis: ", egap(nw, nwMist.map((x) => at(x, 1)))), { t: "strip", labels: down ? [`neuer Preis (${100 - p} %)`, `Rabatt (${p} %)`] : [`alter Preis (100 %)`, `Erhöhung (${p} %)`], values: down ? [100 - p, p] : [100, p], colors: ["green", "coral"], showValues: false, scale: true, scaleMax: down ? 100 : 100 + p }], `Der alte Preis ist ${eur(G)}, die Änderung ${eur(W)}. Wie wirkt sie auf den Preis?`, expl, `Der neue Preis ist ${down ? "kleiner" : "größer"} als ${eur(G)}. Was musst du mit ${eur(W)} machen, damit das stimmt?`), worked: worked2 },
      ],
    };
  }
  const worked: WorkedLine[] = [
    { title: "Gegeben und gesucht", text: `Der alte Preis ist der Grundwert G und entspricht 100 %. Gesucht ist der neue Preis. ${TWO}`, calc: [`G = ${eur(G)}`, `p % = ${pc(p)}`] },
    { title: "Weg 1: Dreisatz", text: `Rechne zuerst den Betrag W der Änderung aus. Gehe von 100 % auf 1 % und dann auf ${pc(p)}.`, show: [dsEuro(G, p, W)] },
    { title: "Weg 2: Formel", text: "Setze G und p in die Formel für den Prozentwert ein. So bekommst du die Änderung W.", math: wFormula(G, p, W) },
    newPriceLine,
    factorLine,
    answerLine,
  ];
  return {
    context: (down ? "rabatt: " + it.key : "erhoehung: " + up.key),
    intro: [text(intro)],
    steps: [{ ...step(down ? `Wie viel kostet ${it.nom} jetzt?` : up.q, [text("neuer Preis: ", egap(nw, nwMist.map((x, i) => at(x, i === 2 ? 1 : 3))))], `Der alte Preis ${eur(G)} ist G und entspricht 100 %. Wie viel Euro sind ${pc(p)} davon?`, expl, `Ist der neue Preis größer oder kleiner als ${eur(G)}? Was machst du dann mit den ${p} %?`), worked }],
  };
}

// pveraend-prozentsatz --------------------------------------------------------

export interface ChCtx { key: string; u: "€" | ""; un: string; one?: string; dat?: string; t: (a: string, b: string, first: "alt" | "neu") => string; what: string; G: [number, number, number]; upOnly?: boolean; pMax: number }

export const CH_CTX: ChCtx[] = [
  { key: "fahrschein", u: "€", un: "", t: (a, b, f) => (f === "alt" ? `Ein Busfahrschein kostete ${a}. Jetzt kostet er ${b}.` : `Ein Busfahrschein kostet jetzt ${b}. Vorher kostete er ${a}.`), what: "der Preis", G: [120, 400, 10], upOnly: true, pMax: 30 },
  { key: "eis", u: "€", un: "", t: (a, b, f) => (f === "alt" ? `Eine Kugel Eis kostete letzten Sommer ${a}, in diesem Sommer ${b}.` : `Eine Kugel Eis kostet in diesem Sommer ${b}, letzten Sommer waren es ${a}.`), what: "der Preis", G: [100, 200, 10], upOnly: true, pMax: 30 },
  { key: "verein", u: "", un: "Mitglieder", one: "Mitglied", dat: "Mitgliedern", t: (a, b, f) => (f === "alt" ? `Ein Gartenverein hatte ${a} Mitglieder. Jetzt sind es ${b}.` : `Ein Gartenverein hat jetzt ${b} Mitglieder. Vor einem Jahr waren es ${a}.`), what: "die Mitgliederzahl", G: [80, 400, 4], pMax: 50 },
  { key: "freibad", u: "", un: "Gäste", one: "Gast", dat: "Gästen", t: (a, b, f) => (f === "alt" ? `Im Juni kamen ${a} Gäste ins Freibad, im Juli ${b}.` : `Im Juli kamen ${b} Gäste ins Freibad, im Juni waren es ${a}.`), what: "die Gästezahl", G: [2000, 9000, 100], pMax: 60 },
  { key: "taschengeld", u: "€", un: "", t: (a, b, f) => (f === "alt" ? `Paul bekam ${a} Taschengeld im Monat. Jetzt bekommt er ${b}.` : `Paul bekommt jetzt ${b} Taschengeld im Monat. Vorher waren es ${a}.`), what: "das Taschengeld", G: [1000, 4000, 100], upOnly: true, pMax: 50 },
  { key: "schule", u: "", un: "Schülerinnen und Schüler", one: "Schülerin oder Schüler", dat: "Schülerinnen und Schülern", t: (a, b, f) => (f === "alt" ? `Eine Schule hatte ${a} Schülerinnen und Schüler. Im neuen Schuljahr sind es ${b}.` : `Eine Schule hat im neuen Schuljahr ${b} Schülerinnen und Schüler, im letzten Jahr waren es ${a}.`), what: "die Schülerzahl", G: [400, 1200, 20], pMax: 20 },
];

export function veraendProzentsatz(level: Level, rng: Rng): Draft {
  const c = pick(rng, CH_CTX);
  const up = c.upOnly || rng() < 0.55;
  const pMaxHere = up ? c.pMax : Math.min(c.pMax, c.key === "freibad" ? 20 : c.pMax);
  let G: number;
  let nw: number;
  let p: number;
  if (level === 3) {
    ({ G, nw } = draw(() => {
      const g = c.G[0] + c.G[2] * randInt(rng, 0, Math.floor((c.G[1] - c.G[0]) / c.G[2]));
      const d0 = randInt(rng, Math.max(1, Math.round(g * 0.03)), Math.round((g * pMaxHere) / 100));
      const d = c.u === "€" ? Math.max(10, Math.round(d0 / 10) * 10) : d0;
      return { G: g, nw: up ? g + d : g - d };
    }, (x) => x.G !== 100 && !maxDec((Math.abs(x.nw - x.G) * 100) / x.G, 1) && (Math.abs(x.nw - x.G) * 100) / x.G <= pMaxHere + 1e-9));
    p = Math.abs(nw - G) * 100 / G;
  } else {
    const ps = (level === 1 ? [5, 10, 20, 25, 50] : [4, 6, 8, 12, 15, 30, 40, 60, 75, 35, 2]).filter((x) => x <= pMaxHere);
    ({ G, p } = draw(() => ({ G: c.G[0] + c.G[2] * randInt(rng, 0, Math.floor((c.G[1] - c.G[0]) / c.G[2])), p: pick(rng, ps) }), (x) => isInt((x.G * x.p) / 100) && (level === 2 || x.G % 10 === 0) && (c.u !== "€" || ((x.G * x.p) / 100) % 5 === 0) && (level !== 1 || c.u !== "€" || x.G % 100 === 0) && x.G !== 100 && (level !== 1 || isInt(r6(10000 / (c.u === "€" ? x.G / 100 : x.G))))));
    nw = up ? G + (G * p) / 100 : G - (G * p) / 100;
  }
  const d = Math.abs(nw - G);
  const q = (v: number) => (c.u === "€" ? eur(v) : fmt(v));
  const first = level === 1 ? "alt" : pick(rng, ["alt", "neu"] as const);
  const shown = level === 3 ? roundTo(p, 1) : r6(p);
  const wrongBase = r6((d * 100) / nw);
  const newPct = pc(r6((nw * 100) / G));
  const NEWMSG = level === 3 ? "Das ist der neue Prozentsatz, nicht die Änderung." : `Das ist der neue Prozentsatz ${newPct}. Gefragt ist die Änderung.`;
  const mist: Mistake[] = [
    ...(level === 3 ? [at(m(Math.round(p), "Du hast auf ganze Zahlen gerundet. Runde auf Zehntel, also eine Stelle hinter dem Komma."), 4), at(m(r6(Math.floor(p * 10) / 10), "Beim Runden auf Zehntel schaust du auf die Hundertstel. Ab 5 wird aufgerundet."), 4), { value: r6(p), message: "Richtig gerechnet. Runde noch auf Zehntel.", remark: true, row: 4 }, { value: roundTo(p, 2), message: "Richtig gerechnet. Runde noch auf Zehntel.", remark: true, row: 4 }] : []),
    ...mr(wrongBase, "Du hast den neuen Wert als Grundwert genommen. Grundwert ist der alte Wert vor der Änderung.").map((x) => at(x, 0)),
    at(m(r6((nw * 100) / G), NEWMSG), 1),
    at(m(level === 3 ? roundTo((nw * 100) / G, 1) : r6((nw * 100) / G), NEWMSG), 1),
    at(m(c.u === "€" ? d / 100 : d, c.u === "€" ? "Das ist die Änderung in Euro. Wie viel Prozent vom alten Preis ist das?" : "Das ist die Änderung als Anzahl. Wie viel Prozent vom alten Wert ist das?"), 1),
  ];
  const vStr = up ? "gestiegen" : "gesunken";
  const approx = level === 3;
  const qu = (v: number) => (c.u === "€" ? eur(v) : `${fmt(v)} ${c.un}`);
  const qt = (v: number) => (c.u === "€" ? tm(eur(v).replace(/\s€$/, "")) + "\\,\\text{€}" : tm(fmt(v)) + `\\,\\text{${c.un}}`);
  const hi = Math.max(G, nw);
  const lo = Math.min(G, nw);
  // Dreisatz Wert | Prozent (Prozent stehen rechts, weil gesucht)
  const gv = c.u === "€" ? G / 100 : G;
  const dw = c.u === "€" ? d / 100 : d;
  const cell = (v: number) => (c.u === "€" ? em(Math.round(v * 100)) : `${nf(v)} ${c.un}`);
  const qd = (v: number) => (c.u === "€" ? eur(v) : `${fmt(v)} ${c.dat}`);
  const one = r6(100 / gv);
  const p3 = nf(roundTo(p, 3));
  const ds = dreisatz(["Wert", "Prozent"], [
    { left: [cell(gv)], right: ["100 %"] },
    { left: [c.u === "€" ? "1 €" : `1 ${c.one}`], right: [isInt(one * 1000) ? `${nf(one)} %` : `100 % : ${nf(gv)}`], op: [`: ${nf(gv)}`] },
    { left: [cell(dw)], right: [approx ? `${p3} %` : pc(p)], op: [`· ${nf(dw)}`] },
  ]);
  const d2 = Math.floor(r6(p * 100)) % 10;
  const worked: WorkedLine[] = [
    { title: "Gegeben und gesucht", text: `Der alte Wert ist der Grundwert G und entspricht 100 %. Die Änderung W ist der Unterschied zum neuen Wert. Gesucht ist p %. ${TWO}`, calc: [`G = ${qu(G)}`, `W = ${qu(hi)} − ${qu(lo)} = ${qu(d)}`] },
    { title: "Weg 1: Dreisatz", text: "Rechne von G auf 1 und dann auf die Änderung W. Auf der Prozentseite machst du dieselben Schritte.", show: [ds] },
    { title: "Rechnung zum Dreisatz", text: "Das ist der Weg durch die Tabelle in einer Zeile.", calc: [`100 % : ${nf(gv)} · ${nf(dw)} ${approx ? "≈" : "="} ${approx ? p3 + " %" : pc(p)}`] },
    { title: "Weg 2: Formel", text: "Setze W und G in die Formel für den Prozentsatz ein.", math: aligned(["p &= \\frac{W}{G} \\cdot 100", `&= \\frac{${qt(d)}}{${qt(G)}} \\cdot 100 ${approx ? "\\approx" : "="} ${alsoPct(tm(approx ? p3 : nf(p)))}`]) },
    ...(approx ? [{ title: "Auf Zehntel runden", text: `Die zweite Stelle hinter dem Komma ist eine ${d2}. ${d2 >= 5 ? "Ab 5 wird aufgerundet." : "Bei 0 bis 4 wird abgerundet."}`, calc: [`${p3} % ≈ ${pc(shown)}`] }] : []),
    { title: "Antwort", text: `${capitalize(c.what)} ist um ${approx ? "etwa " : ""}${pc(shown)} ${vStr}.` },
  ];
  return {
    context: "aenderung: " + c.key,
    intro: [text(c.t(q(G), q(nw), first))],
    steps: [{ ...step(
      `Um wie viel Prozent ist ${c.what} ${vStr}?${level === 3 ? " Runde auf Zehntel." : ""}`,
      [text(`${capitalize(c.what)} ist um `, level === 3 ? "etwa " : "", pgap(shown, mist), ` ${vStr}.`)],
      `Der alte Wert ${qu(G)} ist G und entspricht 100 %. Um wie viel hat er sich verändert?`,
      `Die Änderung ist ${qu(d)}. Das sind ${approx ? "etwa " : ""}${pc(shown)} von ${qd(G)}.`,
      `Die Änderung ${qu(d)} ist W, der alte Wert ${qu(G)} ist G. Wie bekommst du daraus p %?`,
    ), worked }],
  };
}


// pveraend-ursprungswert ------------------------------------------------------

export function ursprungswert(level: Level, rng: Rng): Draft {
  if (level === 3) {
    if (rng() < 0.6) {
      const vat = pick(rng, [19, 19, 7]);
      const item = vat === 19 ? pick(rng, ["ein Tablet", "eine Gitarre", "ein Fahrradhelm", "ein Smartwatch-Armband", "ein Schreibtischstuhl"]) : pick(rng, ["ein Buch", "ein Sack Kartoffeln", "eine Zeitschrift im Jahresabo", "ein Kinderbuch"]);
      const net = draw(() => randInt(rng, vat === 19 ? 20 : 5, vat === 19 ? 400 : 60) * 100, (n) => n !== 10000);
      const gross = (net * (100 + vat)) / 100;
      const f = 100 + vat;
      const worked: WorkedLine[] = [
        { title: "Gegeben und gesucht", text: `Zum Nettopreis kommen ${vat} % dazu. Der Nettopreis ist der Grundwert G und entspricht 100 %. Der Bruttopreis ist der Prozentwert W und entspricht ${f} %. Gesucht ist G. ${TWO}`, calc: [`100 % + ${vat} % = ${f} %`, `${f} % ≙ ${eur(gross)}`] },
        { title: "Weg 1: Dreisatz", text: `Rechne von ${f} % auf 1 % und dann auf 100 %.`, show: [dreisatz(["Prozent", "Wert"], [
          { left: [`${f} %`], right: [eur(gross)] },
          { left: ["1 %"], right: [em(gross / f)], op: [`: ${f}`] },
          { left: ["100 %"], right: [eur(net)], op: ["· 100"] },
        ])] },
        { title: "Weg 2: Formel", text: `Setze W und p in die Formel für den Grundwert ein. p ist die Zahl vor dem Prozentzeichen, hier ${f}.`, math: aligned(["G &= \\frac{W \\cdot 100}{p}", `&= \\frac{${tE(gross)} \\cdot 100}{${f}} = ${tE(net)}`]) },
        { title: "Antwort", text: `Der Nettopreis ist ${eur(net)}.` },
      ];
      const MSG = `Du hast ${vat} % vom Bruttopreis abgezogen. Die ${vat} % wurden zum Nettopreis dazugerechnet, der Bruttopreis entspricht ${f} %.`;
      return {
        context: "netto: " + vat,
        intro: [text(`Im Laden kostet ${item} ${eur(gross)}. Das ist der Bruttopreis, er enthält ${vat} % Mehrwertsteuer.`)],
        steps: [{ ...step(
          "Wie hoch ist der Preis ohne Mehrwertsteuer (Nettopreis)?",
          [text("Nettopreis: ", egap(net, [
            at(mc(roundDiv(gross * (100 - vat), 100), MSG), 0),
            at(mc(Math.floor((gross * (100 - vat)) / 100), MSG), 0),
            at(mc(gross - vat * 100, `Du hast ${vat} € abgezogen. Es sind ${vat} % vom Nettopreis.`), 1),
            at(mc(roundDiv(gross * vat, 100 + vat), "Das ist die Mehrwertsteuer. Gesucht ist der Preis ohne sie."), 1),
          ]))],
          `Der Nettopreis ist G und entspricht 100 %. Zu wie viel Prozent gehört der Bruttopreis ${eur(gross)}?`,
          `${f} % entsprechen ${eur(gross)}. 1 % sind ${em(gross / f)}, 100 % sind ${eur(net)}.`,
          `Zum Bruttopreis ${eur(gross)} gehören ${f} %. Wie kommst du von dort auf 100 %?`,
        ), worked }],
      };
    }
    const c = pick(rng, [
      { key: "einwohner", un: "Einwohner", t: (p: string, n: string) => `Die Einwohnerzahl einer Stadt ist um ${p} auf ${n} gestiegen.`, q: "Wie viele Einwohner hatte die Stadt vorher?", a: "Vorher: ", ans: (g: string) => `Die Stadt hatte vorher ${g} Einwohner.` },
      { key: "besucher", un: "Besucher", t: (p: string, n: string) => `Die Zahl der Besucher im Zoo ist um ${p} auf ${n} gestiegen.`, q: "Wie viele Besucher waren es vorher?", a: "Vorher: ", ans: (g: string) => `Es waren vorher ${g} Besucher.` },
      { key: "mitglieder", un: "Mitglieder", t: (p: string, n: string) => `Die Mitgliederzahl eines Sportvereins ist um ${p} auf ${n} gestiegen.`, q: "Wie viele Mitglieder waren es vorher?", a: "Vorher: ", ans: (g: string) => `Der Verein hatte vorher ${g} Mitglieder.` },
    ]);
    const pt = pick(rng, [24, 16, 32, 48, 8, 12, 25, 36, 64]); // Zehntel-Prozent
    const { G } = draw(() => ({ G: randInt(rng, 4, 400) * 125 }), (x) => isInt((x.G * (1000 + pt)) / 1000) && x.G >= 1000 && x.G % 100 === 0);
    const nw = (G * (1000 + pt)) / 1000;
    const p = pt / 10;
    const fs = nf(100 + p);
    const u = (v: number | string) => `${typeof v === "number" ? fmt(v) : v} ${c.un}`;
    const worked: WorkedLine[] = [
      { title: "Gegeben und gesucht", text: `Der alte Wert ist der Grundwert G und entspricht 100 %. Der neue Wert ist der Prozentwert W. Er entspricht 100 % plus ${pc(p)}. Gesucht ist G. ${TWO}`, calc: [`100 % + ${pc(p)} = ${fs} %`, `${fs} % ≙ ${u(nw)}`] },
      { title: "Weg 1: Dreisatz", text: `Rechne von ${fs} % auf 1 % und dann auf 100 %. Beim Teilen durch ${fs} hilft es, beide Zahlen mal 10 zu nehmen.`, show: [dreisatz(["Prozent", "Wert"], [
        { left: [`${fs} %`], right: [u(nw)] },
        { left: ["1 %"], right: [u(nf(G / 100))], op: [`: ${fs}`] },
        { left: ["100 %"], right: [u(G)], op: ["· 100"] },
      ])] },
      { title: "Teilen durch eine Kommazahl", text: `Nimm beide Zahlen mal 10, dann teilst du durch ${fmt(1000 + pt)}.`, calc: [`${u(nw)} : ${fs} = ${u(nw * 10)} : ${fmt(1000 + pt)} = ${u(nf(G / 100))}`] },
      { title: "Weg 2: Formel", text: `Setze W und p in die Formel für den Grundwert ein. p ist die Zahl vor dem Prozentzeichen, hier ${fs}.`, math: aligned(["G &= \\frac{W \\cdot 100}{p}", `&= \\frac{${tm(fmt(nw))}\\,\\text{${c.un}} \\cdot 100}{${tm(fs)}} = ${tm(fmt(G))}\\,\\text{${c.un}}`]) },
      { title: "Antwort", text: c.ans(fmt(G)) },
    ];
    return {
      context: "steigerung: " + c.key,
      intro: [text(c.t(pc(p), fmt(nw)))],
      steps: [{ ...step(
        `${c.q}`,
        [text(c.a, ngap(G, undefined, [at(m(Math.round(nw - (nw * p) / 100), `Du hast ${pc(p)} vom neuen Wert abgezogen. Die ${pc(p)} beziehen sich aber auf den alten Wert. Der neue Wert ${fmt(nw)} entspricht ${fs} %.`), 0), at(m(Math.round(nw / p), `Du hast durch ${nf(p)} geteilt. Teile durch den Prozentsatz, der zum neuen Wert gehört, also durch ${fs}.`), 1)], 6))],
        `Der alte Wert ist G und entspricht 100 %. Wie viel Prozent vom alten Wert ist der neue Wert ${fmt(nw)}?`,
        `${fs} % entsprechen ${u(nw)}. 1 % entspricht ${u(nf(G / 100))}, 100 % entsprechen ${u(G)}.`,
        `${fmt(nw)} ${c.un} gehören zu 100 % plus ${pc(p)}. Wie viel Prozent sind das zusammen, und wie kommst du von dort auf 100 %?`,
      ), worked }],
    };
  }
  const it = pick(rng, SALE_ITEMS);
  if (level === 1) {
    const keep = pick(rng, [50, 80, 90, 60, 40, 70]);
    const G = draw(() => randInt(rng, it.min, it.max) * 100, (g) => g % 1000 === 0 || isInt((g * keep) / 100 / (keep / 10)));
    const nw = (G * keep) / 100;
    const ten = nw / (keep / 10);
    return {
      context: "auf: " + it.key,
      intro: [text(`${it.name} wurde im Schlussverkauf auf ${keep} % des alten Preises gesenkt. Jetzt kostet ${it.pr} ${eur(nw)}.`)],
      steps: [
        { ...step("Wie viel Euro sind 10 % des alten Preises?", [text(`${keep} % ≙ ${eur(nw)}`), text("10 % ≙ ", egap(ten, [at(mc(nw / 10, `${eur(nw)} sind nicht 100 %, sondern ${keep} %. Teile durch ${keep / 10}.`), 1)]))], `Der neue Preis ${eur(nw)} gehört zu ${keep} %. Aus wie vielen Teilen zu je 10 % besteht das?`, `${keep} % entsprechen ${keep / 10} Teilen zu je 10 %. Ein Teil entspricht ${em(ten)}.`, `Es sind ${keep / 10} Teile zu je 10 %. Wie bekommst du aus ${eur(nw)} einen Teil?`), worked: [
          { title: "Gegeben und gesucht", text: `Der neue Preis gehört zu ${keep} %. Gesucht sind 10 % vom alten Preis.`, calc: [`${keep} % ≙ ${eur(nw)}`] },
          { title: "Dreisatz", text: `${keep} % sind ${keep / 10} Teile zu je 10 %. Teile den neuen Preis durch ${keep / 10}.`, show: [dreisatz(["Prozent", "Wert"], [{ left: [`${keep} %`], right: [eur(nw)] }, { left: ["10 %"], right: [eur(ten)], op: [`: ${keep / 10}`] }])] },
          { title: "Antwort", text: `10 % vom alten Preis sind ${em(ten)}.` },
        ] },
        { ...step(`Wie viel hat ${it.nom} vorher gekostet?`, [text(`10 % ≙ ${eur(ten)}`), text("100 % ≙ ", egap(G, [at(mc(ten * 100, "Von 10 % auf 100 % sind es 10 Teile, nicht 100."), 1), at(mc(ten + 1000, "Du hast addiert. Von 10 % auf 100 % musst du mal 10 rechnen."), 1)]))], `${eur(ten)} sind 10 %. Wie viele solche Teile ergeben 100 %?`, `10 % entsprechen ${eur(ten)}. 100 % entsprechen ${em(G)}.`, "Du suchst den alten Preis, also 100 %. Wie rechnest du von einem Teil auf mehrere gleiche Teile?"), worked: [
          { title: "Gegeben und gesucht", text: "Der alte Preis ist der Grundwert G und entspricht 100 %. Du kennst 10 % davon.", calc: [`10 % ≙ ${eur(ten)}`] },
          { title: "Dreisatz", text: "100 % sind zehnmal so viel wie 10 %.", show: [dreisatz(["Prozent", "Wert"], [{ left: ["10 %"], right: [eur(ten)] }, { left: ["100 %"], right: [eur(G)], op: ["· 10"] }])] },
          { title: "Antwort", text: `Der alte Preis war ${em(G)}.` },
        ] },
      ],
    };
  }
  const down = rng() < 0.75;
  const p = pick(rng, down ? [10, 20, 25, 30, 35, 40, 15] : [10, 20, 25, 5, 15]);
  const f = down ? 100 - p : 100 + p;
  const G = draw(() => randInt(rng, it.min, it.max) * 100 + pick(rng, [0, 0, 50, 90]), (g) => g % 100 === 0 && isInt((g * f) / 100));
  const nw = (G * f) / 100;
  const intro = down ? `${it.name} wurde um ${p} % reduziert und kostet jetzt ${eur(nw)}.` : `Der Hersteller hat den Preis um ${p} % erhöht. ${it.name} kostet jetzt ${eur(nw)}.`;
  const worked: WorkedLine[] = [
    { title: "Gegeben und gesucht", text: `Der alte Preis ist der Grundwert G und entspricht 100 %. Der neue Preis ist der Prozentwert W. ${down ? "Nach einer Senkung" : "Nach einer Erhöhung"} um ${p} % entspricht er ${f} %. Gesucht ist G. ${TWO}`, calc: [`100 % ${down ? "−" : "+"} ${p} % = ${f} %`, `${f} % ≙ ${eur(nw)}`] },
    { title: "Weg 1: Dreisatz", text: `Rechne von ${f} % auf 1 % und dann auf 100 %.`, show: [dreisatz(["Prozent", "Wert"], [
      { left: [`${f} %`], right: [eur(nw)] },
      { left: ["1 %"], right: [em(nw / f)], op: [`: ${f}`] },
      { left: ["100 %"], right: [eur(G)], op: ["· 100"] },
    ])] },
    { title: "Weg 2: Formel", text: `Setze W und p in die Formel für den Grundwert ein. p ist die Zahl vor dem Prozentzeichen, hier ${f}.`, math: aligned(["G &= \\frac{W \\cdot 100}{p}", `&= \\frac{${tE(nw)} \\cdot 100}{${f}} = ${tE(G)}`]) },
    { title: "Antwort", text: `Der alte Preis war ${em(G)}.` },
  ];
  return {
    context: (down ? "um-gesenkt: " : "um-erhoeht: ") + it.key,
    intro: [text(intro)],
    steps: [{ ...step(
      "Berechne den ursprünglichen Preis.",
      [
        text("Der neue Preis entspricht ", pgap(f, [at(m(p, `Das ist die Änderung. Der neue Preis ist ${down ? "100 % − " : "100 % + "}${p} %.`), 0)]), " des alten Preises."),
        text("Alter Preis: ", egap(G, [at(mc(roundDiv(nw * (down ? 100 + p : 100 - p), 100), `Du hast ${p} % vom neuen Preis ${down ? "addiert" : "abgezogen"}. Die ${p} % beziehen sich aber auf den alten Preis.`), 1), at(mc(Math.round((nw * 100) / p), "Du hast den neuen Preis durch die Änderung in Prozent geteilt. Teile durch den Prozentsatz, der zum neuen Preis gehört."), 1)])),
      ],
      `Der alte Preis ist 100 %. Was passiert mit den ${p} %, wenn der Preis ${down ? "sinkt" : "steigt"}?`,
      `${f} % entsprechen ${eur(nw)}. 1 % sind ${em(nw / f)}, 100 % sind ${eur(G)}.`,
      `Der neue Preis ${eur(nw)} gehört zum Prozentsatz aus der ersten Zeile. Wie kommst du von dort auf 100 %?`,
    ), worked }],
  };
}

// pveraend-nacheinander -------------------------------------------------------

const CHAIN_CTX = [
  { key: "konsole", t: (G: string) => `Eine Spielekonsole kostet ${G}.`, G: [200, 250, 300, 400, 500] },
  { key: "fahrrad", t: (G: string) => `Ein Fahrrad kostet ${G}.`, G: [300, 400, 500, 600, 800, 1000] },
  { key: "ebike", t: (G: string) => `Ein E-Bike kostet ${G}.`, G: [1000, 1200, 2000, 2500, 3000] },
  { key: "abo", t: (G: string) => `Ein Zeitschriften-Abo kostet ${G} im Jahr.`, G: [40, 50, 60, 80, 100, 120] },
  { key: "tablet", t: (G: string) => `Ein Tablet kostet ${G}.`, G: [200, 300, 400, 500, 600] },
  { key: "zelt", t: (G: string) => `Ein Zelt kostet ${G}.`, G: [80, 100, 120, 150, 200, 250] },
];

const pctWord = (x: number) => (x > 0 ? `um ${x} % erhöht` : `um ${-x} % gesenkt`);

export function nacheinander(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const c = pick(rng, [
      { key: "ebike", t: (G: string, p: number) => `Ein neues E-Bike kostet ${G}. Es verliert jedes Jahr ${p} % seines Werts.`, dir: -1, q: "Wert", wd: "den Wert", per: "Jahren", per1: "Jahr", jede: "jedem", erst: "dem ersten", per1a: "ein Jahr", per1d: "einem Jahr", G: [1500, 2000, 2400, 2500, 3000, 3200, 4000], u: "€", un: "", ps: [10, 20, 25, 30, 40] },
      { key: "handy", t: (G: string, p: number) => `Ein neues Smartphone kostet ${G}. Es verliert jedes Jahr ${p} % seines Werts.`, dir: -1, q: "Wert", wd: "den Wert", per: "Jahren", per1: "Jahr", jede: "jedem", erst: "dem ersten", per1a: "ein Jahr", per1d: "einem Jahr", G: [300, 400, 500, 600, 800, 1000], u: "€", un: "", ps: [20, 25, 30, 40, 50] },
      { key: "auto", t: (G: string, p: number) => `Ein Auto kostet neu ${G}. Es verliert jedes Jahr ${p} % seines Werts.`, dir: -1, q: "Wert", wd: "den Wert", per: "Jahren", per1: "Jahr", jede: "jedem", erst: "dem ersten", per1a: "ein Jahr", per1d: "einem Jahr", G: [12000, 16000, 20000, 24000, 30000], u: "€", un: "", ps: [10, 15, 20, 25] },
      { key: "pflanze", t: (G: string, p: number) => `Wasserlinsen bedecken ${G} eines Teichs. Die Fläche wächst jede Woche um ${p} %.`, dir: 1, q: "Fläche", wd: "die Fläche", per: "Wochen", per1: "Woche", jede: "jeder", erst: "der ersten", per1a: "eine Woche", per1d: "einer Woche", G: [2, 4, 5, 8, 10, 20], u: "m²", un: "", ps: [10, 20, 30, 50] },
      { key: "podcast", t: (G: string, p: number) => `Ein Schulpodcast hat ${G} Abonnenten. Die Zahl steigt jeden Monat um ${p} %.`, dir: 1, q: "Abonnentenzahl", wd: "die Abonnentenzahl", per: "Monaten", per1: "Monat", jede: "jedem", erst: "dem ersten", per1a: "einen Monat", per1d: "einem Monat", G: [200, 300, 400, 500, 600], u: "", un: "Abonnenten", ps: [10, 20, 30, 50] },
      { key: "miete", t: (G: string, p: number) => `Die Miete für einen Vereinsraum beträgt ${G} im Monat. Sie steigt zwei Jahre hintereinander um jeweils ${p} %.`, dir: 1, q: "Miete", wd: "die Miete", per: "Jahren", per1: "Jahr", jede: "jedem", erst: "dem ersten", per1a: "ein Jahr", per1d: "einem Jahr", G: [200, 300, 400, 500, 600], u: "€", un: "", ps: [5, 10, 20] },
    ]);
    const p = pick(rng, c.ps);
    const G = pick(rng, c.G);
    const f = 100 + c.dir * p;
    const total = (f * f) / 100; // in %
    const change = r6(Math.abs(total - 100));
    const end = r6((G * f * f) / 10000);
    const q = (x: number) => (c.u === "€" ? eur(Math.round(x * 100)) : c.u ? `${nf(x)} ${c.u}` : nf(x));
    const qw = (x: number) => (c.u ? q(x) : `${nf(x)} ${c.un}`);
    const fs = nf(f / 100);
    const sign = c.dir < 0 ? "−" : "+";
    const loss = c.dir < 0;
    const worked: WorkedLine[] = [
      { title: "Gegeben und gesucht", text: `Der Anfangswert ist der Grundwert G und entspricht 100 %. In ${c.jede} ${c.per1} ${loss ? "verliert" : "gewinnt"} er ${p} %. Gesucht sind der Wert nach zwei ${c.per} und die gesamte Änderung in Prozent.`, calc: [`G = ${qw(G)}`] },
      { title: `Faktor für ${c.per1a}`, text: `${loss ? "Nach einem Verlust" : "Nach einem Zuwachs"} um ${p} % hat der Wert ${f} % des vorigen Werts. ${f} % von etwas berechnest du, indem du mit ${fs} malnimmst. Die Zahl ${fs} heißt Faktor.`, calc: [`100 % ${sign} ${p} % = ${f} %`, `${f} % = ${f} : 100 = ${fs}`] },
      { title: `Wert nach zwei ${c.per}`, text: "Die zweite Änderung bezieht sich auf den neuen Wert, nicht auf den Anfangswert. Du rechnest mit demselben Faktor weiter.", calc: [`${qw(G)} · ${fs} = ${qw((G * f) / 100)}`, `${qw((G * f) / 100)} · ${fs} = ${qw(end)}`] },
      { title: "Gesamte Änderung", text: `Beide Änderungen zusammen haben den Faktor ${fs} · ${fs}. Das Ergebnis schreibst du als Prozentzahl.`, calc: [`${fs} · ${fs} = ${nf(r6((f * f) / 10000))}`, `${nf(r6((f * f) / 10000))} = ${nf(r6(total))} %`, loss ? `100 % − ${nf(r6(total))} % = ${nf(change)} %` : `${nf(r6(total))} % − 100 % = ${nf(change)} %`] },
      { title: "Antwort", text: `Nach zwei ${c.per} ${loss ? "ist der Wert" : "sind es"} ${qw(end)}. Das ist insgesamt eine ${loss ? "Senkung" : "Steigerung"} um ${nf(change)} %, nicht um ${2 * p} %.` },
    ];
    return {
      context: "gesamt: " + c.key,
      intro: [text(c.t(q(G), p))],
      steps: [{ ...step(
        `Berechne ${c.wd} nach zwei ${c.per} und die gesamte prozentuale Änderung.`,
        [
          text(`Faktor für ${c.per1a}: `, ngap(f / 100, undefined, [at(m(p / 100, `Du hast nur ${p} % genommen. Der Faktor enthält auch die 100 % vom Anfang.`), 1)])),
          text(`nach zwei ${c.per}: `, ngap(end, c.u || undefined, [at(m(r6((G * (100 + 2 * c.dir * p)) / 100), `Die zweite Änderung bezieht sich auf den Wert nach ${c.erst} ${c.per1}, nicht auf den Anfangswert.`), 2)], 6)),
          text(`Änderung insgesamt: ${c.dir < 0 ? "−" : "+"}`, pgap(change, [at(m(2 * p, "Prozentsätze darf man nicht einfach addieren. Beim zweiten Mal ist der Grundwert ein anderer."), 3), at(m(r6(total), "Das ist der neue Prozentsatz. Gefragt ist die Änderung."), 3)])),
        ],
        `Der Faktor ist die Zahl, mit der du malnimmst. Wie viel Prozent hast du nach ${c.per1d} mit ${p} % ${loss ? "Verlust" : "Zuwachs"}?`,
        `Der Faktor ist ${fs}. Nach zwei ${c.per} sind es ${q(end)}. Der Faktor für beide zusammen ist ${nf(r6((f * f) / 10000))}, das ist eine ${loss ? "Senkung" : "Steigerung"} um ${nf(change)} % (nicht um ${2 * p} %).`,
        `Nach ${c.erst} ${c.per1} sind es ${qw((G * f) / 100)}. Womit rechnest du weiter, um die Zahl nach zwei ${c.per} zu bekommen?`,
      ), worked }],
    };
  }
  const c = pick(rng, CHAIN_CTX);
  let a: number;
  let b: number;
  if (level === 1) {
    const x = pick(rng, [10, 20, 5, 50]);
    const sgn = rng() < 0.7 ? 1 : -1;
    a = sgn * x;
    b = sgn * x;
  } else {
    const kind = rng();
    if (kind < 0.5) {
      const x = pick(rng, [10, 20, 25, 50, 30, 40]);
      a = rng() < 0.5 ? x : -x;
      b = -a;
    } else if (kind < 0.75) {
      // Endpreis gleich: +25 %/−20 %, +100 %/−50 % (und umgekehrt)
      [a, b] = pick(rng, [[25, -20], [-20, 25], [100, -50], [-50, 100]] as [number, number][]);
    } else {
      [a, b] = pick(rng, [[30, -20], [50, -20], [50, -30], [-20, 30], [-20, 50], [-10, 20], [40, -25]] as [number, number][]);
    }
  }
  const G = draw(() => pick(rng, c.G) * 100, (g) => isInt((g * (100 + a)) / 100) && isInt((((g * (100 + a)) / 100) * (100 + b)) / 100));
  const v1 = (G * (100 + a)) / 100;
  const v2 = (v1 * (100 + b)) / 100;
  const cmp = v2 < G ? 0 : v2 === G ? 1 : 2;
  const W1 = Math.abs((G * a) / 100);
  const W2 = Math.abs((v1 * b) / 100);
  const f1 = nf((100 + a) / 100);
  const f2 = nf((100 + b) / 100);
  const prod = nf(r6(((100 + a) * (100 + b)) / 10000));
  const op = (x: number) => (x > 0 ? "+" : "−");
  const kind = (x: number) => (x > 0 ? "Erhöhung" : "Senkung");
  const big1 = Math.abs(a) === 100;
  const big2 = Math.abs(b) === 100;
  const pairs: [number, string, string][] = a === b ? [[a, f1, ""]] : [[a, f1, ""], [b, f2, ""]];
  const worked: WorkedLine[] = [
    { title: "Gegeben und gesucht", text: `Der Anfangspreis ist der Grundwert G und entspricht 100 %. Die zweite Änderung bezieht sich auf den Preis nach der ersten Änderung. ${TWO}`, calc: [`G = ${eur(G)}`] },
    big1
      ? { title: "Dreisatz: erste Änderung", text: `100 % sind das Ganze. Der Betrag ist also noch einmal ${eur(W1)}.` }
      : { title: "Dreisatz: erste Änderung", text: `Rechne den Betrag der Änderung aus. ${a > 0 ? "Er kommt zum Preis dazu." : "Er wird vom Preis abgezogen."}`, show: [dsEuro(G, Math.abs(a), W1)] },
    big2
      ? { title: "Dreisatz: zweite Änderung", text: `Für die zweite Änderung ist ${eur(v1)} das Ganze. 100 % sind das Ganze, der Betrag ist also noch einmal ${eur(W2)}.` }
      : { title: "Dreisatz: zweite Änderung", text: `Für die zweite Änderung ist ${eur(v1)} das Ganze. Rechne wieder zuerst den Betrag aus.`, show: [dsEuro(v1, Math.abs(b), W2)] },
    { title: "Neuer Preis", text: "Bei einer Erhöhung kommt der Betrag dazu, bei einer Senkung geht er weg.", calc: [`${eur(G)} ${op(a)} ${em(W1)} = ${eur(v1)}`, `${eur(v1)} ${op(b)} ${em(W2)} = ${eur(v2)}`] },
    { title: "Schneller: mit dem Faktor", text: `Nach einer Änderung ist der Preis ${pairs.map(([x]) => 100 + x).join(" % und dann ")} % vom vorigen Preis. Dafür nimmst du ${pairs.length === 1 ? `mit ${f1}` : `mit ${f1} und mit ${f2}`} mal. ${pairs.length === 1 ? `Die Zahl ${f1} heißt Faktor.` : `Die Zahlen ${f1} und ${f2} heißen Faktoren.`}`, calc: [...pairs.flatMap(([x, ff]) => [`100 % ${op(x)} ${Math.abs(x)} % = ${100 + x} %`, `${100 + x} % = ${100 + x} : 100 = ${ff}`]), `${eur(G)} · ${f1} · ${f2} = ${eur(v2)}`] },
    { title: "Antwort", text: level === 2 ? `Nach der ersten Änderung kostet es ${eur(v1)}, nach der zweiten ${eur(v2)}. Der Endpreis ist ${["kleiner als", "genauso groß wie", "größer als"][cmp]} der Anfangspreis ${eur(G)}, denn der Faktor ${f1} · ${f2} ist ${["kleiner als 1", "genau 1", "größer als 1"][cmp]}.` : `Nach der ersten Änderung kostet es ${eur(v1)}, nach der zweiten ${eur(v2)}.`, ...(level === 2 ? { calc: [`${f1} · ${f2} = ${prod}`] } : {}) },
  ];
  const cmpRow = 5;
  const cmpMsg = (i: number) => (i === 1 ? `Die beiden Änderungen beziehen sich auf verschiedene Beträge (${eur(G)} und ${eur(v1)}). Darum heben sie sich nicht auf.` : cmp === 1 ? `Rechne nach: Endpreis und Anfangspreis sind beide ${eur(G)}. Der Faktor ${f1} · ${f2} ist genau 1.` : `Rechne nach: ${eur(v2)} ist ${v2 > G ? "mehr" : "weniger"} als ${eur(G)}.`);
  const s1 = step(
    a === b ? `Der Preis wird zweimal nacheinander ${pctWord(a)}. Berechne die neuen Preise.` : `Der Preis wird zuerst ${pctWord(a)} und danach ${pctWord(b)}. Berechne die neuen Preise.`,
    [
      text("nach der ersten Änderung: ", egap(v1, [at(mc(Math.abs((G * a) / 100), "Das ist nur die Änderung."), 1)])),
      text("nach der zweiten Änderung: ", egap(v2, [at(mc((G * (100 + a + b)) / 100, `Die zweite Änderung bezieht sich auf den Betrag nach der ersten Änderung, nicht auf den Anfangspreis.`), 2), at(mc(Math.abs((v1 * b) / 100), "Das ist nur die zweite Änderung."), 3)])),
    ],
    big1 ? `In der ersten Zeile ist der Anfangspreis ${eur(G)} das Ganze, also 100 %. Was bedeutet eine Erhöhung um 100 %?` : `In der ersten Zeile ist der Anfangspreis ${eur(G)} das Ganze, also 100 %. Wie viel Euro sind ${Math.abs(a)} % davon?`,
    `Nach der ersten Änderung kostet es ${eur(v1)}, nach der zweiten ${eur(v2)}.`,
    big2 ? `In der zweiten Zeile ist der neue Preis das Ganze, also 100 %. Was bedeutet ${kind(b) === "Erhöhung" ? "eine Erhöhung" : "eine Senkung"} um ${Math.abs(b)} %?` : `In der zweiten Zeile ist der neue Preis das Ganze, also 100 %. Wie viel Euro sind ${Math.abs(b)} % davon?`,
  );
  const steps = [{ ...s1, worked }];
  if (level === 2) {
    steps[0] = {
      ...steps[0],
      content: [...s1.content, text("Der Endpreis ist ", withRow(selM(["kleiner als", "genauso groß wie", "größer als"], cmp, cmpMsg), cmpRow), ` der Anfangspreis ${eur(G)}.`)],
      explanation: s1.explanation + (cmp === 0 ? ` Der Endpreis ist kleiner als ${eur(G)}, weil der Faktor für beide Änderungen kleiner als 1 ist.` : cmp === 1 ? ` Der Endpreis ist genauso groß wie der Anfangspreis, weil der Faktor für beide Änderungen genau 1 ist.` : ` Der Endpreis ist größer als ${eur(G)}, weil der Faktor für beide Änderungen größer als 1 ist.`),
    };
  }
  return { context: "nacheinander: " + c.key, intro: [text(c.t(eur(G)))], steps };
}
