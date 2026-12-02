// Klasse 7 · Kapitel 2, Abschnitt 2.3 Grundwert (siehe f7-k2-prozent.ts).

import type { Content, Inline, Level, Mistake, Rng, Step, WorkedLine } from "../types";
import { pick, randInt, shuffle, text } from "./util-k1b";
import { fr, m } from "./util-k7b";
import { m as mt, texNum } from "@schule/luecken/src/content/math";
import { NAMES, dreisatz, egap, eur, mc, mkStep as step, nf, ngap, pc, pgap, type DsRow } from "./util-f7-k2";
import { Draft, draw, choiceM, selM, matchM, isInt, maxDec, r6, pickPGW, qn, mr, BEGRIFFE, PLAIN_UNITS, qu, SALE_ITEMS } from "./f7-k2-basis";

// ===========================================================================
// 2.3 Grundwert
// ===========================================================================

// ---- gemeinsame Bausteine der Lösungswege und Fehlermeldungen --------------------

/** Rückmeldung beim Zuordnen, je nach richtigem Begriff (Reihenfolge wie BEGRIFFE) */
const GW_WHY = [
  "Das Ganze (100 %) ist der Grundwert, auch wenn dort x steht.",
  "Der Teil vom Ganzen ist der Prozentwert.",
  "Die Angabe mit % ist der Prozentsatz.",
];

const WARUM = "1 % ist W : p. Das Ganze sind 100 %, also 100-mal 1 %. Darum steht W · 100 im Zähler und p im Nenner.";

const DS_HEAD: [string, string] = ["Prozent", "Wert"];

/** Zeile „Gegeben und gesucht“ im Lösungsweg (G gesucht) */
const gegeben = (W: string, P: string, gesucht = "das Ganze (100 %)", wnote = "", extra = ""): WorkedLine => ({
  title: "Gegeben und gesucht",
  text: `Gegeben: W = ${W}${wnote ? ` (${wnote})` : ""}, p % = ${P}. Gesucht: G, ${gesucht}.${extra ? " " + extra : ""}`,
});
const antwort = (s: string): WorkedLine => ({ title: "Antwort", text: s });

/** ausgefülltes Dreisatz-Schema (G gesucht): p % ≙ W, 1 % ≙ …, 100 % ≙ G */
const dsFull = (P: string, W: string, one: string, G: string, pn: string): Content =>
  dreisatz(DS_HEAD, [{ left: [P], right: [W] }, { left: ["1 %"], right: [one], op: [`: ${pn}`] }, { left: ["100 %"], right: [G], op: ["· 100"] }]);

/** Zahl mit Einheit in TeX (Geld mit zwei Nachkommastellen, falls nötig) */
function tq(x: number, u: string): string {
  const r = r6(x);
  let n: string;
  if (u === "€" && !isInt(r)) {
    const c = Math.round(r * 100);
    n = texNum(Math.floor(c / 100)) + "{,}" + String(c % 100).padStart(2, "0");
  } else n = texNum(r);
  return `${n}\\,\\text{${u}}`;
}
/** Geld aus Cent in TeX, immer mit zwei Nachkommastellen */
const tc = (c: number) => tq(c / 100, "€");
/** Formelkette G = W · 100 / p = Zähler / p = G */
const chainG = (Wt: string, Zt: string, pt: string, Gt: string) => `\\begin{aligned} G &= \\frac{W \\cdot 100}{p} \\\\ &= \\frac{${Wt} \\cdot 100}{${pt}} \\\\ &= \\frac{${Zt}}{${pt}} = ${Gt} \\end{aligned}`;

type How = "dreisatz" | "formel" | "beide";

/** typische Fehler, wenn G gesucht ist (Prozentwert und -satz in den Einheiten der Aufgabe) */
function gMist(W: number, p: number, how: How, row: number): Mistake[] {
  const Wn = nf(W);
  const pn = nf(p);
  const hilf = how === "dreisatz" ? "Rechne im Dreisatz erst auf 1 %, dann auf 100 %." : how === "formel" ? "Setze W und p in die Formel für G ein." : "Rechne mit dem Dreisatz oder mit der Formel.";
  const list: Mistake[] = [
    // zuerst W / p: bei p = 10 ist das auch 10 % von W, gemeint ist aber „erst 1 %“
    m(r6(W / p), how === "formel" ? "Du hast mal 100 vergessen. Im Zähler steht W · 100." : how === "dreisatz" ? "Das ist erst 1 %. Rechne noch mal 100." : "Das ist erst 1 % des Ganzen. Das Ganze sind 100 %."),
    m(r6((W * p) / 100), `Du hast ${pc(p)} von ${Wn} berechnet. ${Wn} ist aber schon der Prozentwert W. Gesucht ist der Grundwert G.`),
    m(r6(W + p), `Du kannst Prozentwert und Prozentsatz nicht addieren. ${hilf}`),
    m(r6(W * p), how === "formel" ? "Du hast W mal p gerechnet. In der Formel steht W · 100 im Zähler und p im Nenner." : how === "dreisatz" ? `Du hast mal ${pn} gerechnet. Teile ${Wn} durch ${pn}, dann hast du 1 %.` : `Du hast mit ${pn} multipliziert. Du musst durch ${pn} teilen.`),
    m(r6(W * 100), how === "formel" ? "Du hast nur den Zähler berechnet. Teile noch durch p." : how === "dreisatz" ? `Du hast nur mal 100 gerechnet. Teile vorher durch ${pn}.` : `Du hast nur mit 100 multipliziert. Du musst auch durch ${pn} teilen.`),
    ...(how === "formel" ? mr((p * 100) / W, "Du hast W und p vertauscht. Im Zähler steht W · 100, im Nenner p.") : []),
  ];
  return list.map((x) => ({ ...x, row }));
}

/** Geld aus Cent ohne „,00“ bei ganzen Euro; Bruchteile von Cent bleiben als Euro-Dezimalzahl */
const eurA = (c: number) => (isInt(c) ? eur(Math.round(c)) : nf(c / 100) + " €");


function rowed<T>(c: T, row: number): T {
  const node = c as unknown as { mistakes?: { row?: number }[] };
  return node.mistakes ? ({ ...c, mistakes: node.mistakes.map((x) => ({ ...x, row })) } as T) : c;
}

const atRow = (list: Mistake[], row: number): Mistake[] => list.map((x) => ({ ...x, row }));

/** Lösungsweg für G, beide Wege nacheinander (Dreisatz, Formel), mit Gegeben/Gesucht und Antwortsatz */
function wegeG(a: { vorher?: WorkedLine[]; gegebenLine?: WorkedLine; nach?: WorkedLine[]; Wq: string; pq: string; oneq: string; Gq: string; pn: string; formula: string; antwortsatz: string; gesucht?: string; wnote?: string }): WorkedLine[] {
  return [
    ...(a.vorher ?? []),
    a.gegebenLine ?? gegeben(a.Wq, a.pq, a.gesucht, a.wnote, "Dafür gibt es zwei Wege. Du brauchst nur einen davon."),
    ...(a.nach ?? []),
    { title: "Weg 1: Dreisatz", text: `Du rechnest von ${a.pq} auf 1 % und dann auf 100 %. Links und rechts rechnest du gleich.`, show: [dsFull(a.pq, a.Wq, a.oneq, a.Gq, a.pn)] },
    { title: "Weg 2: Formel", text: WARUM, math: a.formula },
    antwort(a.antwortsatz),
  ];
}

// grundwert-dreisatz ---------------------------------------------------------

export function grundwertDreisatz(level: Level, rng: Rng): Draft {
  const u = pick(rng, [...PLAIN_UNITS, "s"]);
  let p: number;
  let one: number;
  if (level === 1) {
    p = pick(rng, [10, 20, 25, 50]);
    one = randInt(rng, 2, 25) * pick(rng, [1, 1, 10]);
  } else if (level === 2) {
    p = pick(rng, [12, 16, 30, 60, 15, 40, 35, 8, 24, 45, 6, 18]);
    one = draw(() => randInt(rng, 2, 40) * pick(rng, [1, 1, 5]) / pick(rng, [1, 1, 2]), (x) => x < 400);
  } else {
    p = pick(rng, [110, 120, 140, 125, 150, 12.5, 0.25, 2.5, 0.5, 1.5, 7.5]);
    one = draw(() => randInt(rng, 1, 40) * pick(rng, [1, 2, 4]) / pick(rng, [1, 2]), (x) => maxDec(x * p, 2));
  }
  const W = r6(one * p);
  const G = r6(one * 100);
  const Wtxt = qu(W, u);
  const pn = nf(p);
  const sOne = qu(one, u);
  const sG = qu(G, u);
  const oneMist = [
    m(r6((W * p) / 100), `Du hast ${pc(p)} von ${Wtxt} berechnet. ${Wtxt} sind aber schon die ${pc(p)}. Teile durch ${pn}.`),
    m(r6(W / 100), `Links stehen ${pc(p)}, nicht 100 %. Teile durch ${pn}.`),
  ];
  const r0: DsRow = { left: [pc(p)], right: [Wtxt] };
  const rOne: DsRow = { left: ["1 %"], right: [sOne], op: [`: ${pn}`] };
  const rG: DsRow = { left: ["100 %"], right: [sG], op: ["· 100"] };
  const expl = `${pc(p)} ≙ ${Wtxt}, 1 % ≙ ${sOne}, also 100 % ≙ ${sG}.`;
  // Teilen durch eine Kommazahl: beide Zahlen mit 10 oder 100 erweitern (E19)
  const fScale = isInt(p) ? 1 : maxDec(p, 1) ? 10 : 100;
  const kommaHinweis = fScale === 1 ? "" : ` Bei einer Kommazahl nimmst du beide Zahlen mal ${fScale}.`;
  const kommaCalc = fScale === 1 ? `${Wtxt} : ${pn} = ${sOne}` : `${Wtxt} : ${pn} = ${qu(r6(W * fScale), u)} : ${nf(r6(p * fScale))} = ${sOne}`;
  const gm = gMist(W, p, "dreisatz", 0);
  // Stufe 3: Von 1 % aus auf einen weiteren Prozentsatz (statt einer immer gleichen Warum-Frage; Rückmeldung 7. Klasse, 24.11.2026)
  const x = level === 3 ? pick(rng, [5, 20, 30, 40, 60, 75, 80, 120, 200].filter((v) => v !== p && maxDec(one * v, 2))) : 0;
  const sX = qu(r6(one * x), u);
  if (level === 1) {
    return {
      steps: [
        {
          ...step(
            `${Wtxt} sind ${pc(p)} des Grundwerts. Berechne mit dem Dreisatz zuerst 1 %.`,
            [dreisatz(DS_HEAD, [r0, { left: ["1 %"], right: [ngap(one, u, atRow(oneMist, 1))], op: [": ", ngap(p, undefined, [{ ...m(100, `Mit 100 kommst du von 1 % auf 100 %. Hier geht es von ${pc(p)} auf 1 %.`), row: 1 }], 3)] }])],
            `Was musst du bei ${pc(p)} links machen, um auf 1 % zu kommen? Dasselbe tust du rechts.`,
            `${pc(p)} ≙ ${Wtxt}, also 1 % ≙ ${Wtxt} : ${pn} = ${sOne}.`,
            `${pc(p)} sind ${pn} gleiche Teile, ein Teil ist 1 %. Wie groß ist dann ein Teil von ${Wtxt}?`,
          ),
          worked: [
            gegeben(Wtxt, pc(p)),
            { title: `Von ${pc(p)} auf 1 %`, text: `${Wtxt} entsprechen ${pc(p)}. Du teilst links und rechts durch ${pn}, so kommst du von ${pc(p)} auf 1 %.${kommaHinweis}`, show: [dreisatz(DS_HEAD, [r0, rOne])], calc: [kommaCalc] },
          ],
        },
        {
          ...step(
            "Rechne jetzt von 1 % auf 100 %.",
            [dreisatz(DS_HEAD, [r0, rOne, { left: ["100 %"], right: [ngap(G, u, atRow(gMist(W, p, "dreisatz", 0), 0))], op: ["· ", ngap(100, undefined, [{ ...m(p, `Mit ${pn} kommst du von 1 % auf ${pc(p)}. Gesucht sind aber 100 %. Nimm mal 100.`), row: 0 }], 3)] }])],
            `Mit welcher Zahl kommst du von 1 % zu 100 %? Rechne rechts genauso mit ${sOne}.`,
            expl,
            `Du multiplizierst links und rechts mit derselben Zahl. Was ergibt ${sOne} mit dieser Zahl?`,
          ),
          worked: [
            { title: "Von 1 % auf 100 %", text: "Das Ganze sind 100 %, also 100-mal so viel wie 1 %. Du multiplizierst links und rechts mit 100.", show: [dreisatz(DS_HEAD, [r0, rOne, rG])], calc: [`${sOne} · 100 = ${sG}`] },
            antwort(`Der Grundwert G ist ${sG}.`),
          ],
        },
      ],
    };
  }
  return {
    steps: [{
      ...step(
        `${Wtxt} sind ${pc(p)} des Grundwerts. Berechne den Grundwert mit dem Dreisatz.`,
        [dreisatz(DS_HEAD, [r0, { left: ["1 %"], right: [ngap(one, u, atRow(oneMist, 1))], op: [`: ${pn}`] }, { left: ["100 %"], right: [ngap(G, u, gm.map((x) => ({ ...x, row: 1 })))], op: ["· 100"] }]), ...(level === 3 ? [
          text(`Von 1 % aus kommst du auf jeden Prozentsatz. Wie viel sind ${pc(x)} des Grundwerts?`),
          text(`${pc(x)} ≙ `, ngap(r6(one * x), u, atRow([
            ...(Math.abs(W * x / 100 - one * x) > 1e-9 ? [m(r6((W * x) / 100), `Du hast ${pc(x)} von ${Wtxt} berechnet. ${Wtxt} sind aber ${pc(p)}. Rechne vom Wert für 1 % aus.`)] : []),
            ...(Math.abs(G * x - one * x) > 1e-9 ? [m(r6(G * x), `Du hast den Grundwert mal ${nf(x)} genommen. Rechne vom Wert für 1 % aus.`)] : []),
          ], 2))),
        ] : [])],
        `Du rechnest erst von ${pc(p)} auf 1 %, dann auf 100 %. Wie rechnest du dabei links und rechts?`,
        expl,
        `Fülle zuerst die Zeile für 1 % aus. Welche Zahl macht aus ${pc(p)} genau 1 %?`,
      ),
      worked: [
        gegeben(Wtxt, pc(p)),
        { title: "Dreisatz", text: `${Wtxt} entsprechen ${pc(p)}. Du kommst von ${pc(p)} auf 1 % und dann auf 100 %. Links und rechts rechnest du gleich.${kommaHinweis}`, show: [dsFull(pc(p), Wtxt, sOne, sG, pn)], calc: [kommaCalc, `${sOne} · 100 = ${sG}`] },
        ...(level === 3 ? [{ title: `Von 1 % auf ${pc(x)}`, text: `Von 1 % kommst du mit einer Malrechnung auf jeden Prozentsatz. Für ${pc(x)} nimmst du den Wert für 1 % mal ${nf(x)}.`, calc: [`${sOne} · ${nf(x)} = ${sX}`] }] : []),
        antwort(`Der Grundwert G ist ${sG}.`),
      ],
    }],
  };
}

// grundwert-formel (neu) ---------------------------------------------------

/** Kontexte für Stufe 3: Prozentsatz über 100 % bzw. mit Komma, G und W ohne Taschenrechner */
interface FCtx { key: string; u: string; gMin: number; gMax: number; text: (W: string, P: string) => string; ans: (G: string) => string; over: boolean }
const FCTX_OVER: FCtx[] = [
  { key: "sonnenblume", gMin: 40, gMax: 120, u: "cm", over: true, text: (W, P) => `Eine Sonnenblume ist jetzt ${W} hoch. Das sind ${P} ihrer Höhe vom letzten Monat. Wie hoch war sie letzten Monat?`, ans: (G) => `Die Sonnenblume war letzten Monat ${G} hoch.` },
  { key: "freibad", gMin: 80, gMax: 600, u: "Besucher", over: true, text: (W, P) => `Am Samstag kamen ${W} ins Freibad. Das sind ${P} der Besucher vom Freitag. Wie viele Besucher waren am Freitag da?`, ans: (G) => `Am Freitag waren ${G} da.` },
  { key: "sommerfest", gMin: 200, gMax: 2000, u: "€", over: true, text: (W, P) => `Das Sommerfest bringt ${W} ein. Das sind ${P} der geplanten Einnahmen. Wie hoch waren die geplanten Einnahmen?`, ans: (G) => `Geplant waren Einnahmen von ${G}.` },
  { key: "video", gMin: 200, gMax: 2000, u: "Aufrufe", over: true, text: (W, P) => `Ein Video hat heute ${W}. Das sind ${P} der Aufrufe von gestern. Wie viele Aufrufe waren es gestern?`, ans: (G) => `Gestern waren es ${G}.` },
];
const FCTX_COMMA: FCtx[] = [
  { key: "tierhilfe", gMin: 80, gMax: 1200, u: "€", over: false, text: (W, P) => `Vom Erlös des Kuchenverkaufs gehen ${P} an die Tierhilfe. Das sind ${W}. Wie hoch war der Erlös?`, ans: (G) => `Der Erlös war ${G}.` },
  { key: "salzloesung", gMin: 200, gMax: 2000, u: "g", over: false, text: (W, P) => `Eine Salzlösung enthält ${P} Salz. Das sind ${W}. Wie schwer ist die ganze Lösung?`, ans: (G) => `Die ganze Lösung wiegt ${G}.` },
  { key: "aepfel", gMin: 200, gMax: 1600, u: "Äpfel", over: false, text: (W, P) => `Bei der Ernte sind ${P} der Äpfel faul. Das sind ${W}. Wie viele Äpfel wurden geerntet?`, ans: (G) => `Es wurden ${G} geerntet.` },
  { key: "spende", gMin: 200, gMax: 2000, u: "€", over: false, text: (W, P) => `Eine Schule gibt ${P} ihrer Einnahmen für Material aus. Das sind ${W}. Wie hoch sind die Einnahmen?`, ans: (G) => `Die Einnahmen betragen ${G}.` },
];

const FORMEL_TEX = "G = \\frac{W \\cdot 100}{p}";

export function grundwertFormel(level: Level, rng: Rng): Draft {
  let p: number;
  let one: number;
  let u: string;
  let ctx: FCtx | undefined;
  if (level === 1) {
    u = pick(rng, [...PLAIN_UNITS, "s"]);
    p = pick(rng, [10, 20, 25, 50]);
    one = draw(() => randInt(rng, 2, 25) * pick(rng, [1, 1, 10]), (x) => x * p <= 400);
  } else if (level === 2) {
    u = pick(rng, [...PLAIN_UNITS, "s"]);
    p = pick(rng, [12, 16, 30, 60, 15, 40, 35, 8, 24, 45, 6, 18]);
    one = draw(() => randInt(rng, 2, 40) * pick(rng, [1, 1, 5]) / pick(rng, [1, 1, 2]), (x) => x <= 30 && x * p <= 900 && maxDec(x * p, 1));
  } else {
    p = pick(rng, [110, 120, 140, 125, 150, 12.5, 2.5, 7.5, 1.5, 0.5]);
    ctx = pick(rng, p > 100 ? FCTX_OVER : FCTX_COMMA);
    u = ctx.u;
    const cx = ctx;
    // G in glatten Schritten, W ganzzahlig und nicht zu klein
    const Gs = draw(() => randInt(rng, Math.ceil(cx.gMin / 20), Math.floor(cx.gMax / 20)) * 20, (g) => isInt(r6((g * p) / 100)) && (g * p) / 100 >= 2);
    one = Gs / 100;
  }
  const W = r6(one * p);
  const G = r6(one * 100);
  const Z = r6(W * 100);
  const Wtxt = qu(W, u);
  const pn = nf(p);
  const pcs = pc(p);
  const sG = qu(G, u);
  const slotMist = (value: number, message: string, row: number): Mistake => ({ ...m(value, message), row });
  const wSlot = (row: number) => ngap(W, undefined, [slotMist(p, `${pn} ist der Prozentsatz p. In den Zähler gehört W, der Prozentwert.`, row), ...(G !== W ? [slotMist(G, "Das ist der Grundwert G. Den sollst du erst ausrechnen. In den Zähler gehört W.", row)] : [])], 3);
  const pSlot = (row: number) => ngap(p, undefined, [slotMist(W, "Im Nenner steht p, nicht W. p ist die Zahl vor dem Prozentzeichen.", row), slotMist(100, "Die 100 steht schon im Zähler. Im Nenner steht p, die Zahl vor dem Prozentzeichen.", row)], 3);
  const wTex = tq(W, u);
  const zTex = tq(Z, u);
  const gTex = tq(G, u);
  const gegebenLine = gegeben(Wtxt, pcs);
  const einsetzen = `G = \\frac{${wTex} \\cdot 100}{${texNum(p)}}`;
  const rechnen = `G = \\frac{${zTex}}{${texNum(p)}} = ${gTex}`;
  // E13: Formel und Erklärung stehen auf allen Stufen im intro, gleich gebaut wie prozentwert-formel und prozentsatz-formel
  const formelIntro: Content[] = [
    text("Formel für den Grundwert"),
    mt`${FORMEL_TEX}`,
    text("W ist der Prozentwert, G ist der Grundwert. p ist die Zahl vor dem Prozentzeichen, ohne %."),
  ];
  // hintShow: eingesetzte Beispielzeile mit anderen Zahlen, ohne Lösung
  const hintShow: Content[] = [text("Beispiel mit anderen Zahlen: 10 % sind 6 kg. Du setzt so ein:"), mt`G = \frac{6\,\text{kg} \cdot 100}{10}`];
  const warum = WARUM;
  // Teilen durch eine Kommazahl: erweitern (E19)
  const fS = isInt(p) ? 1 : maxDec(p, 1) ? 10 : 100;

  if (level === 1) {
    return {
      intro: [text(`${Wtxt} entsprechen ${pcs} des Grundwerts. Berechne G mit der Formel.`), ...formelIntro],
      steps: [
        {
          ...step(
            "Trage ein, was gegeben ist.",
            [
              text("Prozentwert W = ", ngap(W, u, [slotMist(p, `${pn} ist der Prozentsatz p %. W ist der Teil, hier mit der Einheit ${u}.`, 0)])),
              text("Prozentsatz p % = ", pgap(p, [slotMist(W, "Das ist der Prozentwert W. Der Prozentsatz p % ist die Zahl mit dem Prozentzeichen.", 0)])),
            ],
            `Von ${pcs} und ${Wtxt}: Welche Angabe hat das Prozentzeichen? Welche ist ein Teil vom Ganzen?`,
            `W = ${Wtxt} und p % = ${pcs}.`,
            "Schau auf die Formel über der Aufgabe. Welche Angabe gehört zu W, welche zu p?",
          ),
          worked: [
            { title: "Gegeben und gesucht", text: `${Wtxt} sind der Teil vom Ganzen, also der Prozentwert W. ${pcs} ist der Prozentsatz p %. Gesucht ist das Ganze, der Grundwert G (100 %).` },
            { title: "Eintragen", text: "Du trägst W und p % ein.", calc: [`W = ${Wtxt}`, `p % = ${pcs}`] },
          ],
        },
        {
          ...step(
            "Setze W und p in die Formel ein.",
            [mt`G = \frac{${wSlot(1)}\,\text{${u}} \cdot 100}{${pSlot(1)}}`],
            `Schau in die Formel. Welche der Zahlen ${nf(W)} und ${pn} steht im Zähler, welche im Nenner?`,
            `Im Zähler steht ${nf(W)} · 100, im Nenner ${pn}.`,
            `Oben steht der Teil vom Ganzen mal 100, unten der Prozentsatz ohne %. Welche der Zahlen ${nf(W)} und ${pn} ist der Teil?`,
          ),
          worked: [
            { title: "Formel", text: `${warum} Beim Nenner schreibst du nur die Zahl, ohne Prozentzeichen.`, math: FORMEL_TEX },
            { title: "Einsetzen", text: `Du setzt W = ${Wtxt} oben und p = ${pn} unten ein.`, math: einsetzen },
          ],
        },
        {
          ...step(
            "Rechne aus.",
            [mt`G = \frac{${ngap(Z, undefined, [
              slotMist(W, "Du hast mal 100 vergessen. Im Zähler steht W · 100.", 0),
              slotMist(r6(W * p), "Im Zähler steht W · 100, nicht W · p.", 0),
              slotMist(G, "Das ist schon das Ergebnis G. Hier steht der Zähler W · 100.", 0),
            ], 3)}\,\text{${u}}}{${texNum(p)}} = ${ngap(G, undefined, [
              slotMist(Z, "Das ist erst der Zähler. Teile ihn noch durch p.", 1),
              slotMist(r6(Z * p), "Du hast mit p multipliziert. Teile den Zähler durch p.", 1),
              slotMist(r6(W / p), "Du hast W durch p geteilt. Der Zähler W · 100 muss durch p geteilt werden.", 1),
              slotMist(r6((W * p) / 100), `Du hast ${pcs} von ${nf(W)} berechnet. Das ist die Formel für W, nicht für G.`, 1),
            ], 3)}\,\text{${u}}`],
            `Was steht im Zähler, wenn du ${nf(W)} einsetzt? Wie geht es dann weiter?`,
            `${nf(W)} · 100 = ${nf(Z)}, dann ${nf(Z)} : ${pn} = ${nf(G)}.`,
            "Rechne zuerst den Zähler aus. Das Ergebnis teilst du dann durch p.",
          ),
          worked: [
            { title: "Zähler ausrechnen", text: "Du rechnest zuerst W mal 100.", math: `\\frac{${wTex} \\cdot 100}{${texNum(p)}} = \\frac{${zTex}}{${texNum(p)}}` },
            { title: "Durch p teilen", text: `Jetzt teilst du den Zähler durch ${pn}.`, math: rechnen },
            antwort(`Der Grundwert G ist ${sG}.`),
          ],
        },
      ],
    };
  }

  const formelGaps = (row: number) => [
    ngap(W, undefined, [slotMist(p, `${pn} ist der Prozentsatz p. In den Zähler gehört W, der Prozentwert.`, row)], 3),
    pSlot(row),
    ngap(G, undefined, gMist(W, p, "formel", 2), 3),
  ];
  const [gw, gp, gg] = formelGaps(1);
  const over = p > 100;
  const steps2 = (instr: string, ans: string) => [{
    ...step(
      instr,
      [mt`G = \frac{${gw}\,\text{${u}} \cdot 100}{${gp}} = ${gg}\,\text{${u}}`],
      over ? `${pcs} von G sind ${Wtxt}. Ist G größer oder kleiner als ${nf(W)}?` : `Welche Zahl ist W, welche ist p? Wie setzt du ${Wtxt} und ${pn} in die Formel ein?`,
      `Im Zähler steht ${nf(W)} · 100, im Nenner ${pn}. Das Ergebnis ist ${nf(G)}.`,
      "Das W steht im Zähler, das p im Nenner. Welche Zahl der Aufgabe gehört wohin?",
    ),
    hintShow,
    worked: [
      gegebenLine,
      { title: "Einsetzen", text: `${warum} Du setzt W oben und p unten ein.`, math: `${FORMEL_TEX} = \\frac{${wTex} \\cdot 100}{${texNum(p)}}` },
      ...(fS === 1 ? [] : [{ title: "Kommazahl vermeiden", text: `Erweitere mit ${fS}, dann steht im Nenner keine Kommazahl.`, math: `\\frac{${wTex} \\cdot 100}{${texNum(p)}} = \\frac{${zTex}}{${texNum(p)}} = \\frac{${tq(r6(Z * fS), u)}}{${texNum(r6(p * fS))}}` }]),
      { title: "Ausrechnen", text: over ? "Rechne den Zähler aus und teile durch p. Weil p über 100 % ist, wird G kleiner als W." : "Rechne den Zähler aus und teile durch p.", math: fS === 1 ? rechnen : `G = \\frac{${tq(r6(Z * fS), u)}}{${texNum(r6(p * fS))}} = ${gTex}` },
      antwort(ans),
    ],
  }];
  if (level === 2) {
    return { intro: [text(`${Wtxt} entsprechen ${pcs} des Grundwerts. Berechne G mit der Formel.`), ...formelIntro], steps: steps2("Setze ein und rechne aus.", `Der Grundwert G ist ${sG}.`) };
  }
  // Stufe 3
  const c = ctx as FCtx;
  return {
    context: "formel: " + c.key,
    intro: [text(c.text(Wtxt, pcs)), ...formelIntro],
    steps: steps2("Berechne mit der Formel den Grundwert G.", c.ans(sG)),
  };
}

// grundwert-kopf -------------------------------------------------------------

interface GKopf {
  key: string;
  label: Inline[];
  text: string;
  toG: (W: number) => number;
  okW: (W: number) => boolean;
  /** Erklärsatz für den Lösungsweg (Bruch, dann Rechenweg in Worten) */
  sent: string;
  /** Rechenzeilen: je Rechnung eine Zeile */
  calc: (W: number, G: number, u: string) => string[];
  /** Tipp: erste Zeile (w = Prozentwert mit Einheit) */
  hint: (w: string) => string;
  /** Tipp nach dem ersten Fehlversuch: erster Rechenschritt */
  retry: (w: string) => string;
  mist: (W: number) => Mistake[];
}

const GKOPF: Record<string, GKopf> = {
  "50": {
    key: "50", label: ["50 %"], text: "50 %", toG: (W) => W * 2, okW: () => true,
    sent: "50 % entsprechen der Hälfte des Ganzen. Das Ganze ist doppelt so groß.",
    calc: (W, G, u) => [`${qu(W, u)} · 2 = ${qu(G, u)}`],
    hint: (w) => `Welchen einfachen Bruch des Ganzen stellt der Prozentsatz dar? Zum Beispiel entsprechen 50 % ${w}.`,
    retry: (w) => `Die Hälfte sind ${w}. Wie viele Hälften hat das Ganze?`,
    mist: (W) => [m(W / 2, "Du hast halbiert. Die 50 % sind schon die Hälfte, das Ganze ist das Doppelte.")],
  },
  "10": {
    key: "10", label: ["10 %"], text: "10 %", toG: (W) => W * 10, okW: () => true,
    sent: "10 % entsprechen einem Zehntel des Ganzen. Das Ganze ist 10-mal so groß.",
    calc: (W, G, u) => [`${qu(W, u)} · 10 = ${qu(G, u)}`],
    hint: (w) => `Welchen einfachen Bruch des Ganzen stellt der Prozentsatz dar? Zum Beispiel entsprechen 10 % ${w}.`,
    retry: (w) => `Ein Zehntel sind ${w}. Wie viele Zehntel hat das Ganze?`,
    mist: (W) => [m(W / 10, "Du hast durch 10 geteilt. 10 % sind schon ein Zehntel, das Ganze ist 10-mal so groß.")],
  },
  "25": {
    key: "25", label: ["25 %"], text: "25 %", toG: (W) => W * 4, okW: () => true,
    sent: "25 % entsprechen einem Viertel des Ganzen. Das Ganze ist 4-mal so groß.",
    calc: (W, G, u) => [`${qu(W, u)} · 4 = ${qu(G, u)}`],
    hint: (w) => `Welchen einfachen Bruch des Ganzen stellt der Prozentsatz dar? Zum Beispiel entsprechen 25 % ${w}.`,
    retry: (w) => `Ein Viertel sind ${w}. Wie viele Viertel hat das Ganze?`,
    mist: (W) => [m(W / 4, "Du hast durch 4 geteilt. Die 25 % sind schon ein Viertel, das Ganze ist 4-mal so groß."), m(W * 2, "Das wären 50 %. 25 % passen viermal in 100 %.")],
  },
  "20": {
    key: "20", label: ["20 %"], text: "20 %", toG: (W) => W * 5, okW: () => true,
    sent: "20 % entsprechen einem Fünftel des Ganzen. Das Ganze ist 5-mal so groß.",
    calc: (W, G, u) => [`${qu(W, u)} · 5 = ${qu(G, u)}`],
    hint: (w) => `Welchen einfachen Bruch des Ganzen stellt der Prozentsatz dar? Zum Beispiel entsprechen 20 % ${w}.`,
    retry: (w) => `Ein Fünftel sind ${w}. Wie viele Fünftel hat das Ganze?`,
    mist: (W) => [m(W / 5, "Die 20 % sind schon ein Fünftel, das Ganze ist 5-mal so groß."), m(W * 2, "20 % passen fünfmal in 100 %, nicht zweimal.")],
  },
  "75": {
    key: "75", label: ["75 %"], text: "75 %", toG: (W) => (W / 3) * 4, okW: (W) => W % 3 === 0,
    sent: "75 % entsprechen drei Vierteln des Ganzen. Teile durch 3, dann hast du ein Viertel. Nimm es mal 4.",
    calc: (W, G, u) => [`${qu(W, u)} : 3 = ${qu(W / 3, u)}`, `${qu(W / 3, u)} · 4 = ${qu(G, u)}`],
    hint: (w) => `Welchen einfachen Bruch des Ganzen stellt der Prozentsatz dar? Zum Beispiel entsprechen 75 % ${w}.`,
    retry: (w) => `Teile ${w} durch 3. Das ist ein Viertel des Ganzen.`,
    mist: (W) => [m(W * 4, "75 % sind drei Viertel, nicht ein Viertel. Teile erst durch 3."), m(W / 3, "Das ist erst ein Viertel (25 %). Nimm es mal 4.")],
  },
  "33": {
    key: "33", label: [fr(1, 3, 33), " %"], text: "33⅓ %", toG: (W) => W * 3, okW: () => true,
    sent: "33⅓ % entsprechen einem Drittel des Ganzen. Das Ganze ist 3-mal so groß.",
    calc: (W, G, u) => [`${qu(W, u)} · 3 = ${qu(G, u)}`],
    hint: (w) => `Welchen einfachen Bruch des Ganzen stellt der Prozentsatz dar? Zum Beispiel entsprechen 33⅓ % ${w}.`,
    retry: (w) => `Ein Drittel sind ${w}. Wie viele Drittel hat das Ganze?`,
    mist: (W) => mr(W / 3, "33⅓ % sind schon ein Drittel, das Ganze ist 3-mal so groß."),
  },
  "66": {
    key: "66", label: [fr(2, 3, 66), " %"], text: "66⅔ %", toG: (W) => (W / 2) * 3, okW: (W) => W % 2 === 0,
    sent: "66⅔ % entsprechen zwei Dritteln des Ganzen. Teile durch 2, dann hast du ein Drittel. Nimm es mal 3.",
    calc: (W, G, u) => [`${qu(W, u)} : 2 = ${qu(W / 2, u)}`, `${qu(W / 2, u)} · 3 = ${qu(G, u)}`],
    hint: (w) => `Welchen einfachen Bruch des Ganzen stellt der Prozentsatz dar? Zum Beispiel entsprechen 66⅔ % ${w}.`,
    retry: (w) => `Teile ${w} durch 2. Das ist ein Drittel des Ganzen.`,
    mist: (W) => [m(W * 3, "66⅔ % sind zwei Drittel. Teile erst durch 2, dann mal 3."), m(W / 2, "Das ist erst ein Drittel. Nimm es mal 3.")],
  },
  "200": {
    key: "200", label: ["200 %"], text: "200 %", toG: (W) => W / 2, okW: (W) => W % 2 === 0,
    sent: "200 % entsprechen dem Doppelten vom Ganzen. Das Ganze ist also halb so groß.",
    calc: (W, G, u) => [`${qu(W, u)} : 2 = ${qu(G, u)}`],
    hint: (w) => `Ist das Ganze größer oder kleiner als ${w}? Zum Beispiel entsprechen 200 % ${w}.`,
    retry: (w) => `Die Hälfte von 200 % sind 100 %. Was passiert dann mit ${w}?`,
    mist: (W) => [m(W * 2, "200 % sind schon doppelt so viel wie das Ganze. Das Ganze ist also kleiner, nämlich die Hälfte.")],
  },
};

export function grundwertKopf(level: Level, rng: Rng): Draft {
  // eine Aufgabe je Karte (zwei Paare in einer Karte lasen sich wie eine verschachtelte Aufgabe)
  const set = [pick(rng, level === 1 ? ["50", "10"] : level === 2 ? ["25", "20", "75"] : ["33", "66", "200"])];
  const items = shuffle(rng, set).map((key) => {
    const k = GKOPF[key];
    const u = pick(rng, PLAIN_UNITS.filter((x) => x !== "t"));
    const W = draw(() => randInt(rng, 2, 60) * pick(rng, [1, 1, 1, 5]), (w) => k.okW(w));
    return { k, u, W, G: k.toG(W) };
  });
  const first = items[0];
  const firstW = qu(first.W, first.u);
  return {
    steps: [{
      ...step(
        "Bestimme den Grundwert (100 %) im Kopf.",
        [...items.flatMap(({ k, u, W, G }, i) => [
          text(...k.label, ` ≙ ${qu(W, u)}`),
          text("100 % ≙ ", ngap(G, u, [...k.mist(W).map((x) => ({ ...x, row: i })), ...(k.key === "33" ? [] : k.key === "66" ? mr((W * 2) / 3, "Du hast den Prozentwert berechnet. Gesucht ist das Ganze.") : [m(r6((W * (Number(k.key) || 33)) / 100), "Du hast den Prozentwert berechnet. Gesucht ist das Ganze.")]).map((x) => ({ ...x, row: i }))])),
        ])],
        first.k.hint(firstW),
        items.map(({ k, u, W, G }) => `${k.text} ≙ ${qu(W, u)}, also 100 % ≙ ${qu(G, u)}.`).join(" "),
        first.k.retry(firstW),
      ),
      worked: [
        ...items.map(({ k, u, W, G }): WorkedLine => ({ title: `${k.text} entsprechen ${qu(W, u)}`, text: k.sent, calc: k.calc(W, G, u) })),
      ],
    }],
  };
}

// grundwert-sachaufgabe ------------------------------------------------------


const RISE_ITEMS: { key: string; pn: string; alt: string; t: (p: string, w: string) => string; q: string; a: [string, string]; min: number; max: number }[] = [
  { key: "handy", pn: "Vertragspreis", alt: "der bisherige Vertragspreis", t: (p, w) => `Der Handyvertrag wird um ${p} teurer. Das sind ${w} mehr im Monat.`, q: "Wie viel hat der Vertrag bisher im Monat gekostet?", a: ["Bisher kostete der Vertrag ", " im Monat."], min: 8, max: 30 },
  { key: "streaming", pn: "Abopreis", alt: "der bisherige Abopreis", t: (p, w) => `Ein Musik-Abo wird um ${p} teurer. Das sind ${w} mehr im Monat.`, q: "Wie viel hat das Abo bisher gekostet?", a: ["Bisher kostete das Abo ", " im Monat."], min: 8, max: 18 },
  { key: "verein", pn: "Beitrag", alt: "der bisherige Beitrag", t: (p, w) => `Der Jahresbeitrag im Turnverein steigt um ${p}. Das sind ${w} mehr.`, q: "Wie hoch war der Beitrag bisher?", a: ["Bisher betrug der Beitrag ", "."], min: 60, max: 240 },
  { key: "busticket", pn: "Kartenpreis", alt: "der bisherige Kartenpreis", t: (p, w) => `Die Schülermonatskarte wird um ${p} teurer. Sie kostet jetzt ${w} mehr.`, q: "Wie viel hat die Karte bisher gekostet?", a: ["Bisher kostete die Karte ", "."], min: 25, max: 60 },
  { key: "kino", pn: "Eintrittspreis", alt: "der bisherige Eintrittspreis", t: (p, w) => `Der Eintritt ins Kino steigt um ${p}. Das sind ${w} mehr.`, q: "Wie viel hat der Eintritt bisher gekostet?", a: ["Bisher kostete der Eintritt ", "."], min: 7, max: 14 },
];

/** Preis in Cent, sodass p % davon ganze Cent sind */
function priceFor(rng: Rng, minEur: number, maxEur: number, p: number, cents = true): number {
  return draw(() => {
    const base = randInt(rng, minEur, maxEur) * 100;
    return cents && rng() < 0.5 ? base + pick(rng, [50, 90, 95, 99, 20, 40, 60, 80]) : base;
  }, (c) => isInt((c * p) / 100));
}

export function grundwertSach(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const kind = pick(rng, ["noch", "um", "rise"]);
    if (kind === "rise") {
      const c = pick(rng, RISE_ITEMS);
      // p = 10 ausgeschlossen: Dort ergäbe „mit p multipliziert“ dieselbe Zahl wie die richtige Lösung
      const p = pick(rng, [2, 3, 4, 5, 6, 8, 12, 15]);
      // ganze Euro, damit 1 % höchstens zwei Nachkommastellen hat
      const G = draw(() => priceFor(rng, c.min, c.max, p), (g) => g % 100 === 0);
      const W = (G * p) / 100;
      const pn = nf(p);
      return {
        context: "erhoehung: " + c.key,
        intro: [text(c.t(pc(p), eur(W)))],
        steps: [{
          ...step(c.q, [text(c.a[0], egap(G, [
            mc(W / p, "Das ist erst 1 %. Nimm es mal 100."),
            mc((W * p) / 100, `${eur(W)} entsprechen schon ${pc(p)}. Du hast ${pc(p)} davon berechnet.`),
            mc(W * p, `Du hast mit ${pn} multipliziert. Du musst durch ${pn} teilen.`),
            mc(W * 100, `Du hast nur mit 100 multipliziert. Teile auch durch ${pn}.`),
          ].map((x) => ({ ...x, row: 1 }))), c.a[1])],
          `Gehören die ${pc(p)} zum bisherigen oder zum neuen ${c.pn}? Welcher entspricht 100 %?`,
          `${pc(p)} ≙ ${eur(W)}, 1 % ≙ ${eurA(W / p)}, also 100 % ≙ ${eur(G)}.`,
          `${eur(W)} entsprechen ${pc(p)}. Wie kommst du von ${eur(W)} auf 1 %?`),
          worked: wegeG({
            Wq: eur(W), pq: pc(p), oneq: eurA(W / p), Gq: eur(G), pn,
            wnote: "die Erhöhung", gesucht: `${c.alt} (100 %)`,
            formula: chainG(tc(W), tc(W * 100), texNum(p), tc(G)),
            antwortsatz: `${c.a[0]}${eur(G)}${c.a[1]}`,
          }),
        }],
      };
    }
    const it = pick(rng, SALE_ITEMS);
    const off = pick(rng, [20, 25, 30, 40, 50, 55, 60, 65, 70]);
    const keep = 100 - off;
    const G = priceFor(rng, it.min, it.max, keep, false);
    const W = (G * keep) / 100;
    const intro = kind === "noch"
      ? `${it.name} kostet im Schlussverkauf nur noch ${keep} % des alten Preises, also ${eur(W)}.`
      : `${it.name} wird im Schlussverkauf um ${off} % reduziert und kostet jetzt ${eur(W)}.`;
    const nach: WorkedLine[] = kind === "um"
      ? [{ title: "Prozentsatz bestimmen", text: `Der alte Preis ist 100 %. Er wird um ${off} % gesenkt, also zahlst du noch ${keep} % davon.`, calc: [`100 % − ${off} % = ${keep} %`] }]
      : [];
    const gegebenUm: WorkedLine | undefined = kind === "um"
      ? { title: "Gegeben und gesucht", text: `Gegeben: W = ${eur(W)} (der neue Preis), ${off} % Rabatt. Gesucht: G, der alte Preis (100 %). Dafür gibt es zwei Wege. Du brauchst nur einen davon.` }
      : undefined;
    const rowWege = nach.length + 1;
    const mist3: Mistake[] = kind === "noch"
      ? [
        mc(W * keep / 100, `Du hast ${keep} % von ${eur(W)} berechnet. ${eur(W)} entsprechen aber schon ${keep} %.`),
        mc(W / keep, "Das ist erst 1 % vom alten Preis. Nimm es mal 100."),
        mc(W * 100, `Du hast nur mit 100 multipliziert. Teile auch durch ${keep}.`),
        mc(W * keep, `Du hast mit ${keep} multipliziert. Du musst durch ${keep} teilen.`),
      ]
      : [
        mc(Math.round(W + (W * off) / 100), `Du hast ${off} % vom neuen Preis addiert. Der Rabatt wurde aber vom alten Preis berechnet.`),
        mc(Math.round((W * 100) / off), `Der neue Preis entspricht nicht ${off} %, sondern ${keep} % des alten Preises.`),
        mc(Math.round((W * keep) / 100), `${eur(W)} entsprechen schon ${keep} %. Gesucht ist der ganze alte Preis.`),
        mc(W / keep, "Das ist erst 1 % vom alten Preis. Nimm es mal 100."),
        mc(W * 100, `Du hast nur mit 100 multipliziert. Teile auch durch ${keep}.`),
      ];
    return {
      context: "rabatt: " + it.key,
      intro: [text(intro)],
      steps: [{
        ...step(
          `Wie viel hat ${it.nom} vorher gekostet?`,
          [text(`Vorher kostete ${it.nom} `, egap(G, mist3.map((x) => ({ ...x, row: rowWege }))), ".")],
          kind === "noch" ? `Welcher Wert gehört zu den ${keep} %, welcher ist der alte Preis (100 %)?` : `Wie viel Prozent vom alten Preis sind noch übrig, wenn es ${off} % Rabatt gibt?`,
          `${kind === "um" ? `Es bleiben ${keep} % vom alten Preis. ` : ""}${keep} % ≙ ${eur(W)}, 1 % ≙ ${eurA(W / keep)}, also 100 % ≙ ${eur(G)}.`,
          kind === "noch" ? `Wie kommst du von ${keep} % auf 1 %? Rechne mit ${eur(W)} genauso.` : `Der neue Preis entspricht ${keep} % des alten. Wie kommst du von ${eur(W)} auf 1 %?`,
        ),
        worked: wegeG({
          gegebenLine: gegebenUm, nach,
          Wq: eur(W), pq: pc(keep), oneq: eurA(W / keep), Gq: eur(G), pn: nf(keep),
          wnote: "der neue Preis", gesucht: "der alte Preis (100 %)",
          formula: chainG(tc(W), tc(W * 100), texNum(keep), tc(G)),
          antwortsatz: `Vorher kostete ${it.nom} ${eur(G)}.`,
        }),
      }],
    };
  }
  // p = 10 ausgeschlossen (Stufe 1): „mit p multipliziert“ ergäbe dieselbe Zahl wie die richtige Lösung
  const ps = level === 1 ? [20, 25, 50] : [12, 15, 30, 35, 40, 60, 75, 8, 16, 45, 5, 64];
  const { ctx, p, G, W, N } = pickPGW(rng, ps, level === 2 ? 0 : 1);
  const u = ctx.u;
  const Wtxt = qn(W, ctx.u);
  const pn = nf(p);
  const Wq = qu(W, u);
  const Gq = qu(G, u);
  const oneq = qu(r6(W / p), u);
  const wegeRow = 1;
  const answer = text(ctx.aG[0], ngap(G, u, gMist(W, p, "beide", wegeRow)), ctx.aG[1]);
  const expl = `${pc(p)} ≙ ${Wq}, 1 % ≙ ${oneq}, also 100 % ≙ ${Gq}.`;
  const worked = wegeG({
    Wq, pq: pc(p), oneq, Gq, pn,
    formula: chainG(tq(W, u), tq(r6(W * 100), u), texNum(p), tq(G, u)),
    antwortsatz: `${ctx.aG[0]}${Gq}${ctx.aG[1]}`,
  });
  const hintG = `Gegeben sind W = ${Wq} und p % = ${pc(p)}. Wie kommst du auf G, das Ganze (100 %)?`;
  const retryG = `Beim Dreisatz teilst du zuerst durch ${pn}. Bei der Formel rechnest du zuerst ${nf(W)} · 100.`;
  if (level === 1) {
    const zuordnen = (() => {
      const items = shuffle(rng, [{ l: qu(W, u), r: 1 }, { l: pc(p), r: 2 }, { l: "gesuchte Zahl x", r: 0 }]);
      return {
        ...step(
          "Ordne die Angaben den Begriffen zu.",
          [matchM(items.map((i) => i.l), BEGRIFFE, items.map((i) => i.r), (term) => GW_WHY[term], (term) => term)],
          `Sind ${Wq} der Prozentwert W oder der Grundwert G?`,
          `${Wq} sind ${pc(p)}, also ein Teil und damit der Prozentwert. Gesucht ist das Ganze (100 %), der Grundwert x.`,
          "Welche Angabe hat das Prozentzeichen? Welche der anderen beiden ist das Ganze?",
        ),
        worked: [
          { title: "Grundwert G", text: "Das Ganze (100 %) ist der Grundwert G. Er ist gesucht, hier die Zahl x." },
          { title: "Prozentwert W", text: `${Wq} sind nur ein Teil vom Ganzen. Das ist der Prozentwert W.` },
          { title: "Prozentsatz p %", text: `${pc(p)} hat das Prozentzeichen. Das ist der Prozentsatz p %.` },
        ] as WorkedLine[],
      };
    })();
    return {
      context: "grundwert: " + ctx.key,
      intro: [text(ctx.g(Wtxt, pn, N))],
      steps: [
        zuordnen,
        { ...step(ctx.qG, [answer], hintG, expl, retryG), worked },
      ],
    };
  }
  return {
    context: "grundwert: " + ctx.key,
    intro: [text(ctx.g(Wtxt, pn, N))],
    steps: [{ ...step(ctx.qG, [answer], hintG, expl, retryG), worked }],
  };
}

// grundwert-fehler -----------------------------------------------------------

const RF = ["richtig", "falsch"];

export function grundwertFehler(level: Level, rng: Rng): Draft {
  const N = pick(rng, NAMES);
  const right = rng() < 0.42;
  let pre: string;
  let claim: string;
  let correct: string;
  let hint: string;
  let hintJudge: string;
  let expl: string;
  let context: string;
  let target = "";
  let fixCorrect = "";
  let fixOthers: [string, string][] = [];
  let retryJudge = "";
  let retryFix = "";
  let workedJudge: WorkedLine[] = [];
  let workedFix: WorkedLine[] = [];
  /** Schritt 2, wenn die Rechnung stimmt: statt der Auswahl (deren Lösung schon in der Aufgabe steht) eine Nachrechnen-Lücke */
  let recheck: { instruction: string; content: Content[]; hint: string; retry: string } | null = null;
  const fixRow = 0;
  const judgeRow = level === 1 ? 0 : right ? (level === 2 ? 1 : 2) : 0;
  if (level === 1) {
    const up = rng() < 0.5;
    const it = pick(rng, up
      ? [{ n: "Ein Fahrradschloss", g: [20, 25, 30, 40] }, { n: "Eine Schülermonatskarte", g: [30, 40, 50, 60] }, { n: "Ein Jahresbeitrag im Verein", g: [60, 80, 120, 150] }, { n: "Eine Jahreskarte fürs Freibad", g: [40, 50, 60, 80] }, { n: "Ein Schulrucksack", g: [40, 50, 60, 80] }]
      : [{ n: "Ein Pulli", g: [30, 40, 50, 60] }, { n: "Eine Jeans", g: [50, 60, 80] }, { n: "Ein Skateboard", g: [60, 80, 120] }, { n: "Ein Rucksack", g: [40, 50, 60, 80] }, { n: "Ein Fußball", g: [20, 25, 30, 40] }]);
    const item = it.n;
    const p = pick(rng, up ? [5, 10, 19, 20, 7, 15] : [10, 20, 25, 30, 40, 50]);
    // G = 100 € ausgeschlossen: Dort ergäbe „p % wie p € behandelt“ dasselbe Ergebnis wie die richtige Rechnung
    const Gc = draw(() => pick(rng, it.g) * 100, (g) => isInt((g * p) / 100) && g !== 10000);
    const W = (Gc * p) / 100;
    const res = up ? Gc + W : Gc - W;
    const sign = up ? "+" : "−";
    const wrongA = `${eur(Gc)} ${sign} ${p} % = ${eur(up ? Gc + p : Gc - p)}`;
    const wrongB = up || Gc - p * 100 >= 500 ? `${eur(Gc)} ${sign} ${p} % = ${eur(up ? Gc + p * 100 : Gc - p * 100)}` : "";
    correct = `${eur(Gc)} ${sign} ${p} % von ${eur(Gc)} = ${eur(Gc)} ${sign} ${eur(W)} = ${eur(res)}`;
    claim = right ? correct : pick(rng, [wrongA, wrongB].filter((x) => x));
    // Korrektur-Optionen alle gleich gebaut: Preis ± Betrag = Ergebnis (die richtige ist nicht länger als die anderen)
    const opt = (d: number, s0 = sign) => `${eur(Gc)} ${s0} ${eur(d)} = ${eur(s0 === "+" ? Gc + d : Gc - d)}`;
    fixCorrect = opt(W);
    const tenth = up ? W * 10 : W / 10;
    fixOthers = ([
      [opt(p), `Hier wurden ${p} % wie ${p} Cent ${up ? "addiert" : "abgezogen"}. Wie viel Euro sind ${p} % von ${eur(Gc)}?`],
      [wrongB ? opt(p * 100) : "", `Hier wurden ${p} % wie ${p} € ${up ? "addiert" : "abgezogen"}. Wie viel Euro sind ${p} % von ${eur(Gc)}?`],
      [opt(W, up ? "−" : "+"), up ? "Der Preis wird erhöht. Die Änderung kommt dazu." : "Der Preis wird gesenkt. Die Änderung wird abgezogen."],
      [isInt(tenth) && (up || tenth < Gc) ? opt(tenth) : "", `Die Änderung ist 10-mal zu ${up ? "groß" : "klein"}. Wie viel Euro sind ${p} % von ${eur(Gc)}?`],
    ] as [string, string][]).filter(([x]) => x && x !== fixCorrect);
    target = "den neuen Preis";
    pre = `${item} kostet ${eur(Gc)}. Der Preis wird um ${p} % ${up ? "erhöht" : "gesenkt"}. ${N} rechnet den neuen Preis so aus:`;
    hintJudge = `Wie viel Euro sind ${p} % von ${eur(Gc)}? Vergleiche damit ${N}s Rechnung.`;
    hint = `Welcher Betrag gehört zu ${p} % von ${eur(Gc)}? Welche Option enthält ihn?`;
    expl = `${p} % von ${eur(Gc)} sind ${eur(W)}. Der neue Preis ist ${eur(Gc)} ${sign} ${eur(W)} = ${eur(res)}.`;
    context = "fehler: " + item;
    retryJudge = `Steigt oder sinkt der Preis? Prüfe, ob ${N} addiert oder abzieht.`;
    retryFix = `Welcher Betrag gehört zu 1 %? Das Ergebnis nimmst du dann mal ${p}.`;
    const wCalc = `${eur(Gc)} : 100 · ${p} = ${eur(W)}`;
    const neuCalc = `${eur(Gc)} ${sign} ${eur(W)} = ${eur(res)}`;
    const neuText = `Der Preis wird ${up ? "erhöht" : "gesenkt"}. ${up ? "Du addierst den Betrag." : "Du ziehst den Betrag ab."}`;
    const wrongRes = claim === wrongA ? (up ? Gc + p : Gc - p) : up ? Gc + p * 100 : Gc - p * 100;
    workedJudge = right
      ? [
        { title: `${p} % von ${eur(Gc)}`, text: `${p} % sind ein Anteil vom Preis. Du rechnest zuerst aus, wie viel Euro das sind.`, calc: [wCalc] },
        { title: "Neuer Preis", text: neuText, calc: [neuCalc] },
        { title: "Ergebnis", text: `${N} hat richtig gerechnet.` },
      ]
      : [
        { title: "Was ist falsch?", text: `${N} hat ${p} % wie ${p} ${claim === wrongA ? "Cent" : "€"} behandelt. ${p} % sind aber ein Anteil vom Preis, kein fester Betrag.` },
        { title: `${p} % von ${eur(Gc)}`, text: "Rechne zuerst aus, wie viel Euro die Prozente sind.", calc: [wCalc] },
        { title: "Neuer Preis", text: neuText, calc: [neuCalc] },
        { title: "Ergebnis", text: wrongRes === res ? `Richtig ist ${eur(res)}. Das Ergebnis passt hier nur zufällig, der Weg von ${N} ist trotzdem falsch.` : `Richtig ist ${eur(res)}. Die Rechnung von ${N} ist falsch.` },
      ];
    workedFix = [
      { title: "Prozentwert berechnen", text: `Du brauchst ${p} % von ${eur(Gc)} in Euro, nicht ${p} Cent oder ${p} €.`, calc: [wCalc] },
      { title: "Neuer Preis", text: `Der Betrag wird ${up ? "zum alten Preis addiert" : "vom alten Preis abgezogen"}.`, calc: [neuCalc] },
    ];
    recheck = {
      instruction: `Rechne nach: Wie viel Euro sind 1 % von ${eur(Gc)}?`,
      content: [text(`1 % von ${eur(Gc)} sind `, egap(Gc / 100, [mc(W, `${eur(W)} gehören zu ${p} %, nicht zu 1 %.`), mc(Gc, "Der ganze Preis sind 100 %, nicht 1 %.")].map((x) => ({ ...x, row: fixRow }))), ".")],
      hint: `Der alte Preis von ${eur(Gc)} entspricht 100 %. Wie viel Euro sind dann 1 %?`,
      retry: "Ein Prozent ist ein Hundertstel vom Ganzen. Was ist das Ganze hier?",
    };
    if (right) workedFix = [
      { title: "1 % berechnen", text: `${eur(Gc)} sind 100 %. 1 % ist ein Hundertstel davon.`, calc: [`${eur(Gc)} : 100 = ${eur(Gc / 100)}`] },
      { title: `${p} % berechnen`, text: `Für ${p} % nimmst du den Wert von 1 % mal ${p}.`, calc: [`${eur(Gc / 100)} · ${p} = ${eur(W)}`] },
    ];
  } else if (level === 2) {
    const c = pick(rng, [
      { key: "fussball", u: "Kinder", t: (W: number, p: number) => `${W} Kinder der 7c spielen im Verein Fußball. Das sind ${p} % der Klasse.`, q: "Wie viele Kinder hat die Klasse?", tg: "die Anzahl der Kinder in der Klasse", ans: (g: string) => `Die Klasse hat ${g}.` },
      { key: "chor", u: "Kinder", t: (W: number, p: number) => `Im Schulchor singen ${W} Kinder aus dem 7. Jahrgang. Das sind ${p} % des Jahrgangs.`, q: "Wie viele Kinder hat der Jahrgang?", tg: "die Anzahl der Kinder im Jahrgang", ans: (g: string) => `Der Jahrgang hat ${g}.` },
      { key: "sparen", u: "€", t: (W: number, p: number) => `${N} hat schon ${eur(Math.round(W * 100))} für ein Fahrrad gespart. Das sind ${p} % des Preises.`, q: "Wie viel kostet das Fahrrad?", tg: "den Preis des Fahrrads", ans: (g: string) => `Das Fahrrad kostet ${g}.` },
      { key: "strecke", u: "km", t: (W: number, p: number) => `Bei einer Wanderung im Harz sind nach der Pause ${W} km geschafft. Das sind ${p} % der Strecke.`, q: "Wie lang ist die ganze Strecke?", tg: "die Länge der ganzen Strecke", ans: (g: string) => `Die ganze Strecke ist ${g} lang.` },
    ]);
    const p = c.key === "chor" ? pick(rng, [5, 10, 15, 20]) : pick(rng, [20, 25, 30, 40, 60, 75, 80]);
    const G = c.key === "chor"
      ? draw(() => randInt(rng, 4, 9) * 20, (g) => isInt((g * p) / 100))
      : draw(() => randInt(rng, 2, 40) * (c.key === "sparen" ? 10 : 1), (g) => isInt((g * p) / 100) && g >= 8 && (c.key !== "fussball" || (g >= 20 && g <= 32)));
    const W = (G * p) / 100;
    const swapped = r6((W * p) / 100);
    const q = (x: number) => (c.u === "€" ? eur(Math.round(x * 100)) : c.u === "Kinder" ? (x === 1 ? "1 Kind" : `${nf(x)} Kinder`) : `${nf(x)} ${c.u}`);
    const qv = (x: number) => (c.u === "Kinder" ? (x === 1 ? "1 Kind" : `${nf(x)} Kindern`) : q(x));
    correct = `${pc(p)} ≙ ${q(W)}, also 100 % ≙ ${q(W)} : ${p} · 100 = ${q(G)}`;
    const wrong = `${pc(p)} von ${qv(W)} = ${q(swapped)}`;
    claim = right ? correct : wrong;
    // Korrektur-Optionen alle gleich gebaut: W : a · b = Ergebnis
    const big = rng() < 0.5;
    const opt = (a: number, b: number) => `${q(W)} : ${a} · ${b} = ${q(r6((W / a) * b))}`;
    fixCorrect = opt(p, 100);
    fixOthers = ([
      [opt(100, p), `Hier wurden ${pc(p)} vom Teil berechnet. ${q(W)} sind aber schon die ${pc(p)}. Gesucht ist das Ganze.`],
      [opt(p, 100 - p), `Das sind die übrigen ${100 - p} %, nicht das Ganze (100 %).`],
      big ? [opt(p, 1000), "Von 1 % auf 100 % nimmst du mal 100, nicht mal 1000."] : [opt(p, 10), "Von 1 % auf 100 % nimmst du mal 100, nicht mal 10."],
    ] as [string, string][]).filter(([x]) => x !== fixCorrect);
    pre = `${c.t(W, p)} ${c.q} ${N} rechnet:`;
    hintJudge = `Rechne mit W = ${nf(W)} und p % = ${pc(p)} selbst nach. Was ist das Ganze, und stimmt das mit ${N}s Rechnung überein?`;
    hint = `Wie kommst du von ${pc(p)} auf 1 %? Prüfe in jeder Option, was nach 1 % kommt.`;
    expl = `${q(W)} sind der Prozentwert W (${pc(p)}). Gesucht ist der Grundwert G. Es gilt ${pc(p)} ≙ ${q(W)}, also 100 % ≙ ${q(G)}.`;
    context = "fehler: vertauscht-" + c.key;
    target = c.tg;
    retryJudge = `Prüfe, welche Zahl in ${N}s Rechnung als das Ganze (100 %) benutzt wird.`;
    retryFix = `Gesucht ist das Ganze. Wie kommst du von ${pc(p)} auf 1 % und dann auf 100 %?`;
    const one = r6(W / p);
    const w = wegeG({
      Wq: q(W), pq: pc(p), oneq: q(one), Gq: q(G), pn: String(p), gesucht: c.key === "sparen" ? "der Preis des Fahrrads" : c.tg,
      formula: chainG(tq(W, c.u), tq(r6(W * 100), c.u), texNum(p), tq(G, c.u)),
      antwortsatz: `${c.ans(q(G))} ${right ? `${N} hat richtig gerechnet.` : `Die Rechnung von ${N} ist also falsch.`}`,
    });
    workedJudge = right ? w : [{ title: "Was ist falsch?", text: `${N} hat ${pc(p)} von ${qv(W)} berechnet. Aber ${q(W)} entsprechen schon ${pc(p)}, also nur einem Teil vom Ganzen.` }, ...w];
    workedFix = [
      { title: "Passende Rechnung", text: `Gesucht ist das Ganze (100 %). Du teilst den Teil durch ${p}, das ergibt 1 %.` },
      { title: "Auf 100 % hochrechnen", text: "Dann nimmst du mal 100.", calc: [`${q(W)} : ${p} · 100 = ${q(G)}`] },
    ];
    recheck = {
      instruction: "Rechne nach: Wie viel ist 1 % des Ganzen?",
      content: [text("1 % ≙ ", ngap(one, c.u, [{ ...m(W, `${q(W)} gehören zu ${pc(p)}, nicht zu 1 %.`), row: fixRow }, { ...m(r6(W * p), `Du hast mit ${p} multipliziert. Du musst durch ${p} teilen.`), row: fixRow }]))],
      hint: `${q(W)} gehören zu ${pc(p)}. Wie kommst du von dort auf 1 %?`,
      retry: `${pc(p)} sind ${p} Teile zu je 1 %. Wie groß ist ein Teil bei ${q(W)}?`,
    };
    workedFix = right ? [{ title: "Gegeben", text: `${q(W)} gehören zu ${pc(p)}.` }, { title: "1 % berechnen", text: `Du teilst durch ${p}, so kommst du von ${pc(p)} auf 1 %.`, calc: [`${q(W)} : ${p} = ${q(one)}`] }] : workedFix;
  } else {
    const up = rng() < 0.4;
    const item = pick(rng, up ? ["das Streaming-Abo", "die Monatskarte", "der Eintritt ins Freibad", "der Vereinsbeitrag"] : ["die Jacke", "das Skateboard", "der Kopfhörer", "der Rucksack", "das Fahrrad"]);
    const p = pick(rng, up ? [10, 20, 25, 50] : [10, 20, 25, 30, 40, 50]);
    const factor = up ? 100 + p : 100 - p;
    const G = draw(() => randInt(rng, up ? 5 : 20, up ? 60 : 150) * 100, (g) => isInt((g * factor) / 100) && isInt((g * factor * p) / 10000));
    const now = (G * factor) / 100;
    const wrongRes = up ? now - (now * p) / 100 : now + (now * p) / 100;
    const wrong = `${eur(now)} ${up ? "−" : "+"} ${p} % von ${eur(now)} = ${eur(wrongRes)}`;
    correct = `${eur(now)} ≙ ${factor} %, 1 % ≙ ${eurA(now / factor)}, 100 % ≙ ${eur(G)}`;
    claim = right ? correct : wrong;
    // Korrektur-Optionen alle gleich gebaut: neuer Preis : a · b = Ergebnis
    const opt = (a: number, b: number) => {
      const v = (now / a) * b;
      return `${eur(now)} : ${a} · ${b} ${Math.abs(v - Math.round(v)) < 1e-9 ? "=" : "≈"} ${eur(Math.round(v))}`;
    };
    fixCorrect = opt(factor, 100);
    fixOthers = ([
      [opt(100, up ? 100 - p : 100 + p), `Hier wurden ${p} % vom neuen Preis ${up ? "abgezogen" : "addiert"}. Die ${p} % gehören aber zum alten Preis. Der neue Preis ist ${factor} % davon.`],
      [opt(p, 100), `Der neue Preis ist nicht ${p} %, sondern ${factor} % des alten Preises.`],
      [opt(factor, 10), "Von 1 % auf 100 % nimmst du mal 100, nicht mal 10."],
    ] as [string, string][]).filter(([x]) => x !== fixCorrect);
    pre = `Nach einer ${up ? "Preiserhöhung" : "Preissenkung"} um ${p} % kostet ${item} ${eur(now)}. ${N} berechnet den alten Preis so:`;
    hintJudge = `Wurden die ${p} % vom alten oder vom neuen Preis berechnet? Prüfe damit ${N}s Rechnung.`;
    hint = `Welche Rechnung geht von ${eur(now)} auf 1 % und dann auf den alten Preis?`;
    expl = `Die ${p} % gehören zum alten Preis (100 %). Der neue Preis ist ${factor} % davon. Es gilt ${eur(now)} ≙ ${factor} %, 1 % ≙ ${eurA(now / factor)} und 100 % ≙ ${eur(G)}.`;
    context = "fehler: " + item;
    target = "den alten Preis";
    retryJudge = `Der neue Preis ${eur(now)} gehört nicht zu 100 %. Wie viel Prozent des alten Preises sind das?`;
    retryFix = `Zu wie viel Prozent des alten Preises gehört der neue Preis ${eur(now)}?`;
    const neuerAlter: WorkedLine = { title: "Neuer und alter Preis", text: `Der alte Preis ist 100 %. Der Preis ${up ? "steigt" : "sinkt"} um ${p} %, also ist der neue Preis ${factor} % vom alten.`, calc: [`100 % ${up ? "+" : "−"} ${p} % = ${factor} %`] };
    const w = wegeG({
      vorher: [neuerAlter],
      Wq: eur(now), pq: `${factor} %`, oneq: eurA(now / factor), Gq: eur(G), pn: String(factor),
      wnote: "der neue Preis", gesucht: "der alte Preis (100 %)",
      formula: chainG(tc(now), tc(now * 100), String(factor), tc(G)),
      antwortsatz: `Der alte Preis war ${eur(G)}. ${right ? `${N} hat richtig gerechnet.` : `Die Rechnung von ${N} ist also falsch.`}`,
    });
    workedJudge = right ? w : [{ title: "Was ist falsch?", text: `${N} hat ${p} % vom neuen Preis ${up ? "abgezogen" : "dazugerechnet"}. Die ${p} % gehören aber zum alten Preis, den du erst suchst.` }, ...w];
    recheck = {
      instruction: "Rechne nach: Wie viel Euro sind 1 % des alten Preises?",
      content: [text("1 % des alten Preises sind ", egap(now / factor, [mc(now, `${eur(now)} entsprechen ${factor} %, nicht 1 %.`)].map((x) => ({ ...x, row: fixRow }))), ".")],
      hint: `Der neue Preis ${eur(now)} entspricht ${factor} % des alten. Wie kommst du auf 1 %?`,
      retry: `${factor} % sind ${factor} Teile zu je 1 %. Wie groß ist ein Teil bei ${eur(now)}?`,
    };
    workedFix = right ? [
      { title: "Gegeben", text: `Der neue Preis ${eur(now)} entspricht ${factor} % des alten Preises.` },
      { title: "1 % berechnen", text: `Du teilst durch ${factor}, so kommst du von ${factor} % auf 1 %.`, calc: [`${eur(now)} : ${factor} = ${eurA(now / factor)}`] },
    ] : [
      { title: "Passende Rechnung", text: `Der neue Preis ist ${factor} % vom alten Preis. Du teilst ihn durch ${factor}, das ergibt 1 %.` },
      { title: "Auf 100 % hochrechnen", text: "Dann nimmst du mal 100.", calc: [`${eur(now)} : ${factor} · 100 = ${eur(G)}`] },
    ];
  }
  const sel = selM(RF, right ? 0 : 1, (i) => (i === 0 ? `Rechne selbst nach und vergleiche mit dem Ergebnis von ${N}.` : `Rechne selbst nach: Kommst du auf dasselbe Ergebnis wie ${N}?`));
  const judge: Step = {
    ...step(`Ist die Rechnung von ${N} richtig?`, [text(`Die Rechnung ist `, rowed(sel, judgeRow), "."), ], hintJudge, right ? `Die Rechnung von ${N} stimmt.` : expl, retryJudge),
    worked: workedJudge,
  };
  // Korrekturschritt immer vorhanden, aber nur nach „falsch“ gezeigt – die Schrittzahl verrät das Urteil nicht
  const fixStep: Step = right && recheck
    ? { ...step(recheck.instruction, recheck.content, recheck.hint, expl, recheck.retry), worked: workedFix, showIf: { step: 0, equals: [1] } }
    : { ...step(`Mit welcher Rechnung erhält man ${target}?`, [rowed(choiceM(rng, fixCorrect, fixOthers), fixRow)], hint, expl, retryFix), worked: workedFix, showIf: { step: 0, equals: [1] } };
  return { context, intro: [text(pre), text(claim)], steps: [judge, fixStep] };
}
