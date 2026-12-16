// Klasse 7 · Kapitel 2, Abschnitt 2.5 Zinsrechnung (siehe f7-k2-prozent.ts).

import type { Level, Mistake, Rng, WorkedLine } from "../types";
import { pick, randInt, shuffle, text } from "./util-k1b";
import { gcd, m } from "./util-k7b";
import { NAMES, alsoPct, dreisatz, egap, eur, fmt, mc, mkStep as step, nf, pc, pgap, roundDiv } from "./util-f7-k2";
import { Draft, draw, selM, matchM, isInt, r6, mr, saver } from "./f7-k2-basis";

/** Auswahl-Lücke, bei der jede Fehlermeldung auf eine Lösungsweg-Zeile zeigt */
const selR = (options: string[], answer: number, msg: (i: number) => string | null, row: number) => {
  const g = selM(options, answer, msg);
  return g.mistakes ? { ...g, mistakes: g.mistakes.map((x) => ({ ...x, row })) } : g;
};

// ===========================================================================
// 2.5 Zinsrechnung (Jahreszinsen; Zinsen werden kaufmännisch auf Cent gerundet)
// ===========================================================================

export interface ZCtx { key: string; kredit: boolean; t: (K: string, p: string, N: string) => string; K: [number, number] }

export const ZCTX: ZCtx[] = [
  { key: "sparbuch", kredit: false, t: (K, p, N) => `${N} zahlt ${K} auf ein Sparkonto ein. Die Bank zahlt ${p} Zinsen pro Jahr.`, K: [200, 5000] },
  { key: "konfirmation", kredit: false, t: (K, p, N) => `${N} legt ${K} Geldgeschenke für ein Jahr zu einem Zinssatz von ${p} an.`, K: [300, 3000] },
  { key: "opa", kredit: false, t: (K, p, N) => `Opa legt für ${N} ${K} auf einem Tagesgeldkonto an. Der Zinssatz beträgt ${p} p. a. (pro Jahr).`, K: [1000, 20000] },
  { key: "klassenkasse", kredit: false, t: (K, p) => `Die Klassenkasse der 7b (${K}) liegt ein Jahr lang auf einem Konto mit ${p} Zinsen.`, K: [150, 1200] },
  { key: "foerderverein", kredit: false, t: (K, p) => `Der Förderverein der Schule legt ${K} für ein Jahr fest an. Zinssatz: ${p} p. a. (pro Jahr).`, K: [1000, 20000] },
  { key: "kredit-familie", kredit: true, t: (K, p) => `Familie Schulz leiht sich ${K} für ein Jahr bei der Bank. Der Zinssatz beträgt ${p} p. a. (pro Jahr).`, K: [2000, 30000] },
  { key: "kredit-verein", kredit: true, t: (K, p) => `Ein Sportverein nimmt für neue Tore einen Kredit über ${K} für ein Jahr auf. Zinssatz: ${p} p. a. (pro Jahr).`, K: [5000, 40000] },
];


// ---- Hilfen für Tipps und Lösungswege -------------------------------------------------------------------------------

const TWO_WAYS = "Dafür gibt es zwei Wege. Du brauchst nur einen davon.";
/** Euro-Betrag (in Euro) ohne Einheit: ganze Euro ohne, sonst mit zwei Nachkommastellen; Bruchteile von Cent exakt */
export const eu = (x: number) => (isInt(r6(x) * 100) ? eur(Math.round(r6(x) * 100)).replace(" €", "") : nf(x));
/** Euro-Betrag (in Euro) als Text */
export const E = (x: number) => `${eu(x)} €`;
/** Cent → Text */
export const ec = (c: number) => E(c / 100);
/** Zahlentext → TeX (Komma, Tausenderabstand, Minus) */
const tx = (s: string) => s.replace(",", "{,}").replace(/[\s\u00a0\u202f\u2009]/g, "\\,").replace(/−/g, "-");
export const TE = (x: number) => `${tx(eu(x))}\\,\\text{€}`;
export const tn = (x: number) => tx(nf(x));
const aligned = (rows: string[]) => `\\begin{aligned}${rows.join(" \\\\ ")}\\end{aligned}`;

/** Merksatz zum kaufmännischen Runden auf Cent (Kapitelplan der Lehrkraft) */
export const ROUND_RULE = "Ist die dritte Stelle nach dem Komma 5 oder größer, rundest du auf. Sonst rundest du ab.";
/** Zinsen in Cent, kaufmännisch gerundet: K in Cent, pt in Zehntel-Prozent (ganzzahlig gerechnet) */
export const zinsCent = (K: number, pt: number) => roundDiv(K * pt, 1000);
/**
 * Hinweise zur Rundung, wenn exact (Cent, mit Nachkommastellen) auf Z (Cent) gerundet wird: ungerundet, abgeschnitten, falsch
 * aufgerundet, Null nach dem Komma verloren (323,064 → 323,64). Der Rechenweg stimmt, darum nur Anmerkungen (kosten keinen Versuch). base wird zu jedem Wert addiert (Kontostand).
 */
export function roundMist(exact: number, Z: number, row?: number, base = 0): Mistake[] {
  if (Z === exact) return [];
  const at = (value: number, message: string): Mistake => ({ ...mc(base + value, message), remark: true, ...(row === undefined ? {} : { row }) });
  const cut = Math.floor(exact);
  const lost = lostZero(exact);
  return [
    at(exact, "Richtig gerechnet. Runde noch auf Cent."),
    ...(cut !== Z ? [at(cut, `Das ist abgeschnitten, nicht gerundet. ${ROUND_RULE}`)] : [at(cut + 1, `Das ist aufgerundet. Die dritte Stelle nach dem Komma ist kleiner als 5, also rundest du ab.`)]),
    ...(lost === null || [Z, cut, cut + 1].includes(lost) ? [] : [at(lost, "Fast! Schau noch einmal auf den Taschenrechner: Nach dem Komma steht dort eine Null. Sie fehlt in deiner Zahl.")]),
  ];
}

/** Betrag (Cent), wenn beim Abschreiben die Null direkt nach dem Komma (323,064 → 323,64) oder an der zweiten Stelle (323,604 → 323,64) fehlt; null = keine Null */
function lostZero(exact: number): number | null {
  const tenths = r6(exact * 10); // Zehntel-Cent: drei Nachkommastellen in Euro
  if (!isInt(tenths)) return null;
  const places = tenths % 1000, first = Math.floor(places / 100), second = Math.floor(places / 10) % 10, third = places % 10;
  if (first && second) return null;
  return (tenths - places) / 10 + (first ? first * 10 + third : second * 10 + third);
}

/** Antwortsatz für Jahreszinsen */
export const zAns = (c: ZCtx, Zc: number) => (c.kredit ? `Nach einem Jahr sind ${ec(Zc)} Zinsen zu zahlen.` : `Nach einem Jahr gibt es ${ec(Zc)} Zinsen.`);

/** Dreisatz für Z (Prozent | Wert): 100 % ≙ K, dann 1 %, dann p % (exact in Cent, ohne Abrunden) */
export const dsZ = (K: number, p: number, exact: number) => dreisatz(["Prozent", "Wert"], [
  { left: ["100 %"], right: [ec(K)] },
  ...(p === 1 ? [{ left: ["1 %"], right: [ec(exact)], op: [": 100"] }] : [{ left: ["1 %"], right: [ec(K / 100)], op: [": 100"] }, { left: [pc(p)], right: [ec(exact)], op: [`· ${nf(p)}`] }]),
]);
/** Zeilen der Formel für Z als Bruch, eingesetzt (exact in Cent ohne Abrunden); lab = Name von Z; short: ohne allgemeine Formel; addTo: Kontostand K + Z */
const zRows = (K: number, p: number, exact: number, Z = exact, addTo = false, short = false, lab = "Z") => [
  ...(short
    ? [`${lab} &= \\frac{${TE(K / 100)} \\cdot ${tn(p)}}{100} = ${TE(exact / 100)}`]
    : [
      `${lab} &= \\frac{K \\cdot p}{100}`,
      `&= \\frac{${TE(K / 100)} \\cdot ${tn(p)}}{100}`,
      ...(p === 1 ? [] : [`&= \\frac{${TE(r6((K / 100) * p))}}{100}`]),
      `&= ${TE(exact / 100)}`,
    ]),
  ...(Z !== exact ? [`Z &\\approx ${TE(Z / 100)}`] : []),
  ...(addTo ? [`\\text{Kontostand} &= ${TE(K / 100)} + ${TE(Z / 100)} = ${TE((K + Z) / 100)}`] : []),
];
const fZ = (K: number, p: number, exact: number, Z = exact, addTo = false, short = false) => aligned(zRows(K, p, exact, Z, addTo, short));
/** Formel für beide Banken untereinander */
const fZ2 = (K: number, pA: number, zA: number, pB: number, zB: number) => aligned([...zRows(K, pA, zA, zA, false, false, "Z_{\\text{A}}"), ...zRows(K, pB, zB, zB, false, true, "Z_{\\text{B}}")]);
/** Rechenzeilen „Zinsen : Wert für 1 % = Faktor“ (mit Euro-Beträgen) */
const factorCalc = (Z: number, K: number, p: number) => ({
  calc: [`${ec(Z)} : ${ec(K / 100)} = ${nf(p)}`, `${nf(p)} · 1 % = ${nf(p)} %`],
});
/** Dreisatz für p (Wert | Prozent): K ≙ 100 %, dann 1 %, dann Z ≙ p % */
export const dsP = (K: number, Z: number, p: number) => dreisatz(["Wert", "Prozent"], [
  { left: [ec(K)], right: ["100 %"] },
  { left: [ec(K / 100)], right: ["1 %"], op: [": 100"] },
  { left: [ec(Z)], right: [pc(p)], op: [`· ${nf(p)}`] },
]);
const fP = (K: number, Z: number, p: number) => aligned([
  "p &= \\frac{Z}{K} \\cdot 100",
  `&= \\frac{${TE(Z / 100)}}{${TE(K / 100)}} \\cdot 100`,
  `&= ${tn(r6(p / 100))} \\cdot 100`,
  `&= ${alsoPct(tn(p))}`,
]);
/** Dreisatz für K (Prozent | Wert): s % ≙ W, dann 1 %, dann 100 % (s = p oder 100 + p) */
export const dsK = (s: number, W: number, K: number) => dreisatz(["Prozent", "Wert"], [
  { left: [pc(s)], right: [ec(W)] },
  { left: ["1 %"], right: [ec(K / 100)], op: [`: ${nf(s)}`] },
  { left: ["100 %"], right: [ec(K)], op: ["· 100"] },
]);
/** Formel für K aus den Zinsen */
const fK = (Z: number, p: number, K: number) => aligned([
  "K &= \\frac{Z \\cdot 100}{p}",
  `&= \\frac{${TE(Z / 100)} \\cdot 100}{${tn(p)}}`,
  `&= \\frac{${TE(Z)}}{${tn(p)}}`,
  `&= ${TE(K / 100)}`,
]);
/** Formel für K aus dem Endbetrag E (Kapital und Zinsen) */
const fKE = (Ec: number, p: number, K: number) => aligned([
  "K &= \\frac{E \\cdot 100}{100 + p}",
  `&= \\frac{${TE(Ec / 100)} \\cdot 100}{100 + ${tn(p)}}`,
  `&= \\frac{${TE(Ec)}}{${tn(100 + p)}}`,
  `&= ${TE(K / 100)}`,
]);

/** Kapital in Cent aus dem Bereich des Kontexts, Vielfaches von step Euro */
export const kIn = (rng: Rng, c: ZCtx, stepEur: number) => randInt(rng, Math.ceil(c.K[0] / stepEur), Math.floor(c.K[1] / stepEur)) * stepEur * 100;

export const zAnswer = (c: ZCtx) => (c.kredit ? "Zinsen, die zu zahlen sind: " : "Zinsen nach einem Jahr: ");


// zins-begriffe ---------------------------------------------------------------

const ZB_RIGHT = ["Kapital K", "Zinssatz p %", "Zinsen Z"];
/** Rückmeldung beim Zuordnen, je nach richtigem Begriff */
const ZB_WHY = [
  "Der angelegte oder geliehene Betrag ist das Kapital.",
  "Die Angabe mit % ist der Zinssatz.",
  "Die Zinsen sind der Betrag, der nach einem Jahr dazukommt.",
  "Kapital und Zinsen zusammen ergeben den Kontostand nach einem Jahr.",
];
const ZB_TITLE = ["Kapital", "Zinssatz", "Zinsen", "Kontostand"];
const ZB_TEXT = [
  "Das Kapital ist das Geld, das angelegt oder geliehen wird. Es ist das Ganze und entspricht 100 %.",
  "Der Zinssatz ist die Angabe mit %. Er sagt, wie viel Prozent vom Kapital die Zinsen für ein Jahr sind.",
  "Die Zinsen sind das Geld, das nach einem Jahr dazukommt. Bei einem Guthaben bekommst du sie, bei einem Kredit musst du sie zahlen.",
  "Der Kontostand besteht aus dem Kapital und den Zinsen zusammen.",
];
/** Lösungsweg zum Zuordnen: je Begriff eine Zeile (Reihenfolge wie ZB_WHY) */
const zbWorked = (calc: string[]): WorkedLine[] => calc.map((c, i) => ({ title: ZB_TITLE[i], text: ZB_TEXT[i], calc: [c] }));

export function zinsBegriffe(level: Level, rng: Rng): Draft {
  const N = pick(rng, NAMES);
  if (level === 1) {
    const K = randInt(rng, 2, 40) * 100 * pick(rng, [1, 1, 10]);
    const p = pick(rng, [1, 2, 3, 4, 5]);
    const Z = (K * p) / 100;
    const si = randInt(rng, 0, K <= 1500 ? 3 : 2);
    const s = [
      `${N} legt ${fmt(K)} € für ein Jahr zu ${p} % an und bekommt ${fmt(Z)} € Zinsen.`,
      `Die Bank zahlt ${N} für ${fmt(K)} € Guthaben nach einem Jahr ${fmt(Z)} € Zinsen. Der Zinssatz beträgt ${p} %.`,
      `Für einen Kredit über ${fmt(K)} € zahlt ein Verein nach einem Jahr ${fmt(Z)} € Zinsen, das sind ${p} %.`,
      `Die Klassenkasse (${fmt(K)} €) bringt bei ${p} % Zinsen nach einem Jahr ${fmt(Z)} €.`,
    ][si];
    const items = shuffle(rng, [{ l: "Kapital", r: 0 }, { l: "Zinssatz", r: 1 }, { l: "Zinsen", r: 2 }]);
    const vals = shuffle(rng, [{ l: `${fmt(K)} €`, r: 0 }, { l: `${p} %`, r: 1 }, { l: `${fmt(Z)} €`, r: 2 }]);
    return {
      context: "begriffe: satz" + si,
      intro: [text("Das Kapital ist das Geld, das angelegt oder geliehen wird. Die Zinsen sind das Geld, das nach einem Jahr dazukommt. Der Zinssatz sagt, wie viel Prozent vom Kapital das sind.")],
      steps: [
        {
          ...step(
            "Welcher Begriff der Prozentrechnung passt zu welchem Begriff der Zinsrechnung?",
            [matchM(items.map((i) => i.l), ["Grundwert G", "Prozentsatz p %", "Prozentwert W"], items.map((i) => i.r), (t) => ["Das Kapital ist das Ganze, auf das sich die Zinsen beziehen. Das ist der Grundwert.", "Der Zinssatz ist die Angabe mit %. Das ist der Prozentsatz.", "Die Zinsen sind der Teil, der dazukommt. Das ist der Prozentwert."][t], (t) => t)],
            "Welcher Begriff steht für das Ganze (100 %), welcher für den Teil davon?",
            "Kapital entspricht dem Grundwert, Zinssatz dem Prozentsatz und Zinsen dem Prozentwert.",
            "Welcher Begriff der Zinsrechnung bezeichnet das Ganze (100 %)?",
          ),
          worked: zbWorked(["Kapital K ≙ Grundwert G", "Zinssatz p % ≙ Prozentsatz p %", "Zinsen Z ≙ Prozentwert W"]),
        },
        {
          ...step(
            "Ordne die Angaben zu.",
            [text(s), matchM(vals.map((v) => v.l), ZB_RIGHT, vals.map((v) => v.r), (t) => ZB_WHY[t], (t) => t)],
            `Welcher der beiden Beträge ${fmt(K)} € und ${fmt(Z)} € ist ein Teil des anderen? Welche Angabe hat das %-Zeichen?`,
            `Kapital ${fmt(K)} €, Zinssatz ${p} %, Zinsen ${fmt(Z)} €.`,
            "Das Ganze (100 %) ist der größere Betrag. Wie heißt er in der Zinsrechnung?",
          ),
          worked: zbWorked([`K = ${fmt(K)} €`, `p % = ${p} %`, `Z = ${fmt(Z)} €`]),
        },
      ],
    };
  }
  if (level === 2) {
    const K = randInt(rng, 2, 90) * pick(rng, [10, 50, 100]);
    const p = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5, 0.5]);
    const Z = Math.round(K * p); // Cent (K in Euro ist ein Vielfaches von 10, p hat höchstens eine Nachkommastelle: ganzzahlig)
    const [a, b] = shuffle(rng, NAMES).slice(0, 2);
    const s = pick(rng, [
      { key: "geschwister", t: `${a} leiht ${b} ${eur(K * 100)} für ein Jahr. Nach einem Jahr gibt ${b} das Geld zurück und legt ${ec(Z)} dazu. Das sind ${pc(p)} des geliehenen Betrags.` },
      { key: "guthaben", t: `Auf ${a}s Konto liegen ${eur(K * 100)}. Die Bank zahlt ${pc(p)} pro Jahr und schreibt nach einem Jahr ${ec(Z)} gut.` },
      { key: "kredit", t: `${a}s Eltern leihen sich ${eur(K * 100)} von der Bank. Für das erste Jahr müssen sie ${ec(Z)} extra bezahlen, das sind ${pc(p)}.` },
      { key: "anlage", t: `Der Schulverein legt ${eur(K * 100)} für ein Jahr fest an und bekommt danach ${ec(Z)} dazu. Die Bank zahlt dafür ${pc(p)}.` },
    ]);
    const vals = shuffle(rng, [{ l: eur(K * 100), r: 0 }, { l: pc(p), r: 1 }, { l: ec(Z), r: 2 }]);
    return {
      context: "begriffe: " + s.key,
      intro: [text(s.t)],
      steps: [{
        ...step(
          "Ordne die Angaben den Begriffen zu.",
          [matchM(vals.map((v) => v.l), ZB_RIGHT, vals.map((v) => v.r), (t) => ZB_WHY[t], (t) => t)],
          `Welcher Betrag wird geliehen oder angelegt, ${eur(K * 100)} oder ${ec(Z)}? Welcher kommt nach einem Jahr dazu?`,
          `Das Kapital ist ${eur(K * 100)}, der Zinssatz ist ${pc(p)} und die Zinsen sind ${ec(Z)}.`,
          "Welche Angabe hat das %-Zeichen? Welcher Betrag ist ein Teil des anderen?",
        ),
        worked: zbWorked([`K = ${eur(K * 100)}`, `p % = ${pc(p)}`, `Z = ${ec(Z)}`]),
      }],
    };
  }
  const Kc = randInt(rng, 20, 600) * 1000 / pick(rng, [1, 2, 10]);
  const K = Math.round(Kc);
  const p = pick(rng, [1, 1.5, 2, 2.5, 3, 0.5, 1.2]);
  const Z = zinsCent(K, Math.round(p * 10));
  const E_ = K + Z;
  const s = pick(rng, [
    `${N} hatte ${ec(K)} auf dem Sparkonto. Die Bank zahlt ${pc(p)} pro Jahr und schreibt nach einem Jahr ${ec(Z)} gut. Jetzt hat ${N} ${ec(E_)}.`,
    `Nach einem Jahr zeigt ${N}s Konto ${ec(E_)}. Zu Beginn waren es ${ec(K)}. Die Bank zahlt ${pc(p)} pro Jahr, das brachte ${ec(Z)}.`,
  ]);
  const vals = shuffle(rng, [{ l: ec(K), r: 0 }, { l: pc(p), r: 1 }, { l: ec(Z), r: 2 }, { l: ec(E_), r: 3 }]);
  return {
    context: "begriffe: kontostand" + (s.startsWith("Nach") ? "2" : "1"),
    intro: [text(s)],
    steps: [{
      ...step(
        "Ordne die Angaben zu.",
        [matchM(vals.map((v) => v.l), [...ZB_RIGHT, "Kontostand nach einem Jahr (K + Z)"], vals.map((v) => v.r), (t) => ZB_WHY[t], (t) => t)],
        `Welche zwei der Beträge ${ec(K)}, ${ec(Z)} und ${ec(E_)} ergeben zusammen den dritten? Welche Angabe hat das %-Zeichen?`,
        `Kapital ${ec(K)} plus Zinsen ${ec(Z)} ergibt den Kontostand ${ec(E_)}. Der Zinssatz ist ${pc(p)}.`,
        "Das Kapital ist der Betrag am Anfang. Welcher der Beträge ist das?",
      ),
      worked: zbWorked([`K = ${ec(K)}`, `p % = ${pc(p)}`, `Z = ${ec(Z)}`, `K + Z = ${ec(K)} + ${ec(Z)} = ${ec(E_)}`]),
    }],
  };
}

// zins-jahreszinsen -----------------------------------------------------------

export function jahreszinsen(level: Level, rng: Rng): Draft {
  const c = pick(rng, ZCTX);
  const N = pick(rng, NAMES);
  let K: number; // Cent
  let pt: number; // Zehntel-Prozent
  if (level === 1) {
    K = kIn(rng, c, 100);
    pt = pick(rng, [20, 20, 30, 40]); // kein 1 %: sonst entfiele Schritt 2 (Schrittzahl variiert)
  } else if (level === 2) {
    K = kIn(rng, c, 10);
    pt = pick(rng, [5, 15, 23, 12, 8, 25, 17, 9, 35]);
  } else {
    pt = pick(rng, [5, 9, 12, 15, 21, 18, 23, 7, 13]);
    const needRound = rng() < 0.9;
    const kStep = 1000 / gcd(pt, 1000);
    K = needRound ? draw(() => randInt(rng, c.K[0] * 100, c.K[1] * 100), (k) => (k * pt) % 1000 !== 0) : kStep * randInt(rng, Math.ceil((c.K[0] * 100) / kStep), Math.floor((c.K[1] * 100) / kStep));
  }
  const exact = (K * pt) / 1000; // Cent
  const Z = zinsCent(K, pt);
  const p = pt / 10;
  const twoWays = K % 100 === 0; // nur dann hat 1 % höchstens zwei Nachkommastellen: sonst nur die Formel
  const floorRow = twoWays ? 3 : 2; // Zeile „Auf Cent runden“ im Lösungsweg (Stufe 3)
  const zMist = [
    ...roundMist(exact, Z, floorRow),
    { ...mc(K + Z, c.kredit ? "Das ist schon der Rückzahlungsbetrag. Gefragt sind nur die Zinsen." : "Das ist schon der Kontostand. Gefragt sind nur die Zinsen."), row: 1 },
    { ...mc(roundDiv(K * 10, pt), `Du hast durch ${nf(p)} geteilt. Rechne erst 1 % (durch 100), dann mal ${nf(p)}.`), row: 1 },
  ];
  const expl = `${pc(p)} von ${ec(K)} sind ${Z !== exact ? `${ec(exact)}. Auf Cent gerundet sind das ${ec(Z)}.` : `${ec(Z)}.`}`;
  if (level === 1) {
    return {
      context: "zinsen: " + c.key,
      intro: [text(c.t(eur(K), pc(p), N))],
      steps: [
        {
          ...step(
            "Berechne zuerst 1 % des Kapitals.",
            [text(`1 % von ${eur(K)} = `, egap(K / 100, [{ ...mc(K / 10, "Das ist der zehnte Teil. 1 % ist der hundertste Teil."), row: 1 }]))],
            `Das Kapital ${eur(K)} entspricht 100 %. Wie kommst du von 100 % auf 1 %?`,
            `1 % von ${ec(K)} sind ${ec(K / 100)}.`,
            `1 % ist der hundertste Teil von 100 %. Welcher Teil von ${eur(K)} ist das?`,
          ),
          worked: [
            { title: "Gegeben und gesucht", text: `Gegeben: K = ${ec(K)}. Gesucht: 1 % von K. Das Kapital entspricht 100 %.` },
            { title: "Auf 1 % rechnen", text: "Teile durch 100.", show: [dreisatz(["Prozent", "Wert"], [{ left: ["100 %"], right: [ec(K)] }, { left: ["1 %"], right: [ec(K / 100)], op: [": 100"] }])] },
          ],
        },
        ...(p === 1 ? [] : [{
          ...step(
            `Wie viel Euro Zinsen ${c.kredit ? "fallen" : "gibt es"} nach einem Jahr${c.kredit ? " an" : ""}?`,
            [text(zAnswer(c), egap(Z, zMist))],
            `Du kennst 1 % von ${eur(K)} und suchst ${pc(p)}. Wie kommst du dorthin?`,
            `${pc(p)} von ${ec(K)} sind ${ec(Z)}, das ist ${nf(p)} mal 1 %.`,
            `Du kennst den Wert für 1 %. Wie viele 1 % sind ${pc(p)}?`,
          ),
          worked: [
            { title: "Gegeben und gesucht", text: `Gegeben: K = ${ec(K)}, p % = ${pc(p)}. Gesucht: Z. Du kennst schon 1 %.` },
            { title: "Auf p % rechnen", text: `${pc(p)} sind ${nf(p)} mal 1 %. Du rechnest mal ${nf(p)}.`, show: [dsZ(K, p, exact)] },
            { title: "Antwort", text: zAns(c, Z) },
          ],
        }]),
      ],
    };
  }
  const floorLine: WorkedLine[] = Z !== exact ? [{ title: "Auf Cent runden", text: `Zinsen werden kaufmännisch auf Cent gerundet. ${ROUND_RULE}`, calc: [`Z ≈ ${ec(Z)}`] }] : [];
  const worked: WorkedLine[] = [
    { title: "Gegeben und gesucht", text: `Gegeben: K = ${ec(K)}, p % = ${pc(p)}. Gesucht: Z.${twoWays ? ` ${TWO_WAYS}` : ""}` },
    ...(twoWays ? [{ title: "Weg 1: Dreisatz", text: `Das Kapital ${ec(K)} entspricht 100 %. Du rechnest auf 1 % und dann mal ${nf(p)}, denn ${pc(p)} sind ${nf(p)} mal 1 %.`, show: [dsZ(K, p, exact)] }] : []),
    { title: twoWays ? "Weg 2: Formel" : "Formel", text: "Du setzt K und p in die Formel ein.", math: fZ(K, p, exact) },
    ...floorLine,
    { title: "Antwort", text: zAns(c, Z) },
  ];
  return {
    context: "zinsen: " + c.key,
    intro: [text(c.t(eur(K), pc(p), N))],
    steps: [{
      ...step(
        `Berechne die Jahreszinsen.${level === 3 ? " Runde auf Cent." : ""}`,
        [text(zAnswer(c), egap(Z, zMist))],
        `Was ist gegeben, was ist gesucht? Das Kapital ${eur(K)} entspricht 100 %.`,
        expl,
        level === 3
          ? `Wie kommst du von den 100 % auf ${pc(p)}? Runde erst ganz am Ende, nicht schon bei den Zwischenwerten.`
          : `Wie viel Euro sind 1 % von ${eur(K)}? Wie kommst du von 1 % auf ${pc(p)}?`,
      ),
      worked,
    }],
  };
}

// zins-zinssatz ---------------------------------------------------------------

export function zinssatz(level: Level, rng: Rng): Draft {
  const N = pick(rng, NAMES);
  if (level === 3) {
    const c = pick(rng, [
      { key: "auto", t: (K: string, R: string) => `Für den Kauf eines Autos leiht sich Frau Müller ${K} für ein Jahr. Nach einem Jahr zahlt sie ${R} zurück.` },
      { key: "kueche", t: (K: string, R: string) => `Familie Öztürk finanziert eine neue Küche mit einem Kredit über ${K}. Nach einem Jahr zahlt sie ${R} zurück.` },
      { key: "roller", t: (K: string, R: string) => `Herr Lange leiht sich ${K} für einen Motorroller. Nach einem Jahr sind ${R} zurückzuzahlen.` },
      { key: "geschwister", t: (K: string, R: string) => `${N} leiht der großen Schwester ${K} für ein Jahr. Nach einem Jahr bekommt ${N} ${R} zurück.` },
    ]);
    const pt = c.key === "geschwister" ? pick(rng, [10, 15, 20, 25, 30, 40, 50]) : pick(rng, [35, 42, 55, 69, 89, 75, 48, 62, 39, 25, 30, 20]);
    const K = c.key === "geschwister" ? randInt(rng, 2, 30) * 1000 : c.key === "roller" ? randInt(rng, 3, 8) * 50000 : randInt(rng, 4, 40) * 50000;
    const Z = (K * pt) / 1000;
    const R = K + Z;
    const p = pt / 10;
    return {
      context: "rueckzahlung: " + c.key,
      intro: [text(c.t(eur(K), ec(R)))],
      steps: [{
        ...step(
          "Berechne die Zinsen und den Zinssatz.",
          [text("Zinsen: ", egap(Z, [{ ...mc(R, "Das ist der ganze Rückzahlungsbetrag. Die Zinsen sind nur der Teil, der dazukommt."), row: 1 }])), text("Zinssatz: ", pgap(p, [{ ...m(r6(100 + p), "Das sind 100 % plus der Zinssatz. Die Rückzahlung enthält auch das Kapital. Ziehe 100 % ab."), row: 3 }, ...mr((Z * 100) / R, "Das Kapital ist der geliehene Betrag, nicht der Rückzahlungsbetrag.").map((x) => ({ ...x, row: 2 })), { ...m(Z / 100, "Das sind die Zinsen in Euro. Wie viel Prozent vom Kapital sind das?"), row: 2 }]))],
          `Die Rückzahlung ${ec(R)} besteht aus zwei Teilen. Welche zwei sind das, und welcher Teil sind die Zinsen?`,
          `Die Rückzahlung ohne das Kapital ergibt die Zinsen. Das sind ${ec(Z)}, also ${pc(p)} von ${ec(K)}.`,
          `Für den Zinssatz entspricht das Kapital ${eur(K)} den 100 %. Wie viel Euro sind 1 %?`,
        ),
        worked: [
          { title: "Gegeben und gesucht", text: `Gegeben: K = ${ec(K)}, Rückzahlung ${ec(R)}. Gesucht: Z und p %. ${TWO_WAYS}` },
          { title: "Zinsen", text: "Die Rückzahlung enthält das Kapital und die Zinsen. Du ziehst das Kapital ab.", calc: [`Z = ${ec(R)} − ${ec(K)} = ${ec(Z)}`] },
          { title: "Weg 1: Dreisatz", text: `Das Kapital ${ec(K)} entspricht 100 %. Du rechnest auf 1 %. Dann teilst du die Zinsen durch den Wert für 1 %.`, calc: factorCalc(Z, K, p).calc, show: [dsP(K, Z, p)] },
          { title: "Weg 2: Formel", text: "Du setzt Z und K in die Formel ein.", math: fP(K, Z, p) },
          { title: "Antwort", text: `Die Zinsen betragen ${ec(Z)}. Der Zinssatz beträgt ${pc(p)}.` },
        ],
      }],
    };
  }
  const c = pick(rng, ZCTX);
  let K: number;
  let pt: number;
  if (level === 1) {
    K = randInt(rng, c.kredit ? 20 : 2, 60) * 10000;
    pt = pick(rng, [10, 20, 30, 40, 50]);
  } else {
    K = draw(() => randInt(rng, 10, 800) * pick(rng, [1000, 100]), (k) => k >= (c.kredit ? 200000 : 10000));
    pt = pick(rng, [5, 8, 12, 15, 25, 18, 7, 9, 13, 22]);
  }
  const Z = (K * pt) / 1000;
  if (!isInt(Z)) return zinssatz(level, rng);
  const p = pt / 10;
  const intro = c.kredit
    ? `${c.key === "kredit-verein" ? "Ein Sportverein" : "Familie Schulz"} leiht sich ${eur(K)} für ein Jahr und zahlt dafür ${ec(Z)} Zinsen.`
    : pick(rng, [`${N} hat ${eur(K)} ein Jahr lang angelegt und ${ec(Z)} Zinsen bekommen.`, `Für ein Guthaben von ${eur(K)} schreibt die Bank nach einem Jahr ${ec(Z)} Zinsen gut.`]);
  return {
    context: "zinssatz: " + c.key,
    intro: [text(intro)],
    steps: [{
      ...step(
        "Berechne den Zinssatz.",
        [text("Zinssatz: ", pgap(p, [...mr(K / Z, "Du hast Kapital und Zinsen vertauscht. Teile die Zinsen durch das Kapital und nimm mal 100.").map((x) => ({ ...x, row: 2 })), { ...m(Z / 100, "Das sind die Zinsen in Euro. Wie viel Prozent vom Kapital sind das?"), row: 1 }]))],
        `Was ist gegeben, was ist gesucht? ${eur(K)} entsprechen 100 %.`,
        `${ec(Z)} sind ${pc(p)} von ${ec(K)}.`,
        `Wie viel Euro sind 1 % von ${eur(K)}? Vergleiche diesen Betrag mit den Zinsen.`,
      ),
      worked: [
        { title: "Gegeben und gesucht", text: `Gegeben: K = ${ec(K)}, Z = ${ec(Z)}. Gesucht: p %. ${TWO_WAYS}` },
        { title: "Weg 1: Dreisatz", text: `Das Kapital ${ec(K)} entspricht 100 %. Du rechnest auf 1 %. Dann teilst du die Zinsen durch den Wert für 1 %.`, calc: factorCalc(Z, K, p).calc, show: [dsP(K, Z, p)] },
        { title: "Weg 2: Formel", text: "Du setzt Z und K in die Formel ein.", math: fP(K, Z, p) },
        { title: "Antwort", text: `Der Zinssatz beträgt ${pc(p)}.` },
      ],
    }],
  };
}

// zins-kapital ----------------------------------------------------------------

export function zinsKapital(level: Level, rng: Rng): Draft {
  const N = pick(rng, NAMES);
  if (level === 3) {
    const pt = pick(rng, [10, 20, 30, 40, 50, 20, 30]); // ganze Prozent: Teiler 101 bis 105 statt 101,5
    const K = randInt(rng, 2, 60) * 10000; // ganze Hunderter: 1 % ≙ glatter Eurobetrag
    const End = (K * (1000 + pt)) / 1000;
    const p = pt / 10;
    const s = pick(rng, [
      { key: "konto", t: `${N} hat Geld ein Jahr lang zu ${pc(p)} angelegt. Jetzt sind mit Zinsen ${ec(End)} auf dem Konto.` },
      { key: "festgeld", t: `Nach einem Jahr Festgeld zu ${pc(p)} zahlt die Bank dem Schulverein ${ec(End)} aus (Kapital und Zinsen).` },
      { key: "kredit", t: `Ein Kredit zu ${pc(p)} wird nach einem Jahr mit ${ec(End)} zurückgezahlt (Kredit und Zinsen).` },
    ]);
    return {
      context: "endbetrag: " + s.key,
      intro: [text(s.t)],
      steps: [{
        ...step(
          s.key === "kredit" ? "Wie groß war der Kredit (das Kapital) am Anfang?" : "Wie groß war das Kapital am Anfang?",
          [text("Kapital: ", egap(K, [
            { ...mc(Math.round(End - (End * pt) / 1000), `Du hast ${pc(p)} vom Endbetrag abgezogen. Die ${pc(p)} beziehen sich aber auf das Kapital am Anfang. Der Endbetrag entspricht ${nf(100 + p)} %.`), row: 1 },
            { ...mc(Math.floor(End - (End * pt) / 1000), `Du hast ${pc(p)} vom Endbetrag abgezogen. Der Endbetrag entspricht ${nf(100 + p)} %.`), row: 1 },
            { ...mc(Math.round((End * pt) / 1000), `Das sind ${pc(p)} vom Endbetrag. Die ${pc(p)} gelten aber für das Kapital am Anfang, nicht für den Endbetrag.`), row: 1 },
          ]))],
          `Was ist gegeben, was ist gesucht? Zu wie viel Prozent des Kapitals gehört der Endbetrag ${eur(End)}?`,
          `Der Endbetrag ${ec(End)} entspricht ${nf(100 + p)} % des Kapitals. Daraus folgt das Kapital ${ec(K)}.`,
          `Der Endbetrag entspricht ${nf(100 + p)} %. Wie viel Euro sind dann 1 %?`,
        ),
        worked: [
          { title: "Gegeben und gesucht", text: `Gegeben: Endbetrag E (Kapital und Zinsen zusammen) = ${ec(End)}, p % = ${pc(p)}. Gesucht: K. ${TWO_WAYS}` },
          { title: "Weg 1: Dreisatz", text: `Das Kapital entspricht 100 %, dazu kommen ${pc(p)} Zinsen. Der Endbetrag entspricht also ${nf(100 + p)} %. Du rechnest auf 1 % und dann auf 100 %.`, show: [dsK(100 + p, End, K)] },
          { title: "Weg 2: Formel", text: "Der Endbetrag entspricht 100 % + p %. Diese Summe steht im Nenner.", math: fKE(End, p, K) },
          { title: "Antwort", text: `Das Kapital am Anfang war ${ec(K)}.` },
        ],
      }],
    };
  }
  const c = pick(rng, ZCTX.filter((x) => !x.kredit));
  let K: number;
  let pt: number;
  if (level === 1) {
    pt = pick(rng, [20, 20, 30, 40, 50]); // kein 1 %: sonst entfiele Schritt 1 (Schrittzahl variiert)
    K = draw(() => kIn(rng, c, 50), (k) => isInt((k * pt) / 1000 / (pt / 10)));
  } else {
    pt = pick(rng, [8, 15, 12, 25, 5]);
    K = draw(() => kIn(rng, c, 100), (k) => isInt((k * pt) / 1000));
  }
  const Z = (K * pt) / 1000;
  const p = pt / 10;
  const kMist = [mc(Math.round((Z * pt) / 1000), `Du hast ${pc(p)} von den Zinsen berechnet. Die Zinsen sind schon die ${pc(p)}, gesucht sind 100 %.`), mc(Math.round(Z * 100), `Teile erst durch ${nf(p)} (1 %), dann mal 100.`)].filter((x) => x.value >= 10);
  const intro = ({
    sparbuch: `${N} bekommt für das Sparguthaben bei ${pc(p)} Zinssatz nach einem Jahr ${ec(Z)} Zinsen.`,
    konfirmation: `${N} hat Geldgeschenke zu ${pc(p)} angelegt und bekommt nach einem Jahr ${ec(Z)} Zinsen.`,
    opa: `Opa hat für ${N} Geld zu ${pc(p)} angelegt. Nach einem Jahr gibt es ${ec(Z)} Zinsen.`,
    klassenkasse: `Die Klassenkasse der 7b bringt bei ${pc(p)} Zinssatz nach einem Jahr ${ec(Z)} Zinsen.`,
    foerderverein: `Der Förderverein erhält für sein Festgeld zu ${pc(p)} nach einem Jahr ${ec(Z)} Zinsen.`,
  } as Record<string, string>)[c.key];
  if (level === 1) {
    return {
      context: "kapital: " + c.key,
      intro: [text(intro)],
      steps: [
        ...(p === 1 ? [] : [{
          ...step(
            "Wie viel Euro sind 1 % des Kapitals?",
            [text(`${pc(p)} ≙ ${ec(Z)}`), text("1 % ≙ ", egap(Z / p, [{ ...mc(Z * p, `Von ${pc(p)} auf 1 % teilst du, du multiplizierst nicht.`), row: 1 }]))],
            `Die Zinsen ${ec(Z)} gehören zu ${pc(p)}. Wie kommst du von ${pc(p)} auf 1 %?`,
            `${ec(Z)} : ${nf(p)} = ${ec(Z / p)}, das ist 1 % des Kapitals.`,
            `${pc(p)} sind ${nf(p)} gleiche Teile. Wie groß ist ein Teil?`,
          ),
          worked: [
            { title: "Gegeben und gesucht", text: `Gegeben: ${pc(p)} ≙ ${ec(Z)}. Gesucht: 1 %, dann das Kapital K.` },
            { title: "Auf 1 % rechnen", text: `Teile durch ${nf(p)}.`, show: [dreisatz(["Prozent", "Wert"], [{ left: [pc(p)], right: [ec(Z)] }, { left: ["1 %"], right: [ec(Z / p)], op: [`: ${nf(p)}`] }])] },
          ],
        }]),
        {
          ...step(
            "Wie groß ist das Kapital?",
            [text("100 % ≙ ", egap(K, kMist.map((x) => ({ ...x, row: 1 }))))],
            p === 1 ? `Die Zinsen ${eur(Z)} entsprechen 1 %. Wie kommst du auf 100 %?` : `Du kennst 1 % ≙ ${eur(Z / p)}. Wie kommst du auf 100 %?`,
            `${p === 1 ? `Die Zinsen ${ec(Z)} entsprechen schon 1 %.` : `1 % sind ${ec(Z / p)}.`} Das Kapital ist das Hundertfache, also ${ec(K)}.`,
            "Wie viele 1 % sind 100 %?",
          ),
          worked: [
            { title: "Gegeben und gesucht", text: p === 1 ? `Gegeben: 1 % ≙ ${ec(Z)}. Gesucht: K, das entspricht 100 %.` : `Gegeben: 1 % ≙ ${ec(Z / p)}. Gesucht: K, das entspricht 100 %.` },
            { title: "Auf 100 % rechnen", text: "Das Kapital ist das Hundertfache von 1 %. Du rechnest mal 100.", show: [dsK(p, Z, K)] },
            { title: "Antwort", text: `Das Kapital beträgt ${ec(K)}.` },
          ],
        },
      ],
    };
  }
  const px = r6(p * 10);
  const decDiv = !isInt(p);
  return {
    context: "kapital: " + c.key,
    intro: [text(intro)],
    steps: [{
      ...step(
        "Wie groß ist das Kapital?",
        [text("Kapital: ", egap(K, kMist.map((x) => ({ ...x, row: 1 }))))],
        `Was ist gegeben, was ist gesucht? Die Zinsen ${eur(Z)} entsprechen ${pc(p)} vom Kapital.`,
        `${pc(p)} entsprechen ${ec(Z)}. Daraus folgt 1 % und dann das Kapital ${ec(K)}.`,
        `Wie viel Euro sind 1 %, wenn ${pc(p)} genau ${ec(Z)} entsprechen?`,
      ),
      worked: [
        { title: "Gegeben und gesucht", text: `Gegeben: p % = ${pc(p)}, Zinsen Z = ${ec(Z)}. Gesucht: K. ${TWO_WAYS}` },
        {
          title: "Weg 1: Dreisatz",
          text: `Die Zinsen ${ec(Z)} entsprechen ${pc(p)}. Du rechnest auf 1 % und dann auf 100 %.${decDiv ? ` Beide Zahlen mal 10 macht aus ${nf(p)} die ${nf(px)} und aus ${ec(Z)} die ${ec(Z * 10)}.` : ""}`,
          ...(decDiv ? { calc: [`${eu(r6(Z / 10))} € : ${nf(px)} = ${ec(Z / p)}`] } : {}),
          show: [dsK(p, Z, K)],
        },
        { title: "Weg 2: Formel", text: "Du setzt Z und p in die Formel ein.", math: fK(Z, p, K) },
        { title: "Antwort", text: `Das Kapital beträgt ${ec(K)}.` },
      ],
    }],
  };
}

// zins-kontostand -------------------------------------------------------------

export function kontostand(level: Level, rng: Rng): Draft {
  const N = pick(rng, NAMES);
  if (level === 3) {
    const K = randInt(rng, 20, 500) * 1000;
    const sv = saver(rng, N);
    const [p1, p2] = draw(() => [pick(rng, [10, 15, 20, 25, 30, 35, 40]), pick(rng, [10, 15, 20, 25, 30, 35, 40])], ([a, b]) => a !== b);
    const x1 = (K * p1) / 1000;
    const Z1 = zinsCent(K, p1);
    const K1 = K + Z1;
    const x2 = (K1 * p2) / 1000;
    const Z2 = zinsCent(K1, p2);
    const K2 = K1 + Z2;
    return {
      context: "zwei-jahre: " + sv.key,
      intro: [text(`${sv.who} legt ${eur(K)} für zwei Jahre an. Im 1. Jahr gibt es ${pc(p1 / 10)} Zinsen, im 2. Jahr ${pc(p2 / 10)}. Die Zinsen bleiben auf dem Konto.`)],
      steps: [{
        ...step(
          "Berechne den Kontostand nach jedem Jahr. Runde die Zinsen auf Cent.",
          [
            text("nach dem 1. Jahr: ", egap(K1, [{ ...mc(Z1, "Das sind nur die Zinsen. Addiere sie zum Kapital."), row: 1 }])),
            text("nach dem 2. Jahr: ", egap(K2, [{ ...mc(K1 + zinsCent(K, p2), "Im 2. Jahr bringt auch das Geld Zinsen, das im 1. Jahr dazukam. Rechne die Zinsen vom Kontostand nach dem 1. Jahr."), row: 2 }, ...roundMist(x2, Z2, 2, K1), { ...mc(K + zinsCent(K, p1 + p2), "Im 2. Jahr bringt auch das Geld Zinsen, das im 1. Jahr dazukam. Rechne die Zinsen vom Kontostand nach dem 1. Jahr."), row: 2 }])),
          ],
          `Wie viel Euro Zinsen bringen ${eur(K)} bei ${pc(p1 / 10)}, und wie hoch ist dann der Kontostand?`,
          `Im 1. Jahr gibt es ${ec(Z1)} Zinsen, der Kontostand ist ${ec(K1)}. Im 2. Jahr gibt es ${ec(Z2)} Zinsen, der Kontostand ist ${ec(K2)}.`,
          `Im 2. Jahr rechnest du die Zinsen vom neuen Kontostand, nicht von ${eur(K)}.`,
        ),
        worked: [
          { title: "Gegeben und gesucht", text: `Gegeben: K = ${ec(K)}, im 1. Jahr ${pc(p1 / 10)}, im 2. Jahr ${pc(p2 / 10)}. Gesucht: der Kontostand nach jedem Jahr.` },
          { title: "1. Jahr, Zinsen und Kontostand", text: `Du rechnest die Zinsen vom Kapital und addierst sie.${Z1 !== x1 ? ` Zinsen werden auf Cent gerundet. ${ROUND_RULE}` : ""}`, math: fZ(K, p1 / 10, x1, Z1, true) },
          { title: "2. Jahr, Zinsen und Kontostand", text: `Am Ende des 1. Jahres liegen ${ec(K1)} auf dem Konto. Im 2. Jahr bringt auch das Geld Zinsen, das im 1. Jahr dazukam.${Z2 !== x2 ? ` Wieder wird auf Cent gerundet. ${ROUND_RULE}` : ""}`, math: fZ(K1, p2 / 10, x2, Z2, true, true) },
          { title: "Antwort", text: `Nach dem 1. Jahr sind es ${ec(K1)}, nach dem 2. Jahr ${ec(K2)}.` },
        ],
      }],
    };
  }
  if (level === 2) {
    const [a, b] = shuffle(rng, NAMES).slice(0, 2);
    const K = randInt(rng, 10, 95) * 100;
    const pt = pick(rng, [10, 20, 30, 40, 50, 25, 15]);
    const exact = (K * pt) / 1000;
    const Z = zinsCent(K, pt);
    const thing = pick(rng, ["einen Rucksack", "ein Konzertticket", "ein Videospiel", "neue Fußballschuhe", "ein Buch", "einen Kopfhörer"]);
    const p = pt / 10;
    const floorLine: WorkedLine[] = Z !== exact ? [{ title: "Auf Cent runden", text: `Zinsen werden kaufmännisch auf Cent gerundet. ${ROUND_RULE}`, calc: [`Z ≈ ${ec(Z)}`] }] : [];
    const addRow = 3 + floorLine.length;
    return {
      context: "leihen: " + thing,
      intro: [text(`${a} möchte ${thing} kaufen und leiht sich dafür ${eur(K)} von ${b} für ein Jahr. ${b} verlangt ${pc(pt / 10)} Zinsen.`)],
      steps: [{
        ...step(
          `Wie viel Euro muss ${a} nach einem Jahr insgesamt zurückzahlen?${isInt((K * pt) / 1000) ? "" : " Runde die Zinsen auf Cent."}`,
          [text("Rückzahlung: ", egap(K + Z, [{ ...mc(Z, "Das sind nur die Zinsen. Das geliehene Geld muss auch zurück."), row: addRow }, { ...mc(K + (pt / 10) * 100, `Du hast ${nf(pt / 10)} € addiert. Es sind ${pc(pt / 10)} von ${eur(K)}.`), row: 1 }, ...roundMist(exact, Z, 3, K)]))],
          `Was ist gegeben, was ist gesucht? Wie viel sind ${pc(p)} von ${eur(K)}, und was kommt dazu?`,
          `Die Zinsen sind ${ec(Z)}. Dazu kommt das geliehene Geld, zusammen ${ec(K + Z)}.`,
          pt === 10 ? `Der Zinssatz ist 1 %. Wie viel ist der hundertste Teil von ${eur(K)}?` : `Wie viel Euro sind 1 % von ${eur(K)}? Wie kommst du von 1 % auf ${pc(p)}?`,
        ),
        worked: [
          { title: "Gegeben und gesucht", text: `Gegeben: K = ${ec(K)}, p % = ${pc(p)}. Gesucht: die Rückzahlung. Du rechnest erst die Zinsen Z. ${TWO_WAYS}` },
          { title: "Weg 1: Dreisatz", text: pt === 10 ? `Das Kapital ${ec(K)} entspricht 100 %. Du rechnest auf 1 %. Das ist schon der Zinssatz.` : `Das Kapital ${ec(K)} entspricht 100 %. Du rechnest auf 1 % und dann mal ${nf(p)}.`, show: [dsZ(K, p, exact)] },
          { title: "Weg 2: Formel", text: "Du setzt K und p in die Formel ein.", math: fZ(K, p, exact) },
          ...floorLine,
          { title: "Rückzahlung", text: "Zum geliehenen Geld kommen die Zinsen dazu.", calc: [`${ec(K)} + ${ec(Z)} = ${ec(K + Z)}`] },
          { title: "Antwort", text: `${a} muss nach einem Jahr ${ec(K + Z)} zurückzahlen.` },
        ],
      }],
    };
  }
  const c = pick(rng, ZCTX);
  const K = kIn(rng, c, 50);
  const pt = pick(rng, [10, 20, 30, 40, 50]);
  const Z = (K * pt) / 1000;
  const p = pt / 10;
  return {
    context: "kontostand: " + c.key,
    intro: [text(c.t(eur(K), pc(pt / 10), N))],
    steps: [
      {
        ...step(
          `Wie viel Euro Zinsen ${c.kredit ? "fallen" : "gibt es"} nach einem Jahr${c.kredit ? " an" : ""}?`,
          [text("Zinsen: ", egap(Z, [{ ...mc(K + Z, "Das ist schon der neue Betrag. Gefragt sind erst die Zinsen."), row: 1 }]))],
          pt === 10 ? `Das Kapital ${eur(K)} entspricht 100 %. Wie kommst du auf 1 %?` : `Das Kapital ${eur(K)} entspricht 100 %. Wie kommst du auf 1 % und dann auf ${pc(p)}?`,
          `${pc(p)} von ${ec(K)} sind ${ec(Z)}.`,
          pt === 10 ? `Wie rechnest du von 100 % auf 1 %? Das Gleiche machst du mit ${eur(K)}.` : `Rechne zuerst 1 % von ${eur(K)} aus. Wie viele 1 % sind ${pc(p)}?`,
        ),
        worked: [
          { title: "Gegeben und gesucht", text: `Gegeben: K = ${ec(K)}, p % = ${pc(p)}. Gesucht: Z. ${TWO_WAYS}` },
          { title: "Weg 1: Dreisatz", text: pt === 10 ? `Das Kapital ${ec(K)} entspricht 100 %. Du rechnest auf 1 %. Das ist schon der Zinssatz.` : `Das Kapital ${ec(K)} entspricht 100 %. Du rechnest auf 1 % und dann mal ${nf(p)}.`, show: [dsZ(K, p, Z)] },
          { title: "Weg 2: Formel", text: "Du setzt K und p in die Formel ein.", math: fZ(K, p, Z) },
          { title: "Antwort", text: zAns(c, Z) },
        ],
      },
      {
        ...step(
          c.kredit ? "Wie viel muss nach einem Jahr zurückgezahlt werden?" : "Wie hoch ist das Guthaben nach einem Jahr?",
          [text(c.kredit ? "Rückzahlung: " : "Guthaben: ", egap(K + Z, [{ ...mc(K - Z, c.kredit ? "Die Zinsen kommen zum geliehenen Geld dazu. Du darfst nicht abziehen." : "Die Zinsen kommen zum Kapital dazu. Du darfst nicht abziehen."), row: 1 }, { ...mc(Z, "Das sind nur die Zinsen."), row: 1 }]))],
          c.kredit ? `Muss nach einem Jahr mehr oder weniger als ${eur(K)} zurückgezahlt werden?` : `Hat das Konto nach einem Jahr mehr oder weniger als ${eur(K)}?`,
          `${ec(K)} plus ${ec(Z)} ergibt ${ec(K + Z)}.`,
          `Die Zinsen kommen zum ${c.kredit ? "geliehenen Geld" : "Kapital"} dazu. Welche Rechenart gehört zu „dazukommen“?`,
        ),
        worked: [
          { title: "Gegeben und gesucht", text: `Gegeben: K = ${ec(K)}, Z = ${ec(Z)}. Gesucht: ${c.kredit ? "die Rückzahlung" : "das Guthaben"} nach einem Jahr.` },
          { title: c.kredit ? "Rückzahlung" : "Guthaben", text: c.kredit ? `Zum geliehenen Geld ${ec(K)} kommen ${ec(Z)} Zinsen dazu.` : `Zum Kapital ${ec(K)} kommen ${ec(Z)} Zinsen dazu.`, calc: [`${ec(K)} + ${ec(Z)} = ${ec(K + Z)}`] },
          { title: "Antwort", text: c.kredit ? `Nach einem Jahr müssen ${ec(K + Z)} zurückgezahlt werden.` : `Nach einem Jahr sind ${ec(K + Z)} auf dem Konto.` },
        ],
      },
    ],
  };
}

// zins-angebote-vergleichen ---------------------------------------------------

/** Gebührenvergleich: Bank mit Gebühr hat den höheren Zinssatz; swap vertauscht die Rollen von Bank A und Bank B (ohne Zufallsverbrauch) */
function feeBlock(K: number, pHigh: number, pLow: number, fee: number, swap: boolean) {
  const rA = swap ? pLow : pHigh;
  const rB = swap ? pHigh : pLow;
  const gA = swap ? 0 : fee;
  const gB = swap ? fee : 0;
  const zA = zinsCent(K, rA);
  const zB = zinsCent(K, rB);
  const eA = zA - gA;
  const eB = zB - gB;
  const fb = swap ? "Bank B" : "Bank A";
  const ob = swap ? "Bank A" : "Bank B";
  const zf = swap ? zB : zA;
  const ef = swap ? eB : eA;
  const eo = swap ? eA : eB;
  const rf = swap ? rB : rA;
  const bank = (name: string, r: number, g: number) => `${name} ${pc(r / 10)} ${g ? `mit ${ec(g)} Gebühr` : "ohne Gebühr"}`;
  const lines = (what: string): WorkedLine[] => [
    { title: "Gegeben und gesucht", text: `Gegeben: K = ${ec(K)}, ${bank("Bank A", rA, gA)}, ${bank("Bank B", rB, gB)}. Gesucht: ${what}. ${TWO_WAYS}` },
    { title: "Weg 1: Dreisatz", text: "Das Kapital entspricht 100 %. Du rechnest für beide Banken auf 1 % und dann auf den Zinssatz.", show: [dsZ(K, rA / 10, zA), dsZ(K, rB / 10, zB)] },
    { title: "Weg 2: Formel", text: "Du setzt K und p für beide Banken in die Formel ein.", math: fZ2(K, rA / 10, zA, rB / 10, zB) },
    { title: "Ertrag", text: `Bei ${fb} ziehst du die Gebühr von den Zinsen ab. Bei ${ob} ist der Ertrag gleich den Zinsen, also ${ec(eo)}.`, calc: [`${ec(zf)} − ${ec(fee)} = ${ec(ef)}`] },
  ];
  /** Fehlerhinweis „Gebühr vergessen“ für die Lücke von Bank A bzw. B (Zeile Ertrag) */
  const forgot = (bankIsA: boolean, msg: string) => ((bankIsA ? gA : gB) ? [{ ...mc((bankIsA ? eA : eB) + fee, msg), row: 3 }] : undefined);
  return { rA, rB, zA, zB, eA, eB, fb, ob, zf, ef, eo, rf, lines, forgot };
}

const BANKS = ["Bank A", "Bank B"];

export function angebote(level: Level, rng: Rng): Draft {
  const N0 = pick(rng, NAMES);
  const sv = saver(rng, N0);
  const N = sv.who;
  if (level === 3) {
    if (rng() < 0.65) {
      const K = randInt(rng, 5, 100) * 10000;
      // Varianten: vertauschte Sätze (gleich) · Mittelwert · verschiedene Summen, damit jede Antwort vorkommt
      const variant = pick(rng, ["swap", "mid", "free"]);
      const [a0, b0, c0, d0] = draw(() => {
        const x = pick(rng, [10, 15, 20, 25, 30, 35, 40]);
        const y = pick(rng, [10, 15, 20, 25, 30, 35, 40]);
        if (variant === "swap") return [x, y, y, x];
        if (variant === "mid") return [x, y, (x + y) / 2, (x + y) / 2];
        return [x, y, pick(rng, [10, 15, 20, 25, 30, 35, 40]), pick(rng, [10, 15, 20, 25, 30, 35, 40])];
      }, ([x, y, u, v]) => x !== y && isInt(u) && isInt(v) && !(x === u && y === v) && (variant !== "free" || (u !== v && x + y !== u + v)));
      // Angebote zufällig auf Bank A und B verteilen (sonst wäre beim Mittelwert-Angebot immer B besser)
      const [a, b, c, d] = variant !== "swap" && rng() < 0.5 ? [c0, d0, a0, b0] : [a0, b0, c0, d0];
      const end = (p1: number, p2: number) => {
        const k1 = K + zinsCent(K, p1);
        return k1 + zinsCent(k1, p2);
      };
      const eA = end(a, b);
      const eB = end(c, d);
      /** Endbetrag, wenn die Zinsen jedes Jahr abgeschnitten statt gerundet werden */
      const endCut = (p1: number, p2: number) => {
        const k1 = K + Math.floor((K * p1) / 1000);
        return k1 + Math.floor((k1 * p2) / 1000);
      };
      const upMist = (e: number, p1: number, p2: number): Mistake[] => (endCut(p1, p2) !== e ? [{ ...mc(endCut(p1, p2), `Das ist abgeschnitten, nicht gerundet. ${ROUND_RULE}`), remark: true }] : []);
      const cmp = eA > eB ? 0 : eB > eA ? 1 : 2;
      /** Zeilen für eine Bank: 1. Jahr, 2. Jahr */
      const bankLines = (bank: string, p1: number, p2: number): WorkedLine[] => {
        const x1 = (K * p1) / 1000;
        const Z1 = zinsCent(K, p1);
        const k1 = K + Z1;
        const x2 = (k1 * p2) / 1000;
        const Z2 = zinsCent(k1, p2);
        return [
          { title: `${bank}, 1. Jahr`, text: `Du rechnest die Zinsen vom Kapital und addierst sie.${Z1 !== x1 ? ` Zinsen werden auf Cent gerundet. ${ROUND_RULE}` : ""}`, math: fZ(K, p1 / 10, x1, Z1, true, bank !== "Bank A") },
          { title: `${bank}, 2. Jahr`, text: `Der Kontostand ${ec(k1)} ist jetzt das Kapital.${Z2 !== x2 ? ` Wieder wird auf Cent gerundet. ${ROUND_RULE}` : ""}`, math: fZ(k1, p2 / 10, x2, Z2, true, true) },
        ];
      };
      return {
        context: "zwei-jahre: " + sv.key,
        intro: [text(`${N} will ${eur(K)} für zwei Jahre anlegen. Die Zinsen bleiben auf dem Konto. Bank A zahlt im 1. Jahr ${pc(a / 10)}, im 2. Jahr ${pc(b / 10)}. Bank B zahlt im 1. Jahr ${pc(c / 10)}, im 2. Jahr ${pc(d / 10)}.`)],
        steps: [{
          ...step(
            "Berechne das Guthaben nach zwei Jahren. Runde die Zinsen jedes Jahr auf Cent. Welche Bank ist besser?",
            [
              text("Bank A: ", egap(eA, [{ ...mc(K + zinsCent(K, a + b), "Im 2. Jahr bringt auch das Geld Zinsen, das im 1. Jahr dazukam."), row: 2 }, ...upMist(eA, a, b).map((x) => ({ ...x, row: 2 }))])),
              text("Bank B: ", egap(eB, [{ ...mc(K + zinsCent(K, c + d), "Im 2. Jahr bringt auch das Geld Zinsen, das im 1. Jahr dazukam."), row: 4 }, ...upMist(eB, c, d).map((x) => ({ ...x, row: 4 }))])),
              text("Besser ist ", selR(["Bank A", "Bank B", "keine, beide gleich"], cmp, (i) => (i === 2 ? "Die beiden Endbeträge sind nicht gleich hoch." : "Vergleiche die beiden Beträge nach zwei Jahren. Welcher ist größer?"), 5), "."),
            ],
            `Wie hoch ist der Kontostand bei Bank A nach dem 1. Jahr? Rechne erst nur dieses Jahr mit ${eur(K)}.`,
            `Bank A hat nach dem 1. Jahr ${ec(K + zinsCent(K, a))} und nach dem 2. Jahr ${ec(eA)}. Bank B hat nach dem 1. Jahr ${ec(K + zinsCent(K, c))} und nach dem 2. Jahr ${ec(eB)}.${cmp === 2 ? " Die Reihenfolge der Zinssätze spielt keine Rolle." : ""}`,
            `Im 2. Jahr rechnest du die Zinsen vom neuen Kontostand, nicht von ${eur(K)}.`,
          ),
          worked: [
            { title: "Gegeben und gesucht", text: `Gegeben: K = ${ec(K)}, Bank A ${pc(a / 10)} und ${pc(b / 10)}, Bank B ${pc(c / 10)} und ${pc(d / 10)}. Gesucht: der Kontostand nach zwei Jahren.` },
            ...bankLines("Bank A", a, b),
            ...bankLines("Bank B", c, d),
            { title: "Vergleich", text: cmp === 2 ? `Beide Banken kommen auf ${ec(eA)}. Die Reihenfolge der Zinssätze spielt keine Rolle.` : `Bank ${cmp === 0 ? "A" : "B"} ist besser, denn ${ec(cmp === 0 ? eA : eB)} sind mehr als ${ec(cmp === 0 ? eB : eA)}.` },
          ],
        }],
      };
    }
    const general = rng() < 0.3;
    const aWins = !general && rng() < 0.6; // Bank mit Gebühr gewinnt
    const { K, fee, pA, pB } = draw(() => ({ K: randInt(rng, 3, 100) * 10000, fee: pick(rng, [5, 8, 10, 12, 15, 20]) * 100, pA: pick(rng, [20, 25, 30, 35]), pB: pick(rng, [8, 10, 12, 15]) }), (x) => {
      const a = zinsCent(x.K, x.pA) - x.fee;
      const b = zinsCent(x.K, x.pB);
      return a >= 100 && Math.abs(a - b) >= 50 && (a > b) === aWins && (!general || x.K <= 200000);
    });
    const nK = K / 10000;
    const swap = nK % 2 === 1; // aus dem gezogenen Kapital: welche Bank die Gebühr hat
    const trueClaim = Math.floor(nK / 2) % 2 === 1; // bei der allgemeinen Aussage: wahre oder falsche Fassung
    const fs = feeBlock(K, pA, pB, fee, swap);
    const claim = general
      ? (trueClaim ? "Eine Gebühr kann den Vorteil eines höheren Zinssatzes aufheben." : "Ein hoher Zinssatz ist immer das bessere Angebot.")
      : `Hier ist ${fs.fb} trotz Gebühr das bessere Angebot.`;
    const claimOk = general ? trueClaim : aWins;
    const best = fs.eA > fs.eB ? "Bank A" : "Bank B";
    const verdict = claimOk
      ? (general ? "Die Gebühr hebt hier den Vorteil des höheren Zinssatzes auf. Die Aussage stimmt." : "Die Aussage stimmt.")
      : (general ? "Ein hoher Zinssatz allein reicht nicht. Die Gebühr zählt mit. Die Aussage stimmt nicht." : "Die Aussage stimmt nicht.");
    return {
      context: "aussage: " + sv.key,
      intro: [text(`${N} will ${eur(K)} für ein Jahr anlegen. ${swap
        ? `Bank A bietet ${pc(fs.rA / 10)} Zinsen ohne Gebühr. Bank B bietet ${pc(fs.rB / 10)} Zinsen, verlangt aber ${eur(fee)} Kontogebühr.`
        : `Bank A bietet ${pc(fs.rA / 10)} Zinsen, verlangt aber ${eur(fee)} Kontogebühr. Bank B bietet ${pc(fs.rB / 10)} ohne Gebühr.`} ${pick(rng, NAMES.filter((x) => x !== N0))} meint: „${claim}“`)],
      steps: [{
        ...step(
          "Berechne den Ertrag bei beiden Banken und beurteile die Aussage.",
          [
            text("Ertrag Bank A: ", egap(fs.eA, fs.forgot(true, "Die Gebühr musst du noch abziehen."))),
            text("Ertrag Bank B: ", egap(fs.eB, fs.forgot(false, "Die Gebühr musst du noch abziehen."))),
            text("Die Aussage ", selR(["stimmt", "stimmt nicht"], claimOk ? 0 : 1, () => `Vergleiche die beiden Erträge, bei ${fs.fb} Zinsen minus Gebühr.`, 4), "."),
          ],
          `Welche Angaben von ${fs.fb} brauchst du bei ${eur(K)}, um den Ertrag zu berechnen?`,
          `${fs.fb} bringt ${ec(fs.zf)} Zinsen, nach der Gebühr bleiben ${ec(fs.ef)}. ${fs.ob} bringt ${ec(fs.eo)}. ${fs.ef > fs.eo ? "Hier gewinnt die Bank mit Gebühr, bei großen Beträgen fällt die Gebühr kaum ins Gewicht." : "Bei kleinen Beträgen kann eine Gebühr den höheren Zinssatz auffressen."}`,
          `Wie viel Euro sind 1 % von ${eur(K)}? Wie viele davon brauchst du für ${pc(fs.rf / 10)} bei ${fs.fb}?`,
        ),
        worked: [
          ...fs.lines("der Ertrag beider Banken"),
          { title: "Aussage prüfen", text: `${best} bringt mehr, nämlich ${ec(Math.max(fs.eA, fs.eB))} statt ${ec(Math.min(fs.eA, fs.eB))}. ${verdict}` },
        ],
      }],
    };
  }
  const K = randInt(rng, 4, 100) * 10000;
  if (level === 1) {
    const [pA, pB] = draw(() => [pick(rng, [5, 8, 10, 12, 15, 18, 20, 25]), pick(rng, [5, 8, 10, 12, 15, 18, 20, 25])], ([x, y]) => x !== y);
    const zA = zinsCent(K, pA);
    const zB = zinsCent(K, pB);
    return {
      context: "zinsvergleich: " + sv.key,
      intro: [text(`${N} will ${eur(K)} für ein Jahr anlegen. Bank A bietet ${pc(pA / 10)} Zinsen, Bank B ${pc(pB / 10)}.`)],
      steps: [{
        ...step(
          "Berechne die Zinsen bei beiden Banken. Welche Bank ist besser?",
          [text("Zinsen Bank A: ", egap(zA, [{ ...mc(K + zA, "Das ist schon der Kontostand. Gefragt sind nur die Zinsen."), row: 1 }])), text("Zinsen Bank B: ", egap(zB, [{ ...mc(K + zB, "Das ist schon der Kontostand. Gefragt sind nur die Zinsen."), row: 1 }])), text("Besser ist ", selR(BANKS, zA > zB ? 0 : 1, () => "Vergleiche die beiden Zinserträge. Bei gleichem Kapital bringt der höhere Zinssatz mehr.", 3), ".")],
          `Beide Banken rechnen mit ${eur(K)}. Was ist bei beiden gleich, was ist verschieden?`,
          `Bank A bringt ${ec(zA)}, Bank B bringt ${ec(zB)}. Die Bank mit den höheren Zinsen ist besser.`,
          pA === 10
            ? `Der Zinssatz von Bank A ist 1 %. Wie viel ist der hundertste Teil von ${eur(K)}?`
            : `Wie viel Euro sind 1 % von ${eur(K)}? Wie viele davon brauchst du für ${pc(pA / 10)} bei Bank A?`,
        ),
        worked: [
          { title: "Gegeben und gesucht", text: `Gegeben: K = ${ec(K)}, Bank A ${pc(pA / 10)}, Bank B ${pc(pB / 10)}. Gesucht: die Zinsen Z bei beiden Banken. ${TWO_WAYS}` },
          { title: "Weg 1: Dreisatz", text: "Das Kapital entspricht 100 %. Du rechnest für beide Banken auf 1 % und dann auf den Zinssatz.", show: [dsZ(K, pA / 10, zA), dsZ(K, pB / 10, zB)] },
          { title: "Weg 2: Formel", text: "Du setzt K und p für beide Banken in die Formel ein.", math: fZ2(K, pA / 10, zA, pB / 10, zB) },
          { title: "Vergleich", text: `Das Kapital ist gleich. Bank ${zA > zB ? "A" : "B"} zahlt mehr Zinsen, nämlich ${ec(Math.max(zA, zB))} statt ${ec(Math.min(zA, zB))}. Bank ${zA > zB ? "A" : "B"} ist besser.` },
        ],
      }],
    };
  }
  const kind = pick(rng, ["Provision", "Kontogebühr"]);
  const aWins = rng() < 0.5; // Bank mit Gebühr gewinnt
  const { pA, pB, fee } = draw(() => ({ pA: pick(rng, [15, 18, 20, 22, 25, 30]), pB: pick(rng, [8, 10, 12, 14]), fee: pick(rng, [3, 5, 8, 10, 12, 15, 20, 25, 30, 40]) * 100 }), (x) => {
    const a = zinsCent(K, x.pA) - x.fee;
    const b = zinsCent(K, x.pB);
    return Math.abs(a - b) >= 50 && a >= 100 && (a > b) === aWins;
  });
  const swap = (K / 10000) % 2 === 1; // aus dem gezogenen Kapital: welche Bank die Gebühr hat
  const fs = feeBlock(K, pA, pB, fee, swap);
  const feeTxt = kind === "Provision" ? "Provision (eine Gebühr)" : "Kontogebühr";
  return {
    context: "gebuehr: " + sv.key,
    intro: [text(`${N} will ${eur(K)} für ein Jahr anlegen. ${swap
      ? `Bank A bietet ${pc(fs.rA / 10)} Zinsen ohne Gebühren. Bank B bietet ${pc(fs.rB / 10)} Zinsen, verlangt aber ${eur(fee)} ${feeTxt}.`
      : `Bank A bietet ${pc(fs.rA / 10)} Zinsen, verlangt aber ${eur(fee)} ${feeTxt}. Bank B bietet ${pc(fs.rB / 10)} ohne Gebühren.`}`)],
    steps: [{
      ...step(
        "Berechne den Ertrag (Zinsen minus Gebühr) bei beiden Banken. Welche Bank ist besser?",
        [text("Ertrag Bank A: ", egap(fs.eA, fs.forgot(true, "Ziehe die Gebühr noch ab."))), text("Ertrag Bank B: ", egap(fs.eB, fs.forgot(false, "Ziehe die Gebühr noch ab."))), text("Besser ist ", selR(BANKS, fs.eA > fs.eB ? 0 : 1, () => `Ziehe bei ${fs.fb} die Gebühr ab und vergleiche dann die beiden Erträge.`, 4), ".")],
        `Welche Angaben von ${fs.fb} brauchst du bei ${eur(K)}, um den Ertrag zu berechnen?`,
        `${fs.fb} bringt ${ec(fs.zf)} Zinsen, nach der Gebühr bleiben ${ec(fs.ef)}. ${fs.ob} bringt ${ec(fs.eo)}. Besser ist ${fs.eA > fs.eB ? "Bank A" : "Bank B"}.`,
        `Wie viel Euro sind 1 % von ${eur(K)}? Wie viele davon brauchst du für ${pc(fs.rf / 10)} bei ${fs.fb}?`,
      ),
      worked: [
        ...fs.lines("der Ertrag beider Banken"),
        { title: "Vergleich", text: `${fs.eA > fs.eB ? "Bank A" : "Bank B"} bringt mehr, nämlich ${ec(Math.max(fs.eA, fs.eB))} statt ${ec(Math.min(fs.eA, fs.eB))}. ${fs.eA > fs.eB ? "Bank A" : "Bank B"} ist besser.` },
      ],
    }],
  };
}
