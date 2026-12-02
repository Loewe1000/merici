// Klasse 7 · Kapitel 2, Abschnitt 2.2 Prozentwert (siehe f7-k2-prozent.ts).

import type { Content, Inline, Level, Mistake, Rng, WorkedLine } from "../types";
import { pick, randInt, shuffle, text } from "./util-k1b";
import { m } from "./util-k7b";
import { dreisatz, fmt, mkStep as step, nf, ngap, pc, pgap, roundDiv, type DsRow } from "./util-f7-k2";
import { Draft, draw, choiceM, isInt, maxDec, r6, pickPGW, qn, qd, PLAIN_UNITS, qu, MEHR_CTX } from "./f7-k2-basis";

// ===========================================================================
// 2.2 Prozentwert
// ===========================================================================

// Hilfen für die Lösungswege (nur in dieser Datei) ----------------------------

/** Zeile des Lösungswegs: Titel, ein Erklärsatz, optional Rechnungen (je Eintrag eine Zeile), Formel, Darstellung */
const wl = (title: string, text: string, more: { calc?: string[]; math?: string; show?: Content[] } = {}): WorkedLine => ({ title, text, ...more });

/** Zahl als TeX (Komma als {,}, Tausendertrenner als dünner Abstand) */
const tn = (x: number) => nf(x).replace(",", "{,}").replace(/[\s\u00a0\u202f]+/g, "\\,");
/** Größe mit Einheit als TeX (Geld mit zwei Nachkommastellen, falls nötig) */
function tq(x: number, u?: string): string {
  const unit = u ? `\\,\\text{${u}}` : "";
  if (u === "€" && maxDec(x, 2) && !isInt(x)) {
    const [a, b] = r6(x).toFixed(2).split(".");
    return `${tn(Number(a))}{,}${b}${unit}`;
  }
  return tn(x) + unit;
}
/** Größe mit Einheit als Text; Geld auch mit mehr als zwei Nachkommastellen (1 % von 12,50 € = 0,125 €) */
const SING: Record<string, string> = { Kinder: "Kind", Punkte: "Punkt", Seiten: "Seite", Jugendliche: "Jugendlicher", Stimmen: "Stimme", Plätze: "Platz", Mitglieder: "Mitglied" };
const qx = (x: number, u: string) => (u === "€" && !maxDec(x, 2) ? `${nf(x)} €` : x === 1 && SING[u] ? `1 ${SING[u]}` : qu(x, u));

/** ausgefülltes Dreisatz-Schema für W (zwei Zeilen: nur bis 1 %; drei Zeilen: bis p %) */
function dsFull(G: number, u: string, p: number, W: number, rows: 2 | 3 = 3): Content {
  const list: DsRow[] = [
    { left: ["100 %"], right: [qx(G, u)] },
    { left: ["1 %"], right: [qx(r6(G / 100), u)], op: [": 100"] },
  ];
  if (rows === 3) list.push({ left: [pc(p)], right: [qx(W, u)], op: [`· ${nf(p)}`] });
  return dreisatz(["Prozent", "Wert"], list);
}

/** Formel für W, ausgefüllt, auf zwei Zeilen: erst die Formel allein, dann eingesetzt mit Ergebnis */
const formelW = (G: number, u: string, p: number, W: number) =>
  `\\begin{aligned} W &= \\frac{G \\cdot p}{100} \\\\ &= \\frac{${tq(G, u)} \\cdot ${tn(p)}}{100} = ${tq(W, u)} \\end{aligned}`;

/** Aufzählung mit „und“ vor dem letzten Eintrag */
const und = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} und ${xs[xs.length - 1]}`);

/** Fehlermeldungen auf eine Zeile des Lösungswegs verweisen lassen (row) */
const at = (row: number, xs: Mistake[]): Mistake[] => xs.map((x) => ({ ...x, row }));

/** Auswahl-Fehlermeldungen (Warum-Fragen) auf eine Zeile des Lösungswegs verweisen lassen */
function choiceRow(items: Content[], row: number): Content[] {
  return items.map((c) => (c.t === "choice" && c.mistakes ? { ...c, mistakes: c.mistakes.map((x) => ({ ...x, row })) } : c));
}

/** Gegeben und gesucht (W gesucht); zwei = Hinweis auf die zwei Wege */
const gegeben = (G: number, u: string, p: number, extra = "", zwei = false) =>
  wl("Gegeben und gesucht", `Gegeben: G = ${qx(G, u)} (entspricht 100 %), p % = ${pc(p)}. Gesucht: W${extra}.${zwei ? " Dafür gibt es zwei Wege. Du brauchst nur einen davon." : ""}`);

/** beide Wege für W nacheinander (Übungen ohne festes Verfahren) */
function zweiWege(G: number, u: string, p: number, W: number, lead?: string): WorkedLine[] {
  return [
    wl("Weg 1: Dreisatz", lead ?? `Von 100 % auf 1 % teilst du durch 100, dann nimmst du mal ${nf(p)}.`, { show: [dsFull(G, u, p, W)] }),
    wl("Weg 2: Formel", "Setze G und p in die Formel ein. Rechne den Zähler aus und teile durch 100.", { math: formelW(G, u, p, W) }),
  ];
}

/** Prozentwert ohne Gedankenstrich (gemeinsame Fehlerhinweise der Sachaufgaben, ohne Verfahren) */
function wMist(G: number, p: number, W: number): Mistake[] {
  return [
    m(r6(G - W), `Das ist der Rest. Gesucht sind die ${pc(p)}.`),
    m(r6(G / p), `Du hast durch ${nf(p)} geteilt. Teile durch 100 und nimm dann mal ${nf(p)}.`),
    m(r6(G * p), `Du hast durch 100 zu teilen vergessen. ${pc(p)} sind ${nf(p)} Hundertstel.`),
  ];
}


interface Conv { big: string; small: string; f: number; key: string }
const CONV: Conv[] = [
  { big: "h", small: "min", f: 60, key: "zeit" },
  { big: "kg", small: "g", f: 1000, key: "masse" },
  { big: "km", small: "m", f: 1000, key: "laenge" },
  { big: "m", small: "cm", f: 100, key: "laenge2" },
  { big: "€", small: "ct", f: 100, key: "geld" },
  { big: "t", small: "kg", f: 1000, key: "masse2" },
  { big: "l", small: "ml", f: 1000, key: "volumen" },
];


// prozentwert-dreisatz -------------------------------------------------------

export function prozentwertDreisatz(level: Level, rng: Rng): Draft {
  if (level === 3 && rng() < 0.4) {
    const c = pick(rng, CONV);
    const { G, p, Gs } = draw(() => {
      const Gb = pick(rng, [2, 3, 4, 5, 6, 8]);
      const pp = pick(rng, [1.5, 2.5, 12.5, 7.5, 0.5, 4, 15, 25, 35, 45]);
      return { G: Gb, p: pp, Gs: Gb * c.f };
    }, (x) => maxDec((x.Gs * x.p) / 100, 2) && maxDec(x.Gs / 100, 2));
    const one = r6(Gs / 100);
    const W = r6((Gs * p) / 100);
    const convMsg = c.f === 60 ? "Eine Stunde hat sechzig Minuten." : c.f === 100 ? (c.small === "ct" ? "Ein Euro hat einhundert Cent." : "Zwischen diesen Längeneinheiten stehen zwei Nullen.") : "Zwischen diesen Einheiten stehen drei Nullen.";
    const Gtxt0 = `${G} ${c.big}`;
    const ds3 = dreisatz(["Prozent", "Wert"], [
      { left: ["100 %"], right: [`${Gtxt0} = ${fmt(Gs)} ${c.small}`] },
      { left: ["1 %"], right: [`${nf(one)} ${c.small}`], op: [": 100"] },
      { left: [pc(p)], right: [`${nf(W)} ${c.small}`], op: [`· ${nf(p)}`] },
    ]);
    return {
      steps: [{
        ...step(
          `Berechne ${pc(p)} von ${G} ${c.big} in ${c.small} mit dem Dreisatz.`,
          [dreisatz(["Prozent", "Wert"], [
            { left: ["100 %"], right: [`${G} ${c.big} = `, ngap(Gs, c.small, at(1, [m(G * (c.f === 60 ? 100 : c.f === 1000 ? 100 : 1000), convMsg)]))] },
            { left: ["1 %"], right: [ngap(one, c.small)], op: [": 100"] },
            { left: [pc(p)], right: [ngap(W, c.small, at(2, [m(r6((G * p) / 100), `Das Ergebnis soll in ${c.small} sein, nicht in ${c.big}.`), m(r6(Gs / p), `Du hast den Grundwert durch ${nf(p)} geteilt. Rechne erst 1 % (durch 100), dann mal ${nf(p)}.`)]))], op: [`· ${nf(p)}`] },
          ])],
          `Erst G in ${c.small} umrechnen, dann durch 100, dann mal ${nf(p)}. Wie viele ${c.small} hat 1 ${c.big}?`,
          `${Gtxt0} sind ${fmt(Gs)} ${c.small}. Dann ist 1 % gleich ${nf(one)} ${c.small} und ${pc(p)} gleich ${nf(W)} ${c.small}.`,
          G === 1 ? `Welche Zahl steht vor dem Gleichheitszeichen? Wie viele ${c.small} sind das? Das trägst du in die Zeile für 100 % ein.` : `1 ${c.big} hat ${fmt(c.f)} ${c.small}. Wie viele ${c.small} sind dann ${G} ${c.big}? Das trägst du in die Zeile für 100 % ein.`,
        ),
        worked: [
          wl("Gegeben und gesucht", `Gegeben: G = ${Gtxt0} (entspricht 100 %), p % = ${pc(p)}. Gesucht: W in ${c.small}.`),
          wl("Einheit umrechnen", `Das Ergebnis soll in ${c.small} stehen. Rechne darum G zuerst in ${c.small} um.`, { calc: [`${Gtxt0} = ${fmt(Gs)} ${c.small}`] }),
          wl("Dreisatz", "Teile durch 100 für 1 %, dann nimm mal den Prozentsatz.", { calc: [`${fmt(Gs)} ${c.small} : 100 = ${nf(one)} ${c.small}`, `${nf(one)} ${c.small} · ${nf(p)} = ${nf(W)} ${c.small}`], show: [ds3] }),
          wl("Antwort", `${pc(p)} von ${Gtxt0} sind ${nf(W)} ${c.small}.`),
        ],
      }],
    };
  }
  const u = pick(rng, PLAIN_UNITS);
  let G: number;
  let p: number;
  if (level === 1) {
    G = pick(rng, [100, 200, 300]);
    p = draw(() => randInt(rng, 2, 98), (x) => x !== 50 && x !== 10);
  } else if (level === 2) {
    ({ G, p } = draw(() => ({ G: pick(rng, [120, 150, 160, 180, 240, 250, 320, 360, 450, 480, 520, 640, 750, 850, 1200, 1500]), p: randInt(rng, 3, 95) }), (x) => x.p % 10 !== 0 && maxDec((x.G * x.p) / 100, 2)));
  } else {
    ({ G, p } = draw(() => ({ G: pick(rng, [20, 40, 60, 80, 120, 200, 240, 300, 400, 600, 800, 1200]), p: pick(rng, [1.5, 2.5, 11.5, 12.5, 0.5, 4.5, 7.5, 3.5, 0.8, 1.2]) }), (x) => maxDec((x.G * x.p) / 100, 2)));
  }
  const one = r6(G / 100);
  const W = r6((G * p) / 100);
  const Gtxt = qu(G, u);
  const oneMist = (row: number) => at(row, [m(G, "Teile den Grundwert durch 100. 1 % ist der hundertste Teil."), m(r6(G / 10), "Das ist der zehnte Teil. Für 1 % teilst du durch 100.")]);
  const wMist2 = (row: number) => at(row, [m(r6(G / p), `Rechne den 1-%-Wert mal ${nf(p)}, nicht ${fmt(G)} geteilt durch ${nf(p)}.`), m(r6(G - W), `Das ist der Rest. Gesucht sind ${pc(p)}.`), m(one, `Das ist der Wert für 1 %. Rechne noch mal ${nf(p)}.`)]);
  const r0: DsRow = { left: ["100 %"], right: [Gtxt] };
  // Stufe 3: Von 1 % aus auf einen weiteren Prozentsatz (statt einer immer gleichen Warum-Frage; Rückmeldung 7. Klasse, 24.11.2026)
  const y = level === 3 ? pick(rng, [3, 5, 6, 15, 20, 30, 40, 60, 75].filter((v) => v !== p && maxDec(one * v, 2))) : 0;
  const expl = `1 % von ${Gtxt} sind ${qx(one, u)}. Dann sind ${pc(p)} gleich ${qx(one, u)} · ${nf(p)} = ${qx(W, u)}.`;
  const wlOne = (withTable: boolean) => wl("Auf 1 % rechnen", "Von 100 % auf 1 % teilst du durch 100. Was du links rechnest, rechnest du auch rechts.", { calc: [`${Gtxt} : 100 = ${qx(one, u)}`], ...(withTable ? { show: [dsFull(G, u, p, W, 2)] } : {}) });
  const wlP = wl(`Auf ${pc(p)} rechnen`, `Von 1 % auf ${pc(p)} nimmst du mal ${nf(p)}. Was du links rechnest, rechnest du auch rechts.`, { calc: [`${qx(one, u)} · ${nf(p)} = ${qx(W, u)}`], show: [dsFull(G, u, p, W)] });
  const wlAnswer = wl("Antwort", `${pc(p)} von ${Gtxt} sind ${qx(W, u)}.`);
  if (level === 1) {
    return {
      steps: [
        {
          ...step(
            `Berechne ${pc(p)} von ${Gtxt} mit dem Dreisatz. Beginne mit 1 %.`,
            [dreisatz(["Prozent", "Wert"], [r0, { left: ["1 %"], right: [ngap(one, u, oneMist(1))], op: [": ", ngap(100, undefined, at(1, [m(p, "Um von 100 % auf 1 % zu kommen, teilst du durch 100.")]), 3)] }])],
            `Wie kommst du im Dreisatz von 100 % ≙ ${Gtxt} auf 1 %?`,
            `100 % entsprechen ${Gtxt}. Für 1 % teilst du durch 100 und erhältst ${qx(one, u)}.`,
            `Von 100 % auf 1 % kommst du links mit einer Rechnung. Dieselbe Rechnung machst du rechts mit ${Gtxt}.`,
          ),
          worked: [gegeben(G, u, p, " (zuerst der Wert für 1 %)"), wlOne(true)],
        },
        {
          ...step(
            `Rechne jetzt von 1 % auf ${pc(p)}.`,
            [dreisatz(["Prozent", "Wert"], [r0, { left: ["1 %"], right: [qu(one, u)], op: [": 100"] }, { left: [pc(p)], right: [ngap(W, u, wMist2(0))], op: ["· ", ngap(p, undefined, at(0, [m(100, `Das ist der Grundwert. Von 1 % auf ${pc(p)} nimmst du mal ${nf(p)}.`)]), 3)] }])],
            `Wie kommst du im Dreisatz von 1 % auf ${pc(p)}? Was links gilt, gilt auch rechts.`,
            expl,
            "Welche Zahl steht vor dem Prozentzeichen? Was machst du mit ihr in der Zeile für 1 %?",
          ),
          worked: [wlP, wlAnswer],
        },
      ],
    };
  }
  return {
    steps: [{
      ...step(
        `Berechne ${pc(p)} von ${Gtxt} mit dem Dreisatz.`,
        [dreisatz(["Prozent", "Wert"], [r0, { left: ["1 %"], right: [ngap(one, u, oneMist(1))], op: [": 100"] }, { left: [pc(p)], right: [ngap(W, u, wMist2(2))], op: [`· ${nf(p)}`] }]), ...(level === 3 ? [
          text(`Von 1 % aus kommst du auf jeden Prozentsatz. Wie viel sind ${pc(y)} von ${Gtxt}?`),
          text(`${pc(y)} ≙ `, ngap(r6(one * y), u, at(3, [
            ...(Math.abs(W * y - one * y) > 1e-9 ? [m(r6(W * y), `Du hast den Wert für ${pc(p)} genommen. Rechne vom Wert für 1 % aus.`)] : []),
            ...(Math.abs(G / y - one * y) > 1e-9 && maxDec(G / y, 2) ? [m(r6(G / y), `Rechne den Wert für 1 % mal ${nf(y)}, nicht ${fmt(G)} geteilt durch ${nf(y)}.`)] : []),
          ]))),
        ] : [])],
        `Wie kommst du von 100 % ≙ ${Gtxt} auf 1 %, und dann auf ${pc(p)}?`,
        expl,
        `Von 100 % auf 1 % kommst du links mit einer Rechnung. Dieselbe Rechnung machst du rechts mit ${Gtxt}.`,
      ),
      worked: [
        gegeben(G, u, p),
        wlOne(false),
        wlP,
        ...(level === 3 ? [wl(`Von 1 % auf ${pc(y)}`, `1 % ist der hundertste Teil von G. Mit einer Malrechnung kommst du daraus auf jeden Prozentwert, hier mal ${nf(y)}.`, { calc: [`${qx(one, u)} · ${nf(y)} = ${qx(r6(one * y), u)}`] })] : []),
        wlAnswer,
      ],
    }],
  };
}

// prozentwert-kopf -----------------------------------------------------------

/**
 * Bequemer Prozentsatz: div = G ist ein Vielfaches davon, Erklärsatz (text), Rechnungen je Zeile (calc), Anfang des
 * zweiten Tipps (first, Fortsetzung von „In der ersten Zeile …“) und gezielte Fehlerwerte (extra).
 */
interface KopfP {
  p: number;
  label: Inline[];
  div: number;
  text: string;
  calc: (G: number, u: string) => string[];
  first: (G: number, u: string) => string;
  extra?: (G: number) => Mistake[];
}

const KOPF: Record<number, KopfP> = {
  10: {
    p: 10, label: ["10 %"], div: 10, text: "10 % sind ein Zehntel. Teile durch 10.",
    calc: (G, u) => [`${qu(G, u)} : 10 = ${qu(r6(G / 10), u)}`],
    first: (G, u) => `sind 10 % ein Zehntel. Wie rechnest du ein Zehntel von ${qu(G, u)}?`,
    extra: (G) => [m(G / 20, "Das ist der zwanzigste Teil. 10 % ist doppelt so viel.")],
  },
  25: {
    p: 25, label: ["25 %"], div: 4, text: "25 % sind ein Viertel. Teile durch 4.",
    calc: (G, u) => [`${qu(G, u)} : 4 = ${qu(r6(G / 4), u)}`],
    first: (G, u) => `sind 25 % ein Viertel. Wie rechnest du ein Viertel von ${qu(G, u)}?`,
    extra: (G) => [m(G / 2, "Das ist die Hälfte. 25 % ist ein Viertel.")],
  },
  50: {
    p: 50, label: ["50 %"], div: 2, text: "50 % sind die Hälfte. Teile durch 2.",
    calc: (G, u) => [`${qu(G, u)} : 2 = ${qu(r6(G / 2), u)}`],
    first: (G, u) => `sind 50 % die Hälfte. Wie rechnest du die Hälfte von ${qu(G, u)}?`,
    extra: (G) => [m(G / 4, "Das ist ein Viertel. 50 % ist die Hälfte.")],
  },
  5: {
    p: 5, label: ["5 %"], div: 20, text: "5 % sind die Hälfte von 10 %. Rechne erst 10 %, dann halbiere.",
    calc: (G, u) => [`${qu(G, u)} : 10 = ${qu(r6(G / 10), u)}`, `${qu(r6(G / 10), u)} : 2 = ${qu(r6(G / 20), u)}`],
    first: (G, u) => `sind 5 % die Hälfte von 10 %. Rechne zuerst ${qu(G, u)} : 10.`,
    extra: (G) => [m(G / 10, "Das ist der zehnte Teil. 5 % ist die Hälfte davon.")],
  },
  15: {
    p: 15, label: ["15 %"], div: 20, text: "15 % sind 10 % und 5 %. Rechne 10 %, halbiere für 5 % und addiere.",
    calc: (G, u) => [`${qu(G, u)} : 10 = ${qu(r6(G / 10), u)}`, `${qu(r6(G / 10), u)} : 2 = ${qu(r6(G / 20), u)}`, `${qu(r6(G / 10), u)} + ${qu(r6(G / 20), u)} = ${qu(r6(G * 0.15), u)}`],
    first: (G, u) => `sind 15 % gleich 10 % und 5 %. Rechne zuerst ${qu(G, u)} : 10.`,
    extra: (G) => [m(G / 10, "Das sind erst 10 %. Es fehlen noch 5 %."), m(G / 20, "Das sind nur 5 %. Nimm noch 10 % dazu.")],
  },
  30: {
    p: 30, label: ["30 %"], div: 10, text: "30 % sind dreimal 10 %. Rechne erst 10 %, dann mal 3.",
    calc: (G, u) => [`${qu(G, u)} : 10 = ${qu(r6(G / 10), u)}`, `${qu(r6(G / 10), u)} · 3 = ${qu(r6(G * 0.3), u)}`],
    first: (G, u) => `sind 30 % dreimal 10 %. Rechne zuerst ${qu(G, u)} : 10.`,
    extra: (G) => [m(G / 10, "Das sind erst 10 %. 30 % sind dreimal so viel."), m(G / 3, "30 % ist nicht dasselbe wie ein Drittel.")],
  },
  75: {
    p: 75, label: ["75 %"], div: 4, text: "75 % sind drei Viertel. Teile durch 4 und nimm das Ergebnis mal 3.",
    calc: (G, u) => [`${qu(G, u)} : 4 = ${qu(r6(G / 4), u)}`, `${qu(r6(G / 4), u)} · 3 = ${qu(r6(G * 0.75), u)}`],
    first: (G, u) => `sind 75 % drei Viertel. Rechne zuerst ${qu(G, u)} : 4.`,
    extra: (G) => [m(G / 4, "Das ist ein Viertel des Ganzen. 75 % sind drei Viertel.")],
  },
  1: {
    p: 1, label: ["1 %"], div: 100, text: "1 % ist ein Hundertstel. Teile durch 100.",
    calc: (G, u) => [`${qu(G, u)} : 100 = ${qu(r6(G / 100), u)}`],
    first: (G, u) => `ist 1 % ein Hundertstel. Wie rechnest du ein Hundertstel von ${qu(G, u)}?`,
    extra: (G) => [m(G / 10, "Das ist der zehnte Teil, nicht der hundertste.")],
  },
  2.5: {
    p: 2.5, label: ["2,5 %"], div: 40, text: "2,5 % sind ein Viertel von 10 %. Rechne erst 10 %, dann teile durch 4.",
    calc: (G, u) => [`${qu(G, u)} : 10 = ${qu(r6(G / 10), u)}`, `${qu(r6(G / 10), u)} : 4 = ${qu(r6(G / 40), u)}`],
    first: (G, u) => `sind 2,5 % ein Viertel von 10 %. Rechne zuerst ${qu(G, u)} : 10.`,
    extra: (G) => [m(G / 4, "Das ist ein Viertel des Ganzen. 2,5 % ist ein Viertel von 10 %."), m(G / 10, "Das ist der zehnte Teil. 2,5 % ist ein Viertel davon.")],
  },
  110: {
    p: 110, label: ["110 %"], div: 10, text: "110 % sind das Ganze und noch 10 % dazu. Rechne 10 % und addiere sie zum Ganzen.",
    calc: (G, u) => [`${qu(G, u)} : 10 = ${qu(r6(G / 10), u)}`, `${qu(G, u)} + ${qu(r6(G / 10), u)} = ${qu(r6(G * 1.1), u)}`],
    first: (G, u) => `sind 110 % das Ganze und 10 % dazu. Rechne zuerst ${qu(G, u)} : 10.`,
    extra: (G) => [m(G / 10, "Das sind nur die 10 % zusätzlich. 110 % sind das Ganze und 10 % dazu."), m(G - G / 10, "110 % sind mehr als das Ganze. Das Ergebnis muss größer als der Grundwert sein.")],
  },
  150: {
    p: 150, label: ["150 %"], div: 2, text: "150 % sind das Ganze und noch die Hälfte dazu. Rechne die Hälfte und addiere sie zum Ganzen.",
    calc: (G, u) => [`${qu(G, u)} : 2 = ${qu(r6(G / 2), u)}`, `${qu(G, u)} + ${qu(r6(G / 2), u)} = ${qu(r6(G * 1.5), u)}`],
    first: (G, u) => `sind 150 % das Ganze und die Hälfte dazu. Rechne zuerst ${qu(G, u)} : 2.`,
    extra: (G) => [m(G / 2, "Das sind nur 50 %. 150 % sind das Ganze und die Hälfte dazu."), m(G + 50, "Du hast 50 addiert. 50 % sind aber die Hälfte des Grundwerts.")],
  },
};

/** erster Tipp je Prozentsatz (mit den Zahlen der ersten Zeile) */
const KOPF_ASK: Record<number, (G: number, u: string) => string> = {
  10: (G, u) => `Welchen Bruch kennst du für 10 %? Wende ihn in der ersten Zeile auf ${qu(G, u)} an.`,
  25: (G, u) => `Welchen Bruch kennst du für 25 %? Wende ihn in der ersten Zeile auf ${qu(G, u)} an.`,
  50: (G, u) => `Welchen Bruch kennst du für 50 %? Wende ihn in der ersten Zeile auf ${qu(G, u)} an.`,
  75: (G, u) => `Welchen Bruch kennst du für 75 %? Wende ihn in der ersten Zeile auf ${qu(G, u)} an.`,
  1: (G, u) => `Welchen Bruch kennst du für 1 %? Wende ihn in der ersten Zeile auf ${qu(G, u)} an.`,
  5: (G, u) => `Wie viel sind 10 % von ${qu(G, u)}? Wie viel ist davon die Hälfte?`,
  15: (G, u) => `Wie viel sind 10 % von ${qu(G, u)}, wie viel 5 %?`,
  30: (G, u) => `Wie viel sind 10 % von ${qu(G, u)}? Wie oft brauchst du das für 30 %?`,
  2.5: (G, u) => `Wie viel sind 10 % von ${qu(G, u)}? Wie viel ist davon ein Viertel?`,
  110: (G, u) => `110 % sind das Ganze und noch ein Stück dazu. Welches Stück ist das bei ${qu(G, u)}?`,
  150: (G, u) => `150 % sind das Ganze und noch ein Stück dazu. Welches Stück ist das bei ${qu(G, u)}?`,
};

/** Bruch als Formel (nur wo es einen einfachen Bruch gibt) */
const KOPF_BRUCH: Record<number, string> = {
  10: "10\\,\\% = \\frac{1}{10}", 25: "25\\,\\% = \\frac{1}{4}", 50: "50\\,\\% = \\frac{1}{2}", 75: "75\\,\\% = \\frac{3}{4}", 1: "1\\,\\% = \\frac{1}{100}",
};

export function prozentwertKopf(level: Level, rng: Rng): Draft {
  const set = level === 1 ? [10, 25, 50] : level === 2 ? [5, 15, 30, 75] : [1, 2.5, 110, 150];
  const [p1, p2] = shuffle(rng, set);
  const items = [p1, p2].map((p) => {
    const k = KOPF[p];
    const u = pick(rng, PLAIN_UNITS.filter((x) => x !== "t"));
    const G = draw(() => k.div * randInt(rng, 1, level === 3 ? 30 : 20) * pick(rng, [1, 1, 10]), (g) => g >= 20 && (p !== 150 || g !== 100) && maxDec((g * p) / 100, level === 3 ? 1 : 0) && (u !== "€" || maxDec((g * p) / 100, 2)));
    const W = r6((G * p) / 100);
    return { k, u, G, W };
  });
  const first = items[0];
  return {
    steps: [{
      ...step(
        "Berechne im Kopf.",
        [...items.map(({ k, u, G, W }, row) => text(...k.label, ` von ${qu(G, u)} = `, ngap(W, u, [...(k.extra?.(G) ?? []).map((x) => ({ ...m(r6(x.value), x.message), row })), { ...m(r6(G - W), `Das ist der Rest. Gesucht sind ${pc(k.p)}.`), row }]))),
        ],
        KOPF_ASK[first.k.p](first.G, first.u),
        items.map(({ k, u, G, W }) => `${k.label.join("")} von ${qu(G, u)} sind ${qu(W, u)}.`).join(" "),
        `In der ersten Zeile ${first.k.first(first.G, first.u)}`,
      ),
      worked: [
        ...items.map(({ k, u, G }) => ({
          title: `${k.label.join("")} von ${qu(G, u)}`,
          text: k.text,
          ...(KOPF_BRUCH[k.p] ? { math: KOPF_BRUCH[k.p] } : {}),
          calc: k.calc(G, u),
        })),
      ],
    }],
  };
}

// prozentwert-sachaufgabe ----------------------------------------------------

interface RestCtx { key: string; u: string; G: number[]; t: (G: string, a: number, b: number) => string; q: string; a: [string, string]; others: string }

const REST_CTX: RestCtx[] = [
  { key: "schulweg", u: "Kinder", G: [80, 100, 120, 140, 160, 180, 200], t: (G, a, b) => `Von den ${G} Kindern des 7. Jahrgangs kommen ${a} % mit dem Bus und ${b} % mit dem Fahrrad. Der Rest geht zu Fuß.`, q: "Wie viele Kinder gehen zu Fuß?", a: ["Zu Fuß gehen ", "."], others: "Bus und Fahrrad" },
  { key: "lieblingsfach", u: "Jugendliche", G: [60, 80, 120, 150, 200, 240, 300], t: (G, a, b) => `Bei einer Umfrage unter ${G} Jugendlichen nennen ${a} % Sport und ${b} % Kunst als Lieblingsfach. Alle anderen nennen Mathe.`, q: "Wie viele nennen Mathe?", a: ["Mathe nennen ", "."], others: "Sport und Kunst" },
  { key: "taschengeld", u: "€", G: [20, 25, 30, 40, 50, 60], t: (G, a, b) => `Ida bekommt ${G} € Taschengeld im Monat. Sie gibt ${a} % für Kino und ${b} % für Snacks aus. Den Rest spart sie.`, q: "Wie viel Euro spart Ida?", a: ["Ida spart ", "."], others: "Kino und Snacks" },
  { key: "garten", u: "m²", G: [200, 250, 300, 400, 500, 600, 800], t: (G, a, b) => `Ein Garten ist ${G} m² groß. ${a} % davon sind Beete, ${b} % sind eine Terrasse. Der Rest ist Rasen.`, q: "Wie groß ist die Rasenfläche?", a: ["Der Rasen ist ", " groß."], others: "Beete und Terrasse" },
  { key: "speicher", u: "GB", G: [64, 128, 256], t: (G, a, b) => `Emils Handy hat ${G} GB Speicher. Fotos belegen ${a} %, Apps ${b} %. Der Rest ist frei.`, q: "Wie viel Speicher ist noch frei?", a: ["Frei sind noch ", "."], others: "Fotos und Apps" },
  { key: "test", u: "Punkte", G: [40, 50, 60, 80, 100], t: (G, a, b) => `Im Englischtest gibt es ${G} Punkte: ${a} % für den Hörteil, ${b} % für den Leseteil, den Rest für das Schreiben.`, q: "Wie viele Punkte gibt es für das Schreiben?", a: ["Für das Schreiben gibt es ", "."], others: "Hören und Lesen" },
];

interface RoundCtx { key: string; u: string; G: [number, number]; pt: [number, number]; t: (G: string, p: string) => string; q: string; a: [string, string] }

const ROUND_CTX: RoundCtx[] = [
  { key: "stadt", pt: [120, 250], u: "Einwohner", G: [18000, 95000], t: (G, p) => `Eine Stadt im Emsland hat ${G} Einwohner. ${p} davon sind jünger als 18 Jahre.`, q: "Wie viele Einwohner sind jünger als 18?", a: ["Jünger als 18 sind etwa ", "."] },
  { key: "wald", pt: [150, 400], u: "km²", G: [900, 3200], t: (G, p) => `Ein Landkreis ist ${G} km² groß. ${p} der Fläche sind Wald.`, q: "Wie viel km² Wald sind das?", a: ["Wald wächst auf etwa ", "."] },
  { key: "stadion", pt: [250, 480], u: "Plätze", G: [15000, 50000], t: (G, p) => `Ein Stadion hat ${G} Plätze. Beim letzten Spiel waren ${p} der Plätze besetzt.`, q: "Wie viele Plätze waren besetzt?", a: ["Besetzt waren etwa ", "."] },
  { key: "radweg", pt: [50, 400], u: "km", G: [180, 950], t: (G, p) => `Ein Radfernweg ist ${G} km lang. ${p} der Strecke führen durch Wald.`, q: "Wie viele Kilometer führen durch Wald?", a: ["Durch Wald führen etwa ", "."] },
  { key: "strom", pt: [50, 150], u: "kWh", G: [2100, 4800], t: (G, p) => `Familie Krüger verbraucht im Jahr ${G} kWh Strom. Auf den Kühlschrank entfallen ${p}.`, q: "Wie viele kWh verbraucht der Kühlschrank?", a: ["Der Kühlschrank verbraucht etwa ", "."] },
  { key: "schule", pt: [100, 480], u: "Kinder", G: [650, 1600], t: (G, p) => `Eine Gesamtschule hat ${G} Kinder. ${p} davon kommen mit dem Bus.`, q: "Wie viele kommen mit dem Bus?", a: ["Mit dem Bus kommen etwa ", "."] },
];

export function prozentwertSach(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const c = pick(rng, ROUND_CTX);
    const G = draw(() => randInt(rng, c.G[0], c.G[1]), (g) => g % 10 !== 0);
    const pt = draw(() => randInt(rng, 3, 480), (x) => x % 10 !== 0 && x % 5 !== 0 && x >= c.pt[0] && x <= c.pt[1]);
    const p = pt / 10;
    const exact = (G * pt) / 1000;
    const W = roundDiv(G * pt, 1000);
    const fl = Math.floor(exact);
    return {
      context: "runden: " + c.key,
      intro: [text(c.t(fmt(G), pc(p)))],
      steps: [{
        ...step(
          `${c.q} Runde auf eine ganze Zahl. Rechne mit dem Taschenrechner.`,
          [text(c.a[0], ngap(W, c.u, at(3, [
            { value: r6(exact), message: "Richtig gerechnet. Runde jetzt noch auf eine ganze Zahl.", remark: true },
            ...(fl !== W ? [m(fl, "Schau auf die erste Stelle nach dem Komma. Ab 5 wird aufgerundet.")] : []),
          ]).concat(at(1, [
            m(r6((G / p)), `Du hast durch ${nf(p)} geteilt. Teile durch 100 und nimm dann mal ${nf(p)}.`),
            m(G - W, `Das ist der Rest. Gesucht sind die ${pc(p)}.`),
          ])), 6), c.a[1])],
          `Gegeben sind G = ${fmt(G)} ${c.u} und p % = ${pc(p)}. Wie kommst du auf W, und wann rundest du?`,
          `Mit G = ${fmt(G)} ${c.u} und p % = ${pc(p)} ist W gleich ${nf(exact)} ${c.u}. Gerundet sind das ${fmt(W)} ${c.u}.`,
          `Du kannst über 1 % oder mit der Formel rechnen. Rechne zuerst ${fmt(G)} ${c.u} : 100 und runde erst am Ende.`,
        ),
        worked: [
          gegeben(G, c.u, p, " (gerundet auf eine ganze Zahl)", true),
          ...zweiWege(G, c.u, p, exact),
          wl("Runden", "Schau auf die erste Stelle nach dem Komma. Ab 5 wird aufgerundet, sonst abgerundet.", { calc: [`W ≈ ${fmt(W)} ${c.u}`] }),
          wl("Antwort", `${c.a[0]}${fmt(W)} ${c.u}${c.a[1]}`),
        ],
      }],
    };
  }
  if (level === 2 && rng() < 0.5) {
    const c = pick(rng, REST_CTX);
    const { G, a, b } = draw(() => {
      const a0 = pick(rng, [10, 15, 20, 25, 30, 35, 40, 45]);
      const b0 = pick(rng, [5, 10, 15, 20, 25, 30]);
      return { G: pick(rng, c.G), a: a0, b: b0 };
    }, (x) => x.G !== 100 && x.a + x.b <= 85 && x.a + x.b !== 50 && x.a !== x.b && (["Kinder", "Jugendliche", "Punkte"].includes(c.u) ? isInt((x.G * x.a) / 100) && isInt((x.G * x.b) / 100) : maxDec((x.G * x.a) / 100, 2) && maxDec((x.G * x.b) / 100, 2)));
    const rest = 100 - a - b;
    const W = r6((G * rest) / 100);
    const Wa = r6((G * a) / 100);
    const Wb = r6((G * b) / 100);
    return {
      context: "rest: " + c.key,
      intro: [text(c.t(qn(G, c.u), a, b))],
      steps: [{
        ...step(
          c.q,
          [text(c.a[0], ngap(W, c.u, [
            ...at(1, [m(r6(Wa + Wb), `Das sind ${c.others} zusammen. Gesucht ist der Rest.`), m(G - a - b, "Du hast Prozentsätze von einer Anzahl abgezogen. Rechne erst den Prozentsatz des Rests aus.")]),
            ...at(2, [m(rest, `${rest} % ist der Prozentsatz des Rests. Berechne noch ${rest} % von ${qd(G, c.u)}.`)]),
          ]), c.a[1]), { t: "strip", labels: [`${a} %`, `${b} %`, "Rest"], values: [a, b, rest], colors: ["blue", "coral", "green"], showValues: false, scale: true }],
          `Im Text stehen ${a} % und ${b} %. Wie viel Prozent bleiben bis 100 % übrig?`,
          `Für den Rest bleiben ${rest} %. ${rest} % von ${qd(G, c.u)} sind ${qu(W, c.u)}.`,
          `Rechne zuerst ${a} % + ${b} %. Was fehlt dann bis 100 %?`,
        ),
        worked: [
          wl("Gegeben und gesucht", `Gegeben: G = ${qx(G, c.u)} (entspricht 100 %). Im Text stehen ${a} % und ${b} %. Gesucht: W für den Rest. Dafür gibt es zwei Wege. Du brauchst nur einen davon.`),
          wl("Prozentsatz des Rests", "Alles zusammen sind 100 %. Ziehe ab, was im Text schon genannt ist.", { calc: [`100 % − ${a} % − ${b} % = ${rest} %`] }),
          ...zweiWege(G, c.u, rest, W),
          wl("Antwort", `${c.a[0]}${qx(W, c.u)}${c.a[1]}`),
        ],
      }],
    };
  }
  const ps = level === 1 ? [20, 25, 5, 30, 40, 60, 75] : [12, 15, 35, 45, 65, 8, 16, 24, 36, 85, 64, 18];
  let pick0 = pickPGW(rng, ps, 1);
  for (let t = 0; t < 200 && pick0.G === 100; t++) pick0 = pickPGW(rng, ps, 1);
  const { ctx, p, G, W, N } = pick0;
  const Gtxt = qn(G, ctx.u);
  const answer = text(ctx.aW(N)[0], ngap(W, ctx.u, at(1, wMist(G, p, W))), ctx.aW(N)[1]);
  const expl = `Das Ganze G ist ${qu(G, ctx.u)}. ${pc(p)} davon sind ${qu(W, ctx.u)}.`;
  const wlWays = [gegeben(G, ctx.u, p, "", true), ...zweiWege(G, ctx.u, p, W), wl("Antwort", `${ctx.aW(N)[0]}${qx(W, ctx.u)}${ctx.aW(N)[1]}`)];
  const hintW = `Gegeben ist G = ${qu(G, ctx.u)}, gesucht ist W. Wie kommst du von 100 % auf ${pc(p)}?`;
  const retryW = `Du kannst über 1 % oder mit der Formel rechnen. Rechne zuerst ${qu(G, ctx.u)} : 100.`;
  if (level === 1) {
    return {
      context: "prozentwert: " + ctx.key,
      intro: [text(ctx.w(Gtxt, nf(p), N))],
      steps: [
        {
          ...step(
            "Gib den Grundwert und den Prozentsatz an.",
            [text("Grundwert G = ", ngap(G, ctx.u, at(0, [m(W, "Das ist der gesuchte Teil. Der Grundwert ist das Ganze.")]))), text("Prozentsatz p % = ", pgap(p, at(1, [m(G, "Das ist der Grundwert. Der Prozentsatz hat das Prozentzeichen.")])))],
            `Im Text steht ${nf(p)} %. Welche Zahl ist das Ganze G, welche der Prozentsatz p %?`,
            `Das Ganze ist ${qu(G, ctx.u)}. Das entspricht 100 %. Davon sind ${pc(p)} gesucht.`,
            `Der Grundwert G ist die Menge, von der die ${pc(p)} genommen werden.`,
          ),
          worked: [
            wl("Grundwert G finden", "G ist das Ganze. Es entspricht 100 %. Die Prozente werden von dieser Menge genommen.", { calc: [`G = ${qx(G, ctx.u)}`] }),
            wl("Prozentsatz p % finden", "p % ist die Zahl mit dem Prozentzeichen im Text.", { calc: [`p % = ${pc(p)}`] }),
          ],
        },
        {
          ...step(ctx.qW(N), [answer, { t: "strip", labels: [pc(p), pc(100 - p)], values: [p, 100 - p], colors: ["green", "gray"], showValues: false, scale: true }], hintW, expl, retryW),
          worked: wlWays,
        },
      ],
    };
  }
  return {
    context: "prozentwert: " + ctx.key,
    intro: [text(ctx.w(Gtxt, nf(p), N))],
    steps: [{
      ...step(ctx.qW(N), [answer, { t: "strip", labels: [pc(p), pc(100 - p)], values: [p, 100 - p], colors: ["green", "gray"], showValues: false, scale: true }], hintW, expl, retryW),
      worked: wlWays,
    }],
  };
}

// prozentwert-mehrere --------------------------------------------------------


const AG_NAMES = ["Chor", "Robotik", "Schach", "Theater", "Fußball", "Schulgarten"];

export function prozentwertMehrere(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const G = pick(rng, [40, 60, 80, 120, 140, 160, 200]);
    const ags = shuffle(rng, AG_NAMES).slice(0, 4);
    const multi = rng() < 0.65;
    const ps = draw(() => ags.map(() => pick(rng, [5, 10, 15, 20, 25, 30, 35, 40, 45, 50])), (xs) => {
      const sum = xs.reduce((a, x) => a + x, 0);
      return (multi ? sum > 105 : sum === 100) && xs.every((x) => isInt((G * x) / 100)) && new Set(xs).size >= 3;
    });
    const sum = ps.reduce((s, x) => s + x, 0);
    const reasons = ["Kinder in mehreren AGs wurden mehrfach gezählt.", "Jedes Kind wurde nur in einer AG gezählt.", "Die AGs wurden zu groß gerechnet.", "Einige Kinder besuchen gar keine AG."];
    const counts = ps.map((x) => r6((G * x) / 100));
    const filled: Content = {
      t: "table", head: [["AG"], ["Anteil"], ["Anzahl"]],
      rows: [...ags.map((a, i) => [[a], [pc(ps[i])], [qx(counts[i], "Kinder")]]), [["zusammen"], [pc(sum)], [""]]],
    };
    return {
      context: "ag: " + (multi ? "mehrfach" : "einfach"),
      intro: [text(multi ? `An einer Umfrage zu den AGs nehmen ${G} Kinder teil. Jedes Kind nennt alle AGs, die es besucht.` : `An einer Umfrage zur Lieblings-AG nehmen ${G} Kinder teil. Jedes Kind nennt genau eine AG.`)],
      steps: [
        {
          ...step(
            "Berechne die Anzahl der Kinder je AG und die Summe der Prozentsätze.",
            [{
              t: "table", head: [["AG"], ["Anteil"], ["Anzahl"]],
              rows: [...ags.map((a, i) => [[a], [pc(ps[i])], [ngap((G * ps[i]) / 100, "Kinder", at(1, [m(r6(G / ps[i]), `Du hast durch ${ps[i]} geteilt. Teile durch 100 und nimm dann mal ${ps[i]}.`)]))]]), [["zusammen"], [pgap(sum, multi ? at(4, [m(100, "Addiere die Prozentsätze wirklich. Hier kommt nicht 100 % heraus.")]) : [])], [""]]],
            }],
            `Bei ${ags[0]} ist G = ${G} Kinder und p % = ${pc(ps[0])}. Wie rechnest du W aus?`,
            `Jede AG hat ihren Anteil von ${G} Kindern. Die Anteile ergeben zusammen ${pc(sum)}.`,
            `Du kannst über 1 % oder mit der Formel rechnen. Rechne zuerst ${G} Kinder : 100.`,
          ),
          worked: [
            wl("Gegeben und gesucht", `Gegeben: G = ${G} Kinder (entspricht 100 %) und die Anteile der AGs. Gesucht: W für jede AG und die Summe der Anteile. Dafür gibt es zwei Wege. Du brauchst nur einen davon.`),
            ...zweiWege(G, "Kinder", ps[0], counts[0], `Hier die Zeile ${ags[0]}. Teile durch 100 für 1 %, dann mal ${ps[0]}.${G % 100 ? " Der Wert für 1 % ist nur ein Rechenschritt und muss keine ganze Zahl sein." : ""}`),
            wl("Alle Zeilen", `Rechne die anderen AGs genauso, mit ${und(ps.slice(1).map(pc))}.`, { show: [filled] }),
            wl("Summe der Anteile", "Zähle alle Prozentsätze zusammen.", { calc: [`${ps.map(pc).join(" + ")} = ${pc(sum)}`] }),
          ],
        },
        {
          ...step(
            `Die Anteile ergeben zusammen ${sum} %. Welche Begründung passt?`,
            choiceRow([multi
              ? choiceM(rng, reasons[0], [
                [reasons[1], "Dann ergäben die Anteile zusammen genau 100 %."],
                [reasons[2], "Die Prozentsätze sind richtig gerechnet. Die Summe hat einen anderen Grund."],
                [reasons[3], "Kinder ohne AG machen die Summe kleiner als 100 %, nicht größer."],
              ])
              : choiceM(rng, reasons[1], [
                [reasons[0], "Mehrfach gezählt passt nur, wenn die Summe über 100 % liegt."],
                [reasons[2], "Die Summe ist genau 100 %. Hier wurde nichts zu groß gerechnet."],
                [reasons[3], "Dann läge die Summe unter 100 %."],
              ])], 1),
            `Wie oft darf eines der ${G} Kinder bei dieser Umfrage gezählt werden?`,
            multi ? `Ein Kind kann in mehreren AGs sein und wird dann mehrfach gezählt. Deshalb ergeben die Anteile ${sum} %.` : "Jedes Kind nennt genau eine AG. Alle Anteile zusammen sind das Ganze, also 100 %.",
            "Vergleiche die Summe mit 100 %. Was bedeutet das für die Kinder?",
          ),
          worked: [
            wl("Summe der Anteile", `Die Anteile ergeben ${sum} %. Das Ganze, also alle ${G} Kinder, sind 100 %.`, multi ? { calc: [`${sum} % > 100 %`] } : {}),
            wl("Begründung", multi ? "Jedes Kind darf alle AGs nennen, die es besucht. Dann wird ein Kind mehrfach gezählt, und die Summe liegt über 100 %." : "Jedes Kind nennt genau eine AG. Dann sind alle Anteile zusammen genau das Ganze, also 100 %."),
          ],
        },
      ],
    };
  }
  const c = pick(rng, MEHR_CTX);
  const n = level === 1 ? 3 : pick(rng, [3, 4]);
  const groups = c.groups.slice(0, n);
  const { G, ps } = draw(() => {
    const g = pick(rng, c.G);
    const xs: number[] = [];
    let left = 100;
    for (let i = 0; i < n - 1; i++) {
      const x = pick(rng, [5, 10, 15, 20, 25, 30, 35, 40, 45, 50].filter((v) => v <= left - 5 * (n - 1 - i)));
      xs.push(x);
      left -= x;
    }
    xs.push(left);
    return { G: g, ps: xs };
  }, (x) => x.G !== 100 && (level !== 2 || x.ps[n - 1] !== 50) && x.ps.every((pp) => pp >= 5 && (c.u === "€" ? maxDec((x.G * pp) / 100, 2) : isInt((x.G * pp) / 100))) && new Set(x.ps).size === n);
  const restIdx = level === 2 ? n - 1 : -1;
  const counts = ps.map((pp) => r6((G * pp) / 100));
  const rows: Inline[][][] = groups.map((g, i) => [
    [g],
    i === restIdx ? [pgap(ps[i], at(1, [m(100, "Das ist das Ganze. Wie viel Prozent bleiben für den Rest?"), m(100 - ps[i], "Das ist die Summe der genannten Anteile. Der Rest ist 100 % minus diese Summe.")]))] : [pc(ps[i])],
    [ngap(counts[i], c.u, at(restIdx >= 0 ? 2 : 1, [m(r6(G / ps[i]), `Du hast durch ${ps[i]} geteilt. Teile durch 100 und nimm dann mal ${ps[i]}.`), m(ps[i], `${ps[i]} ist der Prozentsatz. Berechne ${ps[i]} % von ${qd(G, c.u)}.`)]))],
  ]);
  rows.push([["zusammen"], ["100 %"], [ngap(G, c.u)]]);
  const filled: Content = {
    t: "table", head: [[""], ["Anteil"], [c.head]],
    rows: [...groups.map((g, i) => [[g], [pc(ps[i])], [qx(counts[i], c.u)]]), [["zusammen"], ["100 %"], [qx(G, c.u)]]],
  };
  return {
    context: "mehrere: " + c.key,
    intro: [text(c.t(qn(G, c.u)))],
    steps: [{
      ...step(
        level === 1 ? "Berechne die Werte für jede Gruppe und prüfe mit der Summe." : "Berechne den fehlenden Prozentsatz und alle Werte.",
        [{ t: "table", head: [[""], ["Anteil"], [c.head]], rows }],
        level === 1 ? `Bei ${groups[0]} ist G = ${qu(G, c.u)} und p % = ${pc(ps[0])}. Wie rechnest du W aus?` : `Alle Anteile zusammen sind 100 %. Welcher Anteil fehlt bei ${groups[groups.length - 1]}?`,
        (restIdx >= 0 ? `Der fehlende Anteil bei ${groups[restIdx]} ist ${ps[restIdx]} %. ` : "") + `Jeder Wert ist der Anteil von ${qd(G, c.u)}. Zusammen ergeben alle Werte ${qu(G, c.u)}.`,
        level === 1
          ? `Du kannst über 1 % oder mit der Formel rechnen. Rechne zuerst ${qu(G, c.u)} : 100.`
          : `Ziehe zuerst alle genannten Anteile von 100 % ab. Danach rechnest du die Zeile ${groups[0]}.`,
      ),
      worked: [
        wl("Gegeben und gesucht", `Gegeben: G = ${qx(G, c.u)} (entspricht 100 %) und die Anteile in der Tabelle. Gesucht: W für jede Gruppe${restIdx >= 0 ? " und der fehlende Anteil" : ""}. Dafür gibt es zwei Wege. Du brauchst nur einen davon.`),
        ...(restIdx >= 0 ? [wl("Fehlender Anteil", "Alle Anteile zusammen sind 100 %. Ziehe die genannten Anteile ab.", { calc: [`100 % − ${ps.slice(0, -1).map(pc).join(" − ")} = ${pc(ps[restIdx])}`] })] : []),
        ...zweiWege(G, c.u, ps[0], counts[0], `Hier die Zeile ${groups[0]}. Teile durch 100 für 1 %, dann mal ${ps[0]}.${G % 100 ? " Der Wert für 1 % ist nur ein Rechenschritt und muss keine ganze Zahl sein." : ""}`),
        wl("Alle Zeilen", `Rechne die anderen Gruppen genauso, mit ${und(ps.slice(1).map(pc))}. Zur Probe ergeben alle Werte zusammen G.`, { show: [filled], calc: [`${counts.map((x) => qx(x, c.u)).join(" + ")} = ${qx(G, c.u)}`] }),
      ],
    }],
  };
}

// prozentwert-formel (neu) ---------------------------------------------------

/** Sachsituation für Stufe 3 (kurzer Text, Frage, Antwortsatz); over = Prozentsatz über 100 % */
interface FormelSit { key: string; over: boolean; u: string; G: number[]; t: (G: string, p: string) => string; q: string; a: [string, string] }

const FORMEL_SIT: FormelSit[] = [
  { key: "fahrrad", over: true, u: "€", G: [20, 40, 50, 60, 80, 120, 200, 250], t: (G, p) => `Ein Fahrrad kostete ${G}. Nach der Preiserhöhung kostet es ${p} des alten Preises.`, q: "Wie viel kostet es jetzt?", a: ["Es kostet jetzt ", "."] },
  { key: "sparen", over: true, u: "€", G: [40, 60, 80, 100, 120, 200], t: (G, p) => `Mia hatte ${G} gespart. Nach dem Geburtstag hat sie ${p} davon.`, q: "Wie viel Geld hat Mia jetzt?", a: ["Mia hat jetzt ", "."] },
  { key: "weg", over: true, u: "m", G: [40, 60, 80, 120, 200, 240, 400], t: (G, p) => `Der Weg zur Schule ist ${G} lang. Der Weg zum Sportplatz ist ${p} so lang.`, q: "Wie lang ist der Weg zum Sportplatz?", a: ["Der Weg ist ", " lang."] },
  { key: "radtour", over: true, u: "km", G: [20, 40, 60, 80, 120, 200], t: (G, p) => `Die erste Radtour war ${G} lang. Die zweite Tour ist ${p} so lang.`, q: "Wie lang ist die zweite Tour?", a: ["Die zweite Tour ist ", " lang."] },
  { key: "chor", over: true, u: "Kinder", G: [40, 60, 80, 100, 120, 200], t: (G, p) => `Im Chor sangen früher ${G}. Heute sind es ${p} davon.`, q: "Wie viele Kinder singen heute im Chor?", a: ["Im Chor singen heute ", "."] },
  { key: "salz", over: false, u: "g", G: [40, 80, 120, 200, 240, 400, 800], t: (G, p) => `Eine Salzlösung wiegt ${G}. Davon sind ${p} Salz.`, q: "Wie viel Salz ist darin?", a: ["Darin sind ", " Salz."] },
  { key: "spende", over: false, u: "€", G: [20, 40, 60, 80, 120, 200], t: (G, p) => `Lena bekommt ${G} Taschengeld. Sie spendet ${p} davon.`, q: "Wie viel Geld spendet Lena?", a: ["Lena spendet ", "."] },
  { key: "tank", over: false, u: "l", G: [40, 80, 120, 200, 400, 800], t: (G, p) => `Ein Tank fasst ${G}. Er ist zu ${p} gefüllt.`, q: "Wie viel Liter sind im Tank?", a: ["Im Tank sind ", "."] },
  { key: "roller", over: false, u: "Kinder", G: [80, 120, 200, 240, 400, 800], t: (G, p) => `Eine Schule hat ${G}. ${p} davon kommen mit dem Roller.`, q: "Wie viele Kinder kommen mit dem Roller?", a: ["Mit dem Roller kommen ", "."] },
];

/** Formel für den Prozentwert als Bruch */
const FORMEL_W = "W = \\frac{G \\cdot p}{100}";

export function prozentwertFormel(level: Level, rng: Rng): Draft {
  let G: number;
  let p: number;
  let u: string;
  let sit: FormelSit | undefined;
  if (level === 1) {
    u = pick(rng, PLAIN_UNITS);
    G = pick(rng, [200, 300]);
    p = draw(() => randInt(rng, 2, 98), (x) => x !== 50);
  } else if (level === 2) {
    u = pick(rng, PLAIN_UNITS);
    ({ G, p } = draw(() => ({ G: pick(rng, [120, 150, 200, 240, 250, 300, 400, 500]), p: randInt(rng, 3, 95) }), (x) => x.p % 10 !== 0 && maxDec((x.G * x.p) / 100, 2)));
  } else {
    const over = rng() < 0.4;
    const withSit = rng() < 0.6;
    sit = withSit ? pick(rng, FORMEL_SIT.filter((s) => s.over === over)) : undefined;
    u = sit ? sit.u : pick(rng, PLAIN_UNITS);
    const count = u === "Kinder";
    const pList = over ? [110, 120, 125, 130, 140, 150, 160, 175] : [1.5, 2.5, 12.5, 7.5, 0.5, 4.5, 3.5, 17.5, 22.5];
    const gList = sit ? sit.G : over ? [20, 40, 60, 80, 100, 120, 200, 240] : [40, 60, 80, 120, 200, 240, 300, 400, 600, 800];
    ({ G, p } = draw(() => ({ G: pick(rng, gList), p: pick(rng, pList) }), (x) => x.G !== 100 && isInt(x.G * x.p) && maxDec((x.G * x.p) / 100, 2) && (!count || isInt((x.G * x.p) / 100))));
  }
  const W = r6((G * p) / 100);
  const Z = r6(G * p);
  const Gtxt = qu(G, u);
  const task = `Berechne ${pc(p)} von ${Gtxt} mit der Formel.`;
  const zeigeFormel: Content[] = [text("Formel für den Prozentwert"), { t: "math", tex: FORMEL_W }, text("G ist das Ganze, W ist der Prozentwert. p ist die Zahl vor dem Prozentzeichen, ohne %.")];
  const wMistF: Mistake[] = [
    m(Z, "Du hast vergessen, den Zähler durch 100 zu teilen."),
    m(G, "Das ist G. Teile den Zähler durch 100, nicht durch p."),
    m(r6(Z / 10), "Du hast durch 10 geteilt. Im Nenner steht 100."),
    m(r6(G - W), `Das ist der Rest. Gesucht sind ${pc(p)}.`),
  ];
  // row = Zeile des Lösungswegs, auf die die Fehlerkarte zeigt
  const at = (row: number, xs: Mistake[]): Mistake[] => xs.map((x) => ({ ...x, row }));
  const slotG = (row: number) => ngap(G, u, at(row, [m(p, "Das ist der Prozentsatz p. Im Zähler steht zuerst G."), m(W, "Das ist der gesuchte Wert W. G ist das Ganze.")]), 3);
  const slotP = (row: number) => ngap(p, undefined, at(row, [m(G, "Das ist G. Hier steht der Prozentsatz p."), m(100, "Die 100 steht schon im Nenner. Hier steht die Zahl vor dem Prozentzeichen.")]), 3);
  const slotZ = (row: number) => ngap(Z, u, at(row, [m(r6(G + p), "Im Zähler wird multipliziert, nicht addiert."), m(W, "Das ist schon das Ergebnis. Im Zähler steht G · p, geteilt wird erst im Bruch.")]), 3);
  const slotW = (row: number) => ngap(W, u, at(row, wMistF));
  const hintShow: Content[] = [text("Beispiel mit 10 % von 50 kg"), { t: "math", tex: "W = \\frac{50 \\cdot 10}{100}" }];

  if (level === 1) {
    return {
      context: "formel: " + u,
      intro: [text(task), ...zeigeFormel],
      steps: [
        {
          ...step(
            "Gib G und p % an.",
            [text("Grundwert G = ", ngap(G, u, [{ ...m(W, "Das ist der gesuchte Teil. Der Grundwert G ist das Ganze."), row: 1 }])), text("Prozentsatz p % = ", pgap(p, [{ ...m(G, "Das ist der Grundwert. Der Prozentsatz steht vor dem Prozentzeichen."), row: 1 }]))],
            `In „${pc(p)} von ${Gtxt}“: Welche Zahl ist das Ganze G? Welche steht vor dem Prozentzeichen?`,
            `G ist ${Gtxt} und p % ist ${pc(p)}.`,
            "Die Zahl nach „von“ ist das Ganze G. Die Zahl vor „von“ ist p %.",
          ),
          worked: [
            wl("Gegeben und gesucht", `Gegeben: G = ${Gtxt} (entspricht 100 %), p % = ${pc(p)}. Gesucht: W.`),
            wl("Eintragen", "Du trägst G und p % ein. G steht hinter dem Wort „von“, p % davor.", { calc: [`G = ${Gtxt}`, `p % = ${pc(p)}`] }),
          ],
        },
        {
          ...step(
            "Setze G und p in die Formel ein.",
            [{ t: "math", tex: "W = \\frac{\\slot{0} \\cdot \\slot{1}}{100}", slots: [slotG(1), slotP(1)] }],
            `Setze ${Gtxt} und ${pc(p)} in den Bruch ein. Wo kommt G hin, wo p?`,
            "Im Zähler stehen G und p, im Nenner steht 100.",
            "Der Zähler ist G mal p. Die Zahlen hast du im ersten Schritt eingetragen.",
          ),
          hintShow,
          worked: [
            wl("Formel", "Der Prozentwert W ist G mal p, geteilt durch 100.", { math: FORMEL_W }),
            wl("Formel einsetzen", `Du setzt G = ${qx(G, u)} und p = ${nf(p)} ein. Der Nenner bleibt 100.`, { math: `W = \\frac{${tq(G, u)} \\cdot ${tn(p)}}{100}` }),
          ],
        },
        {
          ...step(
            "Rechne W aus.",
            [{ t: "math", tex: `W = \\frac{${tq(G, u)} \\cdot ${tn(p)}}{100} = \\frac{\\slot{0}}{100} = \\slot{1}`, slots: [slotZ(0), slotW(1)] }],
            `Welche Zahl steht im Zähler, wenn du ${nf(G)} und ${nf(p)} verbindest? Was machst du danach?`,
            `Der Zähler ist G mal p. Geteilt durch 100 sind das ${qu(W, u)}.`,
            "Rechne zuerst den Zähler. Welche Rechenart steht zwischen G und p?",
          ),
          hintShow,
          worked: [
            wl("Zähler ausrechnen", "Du rechnest zuerst G mal p.", { calc: [`${qx(G, u)} · ${nf(p)} = ${qx(Z, u)}`] }),
            wl("Durch 100 teilen", "Du teilst den Zähler durch 100. Das ist der Prozentwert W.", { math: `W = \\frac{${tq(Z, u)}}{100} = ${tq(W, u)}` }),
            wl("Antwort", `${pc(p)} von ${Gtxt} sind ${qu(W, u)}.`),
          ],
        },
      ],
    };
  }

  const chain = level === 2
    ? { tex: "W = \\frac{\\slot{0} \\cdot \\slot{1}}{100} = \\frac{\\slot{2}}{100} = \\slot{3}", slots: [slotG(1), slotP(1), slotZ(2), slotW(2)] }
    : { tex: "W = \\frac{\\slot{0} \\cdot \\slot{1}}{100} = \\slot{2}", slots: [slotG(1), slotP(1), slotW(2)] };
  const over = p > 100;
  const answerText = sit ? `${sit.a[0]}${qu(W, u)}${sit.a[1]}` : `${pc(p)} von ${Gtxt} sind ${qu(W, u)}.`;
  const hint = sit ? `Im Text stehen ${Gtxt} und ${pc(p)}. Welche Zahl ist G, welche p?` : `In „${pc(p)} von ${Gtxt}“: Welche Zahl ist G, welche p? Setze G und p in die Formel ein.`;
  return {
    context: "formel: " + (sit ? sit.key : "plain"),
    intro: [text(sit ? sit.t(Gtxt, pc(p)) : task), ...zeigeFormel],
    steps: [{
      ...step(
        sit ? `${sit.q} Rechne mit der Formel.` : "Setze ein und rechne aus.",
        [{ t: "math", tex: chain.tex, slots: chain.slots }],
        hint,
        `Der Zähler ist G mal p. Geteilt durch 100 sind das ${qu(W, u)}.`,
        "Welche beiden Zahlen aus der Aufgabe stehen im Zähler? Was passiert mit dem Bruchstrich?",
      ),
      hintShow,
      worked: [
        gegeben(G, u, p),
        wl("Formel einsetzen", "Du setzt G und p in die Formel für W ein.", { math: `W = \\frac{G \\cdot p}{100} = \\frac{${tq(G, u)} \\cdot ${tn(p)}}{100}` }),
        wl("Ausrechnen", over ? "Du rechnest den Zähler aus und teilst durch 100. Bei mehr als 100 % ist W größer als G." : "Du rechnest den Zähler aus und teilst durch 100.", { math: `W = \\frac{${tq(Z, u)}}{100} = ${tq(W, u)}` }),
        wl("Antwort", answerText),
      ],
    }],
  };
}
