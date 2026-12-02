// Klasse 11 · Kapitel 5.2 Lokale Extremstellen (Blöcke extrem-begriffe, extrem-graph-ablesen, extrem-f-strich-null, extrem-sattelstelle-erkennen, extrem-rand-global).
// Siehe docs/AUFGABEN-LEITFADEN.md, KATALOG-KLASSE-11.md und scratchpad k11/DESIGN-KAP5.md.

import type { BlockDef, Content, Inline, Mistake, Rng } from "../types";
import {
  ART3, M, add, analyse, artGap, at, blk, coin, derive, derivMistakes, disp, famB, famE4, famK, famQ, famS4, famX3, fmt, fromRoots, fxTex, gridWin, winFor, graphCoord, halfRoots, lm, mis,
  multiChoice, nn, pickGap, pin, plainTable, polyTex, polyText, pick, ptTxt, randInt, retry, rootMist, scale, shuffle, step, sup, text, tf, trim, wl, type Poly,
} from "./util-k11-k5";
import { polyFn } from "./util-k11-poly";

export const extremBlocks: BlockDef[] = [];
const xr = (xs: number[], pad = 2, lo = -3, hi = 3): [number, number] => [Math.min(lo, ...xs.map((x) => x - pad)), Math.max(hi, ...xs.map((x) => x + pad))];
const derivHint = (p: Poly, second = false) =>
  `Vor der höchsten Potenz von ${second ? "f′" : "f"} steht ${fmt(p[p.length - 1])}; ihr Exponent ist ${p.length - 1}. Was wird beim ${second ? "zweiten " : ""}Ableiten daraus?`;
const uniq = <T,>(xs: T[]) => [...new Set(xs)];
/** erster Summand mit Koeffizient und Exponent (höchste Potenz zuerst) */
const leadTerm = (p: Poly): { c: number; e: number } => {
  for (let e = p.length - 1; e >= 0; e--) if (Math.abs(p[e]) > 1e-9) return { c: p[e], e };
  return { c: 0, e: 0 };
};
const monoTerm = (c: number, e: number): string =>
  e === 0 ? fmt(c) : `${c === 1 ? "" : c === -1 ? "−" : fmt(c)}x${e === 1 ? "" : sup(e)}`;
/** erster Ableitungsschritt mit Ergebnis */
const deriveRetry = (p: Poly): string => {
  const t = leadTerm(p);
  return `Der Summand ${monoTerm(t.c, t.e)} hat den Exponenten ${t.e}. Beim Ableiten wird daraus ${fmt(t.c)} · ${t.e} = ${fmt(t.c * t.e)}, die Potenz wird um 1 kleiner.`;
};
/** erster Lösungsschritt mit Ergebnis */
const solveRetry = (p: Poly): string => {
  const e = p.length - 1;
  if (e <= 1) return `Bringe die Zahl ohne x auf die andere Seite: ${monoTerm(p[1], 1)} = ${fmt(-p[0])}.`;
  if (e === 2) {
    if (Math.abs(p[0]) < 1e-9) return p[2] === 1 ? `Klammere x aus: x · (${polyText([p[1], 1])}) = 0.` : `Klammere ${monoTerm(p[2], 1)} aus: ${monoTerm(p[2], 1)} · (${polyText([p[1] / p[2], 1])}) = 0.`;
    if (p[2] === 1) return `Bringe die Zahl ohne x auf die andere Seite: ${polyText([0, p[1], 1])} = ${fmt(-p[0])}.`;
    if (p[2] === -1) return `Multipliziere ${polyText(p)} = 0 mit −1: ${polyText([-p[0], -p[1], 1])} = 0.`;
    return `Teile ${polyText(p)} = 0 durch ${fmt(p[2])}: ${polyText([p[0] / p[2], p[1] / p[2], 1])} = 0.`;
  }
  return `Klammere x aus: x · (${polyText(p.slice(1))}) = 0.`;
};
/** erster Einsetzschritt mit Ergebnis */
const insertRetry = (p: Poly, x: number, name: string, others: number[] = []): string => {
  const t = leadTerm(p);
  const terms = p.filter((c) => Math.abs(c) > 1e-9).length;
  if (terms === 1) return "";
  const base = x < 0 ? `(${fmt(x)})` : fmt(x);
  const pow = `${base}${sup(t.e)}`;
  const pv = Math.pow(x, t.e);
  const tv = t.c * pv;
  const avoid = [at(p, x), ...others];
  const clash = (v: number) => avoid.some((a) => new RegExp(`(^|[^\\d,])${fmt(a).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\d,]|,\\d)`).test(fmt(v)));
  if (!clash(pv)) {
    const rest = t.c === 1 ? " Addiere die übrigen Summanden." : " Multipliziere mit dem Faktor davor und addiere die übrigen Summanden.";
    return `Setze x = ${fmt(x)} in die höchste Potenz von ${name} ein: ${pow} = ${fmt(pv)}.${rest}`;
  }
  if (t.c !== 1 && !clash(tv)) return `Setze x = ${fmt(x)} in die höchste Potenz von ${name} ein: ${fmt(t.c)} · ${pow} = ${fmt(tv)}. Addiere die übrigen Summanden.`;
  return "";
};

/** Gitter-Fenster zum Ablesen (Werte auf den Gitterlinien, yStep 1) */
function readWin(f: Poly, xs: number[], cap = 7) {
  const [xLo, xHi] = xr(xs);
  return gridWin([f], xLo, xHi, { cap, maxYStep: 1 });
}

// ===========================================================================
// 5. extrem-begriffe

const PUNKT_WORD = { H: "Hochpunkt", T: "Tiefpunkt" } as const;

function begriffL1(rng: Rng) {
  const q = retry(() => { const c = famQ(rng, { x0Lo: -3, x0Hi: 3, as: [1, -1, 2, -2, 0.5, -0.5], eLo: -4, eHi: 4, intCoef: false }); return readWin(c.f, [c.x0], 6) ? c : null; });
  const kind = q.a > 0 ? "T" : "H";
  const win = readWin(q.f, [q.x0], 6)!;
  const g = graphCoord([{ p: q.f, label: "f" }], win, { points: [{ at: [q.x0, q.e], label: kind }] });
  const items = [ptTxt(kind, q.x0, q.e), `x = ${fmt(q.x0)}`, `y = ${fmt(q.e)}`];
  const left = [PUNKT_WORD[kind], "Extremstelle", "Extremwert"];
  const order = shuffle(rng, [0, 1, 2]);
  const right = order.map((i) => items[i]);
  const answer = [0, 1, 2].map((l) => order.indexOf(l));
  const mistakes = [
    { left: 1, right: answer[2], message: "Die Extremstelle ist der x-Wert der Stelle, nicht die Höhe." },
    { left: 1, right: answer[0], message: "Die Extremstelle ist nur die x-Koordinate, kein ganzer Punkt." },
    { left: 2, right: answer[1], message: "Der Extremwert ist der y-Wert, also die Höhe." },
    { left: 2, right: answer[0], message: "Der Extremwert ist nur die y-Koordinate, kein ganzer Punkt." },
    { left: 0, right: answer[1], message: "Ein Punkt hat zwei Koordinaten." },
    { left: 0, right: answer[2], message: "Ein Punkt hat zwei Koordinaten." },
  ];
  const s = step("Ordne jedem Begriff die passende Angabe zu.", [g, { t: "match", left, right, answer, mistakes }],
    `Die x-Achse reicht von ${fmt(win.xMin)} bis ${fmt(win.xMax)}: Welche Angabe nennt nur die Lage auf ihr, welche die Höhe?`,
    `${left[0]}: ${items[0]}; Extremstelle: ${items[1]}; Extremwert: ${items[2]}.`,
    [wl(left[0], `Der Punkt ${kind} hat beide Koordinaten: ${items[0]}.`), wl("Extremstelle", `Die Stelle ist der x-Wert: ${items[1]}.`), wl("Extremwert", `Der Wert ist der y-Wert: ${items[2]}.`)]);
  return { context: "q", steps: [s] };
}

function begriffL2(rng: Rng) {
  const k = retry(() => { const c = famK(rng, { ks: [3, -3, 1.5, -1.5, 0.75, -0.75], maxDen: 4, intExt: true, maxExt: 7, gapMin: 2, gapMax: 4, dLo: -4, dHi: 4 }); return readWin(c.f, [c.p, c.q]) ? c : null; });
  const an = analyse(k.f);
  const H = an.extrema.find((e) => e.kind === "H")!, T = an.extrema.find((e) => e.kind === "T")!;
  const win = readWin(k.f, [k.p, k.q])!;
  const g = graphCoord([{ p: k.f, label: "f" }], win, { points: [{ at: [H.x, H.y], label: "H" }, { at: [T.x, T.y], label: "T" }] });
  const extra = coin(rng) ? `y = ${fmt(H.y)}` : `x = ${fmt(T.x)}`;
  const items = [ptTxt("H", H.x, H.y), ptTxt("T", T.x, T.y), `x = ${fmt(H.x)}`, `y = ${fmt(T.y)}`, extra];
  const left = ["Hochpunkt", "Tiefpunkt", "Extremstelle des Hochpunkts", "Extremwert des Tiefpunkts"];
  const order = shuffle(rng, [0, 1, 2, 3, 4]);
  const right = order.map((i) => items[i]);
  const answer = [0, 1, 2, 3].map((l) => order.indexOf(l));
  const ex = order.indexOf(4);
  const mistakes = [
    { left: 2, right: ex, message: extra.startsWith("x") ? "Das ist die Extremstelle des Tiefpunkts, nicht des Hochpunkts." : "Die Extremstelle ist der x-Wert, nicht die Höhe." },
    { left: 3, right: ex, message: extra.startsWith("y") ? "Das ist der Extremwert des Hochpunkts, nicht des Tiefpunkts." : "Der Extremwert ist der y-Wert, nicht die Stelle." },
    { left: 2, right: answer[3], message: "Die Extremstelle ist der x-Wert." },
    { left: 3, right: answer[2], message: "Der Extremwert ist der y-Wert." },
    { left: 0, right: answer[1], message: "Der Hochpunkt ist der höchste Punkt in seiner Umgebung." },
    { left: 1, right: answer[0], message: "Der Tiefpunkt ist der tiefste Punkt in seiner Umgebung." },
  ];
  const s = step("Ordne jedem Begriff die passende Angabe zu. Eine Angabe bleibt übrig.", [g, { t: "match", left, right, answer, mistakes }],
    `Im Bild von x = ${fmt(win.xMin)} bis ${fmt(win.xMax)}: Welche Angabe ist ein Punkt, welche nur eine Koordinate?`,
    `Hochpunkt: ${items[0]}; Tiefpunkt: ${items[1]}; Extremstelle des Hochpunkts: ${items[2]}; Extremwert des Tiefpunkts: ${items[3]}.`,
    left.map((l, i) => wl(l, `${items[i]}.`)));
  return { context: "k", steps: [s] };
}

const BEGR: { t: string; ok: boolean; msg: string; hint: string }[] = [
  { t: "Ein lokales Maximum ist immer der größte Funktionswert der ganzen Funktion.", ok: false, msg: "Lokal heißt: nur in der Umgebung. Anderswo kann der Graph höher liegen.", hint: "Denke dir einen Graphen mit zwei Hochpunkten, einen bei x = 0 und einen bei x = 3. Mit welchen Punkten vergleicht man bei einem lokalen Maximum?" },
  { t: "Jeder Hochpunkt gehört zu einem lokalen Maximum.", ok: true, msg: "Der Hochpunkt ist der Punkt, sein y-Wert ist das lokale Maximum.", hint: "Denke dir f(x) = −x² mit dem Hochpunkt (0 | 0). Was ist hier der Punkt, was das lokale Maximum?" },
  { t: "Eine Funktion kann mehrere lokale Minima haben.", ok: true, msg: "Eine Funktion vierten Grades kann z. B. zwei Tiefpunkte haben.", hint: "Denke dir einen Graphen, der mehrmals auf und ab läuft. Wie oft kann er dann in seiner Umgebung einen tiefsten Punkt haben?" },
  { t: "Der Extremwert ist der y-Wert der Extremstelle.", ok: true, msg: "Stelle = x-Wert, Wert = y-Wert.", hint: "Denke dir den Extrempunkt (2 | −3). Welche Zahl ist die Stelle, welche der Wert?" },
  { t: "Eine Extremstelle ist ein Punkt des Graphen.", ok: false, msg: "Die Stelle ist nur der x-Wert. Der Punkt heißt Hoch- bzw. Tiefpunkt.", hint: "Denke dir die Stelle x = 2. Wie viele Koordinaten hat ein Punkt, wie viele eine Stelle?" },
  { t: "Ein Hochpunkt kann tiefer liegen als ein anderer Punkt des Graphen.", ok: true, msg: "Der Hochpunkt ist nur in seiner Umgebung am höchsten.", hint: "Denke dir einen Hochpunkt bei x = 0 und weiter rechts bei x = 3 einen höheren Punkt. Ist ein Hochpunkt in seiner Umgebung oder im ganzen Graphen der höchste?" },
  { t: "Hat f bei x₀ einen Extrempunkt, so hat der Graph dort eine waagerechte Tangente.", ok: true, msg: "An glatten Kurven ist die Tangente im Extrempunkt waagerecht.", hint: "Denke dir f(x) = x² mit dem Tiefpunkt bei x = 0. Wie verläuft die Tangente dort?" },
  { t: "Hat der Graph bei x₀ eine waagerechte Tangente, so ist dort immer ein Extrempunkt.", ok: false, msg: "Gegenbeispiel x³ bei x = 0: waagerechte Tangente, aber kein Extrempunkt.", hint: "Denke dir f(x) = x³ bei x = 0. Wie verläuft der Graph links und rechts davon?" },
  { t: "Der Extremwert eines Tiefpunkts ist ein lokaler Tiefstwert.", ok: true, msg: "Der y-Wert des Tiefpunkts ist der lokale Minimalwert.", hint: "Denke dir den Tiefpunkt (1 | −2). Welche Zahl ist der lokale Tiefstwert, die x- oder die y-Koordinate?" },
  { t: "Zwei Hochpunkte eines Graphen haben immer denselben y-Wert.", ok: false, msg: "Hochpunkte können verschieden hoch liegen.", hint: "Denke dir die Hochpunkte (0 | 2) und (3 | 5). Müssen die y-Werte gleich sein?" },
];

function begriffL3(rng: Rng) {
  const c = multiChoice(rng, BEGR.filter((s) => s.ok).map((s) => s.t), BEGR.filter((s) => !s.ok).map((s) => s.t), 4, { min: 1, max: 3 })!;
  const mistakes = c.options.map((o, i) => ({ option: i, message: BEGR.find((s) => s.t === o)!.msg }));
  const hint = `Aussage 1: ${BEGR.find((s) => s.t === c.options[0])!.hint}`;
  const s = step("Welche Aussagen sind wahr?", [{ ...c, mistakes }], hint,
    c.answer.map((i) => `„${c.options[i]}“`).join("; ") + ".", c.options.map((o, i) => wl(`Aussage ${i + 1}`, `${c.answer.includes(i) ? "wahr" : "falsch"}: ${BEGR.find((x) => x.t === o)!.msg}`)));
  return { context: "aussagen", steps: [s] };
}

extremBlocks.push(blk("extrem-begriffe", (level, rng) => (level === 1 ? begriffL1(rng) : level === 2 ? begriffL2(rng) : begriffL3(rng))));

// ===========================================================================
// 6. extrem-graph-ablesen

const xyMist = (other: number, name: string): Mistake[] => [mis(other, `Gesucht ist ${name}.`, "Du hast die andere Koordinate des Punktes abgelesen.", "Die x-Koordinate liest du auf der waagerechten Achse ab, die y-Koordinate auf der senkrechten.", 0, undefined, "k11.xy-vertauscht")];

function ablesenL1(rng: Rng) {
  const q = retry(() => { const c = famQ(rng, { x0Lo: -3, x0Hi: 3, as: [1, -1, 2, -2, 0.5, -0.5], eLo: -4, eHi: 4, intCoef: false }); return readWin(c.f, [c.x0], 6) ? c : null; });
  const win = readWin(q.f, [q.x0], 6)!;
  const g = graphCoord([{ p: q.f, label: "f" }], win);
  const idx = q.a > 0 ? 1 : 0;
  const s = step("Lies den Extrempunkt am Graphen ab.", [g, text("Der Extrempunkt ist ein ", artGap(ART3, idx, { swapMsg: "Der Hochpunkt ist der höchste Punkt in seiner Umgebung, der Tiefpunkt der tiefste." }),
    ". Extremstelle x = ", nn(q.x0, q.e !== q.x0 ? xyMist(q.e, "die x-Koordinate") : []), ", Extremwert y = ", nn(q.e, q.e !== q.x0 ? xyMist(q.x0, "die y-Koordinate") : []), ".")],
    `Im Bild von x = ${fmt(win.xMin)} bis ${fmt(win.xMax)}: An welcher Stelle liegt der Extrempunkt, und wie hoch ist er?`,
    `${PUNKT_WORD[q.a > 0 ? "T" : "H"]} bei x = ${fmt(q.x0)}, y = ${fmt(q.e)}.`,
    [wl("Art", `Der Graph hat hier seinen ${q.a > 0 ? "tiefsten" : "höchsten"} Punkt: ${PUNKT_WORD[q.a > 0 ? "T" : "H"]}.`), wl("Ablesen", `Senkrecht darunter liegt die Stelle x = ${fmt(q.x0)}, waagerecht daneben der Wert y = ${fmt(q.e)}.`)]);
  return { context: "q", steps: [s] };
}

function ablesenL2(rng: Rng) {
  const k = retry(() => { const c = famK(rng, { ks: [3, -3, 1.5, -1.5, 0.75, -0.75], maxDen: 4, intExt: true, maxExt: 7, gapMin: 2, gapMax: 4, dLo: -4, dHi: 4 }); return readWin(c.f, [c.p, c.q]) ? c : null; });
  const an = analyse(k.f);
  const H = an.extrema.find((e) => e.kind === "H")!, T = an.extrema.find((e) => e.kind === "T")!;
  const win = readWin(k.f, [k.p, k.q])!;
  const g = graphCoord([{ p: k.f, label: "f" }], win);
  const swapH = (x: number, y: number, other: { x: number; y: number }): [Mistake[], Mistake[]] => [
    [...(y !== x ? xyMist(y, "die x-Koordinate") : []), ...(other.x !== x ? [mis(other.x, "Das ist die andere Extremstelle. Der Hochpunkt ist der höchste Punkt in seiner Umgebung, der Tiefpunkt der tiefste.", "Du hast Hoch- und Tiefpunkt vertauscht.", "Suche den höchsten Hügel.", 0, undefined, "k11.art-vertauscht")] : [])],
    [...(x !== y ? xyMist(x, "die y-Koordinate") : []), ...(other.y !== y ? [mis(other.y, "Das ist die Höhe des anderen Punktes. Hoch- und Tiefpunkt unterscheiden.", "Du hast Hoch- und Tiefpunkt vertauscht.", "Der Hochpunkt liegt höher als seine Nachbarn.", 0, undefined, "k11.art-vertauscht")] : [])],
  ];
  const [hx, hy] = swapH(H.x, H.y, T);
  const [tx, ty] = swapH(T.x, T.y, H);
  const s = step("Lies Hochpunkt und Tiefpunkt am Graphen ab.", [g, text("H(", nn(H.x, hx), " | ", nn(H.y, hy), ")   T(", nn(T.x, tx), " | ", nn(T.y, ty), ")")],
    `Im Bild von x = ${fmt(win.xMin)} bis ${fmt(win.xMax)}: Welches ist der höchste Punkt in seiner Umgebung, welches der tiefste?`,
    `${ptTxt("H", H.x, H.y)}, ${ptTxt("T", T.x, T.y)}.`,
    [wl("Hochpunkt", `Der Hügel liegt bei ${ptTxt("H", H.x, H.y)}.`), wl("Tiefpunkt", `Das Tal liegt bei ${ptTxt("T", T.x, T.y)}.`)]);
  return { context: "k", steps: [s] };
}

function ablesenL3(rng: Rng) {
  const single = coin(rng, 0.35);
  let f: Poly, nTief: number, nHoch: number, low: boolean, tx: number, keys: number[];
  if (single) {
    const e = retry(() => { const c = famE4(rng, { as: [0.25, 0.5, -0.25, -0.5], ms: [1, 2], cLo: -3, cHi: 3 }); return Math.abs(at(c.f, -c.m)) <= 12 ? c : null; });
    f = e.f; low = e.a > 0; nTief = low ? 1 : 0; nHoch = low ? 0 : 1; tx = -e.m; keys = [-e.m];
  } else {
    const c = famX3(rng, { ks: [0.25, 0.5, 0.75, -0.25, -0.5, -0.75], cLo: -4, cHi: 4 });
    const an = analyse(c.f);
    const side = an.extrema.filter((x) => x.x !== 0);
    if (an.extrema.length !== 3 || Math.abs(side[0].y - side[1].y) < 1.2) return ablesenL3(rng);
    f = c.f; low = c.k > 0; nTief = low ? 2 : 1; nHoch = low ? 1 : 2;
    const tg = low ? side.reduce((p, q) => (p.y < q.y ? p : q)) : side.reduce((p, q) => (p.y > q.y ? p : q));
    tx = tg.x; keys = [c.p, 0, c.q];
  }
  const askTief = coin(rng);
  const word = askTief ? "Tiefpunkte" : "Hochpunkte", cnt = askTief ? nTief : nHoch;
  const sup = low ? "kleinste" : "größte";
  const total = nTief + nHoch;
  const [xLo, xHi] = xr(keys, 1, -4, 4);
  const win = winFor([f], xLo, xHi, keys, { cap: 14 });
  const g = graphCoord([{ p: f, label: "f" }], win);
  const s = step("Untersuche die Extrempunkte des Graphen.", [g, text("Der Graph hat ", nn(total, [mis(4, "Zähle die Hoch- und Tiefpunkte, nicht den Grad.", "Der Grad 4 sagt nur, wie viele Extrempunkte es höchstens gibt (höchstens 3).", "Zähle die Hügel und Täler am Graphen.", 0, undefined, "k11.anzahl")], { decimal: false }),
    " Extrempunkt(e), davon ", nn(cnt, [mis(total, `Hier sind nur die ${word} gefragt.`, "Du hast alle Extrempunkte gezählt.", `Zähle nur die ${word}.`, 0, undefined, "k11.anzahl-art")], { decimal: false }), ` ${word.replace("punkte", "punkt(e)")}. Der ${sup} Funktionswert liegt bei x = `,
    nn(tx, [mis(0, `Schau auf die Höhen: Gefragt ist der ${sup} Wert der ganzen Funktion.`, single ? "Du hast x = 0 genommen. Lies die Stelle des Extrempunkts am Graphen ab." : "Du hast den mittleren Extrempunkt genommen, er ist nicht der einzige.", "Vergleiche die Höhen der Punkte.", 0, undefined, "k11.global")], { tolerance: 0.25 }), ".")],
    `Im Bild von x = ${fmt(win.xMin)} bis x = ${fmt(win.xMax)}: Wie viele Hügel und Täler zählst du? Vergleiche dann die Höhen der Extrempunkte.`,
    `${total} Extrempunkt${total > 1 ? "e" : ""}, davon ${cnt} ${word}; der ${sup} Wert liegt bei x = ${fmt(tx)}.`,
    [wl("Zählen", `Am Graphen: ${total} Extrempunkt${total > 1 ? "e" : ""}, davon ${cnt} ${word}.`), wl("Vergleichen", `Der ${low ? "tiefste" : "höchste"} Punkt des Graphen liegt bei x = ${fmt(tx)}.`)]);
  return { context: single ? "e4" : "x3", steps: [s] };
}

extremBlocks.push(blk("extrem-graph-ablesen", (level, rng) => (level === 1 ? ablesenL1(rng) : level === 2 ? ablesenL2(rng) : ablesenL3(rng))));

// ===========================================================================
// 7. extrem-f-strich-null

function fsNull(f: Poly, ctx: string) {
  const d1 = derive(f);
  const roots = uniq(halfRoots(d1).filter((x) => Math.abs(at(d1, x)) < 1e-9));
  const s1 = { ...step("Bilde f′.", [text(`Gegeben: ${M(fxTex("f", f))}`), text("f′(x) = ", tf(pin(d1), { mistakes: derivMistakes(f, 1), fraction: true }))],
    derivHint(f), `f′(x) = ${polyText(d1)}.`, [wl("Ableiten", "Exponent als Faktor nach vorn, Exponent um 1 kleiner; ein Summand ohne x fällt weg.", `f'(x)=${polyTex(d1)}`)]), hintRetry: deriveRetry(f) };
  const deg = d1.length - 1;
  const hint2 = deg <= 1
    ? `f′ hat Grad 1: Welche Stelle macht ${polyText(d1)} = 0 wahr?`
    : deg === 2
      ? `Vor x² steht ${fmt(d1[2])}: Wie teilst du ${polyText(d1)} = 0 zuerst?`
      : `f′ hat Grad ${deg}: Welchen gemeinsamen Faktor klammerst du aus?`;
  const s2 = { ...step("An welchen Stellen hat der Graph eine waagerechte Tangente?", [disp(`f'(x)=${polyTex(d1)}`), lm(roots, { fields: 3, lead: "x =", mistakes: rootMist(f, roots) })], hint2,
    `f′(x) = 0 für x = ${roots.map(fmt).join(", ")}.`,
    [wl("Bedingung", "Waagerechte Tangente heißt Steigung 0: f′(x) = 0.", `${polyTex(d1)}=0`), wl("Lösen", `Die Lösungen sind x = ${roots.map(fmt).join(" und ")}.`)]), hintRetry: solveRetry(d1) };
  return { context: ctx, steps: [s1, s2] };
}

extremBlocks.push(blk("extrem-f-strich-null", (level, rng) => {
  if (level === 1) return fsNull(famQ(rng, { x0Lo: -4, x0Hi: 4, eLo: -6, eHi: 6 }).f, "q");
  if (level === 2) return fsNull(famK(rng, { maxExt: 30 }).f, "k");
  const pick3 = pick(rng, ["s4", "b"]);
  return fsNull(pick3 === "s4" ? famS4(rng).f : famB(rng).f, "q4-" + pick3);
}));

// ===========================================================================
// 8. extrem-sattelstelle-erkennen

function sattelL1(rng: Rng) {
  const satt = coin(rng, 0.4);
  const n = satt ? 3 : pick(rng, [2, 4]);
  const s = coin(rng) ? 1 : -1;
  const c = n === 2 ? pick(rng, [0.5, 1]) : n === 3 ? pick(rng, [0.25, 0.5]) : 0.25;
  const u = randInt(rng, -2, 2), v = randInt(rng, -2, 2);
  const f = add(scale(fromRoots(Array(n).fill(u)), s * c), [v]);
  const g: Content = { t: "coord", xMin: -5, xMax: 5, yMin: -5, yMax: 5, graphs: [{ fn: polyFn(f), label: "f" }], points: [{ at: [u, v], label: "P" }] };
  const OPT = ["Hochpunkt", "Tiefpunkt", "Sattelpunkt"];
  const ans = satt ? 2 : s > 0 ? 1 : 0;
  const msgs: Record<number, string> = {};
  if (satt) { msgs[0] = "Der Graph geht durch P hindurch: auf der einen Seite nach unten, auf der anderen nach oben. Das ist kein Extrempunkt."; msgs[1] = msgs[0]; }
  else { msgs[2] = `Der Graph geht links und rechts von P in dieselbe Richtung weiter (${s > 0 ? "nach oben" : "nach unten"}): Das ist ein Extrempunkt.`; msgs[1 - ans] = "Der Hochpunkt ist der höchste Punkt in seiner Umgebung, der Tiefpunkt der tiefste."; }
  const mistakes = Object.entries(msgs).map(([o, message]) => ({ option: Number(o), message }));
  const st = step("Der Graph hat in P eine waagerechte Tangente. Was für ein Punkt ist P?", [g, { t: "choice", options: OPT, answer: [ans], mistakes }],
    `P liegt bei x = ${fmt(u)}: Verläuft der Graph links und rechts davon auf derselben Seite der Tangente?`,
    `P ist ein ${OPT[ans]}.`,
    [wl("Tangente", "In P liegt die Tangente waagerecht."), wl("Verlauf", satt ? "Der Graph geht durch die Tangente hindurch: kein Extrempunkt, ein Sattelpunkt." : `Der Graph bleibt links und rechts ${s > 0 ? "oberhalb" : "unterhalb"} der Tangente: ${OPT[ans]}.`)]);
  return { context: "graph" + n, steps: [st] };
}

const EXP_TXT: Record<number, string> = { 3: "x³", 4: "x⁴", 5: "x⁵", 6: "x⁶" };
const POWER_ART = ["einen Hochpunkt", "einen Tiefpunkt", "keinen Extrempunkt"];
function sattelL2(rng: Rng) {
  const n = pick(rng, [3, 4, 5, 6]), a = pick(rng, [1, 2, 3]), sg = coin(rng) ? 1 : -1, c = randInt(rng, -3, 3);
  const f: Poly = trim([c, ...Array(n - 1).fill(0), sg * a]);
  const d1 = derive(f);
  const ans = n % 2 === 1 ? 2 : sg > 0 ? 1 : 0;
  const fexpr = `${sg < 0 ? "−" : ""}${a === 1 ? "" : a}${EXP_TXT[n]}${c === 0 ? "" : c > 0 ? ` + ${c}` : ` − ${-c}`}`;
  const s1 = { ...step("Bilde f′.", [text(`Gegeben: f(x) = ${fexpr}`), text("f′(x) = ", tf(pin(d1), { mistakes: derivMistakes(f, 1), fraction: true }))],
    derivHint(f), `f′(x) = ${polyText(d1)}.`, [wl("Ableiten", "Exponent als Faktor nach vorn, Exponent um 1 kleiner; eine Zahl ohne x fällt weg.", `f'(x)=${polyTex(d1)}`)]), hintRetry: deriveRetry(f) };
  const s2 = { ...step("Untersuche die Stelle x = 0.", [disp(`f'(x)=${polyTex(d1)}`), text("f′(0) = ", nn(0, []), ". Bei x = 0 hat f ", pickGap(POWER_ART, ans, ans === 2 ? "Prüfe: Ändert f′ rechts und links von 0 das Vorzeichen? Hier bleibt es gleich." : "Prüfe: f′ wechselt bei 0 das Vorzeichen, also liegt ein Extrempunkt vor.", { tag: "Art falsch", code: "k11.null-gleich-extrem" }), ".")],
    "Setze x = −1 und x = 1 in f′ ein: Ändert sich das Vorzeichen bei 0?",
    `f′(0) = 0; ${POWER_ART[ans]}.`,
    [wl("Waagerechte Tangente", "f′(0) = 0: Bei x = 0 ist die Tangente waagerecht."), wl("Vorzeichen von f′", `f′(−1) = ${fmt(at(d1, -1))}, f′(1) = ${fmt(at(d1, 1))}.`), wl("Schluss", ans === 2 ? "f′ wechselt das Vorzeichen nicht: kein Extrempunkt (Sattelpunkt)." : `f′ wechselt von ${at(d1, -1) > 0 ? "+ nach −" : "− nach +"}: ${POWER_ART[ans]}.`)]), hintRetry: `Links von 0 liefert ${polyText(d1)} den Wert ${fmt(at(d1, -1))}. Setze danach x = 1 ein und vergleiche die Vorzeichen.` };
  return { context: "term", steps: [s1, s2] };
}

const SAT_RIGHT: { t: string; msg: string }[] = [
  { t: "f(x) = x³", msg: "f′(x) = 3x²: Vorzeichen bleibt +, kein Extrempunkt." },
  { t: "f(x) = x⁵", msg: "f′(x) = 5x⁴ ≥ 0: Bei x = 0 kein Vorzeichenwechsel." },
  { t: "f(x) = x⁴ + x³", msg: "f′(x) = x²(4x + 3): Bei 0 kein Vorzeichenwechsel von f′." },
  { t: "f(x) = x³ − x⁵", msg: "f′(x) = x²(3 − 5x²): Nahe 0 bleibt f′ positiv." },
  { t: "f(x) = −x³", msg: "f′(x) = −3x² ≤ 0: Kein Vorzeichenwechsel bei 0." },
  { t: "f(x) = x⁵ + x³", msg: "f′(x) = x²(5x² + 3) ≥ 0: Kein Vorzeichenwechsel." },
  { t: "f(x) = x⁷", msg: "f′(x) = 7x⁶ ≥ 0: Kein Vorzeichenwechsel." },
];
const SAT_WRONG: { t: string; msg: string }[] = [
  { t: "f(x) = x⁴", msg: "f′(x) = 4x³ wechselt bei 0 von − nach +: Tiefpunkt." },
  { t: "f(x) = x⁶", msg: "f′(x) = 6x⁵ wechselt bei 0 von − nach +: Tiefpunkt." },
  { t: "f(x) = x³ + x²", msg: "f′(x) = x(3x + 2) wechselt bei 0 das Vorzeichen: Tiefpunkt." },
  { t: "f(x) = x³ + x", msg: "f′(0) = 1 ≠ 0: Hier gibt es keine waagerechte Tangente." },
  { t: "f(x) = x⁵ − x⁴", msg: "f′(x) = x³(5x − 4) wechselt bei 0 das Vorzeichen: Hochpunkt." },
  { t: "f(x) = −x⁴", msg: "f′(x) = −4x³ wechselt bei 0 von + nach −: Hochpunkt." },
  { t: "f(x) = x⁴ + x", msg: "f′(0) = 1 ≠ 0: Hier gibt es keine waagerechte Tangente." },
  { t: "f(x) = x⁴ − x⁵", msg: "f′(x) = x³(4 − 5x) wechselt bei 0 das Vorzeichen: Tiefpunkt." },
];
function sattelL3(rng: Rng) {
  const c = multiChoice(rng, SAT_RIGHT.map((s) => s.t), SAT_WRONG.map((s) => s.t), 4, { min: 1, max: 3 })!;
  const all = [...SAT_RIGHT, ...SAT_WRONG];
  const mistakes = c.options.map((o, i) => ({ option: i, message: all.find((s) => s.t === o)!.msg }));
  const s = step("Bei welchen Funktionen ist f′(0) = 0, aber x = 0 keine Extremstelle?", [{ ...c, mistakes }],
    `Beginne mit ${c.options[0]}: Ist f′(0) = 0, und wechselt f′ bei 0 das Vorzeichen?`,
    c.answer.map((i) => c.options[i]).join("; ") + ".", c.options.map((o, i) => wl(o, `${c.answer.includes(i) ? "trifft zu" : "trifft nicht zu"}: ${all.find((x) => x.t === o)!.msg}`)));
  return { context: "auswahl", steps: [s] };
}

extremBlocks.push(blk("extrem-sattelstelle-erkennen", (level, rng) => (level === 1 ? sattelL1(rng) : level === 2 ? sattelL2(rng) : sattelL3(rng))));

// ===========================================================================
// 9. extrem-rand-global

function randL1(rng: Rng) {
  const kind = pick(rng, ["line", "line", "line", "par", "cub"]);
  let f: Poly, a: number, b: number;
  if (kind === "line") {
    const m = pick(rng, [1, -1, 2, -2, 0.5, -0.5]);
    a = randInt(rng, -4, 2); b = a + (Math.abs(m) === 0.5 ? pick(rng, [4, 6]) : randInt(rng, 3, 6));
    const y1 = randInt(rng, -3, 3);
    f = add(scale([-a, 1], m), [y1]);
  } else if (kind === "par") {
    const x0 = randInt(rng, -2, 2), sgn = coin(rng) ? 1 : -1, d = randInt(rng, 2, 3);
    f = add(scale(fromRoots([x0, x0]), sgn), [randInt(rng, -3, 2)]);
    if (coin(rng)) { a = x0; b = x0 + d; } else { a = x0 - d; b = x0; }
  } else {
    const w = randInt(rng, -1, 1), sgn = coin(rng) ? 1 : -1;
    f = add(scale(fromRoots([w, w, w]), sgn), [randInt(rng, -1, 1)]);
    a = w - randInt(rng, 1, 2); b = w + randInt(rng, 1, 2);
  }
  const ya = at(f, a), yb = at(f, b);
  if (Math.abs(ya) > 7 || Math.abs(yb) > 7) return randL1(rng);
  const up = yb > ya;
  const win = { xMin: Math.min(-2, a - 1), xMax: Math.max(2, b + 1), yMin: -8, yMax: 8, xStep: 1, yStep: 1, yLabelEvery: 2 };
  const g: Content = graphCoord([{ p: f, label: "f", domain: [a, b] }], win, { dots: [[a, ya], [b, yb]] });
  const mx = up ? [yb, b] : [ya, a], mn = up ? [ya, a] : [yb, b];
  const other = (p: number[]) => (p[1] === a ? b : a);
  const s = step(`Lies am Graphen auf [${fmt(a)}; ${fmt(b)}] den größten und den kleinsten Funktionswert ab.`, [g, text("Größter Funktionswert: ", nn(mx[0], [mis(mn[0], "Das ist der kleinste Wert. Der größte liegt höher.", "Du hast Größten und Kleinsten vertauscht.", "Suche den höchsten Punkt des Graphen.", 0, undefined, "k11.max-min-vertauscht")]), " bei x = ", nn(mx[1], [mis(other(mx), "Das ist die Stelle des kleinsten Wertes.", "Du hast die andere Randstelle genommen.", "Wo ist der Graph am höchsten?", 0, undefined, "k11.max-min-vertauscht")]),
    ". Kleinster Funktionswert: ", nn(mn[0], [mis(mx[0], "Das ist der größte Wert. Der kleinste liegt tiefer.", "Du hast Größten und Kleinsten vertauscht.", "Suche den tiefsten Punkt des Graphen.", 0, undefined, "k11.max-min-vertauscht")]), " bei x = ", nn(mn[1], [mis(other(mn), "Das ist die Stelle des größten Wertes.", "Du hast die andere Randstelle genommen.", "Wo ist der Graph am tiefsten?", 0, undefined, "k11.max-min-vertauscht")]), ".")],
    `Der Graph ist nur von x = ${fmt(a)} bis x = ${fmt(b)} gezeichnet: An welchem Ende liegt der höchste, an welchem der kleinste Wert?`,
    `Größter Wert ${fmt(mx[0])} bei x = ${fmt(mx[1])}, kleinster Wert ${fmt(mn[0])} bei x = ${fmt(mn[1])}.`,
    [wl("Verlauf", `Die Funktion ${up ? "steigt" : "fällt"} auf dem ganzen Intervall: Die Extremwerte liegen an den Rändern.`), wl("Größter Wert", `${fmt(mx[0])} bei x = ${fmt(mx[1])}.`), wl("Kleinster Wert", `${fmt(mn[0])} bei x = ${fmt(mn[1])}.`)]);
  return { context: "monoton-" + kind, steps: [s] };
}

function randL2(rng: Rng) {
  const x0 = randInt(rng, 0, 3), sgn = coin(rng) ? 1 : -1, e = randInt(rng, -3, 3);
  const f = add(scale(fromRoots([x0, x0]), sgn), [e]);
  let u = randInt(rng, 1, 3), v = randInt(rng, 1, 3);
  while (u === v) v = randInt(rng, 1, 3);
  const a = x0 - u, b = x0 + v;
  const ya = at(f, a), yb = at(f, b);
  const max = sgn < 0 ? { x: x0, y: e, inner: true } : ya > yb ? { x: a, y: ya, inner: false } : { x: b, y: yb, inner: false };
  const min = sgn > 0 ? { x: x0, y: e, inner: true } : ya < yb ? { x: a, y: ya, inner: false } : { x: b, y: yb, inner: false };
  const win = { xMin: Math.min(-2, a - 1), xMax: Math.max(3, b + 1), yMin: Math.min(-3, Math.floor(Math.min(ya, yb, e)) - 1), yMax: Math.max(3, Math.ceil(Math.max(ya, yb, e)) + 1), xStep: 1, yStep: 1, yLabelEvery: 1 };
  const g: Content = graphCoord([{ p: f, label: "f", domain: [a, b] }], win, { dots: [[a, ya], [b, yb]] });
  const OPT = ["am Rand", "innen"];
  const mmist = (right: { x: number; y: number; inner: boolean }, which: "max" | "min"): Mistake[] => [ya, yb].map((v) =>
    mis(v, right.inner ? `Vergleiche den ${which === "max" ? "Hochpunkt" : "Tiefpunkt"} im Innern mit den Rändern: Er ist hier extremer.` : `Vergleiche beide Ränder: Gesucht ist der ${which === "max" ? "größte" : "kleinste"} Wert.`, right.inner ? "Du hast einen Randwert genommen, obwohl der Punkt im Innern noch extremer ist." : "Du hast den anderen Randwert genommen.", "Lies die Werte an beiden Rändern und am inneren Extrempunkt ab und vergleiche.", 0, undefined, "k11.rand-vergessen"));
  const innerSel = (inner: boolean) => pickGap(OPT, inner ? 1 : 0, "Der Rand ist eine Grenze des Intervalls, innen liegt ein Hoch- oder Tiefpunkt.", { tag: "Rand/innen vertauscht", code: "k11.rand-innen" });
  const s = step(`Bestimme auf [${fmt(a)}; ${fmt(b)}] den größten und den kleinsten Funktionswert.`, [g,
    text("Größter Funktionswert: ", nn(max.y, mmist(max, "max")), " bei x = ", nn(max.x), " (", innerSel(max.inner), "). Kleinster Funktionswert: ", nn(min.y, mmist(min, "min")), " bei x = ", nn(min.x), " (", innerSel(min.inner), ").")],
    `Im Bild von x = ${fmt(a)} bis x = ${fmt(b)}: Vergleiche den inneren Extrempunkt mit den Werten an beiden Rändern.`,
    `Größter Wert ${fmt(max.y)} bei x = ${fmt(max.x)} (${max.inner ? "innen" : "am Rand"}), kleinster ${fmt(min.y)} bei x = ${fmt(min.x)} (${min.inner ? "innen" : "am Rand"}).`,
    [wl("Kandidaten", `Innen ${sgn < 0 ? "Hochpunkt" : "Tiefpunkt"} bei x = ${fmt(x0)} (y = ${fmt(e)}), Ränder: f(${fmt(a)}) = ${fmt(ya)}, f(${fmt(b)}) = ${fmt(yb)}.`), wl("Größter Wert", `${fmt(max.y)} bei x = ${fmt(max.x)}.`), wl("Kleinster Wert", `${fmt(min.y)} bei x = ${fmt(min.x)}.`)]);
  return { context: "par-rand", steps: [s] };
}

function randL3(rng: Rng) {
  const t = retry(() => {
    const k = famK(rng, { maxExt: 70, dLo: -4, dHi: 4 });
    const a = randInt(rng, -4, -1), b = randInt(rng, 2, 6);
    if ([k.p, k.q].some((x) => x === a || x === b)) return null;
    const cand = [k.p, k.q].filter((x) => x > a && x < b);
    if (!cand.length) return null;
    const xs = [a, ...cand, b];
    const vals = xs.map((x) => at(k.f, x));
    if (vals.some((v) => Math.abs(v) > 130)) return null;
    const mx = Math.max(...vals), mn = Math.min(...vals);
    if (vals.filter((v) => v === mx).length !== 1 || vals.filter((v) => v === mn).length !== 1) return null;
    return { k, a, b, cand, xs, vals, mx, mn };
  });
  const { k, a, b, cand, xs, vals, mx, mn } = t;
  const outside = [k.p, k.q].filter((x) => x <= a || x >= b);
  const d1 = derive(k.f);
  const iv = `[${fmt(a)}; ${fmt(b)}]`;
  const s1 = { ...step(`Bestimme die Stellen im Intervall ${iv}, an denen f′(x) = 0 ist.`, [text(`Gegeben: ${M(fxTex("f", k.f))} auf ${iv}`),
    lm(cand, { fields: 3, lead: "x =", mistakes: [...outside.map((x) => ({ value: x, message: `Diese Stelle liegt nicht im Intervall ${iv}.`, why: "Sie ist Nullstelle von f′, aber außerhalb des betrachteten Bereichs.", next: "Prüfe jede Lösung: Liegt sie zwischen den Intervallgrenzen?", code: "k11.def-bereich" })), ...rootMist(k.f, cand).filter((m) => !outside.includes(m.value as number))] })],
    `Welche der Lösungen von f′(x) = 0 liegen in ${iv}?`,
    `Im Intervall: x = ${cand.map(fmt).join(", ")}.`,
    [wl("Ableitung", "f′ bilden.", `f'(x)=${polyTex(d1)}`), wl("Lösungen", `f′(x) = 0 für x = ${[k.p, k.q].map(fmt).join(" und ")}.`), wl("Im Intervall", `${cand.map(fmt).join(" und ")} liegt im Intervall ${iv}${outside.length ? `, ${outside.map(fmt).join(" und ")} nicht` : ""}.`)]), hintRetry: solveRetry(d1) };
  const rows: Inline[][][] = xs.map((x, i) => [[`x = ${fmt(x)}`], [nn(vals[i], [...(x < 0 && at(k.f, -x) !== vals[i] ? [mis(at(k.f, -x), "Achte beim Einsetzen auf das Vorzeichen: negative Zahlen in Klammern.", "Du hast mit dem Gegenwert der Stelle gerechnet.", "Setze genau die angegebene Stelle ein.", 0, undefined, "k11.vz-testwert")] : [])])]]);
  const s2 = { ...step("Berechne die Funktionswerte an den Kandidaten und an den Rändern.", [text(`${M(fxTex("f", k.f))} auf ${iv}; mögliche Stellen im Intervall: ${cand.map(fmt).join(", ")}.`), plainTable(["Stelle", "f(x)"], rows)],
    `Setze ${cand.map(fmt).join(" und ")} sowie die Ränder ${fmt(a)} und ${fmt(b)} in f ein, nicht in f′.`, xs.map((x, i) => `f(${fmt(x)}) = ${fmt(vals[i])}`).join("; ") + ".",
    xs.map((x, i) => wl(`x = ${fmt(x)}`, `f(${fmt(x)}) = ${fmt(vals[i])}${i === 0 || i === xs.length - 1 ? " (Rand)" : ""}.`))), hintRetry: insertRetry(k.f, xs[0], "f", vals.slice(1)) };
  const opts = xs.map(fmt);
  const inner = cand.map((x) => xs.indexOf(x));
  const bestInner = (want: "max" | "min") => inner.reduce((p, q) => ((want === "max" ? vals[q] > vals[p] : vals[q] < vals[p]) ? q : p));
  const iMax = vals.indexOf(mx), iMin = vals.indexOf(mn);
  const selGap = (idx: number, want: "max" | "min") => {
    const rand = idx === 0 || idx === xs.length - 1;
    return { gap: "select" as const, options: opts, answer: idx, mistakes: opts.map((_, i) => i).filter((i) => i !== idx).map((i) => {
      const forgot = rand && i === bestInner(want);
      return { option: i, message: forgot ? `Vergleiche auch die Werte an den Rändern ${fmt(a)} und ${fmt(b)}.` : "Vergleiche alle Funktionswerte der Tabelle.", tag: forgot ? "Rand vergessen" : "falsche Stelle", code: forgot ? "k11.rand-vergessen" : "k11.vergleich" };
    }) };
  };
  const s3 = step("Wo liegt der größte, wo der kleinste Funktionswert?", [text(`Wertetabelle: ${xs.map((x, i) => `f(${fmt(x)}) = ${fmt(vals[i])}`).join(" · ")}`), text("Der größte Funktionswert liegt bei x = ", selGap(iMax, "max"), ", der kleinste bei x = ", selGap(iMin, "min"), ".")],
    `Vergleiche die Funktionswerte der Tabelle, auch an den Rändern x = ${fmt(a)} und x = ${fmt(b)}.`, `Größter Wert ${fmt(mx)} bei x = ${fmt(xs[iMax])}, kleinster ${fmt(mn)} bei x = ${fmt(xs[iMin])}.`,
    [wl("Größter Wert", `${fmt(mx)} bei x = ${fmt(xs[iMax])}${iMax === 0 || iMax === xs.length - 1 ? " (am Rand)" : " (innen)"}.`), wl("Kleinster Wert", `${fmt(mn)} bei x = ${fmt(xs[iMin])}${iMin === 0 || iMin === xs.length - 1 ? " (am Rand)" : " (innen)"}.`)]);
  return { context: "k-rand", steps: [s1, s2, s3] };
}
extremBlocks.push(blk("extrem-rand-global", (level, rng) => (level === 1 ? randL1(rng) : level === 2 ? randL2(rng) : randL3(rng))));
