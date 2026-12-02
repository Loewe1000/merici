// Klasse 9 · Kapitel 5 Trigonometrie (5.1–5.5, Streifzug Sinus und Kosinus für beliebige Winkel)
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-9.md. Helfer in util-k9-k5.ts.
// Taschenrechner: eigenes Gerät im Gradmaß (DEG); Felder mit Rundungsvorgabe (streng). Wer mit einem gerundeten
// Zwischenergebnis weiterrechnet und dadurch in der letzten Stelle abweicht, bekommt eine Anmerkung (kostet keinen Versuch).
import { keyLike, keyless, rightTriangle } from "@schule/luecken/src/content/helpers";
import { course, ramp } from "@schule/luecken/src/content/sketchkit";
import { figChecked } from "./util-k10-k5";
import { figureLint } from "@schule/luecken/src/ui/content/figureLayoutLegacy";
import { figureFrame, figureLabelCollisions, figureLabels } from "@schule/luecken/src/ui/content/figureLayout";
import type { BlockDef, Content, FigureItem, Inline, Level, NumberGap, Pt, Rng, SelectGap, Step, WorkedLine } from "../types";
import {
  ur, nears, acosD, asinD, atanD, chance, choiceWith, cosD, deg, type Draft, type Fig, figureClear, fit, fix, fmt, lawCos, multiWith, type Names, names,
  OTHER_SETS, pick, randInt, retry, rnum, roundTo, rtFig, sample, sgap, shuffle, sinD, st, STD, tanD, text, triAngles, triFig,
  triSides, u, vertexNames, W, type Wrong, xnum, triNear, fixAngleLabels, triPoints,
} from "./util-k9-k5";
import { rotatePt } from "./util-k8-k2";
import { plainTex, texFixBlocks } from "./util-texfix";
import { shiftItem } from "./util-k3";

/** Klartext-Formel als Formel im Text ($…$) */
const F = (plain: string) => `¤${plainTex(plain)}¤`;
/** Formel mit „≈“ und Leerraum davor einer Lücke */
const FA = (plain: string) => `¤${plainTex(plain)} \\approx¤ `;

const ALL: Level[] = [1, 2, 3];
const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: ALL, generate });
const tbl = (head: Inline[][], rows: Inline[][][]): Content => ({ t: "table", head, rows });
const M = (tex: string, slots?: (NumberGap | SelectGap)[]): Content => (slots?.length ? { t: "math", tex, slots } : { t: "math", tex });
/** Schritt mit zweitem Tipp (hintRetry), der nach dem ersten Fehlversuch erscheint */
const hr = (hintRetry: string, stepValue: Step): Step => ({ ...stepValue, hintRetry });

// Taschenrechner im Bogenmaß
const RAD_MSG = "Steht dein Taschenrechner auf RAD? Stell ihn auf DEG (Gradmaß) um.";
const RAD_WHY = "Dein Ergebnis passt zum Bogenmaß (RAD). In der Geometrie rechnen wir mit Winkeln in Grad – der Taschenrechner muss auf DEG stehen.";
const rad = (v: number): Wrong => ({ v: Math.abs(v), msg: RAD_MSG, why: RAD_WHY, code: "trig.rad", tag: "Modus RAD" });
/** RAD-Fehler mit Vorzeichen (für Felder mit Minus-Taste) */
const radS = (v: number): Wrong => ({ ...rad(v), v });
const sinR = Math.sin, cosR = Math.cos, tanR = Math.tan;
const ROUNDED_MSG = "Fast – rechne mit dem ungerundeten Zwischenergebnis weiter (Speicher des Taschenrechners).";
const near = (v: number): Wrong => ({ v, msg: ROUNDED_MSG, remark: true });

/** zufällige Lage: Drehung in 15°-Schritten */
const turn = (rng: Rng) => randInt(rng, 0, 23) * 15;
/** zufälliger Namenssatz mit rechtem Winkel an der dritten Ecke; std = nur A, B, C mit γ = 90° */
function rtNames(rng: Rng, std: boolean): Names {
  if (std) return STD;
  const set = pick(rng, [["A", "B", "C"], ...OTHER_SETS] as [string, string, string][]);
  return names(shuffle(rng, set) as [string, string, string]);
}
/** Dezimalzahl mit einer Stelle in [lo, hi] */
const d1 = (rng: Rng, lo: number, hi: number) => randInt(rng, Math.round(lo * 10), Math.round(hi * 10)) / 10;
/** spitzer Winkel, ganzzahlig, ohne 30°, 45°, 60° */
const acute = (rng: Rng, lo = 20, hi = 70) => retry(() => randInt(rng, lo, hi), (x) => ![30, 45, 60].includes(x));

// ===========================================================================
// 5.1 Sinus und Kosinus

// trig-seiten-benennen --------------------------------------------------------

const ROLES = ["Hypotenuse", "Ankathete", "Gegenkathete"];
const HYP_WHY = "Die Hypotenuse ist die längste Seite und liegt immer dem rechten Winkel gegenüber. Die beiden anderen Seiten sind die Katheten.";
function roleGap(correct: string): SelectGap {
  const msgs: Record<string, string> = {};
  if (correct === "Hypotenuse") {
    msgs.Ankathete = msgs.Gegenkathete = "Diese Seite liegt dem rechten Winkel gegenüber – das ist die Hypotenuse.";
  } else {
    msgs.Hypotenuse = "Die Hypotenuse liegt dem rechten Winkel gegenüber. Diese Seite ist ein Schenkel des rechten Winkels.";
    if (correct === "Ankathete") msgs.Gegenkathete = "Diese Seite ist ein Schenkel des markierten Winkels – sie liegt an ihm an.";
    else msgs.Ankathete = "Diese Seite berührt den markierten Winkel nicht – sie liegt ihm gegenüber.";
  }
  const details = Object.fromEntries(Object.keys(msgs).map((k) => [k, { why: k === "Hypotenuse" || correct === "Hypotenuse" ? HYP_WHY : "Die Ankathete bildet mit der Hypotenuse den Winkel, die Gegenkathete liegt dem Winkel gegenüber.", code: "trig.rolle" }]));
  return sgap(ROLES, correct, msgs, details);
}

/** Teildreiecke mit der Höhe (Standardnamen, rechter Winkel bei C): Winkel → Seiten nach Rolle */
const PART: Record<string, { hyp: string; adj: string; opp: string; where: string }> = {
  α: { hyp: "b", adj: "q", opp: "h", where: "im Teildreieck mit den Seiten b, h und q" },
  β: { hyp: "a", adj: "p", opp: "h", where: "im Teildreieck mit den Seiten a, h und p" },
  "γ₁": { hyp: "b", adj: "h", opp: "q", where: "im Teildreieck mit den Seiten b, h und q" },
  "γ₂": { hyp: "a", adj: "h", opp: "p", where: "im Teildreieck mit den Seiten a, h und p" },
};

/** rechtwinkliges Dreieck mit Höhe h, Abschnitten p, q; markierte Winkel aus α, β, γ₁, γ₂ */
function altitudeFig(rng: Rng, angles: string[]): Fig {
  const th = randInt(rng, 28, 62);
  const fig = rtFig(sinD(th), cosD(th), { rotate: turn(rng), mirror: chance(rng, 0.5), sides: { a: "a", b: "b", c: "c" }, altitude: { h: "h", p: "p", q: "q" }, size: 9 });
  const poly = fig.items.find((i) => i.k === "polygon") as Extract<FigureItem, { k: "polygon" }>;
  const alt = fig.items.find((i) => i.k === "segment" && i.dashed) as Extract<FigureItem, { k: "segment" }>;
  const [A, B, C] = poly.points;
  for (const g of angles) {
    if (g === "α") fig.items.push({ k: "angle", at: A, a: C, b: B, label: g });
    if (g === "β") fig.items.push({ k: "angle", at: B, a: A, b: C, label: g });
    if (g === "γ₁") fig.items.push({ k: "angle", at: C, a: A, b: alt.to, label: g, r: 1.6 });
    if (g === "γ₂") fig.items.push({ k: "angle", at: C, a: B, b: alt.to, label: g, r: 1.6 });
  }
  return fig;
}

/** Rollen-Tabelle: Zeilen = Seiten, Spalten = Winkel */
function roleTable(sides: string[], cols: { G: string; role: (s: string) => string }[]): Content {
  return tbl([["Seite"], ...cols.map((c) => [`bezüglich ${c.G}`] as Inline[])], sides.map((sd) => [[sd], ...cols.map((c) => [roleGap(c.role(sd))] as Inline[])]));
}

function seitenBenennen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    // Teildreieck mit zwei Winkeln (am Grundseiten-Eck und an C): dieselbe Seite wechselt ihre Rolle
    const left = chance(rng, 0.5);
    const [g1, g2] = left ? ["α", "γ₁"] : ["β", "γ₂"];
    const withBig = chance(rng, 0.4);
    const cols = shuffle(rng, [g1, g2]);
    const P1 = PART[cols[0]], P2 = PART[cols[1]];
    const roleIn = (P: typeof P1) => (sd: string) => (sd === P.hyp ? "Hypotenuse" : sd === P.adj ? "Ankathete" : "Gegenkathete");
    const sides = shuffle(rng, [P1.hyp, P1.adj, P1.opp]);
    const fig = altitudeFig(rng, [g1, g2]);
    const content: Content[] = [fig, roleTable(sides, cols.map((G, k) => ({ G, role: roleIn(k === 0 ? P1 : P2) })))];
    const worked: WorkedLine[] = [
      W("Rechter Winkel", `Im Teildreieck (${PART[g1].where.replace("im Teildreieck mit den Seiten ", "")}) liegt der rechte Winkel am Fußpunkt der Höhe; gegenüber liegt ${P1.hyp} – die Hypotenuse.`),
      W(`Bezüglich ${cols[0]}`, `Ankathete ${P1.adj}, Gegenkathete ${P1.opp}.`),
      W(`Bezüglich ${cols[1]}`, `Ankathete ${P2.adj}, Gegenkathete ${P2.opp} – die Katheten tauschen ihre Rollen.`),
    ];
    let instr = `Bezeichne die Seiten ${P1.where} bezüglich ${cols[0]} und bezüglich ${cols[1]}.`;
    if (withBig) {
      // dazu: großes Dreieck bezüglich des Winkels an der Grundseite
      const G = g1;
      const big = G === "α" ? { a: "Gegenkathete", b: "Ankathete", c: "Hypotenuse" } : { a: "Ankathete", b: "Gegenkathete", c: "Hypotenuse" };
      const order = shuffle(rng, ["a", "b", "c"]);
      content.push(text(`im großen Dreieck ABC bezüglich ${G}:`), roleTable(order, [{ G, role: (sd) => big[sd as "a"] }]));
      worked.push(W("Großes Dreieck", `Rechter Winkel bei C: c ist die Hypotenuse; bezüglich ${G} ist ${G === "α" ? "a" : "b"} die Gegenkathete, ${G === "α" ? "b" : "a"} die Ankathete.`));
      instr = `Bezeichne die Seiten im Teildreieck und im großen Dreieck nach ihrer Rolle.`;
    }
    return {
      steps: [hr(`Am Fußpunkt der Höhe sitzt der rechte Winkel; im Teildreieck liegt ${P1.hyp} dem rechten Winkel gegenüber, ist also die Hypotenuse.`, st(instr, content, `Im Teildreieck mit ${P1.hyp}, ${P1.adj} und ${P1.opp}: Welche Seite liegt dem rechten Winkel gegenüber, welche Seite bildet den Winkel ${cols[0]}?`, worked.map((w) => w.text.replace(/\.$/, "")).join("; "), worked))],
    };
  }
  const N = rtNames(rng, level === 1);
  const th = randInt(rng, 25, 65);
  const both = level !== 1 && chance(rng, 0.5);
  const i = level === 1 ? 0 : pick(rng, [0, 1]);
  const fig = rtFig(sinD(th), cosD(th), {
    names: N.P, rotate: level === 1 ? 0 : turn(rng), mirror: chance(rng, 0.5),
    sides: { a: N.s[0], b: N.s[1], c: N.s[2] }, angle: { at: i === 0 ? "A" : "B", label: N.G[i] }, size: 8,
  });
  if (both) {
    const poly = fig.items.find((it) => it.k === "polygon") as Extract<FigureItem, { k: "polygon" }>;
    const [A, B, C] = poly.points;
    fig.items.push(i === 0 ? { k: "angle", at: B, a: A, b: C, label: N.G[1] } : { k: "angle", at: A, a: C, b: B, label: N.G[0] });
  }
  const colIdx = both ? shuffle(rng, [0, 1]) : [i];
  const role = (k: number, j: number) => (k === 2 ? "Hypotenuse" : k === j ? "Gegenkathete" : "Ankathete");
  const order = shuffle(rng, [0, 1, 2]);
  const cols = colIdx.map((j) => ({ G: N.G[j], role: (sd: string) => role(N.s.indexOf(sd), j) }));
  return {
    steps: [hr(`${N.s[2]} liegt dem rechten Winkel bei ${N.P[2]} gegenüber, ist also die Hypotenuse.`, st(both ? `Bezeichne die Seiten bezüglich ${N.G[colIdx[0]]} und bezüglich ${N.G[colIdx[1]]}.` : `Bezeichne die Seiten des Dreiecks bezüglich des Winkels ${N.G[i]}.`, [
      fig, roleTable(order.map((k) => N.s[k]), cols),
    ], `Welche Seite liegt dem 90°-Winkel bei ${N.P[2]} gegenüber? ${cols.length === 1 ? `Welche Seite bildet den Winkel ${cols[0].G} mit ${N.s[2]}?` : `Welche Seite bildet den Winkel ${cols[0].G} mit ${N.s[2]}, welche den Winkel ${cols[1].G}?`}`,
    colIdx.map((j) => `bezüglich ${N.G[j]}: ${N.s[1 - j]} Ankathete, ${N.s[j]} Gegenkathete`).join("; ") + `; ${N.s[2]} ist die Hypotenuse.`, [
      W("Hypotenuse", `Der rechte Winkel liegt bei ${N.P[2]}. Ihm gegenüber liegt ${N.s[2]} – die Hypotenuse.`),
      ...colIdx.map((j) => W(`Bezüglich ${N.G[j]}`, `${N.s[1 - j]} ist ein Schenkel von ${N.G[j]} (Ankathete), ${N.s[j]} liegt ${N.G[j]} gegenüber (Gegenkathete).`)),
    ]))],
  };
}

// trig-verhaeltnis-aufstellen -----------------------------------------------

type Fn = "sin" | "cos" | "tan";
/** Bruch „fn G = ☐/☐“ mit Auswahl-Lücken; num/den = richtige Seiten, opp/adj/hyp für die Hinweise */
function ratioMath(fn: Fn, G: string, opts: string[], r: { opp: string; adj: string; hyp: string }, prefix = ""): Content {
  const want = fn === "sin" ? [r.opp, r.hyp] : fn === "cos" ? [r.adj, r.hyp] : [r.opp, r.adj];
  const name = (s: string) => (s === r.hyp ? "die Hypotenuse" : s === r.adj ? "die Ankathete" : s === r.opp ? "die Gegenkathete" : "keine Seite dieses Dreiecks");
  const rule = fn === "sin" ? "Sinus = Gegenkathete : Hypotenuse" : fn === "cos" ? "Kosinus = Ankathete : Hypotenuse" : "Tangens = Gegenkathete : Ankathete";
  const msgsFor = (slot: 0 | 1) => Object.fromEntries(opts.filter((o) => o !== want[slot]).map((o) => [o, o === want[1 - slot]
    ? `${o} ist ${name(o)} – ${slot === 0 ? "sie gehört in den Nenner" : "sie gehört in den Zähler"}.`
    : `${o} ist ${name(o)}${slot === 0 ? " – in den Zähler gehört eine andere Seite." : " – in den Nenner gehört eine andere Seite."}`]));
  const detail = { why: `${rule}. Bestimme zuerst, welche Seite bezüglich ${G} welche Rolle hat.`, code: "trig.verhaeltnis" };
  const d = () => Object.fromEntries(opts.map((o) => [o, detail]));
  return M(`${prefix}\\${fn}(${G}) = \\frac{\\slot{0}}{\\slot{1}}`, [sgap(opts, want[0], msgsFor(0), d()), sgap(opts, want[1], msgsFor(1), d())]);
}

function verhaeltnisAufstellen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const angle = pick(rng, ["α", "β"]);
    const fn: Fn = pick(rng, ["sin", "cos"]);
    // Teildreieck mit dem Winkel selbst oder das andere Teildreieck, in dem bei C ein gleich großer Winkel liegt (γ₂ = α, γ₁ = β)
    const twin = chance(rng, 0.5) ? (angle === "α" ? "γ₂" : "γ₁") : null;
    const fig = altitudeFig(rng, twin ? [angle, twin] : [angle]);
    const opts = ["a", "b", "c", "h", "p", "q"];
    const big = angle === "α" ? { opp: "a", adj: "b", hyp: "c" } : { opp: "b", adj: "a", hyp: "c" };
    const part = PART[twin ?? angle];
    const small = { opp: part.opp, adj: part.adj, hyp: part.hyp };
    const f = (r: typeof big) => (fn === "sin" ? `${r.opp} : ${r.hyp}` : `${r.adj} : ${r.hyp}`);
    return {
      steps: [hr(`Im großen Dreieck liegt der rechte Winkel bei C; ${big.hyp} ist die Hypotenuse.`, st(`Drücke ${F(`${fn}(${angle})`)} auf zwei Arten als Seitenverhältnis aus.`, [
        fig,
        text("im großen Dreieck ABC:"), ratioMath(fn, angle, opts, big),
        text(twin ? `${part.where} (dort ist ${twin} = ${angle}):` : `${part.where}:`), ratioMath(fn, twin ?? angle, opts, small),
      ], twin ? `Im Teildreieck mit ${part.hyp}, ${part.adj} und ${part.opp}: Welche Seite liegt ${fn === "cos" ? `an ${twin}` : `${twin} gegenüber`}, welche ist die Hypotenuse?` : `In beiden Dreiecken mit 90°: Welche Seite liegt ${angle} gegenüber, welche bildet ihn?`,
      `${fn}(${angle}) = ${f(big)} = ${f(small)}`, [
        W("Großes Dreieck", `Rechter Winkel bei C: Hypotenuse c, bezüglich ${angle} Gegenkathete ${big.opp}, Ankathete ${big.adj}. Also ${fn}(${angle}) = ${f(big)}.`),
        ...(twin ? [W("Gleiche Winkel", `Im Teildreieck gilt ${twin} = 90° − ${angle === "α" ? "β" : "α"} = ${angle}.`)] : []),
        W("Teildreieck", `Rechter Winkel am Fußpunkt der Höhe: Hypotenuse ${small.hyp}, bezüglich ${twin ?? angle} Gegenkathete ${small.opp}, Ankathete ${small.adj}. Also ${fn}(${angle}) = ${f(small)}.`),
      ]))],
    };
  }
  // Stufe 1: rechter Winkel an der dritten Ecke (C, F, M, T); Stufe 2: an beliebiger Ecke
  const N = level === 1 ? names(pick(rng, [["A", "B", "C"], ...OTHER_SETS] as [string, string, string][])) : rtNames(rng, false);
  const i = pick(rng, [0, 1]);
  const G = N.G[i];
  const r = { opp: N.s[i], adj: N.s[1 - i], hyp: N.s[2] };
  const th = randInt(rng, 25, 65);
  const fig = rtFig(sinD(th), cosD(th), {
    names: N.P, rotate: level === 1 ? 0 : turn(rng), mirror: chance(rng, 0.5),
    sides: { a: N.s[0], b: N.s[1], c: N.s[2] }, angle: { at: i === 0 ? "A" : "B", label: G }, size: 8,
  });
  const opts = [...N.s].sort();
  const fns = shuffle(rng, ["sin", "cos"] as Fn[]);
  return {
    steps: [hr(`Der rechte Winkel liegt bei ${N.P[2]}, die Hypotenuse ist ${r.hyp}.`, st(`Gib ${F(`${fns[0]}(${G})`)} und ${F(`${fns[1]}(${G})`)} als Seitenverhältnis an.`, [
      fig, ratioMath(fns[0], G, opts, r), ratioMath(fns[1], G, opts, r),
    ], `Welche Seite liegt dem 90°-Winkel bei ${N.P[2]} gegenüber? Welche Kathete bildet ${G}, welche liegt ${G} gegenüber?`,
    `sin(${G}) = ${r.opp} : ${r.hyp}, cos(${G}) = ${r.adj} : ${r.hyp}`, [
      W("Rollen bestimmen", `Rechter Winkel bei ${N.P[2]} → Hypotenuse ${r.hyp}. Bezüglich ${G}: Gegenkathete ${r.opp}, Ankathete ${r.adj}.`),
      W("Verhältnisse", `sin(${G}) = Gegenkathete : Hypotenuse = ${r.opp} : ${r.hyp}; cos(${G}) = Ankathete : Hypotenuse = ${r.adj} : ${r.hyp}.`),
    ]))],
  };
}

// trig-wert-winkel --------------------------------------------------------------

function wertWinkel(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const x1 = acute(rng, 5, 85), x2 = acute(rng, 5, 85);
    const f1: Fn = pick(rng, ["sin", "cos"]), f2: Fn = f1 === "sin" ? "cos" : "sin";
    const val = (f: Fn, x: number) => (f === "sin" ? sinD(x) : cosD(x));
    const gap = (f: Fn, x: number) => rnum(val(f, x), 3, { signed: true, wrong: [
      radS(f === "sin" ? sinR(x) : cosR(x)),
      { v: f === "sin" ? cosD(x) : sinD(x), msg: `Das ist ${f === "sin" ? "cos" : "sin"}(${x}°). Achte auf die Taste.`, why: "Sinus und Kosinus desselben Winkels sind verschieden (außer bei 45°).", code: "trig.sin-cos" },
    ] });
    return {
      steps: [hr(`Rechne zuerst ${f1}(${x1}°) aus und schreibe den vollen Wert mit vier Nachkommastellen auf. Danach runden.`, st("Berechne. Runde auf Tausendstel.", [
        M(`\\${f1}(${x1}^\\circ) \\approx \\slot{0}`, [gap(f1, x1)]),
        M(`\\${f2}(${x2}^\\circ) \\approx \\slot{0}`, [gap(f2, x2)]),
      ], `Stell den Taschenrechner auf DEG. Welche Ziffer steht bei ${f1}(${x1}°) an vierter Stelle nach dem Komma?`,
      `${f1}(${x1}°) ≈ ${fix(val(f1, x1), 3)}; ${f2}(${x2}°) ≈ ${fix(val(f2, x2), 3)}`, [
        W("Modus prüfen", "Der Taschenrechner muss auf DEG stehen – sonst rechnet er im Bogenmaß."),
        W("Eintippen und runden", `${f1}(${x1}°) = ${fix(val(f1, x1), 6)}… ≈ ${fix(val(f1, x1), 3)}; ${f2}(${x2}°) = ${fix(val(f2, x2), 6)}… ≈ ${fix(val(f2, x2), 3)}`),
      ]))],
    };
  }
  if (level === 2) {
    const make = (f: Fn) => {
      const v = retry(() => randInt(rng, 8, 97) / 100, (x) => ![0.5].includes(x));
      const a = f === "sin" ? asinD(v) : acosD(v);
      const gap = rnum(a, 1, { unit: "°", wrong: [
        rad(f === "sin" ? Math.asin(v) : Math.acos(v)),
        { v: 90 - a, msg: `Das ist ${f === "sin" ? "cos" : "sin"}⁻¹(${fmt(v)}). Nimm die Umkehrtaste von ${f}.`, why: `Gesucht ist der Winkel, dessen ${f === "sin" ? "Sinus" : "Kosinus"} ${fmt(v)} ist – dafür brauchst du ${f}⁻¹.`, code: "trig.umkehr-falsch" },
      ] });
      return { f, v, a, gap };
    };
    const one = make(pick(rng, ["sin", "cos"]));
    let two = make(one.f === "sin" ? "cos" : "sin");
    while (two.v === one.v) two = make(two.f);
    const G = pick(rng, [["α", "β"], ["β", "γ"], ["α", "γ"]]);
    return {
      steps: [hr(`Für ${G[0]} nimmst du ${one.f}⁻¹ von ${fmt(one.v)}. Tippe den Wert mit allen Ziffern ein und runde erst den Winkel.`, st("Bestimme den spitzen Winkel. Runde auf Zehntelgrad.", [
        M(`\\${one.f}(${G[0]}) = ${fmt(one.v).replace(",", "{,}")} \\quad\\Rightarrow\\quad ${G[0]} \\approx \\slot{0}`, [one.gap]),
        M(`\\${two.f}(${G[1]}) = ${fmt(two.v).replace(",", "{,}")} \\quad\\Rightarrow\\quad ${G[1]} \\approx \\slot{0}`, [two.gap]),
      ], `Welche Taste macht aus ${one.f}(${G[0]}) = ${fmt(one.v)} den Winkel, und welche Ziffer entscheidet über das Runden auf Zehntelgrad?`,
      `${G[0]} = ${one.f}⁻¹(${fmt(one.v)}) ≈ ${deg(one.a)}; ${G[1]} = ${two.f}⁻¹(${fmt(two.v)}) ≈ ${deg(two.a)}`, [
        W("Umkehrtaste", `${one.f}(${G[0]}) = ${fmt(one.v)} → ${G[0]} = ${one.f}⁻¹(${fmt(one.v)}) = ${fix(one.a, 4)}…° ≈ ${deg(one.a)}`),
        W("Zweiter Winkel", `${two.f}(${G[1]}) = ${fmt(two.v)} → ${G[1]} = ${two.f}⁻¹(${fmt(two.v)}) = ${fix(two.a, 4)}…° ≈ ${deg(two.a)}`),
      ]))],
    };
  }
  const kind = randInt(rng, 0, 2);
  if (kind === 0) {
    // Wertebereich: Für welche Gleichungen gibt es einen spitzen Winkel?
    const good = () => `${pick(rng, ["sin", "cos"])}(α) = ${fmt(randInt(rng, 5, 98) / 100)}`;
    const bad = () => pick(rng, [
      () => `${pick(rng, ["sin", "cos"])}(α) = ${fmt(randInt(rng, 101, 190) / 100)}`,
      () => `${pick(rng, ["sin", "cos"])}(α) = −${fmt(randInt(rng, 5, 90) / 100)}`,
      () => `${pick(rng, ["sin", "cos"])}(α) = ${pick(rng, [2, 3, 5])}`,
    ])();
    const nBad = randInt(rng, 1, 2);
    const items = [...Array.from({ length: 4 - nBad }, () => ({ option: good(), correct: true })), ...Array.from({ length: nBad }, () => ({ option: bad(), correct: false, message: "Für spitze Winkel liegen Sinus und Kosinus immer zwischen 0 und 1 – dieser Wert ist unmöglich." }))];
    if (new Set(items.map((i) => i.option)).size < 4) return wertWinkel(level, rng);
    const node = multiWith(rng, items.map((it) => ({ ...it, option: F(it.option) })));
    return {
      steps: [st("Für welche Gleichungen gibt es einen Winkel α zwischen 0° und 90°? Wähle alle passenden.", [node],
        "Eine Kathete ist kürzer als die Hypotenuse. Zwischen welchen Werten muss das Verhältnis dann liegen?",
        "Nur Werte zwischen 0 und 1 sind möglich, denn jede Kathete ist kürzer als die Hypotenuse.", [
          W("Wertebereich", "sin(α) = Gegenkathete : Hypotenuse und cos(α) = Ankathete : Hypotenuse. Die Kathete ist kürzer als die Hypotenuse, beide sind positiv."),
          W("Entscheiden", "Also gilt 0 < sin(α) < 1 und 0 < cos(α) < 1. Werte über 1 oder unter 0 kommen nicht vor."),
        ])],
    };
  }
  if (kind === 1) {
    const x = acute(rng, 5, 85);
    const f: Fn = pick(rng, ["sin", "cos"]);
    const g: Fn = f === "sin" ? "cos" : "sin";
    const gap = xnum(90 - x, { unit: "°", wrong: [
      { v: x, msg: `${f}(${x}°) und ${g}(${x}°) sind verschieden. Welcher Winkel ergänzt ${x}° zu 90°?`, why: `Im rechtwinkligen Dreieck ist die Gegenkathete von α die Ankathete von β = 90° − α.`, code: "trig.komplement" },
      { v: 180 - x, msg: "Die Ergänzung zu 180° hilft hier nicht – die spitzen Winkel ergänzen sich zu 90°.", code: "trig.komplement" },
    ] });
    return {
      steps: [st("Ergänze.", [M(`\\${f}(${x}^\\circ) = \\${g}(\\slot{0})`, [gap])],
        "Im Dreieck mit 90° und den spitzen Winkeln α und β: Die Gegenkathete von α ist die Ankathete von β.",
        `${f}(${x}°) = ${g}(90° − ${x}°) = ${g}(${90 - x}°)`, [
          W("Idee", `Im rechtwinkligen Dreieck gilt α + β = 90°, und sin(α) = cos(β).`),
          W("Einsetzen", `${f}(${x}°) = ${g}(90° − ${x}°) = ${g}(${90 - x}°)`),
        ])],
    };
  }
  const x = acute(rng, 10, 80);
  const f: Fn = pick(rng, ["sin", "cos"]);
  const g: Fn = f === "sin" ? "cos" : "sin";
  const v = roundTo(f === "sin" ? sinD(x) : cosD(x), 4);
  // Wert gegeben, gesucht der Winkel der anderen Funktion mit demselben Wert (kein Abschreiben)
  const gap = xnum(90 - x, { unit: "°", wrong: [
    { v: x, msg: `${g}(${x}°) ist nicht ${fmt(v)} – gesucht ist der Winkel, der ${x}° zu 90° ergänzt.`, code: "trig.komplement" },
    { v: 180 - x, msg: "Die spitzen Winkel ergänzen sich zu 90°, nicht zu 180°.", code: "trig.komplement" },
  ] });
  return {
    steps: [st(`Es gilt ${F(`${f}(${x}°) ≈ ${fmt(v)}`)}. Für welchen spitzen Winkel gilt ${F(`${g}(β) ≈ ${fmt(v)}`)}?`, [M(`\\${g}(\\slot{0}) \\approx ${fmt(v).replace(",", "{,}")}`, [gap])],
      `Welcher Winkel ergänzt ${x}° zu 90°?`, `${g}(${90 - x}°) = ${f}(${x}°) ≈ ${fmt(v)}, also β = ${90 - x}°`, [
        W("Winkel vergleichen", `${x}° + β = 90°: Die beiden Winkel sind die spitzen Winkel eines rechtwinkligen Dreiecks.`),
        W("Werte übertragen", `Die Gegenkathete des einen ist die Ankathete des anderen: ${g}(${90 - x}°) = ${f}(${x}°) ≈ ${fmt(v)}, also β = ${90 - x}°.`),
      ])],
  };
}

// trig-sonderwerte ---------------------------------------------------------------

const SPECIAL = ["0", "½", "½√2", "½√3", "1"];
const specialOf = (f: Fn, x: number) => {
  const s = { 0: 0, 30: 1, 45: 2, 60: 3, 90: 4 }[x as 0 | 30 | 45 | 60 | 90];
  return SPECIAL[f === "sin" ? s : 4 - s];
};
/** Grenzfälle 0° und 90° ohne Einheitskreis */
const limMsg = (f: Fn, x: number) => f === "sin"
  ? (x === 0 ? "Je kleiner der Winkel, desto kürzer die Gegenkathete – bei 0° schrumpft sie auf 0." : "Nähert sich der Winkel 90°, wird die Gegenkathete fast so lang wie die Hypotenuse.")
  : (x === 0 ? "Bei einem sehr kleinen Winkel ist die Ankathete fast so lang wie die Hypotenuse." : "Nähert sich der Winkel 90°, schrumpft die Ankathete gegen 0.");
const SPECIAL_WHY = "Halbes gleichseitiges Dreieck (Seite 2): Katheten 1 und √3 – daraus 30° und 60°. Halbes Quadrat (Seite 1): Diagonale √2 – daraus 45°.";

function sonderwerte(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const pool: [Fn, number][] = [["sin", 0], ["sin", 30], ["sin", 90], ["cos", 0], ["cos", 30], ["cos", 90]];
    const chosen = retry(() => sample(rng, pool, randInt(rng, 3, 4)), (list) => new Set(list.map(([f, x]) => specialOf(f, x))).size >= 3);
    const right = shuffle(rng, SPECIAL);
    const left = chosen.map(([f, x]) => F(`${f}(${x}°)`));
    const answer = chosen.map(([f, x]) => right.indexOf(specialOf(f, x)));
    const mistakes = chosen.flatMap(([f, x], li) => {
      const out: { left: number; right: number; message: string }[] = [];
      if (x === 30) out.push({ left: li, right: right.indexOf(specialOf(f === "sin" ? "cos" : "sin", 30)), message: `Das gehört zu ${f === "sin" ? "cos" : "sin"}(30°). Beim halben gleichseitigen Dreieck liegt 30° der kurzen Kathete gegenüber.` });
      if (x === 0 || x === 90) out.push({ left: li, right: right.indexOf(specialOf(f === "sin" ? "cos" : "sin", x)), message: limMsg(f, x) });
      return out;
    });
    return {
      steps: [st("Ordne die Werte zu.", [{ t: "match", left, right: right.map(F), answer, mistakes }],
        "Denk an das halbe gleichseitige Dreieck mit Seitenlänge 2 und an die Extremfälle 0° und 90°.",
        chosen.map(([f, x]) => `${f}(${x}°) = ${specialOf(f, x)}`).join("; "), [
          W("Herleitung", SPECIAL_WHY),
          W("Werte", chosen.map(([f, x]) => `${f}(${x}°) = ${specialOf(f, x)}`).join("; ")),
        ])],
    };
  }
  if (level === 2) {
    const extra = sample(rng, [0, 30, 90], randInt(rng, 0, 2));
    const angles = shuffle(rng, [45, 60, ...extra]);
    const cols = pick(rng, [["sin"], ["cos"], ["sin", "cos"]] as Fn[][]);
    const gap = (f: Fn, x: number) => sgap(SPECIAL, specialOf(f, x), {
      [specialOf(f === "sin" ? "cos" : "sin", x)]: x === 45 ? "" : x === 0 || x === 90 ? limMsg(f, x) : `Das ist ${f === "sin" ? "cos" : "sin"}(${x}°). Welche Kathete liegt ${x}° gegenüber?`,
    }, { [specialOf(f === "sin" ? "cos" : "sin", x)]: { why: SPECIAL_WHY, code: "trig.sonderwert-vertauscht" } });
    const clean = (g: SelectGap): SelectGap => ({ ...g, mistakes: g.mistakes?.filter((m) => m.message) });
    return {
      steps: [st("Ergänze die Tabelle.", [
        tbl([["Winkel"], ...cols.map((f) => [F(`${f}(α)`)] as Inline[])], angles.map((x) => [[F(`α = ${x}°`)], ...cols.map((f) => [clean(gap(f, x))] as Inline[])])),
      ], "Beim 45°-Winkel hilft das halbe Quadrat, beim 60°-Winkel das halbe gleichseitige Dreieck.",
      angles.map((x) => cols.map((f) => `${f}(${x}°) = ${specialOf(f, x)}`).join(", ")).join("; "), [
        W("Halbes Quadrat", "Seite 1, Diagonale √2: sin(45°) = cos(45°) = 1 : √2 = ½√2."),
        W("Halbes gleichseitiges Dreieck", "Seite 2, halbe Seite 1, Höhe √3: sin(60°) = cos(30°) = ½√3, cos(60°) = sin(30°) = ½."),
      ])],
    };
  }
  // Stufe 3: Herleitung mit Lücken
  const square = chance(rng, 0.45);
  const f: Fn = pick(rng, ["sin", "cos"]);
  if (square) {
    const s = randInt(rng, 3, 20);
    const fig = fit([
      { k: "polygon", points: [[0, 0], [6, 0], [6, 6], [0, 6]], sideLabels: [null, null, `${s} cm`, `${s} cm`] },
      { k: "segment", from: [0, 6], to: [6, 0], color: "coral", label: "d" },
      { k: "angle", at: [0, 6], a: [6, 6], b: [6, 0], label: "45°" },
    ] as FigureItem[]);
    return {
      steps: [hr(`Die beiden Katheten im halben Quadrat sind je ${s} cm lang. Rechne zuerst ${s} · ${s} und verdopple das Ergebnis.`, st(`Leite ${F(`${f}(45°)`)} am Quadrat mit der Seitenlänge ${s} cm her.`, [
        fig,
        M(`d^2 = ${s}^2 + ${s}^2 = \\slot{0}`, [xnum(2 * s * s, { wrong: [{ v: s * s, msg: "Beide Seiten zählen: s² + s².", code: "trig.herleitung" }, { v: 4 * s, msg: "Quadriere die Seitenlängen, bevor du addierst.", code: "trig.herleitung" }] })]),
        { t: "math", tex: `d = \\slot{0}\\sqrt{\\slot{1}}\\,\\text{cm}`, slots: [xnum(s), xnum(2)], groups: [{ kind: "root", coef: 0, rad: 1, value: [s, 2] }] },
        M(`\\${f}(45^\\circ) = \\frac{${s}}{${s}\\sqrt{2}} = \\frac{1}{\\slot{0}}\\sqrt{\\slot{1}}`, [xnum(2), xnum(2)]),
      ], "Die Diagonale teilt das Quadrat in zwei rechtwinklige Dreiecke mit zwei 45°-Winkeln. Nutze den Satz des Pythagoras.",
      `d² = ${2 * s * s}, d = ${s}√2 cm, ${f}(45°) = 1 : √2 = ½√2`, [
        W("Pythagoras", `d² = ${s}² + ${s}² = ${2 * s * s}, also d = √${2 * s * s} = ${s}√2 cm.`),
        W("Verhältnis", `${f}(45°) = ${s} : (${s}√2) = 1 : √2. Erweitern mit √2: √2 : 2 = ½√2.`),
      ]))],
    };
  }
  const s = 2 * randInt(rng, 2, 15);
  const target = f === "sin" ? "60" : "30";
  const fig = fit([
    { k: "polygon", points: [[0, 7], [8, 7], [4, 0.07]], sideLabels: [null, `${s} cm`, `${s} cm`] },
    { k: "segment", from: [4, 0.07], to: [4, 7], dashed: true, label: "h" },
    { k: "right-angle", at: [4, 7], a: [4, 0.07], b: [8, 7] },
    f === "sin" ? { k: "angle", at: [0, 7], a: [8, 7], b: [4, 0.07], label: "60°" } : { k: "angle", at: [4, 0.07], a: [0, 7], b: [4, 7], label: "30°", r: 1.8 },
  ] as FigureItem[]);
  const h2 = (3 * s * s) / 4;
  return {
    steps: [hr(`Die ganze Seite ${s} cm ist die Hypotenuse, die halbe Seite ${s / 2} cm eine Kathete.`, st(`Leite ${F(`${f}(${target}°)`)} am gleichseitigen Dreieck mit der Seitenlänge ${s} cm her.`, [
      fig,
      M(`h^2 = ${s}^2 - ${s / 2}^2 = \\slot{0}`, [xnum(h2, { wrong: [{ v: s * s - s / 2, msg: "Quadriere auch die halbe Seite.", code: "trig.herleitung" }, { v: s * s + (s * s) / 4, msg: "Die Hypotenuse ist die Seite des gleichseitigen Dreiecks – subtrahiere.", code: "trig.herleitung" }] })]),
      { t: "math", tex: `h = \\slot{0}\\sqrt{\\slot{1}}\\,\\text{cm}`, slots: [xnum(s / 2), xnum(3)], groups: [{ kind: "root", coef: 0, rad: 1, value: [s / 2, 3] }] },
      M(`\\${f}(${target}^\\circ) = \\frac{h}{${s}} = \\frac{1}{\\slot{0}}\\sqrt{\\slot{1}}`, [xnum(2), xnum(3)]),
      M(`\\${f === "sin" ? "cos" : "sin"}(${target}^\\circ) = \\frac{${s / 2}}{${s}} = \\frac{1}{\\slot{0}}`, [xnum(2)]),
    ], `Die Höhe halbiert das Dreieck mit Seite ${s} cm. Welche Rolle spielen die halbe Seite und die ganze Seite im Teildreieck?`,
    `h² = ${h2}, h = ${s / 2}√3 cm, ${f}(${target}°) = h : ${s} = ½√3, ${f === "sin" ? "cos" : "sin"}(${target}°) = ${s / 2} : ${s} = ½`, [
      W("Pythagoras", `h² = ${s}² − ${s / 2}² = ${s * s} − ${s * s / 4} = ${h2}, also h = ${s / 2}√3 cm.`),
      W("Verhältnis", `${f}(${target}°) = h : ${s} = ${s / 2}√3 : ${s} = ½√3 (h ist ${f === "sin" ? "Gegenkathete von 60°" : "Ankathete von 30°"}).`),
      W("Halbe Seite", `Die halbe Seite ${s / 2} cm ist ${f === "sin" ? "Ankathete von 60°" : "Gegenkathete von 30°"}: ${f === "sin" ? "cos" : "sin"}(${target}°) = ${s / 2} : ${s} = ½.`),
    ]))],
  };
}

// trig-sin-cos-seite -----------------------------------------------------------------

type Want = "opp" | "adj" | "hyp";
interface RtCase { N: Names; i: number; ang: number; hyp: number; unit: string; d: number }
const sideLen = (c: RtCase, w: Want) => (w === "hyp" ? c.hyp : w === "opp" ? c.hyp * sinD(c.ang) : c.hyp * cosD(c.ang));
const sideName = (c: RtCase, w: Want) => (w === "hyp" ? c.N.s[2] : w === "opp" ? c.N.s[c.i] : c.N.s[1 - c.i]);
const ROLE_DE: Record<Want, string> = { opp: "Gegenkathete", adj: "Ankathete", hyp: "Hypotenuse" };

/** Figur zum Fall: gegebene Seite mit Wert, gesuchte mit Namen, Winkel mit Gradzahl */
function caseFig(rng: Rng, c: RtCase, given: Want | null, want: Want | null, lage: boolean, angLabel?: string): Fig {
  const lab = (w: Want) => (w === given ? u(sideLen(c, w), c.unit) : w === want ? sideName(c, w) : undefined);
  const byIdx = (k: number) => lab(k === 2 ? "hyp" : k === c.i ? "opp" : "adj");
  const opp = sinD(c.ang), adj = cosD(c.ang);
  return rtFig(c.i === 0 ? opp : adj, c.i === 0 ? adj : opp, {
    names: c.N.P, rotate: lage ? turn(rng) : 0, mirror: chance(rng, 0.5),
    sides: { a: byIdx(0), b: byIdx(1), c: byIdx(2) }, angle: { at: c.i === 0 ? "A" : "B", label: angLabel ?? `${c.N.G[c.i]} = ${c.ang}°` }, size: 8,
  });
}

function newCase(rng: Rng, std: boolean): RtCase {
  const N = rtNames(rng, std);
  const unit = pick(rng, ["cm", "cm", "m"]);
  return { N, i: pick(rng, [0, 1]), ang: acute(rng, 22, 68), hyp: d1(rng, 4, 14), unit, d: unit === "m" ? 2 : 1 };
}

function sideWrongs(c: RtCase, given: Want, want: Want): Wrong[] {
  const g = sideLen(c, given), a = c.ang;
  const S = sinD(a), C = cosD(a);
  const out: Wrong[] = [];
  const other: Record<string, number> = {};
  if (given === "hyp") {
    other.fn = want === "opp" ? g * C : g * S;
    out.push({ v: other.fn, msg: `Falsche Kathete: ${want === "opp" ? "Die Gegenkathete gehört zum Sinus." : "Die Ankathete gehört zum Kosinus."}`, why: "sin = Gegenkathete : Hypotenuse, cos = Ankathete : Hypotenuse. Prüfe, ob die gesuchte Seite am Winkel anliegt oder ihm gegenüberliegt.", code: "trig.falsche-kathete", tag: "sin/cos vertauscht" });
    out.push({ v: g / (want === "opp" ? S : C), msg: "Die Kathete ist kürzer als die Hypotenuse – multipliziere statt zu dividieren.", why: "Aus sin(α) = a : c folgt a = c · sin(α) (mal c auf beiden Seiten).", code: "trig.umstellen", tag: "geteilt statt mal" });
    out.push(rad(want === "opp" ? g * sinR(a) : g * cosR(a)));
    out.push(...nears((r) => g * r(want === "opp" ? S : C), [2, 3]));
  } else {
    const f = given === "opp" ? S : C;
    out.push({ v: g * f, msg: "Die Hypotenuse ist die längste Seite – dein Ergebnis ist kürzer als die gegebene Kathete.", why: `Aus ${given === "opp" ? "sin" : "cos"}(α) = ${ROLE_DE[given]} : Hypotenuse folgt Hypotenuse = ${ROLE_DE[given]} : ${given === "opp" ? "sin" : "cos"}(α).`, code: "trig.umstellen", tag: "mal statt geteilt" });
    out.push({ v: g / (given === "opp" ? C : S), msg: `Falsche Funktion: Zur ${ROLE_DE[given]} und Hypotenuse gehört ${given === "opp" ? "der Sinus" : "der Kosinus"}.`, why: "sin = Gegenkathete : Hypotenuse, cos = Ankathete : Hypotenuse.", code: "trig.falsche-kathete", tag: "sin/cos vertauscht" });
    out.push(rad(g / (given === "opp" ? sinR(a) : cosR(a))));
    out.push(...nears((r) => g / r(f), [2, 3]));
  }
  return out;
}

function sinCosSeite(level: Level, rng: Rng): Draft {
  const c = newCase(rng, level === 1);
  let given: Want, want: Want;
  if (level === 1) { given = "hyp"; want = pick(rng, ["opp", "adj"]); }
  else if (level === 2) { given = pick(rng, ["opp", "adj"]); want = "hyp"; }
  else [given, want] = pick(rng, [["hyp", "opp"], ["hyp", "adj"], ["opp", "hyp"], ["adj", "hyp"]] as [Want, Want][]);
  // gegebene Kathete mit glatter Länge: Hypotenuse daraus zurückrechnen
  if (given !== "hyp") { const leg = d1(rng, 2.5, 11); c.hyp = leg / (given === "opp" ? sinD(c.ang) : cosD(c.ang)); }
  const G = c.N.G[c.i];
  const x = sideName(c, want), gv = roundTo(sideLen(c, given), 1);
  const res = sideLen(c, want);
  const fn: Fn = (given === "opp" || want === "opp") ? "sin" : "cos";
  const gName = sideName(c, given);
  const fig = caseFig(rng, c, given, want, level === 3);
  const gap = rnum(res, c.d, { unit: c.unit, wrong: sideWrongs(c, given, want) });
  const rw = c.d === 1 ? "Zehntel" : "Hundertstel";
  const formula = want === "hyp" ? `${x} = ${gName} : ${fn}(${G})` : `${x} = ${gName} · ${fn}(${G})`;
  const calc = want === "hyp" ? `${x} = ${u(gv, c.unit)} : ${fn}(${c.ang}°) ≈ ${ur(res, c.d, c.unit)}` : `${x} = ${u(gv, c.unit)} · ${fn}(${c.ang}°) ≈ ${ur(res, c.d, c.unit)}`;
  const worked: WorkedLine[] = [
    W("Rollen", `Bezüglich ${G}: ${gName} ist die ${ROLE_DE[given]}, ${x} die ${ROLE_DE[want]}.`),
    W("Ansatz", `${fn}(${G}) = ${fn === "sin" ? "Gegenkathete" : "Ankathete"} : Hypotenuse → ${formula}`),
    W("Rechnen", calc),
  ];
  const content: Content[] = [fig];
  if (level === 1) {
    const opts = [`sin(${c.ang}°)`, `cos(${c.ang}°)`];
    content.push(M(`${x} = ${fmt(gv).replace(",", "{,}")}\\,\\text{${c.unit}} \\cdot \\slot{0}`, [sgap(opts, `${fn}(${c.ang}°)`, {
      [`${fn === "sin" ? "cos" : "sin"}(${c.ang}°)`]: `${x} ist die ${ROLE_DE[want]} von ${G}. Welche Funktion gehört zu ${ROLE_DE[want]} und Hypotenuse?`,
    }, { [`${fn === "sin" ? "cos" : "sin"}(${c.ang}°)`]: { why: "sin = Gegenkathete : Hypotenuse, cos = Ankathete : Hypotenuse.", code: "trig.falsche-kathete" } })]));
  }
  content.push(text(`${x} ≈ `, gap));
  const rolePhrase = (w: Want) => (w === "hyp" ? "liegt dem rechten Winkel gegenüber, ist also die Hypotenuse" : w === "opp" ? "liegt dem Winkel gegenüber" : "liegt am Winkel an");
  const steps: Step[] = [hr(`Bei ${c.ang}°: ${gName} ${rolePhrase(given)}; ${x} ${rolePhrase(want)}.`, st(`Berechne ${x}. Runde auf ${rw}.`, content,
    want === "hyp" ? `Bezüglich des ${c.ang}°-Winkels ${G}: Liegt ${gName} an oder gegenüber? Welche Funktion verbindet ${gName} mit der Hypotenuse ${x}?` : `Bezüglich des ${c.ang}°-Winkels ${G}: Liegt ${x} an oder gegenüber? Welche Funktion verbindet ${x} mit ${gName}?`,
    `${formula}; ${calc}`, worked))];
  if (level >= 2) {
    steps.push(st("Nils sagt: „Ich multipliziere immer mit dem Sinus.“ Warum stimmt das nicht?", [
      choiceWith(rng, "Die gesuchte Seite entscheidet: Steht sie im Zähler, wird multipliziert; die Hypotenuse wird durch sin bzw. cos geteilt.", [
        { option: "Weil man immer teilen muss.", message: "Nur die Hypotenuse wird geteilt – eine gesuchte Kathete wird multipliziert." },
        { option: "Weil man mit dem Tangens rechnen muss.", message: "Zu Kathete und Hypotenuse gehören Sinus bzw. Kosinus, nicht der Tangens." },
      ]),
    ], `Im Ansatz zu ${G} = ${c.ang}°: Steht die gesuchte Seite ${x} im Zähler oder im Nenner?`, `Aus ${fn}(${G}) = ${fn === "sin" ? "Gegenkathete" : "Ankathete"} : Hypotenuse folgt: Steht die gesuchte Seite im Zähler, wird multipliziert; steht sie im Nenner, wird geteilt.`, [
      W("Weg hier", want === "hyp" ? `Gesucht ist die Hypotenuse ${x} (Nenner): ${x} = ${gName} : ${fn}(${G}) – Division.` : `Gesucht ist die Kathete ${x} (Zähler): ${x} = ${gName} · ${fn}(${G}) – Multiplikation.`),
      W("Andersherum", want === "hyp" ? `Wäre eine Kathete gesucht, stünde sie im Zähler: Kathete = ${gName} · ${fn}(${G}).` : `Wäre die Hypotenuse gesucht, würde geteilt: Hypotenuse = ${gName} : ${fn}(${G}).`),
    ]));
  }
  return { steps };
}

// trig-sin-cos-winkel ------------------------------------------------------------------

function sinCosWinkel(level: Level, rng: Rng): Draft {
  const c = newCase(rng, level === 1);
  const G = c.N.G[c.i], H = c.N.G[1 - c.i];
  const leg: Want = level === 1 ? "opp" : level === 2 ? "adj" : pick(rng, ["opp", "adj"]);
  const fn: Fn = leg === "opp" ? "sin" : "cos";
  const L = roundTo(sideLen(c, leg), 1), Hy = c.hyp;
  let lText = u(L, c.unit, c.d), hText = u(Hy, c.unit, 1);
  let ratio = L / Hy;
  let unitNote = "";
  let unitHint = "";
  let hTextConv = hText;
  if (level === 3) {
    // Seiten in verschiedenen Einheiten
    const pair = pick(rng, [["cm", "m", 100], ["mm", "cm", 10], ["m", "km", 1000], ["dm", "m", 10]] as [string, string, number][]);
    const hyp = pair[2] === 1000 ? d1(rng, 1.2, 4.8) : pair[2] === 100 ? d1(rng, 1.2, 3.6) : d1(rng, 2.4, 9.6);
    const legSmall = Math.round(hyp * pair[2] * (leg === "opp" ? sinD(c.ang) : cosD(c.ang)));
    lText = `${fmt(legSmall)} ${pair[0]}`; hText = `${fmt(hyp)} ${pair[1]}`;
    ratio = legSmall / (hyp * pair[2]);
    hTextConv = u(roundTo(hyp * pair[2], 3), pair[0]);
    unitNote = `${hText} = ${hTextConv}`;
    unitHint = `1 ${pair[1]} = ${pair[2]} ${pair[0]}`;
  }
  const a = fn === "sin" ? asinD(ratio) : acosD(ratio);
  const angWrong: Wrong[] = [
    { v: 90 - a, msg: `Das ist der andere spitze Winkel. ${fn === "sin" ? "Die Gegenkathete gehört zum Sinus." : "Die Ankathete gehört zum Kosinus."}`, why: "Zu Gegenkathete und Hypotenuse gehört sin⁻¹, zu Ankathete und Hypotenuse cos⁻¹.", code: "trig.falsche-kathete", tag: "sin/cos vertauscht" },
    rad(fn === "sin" ? Math.asin(ratio) : Math.acos(ratio)),
    { v: atanD(ratio), msg: "Der Tangens gehört zu den beiden Katheten. Hier ist eine Seite die Hypotenuse.", code: "trig.falsche-funktion" },
    ...nears((r) => (fn === "sin" ? asinD(r(ratio)) : acosD(r(ratio))), [2, 3]),
  ];
  const fig = rtFig(c.i === 0 ? sinD(c.ang) : cosD(c.ang), c.i === 0 ? cosD(c.ang) : sinD(c.ang), {
    names: c.N.P, rotate: level === 1 ? 0 : turn(rng), mirror: chance(rng, 0.5), size: 8,
    sides: { a: c.i === 0 ? (leg === "opp" ? lText : undefined) : (leg === "adj" ? lText : undefined), b: c.i === 1 ? (leg === "opp" ? lText : undefined) : (leg === "adj" ? lText : undefined), c: hText },
    angle: { at: c.i === 0 ? "A" : "B", label: G },
  });
  const content: Content[] = [fig, text(`${G} ≈ `, rnum(a, 1, { unit: "°", wrong: angWrong }))];
  const worked: WorkedLine[] = [
    W("Rollen", `Bezüglich ${G} ist ${lText} die ${ROLE_DE[leg]}, ${hText} die Hypotenuse.`),
    ...(unitNote ? [W("Einheiten angleichen", unitNote)] : []),
    W("Winkel", `${fn}(${G}) = ${fmt(roundTo(ratio, 4))}… → ${G} = ${fn}⁻¹(${fmt(roundTo(ratio, 4))}…) ≈ ${deg(a)}`),
  ];
  let instr = `Berechne ${G}. Runde auf Zehntelgrad.`;
  if (level === 2) {
    content.push(text(`${H} ≈ `, rnum(90 - a, 1, { unit: "°", wrong: [
      { v: a, msg: `Das ist ${G}. Die beiden spitzen Winkel ergänzen sich zu 90°.`, code: "trig.winkelsumme" },
      { v: 180 - a, msg: "Im rechtwinkligen Dreieck ergänzen sich die spitzen Winkel zu 90°, nicht zu 180°.", code: "trig.winkelsumme" },
      ...nears((r) => 90 - r(fn === "sin" ? asinD(r(ratio)) : acosD(r(ratio)) + 0), [2, 3]),
    ] })));
    worked.push(W("Zweiter Winkel", `${H} = 90° − ${G} ≈ 90° − ${deg(a)} = ${deg(90 - a)}`));
    instr = `Berechne ${G} und ${H}. Runde auf Zehntelgrad.`;
  }
  const steps: Step[] = [hr(level === 3 ? `${unitHint}, also ${unitNote}. Teile dann ${lText} durch ${hTextConv}.` : `Damit gilt ${fn}(${G}) = ${lText} : ${hText}.`, st(instr, content, level === 3 ? `${unitHint}: Rechne ${lText} und ${hText} erst in dieselbe Einheit um.` : `Bezüglich ${G}: Ist ${lText} die Gegenkathete oder die Ankathete? Welche Umkehrfunktion gehört zu dieser Kathete und der Hypotenuse?`,
    `${G} = ${fn}⁻¹(${lText} : ${hText}) ≈ ${deg(a)}${level === 2 ? `; ${H} ≈ ${deg(90 - a)}` : ""}`, worked))];
  if (level === 2) {
    steps.push(st(`Warum ist der zweite spitze Winkel $${H} = 90° − ${G}$?`, [
      choiceWith(rng, "Weil die drei Winkel zusammen 180° ergeben und der rechte Winkel 90° groß ist.", [
        { option: "Weil beide spitzen Winkel gleich groß sind.", message: "Gleich groß sind sie nur im gleichschenkligen Sonderfall, nicht allgemein." },
        { option: "Weil Nebenwinkel gleich groß sind.", message: "Hier geht es um die Winkelsumme im Dreieck, nicht um Nebenwinkel." },
      ]),
    ], `Zusammen 180°, der rechte Winkel zählt 90°: Welche Summe bleibt für ${G} und ${H} übrig?`, `${G} + ${H} + 90° = 180° → ${H} = 90° − ${G}.`, [
      W("Winkelsumme", "Im Dreieck gilt α + β + γ = 180°."),
      W("Rechter Winkel", `${H} = 180° − 90° − ${G} = 90° − ${G}.`),
    ]));
  }
  return { steps };
}

// trig-messen-naeherung -------------------------------------------------------------------

function messen(level: Level, rng: Rng): Draft {
  const ang = acute(rng, 25, 62);
  const cBox = randInt(rng, 10, 14);
  const aBox = cBox * sinD(ang), bBox = cBox * cosD(ang);
  const cm = (box: number) => box / 2;
  const measure = (v: number) => xnum(roundTo(v, 1), { unit: "cm", tolerance: 0.1 });
  const mirror = chance(rng, 0.5);
  if (level < 3) {
    const fig: Fig = { ...rightTriangle({ a: roundTo(aBox, 2), b: roundTo(bBox, 2), mirror, rotate: level === 2 ? pick(rng, [0, 15, 30, 345, 330]) : 0, sides: { a: "a", b: "b", c: "c" }, angle: { at: "A", label: level === 2 ? `${ang}°` : "α" } }), tool: "geodreieck" };
    const content: Content[] = [fig, text("a ≈ ", measure(cm(aBox)), "     c ≈ ", measure(cm(cBox)))];
    const worked: WorkedLine[] = [
      W("Messen", `Leg das Geodreieck mit der Null an eine Ecke: a ≈ ${ur(cm(aBox), 1, "cm")}, c ≈ ${ur(cm(cBox), 1, "cm")}.`),
    ];
    if (level === 2) {
      content.push(text(FA("a : c"), xnum(roundTo(sinD(ang), 2), { tolerance: 0.05, wrong: [{ v: roundTo(1 / sinD(ang), 2), msg: "Andersherum: Gegenkathete durch Hypotenuse.", code: "trig.kehrwert" }] })));
      content.push(text(`sin(${ang}°) ≈ `, rnum(sinD(ang), 2, { wrong: [rad(sinR(ang))] })));
      worked.push(W("Verhältnis", `a : c ≈ ${fix(cm(aBox), 1)} : ${fix(cm(cBox), 1)} ≈ ${fix(sinD(ang), 2)}`), W("Vergleich", `Taschenrechner: sin(${ang}°) ≈ ${fix(sinD(ang), 2)} – das gemessene Verhältnis stimmt bis auf Messfehler überein.`));
    } else worked.push(W("Einordnen", "a liegt dem Winkel α gegenüber (Gegenkathete), c dem rechten Winkel (Hypotenuse)."));
    return {
      steps: [st(level === 1 ? "Miss die Gegenkathete a und die Hypotenuse c mit dem Geodreieck auf Millimeter genau." : "Miss a und c auf Millimeter genau, bilde das Verhältnis ¤a \\mathbin{:} c¤ (auf Hundertstel) und vergleiche mit dem Taschenrechner (auf Hundertstel).",
        content, level === 1 ? "Leg die Null des Geodreiecks an ein Ende der Strecke, die du misst. Welche Strecke liegt dem Winkel α gegenüber, welche dem rechten Winkel?" : "Leg die Null des Geodreiecks an ein Ende der Strecke, die du misst. Welche Strecke liegt dem Winkel gegenüber, welche dem rechten Winkel?",
        level === 1 ? `a ≈ ${ur(cm(aBox), 1, "cm")}, c ≈ ${ur(cm(cBox), 1, "cm")}` : `a : c ≈ ${fix(sinD(ang), 2)} ≈ sin(${ang}°)`, worked)],
    };
  }
  // Stufe 3: zwei ähnliche Dreiecke
  const k = pick(rng, [1.5, 2]);
  const c1 = randInt(rng, 6, k === 2 ? 7 : 9), c2 = c1 * k;
  const t1 = rightTriangle({ a: roundTo(c1 * sinD(ang), 2), b: roundTo(c1 * cosD(ang), 2), mirror, sides: { a: `${fix(c1 * sinD(ang) / 2, 1)} cm`, c: `${fmt(c1 / 2)} cm` }, angle: { at: "A", label: "α" } });
  const t2 = rightTriangle({ a: roundTo(c2 * sinD(ang), 2), b: roundTo(c2 * cosD(ang), 2), mirror, names: ["A′", "B′", "C′"], sides: { a: "a′", b: "b′", c: "c′" }, angle: { at: "A", label: "α" } });
  const shift = t1.width + 1;
  const items: FigureItem[] = [...t1.items, ...t2.items.map((it) => {
    const mv = (p: Pt): Pt => [p[0] + shift, p[1] + (t1.height > t2.height ? t1.height - t2.height : 0)];
    if (it.k === "polygon") return { ...it, points: it.points.map(mv) };
    if (it.k === "right-angle" || it.k === "angle") return { ...it, at: mv(it.at), a: mv(it.a), b: mv(it.b) };
    if (it.k === "text") return { ...it, at: mv(it.at) };
    return it;
  })];
  const t1Up = t2.height > t1.height ? t2.height - t1.height : 0;
  const items1 = items.map((it, idx) => {
    if (idx >= t1.items.length || !t1Up) return it;
    const mv = (p: Pt): Pt => [p[0], p[1] + t1Up];
    if (it.k === "polygon") return { ...it, points: it.points.map(mv) };
    if (it.k === "right-angle" || it.k === "angle") return { ...it, at: mv(it.at), a: mv(it.a), b: mv(it.b) };
    if (it.k === "text") return { ...it, at: mv(it.at) };
    return it;
  });
  const fig: Fig = { t: "figure", width: roundTo(shift + t2.width, 2), height: roundTo(Math.max(t1.height, t2.height), 2), items: items1, tool: "geodreieck" };
  const r1 = roundTo(c1 * sinD(ang) / 2, 1) / (c1 / 2);
  return {
    steps: [
      st("Miss im rechten Dreieck a′ und c′ auf Millimeter genau und bilde das Verhältnis ¤a' \\mathbin{:} c'¤ (auf Hundertstel).", [
        fig, text("¤a' \\approx¤ ", measure(c2 * sinD(ang) / 2), "     ¤c' \\approx¤ ", measure(c2 / 2), `     ${FA("a′ : c′")}`, xnum(roundTo(sinD(ang), 2), { tolerance: 0.07 })),
      ], "Beide Dreiecke haben denselben Winkel α. Miss a′ und c′ auf 1 mm genau, dann teile a′ durch c′.", `a′ : c′ ≈ ${fix(sinD(ang), 2)}`, [
        W("Messen", `a′ ≈ ${ur(c2 * sinD(ang) / 2, 1, "cm")}, c′ ≈ ${ur(c2 / 2, 1, "cm")}`),
        W("Verhältnis", `a′ : c′ ≈ ${fix(sinD(ang), 2)} – im linken Dreieck: ${fix(c1 * sinD(ang) / 2, 1)} : ${fmt(c1 / 2)} ≈ ${fix(r1, 2)}.`),
      ]),
      st("Warum stimmen ¤a \\mathbin{:} c¤ und ¤a' \\mathbin{:} c'¤ (bis auf Messfehler) überein?", [choiceWith(rng, "Die Dreiecke sind ähnlich: Sie stimmen in allen Winkeln überein, also auch in den Seitenverhältnissen.", [
        { option: "Weil beide Dreiecke rechtwinklig sind – das Verhältnis ist bei allen rechtwinkligen Dreiecken gleich.", message: "Rechtwinklig allein reicht nicht: Bei einem anderen Winkel α ändert sich das Verhältnis." },
        { option: "Weil jede Seite des rechten Dreiecks um dieselbe Länge länger ist.", message: "Die Seiten wachsen nicht um dieselbe Länge, sondern mit demselben Faktor." },
        { option: "Das ist Zufall – bei anderen Längen wäre das Verhältnis anders.", message: "Kein Zufall: Solange α gleich bleibt, bleibt auch a : c gleich." },
      ])], "Beide Dreiecke haben den Winkel α und einen 90°-Winkel. Was folgt daraus für die Seitenverhältnisse?", "Gleiche Winkel → ähnliche Dreiecke → gleiche Seitenverhältnisse. Deshalb hängt sin(α) nur von α ab.", [
        W("Gemeinsamkeit", "Beide Dreiecke haben einen rechten Winkel und den Winkel α – also stimmen alle Winkel überein."),
        W("Folgerung", "Dreiecke mit gleichen Winkeln sind ähnlich; ihre Seitenverhältnisse sind gleich. Darum ist a : c = sin(α) unabhängig von der Größe."),
      ]),
    ],
  };
}

// ===========================================================================
// 5.2 Tangens

// tangens-verhaeltnis -----------------------------------------------------------

function tangensVerhaeltnis(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const opts = ["sin(α)", "cos(α)", "tan(α)", "sin(β)", "cos(β)", "tan(β)", "1"];
    const pool: { tex: string; ans: string; why: string }[] = [
      { tex: "\\frac{\\sin(\\alpha)}{\\cos(\\alpha)}", ans: "tan(α)", why: "(a : c) : (b : c) = a : b" },
      { tex: "\\frac{\\sin(\\beta)}{\\cos(\\beta)}", ans: "tan(β)", why: "(b : c) : (a : c) = b : a" },
      { tex: "\\tan(\\alpha) \\cdot \\tan(\\beta)", ans: "1", why: "(a : b) · (b : a) = 1" },
      { tex: "\\frac{1}{\\tan(\\alpha)}", ans: "tan(β)", why: "1 : (a : b) = b : a" },
      { tex: "\\frac{1}{\\tan(\\beta)}", ans: "tan(α)", why: "1 : (b : a) = a : b" },
      { tex: "\\frac{\\cos(\\alpha)}{\\sin(\\alpha)}", ans: "tan(β)", why: "(b : c) : (a : c) = b : a" },
      { tex: "\\frac{\\sin(\\alpha)}{\\cos(\\beta)}", ans: "1", why: "(a : c) : (a : c) = 1" },
      { tex: "\\frac{\\cos(\\beta)}{\\sin(\\beta)}", ans: "tan(α)", why: "(a : c) : (b : c) = a : b" },
      { tex: "\\tan(\\alpha) \\cdot \\cos(\\alpha)", ans: "sin(α)", why: "(a : b) · (b : c) = a : c" },
      { tex: "\\tan(\\beta) \\cdot \\cos(\\beta)", ans: "sin(β)", why: "(b : a) · (a : c) = b : c" },
      { tex: "\\frac{\\sin(\\beta)}{\\tan(\\beta)}", ans: "cos(β)", why: "(b : c) : (b : a) = a : c" },
      { tex: "\\frac{\\sin(\\alpha)}{\\tan(\\alpha)}", ans: "cos(α)", why: "(a : c) : (a : b) = b : c" },
      { tex: "\\frac{\\cos(\\alpha)}{\\tan(\\beta)}", ans: "sin(α)", why: "(b : c) : (b : a) = a : c" },
      { tex: "\\tan(\\alpha) \\cdot \\sin(\\beta)", ans: "sin(α)", why: "(a : b) · (b : c) = a : c" },
    ];
    const RATIO: Record<string, string> = { "sin(α)": "a : c", "cos(α)": "b : c", "tan(α)": "a : b", "sin(β)": "b : c", "cos(β)": "a : c", "tan(β)": "b : a", "1": "1" };
    const two = retry(() => sample(rng, pool, 2), (p) => p[0].ans !== p[1].ans);
    const th = randInt(rng, 25, 65);
    const fig = rtFig(sinD(th), cosD(th), { sides: { a: "a", b: "b", c: "c" }, angle: { at: "A", label: "α" }, mirror: chance(rng, 0.5), rotate: turn(rng), size: 7 });
    { const poly = fig.items.find((it) => it.k === "polygon") as Extract<FigureItem, { k: "polygon" }>; const [A, B, C] = poly.points; fig.items.push({ k: "angle", at: B, a: C, b: A, label: "β" }); }
    const gap = (ans: string) => sgap(opts, ans, Object.fromEntries(opts.filter((o) => o !== ans).map((o) => [o, o === "1" ? "Kürzt sich wirklich alles weg? Schreib den Ausdruck mit a, b, c." : `${o} wäre ${RATIO[o]}. Schreib den Ausdruck mit a, b, c und vergleiche.`])), Object.fromEntries(opts.map((o) => [o, { why: "Schreib jeden Ausdruck mit den Seiten a, b, c. Beim Teilen durch einen Bruch multiplizierst du mit dem Kehrwert.", code: "tan.vereinfachen" }])));
    return {
      steps: [st("Vereinfache. Wähle den passenden Ausdruck.", [
        fig, M(`${two[0].tex} = \\slot{0}`, [gap(two[0].ans)]), M(`${two[1].tex} = \\slot{0}`, [gap(two[1].ans)]),
      ], "Schreibe jeden Ausdruck mit den Seiten a, b und c der Figur. Was kürzt sich, und welches Seitenverhältnis bleibt übrig?", `${two[0].why}; ${two[1].why}`, [
        W("Verhältnisse", "sin(α) = a : c, cos(α) = b : c, tan(α) = a : b; sin(β) = b : c, cos(β) = a : c, tan(β) = b : a."),
        W("Einsetzen", `${two[0].why} → ${two[0].ans}; ${two[1].why} → ${two[1].ans}`),
      ])],
    };
  }
  const N = rtNames(rng, level === 1);
  const i = level === 1 ? 0 : 1;
  const G = N.G[i];
  const r = { opp: N.s[i], adj: N.s[1 - i], hyp: N.s[2] };
  const th = randInt(rng, 25, 65);
  const fig = rtFig(sinD(th), cosD(th), {
    names: N.P, rotate: level === 1 ? 0 : turn(rng), mirror: chance(rng, 0.5),
    sides: { a: N.s[0], b: N.s[1], c: N.s[2] }, angle: { at: i === 0 ? "A" : "B", label: G }, size: 8,
  });
  const opts = [...N.s].sort();
  const content: Content[] = [fig, ratioMath("tan", G, opts, r)];
  const second: Fn | null = level === 2 ? pick(rng, ["sin", "cos"] as Fn[]) : null;
  if (second) content.push(ratioMath(second, G, opts, r));
  if (level === 1) {
    // beide spitzen Winkel: tan α und tan β (Reihenfolge wechselt), zweiter Winkel in der Figur markiert
    const H = N.G[1 - i];
    const poly = fig.items.find((it) => it.k === "polygon") as Extract<FigureItem, { k: "polygon" }>;
    const [A, B, C] = poly.points;
    fig.items.push({ k: "angle", at: B, a: C, b: A, label: H });
    const other = ratioMath("tan", H, opts, { opp: N.s[1 - i], adj: N.s[i], hyp: N.s[2] });
    if (chance(rng, 0.5)) content.splice(1, 0, other); else content.push(other);
  }
  return {
    steps: [hr(level === 1 ? `Bei ${N.G[0]} liegt ${N.s[0]} gegenüber und ${N.s[1]} an. Stelle damit tan(${N.G[0]}) auf.` : `${r.opp} liegt ${G} gegenüber, ${r.adj} liegt an. Für ${second ?? "sin"}(${G}) brauchst du zusätzlich die Hypotenuse ${r.hyp}.`, st(level === 1 ? `Gib ${F(`tan(${N.G[0]})`)} und ${F(`tan(${N.G[1]})`)} als Seitenverhältnis an.` : `Gib die Seitenverhältnisse bezüglich ${G} an.`, content,
      level === 1 ? `Der 90°-Winkel liegt bei ${N.P[2]}: Welche Kathete liegt ${N.G[0]} gegenüber, welche ${N.G[1]}?` : `Der 90°-Winkel liegt bei ${N.P[2]}: Welche Kathete liegt ${G} gegenüber, welche liegt an?`,
      level === 1 ? `tan(${N.G[0]}) = ${N.s[0]} : ${N.s[1]}, tan(${N.G[1]}) = ${N.s[1]} : ${N.s[0]}` : `tan(${G}) = ${r.opp} : ${r.adj}${second ? `; ${second}(${G}) = ${second === "sin" ? `${r.opp} : ${r.hyp}` : `${r.adj} : ${r.hyp}`}` : ""}`, [
        W("Rollen", `Rechter Winkel bei ${N.P[2]}. Bezüglich ${G}: Gegenkathete ${r.opp}, Ankathete ${r.adj}, Hypotenuse ${r.hyp}.`),
        W("Tangens", level === 1 ? `tan(${N.G[0]}) = ${N.s[0]} : ${N.s[1]}; beim anderen Winkel tauschen die Katheten ihre Rollen: tan(${N.G[1]}) = ${N.s[1]} : ${N.s[0]}.` : `tan(${G}) = Gegenkathete : Ankathete = ${r.opp} : ${r.adj}`),
        ...(second ? [W("Zweites Verhältnis", second === "sin" ? `sin(${G}) = Gegenkathete : Hypotenuse = ${r.opp} : ${r.hyp}` : `cos(${G}) = Ankathete : Hypotenuse = ${r.adj} : ${r.hyp}`)] : []),
      ]))],
  };
}

// tangens-berechnen -------------------------------------------------------------------

function tangensBerechnen(level: Level, rng: Rng): Draft {
  const N = rtNames(rng, level === 1);
  const i = pick(rng, [0, 1]);
  const G = N.G[i];
  const ang = acute(rng, 18, 72);
  const unit = pick(rng, ["cm", "cm", "m"]);
  const dd = unit === "m" ? 2 : 1;
  const rw = dd === 1 ? "Zehntel" : "Hundertstel";
  const opp = sinD(ang), adj = cosD(ang);
  const fig = (labels: { opp?: string; adj?: string; hyp?: string }, angLabel: string) => rtFig(i === 0 ? opp : adj, i === 0 ? adj : opp, {
    names: N.P, rotate: level === 1 ? 0 : turn(rng), mirror: chance(rng, 0.5), size: 8,
    sides: { a: i === 0 ? labels.opp : labels.adj, b: i === 0 ? labels.adj : labels.opp, c: labels.hyp }, angle: { at: i === 0 ? "A" : "B", label: angLabel },
  });
  const sOpp = N.s[i], sAdj = N.s[1 - i], sHyp = N.s[2];
  const verstehen = (given: string) => st("Warum rechnest du hier mit dem Tangens und nicht mit dem Sinus?", [
    choiceWith(rng, "Gegeben sind zwei Katheten – der Tangens verbindet Gegenkathete und Ankathete.", [
      { option: "Weil die Hypotenuse gegeben ist.", message: "Die Hypotenuse ist nicht gegeben – sonst käme der Sinus infrage." },
      { option: "Weil der Tangens immer der erste Schritt ist.", message: "Welche Funktion passt, entscheiden die gegebenen und gesuchten Seiten." },
    ]),
  ], `Bei ${given} und dem 90°-Winkel: Verbindet der Tangens die beiden Katheten direkt?`, "Zu zwei Katheten gehört der Tangens: tan(α) = Gegenkathete : Ankathete.", [
    W("Gegeben", "Gegeben sind zwei Katheten; die Hypotenuse kommt nicht vor."),
    W("Tangens", "tan(α) = Gegenkathete : Ankathete verbindet genau diese beiden Seiten."),
  ]);
  if (level === 1) {
    const b = d1(rng, 3, 12);
    const res = b * tanD(ang);
    return {
      steps: [hr(`Bei ${ang}° liegt ${sOpp} gegenüber und ${sAdj} an. Damit gilt tan(${ang}°) = ${sOpp} : ${u(b, unit)}.`, st(`Berechne ${sOpp}. Runde auf ${rw}.`, [fig({ adj: u(b, unit), opp: sOpp }, `${G} = ${ang}°`), text(`${sOpp} ≈ `, rnum(res, dd, { unit, wrong: [
        { v: b / tanD(ang), msg: "Geteilt statt multipliziert? Aus tan = Gegenkathete : Ankathete folgt Gegenkathete = Ankathete · tan.", code: "trig.umstellen", tag: "geteilt statt mal" },
        { v: b * sinD(ang), msg: "Der Sinus gehört zur Hypotenuse. Hier sind beide Seiten Katheten.", code: "trig.falsche-funktion", tag: "sin statt tan" },
        { v: b * cosD(ang), msg: "Zu zwei Katheten gehört der Tangens.", code: "trig.falsche-funktion" },
        rad(b * tanR(ang)), ...nears((r) => b * r(tanD(ang)), [2, 3]),
      ] }))], `Beim ${ang}°-Winkel ${G}: Welche Seite liegt ${G} gegenüber, welche liegt an? Welche Funktion verbindet die beiden Katheten?`,
      `${sOpp} = ${u(b, unit)} · tan(${ang}°) ≈ ${ur(res, dd, unit)}`, [
        W("Ansatz", `tan(${G}) = ${sOpp} : ${sAdj} → ${sOpp} = ${sAdj} · tan(${G})`),
        W("Rechnen", `${sOpp} = ${u(b, unit)} · tan(${ang}°) ≈ ${ur(res, dd, unit)}`),
      ])), verstehen(`${sOpp} und ${sAdj}`)],
    };
  }
  if (level === 2) {
    const a = d1(rng, 3, 12);
    const res = a / tanD(ang);
    return {
      steps: [hr(`Bei ${ang}° ist ${sOpp} die Gegenkathete und ${sAdj} die Ankathete. Damit gilt tan(${ang}°) = ${u(a, unit)} : ${sAdj}.`, st(`Berechne ${sAdj}. Runde auf ${rw}.`, [fig({ opp: u(a, unit), adj: sAdj }, `${G} = ${ang}°`), text(`${sAdj} ≈ `, rnum(res, dd, { unit, wrong: [
        { v: a * tanD(ang), msg: "Mal statt geteilt? Die Ankathete steht im Nenner – stell tan = Gegenkathete : Ankathete nach der Ankathete um.", code: "trig.umstellen", tag: "mal statt geteilt" },
        { v: a / sinD(ang), msg: "Das wäre die Hypotenuse. Gesucht ist eine Kathete.", code: "trig.falsche-funktion" },
        { v: a / cosD(ang), msg: "Zu zwei Katheten gehört der Tangens.", code: "trig.falsche-funktion" },
        rad(a / tanR(ang)), ...nears((r) => a / r(tanD(ang)), [2, 3]),
      ] }))], `Stell tan(${G}) = ${sOpp} : ${sAdj} um: Wird ${sAdj} beim ${ang}°-Winkel größer oder kleiner als ${sOpp}?`,
      `${sAdj} = ${u(a, unit)} : tan(${ang}°) ≈ ${ur(res, dd, unit)}`, [
        W("Ansatz", `tan(${G}) = ${sOpp} : ${sAdj} → ${sAdj} = ${sOpp} : tan(${G})`),
        W("Rechnen", `${sAdj} = ${u(a, unit)} : tan(${ang}°) ≈ ${ur(res, dd, unit)}`),
      ])), verstehen(`${sOpp} und ${sAdj}`)],
    };
  }
  const a = d1(rng, 2.5, 12), b = retry(() => d1(rng, 2.5, 12), (x) => Math.abs(x - a) > 0.8 && a / x > 0.3 && a / x < 3.3);
  const w = atanD(a / b), c = Math.hypot(a, b);
  return {
    steps: [hr(`Die Katheten sind ${u(a, unit)} und ${u(b, unit)}. Berechne zuerst tan(${G}) = ${u(a, unit)} : ${u(b, unit)}.`, st(`Berechne den Winkel ${G} (auf Zehntelgrad) und die Hypotenuse ${sHyp} (auf ${rw}).`, [
      fig({ opp: u(a, unit), adj: u(b, unit), hyp: sHyp }, G),
      text(`${G} ≈ `, rnum(w, 1, { unit: "°", wrong: [
        { v: 90 - w, msg: "Katheten vertauscht: Die Gegenkathete gehört in den Zähler.", code: "trig.kehrwert", tag: "Kehrwert" },
        rad(Math.atan(a / b)),
      ] }), `     ${sHyp} ≈ `, rnum(c, dd, { unit, wrong: [
        { v: a + b, msg: "Die Hypotenuse ist nicht die Summe der Katheten. Nutze den Satz des Pythagoras oder den Sinus.", code: "trig.pythagoras" },
        { v: a * a + b * b, msg: "Zieh noch die Wurzel.", code: "trig.pythagoras" },
        near(a / sinD(roundTo(w, 1))), near(b / cosD(roundTo(w, 1))),
      ] })),
    ], `Die Katheten ${sOpp} und ${sAdj} liegen am 90°-Winkel an: Winkel über den Tangens, Hypotenuse über Pythagoras.`,
    `${G} = tan⁻¹(${fmt(a)} : ${fmt(b)}) ≈ ${deg(w)}; ${sHyp} = √(${fmt(a)}² + ${fmt(b)}²) ≈ ${ur(c, dd, unit)}`, [
      W("Winkel", `tan(${G}) = ${sOpp} : ${sAdj} = ${fmt(a)} : ${fmt(b)} → ${G} ≈ ${deg(w)}`),
      W("Hypotenuse", `${sHyp} = √(${fmt(a)}² + ${fmt(b)}²) = √${fmt(roundTo(a * a + b * b, 4))} ≈ ${ur(c, dd, unit)}`),
    ])), verstehen(`${sOpp} und ${sAdj}`)],
  };
}

// tangens-steigung ---------------------------------------------------------------------

interface Slope { ctx: string; what: string; lo: number; hi: number; hor: [number, number]; unit: string }
const SLOPES: Slope[] = [
  { ctx: "strasse", what: "Eine Straße im Harz", lo: 4, hi: 14, hor: [200, 900], unit: "m" },
  { ctx: "rampe", what: "Eine Rollstuhlrampe am Schuleingang", lo: 3, hi: 6, hor: [4, 12], unit: "m" },
  { ctx: "skipiste", what: "Ein Abschnitt einer Skipiste", lo: 20, hi: 55, hor: [150, 600], unit: "m" },
  { ctx: "zahnradbahn", what: "Eine Zahnradbahn", lo: 12, hi: 25, hor: [300, 1200], unit: "m" },
  { ctx: "radweg", what: "Ein Radweg auf einen Deich", lo: 5, hi: 12, hor: [20, 80], unit: "m" },
  { ctx: "seilbahn", what: "Eine Standseilbahn", lo: 30, hi: 70, hor: [300, 900], unit: "m" },
  { ctx: "wanderweg", what: "Ein steiler Wanderweg", lo: 15, hi: 35, hor: [100, 500], unit: "m" },
  { ctx: "garage", what: "Eine Garagenzufahrt", lo: 8, hi: 18, hor: [4, 10], unit: "m" },
];

/**
 * Seitenansicht als Steigungsdreieck (F097): Rampe/Zufahrt als Dreieck, sonst Straßenprofil; Winkel am Boden markiert.
 * Stufe 1 mit den gegebenen Strecken, aber ohne Prozentangabe (gesucht); Stufe 2 mit dem gegebenen Schild, Winkel als α ohne Wert.
 */
const slopeScene = (ctx: string, o: { run?: string; rise?: string; slope: number; sign?: string; angle: string | true }): Content =>
  keyless(ramp({ kind: ctx === "rampe" || ctx === "garage" ? "ramp" : "road", run: o.run, rise: o.rise, slope: o.slope, angle: o.angle, ...(o.sign && o.slope >= 0.15 && ctx !== "rampe" && ctx !== "garage" ? { sign: o.sign } : {}) }));

function tangensSteigung(level: Level, rng: Rng): Draft {
  const s = pick(rng, SLOPES);
  if (level === 1) {
    const hor = s.hor[1] > 50 ? randInt(rng, s.hor[0] / 10, s.hor[1] / 10) * 10 : d1(rng, s.hor[0], s.hor[1]);
    const p = retry(() => d1(rng, s.lo, s.hi), (x) => !Number.isInteger(x));
    const h = roundTo((hor * p) / 100, s.hor[1] > 50 ? 0 : 2);
    const pct = (h / hor) * 100;
    return {
      context: "steigung: " + s.ctx,
      steps: [hr(`Der Höhenunterschied ist ${u(h, s.unit)}, die waagerechte Strecke ${u(hor, s.unit)}. Teile zuerst ${u(h, s.unit)} durch ${u(hor, s.unit)}.`, st("Berechne die Steigung in Prozent. Runde auf Zehntel.", [
        text(`${s.what} überwindet auf ${u(hor, s.unit)} waagerechter Entfernung einen Höhenunterschied von ${u(h, s.unit)}.`),
        slopeScene(s.ctx, { run: u(hor, s.unit), rise: u(h, s.unit), slope: h / hor, angle: true }),
        text("Steigung ≈ ", rnum(pct, 1, { unit: "%", wrong: [
          ...[1, 2, 3, 4].map((k): Wrong => ({ v: roundTo(h / hor, k), exact: true, msg: "Das ist die Steigung als Dezimalzahl. In Prozent: mal 100.", code: "steigung.prozent" })),
          { v: (hor / h) * 100, msg: "Andersherum: Höhenunterschied durch waagerechte Entfernung.", code: "steigung.kehrwert", tag: "Kehrwert" },
        ] })),
      ], `Steigung = ${u(h, s.unit)} : ${u(hor, s.unit)}. Wie wird daraus eine Prozentangabe?`,
      `${u(h, s.unit)} : ${u(hor, s.unit)} ≈ ${fix(h / hor, 4)} ≈ ${fix(pct, 1)} %`, [
        W("Verhältnis", `Steigung = ${u(h, s.unit)} : ${u(hor, s.unit)} = ${fix(h / hor, 4)}…`),
        W("In Prozent", `${fix(h / hor, 4)}… · 100 % ≈ ${fix(pct, 1)} %`),
      ]))],
    };
  }
  if (level === 2) {
    const p = randInt(rng, s.lo, s.hi);
    const w = atanD(p / 100);
    return {
      context: "steigung: " + s.ctx,
      steps: [hr(`Schreibe ${p} % zuerst als ${fmt(p / 100)}. Das ist tan(α).`, st("Berechne den Steigungswinkel. Runde auf Zehntelgrad.", [
        text(`${s.what} hat eine Steigung von ${p} %.`),
        slopeScene(s.ctx, { slope: p / 100, sign: `${p} %`, angle: "α" }),
        text("Steigungswinkel α ≈ ", rnum(w, 1, { unit: "°", wrong: [
          { v: (p / 100) * 90, msg: "100 % Steigung sind nicht 90°. Nutze den Tangens: tan(α) = Steigung.", why: "Bei 100 % steigt man auf 1 m waagerecht 1 m hoch – das sind 45°. Prozent und Grad sind nicht proportional.", code: "steigung.100-90", tag: "100 % = 90°" },
          { v: atanD(p), msg: `Schreib ${p} % zuerst als Dezimalzahl: ${fmt(p / 100)}.`, code: "steigung.prozent" },
          { v: asinD(p / 100), msg: "Die Steigung ist Höhe durch waagerechte Entfernung – das gehört zum Tangens.", code: "trig.falsche-funktion" },
          rad(Math.atan(p / 100)),
        ] })),
      ], `${p} % bedeutet: auf 100 m waagerecht ${p} m hoch. Welches Seitenverhältnis ist das?`,
      `tan(α) = ${fmt(p / 100)} → α = tan⁻¹(${fmt(p / 100)}) ≈ ${deg(w)}`, [
        W("Steigung als Zahl", `${p} % = ${fmt(p / 100)} = Höhenunterschied : waagerechte Entfernung = tan(α)`),
        W("Winkel", `α = tan⁻¹(${fmt(p / 100)}) ≈ ${deg(w)}`),
      ]))],
    };
  }
  // Stufe 3: Tabelle mit Winkel → Prozent, Prozent → Winkel und der Stolperstelle 100 %
  const a1 = acute(rng, 3, 40);
  const p2 = pick(rng, [100, randInt(rng, 60, 99), randInt(rng, 101, 150)]);
  const a3 = acute(rng, 5, 50);
  return {
    context: "steigung: tabelle",
    steps: [hr(`Rechne zuerst ${a1}° über tan(${a1}°) in Prozent um. Für ${p2} % gehst du umgekehrt über tan⁻¹.`, st("Ergänze die Tabelle. Runde auf Zehntel.", [
      tbl([["Steigungswinkel"], ["Steigung in Prozent"]], [
        [[`${a1}°`], [rnum(tanD(a1) * 100, 1, { unit: "%", wrong: [
          { v: (a1 / 90) * 100, msg: "90° entsprechen nicht 100 %. Rechne mit tan(α).", why: "Die Steigung ist tan(α). Erst 45° entsprechen 100 %, eine senkrechte Wand hätte keine Prozentangabe.", code: "steigung.100-90", tag: "100 % = 90°" },
          ...[1, 2, 3, 4].map((k): Wrong => ({ v: roundTo(tanD(a1), k), exact: true, msg: "Das ist die Steigung als Dezimalzahl. In Prozent: mal 100.", code: "steigung.prozent" })),
          { v: sinD(a1) * 100, msg: "Die Steigung gehört zum Tangens, nicht zum Sinus.", code: "trig.falsche-funktion" },
          rad(tanR(a1) * 100),
        ] })]],
        [[rnum(atanD(p2 / 100), 1, { unit: "°", wrong: [
          { v: (p2 / 100) * 90, msg: "100 % sind nicht 90°. tan(α) = Steigung als Dezimalzahl.", why: "Bei 100 % sind Höhe und waagerechte Strecke gleich lang – das gibt 45°.", code: "steigung.100-90", tag: "100 % = 90°" },
          { v: atanD(p2), msg: `Schreib ${p2} % zuerst als Dezimalzahl: ${fmt(p2 / 100)}.`, code: "steigung.prozent" },
        ] })], [`${p2} %`]],
        [[`${a3}°`], [rnum(tanD(a3) * 100, 1, { unit: "%", wrong: [
          { v: (a3 / 90) * 100, msg: "Prozent und Grad sind nicht proportional. Rechne mit tan(α).", code: "steigung.100-90" },
          ...[1, 2, 3, 4].map((k): Wrong => ({ v: roundTo(tanD(a3), k), exact: true, msg: "Das ist die Steigung als Dezimalzahl. In Prozent: mal 100.", code: "steigung.prozent" })),
        ] })]],
      ]),
    ], `${a1}° sind ein Winkel, ${p2} % eine Steigung: Welche Beziehung stellt tan(α) her?`,
    `tan(${a1}°) ≈ ${fix(tanD(a1) * 100, 1)} %; tan⁻¹(${fmt(p2 / 100)}) ≈ ${deg(atanD(p2 / 100))}; tan(${a3}°) ≈ ${fix(tanD(a3) * 100, 1)} %`, [
      W("Winkel → Prozent", `tan(${a1}°) = ${fix(tanD(a1), 4)}… ≈ ${fix(tanD(a1) * 100, 1)} %; tan(${a3}°) = ${fix(tanD(a3), 4)}… ≈ ${fix(tanD(a3) * 100, 1)} %`),
      W("Prozent → Winkel", `${p2} % = ${fmt(p2 / 100)} → α = tan⁻¹(${fmt(p2 / 100)}) ≈ ${deg(atanD(p2 / 100))}${p2 === 100 ? " – 100 % sind also 45°, nicht 90°." : ""}`),
    ]))],
  };
}

// tangens-gerade ---------------------------------------------------------------------------

const lineTexOf = (m: number, b: number, name = "f") => `${name}(x) = ${m === 1 ? "" : m === -1 ? "-" : fmt(m).replace(",", "{,}").replace("−", "-")}x${b === 0 ? "" : b > 0 ? ` + ${fmt(b)}` : ` - ${fmt(-b)}`}`;
const fnOf = (m: number, b: number) => `${m}*x+${b}`;

function tangensGerade(level: Level, rng: Rng): Draft {
  const win = { t: "coord" as const, xMin: -5, xMax: 5, yMin: -5, yMax: 5 };
  if (level === 1) {
    const m = pick(rng, [1, 2, 3, 4, 5, 6, 0.2, 0.25, 0.4, 0.5, 0.75, 1.2, 1.25, 1.5, 2.5, 3.5]);
    const b = randInt(rng, -4, 4);
    const w = atanD(m);
    return {
      steps: [hr(`Die senkrechte Kathete ist ${fmt(m)}; tan(α) = ${fmt(m)} : 1.`, st("Bestimme den Steigungswinkel α der Geraden (Winkel mit der x-Achse). Runde auf Zehntelgrad.", [
        M(lineTexOf(m, b)), { ...win, graphs: [{ fn: fnOf(m, b), label: "f" }] },
        text("α ≈ ", rnum(w, 1, { unit: "°", wrong: [
          { v: m * 45, msg: "Steigung und Winkel sind nicht proportional. Nutze tan(α) = m.", code: "steigung.proportional" },
          { v: 90 - w, msg: "Das ist der Winkel mit der y-Achse. Gesucht ist der Winkel mit der x-Achse.", code: "gerade.achse" },
          rad(Math.atan(m)),
        ] })),
      ], `Das Steigungsdreieck hat die Katheten 1 (waagerecht) und ${fmt(m)} (senkrecht). Welche Funktion passt?`,
      `tan(α) = m = ${fmt(m)} → α ≈ ${deg(w)}`, [
        W("Steigungsdreieck", `Geht man 1 nach rechts, geht es ${fmt(m)} nach oben: tan(α) = ${fmt(m)} : 1 = ${fmt(m)}.`),
        W("Winkel", `α = tan⁻¹(${fmt(m)}) ≈ ${deg(w)}`),
      ]))],
    };
  }
  if (level === 2) {
    if (chance(rng, 0.5)) {
      const m = pick(rng, [-0.25, -0.5, -0.75, -1, -1.5, -2, -2.5, -3, -4]);
      const b = randInt(rng, -3, 3);
      const w = Math.abs(atanD(m));
      return {
        steps: [hr(`Die senkrechte Kathete ist |m| = ${fmt(-m)}; tan(α) = ${fmt(-m)} : 1.`, st("Die Gerade fällt. Unter welchem spitzen Winkel schneidet sie die x-Achse? Runde auf Zehntelgrad.", [
          M(lineTexOf(m, b)), { ...win, graphs: [{ fn: fnOf(m, b), label: "f" }] },
          text("Schnittwinkel ≈ ", rnum(w, 1, { unit: "°", wrong: [
            { v: 180 - w, msg: "Das ist der stumpfe Winkel. Gesucht ist der spitze Winkel.", code: "gerade.stumpf" },
            { v: 90 - w, msg: "Das ist der Winkel mit der y-Achse.", code: "gerade.achse" },
            rad(Math.abs(Math.atan(m))),
          ] })),
        ], `Beim Steigungsdreieck zählen 1 nach rechts und ${fmt(-m)} nach unten: Wie groß ist der spitze Winkel?`,
        `tan(α) = |m| = ${fmt(-m)} → α ≈ ${deg(w)}`, [
          W("Steigungsdreieck", `1 nach rechts, ${fmt(-m)} nach unten: Die Katheten sind 1 und ${fmt(-m)}.`),
          W("Winkel", `tan(α) = ${fmt(-m)} → α = tan⁻¹(${fmt(-m)}) ≈ ${deg(w)}`),
        ]))],
      };
    }
    const w = acute(rng, 10, 75);
    const falls = chance(rng, 0.6);
    const m = falls ? -tanD(w) : tanD(w);
    return {
      steps: [hr(`Zu ${w}° gehört tan(${w}°) ≈ ${fix(tanD(w), 4)}. Das ist der Betrag der Steigung, das Vorzeichen kommt aus Steigen oder Fallen.`, st(`Eine Gerade ${falls ? "fällt" : "steigt"} und schneidet die x-Achse unter dem spitzen Winkel ${w}°. Gib ihre Steigung an. Runde auf Hundertstel.`, [
        text("m ≈ ", rnum(m, 2, { signed: true, wrong: [
          { v: -m, msg: `Achte auf das Vorzeichen: Die Gerade ${falls ? "fällt" : "steigt"}.`, code: "gerade.vorzeichen" },
          { v: (falls ? -1 : 1) * (1 / tanD(w)), msg: "Kehrwert erwischt? m = senkrechte : waagerechte Kathete = tan(α).", code: "trig.kehrwert" },
          rad((falls ? -1 : 1) * tanR(w)),
        ] })),
      ], `Der Winkel ${w}° zur x-Achse: Wie groß ist tan(${w}°), und welches Vorzeichen hat m beim ${falls ? "Fallen" : "Steigen"}?`, `m = ${falls ? "−" : ""}tan(${w}°) ≈ ${fix(m, 2)}`, [
        W("Betrag", `|m| = tan(${w}°) ≈ ${fix(tanD(w), 4)}`),
        W("Vorzeichen", `Die Gerade ${falls ? "fällt, also ist m negativ" : "steigt, also ist m positiv"}: m ≈ ${fix(m, 2)}.`),
      ]))],
    };
  }
  // Stufe 3: Winkel zwischen zwei Geraden (nicht senkrecht zueinander)
  const [m1, m2] = retry(() => sample(rng, [-3, -2, -1.5, -1, -0.5, -0.25, 0.25, 0.5, 1, 1.5, 2, 3], 2), ([p, q]) => Math.abs(atanD(p) - atanD(q)) > 15 && Math.abs(p * q + 1) > 1e-9);
  const b1 = randInt(rng, -2, 2), b2 = randInt(rng, -2, 2);
  const w1 = atanD(m1), w2 = atanD(m2);
  const d = Math.abs(w1 - w2);
  const acuteOf = (x: number) => (x > 90 ? 180 - x : x);
  const acuteAng = acuteOf(d);
  const desc = (m: number, w: number, n: string) => `${n} ${m > 0 ? "steigt" : "fällt"} unter ${deg(Math.abs(w))}`;
  return {
    steps: [hr(`Bestimme zuerst die beiden Steigungswinkel über tan⁻¹(${fmt(Math.abs(m1))}) und tan⁻¹(${fmt(Math.abs(m2))}). Danach addierst oder subtrahierst du sie.`, st("Bestimme den spitzen Schnittwinkel der Geraden f und g. Runde auf Zehntelgrad.", [
      M(`${lineTexOf(m1, b1)}, \\quad ${lineTexOf(m2, b2, "g")}`),
      { ...win, graphs: [{ fn: fnOf(m1, b1), label: "f" }, { fn: fnOf(m2, b2), label: "g" }] },
      text("Schnittwinkel ≈ ", rnum(acuteAng, 1, { unit: "°", wrong: [
        { v: 180 - acuteAng, msg: "Das ist der stumpfe Schnittwinkel. Gesucht ist der spitze.", code: "gerade.stumpf" },
        { v: Math.abs(atanD(m1 - m2)), msg: "Die Steigungen darf man nicht einfach subtrahieren. Bestimme zuerst beide Steigungswinkel.", code: "gerade.differenz" },
        ...(m1 * m2 < 0 ? [{ v: acuteOf(Math.abs(Math.abs(w1) - Math.abs(w2))), msg: "Eine Gerade steigt, die andere fällt – die Winkel liegen auf verschiedenen Seiten der x-Achse und addieren sich.", code: "gerade.vorzeichen" }] : []),
        near(acuteOf(Math.abs(roundTo(w1, 1) - roundTo(w2, 1)))),
      ] })),
    ], `Die Steigungen sind ${fmt(m1)} und ${fmt(m2)}: Wie groß sind beide Steigungswinkel, und addierst oder subtrahierst du sie? Was gilt, wenn das Ergebnis über 90° liegt?`,
    `${desc(m1, w1, "f")}, ${desc(m2, w2, "g")}; Schnittwinkel ≈ ${deg(acuteAng)}`, [
      W("Steigungswinkel", `tan⁻¹(${fmt(Math.abs(m1))}) ≈ ${deg(Math.abs(w1))}, tan⁻¹(${fmt(Math.abs(m2))}) ≈ ${deg(Math.abs(w2))}; ${desc(m1, w1, "f")}, ${desc(m2, w2, "g")}.`),
      W("Schnittwinkel", `${m1 * m2 > 0 ? `Beide ${m1 > 0 ? "steigen" : "fallen"}: ${deg(Math.max(Math.abs(w1), Math.abs(w2)))} − ${deg(Math.min(Math.abs(w1), Math.abs(w2)))}` : `Eine steigt, eine fällt: ${deg(Math.abs(w1))} + ${deg(Math.abs(w2))}`} ≈ ${deg(d)}${d > 90 ? `; das ist stumpf, der spitze Winkel ist 180° − ${deg(d)} ≈ ${deg(180 - d)}` : ""}.`),
    ]))],
  };
}

// tangens-sachaufgabe ---------------------------------------------------------------------

interface Tall { ctx: string; obj: string; where: string; lo: number; hi: number; dist: [number, number] }
const TALL: Tall[] = [
  { ctx: "kirchturm", obj: "die Spitze eines Kirchturms", where: "auf dem Marktplatz", lo: 35, hi: 90, dist: [40, 120] },
  { ctx: "baum", obj: "die Spitze einer Eiche", where: "auf der Wiese", lo: 14, hi: 32, dist: [15, 45] },
  { ctx: "windrad", obj: "die Nabe eines Windrads", where: "auf dem Feldweg", lo: 80, hi: 140, dist: [100, 250] },
  { ctx: "leuchtturm", obj: "die Laterne eines Leuchtturms", where: "am Strand", lo: 25, hi: 55, dist: [40, 150] },
  { ctx: "fahnenmast", obj: "die Spitze eines Fahnenmasts", where: "auf dem Schulhof", lo: 8, hi: 16, dist: [10, 30] },
  { ctx: "kletterwand", obj: "den oberen Rand einer Kletterwand", where: "in der Kletterhalle", lo: 8, hi: 15, dist: [8, 20] },
  { ctx: "sprungturm", obj: "die oberste Plattform eines Sprungturms", where: "am Beckenrand", lo: 5, hi: 10, dist: [8, 20] },
  { ctx: "funkmast", obj: "die Spitze eines Funkmasts", where: "auf einem Parkplatz", lo: 40, hi: 80, dist: [50, 150] },
];

/** Planfigur: Beobachter links, Objekt rechts; eye = Augenhöhe (Kästchen), s = zweiter Messpunkt */
function sightFig(dist: number, height: number, labels: { d: string; h: string; ang: string; eye?: string; ang2?: string; s?: string; d2?: number; names?: [string, string, string]; stretch?: number }): Fig {
  // stretch: Höhe nur in der Skizze überhöht (sehr flache Winkel), dann mit Hinweis „nicht maßstäblich“
  const st = labels.stretch ?? 1;
  const k = 10 / Math.max(dist + (labels.d2 ?? 0), height * st * 1.2);
  const W0 = (dist + (labels.d2 ?? 0)) * k, H0 = height * st * k;
  const e = labels.eye ? 1.4 : 0;
  const O: Pt = [0, -e], F: Pt = [W0, -e], T: Pt = [W0, -e - H0];
  const items: FigureItem[] = [
    { k: "segment", from: [-0.5, 0], to: [W0 + 0.8, 0], color: "muted" },
    { k: "segment", from: [W0, 0], to: T, label: labels.h },
    { k: "segment", from: O, to: T, dashed: true },
    { k: "segment", from: O, to: F, dashed: !!labels.eye, ...(labels.d ? { label: labels.d } : {}) },
    { k: "right-angle", at: F, a: T, b: O },
    { k: "angle", at: O, a: F, b: T, label: labels.ang },
  ];
  if (labels.eye) items.push({ k: "segment", from: [0, 0], to: O, label: labels.eye });
  if (labels.ang2 !== undefined && labels.d2 !== undefined) {
    const B: Pt = [labels.d2 * k, -e];
    items.push({ k: "segment", from: B, to: T, dashed: true }, { k: "angle", at: B, a: F, b: T, label: labels.ang2 }, ...(labels.s ? [{ k: "text", at: [labels.d2 * k / 2, -e + 0.7], text: labels.s } as FigureItem] : []));
    items.push({ k: "point", at: B });
  }
  items.push({ k: "point", at: O });
  if (st > 1) items.push({ k: "text", at: [W0 / 2, 1.3], text: "Skizze, nicht maßstäblich" });
  if (labels.names) {
    items.push({ k: "text", at: [O[0] - 0.6, O[1] + 0.6], text: labels.names[0] }, { k: "text", at: [W0 + 0.7, T[1] - 0.2], text: labels.names[2] });
    if (labels.d2 !== undefined) items.push({ k: "text", at: [labels.d2 * k, -e + 0.8], text: labels.names[1] });
  }
  return fit(items, { margin: 1.4 });
}

function tangensSachaufgabe(level: Level, rng: Rng): Draft {
  const t = pick(rng, level === 3 ? TALL.filter((x) => x.lo >= 14) : TALL);
  if (level < 3) {
    const [dist, ang, h] = retry(() => {
      const dd = randInt(rng, t.dist[0], t.dist[1]);
      const a = acute(rng, 12, 65);
      return [dd, a, dd * tanD(a)] as const;
    }, ([, , hh]) => hh >= t.lo && hh <= t.hi - 1.7);
    const eye = level === 2 ? pick(rng, [1.5, 1.6, 1.7]) : 0;
    const H = h + eye;
    const wrong: Wrong[] = [
      { v: dist / tanD(ang), msg: "Geteilt statt multipliziert: Höhe = Entfernung · tan(α).", code: "trig.umstellen" },
      { v: dist * sinD(ang), msg: "Die Entfernung ist die Ankathete, nicht die Hypotenuse – nimm den Tangens.", code: "trig.falsche-funktion" },
      rad(dist * tanR(ang) + eye),
    ];
    if (eye) wrong.push({ v: h, msg: `Die Augenhöhe von ${u(eye, "m")} fehlt noch.`, why: "Der Höhenwinkel wird in Augenhöhe gemessen. Das rechtwinklige Dreieck beginnt also nicht am Boden.", code: "trig.augenhoehe", tag: "Augenhöhe vergessen" }, { v: h - eye, msg: "Die Augenhöhe kommt dazu, nicht weg: Das Dreieck liegt über den Augen.", code: "trig.augenhoehe" });
    const name = pick(rng, ["Lea", "Tim", "Mia", "Jonas", "Emma", "Finn", "Hanna", "Paul", "Aylin", "Noah", "Greta", "Mats"]);
    const fig = sightFig(dist, h, { d: u(dist, "m"), h: "h", ang: `${ang}°`, ...(eye ? { eye: u(eye, "m") } : {}) });
    return {
      context: "hoehe: " + t.ctx,
      steps: [hr(eye ? `Rechne zuerst ${u(dist, "m")} · tan(${ang}°). Was fehlt danach noch zur Gesamthöhe?` : `Die Entfernung ${u(dist, "m")} liegt am Winkel ${ang}° an, die Höhe liegt ihm gegenüber. Also gilt tan(${ang}°) = Höhe : ${u(dist, "m")}.`, st("Berechne die Höhe h. Runde auf Zehntel.", [
        text(`${name} steht ${t.where}, ${u(dist, "m")} vom Fußpunkt entfernt, und sieht ${t.obj} unter dem Höhenwinkel ${ang}°${eye ? `. Die Augen sind ${u(eye, "m")} über dem Boden` : ". Die Augenhöhe wird vernachlässigt"}.`),
        fig, text("h ≈ ", rnum(H, 1, { unit: "m", wrong })),
      ], eye ? `Berechne zuerst die Höhe über den Augen bei ${u(dist, "m")} Entfernung und ${ang}°. Was fehlt dann noch zur Gesamthöhe?` : `Die ${u(dist, "m")} liegen am Höhenwinkel ${ang}° an, die Höhe liegt gegenüber. Welche Funktion passt?`,
      `${u(dist, "m")} · tan(${ang}°) ≈ ${ur(h, 2, "m")}${eye ? ` + ${u(eye, "m")}` : ""} → h ≈ ${ur(H, 1, "m")}`, [
        W("Ansatz", `tan(${ang}°) = ${eye ? "Höhe über Augenhöhe" : "Höhe"} : Entfernung`),
        W("Rechnen", `${u(dist, "m")} · tan(${ang}°) ≈ ${ur(h, 2, "m")}`),
        ...(eye ? [W("Augenhöhe", `h ≈ ${ur(h, 2, "m")} + ${u(eye, "m")} ≈ ${ur(H, 1, "m")}`)] : []),
      ]))],
    };
  }
  // zwei Messpunkte auf einer Linie
  const [s, a, b, h] = retry(() => {
    const aa = randInt(rng, 15, 40), bb = aa + randInt(rng, 8, 25);
    const ss = randInt(rng, 2, 12) * 5;
    const hh = (ss * tanD(aa) * tanD(bb)) / (tanD(bb) - tanD(aa));
    return [ss, aa, bb, hh] as const;
  }, ([, , bb, hh]) => hh >= t.lo && hh <= t.hi && bb < 75);
  const x = h / tanD(b);
  const fig = sightFig(x, h, { d: "", h: "h", ang: `${a}°`, ang2: `${b}°`, s: u(s, "m"), d2: s });
  return {
    context: "hoehe2: " + t.ctx,
    steps: [hr(`Beim ferneren Punkt ist die Strecke x + ${u(s, "m")} lang, also h = (x + ${u(s, "m")}) · tan(${a}°).`, st("Berechne die Höhe h. Runde auf Zehntel.", [
      text(`Man peilt ${t.obj} von zwei Punkten auf einer Linie zum Fußpunkt an: vom ersten Punkt unter ${a}°, vom ${u(s, "m")} näher gelegenen Punkt unter ${b}°. Die Entfernung zum Fußpunkt ist unbekannt, die Augenhöhe wird vernachlässigt.`),
      fig, text("h ≈ ", rnum(h, 1, { unit: "m", wrong: [
        { v: s * tanD(b), msg: "Die Strecke zwischen den Messpunkten ist nicht die Entfernung zum Fußpunkt.", code: "trig.zwei-dreiecke" },
        { v: s * tanD(b - a), msg: "Die Winkel darf man nicht einfach subtrahieren – stelle für jedes Dreieck eine Gleichung auf.", code: "trig.zwei-dreiecke" },
        rad((s * tanR(a) * tanR(b)) / (tanR(b) - tanR(a))),
        ...nears((r) => r(x) * tanD(b), [1, 2]),
      ] })),
    ], `Nenne die Entfernung vom näheren Punkt zum Fußpunkt x und drücke h mit ${a}° und ${b}° zweimal aus. Welche Gleichung entsteht?`,
    `x = ${s} · tan(${a}°) : (tan(${b}°) − tan(${a}°)) ≈ ${ur(x, 2, "m")}, h = x · tan(${b}°) ≈ ${ur(h, 1, "m")}`, [
      W("Zwei Gleichungen", `h = x · tan(${b}°) und h = (x + ${s}) · tan(${a}°)`),
      W("Gleichsetzen", `x · tan(${b}°) = (x + ${s}) · tan(${a}°) → x = ${s} · tan(${a}°) : (tan(${b}°) − tan(${a}°)) ≈ ${ur(x, 2, "m")}`),
      W("Höhe", `h = x · tan(${b}°) ≈ ${ur(h, 1, "m")}`),
    ]))],
  };
}

// ===========================================================================
// 5.3 Berechnungen an rechtwinkligen Dreiecken

// trig-beziehung-waehlen ---------------------------------------------------------------

type Item = "opp" | "adj" | "hyp" | "ang" | "other";
interface RelCase { given: [Item, Item]; want: Item; rel: string }
const REL_CASES: RelCase[] = [
  { given: ["ang", "hyp"], want: "opp", rel: "Sinus" }, { given: ["ang", "hyp"], want: "adj", rel: "Kosinus" },
  { given: ["ang", "opp"], want: "hyp", rel: "Sinus" }, { given: ["ang", "opp"], want: "adj", rel: "Tangens" },
  { given: ["ang", "adj"], want: "hyp", rel: "Kosinus" }, { given: ["ang", "adj"], want: "opp", rel: "Tangens" },
  { given: ["opp", "adj"], want: "hyp", rel: "Satz des Pythagoras" }, { given: ["opp", "adj"], want: "ang", rel: "Tangens" },
  { given: ["opp", "hyp"], want: "ang", rel: "Sinus" }, { given: ["adj", "hyp"], want: "ang", rel: "Kosinus" },
  { given: ["opp", "hyp"], want: "adj", rel: "Satz des Pythagoras" }, { given: ["ang", "hyp"], want: "other", rel: "Winkelsumme" },
];
const REL_WHY = "Sinus: Gegenkathete und Hypotenuse · Kosinus: Ankathete und Hypotenuse · Tangens: beide Katheten · Pythagoras: drei Seiten, kein Winkel · Winkelsumme: nur Winkel.";

/** Rückmeldung je falscher Beziehung – passend zum konkreten Fall */
function relMsgs(cs: RelCase): Record<string, string> {
  const sides = [...cs.given, cs.want].filter((x) => x === "opp" || x === "adj" || x === "hyp") as Want[];
  const angleInvolved = cs.given.includes("ang") || cs.want === "ang";
  const pairText = sides.map((x) => ROLE_DE[x]).join(" und ");
  const PAIR: Record<string, string> = { Sinus: "Gegenkathete und Hypotenuse", Kosinus: "Ankathete und Hypotenuse", Tangens: "die beiden Katheten" };
  const m: Record<string, string> = {};
  for (const f of ["Sinus", "Kosinus", "Tangens"]) {
    if (cs.want === "other") m[f] = `Gesucht ist ein Winkel, gegeben ist ein Winkel – dafür brauchst du keine Seite und keinen ${f}.`;
    else if (!angleInvolved) m[f] = `Mit dem ${f} bekämst du einen Winkel – gesucht ist aber eine Seite, und kein Winkel ist gegeben.`;
    else m[f] = `Der ${f} verbindet ${PAIR[f]} – hier geht es aber um ${pairText}.`;
  }
  m["Satz des Pythagoras"] = angleInvolved || cs.want === "other" ? "Pythagoras verbindet drei Seiten ohne Winkel – hier ist ein Winkel beteiligt." : "";
  m.Winkelsumme = cs.want === "other" ? "" : cs.want === "ang" ? "Außer dem rechten Winkel kennst du keinen Winkel – die Winkelsumme hilft hier nicht direkt." : "Mit der Winkelsumme rechnest du nur Winkel aus Winkeln aus – gesucht ist eine Seite.";
  delete m[cs.rel];
  return Object.fromEntries(Object.entries(m).filter(([, v]) => v));
}

function beziehungWaehlen(level: Level, rng: Rng): Draft {
  const cs = level === 2 ? pick(rng, REL_CASES.filter((c) => ["Sinus", "Kosinus", "Tangens"].includes(c.rel))) : pick(rng, REL_CASES);
  const N = rtNames(rng, level === 1);
  const i = pick(rng, [0, 1]);
  const G = N.G[i], H = N.G[1 - i];
  const ang = acute(rng, 22, 68);
  const hyp = d1(rng, 4, 14);
  const unit = "cm";
  const val = { opp: hyp * sinD(ang), adj: hyp * cosD(ang), hyp };
  const idxOf = (w: "opp" | "adj" | "hyp") => (w === "hyp" ? 2 : w === "opp" ? i : 1 - i);
  const lab: Record<number, string | undefined> = {};
  const named = level === 2;
  for (const g of cs.given) if (g !== "ang" && g !== "other") lab[idxOf(g)] = named ? `${N.s[idxOf(g)]} = ${ur(val[g], 1, unit)}` : ur(val[g], 1, unit);
  if (cs.want !== "ang" && cs.want !== "other") lab[idxOf(cs.want)] = named ? N.s[idxOf(cs.want)] : "x";
  const angLabel = cs.given.includes("ang") ? (named ? `${G} = ${ang}°` : `${ang}°`) : cs.want === "ang" ? (named ? G : "x") : G;
  const fig = rtFig(i === 0 ? sinD(ang) : cosD(ang), i === 0 ? cosD(ang) : sinD(ang), {
    names: N.P, rotate: level === 1 ? 0 : turn(rng), mirror: chance(rng, 0.5), size: 8,
    sides: { a: lab[0], b: lab[1], c: lab[2] }, angle: { at: i === 0 ? "A" : "B", label: angLabel },
  });
  if (cs.want === "other") {
    // gesucht: der andere spitze Winkel
    const poly = fig.items.find((it) => it.k === "polygon") as Extract<FigureItem, { k: "polygon" }>;
    const [A, B, C] = poly.points;
    fig.items.push(i === 0 ? { k: "angle", at: B, a: C, b: A, label: "x" } : { k: "angle", at: A, a: C, b: B, label: "x" });
  }
  const wantText = named ? (cs.want === "ang" ? `den Winkel ${G}` : `die Seite ${N.s[idxOf(cs.want as Want)]}`) : cs.want === "ang" || cs.want === "other" ? "den Winkel x" : "die Seite x";
  const worked: WorkedLine[] = [
    W("Gegeben und gesucht", `Gegeben: ${cs.given.map((g) => (g === "ang" ? `Winkel ${G}` : `${ROLE_DE[g as Want]}`)).join(" und ")}. Gesucht: ${cs.want === "ang" ? `Winkel ${G}` : cs.want === "other" ? `Winkel ${H}` : ROLE_DE[cs.want as Want]}.`),
    W("Beziehung", REL_WHY.split(" · ").find((s) => s.startsWith(cs.rel === "Satz des Pythagoras" ? "Pythagoras" : cs.rel)) ?? cs.rel),
  ];
  if (level === 2) {
    // Auswahl und Ansatz im Formel-Baustein
    const fn: Fn = cs.rel === "Sinus" ? "sin" : cs.rel === "Kosinus" ? "cos" : "tan";
    const r = { opp: N.s[i], adj: N.s[1 - i], hyp: N.s[2] };
    const fnGap = sgap(["sin", "cos", "tan"], fn, Object.fromEntries(["sin", "cos", "tan"].filter((f) => f !== fn).map((f) => [f, relMsgs(cs)[f === "sin" ? "Sinus" : f === "cos" ? "Kosinus" : "Tangens"]])), Object.fromEntries(["sin", "cos", "tan"].map((f) => [f, { why: REL_WHY, code: "trig.beziehung" }])));
    const opts = [...N.s].sort();
    const ratio = ratioMath(fn, G, opts, r);
    const content: Content[] = [fig, { t: "math", tex: `\\slot{0}(${G}) = ${ratio.t === "math" ? ratio.tex.replace(/^\\(sin|cos|tan)\([^=]+\) = /, "").replace(/\\slot\{(\d)\}/g, (_, d) => `\\slot{${Number(d) + 1}}`) : ""}`, slots: [fnGap, ...((ratio as { slots: SelectGap[] }).slots)] }];
    const want = fn === "sin" ? `${r.opp} : ${r.hyp}` : fn === "cos" ? `${r.adj} : ${r.hyp}` : `${r.opp} : ${r.adj}`;
    return {
      steps: [hr(`Der rechte Winkel liegt bei ${N.P[2]}, ${N.s[2]} ist die Hypotenuse. Ordne dann die gegebenen Seiten ihrer Rolle zu.`, st(`Mit welcher Beziehung berechnest du ${wantText}? Stelle den Ansatz auf.`, content,
        `Im Dreieck mit dem 90°-Winkel: Welche Seiten sind gegeben oder gesucht, welche Rolle haben sie bezüglich ${G}?`, `${fn}(${G}) = ${want}`, [...worked, W("Ansatz", `${fn}(${G}) = ${want}`)]))],
    };
  }
  const node = choiceWith(rng, cs.rel, [...Object.entries(relMsgs(cs)).map(([option, message]) => ({ option, message })), ...["Sinus", "Kosinus", "Tangens", "Satz des Pythagoras", "Winkelsumme"].filter((o) => o !== cs.rel && !(o in relMsgs(cs))).map((option) => ({ option, message: "Das passt hier nicht direkt." }))]);
  (node as Extract<Content, { t: "choice" }>).mistakes?.forEach((m) => Object.assign(m, { why: REL_WHY, code: "trig.beziehung" }));
  const givenVals = cs.given.map((g) => (g === "ang" ? `${ang}°` : `${ur(val[g as "opp" | "adj" | "hyp"], 1, unit)}`)).join(" und ");
  const wantLabel = cs.want === "ang" ? "der Winkel x" : cs.want === "other" ? "der zweite Winkel" : "die Seite x";
  return {
    steps: [st(`Mit welcher Beziehung berechnest du ${wantText} direkt aus den gegebenen Größen?`, [fig, node],
      `Gegeben ${givenVals}, gesucht: ${wantLabel}. Welche Rolle haben die Seiten bezüglich ${G}?`, `${cs.rel}`, worked)],
  };
}

// trig-dreieck-vollstaendig -----------------------------------------------------------------

function dreieckVollstaendig(level: Level, rng: Rng): Draft {
  const N = level === 3 ? names(pick(rng, [["B", "C", "A"], ["C", "A", "B"], ["E", "F", "D"], ["L", "M", "K"], ["S", "T", "R"], ["D", "E", "F"]] as [string, string, string][])) : STD;
  // Indizes: 0, 1 = Katheten-Ecken, 2 = rechter Winkel
  const kind = level === 1 ? "hyp-ang" : level === 2 ? "legs" : pick(rng, ["hyp-ang", "legs", "leg-ang", "leg-hyp"]);
  const ang0 = acute(rng, 22, 68); // Winkel an Ecke 0
  const hyp = d1(rng, 4, 15);
  const L0 = hyp * sinD(ang0), L1 = hyp * cosD(ang0); // Seite gegenüber Ecke 0 bzw. 1
  let vals: { s0: number; s1: number; s2: number; a0: number; a1: number };
  const given = new Set<string>();
  if (kind === "hyp-ang") { vals = { s0: L0, s1: L1, s2: hyp, a0: ang0, a1: 90 - ang0 }; given.add("s2").add(chance(rng, 0.5) ? "a0" : "a1"); }
  else if (kind === "legs") {
    const s0 = d1(rng, 3, 12), s1 = retry(() => d1(rng, 3, 12), (x) => Math.abs(x - s0) > 0.5);
    vals = { s0, s1, s2: Math.hypot(s0, s1), a0: atanD(s0 / s1), a1: atanD(s1 / s0) }; given.add("s0").add("s1");
  } else if (kind === "leg-ang") {
    const s0 = d1(rng, 3, 12);
    vals = { s0, s1: s0 / tanD(ang0), s2: s0 / sinD(ang0), a0: ang0, a1: 90 - ang0 }; given.add("s0").add(chance(rng, 0.5) ? "a0" : "a1");
  } else {
    const s2 = d1(rng, 6, 15), s0 = retry(() => d1(rng, 2.5, s2 - 1.5), (x) => x / s2 > 0.3 && x / s2 < 0.92);
    vals = { s0, s1: Math.sqrt(s2 * s2 - s0 * s0), s2, a0: asinD(s0 / s2), a1: 90 - asinD(s0 / s2) }; given.add("s0").add("s2");
  }
  const v = vals;
  const [n0, n1, n2] = N.s, [g0, g1] = N.G;
  const alt = (key: string): Wrong[] => {
    // gängige Wege mit gerundeten Zwischenwerten → Anmerkung; typische Fehler
    const r1 = (x: number) => roundTo(x, 1);
    const out: Wrong[] = [];
    if (key === "s2" && given.has("s0") && given.has("s1")) out.push({ v: v.s0 + v.s1, msg: "Die Hypotenuse ist nicht die Summe der Katheten.", code: "trig.pythagoras" });
    if ((key === "a0" || key === "a1") && !given.has("a0") && !given.has("a1")) {
      const other = key === "a0" ? v.a1 : v.a0;
      out.push({ v: other, msg: "Das ist der andere spitze Winkel – prüfe, welche Seite dem Winkel gegenüberliegt.", code: "trig.falsche-kathete" });
    }
    if ((key === "s0" || key === "s1") && given.has("s2") && (given.has("a0") || given.has("a1"))) out.push({ v: key === "s0" ? v.s1 : v.s0, msg: "Falsche Kathete: Gegenkathete zum Sinus, Ankathete zum Kosinus.", code: "trig.falsche-kathete" });
    if (key === "s1" && given.has("s0") && given.has("s2")) out.push({ v: Math.hypot(v.s0, v.s2), msg: "Die Hypotenuse ist die längste Seite: Subtrahiere die Quadrate.", code: "trig.pythagoras" });
    // alle Wege über gerundete Tabellenwerte (auf Zehntel) → Anmerkung
    const R = Object.fromEntries((["s0", "s1", "s2", "a0", "a1"] as const).map((k) => [k, given.has(k) ? v[k] : r1(v[k])])) as typeof v;
    const cands: Record<string, number[]> = {
      s0: [R.s2 * sinD(R.a0), R.s2 * cosD(R.a1), R.s1 * tanD(R.a0), R.s1 / tanD(R.a1), Math.sqrt(Math.max(0, R.s2 ** 2 - R.s1 ** 2))],
      s1: [R.s2 * cosD(R.a0), R.s2 * sinD(R.a1), R.s0 / tanD(R.a0), R.s0 * tanD(R.a1), Math.sqrt(Math.max(0, R.s2 ** 2 - R.s0 ** 2))],
      s2: [Math.hypot(R.s0, R.s1), R.s0 / sinD(R.a0), R.s1 / cosD(R.a0), R.s0 / cosD(R.a1), R.s1 / sinD(R.a1)],
      a0: [90 - R.a1, asinD(Math.min(1, R.s0 / R.s2)), acosD(Math.min(1, R.s1 / R.s2)), atanD(R.s0 / R.s1)],
      a1: [90 - R.a0, acosD(Math.min(1, R.s0 / R.s2)), asinD(Math.min(1, R.s1 / R.s2)), atanD(R.s1 / R.s0)],
    };
    out.push(...cands[key].map(near));
    // Taschenrechner im Bogenmaß beim direkten Weg
    if (key === "s0" && given.has("s2") && given.has("a0")) out.push(rad(v.s2 * Math.sin(v.a0)));
    if (key === "s1" && given.has("s2") && given.has("a0")) out.push(rad(v.s2 * Math.cos(v.a0)));
    if (key === "a0" && given.has("s0") && given.has("s1")) out.push(rad(Math.atan(v.s0 / v.s1)));
    if (key === "a0" && given.has("s0") && given.has("s2")) out.push(rad(Math.asin(v.s0 / v.s2)));
    return out;
  };
  const cell = (key: "s0" | "s1" | "s2" | "a0" | "a1"): Inline[] => {
    const isAng = key[0] === "a";
    if (given.has(key)) return [isAng ? deg(v[key], 1) : u(v[key], "cm", 1)];
    return [rnum(v[key], 1, { unit: isAng ? "°" : "cm", wrong: alt(key) })];
  };
  const head = [[n0], [n1], [n2], [g0], [g1]] as Inline[][];
  const fig = rtFig(v.s0, v.s1, { names: N.P, sides: { a: n0, b: n1, c: n2 }, rotate: level === 3 ? turn(rng) : 0, mirror: chance(rng, 0.5), size: 7 });
  const g = [...given];
  const givenText = g.map((k) => `${k[0] === "a" ? N.G[Number(k[1])] : N.s[Number(k[1])]} = ${k[0] === "a" ? deg(v[k as "a0"], 1) : u(v[k as "s0"], "cm", 1)}`).join(", ");
  const worked: WorkedLine[] = [];
  if (kind === "hyp-ang") {
    const a = given.has("a0") ? g0 : g1;
    worked.push(W("Dritter Winkel", `${given.has("a0") ? g1 : g0} = 90° − ${a} = ${deg(given.has("a0") ? v.a1 : v.a0)}`));
    worked.push(W("Katheten", `${n0} = ${n2} · sin(${g0}) ≈ ${ur(v.s0, 1, "cm")}; ${n1} = ${n2} · cos(${g0}) ≈ ${ur(v.s1, 1, "cm")}`));
  } else if (kind === "legs") {
    worked.push(W("Hypotenuse", `${n2} = √(${fmt(v.s0)}² + ${fmt(v.s1)}²) ≈ ${ur(v.s2, 1, "cm")}`));
    worked.push(W("Winkel", `tan(${g0}) = ${n0} : ${n1} → ${g0} ≈ ${deg(v.a0)}; ${g1} = 90° − ${g0} ≈ ${deg(v.a1)}`));
  } else if (kind === "leg-ang") {
    worked.push(W("Dritter Winkel", `${g0} + ${g1} = 90° → ${g0} = ${deg(v.a0)}, ${g1} = ${deg(v.a1)}`));
    worked.push(W("Seiten", `${n2} = ${n0} : sin(${g0}) ≈ ${ur(v.s2, 1, "cm")}; ${n1} = ${n0} : tan(${g0}) ≈ ${ur(v.s1, 1, "cm")}`));
  } else {
    worked.push(W("Kathete", `${n1} = √(${fmt(v.s2)}² − ${fmt(v.s0)}²) ≈ ${ur(v.s1, 1, "cm")}`));
    worked.push(W("Winkel", `sin(${g0}) = ${n0} : ${n2} → ${g0} ≈ ${deg(v.a0)}; ${g1} = 90° − ${g0} ≈ ${deg(v.a1)}`));
  }
  const retryTxt = kind === "hyp-ang" || kind === "leg-ang"
    ? `Der rechte Winkel liegt bei ${N.P[2]}. Berechne zuerst den fehlenden spitzen Winkel als 90° minus den gegebenen.`
    : kind === "legs"
      ? `Der rechte Winkel liegt bei ${N.P[2]}, ${n2} ist die Hypotenuse. Berechne sie zuerst mit ${n0}² + ${n1}² unter der Wurzel.`
      : `Der rechte Winkel liegt bei ${N.P[2]}, ${n2} ist die Hypotenuse. Berechne ${n1} zuerst mit ${n2}² − ${n0}² unter der Wurzel.`;
  const steps: Step[] = [hr(retryTxt, st(`Im Dreieck ${N.P.join("")} ist ${N.G[2]} = 90°. Berechne die fehlenden Seiten und Winkel. Runde auf Zehntel.`, [
    fig, text(`Gegeben: ${givenText}`), tbl(head, [[cell("s0"), cell("s1"), cell("s2"), cell("a0"), cell("a1")]]),
  ], `Rechne mit ${givenText}: Welche Seite ist die Hypotenuse, und welche Stücke fehlen?`,
  worked.map((w) => w.text.replace(/\.$/, "")).join("; "), worked))];
  if (level === 2) {
    steps.push(st("Stimmt Emmas Satz? „Zu zwei Katheten gehört der Sinus.“", [
      choiceWith(rng, "Nein – zu zwei Katheten gehört der Tangens.", [
        { option: "Ja, weil die Hypotenuse fehlt.", message: "Der Sinus braucht die Hypotenuse im Nenner – mit zwei Katheten kommt man nicht weiter." },
        { option: "Nein – zu zwei Katheten gehört der Kosinus.", message: "Der Kosinus verbindet Ankathete und Hypotenuse. Beide Katheten verbindet der Tangens." },
      ]),
    ], `Gegeben sind ${givenText} ohne Winkel: Welche Funktion verbindet die beiden Katheten direkt?`, "Zu zwei Katheten gehört der Tangens: tan(α) = Gegenkathete : Ankathete.", [
      W("Sinus", "sin(α) = Gegenkathete : Hypotenuse – er braucht die Hypotenuse."),
      W("Tangens", "tan(α) = Gegenkathete : Ankathete – er verbindet die beiden Katheten."),
    ]));
  }
  return { steps };
}

// trig-gleichschenklig ----------------------------------------------------------------------

function isoFig(g: number, h: number, labels: { g?: string; h?: string; s?: string; ang?: string }): Fig {
  const k = 10 / Math.max(g, h * 1.3);
  const A: Pt = [0, 0], B: Pt = [g * k, 0], C: Pt = [(g * k) / 2, -h * k], F: Pt = [(g * k) / 2, 0];
  const items: FigureItem[] = [
    { k: "polygon", points: [A, B, C], sideLabels: [labels.g ?? null, labels.s ?? null, null] },
    { k: "segment", from: C, to: F, dashed: true, label: labels.h },
    { k: "right-angle", at: F, a: C, b: B },
    { k: "segment", from: [A[0] + (C[0] - A[0]) * 0.45 - 0.25, A[1] + (C[1] - A[1]) * 0.45 + 0.15], to: [A[0] + (C[0] - A[0]) * 0.45 + 0.25, A[1] + (C[1] - A[1]) * 0.45 - 0.15] },
    { k: "segment", from: [B[0] + (C[0] - B[0]) * 0.45 - 0.25, B[1] + (C[1] - B[1]) * 0.45 - 0.15], to: [B[0] + (C[0] - B[0]) * 0.45 + 0.25, B[1] + (C[1] - B[1]) * 0.45 + 0.15] },
  ];
  if (labels.ang) items.push({ k: "angle", at: A, a: B, b: C, label: labels.ang });
  return fit(items, { margin: 1.4 });
}

function regFig(n: number, labels: { r?: string; s?: string; rho?: string }): Fig {
  const R = 5;
  const pts: Pt[] = Array.from({ length: n }, (_, i) => { const t = (-90 - 180 / n + (360 * i) / n) * Math.PI / 180; return [R * Math.cos(t), -R * Math.sin(t)] as Pt; });
  const M0: Pt = [0, 0];
  const P = pts[0], Q = pts[1];
  const F: Pt = [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2];
  const items: FigureItem[] = [
    { k: "polygon", points: pts },
    { k: "polygon", points: [M0, P, Q], fill: true, sideLabels: [labels.r ?? null, labels.s ?? null, null] },
    { k: "point", at: M0 }, { k: "text", at: [0, -0.7], text: "M" },
  ];
  if (labels.rho !== undefined) items.push({ k: "segment", from: M0, to: F, dashed: true, label: labels.rho || undefined }, { k: "right-angle", at: F, a: M0, b: Q });
  return fit(items, { margin: 1.4 });
}

function gleichschenklig(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const g = d1(rng, 4, 14), h = retry(() => d1(rng, 2, 12), (x) => x / (g / 2) > 0.3 && x / (g / 2) < 3.5);
    const w = atanD(h / (g / 2));
    const steps: Step[] = [hr(`Die Höhe trifft die Basis in der Mitte, die halbe Basis ist ${u(g / 2, "cm")}. Im Teildreieck sind Höhe und halbe Basis die Katheten.`, st("Berechne den Basiswinkel α des gleichschenkligen Dreiecks. Runde auf Zehntelgrad.", [
      isoFig(g, h, { g: u(g, "cm"), h: u(h, "cm"), ang: "α" }),
      text("α ≈ ", rnum(w, 1, { unit: "°", wrong: [
        { v: atanD(h / g), msg: "Die Höhe trifft die Basis in der Mitte – im Teildreieck ist die Ankathete nur die halbe Basis.", why: "Die Symmetrieachse halbiert die Basis. Das rechtwinklige Teildreieck hat die Katheten h und g : 2.", code: "iso.halbieren", tag: "nicht halbiert" },
        { v: 90 - w, msg: "Das ist der halbe Winkel an der Spitze. Gesucht ist der Winkel an der Basis.", code: "trig.falsche-kathete" },
        rad(Math.atan(h / (g / 2))),
      ] })),
    ], `Die Höhe ${u(h, "cm")} trifft die Basis ${u(g, "cm")} in der Mitte. Welche Katheten hat ein Teildreieck?`,
    `tan(α) = ${fmt(h)} : ${fmt(g / 2)} → α ≈ ${deg(w)}`, [
      W("Teildreieck", `Die Höhe halbiert die Basis: Katheten h = ${u(h, "cm")} und g : 2 = ${u(g / 2, "cm")}.`),
      W("Winkel", `tan(α) = ${fmt(h)} : ${fmt(g / 2)} → α = tan⁻¹(${fix(h / (g / 2), 4)}…) ≈ ${deg(w)}`),
    ]))];
    steps.push(st("Warum rechnest du mit g : 2 statt mit g?", [
      choiceWith(rng, "Die Höhe halbiert die Basis; das Teildreieck enthält nur die halbe Basis.", [
        { option: "Weil g die Hypotenuse ist.", message: "Die Hypotenuse des Teildreiecks ist der Schenkel, nicht g." },
        { option: "Weil die Höhe halbiert wird.", message: "Die Höhe wird nicht halbiert – sie halbiert die Basis." },
      ]),
    ], `Die Basis ist ${u(g, "cm")} lang, die Höhe halbiert sie. Welche Länge liegt im Teildreieck am Winkel an?`, "Die Symmetrieachse halbiert die Basis; im rechtwinkligen Teildreieck liegt g : 2 am Winkel an.", [
      W("Halbe Basis", "Die Höhe trifft die Basis in ihrer Mitte: Ankathete g : 2."),
      W("Rechter Winkel", "Nur mit der halben Basis entsteht am Höhenfuß ein rechtes Dreieck."),
    ]));
    return { steps };
  }
  if (level === 2) {
    const g = d1(rng, 4, 14), a = acute(rng, 25, 75);
    const s = g / 2 / cosD(a);
    return {
      steps: [hr(`Im Teildreieck ist die halbe Basis ${u(g / 2, "cm")} die Ankathete von ${a}°, der Schenkel s die Hypotenuse.`, st("Berechne die Schenkellänge s. Runde auf Zehntel.", [
        isoFig(g, (g / 2) * tanD(a), { g: u(g, "cm"), s: "s", ang: `${a}°` }),
        text("s ≈ ", rnum(s, 1, { unit: "cm", wrong: [
          { v: g / cosD(a), msg: "Im Teildreieck liegt nur die halbe Basis am Winkel an.", code: "iso.halbieren", tag: "nicht halbiert" },
          { v: (g / 2) * cosD(a), msg: "Der Schenkel ist die Hypotenuse, also länger als die halbe Basis – teile durch cos(α).", code: "trig.umstellen" },
          { v: g / 2 / sinD(a), msg: "Die halbe Basis liegt am Winkel an – das ist die Ankathete, also der Kosinus.", code: "trig.falsche-kathete" },
          rad(g / 2 / cosR(a)),
        ] })),
      ], `Die Basis ist ${u(g, "cm")} lang, der Winkel ${a}°. Welche Rolle haben die halbe Basis und der Schenkel im Teildreieck?`,
      `cos(${a}°) = (g : 2) : s → s = ${fmt(g / 2)} : cos(${a}°) ≈ ${ur(s, 1, "cm")}`, [
        W("Teildreieck", `Ankathete g : 2 = ${u(g / 2, "cm")}, Hypotenuse s.`),
        W("Rechnen", `s = ${fmt(g / 2)} cm : cos(${a}°) ≈ ${ur(s, 1, "cm")}`),
      ]))],
    };
  }
  const n = pick(rng, [6, 8]);
  const half = 180 / n;
  if (chance(rng, 0.5) && n === 8) {
    const r = d1(rng, 3, 12);
    const s = 2 * r * sinD(half);
    return {
      context: "vieleck: seite",
      steps: [hr(`Der Mittelpunktswinkel beträgt 360° : 8 = 45°. Im halben Teildreieck rechnest du mit dem halben Winkel 22,5°.`, st("Berechne die Seitenlänge s des regelmäßigen Achtecks mit dem Umkreisradius r. Runde auf Zehntel.", [
        regFig(8, { r: u(r, "cm"), s: "s", rho: "" }),
        text("s ≈ ", rnum(s, 1, { unit: "cm", wrong: [
          { v: r * sinD(half), msg: "Das ist nur die halbe Seite.", code: "iso.halbieren", tag: "halbe Seite" },
          { v: 2 * r * sinD(45), msg: "Der Winkel an M ist 360° : 8 = 45° – im halben Teildreieck nur die Hälfte davon.", code: "vieleck.mittelpunktswinkel" },
          { v: 2 * r * cosD(half), msg: "Die halbe Seite liegt dem halben Mittelpunktswinkel gegenüber – das ist der Sinus.", code: "trig.falsche-kathete" },
          ...nears((q) => 2 * q(r * sinD(half)), [1, 2]), ...nears((q) => 2 * r * q(sinD(half)), [2, 3]),
        ] })),
      ], "Das Achteck besteht aus 8 gleichschenkligen Dreiecken. Wie groß ist der Winkel an M, wie groß die Hälfte?",
      `Winkel an M: 360° : 8 = 45°, halb 22,5°. s = 2 · r · sin(22,5°) ≈ ${ur(s, 1, "cm")}`, [
        W("Mittelpunktswinkel", "360° : 8 = 45°; die Höhe halbiert ihn: 22,5°."),
        W("Halbe Seite", `s : 2 = r · sin(22,5°) = ${fmt(r)} cm · sin(22,5°) ≈ ${ur(s / 2, 2, "cm")}`),
        W("Seite", `s ≈ ${ur(s, 1, "cm")}`),
      ]))],
    };
  }
  const s = d1(rng, 2, 8);
  const rho = s / 2 / tanD(half);
  const A = n * 0.5 * s * rho;
  return {
    context: "vieleck: flaeche",
    steps: [hr(`Der Mittelpunktswinkel beträgt 360° : ${n} = ${fmt(2 * half)}°, halb ${fmt(half)}°. Berechne zuerst die Höhe h eines Teildreiecks.`, st(`Berechne den Flächeninhalt des regelmäßigen ${n === 6 ? "Sechsecks" : "Achtecks"} mit der Seitenlänge s. Runde auf Zehntel.`, [
      regFig(n, { s: u(s, "cm"), rho: "h" }),
      text("A ≈ ", rnum(A, 1, { unit: "cm²", wrong: [
        { v: 0.5 * s * rho, msg: `Das ist nur ein Teildreieck. Das Vieleck besteht aus ${n} davon.`, code: "vieleck.anzahl" },
        { v: n * s * rho, msg: "Beim Dreieck noch durch 2 teilen.", code: "vieleck.halbieren" },
        { v: n * 0.5 * s * (s / 2) * tanD(half), msg: "Die Höhe h liegt am halben Mittelpunktswinkel an – h = (s : 2) : tan.", code: "trig.umstellen" },
        ...nears((q) => n * 0.5 * s * q(rho), [1, 2]), ...nears((q) => n * 0.5 * s * (s / 2 / q(tanD(half))), [2, 3]),
      ] })),
    ], `Zerlege in ${n} gleichschenklige Dreiecke. Berechne zuerst die Höhe h eines Teildreiecks über den halben Mittelpunktswinkel.`,
    `h = (s : 2) : tan(${fmt(half)}°) ≈ ${ur(rho, 2, "cm")}; A = ${n} · ½ · s · h ≈ ${ur(A, 1, "cm²")}`, [
      W("Winkel", `Mittelpunktswinkel 360° : ${n} = ${fmt(2 * half)}°, halb ${fmt(half)}°.`),
      W("Höhe", `tan(${fmt(half)}°) = (s : 2) : h → h = ${fmt(s / 2)} cm : tan(${fmt(half)}°) ≈ ${ur(rho, 2, "cm")}`),
      W("Fläche", `A = ${n} · ½ · ${fmt(s)} cm · h ≈ ${ur(A, 1, "cm²")}`),
    ]))],
  };
}

// trig-figuren -----------------------------------------------------------------------------------

function figuren(level: Level, rng: Rng): Draft {
  const verstehen = () => st("Warum darfst du in Rechteck, Raute und Trapez mit Sinus, Kosinus und Tangens rechnen?", [
    choiceWith(rng, "Eine Diagonale oder Höhe zerlegt die Figur in rechtwinklige Dreiecke – dort gelten die Winkelfunktionen.", [
      { option: "Weil jedes Viereck vier rechte Winkel hat.", message: "Nur Rechteck und Quadrat haben vier rechte Winkel – die Zerlegung schafft rechte Dreiecke." },
      { option: "Weil die Diagonalen immer gleich lang sind.", message: "In der Raute sind die Diagonalen verschieden lang – entscheidend ist das rechtwinklige Teildreieck." },
    ]),
  ], "Welche Diagonale oder Höhe schneidet aus der Figur ein Dreieck mit 90°-Winkel heraus?", "Die Diagonale bzw. die Höhe zerlegt die Figur; im rechtwinkligen Teildreieck gelten sin, cos und tan.", [
    W("Zerlegung", "Jede der Figuren wird durch eine Diagonale oder Höhe in rechtwinklige Dreiecke zerlegt."),
    W("Winkelfunktionen", "Sinus, Kosinus und Tangens sind im rechtwinkligen Dreieck erklärt."),
  ]);
  if (level === 1) {
    const a = d1(rng, 5, 12), b = retry(() => d1(rng, 2.5, 9), (x) => x < a - 0.8);
    const w = atanD(b / a);
    const k = 10 / a;
    const A: Pt = [0, 0], B: Pt = [a * k, 0], C: Pt = [a * k, -b * k], D: Pt = [0, -b * k];
    const fig = fit([
      { k: "polygon", points: [A, B, C, D], sideLabels: [u(a, "cm"), u(b, "cm"), null, null] },
      { k: "segment", from: A, to: C, color: "coral" },
      { k: "angle", at: A, a: B, b: C, label: "ε", r: 1.6 },
      ...vertexNames([A, B, C, D], ["A", "B", "C", "D"]),
    ] as FigureItem[]);
    return {
      steps: [hr(`Im rechtwinkligen Dreieck ABC ist die Diagonale AC die Hypotenuse. ${u(b, "cm")} liegt ε gegenüber, ${u(a, "cm")} liegt an.`, st("Berechne den Winkel ε zwischen der Diagonale AC und der Seite AB. Runde auf Zehntelgrad.", [fig, text("ε ≈ ", rnum(w, 1, { unit: "°", wrong: [
        { v: 90 - w, msg: "Das ist der Winkel zwischen Diagonale und Seite AD.", code: "trig.falsche-kathete" },
        { v: asinD(b / a), msg: "Die Diagonale ist die Hypotenuse – gegeben sind aber beide Katheten. Nimm den Tangens.", code: "trig.falsche-funktion" },
        rad(Math.atan(b / a)),
      ] }))], `Die Diagonale teilt das Rechteck mit ${u(a, "cm")} und ${u(b, "cm")} in zwei rechtwinklige Dreiecke. Welche Seite liegt ε gegenüber?`,
      `tan(ε) = ${fmt(b)} : ${fmt(a)} → ε ≈ ${deg(w)}`, [
        W("Teildreieck", `Im Dreieck ABC ist bei B ein rechter Winkel. Bezüglich ε: Gegenkathete BC = ${u(b, "cm")}, Ankathete AB = ${u(a, "cm")}.`),
        W("Winkel", `tan(ε) = ${fmt(b)} : ${fmt(a)} → ε ≈ ${deg(w)}`),
      ])), verstehen()],
    };
  }
  if (level === 2) {
    const e = d1(rng, 5, 14), f = retry(() => d1(rng, 3, 12), (x) => Math.abs(x - e) > 1);
    const al = 2 * atanD(f / e);
    const k = 10 / Math.max(e, f);
    const A: Pt = [0, 0], C: Pt = [e * k, 0], B: Pt = [(e * k) / 2, (f * k) / 2], D: Pt = [(e * k) / 2, (-f * k) / 2];
    // Beschriftung der Diagonalen: Standardplatz, sonst Ausweichorte (flache Raute), Figuren-Prüfung wie im Selbsttest
    const rhombus = (eAt: Pt | null, fAt: Pt) => fit([
      { k: "polygon", points: [A, B, C, D] },
      { k: "segment", from: A, to: C, dashed: true, ...(eAt ? {} : { label: `e = ${u(e, "cm")}` }) },
      { k: "segment", from: B, to: D, dashed: true },
      ...(eAt ? [{ k: "text", at: eAt, text: `e = ${u(e, "cm")}` }] : []),
      { k: "text", at: fAt, text: `f = ${u(f, "cm")}` },
      { k: "angle", at: A, a: B, b: D, label: "α", r: 1.4 },
      ...vertexNames([A, B, C, D], ["A", "B", "C", "D"]),
    ] as FigureItem[]);
    const half = (text: string) => 0.3 + text.length * 0.16; // halbe Textbreite (Kästchen, großzügig)
    const eT = `e = ${u(e, "cm")}`, fT = `f = ${u(f, "cm")}`;
    const eAts: (Pt | null)[] = [null, ...[0.7, 0.3, 0.6, 0.4, 0.8, 0.2].flatMap((t): Pt[] => [0.6, -0.6, 0.9, -0.9].map((dy): Pt => [e * k * t, dy])), [e * k + 0.6 + half(eT), 0]];
    const fAts: Pt[] = [[(e * k) / 2 + 1.6, (-f * k) / 4], ...[0.5, 0.3, 0.7, 0.2, 0.85].flatMap((t): Pt[] => [1, -1].flatMap((sy) => [1, -1].map((sx): Pt => [(e * k) / 2 + sx * (0.3 + half(fT)), (sy * f * k * t) / 2]))), [(e * k) / 2, (-f * k) / 2 - 0.9], [(e * k) / 2, (f * k) / 2 + 0.9], [(e * k) / 2 + 0.4 + half(fT), (f * k) / 2 + 0.3], [(e * k) / 2 + 0.4 + half(fT), (-f * k) / 2 - 0.3]];
    const cands = eAts.flatMap((ea) => fAts.map((fa) => rhombus(ea, fa)));
    const fig = [cands[0]].find((fg) => figureLint(fg).length === 0) ?? cands.find((fg) => figureClear(fg)) ?? cands.find((fg) => figureLint(fg).length === 0) ?? rhombus(null, fAts[0]);
    return {
      steps: [hr(`Im Teildreieck sind e : 2 = ${u(e / 2, "cm")} und f : 2 = ${u(f / 2, "cm")} die Katheten. Berechne zuerst den halben Winkel über tan.`, st("Berechne den Innenwinkel α der Raute aus den Diagonalen e und f. Runde auf Zehntelgrad.", [fig, text("α ≈ ", rnum(al, 1, { unit: "°", wrong: [
        { v: al / 2, msg: "Das ist erst der halbe Winkel. Die Diagonale e halbiert α.", code: "raute.halbwinkel", tag: "nicht verdoppelt" },
        { v: 180 - al, msg: "Das ist der Innenwinkel an B bzw. D.", code: "raute.nachbarwinkel" },
        { v: atanD(f / e), msg: "Das ist erst der halbe Winkel. Die Diagonale e halbiert α.", code: "raute.halbwinkel" },
        { v: 2 * atanD((f / 2) / e), msg: "Die Diagonalen halbieren sich: Im Teildreieck sind die Katheten e : 2 und f : 2.", code: "iso.halbieren" },
        ...nears((q) => 2 * q(al / 2), [1, 2]), ...nears((q) => 2 * atanD(q(f / e)), [2, 3]),
      ] }))], `Die Diagonalen e = ${u(e, "cm")} und f = ${u(f, "cm")} halbieren sich im 90°-Winkel. Welche Katheten hat ein Teildreieck?`,
      `tan(α : 2) = ${fmt(f / 2)} : ${fmt(e / 2)} → α : 2 ≈ ${deg(al / 2, 2)} → α ≈ ${deg(al)}`, [
        W("Teildreieck", `Katheten e : 2 = ${u(e / 2, "cm")} (an α : 2) und f : 2 = ${u(f / 2, "cm")} (gegenüber).`),
        W("Halber Winkel", `tan(α : 2) = ${fmt(f / 2)} : ${fmt(e / 2)} → α : 2 ≈ ${deg(al / 2, 2)}`),
        W("Winkel", `α ≈ ${deg(al)}`),
      ])), verstehen()],
    };
  }
  // gleichschenkliges Trapez
  const [a, c, w] = retry(() => [d1(rng, 7, 15), d1(rng, 3, 10), acute(rng, 35, 75)] as const, ([aa, cc]) => aa - cc >= 2);
  const x = (a - c) / 2, h = x * tanD(w), area = ((a + c) / 2) * h;
  const k = 10 / a;
  const A: Pt = [0, 0], B: Pt = [a * k, 0], C: Pt = [(x + c) * k, -h * k], D: Pt = [x * k, -h * k];
  // h: Standardplatz an der Strecke, sonst als Text rechts daneben (weg von der Schenkelseite AD)
  const trapez = (hAt: Pt | null) => fit([
    { k: "polygon", points: [A, B, C, D], sideLabels: [`a = ${u(a, "cm")}`, null, `c = ${u(c, "cm")}`, null] },
    { k: "segment", from: D, to: [x * k, 0], dashed: true, ...(hAt ? {} : { label: "h" }) },
    ...(hAt ? [{ k: "text", at: hAt, text: "h" }] : []),
    { k: "right-angle", at: [x * k, 0], a: D, b: B },
    { k: "angle", at: A, a: B, b: D, label: `${w}°` },
    ...vertexNames([A, B, C, D], ["A", "B", "C", "D"]),
  ] as FigureItem[]);
  const tCands = [null, ...[0.5, 0.4, 0.6, 0.3].flatMap((t) => [0.45, 0.65].map((dx): Pt => [x * k + dx, -h * k * t]))].map(trapez);
  const fig = tCands.find((fg) => figureLint(fg).length === 0) ?? trapez(null);
  return {
    steps: [hr(`Der Überstand auf jeder Seite ist (${fmt(a)} − ${fmt(c)}) : 2 = ${u(x, "cm")}. Damit berechnest du zuerst die Höhe h über tan(${w}°).`, st("Berechne im gleichschenkligen Trapez die Höhe h und den Flächeninhalt A. Runde auf Zehntel.", [
      fig,
      text("h ≈ ", rnum(h, 1, { unit: "cm", wrong: [
        { v: (a - c) * tanD(w), msg: "Der Überstand auf jeder Seite ist nur (a − c) : 2.", code: "trapez.ueberstand", tag: "nicht halbiert" },
        { v: x * sinD(w), msg: "Der Überstand liegt am Winkel an, die Höhe gegenüber – beide sind Katheten: Tangens.", code: "trig.falsche-funktion" },
        rad(x * tanR(w)), ...nears((q) => x * q(tanD(w)), [2, 3]),
      ] }), "     A ≈ ", rnum(area, 1, { unit: "cm²", wrong: [
        { v: (a + c) * h, msg: "Beim Trapez: (a + c) : 2 · h – das Halbieren fehlt.", code: "trapez.formel" },
        { v: a * h, msg: "Beim Trapez zählt der Mittelwert der parallelen Seiten, nicht nur a.", code: "trapez.formel" },
        ...nears((q) => ((a + c) / 2) * q(h), [1, 2]),
      ] })),
    ], `Die parallelen Seiten sind ${u(a, "cm")} und ${u(c, "cm")} lang. Wie lang ist der Überstand auf jeder Seite?`,
    `(a − c) : 2 = ${u(x, "cm")}; h = ${fmt(x)} · tan(${w}°) ≈ ${ur(h, 1, "cm")}; A = (a + c) : 2 · h ≈ ${ur(area, 1, "cm²")}`, [
      W("Überstand", `(a − c) : 2 = (${fmt(a)} − ${fmt(c)}) : 2 = ${u(x, "cm")}`),
      W("Höhe", `tan(${w}°) = h : ${fmt(x)} → h ≈ ${ur(h, 2, "cm")}`),
      W("Fläche", `A = (${fmt(a)} + ${fmt(c)}) : 2 · h ≈ ${ur(area, 1, "cm²")}`),
    ])), verstehen()],
  };
}

// trig-koerper ---------------------------------------------------------------------------------

/** Karo-Schrägbild wie solids.ts */
const proj = (at: Pt, [x, y, z]: [number, number, number]): Pt => [at[0] + x + z / 2, at[1] - y - z / 2];

function koerper(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const a = randInt(rng, 4, 16), h = randInt(rng, 3, 14);
    const k = 7 / Math.max(a, h);
    const A = roundTo(a * k, 2);
    const at: Pt = [0, 0];
    const base: Pt[] = [[0, 0], [A, 0], [A, A], [0, A]];
    const foot = proj(at, [A / 2, 0, A / 2]);
    // Schrägbild: Höhe nur in der Zeichnung strecken/stauchen, falls Kanten zusammenfallen oder Beschriftungen kollidieren
    const drawItems = (Hh: number, r?: number): FigureItem[] => {
      const apex: [number, number, number] = [A / 2, Hh, A / 2];
      if (level === 1) {
        const F = proj(at, [A, 0, A / 2]);
        return [{ k: "solid", at, shape: "pyramid", base, h: Hh, labels: { a: `a = ${u(a, "m")}`, h: `h = ${u(h, "m")}` }, show: ["triangle"] },
          { k: "angle", at: F, a: foot, b: proj(at, apex), label: "α", color: "coral", ...(r ? { r } : {}) }];
      }
      const E = proj(at, [A, 0, 0]);
      return [{ k: "solid", at, shape: "pyramid", base, h: Hh, labels: { a: `a = ${u(a, "m")}`, h: `h = ${u(h, "m")}` }, show: ["h"] },
        { k: "segment", from: foot, to: E, dashed: true, color: "coral" },
        { k: "segment", from: E, to: proj(at, apex), color: "coral" },
        { k: "angle", at: E, a: foot, b: proj(at, apex), label: "β", color: "coral", ...(r ? { r } : {}) }];
    };
    const stretches = [1, ...Array.from({ length: 8 }, (_, i) => [1.1 ** (i + 1), 1.1 ** -(i + 1)]).flat()];
    const items = [undefined, 0.8, 1.7].flatMap((r) => stretches.map((sH) => drawItems(roundTo(h * k * sH, 2), r))).find((its) => figureLint(fit(its, { margin: 1.6 })).length === 0) ?? drawItems(roundTo(h * k, 2));
    let w: number, instr: string, wrong: Wrong[], hint: string, worked: WorkedLine[];
    if (level === 1) {
      w = atanD(h / (a / 2));
      instr = "Berechne den Neigungswinkel α der Seitenfläche gegen die Grundfläche. Runde auf Zehntelgrad.";
      wrong = [
        { v: atanD(h / a), msg: "Der Fußpunkt der Höhe liegt in der Mitte: Die Kathete am Winkel ist a : 2.", code: "koerper.halbieren", tag: "nicht halbiert" },
        { v: atanD(h / (a * Math.SQRT2 / 2)), msg: "Das ist der Winkel an der Seitenkante. Die Seitenfläche führt zur Mitte der Grundkante.", code: "koerper.kante-flaeche" },
        { v: 90 - w0(h, a / 2), msg: "Das ist der Winkel an der Spitze im Stützdreieck.", code: "trig.falsche-kathete" },
        rad(Math.atan(h / (a / 2))),
      ];
      hint = `Im Stützdreieck liegen die Höhe ${u(h, "m")} und die halbe Grundkante von ${u(a, "m")} als Katheten. Welche liegt α gegenüber?`;
      worked = [W("Stützdreieck", `Katheten h = ${u(h, "m")} (gegenüber α) und a : 2 = ${u(a / 2, "m")} (an α).`), W("Winkel", `tan(α) = ${fmt(h)} : ${fmt(a / 2)} → α ≈ ${deg(w)}`)];
    } else {
      const half = (a * Math.SQRT2) / 2;
      w = atanD(h / half);
      instr = "Berechne den Neigungswinkel β der Seitenkante gegen die Grundfläche. Runde auf Zehntelgrad.";
      wrong = [
        { v: atanD(h / (a / 2)), msg: "Das ist der Winkel der Seitenfläche. Die Seitenkante endet an der Ecke – die Kathete ist die halbe Diagonale.", code: "koerper.kante-flaeche", tag: "Fläche statt Kante" },
        { v: atanD(h / (a * Math.SQRT2)), msg: "Du hast mit der ganzen Diagonale gerechnet – der Fußpunkt der Höhe liegt in der Mitte, es zählt nur die halbe.", code: "koerper.halbieren" },
        rad(Math.atan(h / half)), ...nears((q) => atanD(h / q(half)), [1, 2]), ...nears((q) => atanD(h / (q(a * Math.SQRT2) / 2)), [1, 2]),
      ];
      hint = `Der Fußpunkt der Höhe liegt im Mittelpunkt des Quadrats mit Kante ${u(a, "m")}. Wie weit ist er von einer Ecke entfernt?`;
      worked = [W("Halbe Diagonale", `d = a · √2 ≈ ${fmt(roundTo(a * Math.SQRT2, 3))} m, halb ≈ ${ur(half, 3, "m")}`), W("Winkel", `tan(β) = ${fmt(h)} : ${fmt(roundTo(half, 3))} → β ≈ ${deg(w)}`)];
    }
    const steps: Step[] = [hr(level === 1 ? `Im Stützdreieck sind ${u(h, "m")} und die halbe Grundkante ${u(a / 2, "m")} die Katheten. ${u(h, "m")} liegt α gegenüber.` : `Die halbe Diagonale der Grundfläche ist ${ur((a * Math.SQRT2) / 2, 3, "m")}. Sie liegt am Winkel β an, ${u(h, "m")} liegt gegenüber.`, st(instr, [fit(items, { margin: 1.6 }), text(`${level === 1 ? "α" : "β"} ≈ `, rnum(w, 1, { unit: "°", wrong }))], hint, worked.map((x) => x.text.replace(/\.$/, "")).join("; "), worked))];
    if (level === 2) {
      steps.push(st("Lena sagt: „Für den Neigungswinkel der Seitenkante nehme ich die halbe Grundkante.“ Stimmt das?", [
        choiceWith(rng, "Nein – die Seitenkante führt zur Ecke, die Kathete ist die halbe Diagonale.", [
          { option: "Ja, a : 2.", message: "Die halbe Grundkante gehört zur Seitenfläche. Die Seitenkante endet an der Ecke." },
          { option: "Nein – die Kathete ist die ganze Diagonale.", message: "Der Fußpunkt der Höhe liegt in der Mitte: Es zählt nur die halbe Diagonale." },
        ]),
      ], `Endet die Seitenkante bei ${u(a, "m")} Kantenlänge an der Mitte einer Grundkante oder an einer Ecke?`, "Die Seitenkante führt zur Ecke: Im Stützdreieck ist die Kathete die halbe Diagonale der Grundfläche.", [
        W("Seitenfläche", "Bei der Seitenfläche führt die Höhe zur Mitte einer Grundkante; Kathete ist a : 2."),
        W("Seitenkante", "Bei der Seitenkante führt die Höhe zur Ecke; Kathete ist die halbe Diagonale (a√2 : 2)."),
      ]));
    }
    return { context: "koerper: pyramide", steps };
  }
  const a = randInt(rng, 3, 9), b = randInt(rng, 2, 8), c = randInt(rng, 2, 8);
  const k = 7 / Math.max(a, b, c);
  const d = Math.hypot(a, b);
  const w = atanD(c / d);
  // Schrägbild: fällt die Raumdiagonale im Bild auf eine Kante (z. B. b ≈ a), Tiefe/Höhe nur in der Zeichnung leicht ändern
  const quader = (fb: number, fc: number): Fig => {
    const A = roundTo(a * k, 2), B = roundTo(b * k * fb, 2), Cc = roundTo(c * k * fc, 2);
    const at: Pt = [0, 0];
    const P0: Pt = at, PF: Pt = [A + B / 2, -B / 2], PG: Pt = [A + B / 2, -B / 2 - Cc];
    return fit([
      { k: "cuboid", at, a: A, b: B, c: Cc, labels: { a: `${a} cm`, b: `${b} cm`, c: `${c} cm` } },
      { k: "segment", from: P0, to: PF, dashed: true, color: "coral" },
      { k: "segment", from: P0, to: PG, color: "coral" },
      { k: "angle", at: P0, a: PF, b: PG, label: "φ", color: "coral", r: 1.6 },
    ] as FigureItem[], { margin: 1.6 });
  };
  const fig = [1, 0.85, 1.15, 0.7, 1.3].flatMap((fb) => [1, 1.1, 0.9, 1.2, 0.8].map((fc) => quader(fb, fc))).find((fg) => figureLint(fg).length === 0) ?? quader(1, 1);
  return {
    context: "koerper: quader",
    steps: [hr(`Die Grundfläche ist ${a} cm mal ${b} cm, ihre Diagonale ist d = √(${a}² + ${b}²). Im senkrechten Dreieck liegt ${c} cm φ gegenüber.`, st("Berechne den Winkel φ zwischen der Raumdiagonale und der Grundfläche des Quaders. Runde auf Zehntelgrad.", [fig, text("φ ≈ ", rnum(w, 1, { unit: "°", wrong: [
      { v: atanD(c / a), msg: "Die Raumdiagonale steht über der Diagonale der Grundfläche, nicht über der Kante.", code: "koerper.flaechendiagonale", tag: "Kante statt Diagonale" },
      { v: atanD(c / (a + b)), msg: "Die Grundflächen-Diagonale ist nicht a + b – nutze Pythagoras.", code: "trig.pythagoras" },
      { v: 90 - w, msg: "Das ist der Winkel zur senkrechten Kante.", code: "trig.falsche-kathete" },
      rad(Math.atan(c / d)), ...nears((q) => atanD(c / q(d)), [1, 2]),
    ] }))], `Die Grundfläche misst ${a} cm und ${b} cm. Wie lang ist ihre Diagonale, bevor du den Winkel φ berechnest?`,
    `d = √(${a}² + ${b}²) ≈ ${ur(d, 3, "cm")}; tan(φ) = ${c} : d → φ ≈ ${deg(w)}`, [
      W("Grundflächen-Diagonale", `d = √(${a}² + ${b}²) = √${a * a + b * b} ≈ ${ur(d, 3, "cm")}`),
      W("Winkel", `tan(φ) = ${c} : ${fmt(roundTo(d, 3))} → φ ≈ ${deg(w)}`),
    ]))],
  };
}
const w0 = (h: number, x: number) => atanD(h / x);

// trig-sachaufgabe -----------------------------------------------------------------------


function sachCase(rng: Rng) {
  const kind = randInt(rng, 0, 7);
  const name = pick(rng, ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Aylin", "Noah"]);
  // Ecke 0 = Winkel am Boden, Ecke 1 = oben, Ecke 2 = rechter Winkel
  switch (kind) {
    case 0: { const L = d1(rng, 3, 8), w = randInt(rng, 60, 78); return { ctx: "leiter", ang: w, hyp: L, want: "opp" as Want, given: "hyp" as Want, text: `Eine ${u(L, "m")} lange Leiter lehnt unter einem Anstellwinkel von ${w}° an einer Hauswand. Wie hoch reicht sie?`, labels: { hyp: `${u(L, "m")}`, opp: "h" }, x: "h" }; }
    case 1: { const L = d1(rng, 3, 8), w = randInt(rng, 60, 78); return { ctx: "leiter-fuss", ang: w, hyp: L, want: "adj" as Want, given: "hyp" as Want, text: `Eine ${u(L, "m")} lange Leiter steht unter ${w}° zum Boden an einer Wand. Wie weit steht ihr Fuß von der Wand entfernt?`, labels: { hyp: `${u(L, "m")}`, adj: "e" }, x: "e" }; }
    case 2: { const hh = d1(rng, 0.4, 1.2), w = randInt(rng, 3, 7); return { ctx: "rampe", ang: w, hyp: hh / sinD(w), want: "hyp" as Want, given: "opp" as Want, text: `Eine Rampe soll einen Höhenunterschied von ${u(hh, "m")} überwinden und darf höchstens ${w}° steil sein. Wie lang muss die Rampe mindestens sein?`, labels: { opp: u(hh, "m"), hyp: "l" }, x: "l" }; }
    case 3: { const H = randInt(rng, 8, 40), w = randInt(rng, 15, 60); return { ctx: "schatten", ang: w, hyp: H / sinD(w), want: "adj" as Want, given: "opp" as Want, text: `Die Sonne steht ${w}° über dem Horizont. Wie lang ist der Schatten eines ${u(H, "m")} hohen Baums?`, labels: { opp: u(H, "m"), adj: "s" }, x: "s" }; }
    case 4: { const L = randInt(rng, 30, 80), w = randInt(rng, 35, 65); return { ctx: "drachen", ang: w, hyp: L, want: "opp" as Want, given: "hyp" as Want, text: `${name} lässt einen Drachen an einer ${u(L, "m")} langen, straff gespannten Schnur steigen. Die Schnur bildet mit dem Boden einen Winkel von ${w}°. Wie hoch fliegt der Drachen über der Hand?`, labels: { hyp: u(L, "m"), opp: "h" }, x: "h" }; }
    case 5: { const H = randInt(rng, 20, 60), w = randInt(rng, 5, 25); return { ctx: "tiefenwinkel", ang: w, hyp: H / sinD(w), want: "adj" as Want, given: "opp" as Want, text: `Von einem ${u(H, "m")} hohen Leuchtturm sieht man ein Boot unter dem Tiefenwinkel ${w}°. Wie weit ist das Boot vom Fuß des Turms entfernt?`, labels: { opp: u(H, "m"), adj: "e" }, x: "e" }; }
    case 6: { const L = randInt(rng, 200, 900), w = randInt(rng, 12, 35); return { ctx: "seilbahn", ang: w, hyp: L, want: "opp" as Want, given: "hyp" as Want, text: `Das Seil einer Seilbahn ist ${u(L, "m")} lang und steigt gleichmäßig unter ${w}° an. Welchen Höhenunterschied überwindet die Bahn?`, labels: { hyp: u(L, "m"), opp: "h" }, x: "h" }; }
    default: { const hh = d1(rng, 1.5, 3.5), L = retry(() => d1(rng, 3, 7), (x) => hh / x < 0.64 && hh / x > 0.25); return { ctx: "rutsche", ang: asinD(hh / L), hyp: L, want: "ang" as const, given: "opp" as Want, text: `Eine Rutsche ist ${u(L, "m")} lang, ihr Startpunkt liegt ${u(hh, "m")} hoch. Unter welchem Winkel ist sie gegen den Boden geneigt?`, labels: { opp: u(hh, "m"), hyp: u(L, "m") }, x: "α" }; }
  }
}

/** Planfigur; card = Bildkarte dieser Breite (px): Winkelangaben werden für die kleine Karte frei gestellt (nicht am rechten Winkel) */
function sachFig(c: ReturnType<typeof sachCase>, variant: "ok" | "angle-top" | "swap" = "ok", card?: number): Fig {
  const fig = sachFig0(c, variant);
  if (!card) return fig;
  return angleOutside(fig) ?? fit(fixAngleLabels(fig, card, true).items, { margin: 1.4 });
}
/**
 * Winkelangabe außen neben die Ecke (im schmalen Winkelfeld steiler bzw. flacher Dreiecke stößt sie sonst an Seiten und
 * rechten Winkel – je nach Maßstab verschieden): Ecke unten links daneben knapp über dem Boden, Ecke oben rechts daneben
 * bzw. darüber. Gut sichtbarer Bogen. undefined, wenn die Angabe schon als Text steht (sehr spitzer Winkel, siehe sachFig0).
 */
function angleOutside(fig: Fig): Fig | undefined {
  const arc = fig.items.find((it): it is Extract<FigureItem, { k: "angle" }> => it.k === "angle" && !!it.label);
  if (!arc) return undefined;
  const label = arc.label!;
  const half = 0.25 + label.length * 0.2;
  const ys = fig.items.flatMap((it) => (it.k === "polygon" ? it.points.map((p) => p[1]) : []));
  const tall = Math.max(...ys) - Math.min(...ys) >= 4;
  const items = fig.items.map((it): FigureItem => (it === arc ? { ...arc, label: undefined, r: 1.4 } : it));
  const bottom = arc.at[1] >= Math.max(...ys) - 0.01;
  const at: Pt = bottom ? [arc.at[0] - half - 0.45, arc.at[1] - 0.55] : tall ? [arc.at[0] + half + 0.45, arc.at[1] + 0.9] : [arc.at[0] + half + 0.3, arc.at[1] - 0.6];
  items.push({ k: "text", at: [Math.round(at[0] * 100) / 100, Math.round(at[1] * 100) / 100], text: label });
  return fit(items, { margin: 1.4 });
}
function sachFigMain(c: ReturnType<typeof sachCase>): Content {
  const old = sachFig(c);
  const tallFig = old.height > old.width * 1.2;
  // hohes, schmales Dreieck: oben und unten nur ein schmaler Rand (über der Spitze und unter dem Boden steht keine Beschriftung)
  const f = fit((tallFig ? angleOutside(old) ?? old : old).items, { margin: tallFig ? 0.4 : 0.9 });
  // hohes, schmales Dreieck: die Anzeige skaliert bis 460 px Höhe – Zeichenfläche verbreitern (Dreieck mittig), damit es
  // nur gut halb so hoch wird wie breit und kein Leerraum darüber und darunter bleibt; Winkelangabe dann außen (s. o.)
  const wide = Math.round(f.height * 2 * 100) / 100;
  const shown = tallFig ? { ...f, width: wide, items: f.items.map((it) => shiftItem(it, Math.round(((wide - f.width) / 2) * 100) / 100, 0)) } : f;
  return keyLike(shown, old);
}
function sachFig0(c: ReturnType<typeof sachCase>, variant: "ok" | "angle-top" | "swap" = "ok", size = 8): Fig {
  const lab = { ...c.labels } as Record<string, string | undefined>;
  if (variant === "swap") { const t = lab.opp; lab.opp = lab.adj; lab.adj = t; }
  const angLabel = c.want === "ang" ? "α" : `${roundTo(c.ang, 1)}°`;
  // Ecke A: Winkel am Boden, B oben, C rechter Winkel; „angle-top“: Winkel an der falschen Ecke
  const fig = rtFig(sinD(c.ang), cosD(c.ang), { names: ["", "", ""], mirror: true, sides: { a: lab.opp, b: lab.adj, c: lab.hyp }, angle: { at: variant === "angle-top" ? "B" : "A", label: angLabel }, size });
  fig.items = fig.items.filter((it) => !(it.k === "text" && !it.text));
  // sehr spitzer Winkel (Rampe, 3–7°): im schmalen Winkelfeld ist kein Platz – Winkelangabe außen neben die Ecke
  const arc = fig.items.find((it): it is Extract<FigureItem, { k: "angle" }> => it.k === "angle" && !!it.label);
  if (arc && c.ang < 10) {
    const pts = fig.items.flatMap((it) => (it.k === "polygon" ? it.points : it.k === "segment" ? [it.from, it.to] : []));
    const cx = pts.reduce((sum, p) => sum + p[0], 0) / Math.max(1, pts.length);
    const side = arc.at[0] < cx ? -1 : 1;
    const label = arc.label!;
    arc.label = undefined;
    fig.items.push({ k: "text", at: [Math.round((arc.at[0] + side * (0.5 + label.length * 0.22)) * 100) / 100, arc.at[1]], text: label });
    return fit(fig.items, { margin: 1.4 });
  }
  return fig;
}

function sachaufgabe(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const kind = randInt(rng, 0, 1);
    if (kind === 0) {
      const H = randInt(rng, 25, 70), b1 = randInt(rng, 15, 35), b2 = retry(() => randInt(rng, 5, 25), (x) => x < b1 - 4);
      const e1 = H / tanD(b1), e2 = H / tanD(b2);
      return {
        context: "zwei-dreiecke: boote",
        steps: [hr(`Rechne zuerst die Entfernung des näheren Boots: ${H} m : tan(${b1}°) ≈ ${ur(e1, 2, "m")}. Die des ferneren Boots folgt genauso mit ${b2}°.`, st("Wie weit sind die beiden Boote voneinander entfernt? Runde auf Zehntel.", [
          text(`Von der Spitze eines ${u(H, "m")} hohen Leuchtturms sieht man zwei Boote in einer Linie mit dem Turm: das nähere unter dem Tiefenwinkel ${b1}°, das fernere unter ${b2}°.`),
          // sehr flache Winkel: Skizze überhöhen, bis die Beschriftungen Platz haben (Figuren-Prüfung wie im Selbsttest)
          [1, 1.5, 2, 2.5, 3, 4, 5].map((stretch) => sightFig(e2, H, { d: "", h: u(H, "m"), ang: `${b2}°`, ang2: `${b1}°`, s: "x", d2: e2 - e1, stretch }))
            .find((fg) => figureLint(fg).length === 0) ?? sightFig(e2, H, { d: "", h: u(H, "m"), ang: `${b2}°`, ang2: `${b1}°`, s: "x", d2: e2 - e1 }),
          text("x ≈ ", rnum(e2 - e1, 1, { unit: "m", wrong: [
            { v: H / tanD(b1 - b2), msg: "Die Winkel darf man nicht subtrahieren. Berechne die Entfernung jedes Boots zum Turm.", code: "trig.zwei-dreiecke" },
            { v: H * (tanD(b1) - tanD(b2)), msg: "Die Entfernung zum Turm ist die Ankathete: Entfernung = Höhe : tan.", code: "trig.umstellen" },
            near(roundTo(e2, 1) - roundTo(e1, 1)),
          ] })),
        ], `Der Tiefenwinkel ${b1}° von oben entspricht dem Höhenwinkel am näheren Boot. Wie weit ist es bei ${u(H, "m")} Turmhöhe entfernt?`,
        `e₁ = ${H} : tan(${b1}°) ≈ ${ur(e1, 2, "m")}, e₂ = ${H} : tan(${b2}°) ≈ ${ur(e2, 2, "m")}, x ≈ ${ur(e2 - e1, 1, "m")}`, [
          W("Näheres Boot", `tan(${b1}°) = ${H} : e₁ → e₁ = ${H} m : tan(${b1}°) ≈ ${ur(e1, 2, "m")}`),
          W("Ferneres Boot", `e₂ = ${H} m : tan(${b2}°) ≈ ${ur(e2, 2, "m")}`),
          W("Abstand", `x = e₂ − e₁ ≈ ${ur(e2 - e1, 1, "m")}`),
        ]))],
      };
    }
    const [d, up, down] = retry(() => [randInt(rng, 15, 45), randInt(rng, 10, 45), randInt(rng, 8, 35)] as const, ([dd, uu, ww]) => dd * (tanD(uu) + tanD(ww)) >= 25 && dd * (tanD(uu) + tanD(ww)) <= 90);
    const h = d * tanD(up) + d * tanD(down);
    const k = 10 / Math.max(d, h);
    const hw = d * tanD(down) * k, X = d * k, H = h * k;
    const W0: Pt = [0, -hw];
    const planFig = fit([
      { k: "segment", from: [-1, 0], to: [X + 1, 0], color: "muted" },
      { k: "segment", from: [0, 0], to: [0, -hw - 1] },
      { k: "segment", from: [X, 0], to: [X, -H], label: "h" },
      { k: "segment", from: W0, to: [X, -hw], dashed: true, label: u(d, "m") },
      { k: "segment", from: W0, to: [X, -H], dashed: true },
      { k: "segment", from: W0, to: [X, 0], dashed: true },
      { k: "angle", at: W0, a: [X, -hw], b: [X, -H], label: `${up}°` },
      { k: "angle", at: W0, a: [X, 0], b: [X, -hw], label: `${down}°` },
      { k: "point", at: W0 },
    ] as FigureItem[], { margin: 1.4 });
    return {
      context: "zwei-dreiecke: hochhaus",
      steps: [hr(`Berechne zuerst den Teil über dem Fenster: ${d} m · tan(${up}°) ≈ ${ur(d * tanD(up), 2, "m")}. Danach den Teil darunter mit tan(${down}°).`, st("Wie hoch ist das gegenüberliegende Gebäude? Runde auf Zehntel.", [
        text(`Aus einem Fenster sieht man die Dachkante eines Gebäudes auf der anderen Straßenseite unter dem Höhenwinkel ${up}° und seinen Fuß unter dem Tiefenwinkel ${down}°. Die Häuser stehen ${u(d, "m")} auseinander.`),
        planFig,
        text("Höhe ≈ ", rnum(h, 1, { unit: "m", wrong: [
          { v: d * tanD(up), msg: "Das ist nur der Teil über dem Fenster. Der Teil darunter fehlt.", code: "trig.zwei-dreiecke", tag: "Teil vergessen" },
          { v: d * tanD(up + down), msg: "Die Winkel darf man nicht addieren – rechne jedes Dreieck einzeln.", code: "trig.zwei-dreiecke" },
          near(roundTo(d * tanD(up), 1) + roundTo(d * tanD(down), 1)),
        ] })),
      ], `Die Blicklinie trifft die Straße nach ${u(d, "m")}. Welche Höhe über dem Fenster, welche darunter gehört zu welchem Dreieck?`,
      `${d} · tan(${up}°) + ${d} · tan(${down}°) ≈ ${ur(h, 1, "m")}`, [
        W("Oberer Teil", `h₁ = ${d} m · tan(${up}°) ≈ ${ur(d * tanD(up), 2, "m")}`),
        W("Unterer Teil", `h₂ = ${d} m · tan(${down}°) ≈ ${ur(d * tanD(down), 2, "m")}`),
        W("Höhe", `h = h₁ + h₂ ≈ ${ur(h, 1, "m")}`),
      ]))],
    };
  }
  const c = sachCase(rng);
  const res = c.want === "ang" ? c.ang : c.want === "opp" ? c.hyp * sinD(c.ang) : c.want === "adj" ? c.hyp * cosD(c.ang) : c.hyp;
  const gv = c.given === "hyp" ? c.hyp : c.given === "opp" ? c.hyp * sinD(c.ang) : c.hyp * cosD(c.ang);
  const isAng = c.want === "ang";
  const unit = isAng ? "°" : "m";
  const wrong: Wrong[] = isAng
    ? [{ v: 90 - c.ang, msg: "Das ist der Winkel oben an der Rutsche.", code: "trig.falsche-kathete" }, { v: atanD(gv / c.hyp), msg: "Die Rutsche ist die Hypotenuse – nimm den Sinus.", code: "trig.falsche-funktion" }, rad(Math.asin(gv / c.hyp))]
    : sideWrongs({ N: STD, i: 0, ang: c.ang, hyp: c.hyp, unit: "m", d: 1 }, c.given, c.want as Want);
  if (!isAng && c.given !== "hyp" && c.want !== "hyp") {
    // beide Katheten: Tangens
    wrong.length = 0;
    const t = tanD(c.ang);
    wrong.push({ v: c.given === "opp" ? gv * t : gv / t, msg: "Mal und geteilt vertauscht: Welche Seite liegt am Winkel an?", code: "trig.umstellen" }, { v: c.given === "opp" ? gv / sinD(c.ang) : gv / cosD(c.ang), msg: "Gesucht ist eine Kathete, keine Hypotenuse.", code: "trig.falsche-funktion" }, rad(c.given === "opp" ? gv / tanR(c.ang) : gv * tanR(c.ang)));
  }
  const gap = rnum(res, 1, { unit, wrong });
  const worked: WorkedLine[] = [
    W("Planfigur", `Rechtwinkliges Dreieck: ${c.given === "hyp" ? "Hypotenuse" : ROLE_DE[c.given]} gegeben, ${isAng ? "Winkel" : ROLE_DE[c.want as Want]} gesucht.`),
    ...(c.ctx === "tiefenwinkel" ? [W("Tiefenwinkel", `Der Tiefenwinkel oben am Turm ist so groß wie der Winkel am Boot (Wechselwinkel an der waagerechten Blicklinie und dem Boden).`)] : []),
    W("Rechnen", isAng ? `sin(α) = ${fmt(gv)} : ${fmt(c.hyp)} → α = sin⁻¹(${fix(gv / c.hyp, 4)}…) ≈ ${deg(res)}` : (() => {
      const ang = `${roundTo(c.ang, 1)}°`, g = u(gv, "m");
      const w = c.want as Want, gg = c.given;
      const rel = gg === "hyp" ? `${c.x} = ${g} · ${w === "opp" ? "sin" : "cos"}(${ang})` : w === "hyp" ? `${c.x} = ${g} : ${gg === "opp" ? "sin" : "cos"}(${ang})` : gg === "opp" ? `tan(${ang}) = ${g} : ${c.x}, also ${c.x} = ${g} : tan(${ang})` : `${c.x} = ${g} · tan(${ang})`;
      return `${rel} ≈ ${ur(res, 1, "m")}`;
    })()),
  ];
  const q = text(`${c.x} ≈ `, gap);
  if (level === 1) {
    return { context: "sach: " + c.ctx, steps: [hr(`In der Planfigur liegt der rechte Winkel zwischen Boden und Höhe. ${u(gv, "m")} ist ${c.given === "hyp" ? "die Hypotenuse" : ROLE_DE[c.given]}, gesucht ist ${isAng ? "der Winkel" : ROLE_DE[c.want as Want]}.`, st("Löse mit der Planfigur. Runde auf Zehntel.", [text(c.text), sachFigMain(c), q], `Mit ${u(gv, "m")} und ${roundTo(c.ang, 1)}°: Welche Seite liegt dem Winkel gegenüber, welche an?`, worked[1].text, worked))] };
  }
  const variants = shuffle(rng, ["ok", "angle-top", "swap"] as const);
  const cardNames = ["A", "B", "C"];
  const okIdx = variants.indexOf("ok");
  const swapOk = c.labels.adj === undefined || c.labels.opp === undefined;
  const choiceOf = (cards: Content[]): Content => ({ t: "choice", options: cardNames, answer: [okIdx], cards, mistakes: variants.flatMap((v, i) => (v === "ok" ? [] : [{ option: i, message: v === "angle-top" ? "In dieser Skizze sitzt der Winkel an der falschen Ecke." : "In dieser Skizze stehen die Längen an den falschen Seiten." }])) });
  // Bildkarten (240 px) mit frei gestellten Winkelangaben; zählt wie die frühere Fassung
  const choice = keyLike(choiceOf(variants.map((v) => sachFig(c, v, 240))), choiceOf(variants.map((v) => sachFig(c, v))));
  void swapOk;
  return {
    context: "sach: " + c.ctx,
    steps: [
      st("Welche Planfigur passt zur Situation?", [text(c.text), choice], `Vergleiche die drei Karten: An welcher Seite steht ${u(gv, "m")}, wo liegt der Winkel ${roundTo(c.ang, 1)}°?`, `Planfigur ${cardNames[okIdx]}`, [
        W("Situation", "Der rechte Winkel liegt zwischen Boden und Wand bzw. Höhe; der gegebene Winkel liegt am Boden."),
        W("Vergleich", `Nur in Planfigur ${cardNames[okIdx]} passen Winkel und Längen zusammen.`),
      ]),
      hr(`In der Planfigur liegt der rechte Winkel zwischen Boden und Höhe. ${u(gv, "m")} ist ${c.given === "hyp" ? "die Hypotenuse" : ROLE_DE[c.given]}, gesucht ist ${isAng ? "der Winkel" : ROLE_DE[c.want as Want]}.`, st("Berechne mit der Planfigur. Runde auf Zehntel.", [sachFigMain(c), q], `Mit ${u(gv, "m")} und ${roundTo(c.ang, 1)}°: Welche Seite liegt dem Winkel gegenüber, welche an?`, worked[1].text, worked)),
    ],
  };
}

// trig-fehler ------------------------------------------------------------------------------

const tx = (v: number) => fmt(v).replace(",", "{,}").replace("−", "-");

function fehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Aylin", "Noah", "Greta", "Mats"]);
  const N = rtNames(rng, level === 1);
  const i = pick(rng, [0, 1]);
  const G = N.G[i];
  const opp = N.s[i], adj = N.s[1 - i], hyp = N.s[2];
  // Richtig-Quote rund 40 %: dann ist die Rechnung fehlerfrei
  const ok = rng() < 0.4;
  let lines: string[], wrongLine = -1, correct: number, why: string, fixText: string, target: string, badRes: number;
  let isAngle = false;
  let labels: { opp?: string; adj?: string; hyp?: string }, angLabel: string;
  let corrTex = "";
  const corrSlots: (NumberGap | SelectGap)[] = [];
  const ang = level === 3 ? retry(() => acute(rng, 22, 68), (x) => Math.abs(Math.sin(x) - sinD(x)) > 0.25 && Math.sin(x) > -0.9) : acute(rng, 22, 68);
  const res = (v: number, unit = "\\,\\text{cm}") => `\\approx ${tx(roundTo(v, 1))}${unit}`;
  if (level === 1) {
    const c = d1(rng, 5, 14);
    const wantAdj = chance(rng, 0.5);
    target = wantAdj ? adj : opp;
    const rightFn = wantAdj ? "cos" : "sin", wrongFn = wantAdj ? "sin" : "cos";
    correct = c * (wantAdj ? cosD(ang) : sinD(ang));
    const errAt = ok ? -1 : pick(rng, [0, 1]);
    const role = (errAt === 0 ? !wantAdj : wantAdj) ? "Ankathete" : "Gegenkathete";
    const fn = errAt >= 0 ? wrongFn : rightFn;
    badRes = c * (fn === "sin" ? sinD(ang) : cosD(ang));
    lines = [`${target} \\text{ ist die ${role} von } ${G}`, `\\${fn}(${G}) = \\frac{${target}}{${hyp}}`, `${target} = ${hyp} \\cdot \\${fn}(${G})`, `${target} = ${tx(c)} \\cdot \\${fn}(${ang}^\\circ) ${res(badRes)}`];
    wrongLine = errAt;
    labels = { hyp: u(c, "cm"), [wantAdj ? "adj" : "opp"]: target };
    angLabel = `${G} = ${ang}°`;
    why = errAt === 0 ? `${target} ${wantAdj ? "liegt am Winkel an – das ist die Ankathete" : "liegt dem Winkel gegenüber – das ist die Gegenkathete"}.` : `Zu ${wantAdj ? "Ankathete" : "Gegenkathete"} und Hypotenuse gehört ${wantAdj ? "der Kosinus" : "der Sinus"}.`;
    fixText = `${target} = ${fmt(c)} cm · ${rightFn}(${ang}°) ≈ ${ur(correct, 1, "cm")}`;
    if (!ok) {
      const roleCorrect = wantAdj ? "Ankathete" : "Gegenkathete";
      const wrongRole = wantAdj ? "Gegenkathete" : "Ankathete";
      const wrongFn = rightFn === "sin" ? "cos" : "sin";
      const fnGap = sgap(["sin", "cos"], rightFn, {
        [wrongFn]: `${target} ist die ${roleCorrect}. Zu ${roleCorrect} und Hypotenuse gehört ${rightFn === "sin" ? "der Sinus" : "der Kosinus"}.`,
      }, { [wrongFn]: { why: rightFn === "sin" ? "sin = Gegenkathete : Hypotenuse." : "cos = Ankathete : Hypotenuse.", code: "trig.falsche-kathete" } });
      const resGap = rnum(correct, 1, { unit: "cm", wrong: [{ v: badRes, msg: "Das ist das Ergebnis mit dem falschen Verhältnis – rechne mit dem korrigierten Ansatz.", code: "trig.fehler-uebernommen" }] });
      if (wrongLine === 0) {
        const roleGap = sgap(["Ankathete", "Gegenkathete"], roleCorrect, {
          [wrongRole]: `${target} ${wantAdj ? "bildet mit der Hypotenuse den Winkel" : "liegt dem Winkel gegenüber"} – prüfe die Rolle.`,
        }, { [wrongRole]: { why: wantAdj ? "Die Ankathete ist der Schenkel des Winkels." : "Die Gegenkathete liegt dem Winkel gegenüber.", code: "trig.rolle" } });
        corrSlots.push(roleGap, fnGap, resGap);
        corrTex = `\\begin{array}{ll}\\lbl{(1)} & ${target} \\text{ ist die } \\slot{0}\\text{ von } ${G} \\\\ \\lbl{(2)} & \\slot{1}(${G}) = \\frac{${target}}{${hyp}} \\\\ \\lbl{(3)} & ${target} = ${hyp} \\cdot \\${rightFn}(${G}) \\\\ \\lbl{(4)} & ${target} = ${tx(c)}\\,\\text{cm} \\cdot \\${rightFn}(${ang}^\\circ) \\approx \\slot{2}\\end{array}`;
      } else {
        corrSlots.push(fnGap, resGap);
        corrTex = `\\begin{array}{ll}\\lbl{(1)} & ${target} \\text{ ist die } ${roleCorrect}\\text{ von } ${G} \\\\ \\lbl{(2)} & \\slot{0}(${G}) = \\frac{${target}}{${hyp}} \\\\ \\lbl{(4)} & ${target} = ${tx(c)}\\,\\text{cm} \\cdot \\${rightFn}(${ang}^\\circ) \\approx \\slot{1}\\end{array}`;
      }
    }
  } else if (level === 2) {
    const a = d1(rng, 3, 10);
    target = hyp;
    correct = a / sinD(ang);
    const errAt = ok ? -1 : pick(rng, [1, 2]);
    badRes = errAt >= 0 ? a * sinD(ang) : correct;
    lines = [`${opp} \\text{ ist die Gegenkathete, } ${hyp} \\text{ die Hypotenuse}`, errAt === 1 ? `\\sin(${G}) = \\frac{${hyp}}{${opp}}` : `\\sin(${G}) = \\frac{${opp}}{${hyp}}`, errAt >= 0 ? `${hyp} = ${opp} \\cdot \\sin(${G})` : `${hyp} = ${opp} : \\sin(${G})`, `${hyp} = ${tx(a)} ${errAt >= 0 ? "\\cdot" : ":"} \\sin(${ang}^\\circ) ${res(badRes)}`];
    wrongLine = errAt;
    labels = { opp: u(a, "cm"), hyp };
    angLabel = `${G} = ${ang}°`;
    why = errAt === 1 ? "Beim Sinus steht die Hypotenuse im Nenner – hier ist der Bruch umgedreht (Kehrwert)." : `Aus sin(${G}) = ${opp} : ${hyp} folgt ${hyp} = ${opp} : sin(${G}) – geteilt, nicht mal.`;
    fixText = `${hyp} = ${fmt(a)} cm : sin(${ang}°) ≈ ${ur(correct, 1, "cm")}`;
    if (!ok) {
      const opGap = sgap(["·", ":"], ":", {
        "·": `Die Hypotenuse ist die längste Seite: Aus sin(${G}) = ${opp} : ${hyp} folgt ${hyp} = ${opp} : sin(${G}) (geteilt, nicht mal).`,
      }, { "·": { why: `Aus sin(${G}) = ${opp} : ${hyp} folgt ${hyp} = ${opp} : sin(${G}).`, code: "trig.umstellen" } });
      const resGap = rnum(correct, 1, { unit: "cm", wrong: [{ v: badRes, msg: `Das ist das Ergebnis mit „mal“ – teile stattdessen durch sin(${ang}°).`, code: "trig.fehler-uebernommen" }] });
      if (wrongLine === 1) {
        const numGap = sgap([opp, hyp], opp, { [hyp]: `Im Zähler steht die Gegenkathete von ${G} – das ist ${opp}.` }, { [hyp]: { why: `sin(${G}) = Gegenkathete : Hypotenuse.`, code: "trig.umstellen" } });
        const denGap = sgap([opp, hyp], hyp, { [opp]: `Im Nenner steht die Hypotenuse – das ist ${hyp}.` }, { [opp]: { why: `sin(${G}) = Gegenkathete : Hypotenuse.`, code: "trig.umstellen" } });
        corrSlots.push(numGap, denGap, opGap, resGap);
        corrTex = `\\begin{array}{ll}\\lbl{(2)} & \\sin(${G}) = \\frac{\\slot{0}}{\\slot{1}} \\\\ \\lbl{(3)} & ${hyp} = ${opp} \\slot{2} \\sin(${G}) \\\\ \\lbl{(4)} & ${hyp} = ${tx(a)}\\,\\text{cm} : \\sin(${ang}^\\circ) \\approx \\slot{3}\\end{array}`;
      } else {
        corrSlots.push(opGap, resGap);
        corrTex = `\\begin{array}{ll}\\lbl{(1)} & ${opp} \\text{ ist die Gegenkathete, } ${hyp} \\text{ die Hypotenuse} \\\\ \\lbl{(2)} & \\sin(${G}) = \\frac{${opp}}{${hyp}} \\\\ \\lbl{(3)} & ${hyp} = ${opp} \\slot{0} \\sin(${G}) \\\\ \\lbl{(4)} & ${hyp} = ${tx(a)}\\,\\text{cm} : \\sin(${ang}^\\circ) \\approx \\slot{1}\\end{array}`;
      }
    }
  } else {
    const kind = ok ? pick(rng, ["side", "angle"]) : pick(rng, ["side", "angle", "ratio"]);
    if (kind === "side") {
      const c = d1(rng, 5, 14);
      target = opp;
      correct = c * sinD(ang);
      badRes = ok ? correct : c * Math.sin(ang);
      lines = [`${opp} \\text{ ist die Gegenkathete, } ${hyp} \\text{ die Hypotenuse}`, `\\sin(${G}) = \\frac{${opp}}{${hyp}}`, `${opp} = ${hyp} \\cdot \\sin(${G})`, `${opp} = ${tx(c)} \\cdot \\sin(${ang}^\\circ) ${res(badRes)}`];
      labels = { hyp: u(c, "cm"), opp };
      angLabel = `${G} = ${ang}°`;
      why = badRes < 0 ? "Eine Länge kann nicht negativ sein – der Taschenrechner stand auf RAD statt DEG." : `Das Ergebnis passt nicht zu ${ang}° (sin(${ang}°) ≈ ${fix(sinD(ang), 2)}) – der Taschenrechner stand auf RAD statt DEG.`;
      fixText = `${opp} = ${fmt(c)} cm · sin(${ang}°) ≈ ${ur(correct, 1, "cm")} (Modus DEG)`;
      wrongLine = ok ? -1 : 3;
      if (!ok) {
        corrSlots.push(rnum(correct, 1, { unit: "cm", wrong: [rad(badRes)] }), sgap(["(DEG)", "(RAD)"], "(DEG)", { "(RAD)": RAD_MSG }, { "(RAD)": { why: RAD_WHY, code: "trig.rad" } }));
        corrTex = `\\begin{array}{ll}\\lbl{(4)} & ${opp} = ${tx(c)}\\,\\text{cm} \\cdot \\sin(${ang}^\\circ) \\approx \\slot{0}\\qquad \\text{Modus: }\\;\\slot{1}\\end{array}`;
      }
    } else {
      const a = d1(rng, 1.5, 6), c = retry(() => d1(rng, 4, 12), (x) => a / x > 0.25 && a / x < 0.9);
      isAngle = true;
      target = G;
      correct = asinD(a / c);
      badRes = Math.asin(a / c);
      labels = { opp: u(a, "cm"), hyp: u(c, "cm") };
      angLabel = G;
      if (kind === "ratio") {
        lines = [`${opp} \\text{ ist die Gegenkathete, } ${hyp} \\text{ die Hypotenuse}`, `\\sin(${G}) = \\frac{${tx(c)}}{${tx(a)}} \\approx ${tx(roundTo(c / a, 2))}`, `${G} = \\sin^{-1}(${tx(roundTo(c / a, 2))})`, `\\text{Der Taschenrechner meldet einen Fehler – das Dreieck gibt es nicht.}`];
        wrongLine = 1;
        why = "Der Bruch ist umgedreht: sin = Gegenkathete : Hypotenuse. Ein Sinus über 1 ist unmöglich – das hätte auffallen müssen.";
      } else {
        const shown = ok ? correct : badRes;
        lines = [`${opp} \\text{ ist die Gegenkathete, } ${hyp} \\text{ die Hypotenuse}`, `\\sin(${G}) = \\frac{${tx(a)}}{${tx(c)}}`, `${G} = \\sin^{-1}\\left(\\frac{${tx(a)}}{${tx(c)}}\\right)`, `${G} ${res(shown, "^\\circ")}`];
        wrongLine = ok ? -1 : 3;
        why = `Ein Winkel von ${fix(badRes, 1)}° ist viel zu klein für dieses Dreieck – der Taschenrechner stand auf RAD.`;
      }
      fixText = `${G} = sin⁻¹(${fmt(a)} : ${fmt(c)}) ≈ ${deg(correct)} (Modus DEG)`;
      if (!ok) {
        if (kind === "ratio") {
          const numGap = sgap([opp, hyp], opp, { [hyp]: `Im Zähler steht die Gegenkathete von ${G} – das ist ${opp}.` }, { [hyp]: { why: `sin(${G}) = Gegenkathete : Hypotenuse.`, code: "trig.umstellen" } });
          const denGap = sgap([opp, hyp], hyp, { [opp]: `Im Nenner steht die Hypotenuse – das ist ${hyp}.` }, { [opp]: { why: `sin(${G}) = Gegenkathete : Hypotenuse.`, code: "trig.umstellen" } });
          corrSlots.push(numGap, denGap, rnum(correct, 1));
          corrTex = `\\begin{array}{ll}\\lbl{(2)} & \\sin(${G}) = \\frac{\\slot{0}}{\\slot{1}} \\\\ \\lbl{(3)} & ${G} = \\sin^{-1}\\left(\\frac{${opp}}{${hyp}}\\right) \\approx \\slot{2}^\\circ\\end{array}`;
        } else {
          corrSlots.push(rnum(correct, 1, { wrong: [rad(badRes)] }), sgap(["(DEG)", "(RAD)"], "(DEG)", { "(RAD)": RAD_MSG }, { "(RAD)": { why: RAD_WHY, code: "trig.rad" } }));
          corrTex = `\\begin{array}{ll}\\lbl{(4)} & ${G} \\approx \\slot{0}^\\circ\\qquad \\text{Modus: }\\;\\slot{1}\\end{array}`;
        }
      }
    }
  }
  const fig = rtFig(i === 0 ? sinD(ang) : cosD(ang), i === 0 ? cosD(ang) : sinD(ang), {
    names: N.P, mirror: chance(rng, 0.5), rotate: level === 1 ? 0 : turn(rng), size: 7,
    sides: { a: i === 0 ? labels.opp : labels.adj, b: i === 0 ? labels.adj : labels.opp, c: labels.hyp }, angle: { at: i === 0 ? "A" : "B", label: angLabel },
  });
  const NONE = "Kein Fehler – die Rechnung stimmt.";
  const opts = ["Zeile (1)", "Zeile (2)", "Zeile (3)", "Zeile (4)", NONE];
  const answer = wrongLine < 0 ? 4 : wrongLine;
  const chain: Content = { t: "math", tex: `\\begin{array}{ll}${lines.map((l, k) => `\\lbl{(${k + 1})} & ${l}`).join(" \\\\ ")}\\end{array}`, align: "left" };
  const pickNode: Content = { t: "choice", options: opts, answer: [answer], mistakes: opts.flatMap((_, k) => (k === answer ? [] : [{
    option: k,
    message: k === 4 ? "Prüfe jede Zeile genau: Rollen, Bruch, Umstellen – und ob das Ergebnis zur Figur passt."
      : wrongLine < 0 ? "Diese Zeile stimmt. Prüfe, ob überhaupt ein Fehler in der Rechnung steckt."
      : k < wrongLine ? "Diese Zeile stimmt. Der erste Fehler kommt später." : "Hier wird ein Fehler nur weitergetragen – der erste Fehler steckt weiter oben.",
  }])) };
  const given = level === 3 && isAngle ? `Rechter Winkel bei ${N.P[2]}. Gesucht: ${G}.` : `Rechter Winkel bei ${N.P[2]}. Gesucht: ${target}.`;
  const step1 = st(`${name} hat gerechnet. Steckt ein Fehler in der Rechnung? Wähle die Zeile mit dem ersten Fehler.`, [fig, text(given), chain, pickNode],
    isAngle ? `Prüfe zuerst Zeile (1): Welche Seite liegt ${G} gegenüber, welche ist die Hypotenuse? Stimmt das, geh Zeile für Zeile weiter.` : `Prüfe zuerst, ob die Rollen in Zeile (1) zum Dreieck mit ${ang}° passen. Stimmt das, geh Zeile für Zeile weiter.`, wrongLine < 0 ? "Alle Zeilen stimmen." : why, [
      W("Prüfen", wrongLine < 0 ? "Rollen, Seitenverhältnis, Umstellen und Ergebnis passen zusammen." : `Zeile (${wrongLine + 1}): ${why}`),
      W("Folge", wrongLine < 0 ? `Das Ergebnis ist richtig: ${fixText.replace(" (Modus DEG)", "")}.` : wrongLine < 3 ? "Die folgenden Zeilen rechnen mit dem Fehler weiter." : "Die Ansätze davor stimmen."),
    ]);
  const step2: Step = {
    ...st(`Korrigiere genau die fehlerhafte Zeile (Zeile (${wrongLine + 1})). Runde auf ${isAngle ? "Zehntelgrad" : "Zehntel"}.`, [fig, text(given), ...(corrTex ? [M(corrTex, corrSlots)] : [])],
      `Nimm die Rollen aus dem Dreieck${isAngle ? "" : ` zu ${ang}°`}: Welche Seite gehört zu welcher Funktion, und wird mal oder geteilt?`, fixText, [
        W("Fehler", `Zeile (${wrongLine + 1}): ${why}`),
        W("Korrektur", fixText),
      ]),
    hintRetry: isAngle ? `Setze im Bruch die Gegenkathete ${opp} und die Hypotenuse ${hyp} ein. Rechne dann sin⁻¹ und prüfe den Modus DEG.` : `Setze in Zeile (1) die Rolle von ${target} bezüglich ${G} ein. Rechne danach die Zeile mit ${ang}° neu.`,
    showIf: { step: 0, equals: [0, 1, 2, 3] },
  };
  // fehlerfreie Rechnung: kein Korrekturschritt (sonst nur Abschreiben)
  return { steps: wrongLine < 0 ? [step1] : [step1, step2] };
}

// ===========================================================================
// 5.4 Sinussatz

/** allgemeines Dreieck: Winkel (ganzzahlig) und Seiten, Seite c mit einer Nachkommastelle */
interface Tri { N: Names; A: [number, number, number]; S: [number, number, number] }
function newTri(rng: Rng, opts: { obtuse?: boolean; std?: boolean } = {}): Tri {
  const N = opts.std === false ? names(pick(rng, OTHER_SETS)) : STD;
  const A = retry(() => {
    const a = randInt(rng, 25, 85), b = randInt(rng, 25, 85);
    return [a, b, 180 - a - b] as [number, number, number];
  }, (t) => t[2] >= 25 && (opts.obtuse ? Math.max(...t) > 95 : Math.max(...t) < 90) && new Set(t).size === 3);
  const c = d1(rng, 4, 14);
  return { N, A, S: triSides(A[0], A[1], c) };
}
const figOf = (rng: Rng, t: Tri, sides: (string | null)[], angles: (string | null)[], rotate = true) =>
  triFig({ alpha: t.A[0], beta: t.A[1], names: t.N.P, sides, angles, rotate: rotate ? pick(rng, [0, 0, 15, 345, 30, 330]) : 0, mirror: chance(rng, 0.4) });

// sinussatz-aufstellen --------------------------------------------------------------

function sinussatzAufstellen(level: Level, rng: Rng): Draft {
  const t = newTri(rng, { std: level === 1 });
  const { s, G } = t.N;
  const [k, j] = sample(rng, [0, 1, 2], 2); // k = gesucht (Seite), j = bekanntes Paar
  const wantAngle = level === 3 && chance(rng, 0.4);
  const sideOpts = [...s], angOpts = [...G];
  const pairMsg = (side: number) => `Zur Seite ${s[side]} gehört der gegenüberliegende Winkel ${G[side]}.`;
  const sg = (want: number) => sgap(sideOpts, s[want], Object.fromEntries(sideOpts.filter((o) => o !== s[want]).map((o) => [o, `Zu ${G[want]} gehört die gegenüberliegende Seite ${s[want]}.`])), Object.fromEntries(sideOpts.map((o) => [o, { why: "Im Sinussatz steht jede Seite zusammen mit dem Winkel, der ihr gegenüberliegt.", code: "sinussatz.paar" }])));
  const ag = (want: number) => sgap(angOpts, G[want], Object.fromEntries(angOpts.filter((o) => o !== G[want]).map((o) => [o, pairMsg(want)])), Object.fromEntries(angOpts.map((o) => [o, { why: "Im Sinussatz steht jede Seite zusammen mit dem Winkel, der ihr gegenüberliegt.", code: "sinussatz.paar" }])));
  const sides = [0, 1, 2].map((q) => (q === j ? u(t.S[q], "cm", 1) : q === k && !wantAngle ? s[q] : null));
  const angles = [0, 1, 2].map((q) => (q === j ? `${t.A[q]}°` : q === k ? (wantAngle ? G[q] : `${t.A[q]}°`) : null));
  if (wantAngle) sides[k] = u(t.S[k], "cm", 1);
  const fig = figOf(rng, t, sides, angles, level > 1);
  let math: Content, instr: string, expl: string;
  if (level < 3) {
    math = M(`\\frac{${s[k]}}{\\sin(\\slot{0})} = \\frac{\\slot{1}}{\\sin(\\slot{2})}`, [ag(k), sg(j), ag(j)]);
    instr = `Stelle den Sinussatz mit der gesuchten Seite ${s[k]} und den gegebenen Größen auf.`;
    expl = `${s[k]} : sin(${G[k]}) = ${s[j]} : sin(${G[j]})`;
  } else if (!wantAngle) {
    math = M(`${s[k]} = \\frac{\\slot{0} \\cdot \\sin(\\slot{1})}{\\sin(\\slot{2})}`, [sg(j), ag(k), ag(j)]);
    instr = `Stelle den Sinussatz auf und löse nach ${s[k]} auf.`;
    expl = `${s[k]} = ${s[j]} · sin(${G[k]}) : sin(${G[j]})`;
  } else {
    math = M(`\\sin(${G[k]}) = \\frac{\\slot{0} \\cdot \\sin(\\slot{1})}{\\slot{2}}`, [sg(k), ag(j), sg(j)]);
    instr = `Stelle den Sinussatz auf und löse nach ${F(`sin(${G[k]})`)} auf.`;
    expl = `sin(${G[k]}) = ${s[k]} · sin(${G[j]}) : ${s[j]}`;
  }
  return {
    steps: [hr(`Die Seite ${s[j]} = ${u(t.S[j], "cm", 1)} und der Winkel ${G[j]} = ${t.A[j]}° bilden ein vollständiges Paar. Setze beide an dieselbe Stelle im Sinussatz.`, st(instr, [fig, math], `Zur Seite ${s[j]} = ${u(t.S[j], "cm", 1)} gehört der Winkel ${G[j]}. ${wantAngle ? `Welche Seite liegt dem Winkel ${G[k]} gegenüber?` : `Welcher Winkel liegt der Seite ${s[k]} gegenüber?`}`, expl, [
      W("Paare", `Gegeben: ${s[j]} und ${G[j]} – ein vollständiges Paar. Zum Gesuchten gehört ${wantAngle ? `die Seite ${s[k]}` : `der Winkel ${G[k]}`}.`),
      W("Gleichung", expl),
    ]))],
  };
}

// sinussatz-seite -----------------------------------------------------------------------

function sinussatzSeite(level: Level, rng: Rng): Draft {
  const t = newTri(rng, { obtuse: chance(rng, 0.3), std: chance(rng, 0.7) });
  const { s, G } = t.N;
  const [j, k] = sample(rng, [0, 1, 2], 2); // j: gegebene Seite (mit Gegenwinkel), k: zweiter gegebener Winkel
  const m = 3 - j - k;
  const given = roundTo(t.S[j], 1);
  const side = (q: number, from = t.A[j]) => (given * sinD(t.A[q])) / sinD(from);
  const wr = (q: number): Wrong[] => [
    { v: (given * sinD(t.A[j])) / sinD(t.A[q]), msg: "Bruch umgedreht? Die gesuchte Seite steht beim Sinus ihres Gegenwinkels.", code: "sinussatz.kehrwert", tag: "Kehrwert" },
    { v: given * sinD(t.A[q]), msg: `Das Teilen durch sin(${G[j]}) fehlt.`, code: "sinussatz.umstellen" },
    rad((given * Math.sin(t.A[q])) / Math.sin(t.A[j])),
  ];
  if (level === 1) {
    const fig = figOf(rng, t, [0, 1, 2].map((q) => (q === j ? u(given, "cm", 1) : q === k ? s[q] : null)), [0, 1, 2].map((q) => (q === j || q === k ? `${t.A[q]}°` : null)));
    return {
      steps: [hr(`Zur Seite ${s[j]} = ${u(given, "cm", 1)} gehört der Winkel ${t.A[j]}°, das ist das bekannte Paar. Nutze dann den Winkel ${t.A[k]}°, der ${s[k]} gegenüberliegt.`, st(`Berechne ${s[k]} mit dem Sinussatz. Runde auf Zehntel.`, [fig, text(`${s[k]} ≈ `, rnum(side(k), 1, { unit: "cm", wrong: wr(k) }))],
        `Die Seite ${s[j]} = ${u(given, "cm", 1)} und der Winkel ${t.A[j]}° bilden ein Paar. Welcher Winkel liegt ${s[k]} gegenüber?`, `${s[k]} = ${fmt(given)} · sin(${t.A[k]}°) : sin(${t.A[j]}°) ≈ ${ur(side(k), 1, "cm")}`, [
          W("Sinussatz", `${s[k]} : sin(${G[k]}) = ${s[j]} : sin(${G[j]})`),
          W("Umstellen und rechnen", `${s[k]} = ${fmt(given)} cm · sin(${t.A[k]}°) : sin(${t.A[j]}°) ≈ ${ur(side(k), 1, "cm")}`),
        ]))],
    };
  }
  // gegeben: Seite j und die Winkel an ihren Enden? Hier: Seite j, Winkel k und m (Gegenwinkel von j fehlt)
  const fig = figOf(rng, t, [0, 1, 2].map((q) => (q === j ? u(given, "cm", 1) : level === 2 && q === k ? s[q] : level === 3 && q !== j ? s[q] : null)), [0, 1, 2].map((q) => (q === j ? G[q] : `${t.A[q]}°`)));
  const third = t.A[j];
  const angGap = xnum(third, { unit: "°", wrong: [{ v: 360 - t.A[k] - t.A[m], msg: "Die Winkelsumme im Dreieck ist 180°.", code: "winkelsumme" }, { v: 90 - t.A[k] - t.A[m], msg: "Die Winkelsumme im Dreieck ist 180°.", code: "winkelsumme" }] });
  const content: Content[] = [fig, text(`${G[j]} = `, angGap), text(`${s[k]} ≈ `, rnum(side(k), 1, { unit: "cm", wrong: wr(k) }))];
  const worked: WorkedLine[] = [
    W("Dritter Winkel", `${G[j]} = 180° − ${t.A[k]}° − ${t.A[m]}° = ${third}°`),
    W("Sinussatz", `${s[k]} = ${fmt(given)} cm · sin(${t.A[k]}°) : sin(${third}°) ≈ ${ur(side(k), 1, "cm")}`),
  ];
  if (level === 3) {
    content.push(text(`${s[m]} ≈ `, rnum(side(m), 1, { unit: "cm", wrong: wr(m) })));
    worked.push(W("Dritte Seite", `${s[m]} = ${fmt(given)} cm · sin(${t.A[m]}°) : sin(${third}°) ≈ ${ur(side(m), 1, "cm")}`));
  }
  const steps: Step[] = [hr(`Ziehe ${t.A[k]}° und ${t.A[m]}° von 180° ab; das ergibt den Gegenwinkel zu ${s[j]}.`, st(level === 2 ? `Berechne ${G[j]} und die Seite ${s[k]}. Runde auf Zehntel.` : `Berechne alle fehlenden Stücke. Runde auf Zehntel.`, content,
    `Zur Seite ${s[j]} = ${u(given, "cm", 1)} fehlt der Gegenwinkel. Wie bekommst du ihn aus ${t.A[k]}° und ${t.A[m]}°?`, worked.map((w) => w.text.replace(/\.$/, "")).join("; "), worked))];
  if (level === 2) {
    steps.push(st(`Warum berechnest du zuerst ${G[j]}?`, [
      choiceWith(rng, `Der Sinussatz braucht ein vollständiges Paar aus Seite und Gegenwinkel – zur Seite ${s[j]} fehlt der Gegenwinkel ${G[j]}.`, [
        { option: `Weil ${G[j]} der größte Winkel ist.`, message: `Das muss nicht sein – ${G[j]} ist der fehlende Gegenwinkel zur gegebenen Seite ${s[j]}.` },
        { option: "Weil der Taschenrechner auf DEG stehen muss.", message: "Der Modus ist wichtig, aber nicht der Grund für die Reihenfolge." },
      ]),
    ], `Bei ${s[j]} = ${u(given, "cm", 1)} fehlt der Gegenwinkel. Welches Paar brauchst du für den Sinussatz?`, `Erst ${G[j]} über die Winkelsumme bestimmen, dann ${s[k]} mit dem Paar ${s[j]} und ${G[j]} berechnen.`, [
      W("Sinussatz", "Jede Seite steht beim Sinus ihres Gegenwinkels."),
      W("Reihenfolge", `Zu ${s[j]} fehlt der Gegenwinkel – den liefert die Winkelsumme.`),
    ]));
  }
  return { steps };
}

// sinussatz-winkel ------------------------------------------------------------------------

function sinussatzWinkel(level: Level, rng: Rng): Draft {
  const N = chance(rng, 0.7) ? STD : names(pick(rng, OTHER_SETS));
  const { s, G } = N;
  if (level < 3) {
    // Seite j > Seite k, Gegenwinkel von j gegeben
    const t = retry(() => newTri(rng, { obtuse: chance(rng, 0.3) }), (x) => Math.max(...x.A) - Math.min(...x.A) > 12);
    const order = [0, 1, 2].sort((p, q) => t.A[q] - t.A[p]);
    const j = order[0], k = pick(rng, [order[1], order[2]]), m = 3 - j - k;
    const sj = roundTo(t.S[j], 1), sk = roundTo(t.S[k], 1);
    const bet = asinD((sk * sinD(t.A[j])) / sj);
    const fig = figOf(rng, { ...t, N }, [0, 1, 2].map((q) => (q === j ? u(sj, "cm") : q === k ? u(sk, "cm") : level === 2 ? s[q] : null)), [0, 1, 2].map((q) => (q === j ? `${t.A[j]}°` : q === k ? G[q] : level === 2 ? G[q] : null)));
    const wrong: Wrong[] = [
      { v: (sk * t.A[j]) / sj, msg: "Der Sinussatz gilt für die Sinuswerte, nicht für die Winkel selbst.", code: "sinussatz.ohne-sin" },
      { v: 180 - bet, msg: "Hier ist nur der spitze Winkel möglich: Der größeren Seite liegt der größere Winkel gegenüber.", code: "sinussatz.stumpf" },
      rad(Math.asin((sk * Math.sin(t.A[j])) / sj)),
    ];
    const content: Content[] = [fig, text(`${G[k]} ≈ `, rnum(bet, 1, { unit: "°", wrong }))];
    const worked: WorkedLine[] = [
      W("Sinussatz", `sin(${G[k]}) = ${fmt(sk)} · sin(${t.A[j]}°) : ${fmt(sj)} ≈ ${fix((sk * sinD(t.A[j])) / sj, 4)}`),
      W("Winkel", `${G[k]} ≈ ${deg(bet)} (nur spitz möglich, weil ${s[k]} < ${s[j]})`),
    ];
    if (level === 2) {
      const gm = 180 - t.A[j] - bet;
      const sm = (sj * sinD(gm)) / sinD(t.A[j]);
      content.push(text(`${G[m]} ≈ `, rnum(gm, 1, { unit: "°", wrong: [{ v: 180 - gm, msg: "Die Winkelsumme im Dreieck ist 180°: Ziehe beide Winkel ab.", code: "winkelsumme" }] })), text(`${s[m]} ≈ `, rnum(sm, 1, { unit: "cm", wrong: [near((sj * sinD(roundTo(gm, 1))) / sinD(t.A[j])), { v: (sj * sinD(t.A[j])) / sinD(gm), msg: "Bruch umgedreht? Die gesuchte Seite steht beim Sinus ihres Gegenwinkels.", code: "sinussatz.kehrwert" }] })));
      worked.push(W("Dritter Winkel", `${G[m]} = 180° − ${t.A[j]}° − ${deg(bet)} ≈ ${deg(gm)}`), W("Dritte Seite", `${s[m]} = ${fmt(sj)} · sin(${G[m]}) : sin(${t.A[j]}°) ≈ ${ur(sm, 1, "cm")}`));
    }
    const retryTxt = `Zur Seite ${s[j]} = ${u(sj, "cm")} kennst du den Gegenwinkel ${t.A[j]}°. Setze dieses Paar mit ${s[k]} = ${u(sk, "cm")} in den Sinussatz ein.`;
    return {
      steps: [hr(retryTxt, st(level === 1 ? `Berechne ${G[k]} mit dem Sinussatz. Runde auf Zehntelgrad.` : "Berechne alle fehlenden Stücke. Runde auf Zehntel.", content,
        `Zur Seite ${s[j]} = ${u(sj, "cm")} kennst du den Gegenwinkel ${t.A[j]}°. Welche Seite gehört zu ${G[k]}?`, worked.map((w) => w.text.replace(/\.$/, "")).join("; "), worked))],
    };
  }
  // Stufe 3: Gegenwinkel der kleineren Seite gegeben – zwei, eine oder keine Lösung
  const kind = pick(rng, ["zwei", "zwei", "keine", "eine"]);
  const al = acute(rng, 25, 65);
  const b = d1(rng, 6, 14);
  const hgt = b * sinD(al);
  const a = kind === "zwei" ? retry(() => d1(rng, hgt + 0.3, b - 0.3), (x) => x > hgt + 0.2 && x < b - 0.2) : kind === "keine" ? retry(() => d1(rng, 2, hgt - 0.2), (x) => x < hgt - 0.15 && x > 1) : d1(rng, b + 0.5, b + 5);
  const sinB = (b * sinD(al)) / a;
  const answer = (sinB > 1 ? [] : kind === "eine" ? [asinD(sinB)] : [asinD(sinB), 180 - asinD(sinB)]).map((x) => roundTo(x, 9));
  const node: Content = sinB <= 1 && kind === "eine"
    ? { t: "solset", answer, round: 1, decimal: true, allLabel: false, mistakes: [{ value: roundTo(180 - asinD(sinB), 1), message: `Mit ${G[1]} = ${deg(180 - asinD(sinB))} wäre die Winkelsumme über 180°.` }] }
    : { t: "solset", answer, round: 1, decimal: true, allLabel: false };
  const fig = triFig({ alpha: al, beta: answer.length ? answer[0] : 60, names: N.P, sides: [u(a, "cm"), u(b, "cm"), null], angles: [`${al}°`, G[1], null], size: 9 });
  const retryTxt = `Rechne zuerst ${fmt(b)} · sin(${al}°) : ${fmt(a)} ≈ ${fix(sinB, 4)}. Ist der Wert größer als 1, gibt es kein Dreieck.`;
  return {
    steps: [hr(retryTxt, st(`Gegeben sind ${s[0]} = ${u(a, "cm")}, ${s[1]} = ${u(b, "cm")} und ${G[0]} = ${al}°. Gib alle möglichen Winkel ${G[1]} an (auf Zehntelgrad) oder die leere Menge.`, [
      fig, text("(Skizze nicht maßstäblich)"), node,
    ], `Mit ${s[0]} = ${u(a, "cm")} und ${G[0]} = ${al}°: Wann liefert der Sinussatz keinen, wann zwei Winkel für ${G[1]}?`,
    answer.length === 0 ? `sin(${G[1]}) ≈ ${fix(sinB, 4)} > 1 – kein Dreieck.` : answer.length === 1 ? `sin(${G[1]}) ≈ ${fix(sinB, 4)}; nur ${deg(answer[0])} passt.` : `sin(${G[1]}) ≈ ${fix(sinB, 4)}; ${deg(answer[0])} und ${deg(answer[1])} – zwei Dreiecke.`, [
      W("Sinussatz", `sin(${G[1]}) = ${fmt(b)} · sin(${al}°) : ${fmt(a)} ≈ ${fix(sinB, 4)}`),
      W("Lösungen", answer.length === 0 ? "Ein Sinuswert über 1 ist unmöglich: Es gibt kein solches Dreieck." : answer.length === 1 ? `${G[1]} ≈ ${deg(answer[0])}; der stumpfe Winkel ${deg(180 - answer[0])} passt nicht, denn ${al}° + ${deg(180 - answer[0])} > 180°.` : `${G[1]} ≈ ${deg(answer[0])} oder ${G[1]} ≈ 180° − ${deg(answer[0])} = ${deg(answer[1])}; beide passen zur Winkelsumme.`),
    ]))],
  };
}

// sinussatz-begruenden -------------------------------------------------------------------

function sinussatzBegruenden(level: Level, rng: Rng): Draft {
  // Höhe von Ecke p auf die gegenüberliegende Seite; Teildreiecke mit den Ecken q und r
  const p = randInt(rng, 0, 2);
  const [q, r] = [0, 1, 2].filter((x) => x !== p);
  const P = ["A", "B", "C"], S = ["a", "b", "c"], G = ["α", "β", "γ"];
  const h = "h";
  const angles: [number, number] = [randInt(rng, 40, 75), randInt(rng, 40, 75)];
  const al = [0, 0, 0];
  al[q] = angles[0]; al[r] = angles[1]; al[p] = 180 - angles[0] - angles[1];
  // Figur: Höhe von p auf die Seite qr – Dreieck so drehen, dass die Seite qr unten liegt
  const order = [q, r, p];
  const fig = triFig({ alpha: al[q], beta: al[r], names: order.map((x) => P[x]) as [string, string, string], sides: order.map((x) => S[x]), angles: order.map((x) => (x === p ? null : G[x])), height: h });
  // im Teildreieck mit Ecke q: h = (Seite von p nach q = Seite gegenüber r) · sin(Winkel q)
  const sideAt = (x: number) => S[3 - p - x]; // Seite zwischen p und x liegt gegenüber der dritten Ecke
  const lineQ = `${h} = ${sideAt(q)} \\cdot \\sin(${G[q]})`, lineR = `${h} = ${sideAt(r)} \\cdot \\sin(${G[r]})`;
  const sOpts = [...S], gOpts = [...G];
  const sg = (want: string) => sgap(sOpts, want, Object.fromEntries(sOpts.filter((o) => o !== want).map((o) => [o, "Im Teildreieck ist die Hypotenuse die Dreiecksseite, die an der Ecke mit dem Winkel anliegt."])));
  const ag = (want: string) => sgap(gOpts, want, Object.fromEntries(gOpts.filter((o) => o !== want).map((o) => [o, "Nimm den Winkel, der im Teildreieck liegt – an der Ecke auf der Grundseite."])));
  if (level === 1) {
    const retryTxt = `Im Teildreieck an ${P[q]} ist ${sideAt(q)} die Hypotenuse. Die Höhe ${h.replace("_", "")} liegt dem Winkel ${G[q]} gegenüber.`;
    return {
      steps: [hr(retryTxt, st(`Drücke die Höhe ${h.replace("_", "")} in beiden Teildreiecken mit dem Sinus aus.`, [
        fig,
        text(`im Teildreieck mit der Ecke ${P[q]}:`), M(`${h} = \\slot{0} \\cdot \\sin(\\slot{1})`, [sg(sideAt(q)), ag(G[q])]),
        text(`im Teildreieck mit der Ecke ${P[r]}:`), M(`${h} = \\slot{0} \\cdot \\sin(\\slot{1})`, [sg(sideAt(r)), ag(G[r])]),
      ], `Die Höhe ${h.replace("_", "")} liegt in beiden Teildreiecken dem Winkel an der Grundseite gegenüber. Welche Seite liegt dort dem 90°-Winkel gegenüber?`,
      `${lineQ.replace(/\\cdot/g, "·").replace(/\\sin/g, "sin").replace("h_", "h")}; ${lineR.replace(/\\cdot/g, "·").replace(/\\sin/g, "sin").replace("h_", "h")}`, [
        W("Teildreieck 1", `sin(${G[q]}) = ${h.replace("_", "")} : ${sideAt(q)} → ${h.replace("_", "")} = ${sideAt(q)} · sin(${G[q]})`),
        W("Teildreieck 2", `sin(${G[r]}) = ${h.replace("_", "")} : ${sideAt(r)} → ${h.replace("_", "")} = ${sideAt(r)} · sin(${G[r]})`),
      ]))],
    };
  }
  if (level === 2) {
    // b · sin α = a · sin β → a : sin α = b : sin β (für h_c)
    const x = sideAt(q), y = sideAt(r); // x · sin G[q] = y · sin G[r]
    // x liegt G[r] gegenüber, y liegt G[q] gegenüber
    const retryTxt = `Nach dem Teilen durch beide Sinuswerte steht auf jeder Seite eine Seite mit ihrem Gegenwinkel im Nenner.`;
    return {
      steps: [hr(retryTxt, st("Setze gleich und forme zum Sinussatz um.", [
        fig,
        M(`${h} = ${x} \\cdot \\sin(${G[q]}) \\quad\\text{und}\\quad ${h} = ${y} \\cdot \\sin(${G[r]})`),
        M(`\\begin{aligned} ${x} \\cdot \\sin(${G[q]}) &= \\slot{0} \\cdot \\sin(\\slot{1}) && \\cmd{:}{(\\sin(${G[q]}) \\cdot \\sin(${G[r]}))} \\\\ \\frac{${x}}{\\sin(\\slot{2})} &= \\frac{\\slot{3}}{\\sin(${G[q]})} \\end{aligned}`, [sg(y), ag(G[r]), ag(G[r]), sg(y)]),
      ], `Beide Terme ergeben dieselbe Höhe: Was steht nach dem Teilen durch beide Sinuswerte im Zähler, ${x} oder 1? Welcher Winkel gehört in den Nenner?`,
      `${x} · sin(${G[q]}) = ${y} · sin(${G[r]}) → ${x} : sin(${G[r]}) = ${y} : sin(${G[q]})`, [
        W("Gleichsetzen", `${x} · sin(${G[q]}) = ${y} · sin(${G[r]})`),
        W("Teilen", `Durch sin(${G[q]}) · sin(${G[r]}): ${x} : sin(${G[r]}) = ${y} : sin(${G[q]}) – jede Seite steht bei ihrem Gegenwinkel.`),
      ]))],
    };
  }
  const hh = h.replace("_", "");
  const x = sideAt(q), y = sideAt(r);
  const correct = [
    `Die Höhe ${hh} zerlegt das Dreieck in zwei rechtwinklige Teildreiecke.`,
    `Im Teildreieck mit ${P[q]}: ${F(`sin(${G[q]}) = ${hh} : ${x}`)}, also ${F(`${hh} = ${x} · sin(${G[q]})`)}.`,
    `Im Teildreieck mit ${P[r]}: ${F(`sin(${G[r]}) = ${hh} : ${y}`)}, also ${F(`${hh} = ${y} · sin(${G[r]})`)}.`,
    `Gleichsetzen: ${F(`${x} · sin(${G[q]}) = ${y} · sin(${G[r]})`)}.`,
    `Teilen durch ${F(`sin(${G[q]}) · sin(${G[r]})`)}: ${F(`${x} : sin(${G[r]}) = ${y} : sin(${G[q]})`)}.`,
  ];
  const wrongs = [
    { at: 1, text: `Im Teildreieck mit ${P[q]}: ${F(`sin(${G[q]}) = ${x} : ${hh}`)}, also ${F(`${hh} = ${x} : sin(${G[q]})`)}.`, why: "Beim Sinus steht die Hypotenuse im Nenner: sin = Gegenkathete : Hypotenuse." },
    { at: 3, text: `Gleichsetzen: ${F(`${x} · sin(${G[r]}) = ${y} · sin(${G[q]})`)}.`, why: "Beim Gleichsetzen wurden die Winkel vertauscht – jede Seite gehört zu ihrem eigenen Teildreieck." },
    { at: 4, text: `Teilen durch ${F(`sin(${G[q]}) · sin(${G[r]})`)}: ${F(`${x} : sin(${G[q]}) = ${y} : sin(${G[r]})`)}.`, why: "Beim Teilen kürzt sich sin(" + G[q] + ") links weg – übrig bleibt sin(" + G[r] + ") im Nenner." },
  ];
  const w = pick(rng, wrongs);
  const shown = [...correct];
  shown[w.at] = w.text;
  const wrongPick = choiceWith(rng, w.text, shown.filter((t) => t !== w.text).map((option) => ({ option, message: "Dieser Schritt stimmt. Prüfe die anderen genau." })));
  const perm = shuffle(rng, correct.map((_, i) => i));
  const sortNode: Content = { t: "sort", items: perm.map((i) => correct[i]), answer: [0, 1, 2, 3, 4].map((i) => perm.indexOf(i)), direction: "vom ersten zum letzten Schritt", groups: [[perm.indexOf(1), perm.indexOf(2)]] };
  if (perm[0] === 0 || (sortNode as { answer: number[] }).answer.every((v, i) => v === i)) return sinussatzBegruenden(level, rng);
  return {
    steps: [
      st("Ein Schritt dieser Begründung des Sinussatzes ist falsch. Welcher?", [fig, wrongPick], `Lies die Schritte der Reihe nach. Gehört zu jeder Seite ihr Teildreieck und zu jeder Seite der richtige Winkel?`, w.why, [
        W("Prüfen", w.why),
        W("Richtig wäre", correct[w.at]),
      ]),
      st("Bring die richtigen Schritte in die passende Reihenfolge.", [sortNode], "Beginne mit den zwei Teildreiecken der Höhe h zum 90°-Winkel. Welcher Schritt folgt nach dem Gleichsetzen?", correct.join(" "), [
        W("Anfang", correct[0]),
        W("Ende", correct[4]),
      ]),
    ],
  };
}

// sinussatz-sachaufgabe ------------------------------------------------------------------

const PEIL = [
  { ctx: "fluss", s: [8, 30], text: (s: string) => `Um die Entfernung zu einem Baum C am anderen Flussufer zu bestimmen, wird am Ufer eine Standlinie AB = ${s} abgesteckt.` },
  { ctx: "see", s: [10, 60], text: (s: string) => `Eine Boje C auf einem See wird von zwei Punkten A und B am Ufer angepeilt, die ${s} auseinanderliegen.` },
  { ctx: "insel", s: [40, 300], text: (s: string) => `Von zwei Punkten A und B am Deich, ${s} voneinander entfernt, wird ein Leuchtfeuer C auf einer Hallig angepeilt.` },
  { ctx: "schiff", s: [60, 400], text: (s: string) => `Ein Schiff C wird von zwei Beobachtungsposten A und B an der Küste angepeilt. Die Posten sind ${s} voneinander entfernt.` },
  { ctx: "gipfel", s: [60, 200], text: (s: string) => `Ein Gipfelkreuz C im Harz wird von zwei Punkten A und B im Tal angepeilt, die ${s} auseinanderliegen.` },
  { ctx: "windrad", s: [20, 120], text: (s: string) => `Ein Windrad C auf einem Feld wird von zwei Punkten A und B an einer geraden Straße angepeilt, Abstand ${s}.` },
];

function sinussatzSachaufgabe(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const c = pick(rng, PEIL);
    const s = randInt(rng, c.s[0], c.s[1]) * 5;
    const [al, be] = retry(() => [randInt(rng, 35, 85), randInt(rng, 35, 85)] as const, ([x, y]) => x + y < 150 && x + y > 95 && x !== y);
    const ga = 180 - al - be;
    const target = pick(rng, ["AC", "BC"]);
    const res = target === "AC" ? (s * sinD(be)) / sinD(ga) : (s * sinD(al)) / sinD(ga);
    const fig = triFig({ alpha: al, beta: be, names: ["A", "B", "C"], sides: [target === "BC" ? "BC" : null, target === "AC" ? "AC" : null, u(s, "m")], angles: [`${al}°`, `${be}°`, level === 1 ? `${ga}°` : "γ"], size: 10 });
    const content: Content[] = [text(`${c.text(u(s, "m"))} Man misst die Winkel bei A und B.`), fig];
    const worked: WorkedLine[] = [];
    if (level === 2) {
      content.push(text("γ = ", xnum(ga, { unit: "°", wrong: [{ v: 180 - al, msg: "Beide Winkel abziehen.", code: "winkelsumme" }] })));
      worked.push(W("Winkel bei C", `γ = 180° − ${al}° − ${be}° = ${ga}°`));
    }
    content.push(text(`${target} ≈ `, rnum(res, 1, { unit: "m", wrong: [
      { v: target === "AC" ? (s * sinD(al)) / sinD(ga) : (s * sinD(be)) / sinD(ga), msg: `Falscher Gegenwinkel: ${target} liegt dem Winkel bei ${target === "AC" ? "B" : "A"} gegenüber.`, code: "sinussatz.paar", tag: "falscher Winkel" },
      { v: target === "AC" ? (s * sinD(ga)) / sinD(be) : (s * sinD(ga)) / sinD(al), msg: "Bruch umgedreht? Die gesuchte Seite steht beim Sinus ihres Gegenwinkels.", code: "sinussatz.kehrwert" },
      rad(target === "AC" ? (s * Math.sin(be)) / Math.sin(ga) : (s * Math.sin(al)) / Math.sin(ga)),
    ] })));
    worked.push(W("Sinussatz", `${target} : sin(${target === "AC" ? be : al}°) = ${s} m : sin(${ga}°)`), W("Rechnen", `${target} = ${s} m · sin(${target === "AC" ? be : al}°) : sin(${ga}°) ≈ ${ur(res, 1, "m")}`));
    const retryTxt = level === 2
      ? `Ziehe zuerst beide Winkel von 180° ab, das ergibt γ. Mit γ und der Standlinie ${u(s, "m")} setzt du ${target} in den Sinussatz ein.`
      : `Der Winkel bei ${target === "AC" ? "B" : "A"} gehört zur Seite ${target}. Setze ${target} mit der Standlinie ${u(s, "m")} in den Sinussatz ein.`;
    return {
      context: "peilung: " + c.ctx,
      steps: [hr(retryTxt, st(`Berechne die Entfernung ${target}. Runde auf Zehntel.`, content, `Die Standlinie AB = ${u(s, "m")} liegt dem Winkel bei C gegenüber. Welcher Winkel liegt ${target} gegenüber?`, worked.map((w) => w.text.replace(/\.$/, "")).join("; "), worked))],
    };
  }
  // Turmhöhe über zwei Standpunkte
  const obj = pick(rng, [["kirchturm", "eines Kirchturms", 30, 90], ["funkmast", "eines Funkmasts", 40, 120], ["felsen", "einer Felsnadel", 20, 80], ["baum", "einer Tanne", 15, 45], ["leuchtturm", "eines Leuchtturms", 20, 60], ["schornstein", "eines Schornsteins", 30, 100]] as [string, string, number, number][]);
  const [s, a, bb] = retry(() => { const aa = randInt(rng, 15, 38); return [randInt(rng, 2, 16) * 5, aa, aa + randInt(rng, 8, 25)] as [number, number, number]; },
    ([ss, aa, b2]) => { const hh = (ss * sinD(aa) / sinD(b2 - aa)) * sinD(b2); return hh >= obj[2] && hh <= obj[3] && b2 < 70; }, 500);
  const b = 0;
  const BS = (s * sinD(a)) / sinD(bb - a);
  const h = BS * sinD(bb);
  const x = h / tanD(bb);
  void b;
  const retryTxt = `Bei B ist der Innenwinkel 180° − ${bb}° = ${180 - bb}°. Damit ist der Winkel bei S ${bb}° − ${a}° = ${bb - a}°.`;
  return {
    context: "turm: " + obj[0],
    steps: [hr(retryTxt, st("Berechne die Entfernung BS und die Höhe h. Runde auf Zehntel.", [
      text(`Die Spitze S ${obj[1]} wird von A aus unter ${a}° angepeilt, vom ${u(s, "m")} näher gelegenen Punkt B aus unter ${bb}°. A, B und der Fußpunkt liegen auf einer Linie.`),
      sightFig(x, h, { d: "", h: "h", ang: `${a}°`, ang2: `${bb}°`, s: u(s, "m"), d2: s, names: ["A", "B", "S"] }),
      text("BS ≈ ", rnum(BS, 1, { unit: "m", wrong: [
        { v: (s * sinD(bb)) / sinD(bb - a), msg: "Im Dreieck ABS liegt BS dem Winkel bei A gegenüber.", code: "sinussatz.paar" },
        { v: (s * sinD(a)) / sinD(180 - bb - a), msg: "Der Winkel bei S im Dreieck ABS ist der Unterschied der beiden Höhenwinkel.", why: `Der Winkel bei B im Dreieck ABS ist 180° − ${bb}°. Die Winkelsumme liefert bei S: ${bb}° − ${a}°.`, code: "sinussatz.winkel-s" },
      ] }), "     h ≈ ", rnum(h, 1, { unit: "m", wrong: [
        near(roundTo(BS, 1) * sinD(bb)),
        { v: BS * cosD(bb), msg: "Die Höhe liegt dem Winkel bei B gegenüber: Sinus.", code: "trig.falsche-funktion" },
        { v: BS * sinD(a), msg: "Die Höhe gehört zum rechtwinkligen Dreieck mit dem Winkel bei B.", code: "trig.falsche-kathete" },
      ] })),
    ], `Im Dreieck ABS mit AB = ${s} m und ${a}° bei A: Bei B ist der Innenwinkel 180° − ${bb}°. Welcher Winkel fehlt bei S?`,
    `Winkel bei S: ${bb}° − ${a}° = ${bb - a}°; BS = ${s} · sin(${a}°) : sin(${bb - a}°) ≈ ${ur(BS, 1, "m")}; h = BS · sin(${bb}°) ≈ ${ur(h, 1, "m")}`, [
      W("Winkel im Dreieck ABS", `bei A: ${a}°, bei B: 180° − ${bb}° = ${180 - bb}°, bei S: 180° − ${a}° − ${180 - bb}° = ${bb - a}°`),
      W("Sinussatz", `BS = ${s} m · sin(${a}°) : sin(${bb - a}°) ≈ ${ur(BS, 2, "m")}`),
      W("Höhe", `h = BS · sin(${bb}°) ≈ ${ur(h, 1, "m")}`),
    ]))],
  };
}

// ===========================================================================
// Streifzug: Sinus und Kosinus für beliebige Winkel

function einheitskreis(level: Level, rng: Rng): Draft {
  const read = (w: number) => {
    const c = cosD(w), s = sinD(w);
    const gap = (v: number, other: number, what: string) => xnum(roundTo(v, 2), { signed: true, tolerance: 0.05, wrong: [
      ...[1, 2].map((d) => ({ v: roundTo(other, d), msg: `Das ist ${what === "sin" ? "cos" : "sin"}(${w}°): ${what === "sin" ? "Der Sinus ist die y-Koordinate" : "Der Kosinus ist die x-Koordinate"}.`, code: "ek.vertauscht" })),
      ...[1, 2].map((d) => ({ v: -roundTo(v, d), msg: "Achte auf das Vorzeichen: Links der y-Achse ist x negativ, unterhalb der x-Achse y.", code: "ek.vorzeichen" })),
    ] });
    return [text(FA(`cos(${w}°)`), gap(c, s, "cos"), `     ${FA(`sin(${w}°)`)}`, gap(s, c, "sin"))] as Content[];
  };
  const w = level === 1 ? retry(() => randInt(rng, 4, 86), (x) => x !== 45) : level === 2 ? randInt(rng, 94, 176) : retry(() => randInt(rng, 3, 357), (x) => Math.abs(x - 90 * Math.round(x / 90)) >= 3);
  const worked = (x: number): WorkedLine[] => [
    W("Punkt", `Der Punkt P zum Winkel ${x}° liegt im ${x < 90 ? "1." : x < 180 ? "2." : x < 270 ? "3." : "4."} Quadranten.`),
    W("Ablesen", `x-Koordinate = cos(${x}°) ≈ ${fix(cosD(x), 2)}, y-Koordinate = sin(${x}°) ≈ ${fix(sinD(x), 2)}`),
  ];
  if (level < 3) {
    return {
      steps: [st(`Lies am Einheitskreis ${F(`cos(${w}°)`)} und ${F(`sin(${w}°)`)} ab (auf Zehntel genau reicht).`, [{ t: "unitcircle", angle: w, show: ["cos", "sin"] }, ...read(w)],
        `Der Punkt zu ${w}° hat die x-Koordinate cos(${w}°), die y-Koordinate sin(${w}°). Welche Vorzeichen haben sie?`, `cos(${w}°) ≈ ${fix(cosD(w), 2)}, sin(${w}°) ≈ ${fix(sinD(w), 2)}`, worked(w))],
    };
  }
  return {
    steps: [
      st(`Zieh den Punkt P auf dem Einheitskreis zum Winkel ${w}°.`, [{ t: "unitcircle", point: { gap: "unitpoint", answer: w, snap: 1, tolerance: 5 }, show: ["cos", "sin"] }],
        `Starte auf der positiven x-Achse und drehe gegen den Uhrzeigersinn bis ${w}°. In welchem Quadranten landest du?`, `P liegt im ${w < 90 ? "1." : w < 180 ? "2." : w < 270 ? "3." : "4."} Quadranten.`, [
          W("Richtung", "Start auf der positiven x-Achse, Drehung gegen den Uhrzeigersinn."),
          W("Lage", `${w}° liegt ${w < 90 ? "zwischen 0° und 90°" : w < 180 ? "zwischen 90° und 180°" : w < 270 ? "zwischen 180° und 270°" : "zwischen 270° und 360°"}.`),
        ]),
      st(`Lies ${F(`cos(${w}°)`)} und ${F(`sin(${w}°)`)} ab (auf Zehntel genau reicht).`, [{ t: "unitcircle", angle: w, show: ["cos", "sin"] }, ...read(w)],
        `Bei ${w}°: Welches Vorzeichen hat die x-Koordinate, welches die y-Koordinate?`, `cos(${w}°) ≈ ${fix(cosD(w), 2)}, sin(${w}°) ≈ ${fix(sinD(w), 2)}`, worked(w)),
    ],
  };
}

const SIGNS = ["+", "−", "0"];
const signOf = (v: number) => (Math.abs(v) < 1e-9 ? "0" : v > 0 ? "+" : "−");

function vorzeichen(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const pool = level === 1 ? Array.from({ length: 35 }, (_, i) => (i + 1) * 5).filter((x) => x !== 90) : Array.from({ length: 71 }, (_, i) => (i + 1) * 5).filter((x) => x % 90 !== 0);
    const axes = level === 1 ? [0, 90, 180] : [0, 90, 180, 270, 360];
    const nAxis = level === 1 ? (chance(rng, 0.4) ? 1 : 0) : (chance(rng, 0.5) ? randInt(rng, 1, 2) : 0);
    const angles = retry(() => [...sample(rng, axes, nAxis), ...sample(rng, pool, 3 - nAxis)].sort((a, b) => a - b), (list) => level === 1 ? list.some((x) => x > 90) && list.some((x) => x < 90) : list.some((x) => x > 180));
    const msgFor = (f: string, x: number, want: string, o: string) => want === "0"
      ? `Der Punkt zu ${x}° liegt genau auf einer Achse – dort ist die ${f === "sin" ? "y" : "x"}-Koordinate 0.`
      : o === "0" ? `Null ist die ${f === "sin" ? "y" : "x"}-Koordinate nur, wenn der Punkt auf der ${f === "sin" ? "x" : "y"}-Achse liegt.`
      : `Wo liegt der Punkt zu ${x}°? ${f === "sin" ? "sin ist die y-Koordinate: oberhalb der x-Achse positiv." : "cos ist die x-Koordinate: rechts der y-Achse positiv."}`;
    const gap = (v: number, f: string, x: number) => sgap(SIGNS, signOf(v), Object.fromEntries(SIGNS.filter((o) => o !== signOf(v)).map((o) => [o, msgFor(f, x, signOf(v), o)])), Object.fromEntries(SIGNS.map((o) => [o, { why: "Am Einheitskreis ist cos(α) die x- und sin(α) die y-Koordinate des Punkts P.", code: "ek.vorzeichen" }])));
    return {
      steps: [st("Gib die Vorzeichen an (+, − oder 0).", [
        tbl([["α"], [F("sin(α)")], [F("cos(α)")]], angles.map((x) => [[`${x}°`], [gap(sinD(x), "sin", x)], [gap(cosD(x), "cos", x)]])),
      ], `Für ${angles[0]}° und die weiteren Winkel der Tabelle: In welchem Quadranten liegt der Punkt, welche Vorzeichen haben x und y?`,
      angles.map((x) => `${x}°: sin(${signOf(sinD(x))}), cos(${signOf(cosD(x))})`).join("; "), [
        W("Quadranten", "1. Quadrant (0° < α < 90°): sin +, cos + · 2. (90° < α < 180°): sin +, cos − · 3. (180° < α < 270°): sin −, cos − · 4. (270° < α < 360°): sin −, cos + · auf den Achsen ist eine Koordinate 0"),
        W("Hier", angles.map((x) => `${x}°: sin(${signOf(sinD(x))}), cos(${signOf(cosD(x))})`).join("; ")),
      ])],
    };
  }
  const q = randInt(rng, 1, 4);
  const cond = { 1: `${F("sin(α) > 0")} und ${F("cos(α) > 0")}`, 2: `${F("sin(α) > 0")} und ${F("cos(α) < 0")}`, 3: `${F("sin(α) < 0")} und ${F("cos(α) < 0")}`, 4: `${F("sin(α) < 0")} und ${F("cos(α) > 0")}` }[q as 1 | 2 | 3 | 4];
  const angles = [1, 2, 3, 4].map((k) => (k - 1) * 90 + randInt(rng, 1, 17) * 5);
  const opts = angles.map((x) => F(`α = ${x}°`));
  const node = choiceWith(rng, opts[q - 1], opts.filter((_, i) => i !== q - 1).map((o) => ({ option: o, message: "Prüfe beide Vorzeichen: Wo liegt der Punkt zu diesem Winkel auf dem Einheitskreis?" })));
  // Einheitskreis mit den Quadranten-Nummern (F105), nicht gefärbt und ohne Punkt; im Lösungsweg die vier Winkel als Punkte
  return {
    steps: [st(`Für welchen Winkel gilt ${cond}?`, [keyless({ t: "unitcircle", quadrants: true }), node], `Bestimme zu ${angles[q % 4]}° und den anderen Winkeln den Quadranten: Wo ist x positiv, wo y?`, `${opts[q - 1]} liegt im ${q}. Quadranten.`, [
      W("Bedingung", `${cond} → ${q}. Quadrant`),
      { ...W("Winkel", `Nur ${opts[q - 1].replace("α = ", "")} liegt im ${q}. Quadranten.`), show: [{ t: "unitcircle", quadrants: true, points: angles.map((x, i) => ({ angle: x, label: `${x}°`, ...(i === q - 1 ? { color: "g1" as const } : {}) })) }] },
    ])],
  };
}

function supplement(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const x = retry(() => randInt(rng, 5, 175), (v) => v !== 90);
    const gap = xnum(180 - x, { unit: "°", wrong: [
      { v: 360 - x, msg: "Beim Spiegeln an der x-Achse ändert sich das Vorzeichen des Sinus. Spiegle an der y-Achse.", code: "ek.spiegel-x" },
      { v: 90 - x, msg: "Zu 90° − α gehört derselbe Kosinus-Wert wie der Sinus – nicht derselbe Sinus.", code: "ek.komplement" },
      { v: 180 + x, msg: "Gegenüber auf dem Kreis ist der Sinus negativ.", code: "ek.gegenueber" },
    ] });
    return {
      // Einheitskreis mit dem Punkt zu x und seinem Sinus (F106); der Spiegelpunkt erst im Lösungsweg
      steps: [st("Gib den zweiten Winkel zwischen 0° und 180° mit demselben Sinuswert an.", [keyless({ t: "unitcircle", angle: x, show: ["sin"] }), M(`\\sin(${x}^\\circ) = \\sin(\\slot{0})`, [gap])],
        `Spiegle den Punkt zu ${x}° an der y-Achse: Was passiert mit der y-Koordinate, und wie weit liegt der gespiegelte Punkt von 180° entfernt?`, `sin(${x}°) = sin(180° − ${x}°) = sin(${180 - x}°)`, [
          { ...W("Regel", "sin(180° − α) = sin(α): Punkte, die zur y-Achse symmetrisch liegen, haben dieselbe y-Koordinate."), show: [{ t: "unitcircle", angle: x, show: ["sin"], mirror: 180 - x }] },
          W("Einsetzen", `180° − ${x}° = ${180 - x}°`),
        ])],
    };
  }
  if (level === 2) {
    const x = randInt(rng, 92, 178);
    // meist Kosinus (Vorzeichen −), manchmal Sinus (Vorzeichen +)
    const f = rng() < 0.65 ? "cos" : "sin";
    const isCos = f === "cos";
    const v = roundTo(isCos ? cosD(180 - x) : sinD(180 - x), 3);
    const want = isCos ? -v : v;
    const sign = isCos ? "−" : "+";
    const other = isCos ? "+" : "−";
    const rule = isCos ? "cos(180° − α) = −cos(α)" : "sin(180° − α) = sin(α)";
    const retryLage = isCos
      ? "Beim Spiegeln an der y-Achse wechselt das Vorzeichen der x-Koordinate."
      : "Beim Spiegeln an der y-Achse bleibt die Höhe (y-Koordinate) gleich.";
    const retryWert = isCos
      ? "Nimm den Betrag aus der Angabe. Für das Vorzeichen zählt, ob P rechts oder links der y-Achse liegt."
      : "Nimm den Betrag aus der Angabe. Für das Vorzeichen zählt, ob P oberhalb oder unterhalb der x-Achse liegt.";
    return {
      steps: [
        hr(retryLage, st(`Führe ${f}(${x}°) auf den ${isCos ? "Kosinus" : "Sinus"} eines spitzen Winkels zurück.`, [
          M(`\\${f}(${x}^\\circ) = \\slot{0}\\${f}(\\slot{1})`, [sgap(["+", "−"], sign, { [other]: isCos ? "Der Punkt liegt links der y-Achse – der Kosinus ist negativ." : "Der Punkt liegt oberhalb der x-Achse – der Sinus ist positiv." }, { [other]: { why: isCos ? "cos(180° − α) = −cos(α): Beim Spiegeln an der y-Achse ändert die x-Koordinate ihr Vorzeichen." : "sin(180° − α) = sin(α): Beim Spiegeln an der y-Achse bleibt die y-Koordinate gleich.", code: "ek.vorzeichen" } }), xnum(180 - x, { unit: "°", wrong: [{ v: x - 90, msg: "Der spitze Winkel ergänzt den stumpfen zu 180°.", code: "ek.supplement" }] })]),
        ], `Spiegle den Punkt zu ${x}° an der y-Achse: Welche Koordinate ändert ihr Vorzeichen, welche bleibt?`, `${f}(${x}°) = ${isCos ? "−" : ""}${f}(${180 - x}°)`, [
          W("Regel", rule),
          W("Einsetzen", `${f}(${x}°) = ${isCos ? "−" : ""}${f}(180° − ${x}°) = ${isCos ? "−" : ""}${f}(${180 - x}°)`),
        ])),
        hr(retryWert, st(`Es gilt ${F(`${f}(${180 - x}°) ≈ ${fix(v, 3)}`)}. Gib ${F(`${f}(${x}°)`)} an.`, [
          M(`\\${f}(${x}^\\circ) \\approx \\slot{0}`, [xnum(want, { signed: true, tolerance: 0.001, wrong: [{ v: -want, msg: isCos ? "Achte auf das Vorzeichen: Stumpfe Winkel haben einen negativen Kosinus." : "Achte auf das Vorzeichen: Der Sinus stumpfer Winkel ist positiv.", code: "ek.vorzeichen" }, { v: roundTo(want, 2), msg: "Nimm den angegebenen Wert mit allen drei Nachkommastellen.", code: "ek.wert" }, { v: roundTo(want, 1), msg: "Nimm den angegebenen Wert mit allen drei Nachkommastellen.", code: "ek.wert" }] })]),
        ], `Der Punkt zu ${x}° entsteht durch Spiegeln an der y-Achse. Welches Vorzeichen bekommt ${f}(${x}°)?`, `${f}(${x}°) = ${isCos ? "−" : ""}${f}(${180 - x}°) ≈ ${fix(want, 3)}`, [
          W("Zurückführen", `${f}(${x}°) = ${isCos ? "−" : ""}${f}(${180 - x}°)`),
          W("Wert", `${f}(${x}°) ≈ ${fix(want, 3)}`),
        ])),
      ],
    };
  }
  const pool: [string, boolean][] = [
    ["sin(360° − α) = −sin(α)", true], ["sin(360° − α) = sin(α)", false], ["cos(360° − α) = cos(α)", true], ["cos(360° − α) = −cos(α)", false],
    ["sin(180° − α) = sin(α)", true], ["cos(180° − α) = cos(α)", false], ["cos(180° − α) = −cos(α)", true], ["sin(180° − α) = −sin(α)", false],
    ["sin(180° + α) = −sin(α)", true], ["cos(180° + α) = −cos(α)", true], ["cos(180° + α) = cos(α)", false], ["sin(180° + α) = sin(α)", false],
    ["sin(−α) = −sin(α)", true], ["sin(−α) = sin(α)", false], ["cos(−α) = cos(α)", true], ["cos(−α) = −cos(α)", false],
  ];
  const chosen = retry(() => sample(rng, pool, 5), (l) => l.some((p) => p[1]) && l.some((p) => !p[1]) && l.some((p) => p[0].includes("360°")) && l.some((p) => p[0].includes("(−")));
  const node = multiWith(rng, chosen.map(([option, correct]) => ({ option: F(option), correct, ...(correct ? {} : { message: "Prüfe am Einheitskreis: Spiegle den Punkt und vergleiche x- und y-Koordinate." }) })));
  return {
    // Einheitskreis mit einem Beispielwinkel α (F106) zum Nachspiegeln; die gespiegelten Punkte erst im Lösungsweg
    steps: [st("Welche Aussagen gelten für alle Winkel α? Wähle alle richtigen.", [keyless({ t: "unitcircle", angle: 35, show: ["cos", "sin"] }), node],
      "Bei 35° ist α eingezeichnet. Prüfe die Spiegelungen an der x-Achse, an der y-Achse und am Punkt gegenüber: Welche Koordinate ändert jeweils ihr Vorzeichen?",
      chosen.filter((p) => p[1]).map((p) => p[0]).join("; "), [
        { ...W("Spiegeln an der x-Achse", "360° − α: y ändert das Vorzeichen, x bleibt → sin(360° − α) = −sin(α), cos(360° − α) = cos(α)."), show: [{ t: "unitcircle", points: [{ angle: 35, label: "α", arc: true }, { angle: 145, label: "180° − α", color: "g2" }, { angle: 215, label: "180° + α", color: "g3" }, { angle: 325, label: "360° − α", color: "g2" }] }] },
        W("Spiegeln an der y-Achse", "180° − α: x ändert das Vorzeichen, y bleibt → sin(180° − α) = sin(α), cos(180° − α) = −cos(α)."),
        W("Gegenüber", "180° + α: x und y ändern beide das Vorzeichen → sin(180° + α) = −sin(α), cos(180° + α) = −cos(α)."),
        W("Spiegeln an der x-Achse", "−α liegt unterhalb der x-Achse: y ändert das Vorzeichen, x bleibt → sin(−α) = −sin(α), cos(−α) = cos(α)."),
      ])],
  };
}

/** Einheitskreis mit waagerechter Linie auf Höhe sin(α) (F107) – die Schnittpunkte mit dem Kreis bleiben unmarkiert */
const sinLine = (y: number, label: string): Content => keyless({ t: "unitcircle", lines: [{ y: roundTo(y, 4), label }] });
/** Lösungsweg zu F107: dieselbe Linie, jetzt mit den Schnittpunkten und ihren Winkeln */
const sinCuts = (y: number, cuts: [number, string][]): Content => ({ t: "unitcircle", lines: [{ y: roundTo(y, 4) }], points: cuts.map(([angle, label], i) => ({ angle, label, ...(i === 0 ? { arc: true } : {}) })) });

function zweiWinkel(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const special = chance(rng, 0.35);
    let valText: string, a1: number;
    if (special) { const x = pick(rng, [30, 45, 60, 90]); a1 = x; valText = { 30: "0,5", 45: "½√2", 60: "½√3", 90: "1" }[x as 30 | 45 | 60 | 90]; }
    else { a1 = retry(() => randInt(rng, 5, 85), (v) => ![30, 45, 60].includes(v)); valText = `sin(${a1}°)`; }
    const answer = a1 === 90 ? [90] : [a1, 180 - a1];
    const retryTxt = a1 === 90
      ? "Bei 90° berührt die waagerechte Linie den Kreis nur oben. Es gibt hier also nur einen Winkel."
      : `Der spitze Winkel ist ${a1}°.`;
    return {
      steps: [hr(retryTxt, st(`Gib alle Winkel α zwischen 0° und 180° an, für die ${F(`sin(α) = ${valText}`)} gilt.`, [sinLine(sinD(a1), special ? `y = ${valText}` : "y = sin(α)"), { t: "solset", answer, noEmpty: true, allLabel: false, mistakes: [{ value: 360 - a1, message: "Nur Winkel zwischen 0° und 180°." }, { value: 90 - a1 === a1 ? -1 : 90 - a1, message: "Das ist der Winkel mit demselben Kosinus-Wert." }].filter((m) => m.value > 0 && !answer.includes(m.value)) }],
        `Die waagerechte Linie zu ${valText} trifft den Kreis zwischen 0° und 180° zweimal. Wo liegt der zweite Winkel?`, answer.length === 1 ? "Nur α = 90°." : `α = ${a1}° oder α = 180° − ${a1}° = ${180 - a1}°`, [
          W("Spitzer Winkel", `sin(α) = ${valText} → α = ${a1}°`),
          { ...W("Stumpfer Winkel", a1 === 90 ? "Bei 90° fallen beide Winkel zusammen." : `sin(180° − α) = sin(α) → ${180 - a1}°`), show: [sinCuts(sinD(a1), answer.map((x) => [x, `${x}°`]))] },
        ]))],
    };
  }
  if (level === 2) {
    const v = retry(() => randInt(rng, 5, 97) / 100, (x) => ![0.5].includes(x));
    const a1 = asinD(v);
    const retryTxt = `sin⁻¹(${fmt(v)}) ≈ ${deg(a1)} liefert den spitzen Winkel.`;
    return {
      steps: [hr(retryTxt, st(`Gib alle Winkel α zwischen 0° und 180° an, für die ${F(`sin(α) = ${fmt(v)}`)} gilt. Runde auf Zehntelgrad.`, [sinLine(v, `y = ${fmt(v)}`), { t: "solset", answer: [roundTo(a1, 9), roundTo(180 - a1, 9)], round: 1, decimal: true, noEmpty: true, allLabel: false, mistakes: [{ value: roundTo(90 + a1, 1), message: "180° − α, nicht 90° + α." }, { value: roundTo(acosD(v), 1), message: "Das ist cos⁻¹ – gesucht ist sin⁻¹." }].filter((m) => Math.abs(m.value - roundTo(180 - a1, 1)) > 0.05 && Math.abs(m.value - roundTo(a1, 1)) > 0.05) }],
        `Der Taschenrechner liefert zu ${fmt(v)} nur den spitzen Winkel. Welcher Winkel zwischen 0° und 180° hat denselben Sinuswert?`, `α₁ = sin⁻¹(${fmt(v)}) ≈ ${deg(a1)}, α₂ = 180° − α₁ ≈ ${deg(180 - a1)}`, [
          W("Taschenrechner", `sin⁻¹(${fmt(v)}) ≈ ${deg(a1)}`),
          { ...W("Zweiter Winkel", `180° − ${deg(a1)} = ${deg(180 - a1)}`), show: [sinCuts(v, [[a1, deg(a1)], [180 - a1, deg(180 - a1)]])] },
        ]))],
    };
  }
  const al = randInt(rng, 25, 80);
  const v = retry(() => randInt(rng, 30, 95) / 100, (x) => Math.abs(180 - asinD(x) + al - 180) > 2);
  const b1 = asinD(v), b2 = 180 - b1;
  const answer = (al + b2 < 180 ? [b1, b2] : [b1]).map((x) => roundTo(x, 9));
  const retryTxt = `sin⁻¹(${fmt(v)}) liefert den spitzen Winkel zu sin(β) = ${fmt(v)}.`;
  return {
    steps: [hr(retryTxt, st(`In einem Dreieck ist ${F(`α = ${al}°`)} und ${F(`sin(β) = ${fmt(v)}`)}. Gib alle möglichen Werte für β an. Runde auf Zehntelgrad.`, [sinLine(v, `y = ${fmt(v)}`), { t: "solset", answer, round: 1, decimal: true, allLabel: false, ...(answer.length === 1 ? { mistakes: [{ value: roundTo(b2, 1), message: `Mit β = ${deg(b2)} wäre α + β schon über 180°.` }] } : {}) }],
      `Zu sin(β) = ${fmt(v)} gibt es zwei Winkel zwischen 0° und 180°. Passt jeder zusammen mit ${al}° in ein Dreieck?`,
      answer.length === 2 ? `β ≈ ${deg(b1)} oder β ≈ ${deg(b2)} – zwei mögliche Dreiecke.` : `Nur β ≈ ${deg(b1)}; ${deg(b2)} + ${al}° > 180°.`, [
        { ...W("Beide Winkel", `sin⁻¹(${fmt(v)}) ≈ ${deg(b1)}, 180° − ${deg(b1)} = ${deg(b2)}`), show: [sinCuts(v, [[b1, deg(b1)], [b2, deg(b2)]])] },
        W("Winkelsumme prüfen", `${al}° + ${deg(b2)} = ${deg(al + b2)} ${al + b2 < 180 ? "< 180° – passt" : "> 180° – passt nicht"}.`),
      ]))],
  };
}

// ===========================================================================
// 5.5 Kosinussatz

// kosinussatz-aufstellen ----------------------------------------------------------------

function kosinussatzAufstellen(level: Level, rng: Rng): Draft {
  const N = level === 2 ? STD : level === 3 ? names(pick(rng, OTHER_SETS)) : names(pick(rng, [["A", "B", "C"], ...OTHER_SETS] as [string, string, string][]));
  const { s, G } = N;
  const k = level === 1 ? 2 : level === 2 ? pick(rng, [0, 1]) : randInt(rng, 0, 2);
  const [i, j] = [0, 1, 2].filter((x) => x !== k);
  const sOpts = [...s], gOpts = [...G];
  const why = { why: "Kosinussatz: (gesuchte Seite)² = Summe der Quadrate der beiden anderen Seiten − 2 · beide Seiten · cos(Winkel gegenüber der gesuchten Seite).", code: "kosinussatz.form" };
  const sg = (want: string, msg: string) => sgap(sOpts, want, Object.fromEntries(sOpts.filter((o) => o !== want).map((o) => [o, msg])), Object.fromEntries(sOpts.map((o) => [o, why])));
  const ag = (want: string) => sgap(gOpts, want, Object.fromEntries(gOpts.filter((o) => o !== want).map((o) => [o, `Im Kosinussatz steht der Winkel, der ${s[k]} gegenüberliegt – eingeschlossen von ${s[i]} und ${s[j]}.`])), Object.fromEntries(gOpts.map((o) => [o, why])));
  const t = newTri(rng, { obtuse: chance(rng, 0.3) });
  const fig = triFig({ alpha: t.A[0], beta: t.A[1], names: N.P, sides: [...s], angles: [...G], rotate: level > 1 ? pick(rng, [0, 15, 345]) : 0 });
  { // gesuchte Seite in Koralle markieren (die Anweisung nennt sie nicht)
    const poly = fig.items.find((it) => it.k === "polygon") as Extract<FigureItem, { k: "polygon" }>;
    const [pi, pj] = [0, 1, 2].filter((x) => x !== k).map((x) => poly.points[x]);
    fig.items.push({ k: "segment", from: pi, to: pj, color: "coral" });
  }
  // Lücken-Muster: höchstens ein Summanden-Quadrat und höchstens ein Faktor als Lücke (sonst wäre die Reihenfolge offen)
  const sqGap = randInt(rng, 0, 2); // 0: keins, 1: erstes, 2: zweites
  const prGap = randInt(rng, 1, 2);
  const leftGap = chance(rng, 0.5);
  const slots: SelectGap[] = [];
  const S = (want: string, msg: string) => { slots.push(sg(want, msg)); return `\\slot{${slots.length - 1}}`; };
  const A = (want: string) => { slots.push(ag(want)); return `\\slot{${slots.length - 1}}`; };
  let tex: string, instr: string, expl: string;
  if (level < 3) {
    const lhs = leftGap ? S(s[k], "Links steht die gesuchte Seite – die, die dem Winkel gegenüberliegt.") : s[k];
    const q1 = sqGap === 1 ? S(s[i], "Rechts stehen die beiden anderen Seiten.") : s[i];
    const q2 = sqGap === 2 ? S(s[j], "Rechts stehen die beiden anderen Seiten.") : s[j];
    const p1 = prGap === 1 ? S(s[i], "Im Produkt stehen dieselben beiden Seiten wie in den Quadraten.") : s[i];
    const p2 = prGap === 2 ? S(s[j], "Im Produkt stehen dieselben beiden Seiten wie in den Quadraten.") : s[j];
    tex = `${lhs}^2 = ${q1}^2 + ${q2}^2 - 2 \\cdot ${p1} \\cdot ${p2} \\cdot \\cos(${A(G[k])})`;
    instr = "Ergänze den Kosinussatz für die markierte Seite.";
    expl = `${s[k]}² = ${s[i]}² + ${s[j]}² − 2 · ${s[i]} · ${s[j]} · cos(${G[k]})`;
  } else {
    const ang = A(G[k]);
    const q1 = sqGap === 1 ? S(s[i], "Im Zähler stehen zuerst die Quadrate der beiden Seiten am Winkel.") : s[i];
    const q2 = sqGap !== 1 ? S(s[j], "Im Zähler stehen zuerst die Quadrate der beiden Seiten am Winkel.") : s[j];
    const minus = S(s[k], "Abgezogen wird das Quadrat der Seite gegenüber dem Winkel.");
    const p1 = prGap === 1 ? S(s[i], "Im Nenner stehen die beiden Seiten, die den Winkel einschließen.") : s[i];
    const p2 = prGap === 2 ? S(s[j], "Im Nenner stehen die beiden Seiten, die den Winkel einschließen.") : s[j];
    tex = `\\cos(${ang}) = \\frac{${q1}^2 + ${q2}^2 - ${minus}^2}{2 \\cdot ${p1} \\cdot ${p2}}`;
    instr = "Ergänze den Kosinussatz für den Winkel gegenüber der markierten Seite, nach dem Kosinus umgestellt.";
    expl = `cos(${G[k]}) = (${s[i]}² + ${s[j]}² − ${s[k]}²) : (2 · ${s[i]} · ${s[j]})`;
  }
  const retryTxt = level < 3
    ? `Der Winkel liegt zwischen ${s[i]} und ${s[j]}. Ihre Quadrate stehen rechts, ihr Produkt im Korrekturterm.`
    : `Der Winkel liegt zwischen ${s[i]} und ${s[j]}. Ihre Quadrate stehen im Zähler, ihr Produkt im Nenner.`;
  return {
    steps: [hr(retryTxt, st(instr, [fig, M(tex, slots)], `Die markierte Seite ${s[k]} liegt einem Winkel gegenüber. Welche zwei Seiten schließen diesen Winkel ein?`, expl, [
      W("Zuordnen", `${s[k]} liegt ${G[k]} gegenüber; ${G[k]} wird von ${s[i]} und ${s[j]} eingeschlossen.`),
      W("Formel", expl),
    ]))],
  };
}

// kosinussatz-seite ----------------------------------------------------------------------

function cosSideWrongs(x: number, y: number, g: number): Wrong[] {
  const c2 = x * x + y * y - 2 * x * y * cosD(g);
  return [
    { v: c2, msg: "Das ist erst das Quadrat der Seite. Zieh noch die Wurzel.", code: "kosinussatz.wurzel", tag: "Wurzel vergessen" },
    { v: Math.sqrt(x * x + y * y), msg: "Das ist Pythagoras – der Korrekturterm − 2 · … · cos fehlt.", code: "kosinussatz.pythagoras" },
    { v: Math.sqrt(x * x + y * y + 2 * x * y * cosD(g)), msg: "Im Kosinussatz wird 2 · … · cos abgezogen, nicht addiert.", code: "kosinussatz.vorzeichen" },
    { v: Math.sqrt(Math.abs((x * x + y * y - 2 * x * y) * cosD(g))), msg: "Punkt vor Strich: Erst 2 · " + fmt(x) + " · " + fmt(y) + " · cos berechnen, dann abziehen.", code: "kosinussatz.reihenfolge", tag: "Reihenfolge" },
    rad(Math.sqrt(Math.max(0, x * x + y * y - 2 * x * y * Math.cos(g)))),
  ];
}

function kosinussatzSeite(level: Level, rng: Rng): Draft {
  const N = chance(rng, 0.7) ? STD : names(pick(rng, OTHER_SETS));
  const { s, G } = N;
  const k = level === 1 ? 2 : randInt(rng, 0, 2);
  const [i, j] = [0, 1, 2].filter((x) => x !== k);
  const x = d1(rng, 3, 12), y = retry(() => d1(rng, 3, 12), (v) => Math.abs(v - x) > 0.6);
  const g = level === 2 ? randInt(rng, 95, 150) : level === 1 ? acute(rng, 25, 85) : randInt(rng, 30, 140);
  const z = lawCos(x, y, g);
  const S = [0, 0, 0]; S[i] = x; S[j] = y; S[k] = z;
  const [A0, A1, A2] = triAngles(S[0], S[1], S[2]);
  const Aall = [A0, A1, A2];
  const fig = triFig({ alpha: A0, beta: A1, names: N.P, sides: [0, 1, 2].map((q) => (q === k ? s[q] : u(S[q], "cm"))), angles: [0, 1, 2].map((q) => (q === k ? `${g}°` : level === 3 ? N.G[q] : null)), rotate: pick(rng, [0, 0, 15, 345]) });
  const content: Content[] = [fig, text(`${s[k]} ≈ `, rnum(z, 1, { unit: "cm", wrong: cosSideWrongs(x, y, g) }))];
  const worked: WorkedLine[] = [
    W("Ansatz", `${s[k]}² = (${fmt(x)} cm)² + (${fmt(y)} cm)² − 2 · ${fmt(x)} cm · ${fmt(y)} cm · cos(${g}°)`),
    W("Rechnen", `${s[k]}² ≈ ${fmt(roundTo(z * z, 3))} cm² → ${s[k]} ≈ ${ur(z, 1, "cm")}`),
  ];
  let instr = `Berechne ${s[k]}. Runde auf Zehntel.`;
  if (level === 3) {
    const known = new Set(["s" + i, "s" + j, "a" + k]);
    const Aex = [...Aall]; Aex[k] = g;
    for (const q of [i, j]) {
      content.push(text(`${G[q]} ≈ `, rnum(Aall[q], 1, { unit: "°", wrong: [
        { v: Aall[3 - q - k], msg: `Das ist ${G[3 - q - k]}. ${G[q]} liegt ${s[q]} gegenüber.`, code: "kosinussatz.paar" },
        ...(Aall[q] > 90 ? [{ v: 180 - Aall[q], msg: "Der Sinussatz liefert nur den spitzen Winkel – hier ist der Winkel stumpf. Nimm den Kosinussatz.", code: "sinussatz.stumpf" }] : []),
        ...triNear(S, Aex, known, "a" + q),
      ] })));
    }
    const zu = `${fix(z, 3)}…`;
    worked.push(
      W(`Winkel ${G[i]}`, `cos(${G[i]}) = ((${fmt(S[j])} cm)² + (${zu} cm)² − (${fmt(S[i])} cm)²) : (2 · ${fmt(S[j])} cm · ${zu} cm) → ${G[i]} ≈ ${deg(Aall[i])} (mit ungerundetem ${s[k]})`),
      W(`Winkel ${G[j]}`, `${G[j]} = 180° − ${g}° − ${fix(Aall[i], 3)}…° ≈ ${deg(Aall[j])}`),
    );
    instr = "Berechne die fehlende Seite und die beiden fehlenden Winkel. Runde auf Zehntel.";
  }
  const retryTxt = `Setze ${fmt(x)} cm, ${fmt(y)} cm und den Winkel ${g}° in den Kosinussatz ein. Stelle ihn nach ${s[k]}² um.`;
  const steps: Step[] = [hr(retryTxt, st(instr, content, level === 3 ? `Du kennst ${fmt(x)} cm, ${fmt(y)} cm und den Winkel ${g}° dazwischen. Wie bekommst du ${s[k]}, und warum liefert der Sinussatz nur den spitzen Winkel?` : `Die Seite ${s[k]} liegt dem Winkel ${g}° gegenüber: Welche zwei Seiten bilden diesen Winkel?`, worked.map((w) => w.text.replace(/\.$/, "")).join("; "), worked))];
  if (level === 1) {
    steps.push(st(`Tim rechnet $${s[k]}^2 = (${fmt(x).replace(",", "{,}")}\\,\\text{cm})^2 + (${fmt(y).replace(",", "{,}")}\\,\\text{cm})^2 = ${fmt(roundTo(x * x + y * y, 2)).replace(",", "{,}")}\\,\\text{cm²}$, also $${s[k]} = ${fmt(roundTo(Math.sqrt(x * x + y * y), 1)).replace(",", "{,}")}\\,\\text{cm}$. Was fehlt?`, [
      choiceWith(rng, `Der Korrekturterm ${F(`−2 · ${fmt(x)} cm · ${fmt(y)} cm · cos(${g}°)`)}; außerdem muss am Ende die Wurzel gezogen werden.`, [
        { option: "Nichts, das ist richtig.", message: "Ohne den Korrekturterm wäre das nur der Satz des Pythagoras – der gilt nur bei 90°." },
        { option: "Nur die Wurzel.", message: "Die Wurzel allein reicht nicht: Der Korrekturterm − 2 · … · cos fehlt." },
      ]),
    ], `Tim nutzt nur ${fmt(x)}² + ${fmt(y)}². Welcher Term mit cos(${g}°) fehlt, und was folgt danach?`, `Der Kosinussatz ist ${s[k]}² = (${fmt(x)} cm)² + (${fmt(y)} cm)² − 2 · ${fmt(x)} cm · ${fmt(y)} cm · cos(${g}°); erst dann die Wurzel.`, [
      W("Pythagoras", "c² = a² + b² gilt nur, wenn der eingeschlossene Winkel 90° ist."),
      W("Kosinussatz", `Hier ist der Winkel ${g}°: Der Korrekturterm −2 · ${fmt(x)} cm · ${fmt(y)} cm · cos(${g}°) kommt dazu.`),
    ]));
  }
  return { steps };
}

// kosinussatz-winkel -------------------------------------------------------------------------

function intTri(rng: Rng, kind: "acute" | "obtuse"): [number, number, number] {
  return retry(() => {
    const a = randInt(rng, 3, 15), b = randInt(rng, 3, 15), c = randInt(rng, Math.max(a, b) + 1, a + b - 1);
    return [a, b, c] as [number, number, number];
  }, ([a, b, c]) => c < a + b && c > Math.max(a, b) && a !== b && (kind === "acute" ? c * c < a * a + b * b - 4 : c * c > a * a + b * b + 4));
}

function kosinussatzWinkel(level: Level, rng: Rng): Draft {
  const N = chance(rng, 0.7) ? STD : names(pick(rng, OTHER_SETS));
  const { s, G } = N;
  const [x, y, z] = intTri(rng, level === 2 ? "obtuse" : level === 1 ? "acute" : pick(rng, ["acute", "obtuse"]));
  const k = randInt(rng, 0, 2);
  const [i, j] = [0, 1, 2].filter((q) => q !== k);
  const S = [0, 0, 0]; S[i] = x; S[j] = y; S[k] = z;
  const ang = triAngles(S[0], S[1], S[2]);
  const cosK = (x * x + y * y - z * z) / (2 * x * y);
  const fig = triFig({ alpha: ang[0], beta: ang[1], names: N.P, sides: S.map((v) => u(v, "cm")), angles: [0, 1, 2].map((q) => (level === 3 || q === k ? G[q] : null)), rotate: pick(rng, [0, 0, 15, 345]) });
  const angWrong: Wrong[] = [
    { v: acosD((x * x + y * y + z * z) / (2 * x * y)) || -1, msg: "Das Quadrat der gegenüberliegenden Seite wird abgezogen.", code: "kosinussatz.vorzeichen" },
    { v: 180 - ang[k], msg: `Achte auf das Vorzeichen von cos(${G[k]}).`, code: "kosinussatz.stumpf" },
    rad(Math.acos(cosK)),
  ];
  if (level === 1) {
    const retryTxt = `Rechne zuerst ${x}² + ${y}² − ${z}² = ${fmt(x * x + y * y - z * z)}. Teile das Ergebnis dann durch 2 · ${x} · ${y}.`;
    return {
      steps: [hr(retryTxt, st(`Berechne ${F(`cos(${G[k]})`)} (auf Tausendstel) und dann ${F(G[k])} (auf Zehntelgrad).`, [
        fig,
        M(`\\cos(${G[k]}) = \\frac{${x}^2 + ${y}^2 - ${z}^2}{2 \\cdot ${x} \\cdot ${y}} \\approx \\slot{0}`, [rnum(cosK, 3, { signed: true, wrong: [{ v: (x * x + y * y + z * z) / (2 * x * y), msg: "Das Quadrat der gegenüberliegenden Seite wird abgezogen.", code: "kosinussatz.vorzeichen" }, { v: x * x + y * y - z * z, msg: "Noch durch 2 · " + x + " · " + y + " teilen.", code: "kosinussatz.nenner" }] })]),
        text(`${G[k]} ≈ `, rnum(ang[k], 1, { unit: "°", wrong: [...angWrong, near(acosD(roundTo(cosK, 3)))] })),
      ], `Die Seite ${s[k]} = ${z} cm liegt ${G[k]} gegenüber. Welches Quadrat wird im Zähler abgezogen?`, `cos(${G[k]}) ≈ ${fix(cosK, 3)} → ${G[k]} ≈ ${deg(ang[k])}`, [
        W("Einsetzen", `cos(${G[k]}) = (${x * x} + ${y * y} − ${z * z}) : ${2 * x * y} = ${fmt(x * x + y * y - z * z)} : ${2 * x * y} ≈ ${fix(cosK, 4)}`),
        W("Winkel", `${G[k]} = cos⁻¹(${fix(cosK, 4)}…) ≈ ${deg(ang[k])}`),
      ]))],
    };
  }
  if (level === 2) {
    const retryTxt = `Rechne zuerst ${x}² + ${y}² − ${z}² = ${fmt(x * x + y * y - z * z)}. Teile das Ergebnis dann durch 2 · ${x} · ${y}.`;
    const steps: Step[] = [hr(retryTxt, st(`Berechne den Winkel ${G[k]}. Runde auf Zehntelgrad.`, [fig, text(`${G[k]} ≈ `, rnum(ang[k], 1, { unit: "°", wrong: angWrong }))],
      `Die Seiten ${x} cm, ${y} cm und ${z} cm sind gegeben. Stelle den Kosinussatz nach cos(${G[k]}) um.`, `cos(${G[k]}) ≈ ${fix(cosK, 4)} → ${G[k]} ≈ ${deg(ang[k])}`, [
        W("Umstellen", `cos(${G[k]}) = (${s[i]}² + ${s[j]}² − ${s[k]}²) : (2 · ${s[i]} · ${s[j]}) = ${fmt(x * x + y * y - z * z)} : ${2 * x * y} ≈ ${fix(cosK, 4)}`),
        W("Winkel", `${G[k]} = cos⁻¹(${fix(cosK, 4)}…) ≈ ${deg(ang[k])} – stumpf, weil cos(${G[k]}) < 0`),
      ]))];
    steps.push(st(`Woran erkennst du, dass ${G[k]} stumpf ist?`, [
      choiceWith(rng, `${F(`cos(${G[k]})`)} ist negativ.`, [
        { option: `Weil ${G[k]} die längste Seite gegenüberliegt.`, message: "Der größte Winkel ist zwar stumpf, aber die Rechnung zeigt es am Vorzeichen des Kosinus." },
        { option: `Weil ${G[k]} größer als 45° ist.`, message: "Auch spitze Winkel können größer als 45° sein – entscheidend ist das Vorzeichen." },
      ]),
    ], `Woran erkennst du am Vorzeichen von cos(${G[k]}) relativ zu 90°, ob ${G[k]} spitz oder stumpf ist?`, `cos(${G[k]}) ≈ ${fix(cosK, 4)} < 0 → ${G[k]} ≈ ${deg(ang[k])} ist stumpf.`, [
      W("Kosinussatz", "Der Kosinus eines stumpfen Winkels ist negativ (Einheitskreis: links der y-Achse)."),
      W("Ergebnis", `cos(${G[k]}) ≈ ${fix(cosK, 4)} < 0, also ${G[k]} ≈ ${deg(ang[k])}.`),
    ]));
    return { steps };
  }
  const order = [0, 1, 2];
  const cells = order.map((q, idx) => {
    const wr: Wrong[] = [];
    void idx;
    wr.push({ v: 180 - ang[q], msg: "Achte auf das Vorzeichen des Kosinus.", code: "kosinussatz.stumpf" }, ...triNear(S, ang, new Set(["s0", "s1", "s2"]), "a" + q));
    return [rnum(ang[q], 1, { unit: "°", wrong: wr })] as Inline[];
  });
  const retryTxt = `Im Zähler steht ${x}² + ${y}² − ${z}² = ${fmt(x * x + y * y - z * z)}, im Nenner 2 · ${x} · ${y}. Rechne damit zuerst cos(${G[k]}) aus.`;
  return {
    steps: [hr(retryTxt, st("Berechne alle drei Winkel. Runde auf Zehntelgrad und kontrolliere mit der Winkelsumme.", [fig, tbl(G.map((g) => [g]), [cells])],
      `Beginne mit dem Winkel gegenüber der längsten Seite ${s[k]} = ${z} cm. Welchen Winkel liefert danach der Kosinussatz, welchen zuletzt die Winkelsumme?`,
      G.map((g, q) => `${g} ≈ ${deg(ang[q])}`).join(", "), [
        W("Größter Winkel", `${G[k]} liegt der längsten Seite ${s[k]} gegenüber: cos(${G[k]}) ≈ ${fix(cosK, 4)} → ${G[k]} ≈ ${deg(ang[k])}`),
        W("Zweiter Winkel", `${G[i]} = cos⁻¹((${s[j]}² + ${s[k]}² − ${s[i]}²) : (2 · ${s[j]} · ${s[k]})) ≈ ${deg(ang[i])}`),
        W("Kontrolle", `${G[j]} = 180° − ${deg(ang[k])} − ${deg(ang[i])} ≈ ${deg(ang[j])}; Summe 180°.`),
      ]))],
  };
}

// kosinussatz-pythagoras -----------------------------------------------------------------

const TRIPLES: [number, number, number][] = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41], [12, 35, 37]];

function kosinussatzPythagoras(level: Level, rng: Rng): Draft {
  const N = chance(rng, 0.6) ? STD : names(pick(rng, OTHER_SETS));
  const { s, G } = N;
  const k = randInt(rng, 0, 2);
  const [i, j] = [0, 1, 2].filter((q) => q !== k);
  if (level === 1) {
    const [p, q, r] = retry(() => { const t = pick(rng, TRIPLES); const f = randInt(rng, 1, 3); return [t[0] * f, t[1] * f, t[2] * f]; }, (t) => t[2] <= 45);
    const [x, y] = chance(rng, 0.5) ? [p, q] : [q, p];
    return {
      steps: [st(`Setze ${F(`${G[k]} = 90°`)} in den Kosinussatz ein.`, [
        text(`Im Dreieck ist ${s[i]} = ${x} cm, ${s[j]} = ${y} cm und ${G[k]} = 90°.`),
        M(`\\cos(90^\\circ) = \\slot{0}`, [xnum(0, { wrong: [{ v: 1, msg: "cos(0°) = 1 – bei 90° liegt der Punkt am Einheitskreis ganz oben.", code: "kosinussatz.cos90" }] })]),
        M(`${s[k]}^2 = ${x}^2 + ${y}^2 - 2 \\cdot ${x} \\cdot ${y} \\cdot \\cos(90^\\circ) = \\slot{0}`, [xnum(r * r, { wrong: [{ v: x * x + y * y - 2 * x * y, msg: "cos(90°) ist 0 – der ganze Korrekturterm fällt weg.", code: "kosinussatz.cos90" }] })]),
        M(`${s[k]} = \\slot{0}\\,\\text{cm}`, [xnum(r, { wrong: [{ v: r * r, msg: "Zieh noch die Wurzel.", code: "kosinussatz.wurzel" }, { v: x + y, msg: "Die Seiten addieren sich nicht einfach.", code: "trig.pythagoras" }] })]),
      ], "Wie groß ist cos(90°)? Was bleibt dann vom Kosinussatz übrig?", `cos(90°) = 0 → ${s[k]}² = ${x}² + ${y}² = ${r * r} → ${s[k]} = ${r} cm (Satz des Pythagoras)`, [
        W("Korrekturterm", "cos(90°) = 0, also fällt 2 · … · cos(90°) weg."),
        W("Pythagoras", `${s[k]}² = ${x * x} + ${y * y} = ${r * r}, ${s[k]} = ${r} cm`),
      ])],
    };
  }
  const SIGN = ["positiv", "negativ", "null"];
  const CMP = ["kleiner als", "gleich", "größer als"];
  const KIND = ["spitz", "rechtwinklig", "stumpf"];
  if (level === 2) {
    const g = pick(rng, [randInt(rng, 20, 85), randInt(rng, 95, 160)]);
    const acuteG = g < 90;
    if (chance(rng, 0.5)) {
      return {
        steps: [st(`Im Kosinussatz ${F(`${s[k]}² = ${s[i]}² + ${s[j]}² − 2 · ${s[i]} · ${s[j]} · cos(${G[k]})`)} ist ${F(`${G[k]} = ${g}°`)}. Ergänze.`, [
          text(`${F(`cos(${G[k]})`)} ist `, sgap(SIGN, acuteG ? "positiv" : "negativ", { [acuteG ? "negativ" : "positiv"]: `${acuteG ? "Spitze" : "Stumpfe"} Winkel haben einen ${acuteG ? "positiven" : "negativen"} Kosinus.`, null: "Nur bei 90° ist der Kosinus null." }), "."),
          text(`${F(`${s[k]}²`)} ist `, sgap(CMP, acuteG ? "kleiner als" : "größer als", { [acuteG ? "größer als" : "kleiner als"]: "Überlege: Wird etwas abgezogen oder – wegen des Minus vor einem negativen Term – addiert?", gleich: "Gleich wäre es nur bei 90°." }), ` ${F(`${s[i]}² + ${s[j]}²`)}.`),
        ], `Bei ${g}°: Welches Vorzeichen hat cos(${g}°), und wird der Korrekturterm deshalb abgezogen oder addiert?`, acuteG ? `cos(${g}°) > 0: Es wird etwas abgezogen, also ${s[k]}² < ${s[i]}² + ${s[j]}².` : `cos(${g}°) < 0: − 2 · … · cos(${G[k]}) ist positiv, also ${s[k]}² > ${s[i]}² + ${s[j]}².`, [
          W("Vorzeichen", `${g}° ist ${acuteG ? "spitz" : "stumpf"} → cos(${G[k]}) ${acuteG ? "> 0" : "< 0"}`),
          W("Folgerung", acuteG ? "Der Korrekturterm wird abgezogen: kleiner als bei Pythagoras." : "Der Korrekturterm ist negativ, abgezogen wird also addiert: größer als bei Pythagoras."),
        ])],
      };
    }
    const bigger = !acuteG;
    return {
      steps: [st(`In einem Dreieck gilt ${s[k]}² ${bigger ? ">" : "<"} ${s[i]}² + ${s[j]}². Ergänze.`, [
        text(`${F(`cos(${G[k]})`)} ist `, sgap(SIGN, bigger ? "negativ" : "positiv", { [bigger ? "positiv" : "negativ"]: "Vergleiche mit dem Kosinussatz: Welches Vorzeichen muss der Korrekturterm haben?", null: "Null wäre es nur bei Gleichheit." }), "."),
        text(`${G[k]} ist `, sgap(KIND, bigger ? "stumpf" : "spitz", { [bigger ? "spitz" : "stumpf"]: "Schau auf das Vorzeichen des Kosinus.", rechtwinklig: "Rechtwinklig nur bei Gleichheit (Pythagoras)." }), "."),
      ], `Vergleiche mit dem Kosinussatz: Wann wird die linke Seite größer als die Summe der Quadrate, wann gilt 90°?`, bigger ? `Größer → − 2 · … · cos(${G[k]}) > 0 → cos(${G[k]}) < 0 → stumpf.` : `Kleiner → cos(${G[k]}) > 0 → spitz.`, [
        W("Vergleich", bigger ? `Links steht mehr als ${s[i]}² + ${s[j]}²: Der Term − 2 · ${s[i]} · ${s[j]} · cos(${G[k]}) muss positiv sein.` : "Links steht weniger: Es wird etwas Positives abgezogen."),
        W("Winkel", bigger ? `Also cos(${G[k]}) < 0 – der Winkel ist stumpf.` : `Also cos(${G[k]}) > 0 – der Winkel ist spitz.`),
      ])],
    };
  }
  const kind = pick(rng, ["acute", "obtuse", "right"]);
  let tri: [number, number, number];
  if (kind === "right") { const t = pick(rng, TRIPLES.slice(0, 5)); const f = randInt(rng, 1, 2); tri = [t[0] * f, t[1] * f, t[2] * f]; }
  else tri = intTri(rng, kind as "acute" | "obtuse");
  const [x, y, z] = chance(rng, 0.5) ? tri : [tri[1], tri[0], tri[2]];
  const shown = shuffle(rng, [x, y, z]);
  const want = kind === "right" ? "rechtwinklig" : kind === "acute" ? "spitz" : "stumpf";
  // je Eingabe eine eigene Zeile (F108): sonst reißt „Quadrat der längsten Seite“ beim Umbruch vom Feld davor ab;
  // zählt wie die frühere gemeinsame Zeile
  const sumGap = xnum(x * x + y * y, { wrong: [{ v: (x + y) ** 2, msg: "Erst quadrieren, dann addieren.", code: "quadrat" }] });
  const sqGap = xnum(z * z, { wrong: [{ v: 2 * z, msg: "Quadrieren heißt mit sich selbst malnehmen, nicht verdoppeln.", code: "quadrat" }] });
  const sumAndSquare: Content[] = [
    keyLike(text("Summe der Quadrate der beiden anderen Seiten: ", sumGap), text("Summe der Quadrate der beiden anderen Seiten: ", sumGap, "     Quadrat der längsten Seite: ", sqGap)),
    keyless(text("Quadrat der längsten Seite: ", sqGap)),
  ];
  const retryTxt = `Rechne zuerst ${shown[0]}², ${shown[1]}² und ${shown[2]}² aus. Die größte dieser drei Zahlen gehört zur längsten Seite.`;
  return {
    steps: [hr(retryTxt, st(`Ein Dreieck hat die Seiten ${shown[0]} cm, ${shown[1]} cm und ${shown[2]} cm. Entscheide, welche Art der größte Winkel hat.`, [
      text("längste Seite: ", xnum(z, { unit: "cm", wrong: [{ v: Math.min(x, y), msg: "Das ist die kürzeste Seite.", code: "laengste" }] })),
      ...sumAndSquare,
      text("Der größte Winkel ist ", sgap(KIND, want, Object.fromEntries(KIND.filter((o) => o !== want).map((o) => [o, "Vergleiche das Quadrat der längsten Seite mit der Summe der beiden anderen Quadrate."]))), "."),
    ], `Die längste Seite ist ${z} cm. Vergleiche ${z}² mit ${x}² + ${y}²: Ist sie größer, gleich oder kleiner?`,
    `${x * x + y * y} ${z * z < x * x + y * y ? ">" : z * z > x * x + y * y ? "<" : "="} ${z * z} → ${want}`, [
      W("Quadrate", `${x}² + ${y}² = ${x * x + y * y}, ${z}² = ${z * z}`),
      // Kontrolle (F108, fraglich): maßstäbliches Dreieck erst im Lösungsweg – in der Aufgabe würde es die Winkelart verraten
      { ...W("Vergleich: γ liegt der längsten Seite gegenüber", z * z === x * x + y * y ? "Gleich: cos(γ) = 0, rechter Winkel γ." : z * z < x * x + y * y ? "Das Quadrat der längsten Seite ist kleiner: cos(γ) > 0, γ ist spitz." : "Das Quadrat der längsten Seite ist größer: cos(γ) < 0, γ ist stumpf."), show: [kindFig(x, y, z)] },
    ]))],
  };
}

/** Maßstäbliches Dreieck mit den drei Seiten, der größte Winkel (gegenüber z) markiert und gerundet beschriftet */
function kindFig(x: number, y: number, z: number): Content {
  const [al, be, ga] = triAngles(x, y, z);
  // knapper Rand: die Zeichnung im Lösungsweg nicht in viel Leerraum stellen (die Anzeige ergänzt Platz für überstehende Beschriftungen)
  return fit(triFig({ alpha: al, beta: be, names: ["A", "B", "C"], sides: [`${x} cm`, `${y} cm`, `${z} cm`], angles: [null, null, Math.abs(ga - 90) < 1e-6 ? "90°" : `≈ ${Math.round(ga)}°`] }).items, { margin: 0.35 });
}

// allgdreieck-strategie ------------------------------------------------------------------

type Case = "SSS" | "SWS" | "WSW" | "SsW";
function caseData(rng: Rng, cs: Case) {
  const t = newTri(rng, { obtuse: chance(rng, 0.3) });
  const { s, G } = t.N;
  const sides: (string | null)[] = [null, null, null], angles: (string | null)[] = [null, null, null];
  const k = randInt(rng, 0, 2);
  const [i, j] = [0, 1, 2].filter((q) => q !== k);
  const givenTxt: string[] = [];
  const S = (q: number) => { sides[q] = u(t.S[q], "cm", 1); givenTxt.push(`${s[q]} = ${u(t.S[q], "cm", 1)}`); };
  const A = (q: number) => { angles[q] = `${t.A[q]}°`; givenTxt.push(`${G[q]} = ${t.A[q]}°`); };
  let plan: string[] = [];
  let groups: number[][] | undefined;
  if (cs === "SSS") { S(0); S(1); S(2); const big = [0, 1, 2].sort((p, q) => t.A[q] - t.A[p]); plan = [`${G[big[0]]} mit dem Kosinussatz`, `${G[big[1]]} mit dem Sinussatz`, `${G[big[2]]} mit dem Winkelsummensatz`]; }
  if (cs === "SWS") { S(i); S(j); A(k); plan = [`${s[k]} mit dem Kosinussatz`, `${G[i]} mit dem Kosinussatz`, `${G[j]} mit dem Winkelsummensatz`]; }
  if (cs === "WSW") { S(k); A(i); A(j); plan = [`${G[k]} mit dem Winkelsummensatz`, `${s[i]} mit dem Sinussatz`, `${s[j]} mit dem Sinussatz`]; groups = [[1, 2]]; }
  if (cs === "SsW") {
    const big = t.A[i] > t.A[j] ? i : j, small = big === i ? j : i;
    S(big); S(small); A(big);
    plan = [`${G[small]} mit dem Sinussatz`, `${G[k]} mit dem Winkelsummensatz`, `${s[k]} mit dem Sinussatz`];
  }
  return { t, sides, angles, givenTxt, plan, groups };
}

const FIRST: Record<Case, string> = { SSS: "Kosinussatz", SWS: "Kosinussatz", WSW: "Winkelsummensatz", SsW: "Sinussatz" };
const FIRST_WHY: Record<Case, string> = {
  SSS: "Drei Seiten, kein Winkel: Nur der Kosinussatz liefert einen ersten Winkel.",
  SWS: "Zwei Seiten und der eingeschlossene Winkel: Der Kosinussatz liefert die dritte Seite.",
  WSW: "Zur gegebenen Seite fehlt der Gegenwinkel – den liefert zuerst die Winkelsumme.",
  SsW: "Eine Seite mit ihrem Gegenwinkel ist ein vollständiges Paar: Der Sinussatz liefert den zweiten Winkel.",
};

function strategie(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const cs = pick(rng, ["SSS", "SWS", "WSW", "SsW"] as Case[]);
    const d = caseData(rng, cs);
    const fig = triFig({ alpha: d.t.A[0], beta: d.t.A[1], names: d.t.N.P, sides: d.sides, angles: d.angles, rotate: pick(rng, [0, 15, 345]) });
    const intro = text(`Gegeben: ${d.givenTxt.join(", ")}.`);
    if (level === 1) {
      const opts = ["Kosinussatz", "Sinussatz", "Winkelsummensatz"];
      const node = choiceWith(rng, FIRST[cs], opts.filter((o) => o !== FIRST[cs]).map((o) => ({ option: o, message: o === "Sinussatz" ? "Für den Sinussatz brauchst du ein vollständiges Paar aus Seite und Gegenwinkel. Gibt es das?" : o === "Kosinussatz" ? "Der Kosinussatz braucht drei Seiten oder zwei Seiten mit dem eingeschlossenen Winkel." : "Für die Winkelsumme brauchst du zwei Winkel." })));
      return {
        steps: [st("Womit beginnst du, um das Dreieck zu berechnen?", [intro, fig, node], `Gibt es zu ${d.givenTxt[0]} einen Gegenwinkel, oder sind zwei Winkel bekannt?`, FIRST_WHY[cs], [
          W("Fall", `Gegeben ist der Fall ${cs === "SsW" ? "SsW (Winkel gegenüber der größeren Seite)" : cs}.`),
          W("Erster Schritt", FIRST_WHY[cs]),
        ])],
      };
    }
    const perm = retry(() => shuffle(rng, [0, 1, 2]), (p) => p[0] !== 0);
    const node: Content = { t: "sort", items: perm.map((q) => d.plan[q]), answer: [0, 1, 2].map((q) => perm.indexOf(q)), direction: "Schritt 1 bis Schritt 3", ...(d.groups ? { groups: d.groups.map((g) => g.map((q) => perm.indexOf(q))) } : {}) };
    return {
      steps: [st("Lege einen Schrittplan: In welcher Reihenfolge berechnest du die fehlenden Stücke?", [intro, fig, node], `Gegeben sind ${d.givenTxt.join(", ")}. Welcher Schritt darf nur diese und schon berechnete Größen benutzen?`, d.plan.join(" → "), [
        W("Start", FIRST_WHY[cs]),
        W("Plan", d.plan.join(" → ")),
      ])],
    };
  }
  const kind = pick(rng, [pick(rng, ["eindeutig", "eindeutig-ssw"]), "zwei", pick(rng, ["keins-ssw", "keins-sss"]), "form"]);
  const al = acute(rng, 25, 60);
  let given = "", ans = "", why = "", tip = "";
  if (kind === "eindeutig") { const cs = pick(rng, ["SWS", "SSS", "WSW"] as Case[]); const d = caseData(rng, cs); given = d.givenTxt.join(", "); tip = cs === "SSS" ? "Drei Seiten sind gegeben. Wie hängt die längste Seite mit der Summe der beiden anderen zusammen?" : `Welche Seiten und Winkel sind gegeben, und wie liegen sie zueinander? Liegt ein Winkel zwischen zwei gegebenen Seiten?`; ans = "Das Dreieck ist eindeutig bestimmt."; why = `Fall ${cs}: Kongruenzsatz – genau ein Dreieck.`; }
  if (kind === "zwei") { const b = d1(rng, 6, 12); const a = roundTo(d1(rng, b * sinD(al) + 0.5, b - 0.5), 1); given = `a = ${u(a, "cm")}, b = ${u(b, "cm")}, α = ${al}°`; tip = `Welche Seite liegt α = ${al}° gegenüber? Vergleiche sie mit b und rechne mit dem Sinussatz den Sinus des Winkels aus, der b gegenüberliegt.`; ans = "Es kann zwei verschiedene Dreiecke geben."; why = `α liegt der kleineren Seite a gegenüber und b · sin(α) ≈ ${fix(b * sinD(al), 2)} < a: sin(β) < 1, zwei Winkel β möglich.`; if (!(a > b * sinD(al) + 0.1 && a < b - 0.1)) return strategie(level, rng); }
  if (kind === "keins-ssw") { const b = d1(rng, 6, 12); const a = d1(rng, 1.5, Math.max(1.6, b * sinD(al) - 0.4)); if (a >= b * sinD(al) - 0.1) return strategie(level, rng); given = `a = ${u(a, "cm")}, b = ${u(b, "cm")}, α = ${al}°`; tip = `Welche Seite liegt α = ${al}° gegenüber? Vergleiche sie mit b und rechne mit dem Sinussatz den Sinus des Winkels aus, der b gegenüberliegt.`; ans = "Es gibt kein solches Dreieck."; why = `sin(β) = b · sin(α) : a ≈ ${fix((b * sinD(al)) / a, 2)} > 1 – unmöglich.`; }
  if (kind === "eindeutig-ssw") { const a = d1(rng, 6, 12); const b = d1(rng, 2.5, a - 0.8); given = `a = ${u(a, "cm")}, b = ${u(b, "cm")}, α = ${al}°`; tip = `Welche Seite liegt α = ${al}° gegenüber? Vergleiche sie mit b und rechne mit dem Sinussatz den Sinus des Winkels aus, der b gegenüberliegt.`; ans = "Das Dreieck ist eindeutig bestimmt."; why = "α liegt der größeren Seite a gegenüber (Fall SsW): Dann gibt es genau ein Dreieck."; }
  if (kind === "keins-sss") { const p = randInt(rng, 2, 6), q = randInt(rng, 2, 6), r = p + q + randInt(rng, 0, 3); const [a, b, c] = shuffle(rng, [p, q, r]); given = `a = ${a} cm, b = ${b} cm, c = ${c} cm`; tip = `Drei Seiten sind gegeben. Wie hängt die längste Seite mit der Summe der beiden anderen zusammen?`; ans = "Es gibt kein solches Dreieck."; why = `${p} + ${q} = ${p + q} ist nicht größer als ${r}: Die Dreiecksungleichung ist verletzt.`; }
  if (kind === "form") { const a1 = randInt(rng, 30, 80), a2 = randInt(rng, 30, 80); if (a1 + a2 >= 160) return strategie(level, rng); given = `α = ${a1}°, β = ${a2}°, γ = ${180 - a1 - a2}°`; tip = "Zähle ab, wie viele Seitenlängen und wie viele Winkel gegeben sind. Reicht das, um eine Länge festzulegen?"; ans = "Die Angaben legen nur die Form fest, nicht die Größe."; why = "Nur Winkel: Alle ähnlichen Dreiecke passen – die Größe ist offen."; }
  const opts = ["Das Dreieck ist eindeutig bestimmt.", "Es kann zwei verschiedene Dreiecke geben.", "Es gibt kein solches Dreieck.", "Die Angaben legen nur die Form fest, nicht die Größe."];
  const node = choiceWith(rng, ans, opts.filter((o) => o !== ans).map((o) => ({ option: o, message: "Prüfe den Fall: Welche Stücke sind gegeben, und wie liegen sie zueinander?" })));
  return {
    context: "strategie: " + kind,
    steps: [st(`Gegeben: ${given}. Was gilt?`, [node], tip, why, [
      W("Fall erkennen", given),
      W("Entscheiden", why),
    ])],
  };
}

// allgdreieck-vollstaendig ------------------------------------------------------------------

function vollstaendig(level: Level, rng: Rng): Draft {
  const N = STD;
  const { s: sn, G: gn } = N;
  const cs: Case = level === 1 ? "SWS" : level === 2 ? "SSS" : pick(rng, ["SWS", "SSS", "WSW", "SsW"]);
  let S: number[], A: number[];
  const given = new Set<string>();
  const plan: WorkedLine[] = [];
  const L = (q: number) => `${fix(S[q], 1)} cm`;
  let retryTxt = "";
  if (cs === "SSS") {
    const [x, y, z] = intTri(rng, pick(rng, ["acute", "obtuse"]));
    S = shuffle(rng, [x, y, z]); A = triAngles(S[0], S[1], S[2]); given.add("s0").add("s1").add("s2");
    const ord = [0, 1, 2].sort((p, q) => S[q] - S[p]);
    const [b0, b1, b2] = ord;
    retryTxt = `Die längste Seite ist ${fmt(Math.max(...S))} cm. Beginne mit ihrem Gegenwinkel über den Kosinussatz.`;
    const cosOf = (q: number) => { const [o1, o2] = [0, 1, 2].filter((x2) => x2 !== q); return `cos(${gn[q]}) = ((${fmt(S[o1])} cm)² + (${fmt(S[o2])} cm)² − (${fmt(S[q])} cm)²) : (2 · ${fmt(S[o1])} cm · ${fmt(S[o2])} cm) → ${gn[q]} ≈ ${deg(A[q])}`; };
    plan.push(W("Größter Winkel", cosOf(b0)), W("Zweiter Winkel", cosOf(b1)), W("Dritter Winkel", `${gn[b2]} = 180° − ${fix(A[b0], 3)}…° − ${fix(A[b1], 3)}…° ≈ ${deg(A[b2])}`));
  } else if (cs === "SWS") {
    const k = randInt(rng, 0, 2); const [i, j] = [0, 1, 2].filter((q) => q !== k);
    S = [0, 0, 0]; S[i] = d1(rng, 3, 12); S[j] = retry(() => d1(rng, 3, 12), (v) => Math.abs(v - S[i]) > 0.6);
    const g = randInt(rng, 30, 140); S[k] = lawCos(S[i], S[j], g); A = triAngles(S[0], S[1], S[2]); A[k] = g;
    given.add("s" + i).add("s" + j).add("a" + k);
    const big = S[i] > S[j] ? i : j, sm = big === i ? j : i;
    retryTxt = `Im Kosinussatz stehen ${fmt(S[i])} cm, ${fmt(S[j])} cm und ${g}°. Damit berechnest du zuerst die dritte Seite.`;
    plan.push(
      W("Dritte Seite", `${sn[k]}² = (${fmt(S[i])} cm)² + (${fmt(S[j])} cm)² − 2 · ${fmt(S[i])} cm · ${fmt(S[j])} cm · cos(${g}°) → ${sn[k]} ≈ ${L(k)}`),
      W("Winkel", `cos(${gn[big]}) = ((${fmt(S[sm])} cm)² + (${fix(S[k], 3)}… cm)² − (${fmt(S[big])} cm)²) : (2 · ${fmt(S[sm])} cm · ${fix(S[k], 3)}… cm) → ${gn[big]} ≈ ${deg(A[big])}`),
      W("Winkelsumme", `${gn[sm]} = 180° − ${g}° − ${fix(A[big], 3)}…° ≈ ${deg(A[sm])}`),
    );
  } else {
    const t = newTri(rng, { obtuse: chance(rng, 0.3) });
    S = [...t.S]; A = [...t.A];
    const k = randInt(rng, 0, 2); const [i, j] = [0, 1, 2].filter((q) => q !== k);
    S = S.map((v) => roundTo(v, 1));
    if (cs === "WSW") {
      given.add("s" + k).add("a" + i).add("a" + j); A = [...t.A]; const kk = S[k]; S = [0, 1, 2].map((q) => (q === k ? kk : (kk * sinD(A[q])) / sinD(A[k])));
      retryTxt = `Die Winkel ${A[i]}° und ${A[j]}° ergeben zusammen mit dem dritten 180°. Berechne zuerst den dritten Winkel.`;
      plan.push(W("Dritter Winkel", `${gn[k]} = 180° − ${A[i]}° − ${A[j]}° = ${A[k]}°`), ...[i, j].map((q) => W(`Seite ${sn[q]}`, `${sn[q]} = ${fmt(S[k])} cm · sin(${A[q]}°) : sin(${A[k]}°) ≈ ${L(q)}`)));
    } else {
      const big = A[i] > A[j] ? i : j, small = big === i ? j : i;
      given.add("s" + big).add("s" + small).add("a" + big); A[small] = asinD((S[small] * sinD(A[big])) / S[big]); A[k] = 180 - A[big] - A[small]; S[k] = (S[big] * sinD(A[k])) / sinD(A[big]);
      retryTxt = `Beginne mit dem Winkel gegenüber der kürzeren Seite ${fmt(S[small])} cm. Er kommt aus dem Sinussatz.`;
      plan.push(
        W("Sinussatz", `sin(${gn[small]}) = ${fmt(S[small])} cm · sin(${A[big]}°) : ${fmt(S[big])} cm → ${gn[small]} ≈ ${deg(A[small])} (spitz, weil ${sn[small]} < ${sn[big]})`),
        W("Winkelsumme", `${gn[k]} = 180° − ${A[big]}° − ${fix(A[small], 3)}…° ≈ ${deg(A[k])}`),
        W(`Seite ${sn[k]}`, `${sn[k]} = ${fmt(S[big])} cm · sin(${fix(A[k], 3)})…° : sin(${A[big]}°) ≈ ${L(k)}`),
      );
    }
  }
  const area = 0.5 * S[0] * S[1] * sinD(A[2]);
  /**
   * Flächeninhalt: Anmerkungswerte exakt aus den üblichen, in sich stimmigen Rechenwegen (gerundete Tabellenwerte,
   * SWS: KS + Summe · SS + Summe · 2× KS; SSS: KS, KS, Summe · KS, SS, Summe; SsW: SS, Summe, SS), je mit allen drei Formeln.
   */
  const areaNears = (): Wrong[] => {
    const r1 = (v: number) => roundTo(v, 1);
    const giv = (k: string) => given.has(k);
    const paths: Record<string, number>[] = [{}];
    const nS = [0, 1, 2].filter((q) => giv("s" + q)).length;
    const angC = (x: number, y: number, z: number) => acosD((x * x + y * y - z * z) / (2 * x * y));
    if (nS === 2) {
      const k = [0, 1, 2].find((q) => !giv("s" + q))!; const [i, j] = [0, 1, 2].filter((q) => q !== k);
      if (giv("a" + k)) {
        const sk = r1(lawCos(S[i], S[j], A[k])); const big = S[i] > S[j] ? i : j, sm = big === i ? j : i;
        const ab = r1(angC(S[sm], sk, S[big])); paths.push({ ["s" + k]: sk, ["a" + big]: ab, ["a" + sm]: r1(180 - A[k] - ab) });
        const as = r1(asinD(Math.min(1, (S[sm] * sinD(A[k])) / sk))); paths.push({ ["s" + k]: sk, ["a" + sm]: as, ["a" + big]: r1(180 - A[k] - as) });
        paths.push({ ["s" + k]: sk, ["a" + i]: r1(angC(S[j], sk, S[i])), ["a" + j]: r1(angC(S[i], sk, S[j])) });
        const ac = r1(angC(S[big], sk, S[sm])); paths.push({ ["s" + k]: sk, ["a" + sm]: ac, ["a" + big]: r1(180 - A[k] - ac) });
      } else {
        const bigA = [0, 1, 2].find((q) => giv("a" + q))!; const sm = [0, 1, 2].find((q) => q !== bigA && giv("s" + q))!;
        const as = r1(asinD(Math.min(1, (S[sm] * sinD(A[bigA])) / S[bigA]))); const ak = r1(180 - A[bigA] - as);
        paths.push({ ["a" + sm]: as, ["a" + k]: ak, ["s" + k]: r1((S[bigA] * sinD(ak)) / sinD(A[bigA])) });
        paths.push({ ["a" + sm]: as, ["a" + k]: ak, ["s" + k]: r1(lawCos(S[bigA], S[sm], ak)) });
      }
    }
    if (nS === 3) {
      const [b0, b1, b2] = [0, 1, 2].sort((p, q) => S[q] - S[p]);
      const opp = (q: number) => { const [o1, o2] = [0, 1, 2].filter((x) => x !== q); return angC(S[o1], S[o2], S[q]); };
      for (const [p1, p2, p3] of [[b0, b1, b2], [b0, b2, b1], [b1, b2, b0]]) { const u1 = r1(opp(p1)), u2 = r1(opp(p2)); paths.push({ ["a" + p1]: u1, ["a" + p2]: u2, ["a" + p3]: r1(180 - u1 - u2) }); }
      const x0 = r1(opp(b0));
      const y1 = r1(asinD(Math.min(1, (S[b1] * sinD(x0)) / S[b0]))); paths.push({ ["a" + b0]: x0, ["a" + b1]: y1, ["a" + b2]: r1(180 - x0 - y1) });
    }
    const out: Wrong[] = [];
    for (const p of paths) {
      const SS = [0, 1, 2].map((q) => p["s" + q] ?? (giv("s" + q) ? S[q] : r1(S[q]))), AA = [0, 1, 2].map((q) => p["a" + q] ?? (giv("a" + q) ? A[q] : r1(A[q])));
      for (const z of [0, 1, 2]) { const [x, y] = [0, 1, 2].filter((q) => q !== z); out.push(near(0.5 * SS[x] * SS[y] * sinD(AA[z]))); }
    }
    return out;
  };
  const cell = (key: string): Inline[] => {
    const q = Number(key[1]), isA = key[0] === "a";
    const v = isA ? A[q] : S[q];
    if (given.has(key)) return [isA ? deg(v, 1) : u(v, "cm", 1)];
    const wr: Wrong[] = isA ? [{ v: 180 - v, msg: "Stumpf oder spitz? Prüfe das Vorzeichen des Kosinus bzw. die Winkelsumme.", code: "dreieck.stumpf" }] : cs === "SWS" ? [{ v: v * v, msg: "Zieh noch die Wurzel.", code: "kosinussatz.wurzel" }] : [];
    // Wege über gerundete Zwischenwerte (Kosinussatz, Sinussatz, Winkelsumme) → nur Anmerkung
    wr.push(...triNear(S, A, given, key));
    return [rnum(v, 1, { unit: isA ? "°" : "cm", wrong: wr })];
  };
  const head = [["a"], ["b"], ["c"], ["α"], ["β"], ["γ"]] as Inline[][];
  const fig = triFig({ alpha: A[0], beta: A[1], names: N.P, sides: ["a", "b", "c"], angles: ["α", "β", "γ"] });
  const content: Content[] = [fig, tbl(head, [[cell("s0"), cell("s1"), cell("s2"), cell("a0"), cell("a1"), cell("a2")]])];
  const worked: WorkedLine[] = [W("Fall", `${cs}: ${FIRST_WHY[cs]}`), ...plan];
  if (level === 3) {
    content.push(text("Flächeninhalt A ≈ ", rnum(area, 1, { unit: "cm²", wrong: [{ v: S[0] * S[1] * sinD(A[2]), msg: "Die Formel hat den Faktor ½.", code: "flaeche.halb" }, { v: 0.5 * S[0] * S[1], msg: "Das gilt nur bei einem rechten Winkel – mit dem Sinus des eingeschlossenen Winkels multiplizieren.", code: "flaeche.sin" }, ...areaNears()] })));
    const full = (k: string) => { const q = Number(k[1]); const v = k[0] === "s" ? S[q] : A[q]; return given.has(k) || Number.isInteger(roundTo(v, 9)) ? fmt(v) : `${fix(v, 3)}…`; };
    worked.push(W("Flächeninhalt", `A = ½ · a · b · sin(γ) = ½ · ${full("s0")} · ${full("s1")} · sin(${full("a2")}°) ≈ ${ur(area, 1, "cm²")} (mit ungerundeten Werten)`));
  }
  return {
    steps: [hr(retryTxt, st(`Berechne alle fehlenden Seiten und Winkel${level === 3 ? " und den Flächeninhalt" : ""}. Runde auf Zehntel.`, content,
      `Gegeben: ${[...given].map((k) => { const q = Number(k[1]); return `${k[0] === "s" ? sn[q] : gn[q]} = ${k[0] === "s" ? u(S[q], "cm", 1) : deg(A[q], 1)}`; }).join(", ")}. Welcher Satz liefert den ersten fehlenden Wert?`, plan.map((w) => w.text).join("; "), worked))],
  };
}

// kosinussatz-sachaufgabe -----------------------------------------------------------------

const KOS = [
  { ctx: "tunnel", text: (x: string, y: string, g: number) => `Von einem Punkt P aus sind die beiden Enden A und B eines geplanten Tunnels ${x} und ${y} entfernt. Die Sichtlinien bilden bei P einen Winkel von ${g}°.`, ask: "Wie lang wird der Tunnel?", unit: "m", r: [300, 1500] },
  { ctx: "see", text: (x: string, y: string, g: number) => `Von einem Aussichtspunkt P sind zwei Stege A und B am anderen Ende eines Sees ${x} und ${y} entfernt. Der Winkel zwischen den Sichtlinien beträgt ${g}°.`, ask: "Wie weit liegen die Stege auseinander?", unit: "m", r: [150, 900] },
  { ctx: "seil", text: (x: string, y: string, g: number) => `Zwei Seile eines Klettergartens sind am Punkt P befestigt und ${x} bzw. ${y} lang. Sie spannen einen Winkel von ${g}° auf. Ein drittes Seil verbindet ihre Enden A und B.`, ask: "Wie lang ist das dritte Seil?", unit: "m", r: [6, 25] },
  { ctx: "boote", text: (x: string, y: string, g: number) => `Zwei Segelboote A und B verlassen den Hafen P. Nach einer Stunde ist A ${x} und B ${y} vom Hafen entfernt; ihre Kurse bilden einen Winkel von ${g}°.`, ask: "Wie weit sind die Boote voneinander entfernt?", unit: "km", r: [3, 18] },
  { ctx: "beet", text: (x: string, y: string, g: number) => `Ein dreieckiges Beet im Schulgarten hat an der Ecke P zwei Kanten PA = ${x} und PB = ${y}, die einen Winkel von ${g}° einschließen.`, ask: "Wie lang ist die dritte Kante AB?", unit: "m", r: [2, 9] },
  { ctx: "drohne", text: (x: string, y: string, g: number) => `Eine Drohne fliegt von P aus zu zwei Messpunkten A und B, die ${x} und ${y} von P entfernt sind. Die Flugrichtungen bilden bei P einen Winkel von ${g}°.`, ask: "Wie weit sind A und B voneinander entfernt?", unit: "m", r: [80, 400] },
];

function kosSachFig(x: number, y: number, g: number, labels: { x: string; y: string; ang: string; atP: boolean }, card?: number): Fig {
  // P = Ecke 3 (Winkel g), A = Ecke 1, B = Ecke 2; Seite PA = x (gegenüber B), PB = y (gegenüber A)
  const z = lawCos(x, y, g);
  const [aA, aB] = triAngles(y, x, z);
  return triFig({ alpha: aA, beta: aB, names: ["A", "B", "P"], sides: [labels.y, labels.x, null], angles: labels.atP ? [null, null, labels.ang] : [labels.ang, null, null], size: 10, ...(card ? { card } : {}) });
}

function kosinussatzSachaufgabe(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const c = pick(rng, KOS);
    const dd = c.unit === "km" ? 1 : c.r[1] > 100 ? 0 : 1;
    const x = dd === 0 ? randInt(rng, c.r[0] / 10, c.r[1] / 10) * 10 : d1(rng, c.r[0], c.r[1]);
    const y = retry(() => (dd === 0 ? randInt(rng, c.r[0] / 10, c.r[1] / 10) * 10 : d1(rng, c.r[0], c.r[1])), (v) => Math.abs(v - x) > (c.r[1] - c.r[0]) / 8);
    const g = randInt(rng, 30, 140);
    const z = lawCos(x, y, g);
    const X = u(x, c.unit), Y = u(y, c.unit);
    const gap = rnum(z, dd, { unit: c.unit, wrong: cosSideWrongs(x, y, g) });
    const rw = dd === 0 ? `Runde auf ganze ${c.unit === "m" ? "Meter" : "Kilometer"}.` : "Runde auf Zehntel.";
    const worked: WorkedLine[] = [W("Ansatz", `AB² = (${fmt(x)} ${c.unit})² + (${fmt(y)} ${c.unit})² − 2 · ${fmt(x)} ${c.unit} · ${fmt(y)} ${c.unit} · cos(${g}°)`), W("Rechnen", `AB ≈ ${ur(z, dd, c.unit)}`)];
    const q = text("AB ≈ ", gap);
    const ok = kosSachFig(x, y, g, { x: X, y: Y, ang: `${g}°`, atP: true });
    const retryTxt = `Die Strecken ${X} und ${Y} schließen den Winkel ${g}° ein. Setze sie in den Kosinussatz ein.`;
    if (level === 1) return { context: "kos: " + c.ctx, steps: [hr(retryTxt, st(`${c.ask} ${rw}`, [text(c.text(X, Y, g)), ok, q], `Bekannt sind ${X}, ${Y} und der Winkel ${g}° dazwischen. Welcher Satz verbindet sie mit AB?`, worked.map((w) => w.text.replace(/\.$/, "")).join("; "), worked))] };
    // Bildkarten (240 px): Figuren-Prüfung mit Kartenbreite
    const variants = shuffle(rng, [0, 1, 2]);
    const choiceOf = (cards: Content[]): Content => ({ t: "choice", options: ["A", "B", "C"].map((l) => `Skizze ${l}`), answer: [variants.indexOf(0)], cards, mistakes: variants.flatMap((v, idx) => (v === 0 ? [] : [{ option: idx, message: v === 1 ? "In dieser Skizze sitzt der Winkel an der falschen Ecke." : "In dieser Skizze stehen die Längen an den falschen Seiten (PA gehört zu A, PB zu B)." }])) });
    // frühere Karten (für den Fingerabdruck)
    const oldCards = [kosSachFig(x, y, g, { x: X, y: Y, ang: `${g}°`, atP: true }, 240), kosSachFig(x, y, g, { x: X, y: Y, ang: `${g}°`, atP: false }, 240), kosSachFig(x, y, g, { x: Y, y: X, ang: `${g}°`, atP: false }, 240)];
    // Alle drei Karten zeigen DASSELBE Dreieck (gleicher Maßstab, Winkelbogen an der stumpfen bzw. gegebenen Ecke), nur die
    // Eckennamen wechseln – so erkennt man die richtige Karte nicht am Stil. Ecke 3 trägt den Winkel g,
    // die Seite Ecke1–Ecke3 ist x, Ecke2–Ecke3 ist y lang.
    // Bildkarten sind Skizzen: sehr ungleiche Seiten (z. B. 370 m und 1480 m) werden auf höchstens 1 : 2,2 angeglichen, damit das
    // Dreieck in der kleinen Karte nicht zum Strich wird und der Winkel samt Angabe Platz hat
    const ratio = Math.max(x, y) / Math.min(x, y);
    // Die Karte wird nur dann in voller Kartenbreite (Schrift ≈ 13 px) gezeichnet, wenn sich bei der echten Kartenbreite keine
    // Beschriftungen überdecken – sonst fällt die Anzeige auf eine winzige Fassung zurück. Deshalb Drehung/Spiegelung wählen,
    // bei der die Beschriftungen für alle üblichen Kartenbreiten (Handy bis Desktop) frei bleiben; Rand knapp, damit das
    // Dreieck die Karte füllt. Sehr ungleiche Seiten werden angeglichen (höchstens 1 : 1,6, notfalls stärker), damit die kurze
    // Seite Platz für ihre Länge hat; dann steht unter den Karten „Die Skizzen sind nicht maßstäblich.“ (im Bild würde der lange
    // Hinweis die Karte verbreitern und das Dreieck verkleinern).
    const CARD_W = [167, 150, 135, 200], CARD_FULL = CARD_W.reduce((sum, _w, i) => sum + 2 ** (CARD_W.length - i), 0);
    const cardScore = (f: Fig) => { const sc = CARD_W.reduce((sum, w, i) => sum + (figureLabelCollisions(f, 2, (w * 17) / 13).length ? 0 : 2 ** (CARD_W.length - i)), 0); return sc && figureLint(f, 240, true).length ? 0 : sc; };
    const SPOTS_IN = [1.6, 1.9, 2.2, 2.5, 2.8];
    const cardFig = (limit: number, rotate: number, mirror: boolean): (() => Fig)[] => {
      const shrink = ratio > limit ? limit / ratio : 1;
      const xd = x > y ? x * shrink : x, yd = y > x ? y * shrink : y;
      const [aA, aB] = triAngles(yd, xd, lawCos(xd, yd, g));
      const t = triFig({ alpha: aA, beta: aB, names: ["A", "B", "P"], sides: [Y, X, null], angles: [null, null, `${g}°`], size: 9, card: 240, rotate, mirror });
      const apex = t.items.find((it): it is Extract<FigureItem, { k: "polygon" }> => it.k === "polygon")?.points[2];
      // flaches Dreieck: den Namen der Ecke P (Winkel g) notfalls weiter von der Ecke weg, damit er nicht an den Seitenlängen klebt
      // Winkelangabe wahlweise fest gesetzt: im Winkelfeld auf der Winkelhalbierenden oder außen neben dem Bogen an einem Schenkel
      // (die Anzeige schiebt sie sonst bei schmalen Karten aus dem flachen Winkelfeld hinaus, bis über die Gegenseite)
      const fixed = (items0: FigureItem[], spot: number): FigureItem[] => {
        // Winkelangabe hinter der Ecke: Name P seitlich daneben (senkrecht zur Winkelhalbierenden)
        const arc0 = items0.find((it): it is Extract<FigureItem, { k: "angle" }> => it.k === "angle");
        let items = items0;
        if (spot >= 13 && arc0) {
          const ua = [arc0.a[0] - arc0.at[0], arc0.a[1] - arc0.at[1]], ub = [arc0.b[0] - arc0.at[0], arc0.b[1] - arc0.at[1]];
          const la = Math.hypot(ua[0], ua[1]), lb = Math.hypot(ub[0], ub[1]);
          const m = [ua[0] / la + ub[0] / lb, ua[1] / la + ub[1] / lb], lm = Math.hypot(m[0], m[1]) || 1;
          const sg = spot % 2 ? 1 : -1, n = [(-m[1] / lm) * sg, (m[0] / lm) * sg];
          items = items0.map((it): FigureItem => (it.k === "text" && it.text === "P" ? { ...it, at: [Math.round((arc0.at[0] + n[0] * 0.95 - (m[0] / lm) * 0.3) * 100) / 100, Math.round((arc0.at[1] + n[1] * 0.95 - (m[1] / lm) * 0.3) * 100) / 100] } : it));
        }
        return fixedLabel(items, spot);
      };
      const fixedLabel = (items: FigureItem[], spot: number): FigureItem[] => items.flatMap((it): FigureItem[] => {
        if (it.k !== "angle" || !it.label) return [it];
        const ua = [it.a[0] - it.at[0], it.a[1] - it.at[1]], ub = [it.b[0] - it.at[0], it.b[1] - it.at[1]];
        const la = Math.hypot(ua[0], ua[1]), lb = Math.hypot(ub[0], ub[1]);
        const ea = [ua[0] / la, ua[1] / la], eb = [ub[0] / lb, ub[1] / lb];
        const m = [ea[0] + eb[0], ea[1] + eb[1]], lm = Math.hypot(m[0], m[1]) || 1;
        let at: number[];
        if (spot < 5) at = [it.at[0] + (m[0] / lm) * SPOTS_IN[spot], it.at[1] + (m[1] / lm) * SPOTS_IN[spot]];
        else if (spot >= 13) {
          // gegenüber dem Winkelfeld, hinter der Ecke (der Eckenname weicht dann seitlich aus, s. u.)
          const d = spot < 15 ? 1.15 : 1.5;
          at = [it.at[0] - (m[0] / lm) * d, it.at[1] - (m[1] / lm) * d];
        } else {
          // außen neben dem Schenkel (Normale weg vom anderen Schenkel), auf Höhe des Bogens
          const k = spot - 5, [e, o] = k < 4 ? [ea, eb] : [eb, ea];
          let n = [-e[1], e[0]];
          if (n[0] * o[0] + n[1] * o[1] > 0) n = [-n[0], -n[1]];
          const tt = k % 2 ? 0.9 : 1.5, off = (k % 4 < 2 ? 1 : 1.5) * (0.45 + Math.abs(n[0]) * 1.5 + Math.abs(n[1]) * 0.55);
          at = [it.at[0] + e[0] * tt + n[0] * off, it.at[1] + e[1] * tt + n[1] * off];
        }
        const { label, ...arc } = it;
        return [{ ...arc, r: 0.55 }, { k: "text", at: [Math.round(at[0] * 100) / 100, Math.round(at[1] * 100) / 100], text: label }];
      });
      const lifted = (lift: number) => (!apex || !lift ? t.items : t.items.map((it): FigureItem => {
        if (it.k !== "text" || it.text !== "P") return it;
        const dx = it.at[0] - apex[0], dy = it.at[1] - apex[1], l = Math.hypot(dx, dy) || 1;
        return { ...it, at: [Math.round((it.at[0] + (dx / l) * lift) * 100) / 100, Math.round((it.at[1] + (dy / l) * lift) * 100) / 100] };
      }));
      // zuerst die Anzeige-Platzierung der Winkelangabe, dann fest gesetzte
      return [0, 0.8].flatMap((lift) => [() => fit(lifted(lift), { margin: 0.9 })]).concat([0, 0.8].flatMap((lift) => Array.from({ length: 17 }, (_, spot) => spot).map((spot) => () => fit(fixed(lifted(lift), spot), { margin: 0.9 }))));
    };
    // Lagen (Drehung, Spiegelung) vorab nach der Form des Dreiecks ordnen (billig, ohne Zeichnung): nicht flach, nicht höher als
    // breit; die gewohnte Lage (AB unten, P oben) zuerst, wenn sie nicht flach ist
    const shapeOf = (limit: number, rotate: number, mirror: boolean) => {
      const shrink = ratio > limit ? limit / ratio : 1;
      const xd = x > y ? x * shrink : x, yd = y > x ? y * shrink : y;
      const [aA, aB] = triAngles(yd, xd, lawCos(xd, yd, g));
      const pts = triPoints(aA, aB, 1).map(([px, py]) => rotatePt([px * (mirror ? -1 : 1), -py], rotate));
      const w = Math.max(...pts.map((q) => q[0])) - Math.min(...pts.map((q) => q[0])), h = Math.max(...pts.map((q) => q[1])) - Math.min(...pts.map((q) => q[1]));
      return h > 1.05 * w ? 0 : Math.min(h / w, 0.75);
    };
    // sonst die Fassung, die für die meisten Kartenbreiten frei bleibt (Desktop zuerst)
    // Unter den überdeckungsfreien Fassungen die mit dem größten Dreieck auf der Karte (die Karte zeigt die ganze Breite der
    // Figur samt Beschriftungen): ein stumpfes Dreieck mit der langen Seite AB waagerecht wird flach und klein – gedreht, mit
    // einer der Seiten PA/PB unten, füllt es die Karte deutlich besser.
    const onCard = (f: Fig) => {
      const poly = f.items.find((it): it is Extract<FigureItem, { k: "polygon" }> => it.k === "polygon");
      // nicht höher als breit (sonst wird die Karte sehr lang)
      if (!poly || f.height > 1.1 * f.width) return 0;
      // die Winkelangabe muss bei P stehen – nicht über die Gegenseite AB hinaus geschoben, wo sie zu A oder B zu gehören scheint
      // (die Anzeige weicht je nach Kartenbreite anders aus – alle üblichen Breiten prüfen)
      for (const cw of CARD_W) {
        const frame = figureFrame(f, (cw * 17) / 13);
        const lab = figureLabels(f, frame).find((l) => l.text === `${g}°`);
        if (!lab) continue;
        const labX = lab.x + (lab.anchor === "start" ? 1 : lab.anchor === "end" ? -1 : 0) * lab.text.length * 4.7;
        const [qa, qb, qp] = poly.points.map((q): Pt => [frame.X(q[0]), frame.Y(q[1])]);
        const side = (q: Pt) => (qb[0] - qa[0]) * (q[1] - qa[1]) - (qb[1] - qa[1]) * (q[0] - qa[0]);
        if (side([labX, lab.y]) * side(qp) <= 0 || Math.hypot(labX - qp[0], lab.y - qp[1]) > 60 + Math.max(0, 70 - g)) return 0;
        // nicht dicht neben einer Seitenlänge (sonst liest man „107° 1480 m“ als eine Angabe)
        const all = figureLabels(f, frame);
        const cx = (l: (typeof all)[number]) => l.x + (l.anchor === "start" ? 1 : l.anchor === "end" ? -1 : 0) * l.text.length * 4.7;
        if (all.some((l) => l.text !== lab.text && l.text.length > 2 && Math.abs(cx(l) - labX) < (l.text.length + lab.text.length) * 4.7 + 10 && Math.abs(l.y - lab.y) < 18)) return 0;
        // fest gesetzte Angabe: frei von Winkelbogen und Dreiecksseiten
        const arc = f.items.find((it): it is Extract<FigureItem, { k: "angle" }> => it.k === "angle");
        if (arc && !arc.label) {
          const hw = lab.text.length * 4.9 + 2, hh = 10;
          const inBox = (q: Pt) => Math.abs(q[0] - labX) < hw && Math.abs(q[1] - lab.y) < hh;
          // Bogen (nur das Winkelfeld, nicht der ganze Kreis) und Seiten als Punktfolgen
          const rr = (arc.r ?? 0.8) * frame.u + 2, a0 = Math.atan2(qa[1] - qp[1], qa[0] - qp[0]), a1 = Math.atan2(qb[1] - qp[1], qb[0] - qp[0]);
          let da = a1 - a0;
          while (da > Math.PI) da -= 2 * Math.PI;
          while (da < -Math.PI) da += 2 * Math.PI;
          for (let k = 0; k <= 24; k++) for (const r0 of [rr, rr * 0.5]) if (inBox([qp[0] + r0 * Math.cos(a0 + (da * k) / 24), qp[1] + r0 * Math.sin(a0 + (da * k) / 24)])) return 0;
          for (const [q0, q1] of [[qp, qa], [qp, qb], [qa, qb]] as const) for (let k = 0; k <= 40; k++) if (inBox([q0[0] + ((q1[0] - q0[0]) * k) / 40, q0[1] + ((q1[1] - q0[1]) * k) / 40])) return 0;
        }
      }
      const xs = poly.points.map((p) => p[0]), ys = poly.points.map((p) => p[1]);
      const w = (Math.max(...xs) - Math.min(...xs)) / f.width, h = (Math.max(...ys) - Math.min(...ys)) / f.width;
      return w * Math.min(h, 0.75 * w);
    };
    // Rangfolge: Winkelangabe bei P (onCard > 0) und alle Kartenbreiten frei – unter den Lagen die mit der günstigsten Form zuerst,
    // die erste passende Fassung wird genommen; sonst die beste geprüfte
    let found: Fig | undefined, best: Fig | undefined, bestScore = -1, usedLimit = 1.6, bestLimit = 1.6, foundKey = -1;
    const ROT = Array.from({ length: 24 }, (_, i) => (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 15);
    search: for (const limit of [1.6, 1.2]) {
      const lagen = ROT.flatMap((rotate) => [false, true].map((mirror) => ({ rotate, mirror, form: shapeOf(limit, rotate, mirror) })))
        .filter((l) => l.form > 0)
        .sort((p, q) => (q.rotate === 0 && q.form >= 0.4 ? 1 : 0) - (p.rotate === 0 && p.form >= 0.4 ? 1 : 0) || q.form - p.form)
        .slice(0, 12);
      for (const { rotate, mirror } of lagen) for (const make of cardFig(limit, rotate, mirror)) {
        const f = make();
        const score = cardScore(f), sz = score ? onCard(f) : 0;
        if (sz > 0 && score * 10 + sz > foundKey) { found = f; foundKey = score * 10 + sz; usedLimit = limit; }
        if (score > bestScore) { best = f; bestScore = score; bestLimit = limit; }
        if (sz > 0 && score === CARD_FULL) break search;
      }
    }
    const base = found ?? best!;
    const scaled = ratio > (found ? usedLimit : bestLimit);
    // dieselbe Zeichnung, nur die Eckennamen getauscht
    const renamed = (map: Record<string, string>): Content => ({ ...base, items: base.items.map((it) => (it.k === "text" && map[it.text] ? { ...it, text: map[it.text] } : it)) });
    const newCards = [
      base, // richtig: Winkel bei P, PA = x, PB = y
      renamed({ A: "P", P: "A" }), // Winkel bei A statt bei P
      renamed({ A: "B", B: "A" }), // Winkel bei P, aber PA und PB vertauscht
    ];
    const choice = keyLike(choiceOf(variants.map((v) => newCards[v])), choiceOf(variants.map((v) => oldCards[v])));
    return {
      context: "kos: " + c.ctx,
      steps: [
        st("Welche Skizze passt zur Situation?", [text(c.text(X, Y, g)), choice, ...(scaled ? [keyless(text("Die Skizzen sind nicht maßstäblich."))] : [])], `Im Text stehen ${X}, ${Y} und ${g}°. An welcher Ecke wird der Winkel gemessen, zwischen welchen Strecken?`, "Der Winkel liegt bei P zwischen PA und PB.", [W("Situation", "Gemessen werden zwei Strecken von P aus und der Winkel dazwischen."), W("Skizze", "Nur in einer Skizze liegt der Winkel bei P.")]),
        hr(retryTxt, st(`${c.ask} ${rw}`, [ok, q], `Zwei Seiten ${X} und ${Y} mit dem eingeschlossenen Winkel ${g}°: Welcher Satz liefert die dritte Seite direkt?`, worked.map((w) => w.text.replace(/\.$/, "")).join("; "), worked)),
      ],
    };
  }
  // Kurse aus Himmelsrichtungen
  const DIRS = ["Norden", "Nordosten", "Osten", "Südosten", "Süden", "Südwesten", "Westen", "Nordwesten"];
  const [d1i, d2i] = retry(() => [randInt(rng, 0, 7), randInt(rng, 0, 7)] as const, ([p, q]) => { const diff = Math.abs(p - q) % 8; const dd = Math.min(diff, 8 - diff); return dd === 1 || dd === 2 || dd === 3; });
  const diff = Math.min(Math.abs(d1i - d2i), 8 - Math.abs(d1i - d2i)) * 45;
  const inner = 180 - diff;
  const s1 = d1(rng, 3, 15), s2 = d1(rng, 3, 15);
  const z = lawCos(s1, s2, inner);
  const what = pick(rng, [["Ein Segelboot", "boot", "segelt"], ["Eine Wandergruppe", "wanderer", "wandert"], ["Eine Radfahrerin", "rad", "radelt"], ["Eine Kajakfahrerin", "kajak", "paddelt"]]);
  // Kursskizze mit Nordpfeil (F098), maßstäblich – ohne Winkel bei W und ohne die Strecke SZ
  const kk = 5 / Math.max(s1, s2);
  const courseSketch = keyless(course({ legs: [{ bearing: d1i * 45, len: s1 * kk, label: u(s1, "km") }, { bearing: d2i * 45, len: s2 * kk, label: u(s2, "km") }], names: ["S", "W", "Z"] }));
  const retryTxt = `Zwischen ${DIRS[d1i]} und ${DIRS[d2i]} liegen ${diff}°. Der Innenwinkel bei W ist der Rest zu 180°.`;
  return {
    context: "kurs: " + what[1],
    steps: [hr(retryTxt, st("Bestimme den Winkel am Wendepunkt W und die Entfernung vom Start S zum Ziel Z. Runde auf Zehntel.", [
      text(`${what[0]} ${what[2]} vom Start S aus ${u(s1, "km")} nach ${DIRS[d1i]} bis W, dann ${u(s2, "km")} nach ${DIRS[d2i]} bis Z.`),
      courseSketch,
      text("Winkel bei W = ", xnum(inner, { unit: "°", wrong: [{ v: diff, msg: "Das ist die Richtungsänderung. Der Innenwinkel bei W ergänzt sie zu 180°.", code: "kurs.innenwinkel", tag: "Richtungsänderung" }, { v: 360 - inner, msg: "Nimm den Innenwinkel des Dreiecks SWZ.", code: "kurs.innenwinkel" }] })),
      text("SZ ≈ ", rnum(z, 1, { unit: "km", wrong: [...cosSideWrongs(s1, s2, inner), { v: lawCos(s1, s2, diff), msg: "Im Kosinussatz steht der Innenwinkel bei W, nicht die Richtungsänderung.", code: "kurs.innenwinkel" }] })),
    ], "Um wie viel Grad ändert sich die Richtung bei W? Der Innenwinkel ist der Rest bis 180°.",
    `Richtungsänderung ${diff}°, Winkel bei W = 180° − ${diff}° = ${inner}°; SZ ≈ ${ur(z, 1, "km")}`, [
      W("Richtungen", `${DIRS[d1i]} und ${DIRS[d2i]} unterscheiden sich um ${diff}°.`),
      W("Innenwinkel", `Winkel bei W = 180° − ${diff}° = ${inner}°`),
      W("Kosinussatz", `SZ² = (${fmt(s1)} km)² + (${fmt(s2)} km)² − 2 · ${fmt(s1)} km · ${fmt(s2)} km · cos(${inner}°) → SZ ≈ ${ur(z, 1, "km")}`),
    ]))],
  };
}

// ===========================================================================

export const k9TrigBlocks: BlockDef[] = texFixBlocks([
  block("trig-seiten-benennen", seitenBenennen),
  block("trig-verhaeltnis-aufstellen", verhaeltnisAufstellen),
  block("trig-wert-winkel", wertWinkel),
  block("trig-sonderwerte", sonderwerte),
  block("trig-sin-cos-seite", sinCosSeite),
  block("trig-sin-cos-winkel", sinCosWinkel),
  block("trig-messen-naeherung", messen),
  block("tangens-verhaeltnis", tangensVerhaeltnis),
  block("tangens-berechnen", tangensBerechnen),
  block("tangens-steigung", tangensSteigung),
  block("tangens-gerade", tangensGerade),
  block("tangens-sachaufgabe", tangensSachaufgabe),
  block("trig-beziehung-waehlen", beziehungWaehlen),
  block("trig-dreieck-vollstaendig", dreieckVollstaendig),
  block("trig-gleichschenklig", gleichschenklig),
  block("trig-figuren", figuren),
  block("trig-koerper", koerper),
  block("trig-sachaufgabe", sachaufgabe),
  block("trig-fehler", fehler),
  block("sinussatz-aufstellen", sinussatzAufstellen),
  block("sinussatz-seite", sinussatzSeite),
  block("sinussatz-winkel", sinussatzWinkel),
  block("sinussatz-begruenden", sinussatzBegruenden),
  block("sinussatz-sachaufgabe", sinussatzSachaufgabe),
  block("trig-einheitskreis", einheitskreis),
  block("trig-vorzeichen", vorzeichen),
  block("trig-supplement", supplement),
  block("trig-zwei-winkel", zweiWinkel),
  block("kosinussatz-aufstellen", kosinussatzAufstellen),
  block("kosinussatz-seite", kosinussatzSeite),
  block("kosinussatz-winkel", kosinussatzWinkel),
  block("kosinussatz-pythagoras", kosinussatzPythagoras),
  block("allgdreieck-strategie", strategie),
  block("allgdreieck-vollstaendig", vollstaendig),
  block("kosinussatz-sachaufgabe", kosinussatzSachaufgabe),
  // Figuren-Prüfung wie im Selbsttest: Beschriftungen verschieben, sonst neu würfeln (Aufgaben ohne Hinweise unverändert)
].map((d) => figChecked(d)), { units: true });
