// Klasse 11 · Streifzug Stetigkeit und Differenzierbarkeit (Blöcke stetigkeit-graph-erkennen, stetigkeit-grenzwerte-ablesen,
// stetigkeit-abschnittsweise, diffbar-abschnitt-pruefen). Anschaulich: Graphen mit Sprung, Lücke, Knick; einseitige Werte; abschnittsweise Funktionen.
// Kein Grenzwert-Kalkül: „links- bzw. rechtsseitig“ heißt, wohin die Kurve von links bzw. rechts läuft.

import type { BlockDef, Content, EquationGap, Rng, SelectGap, Step } from "../types";
import { add, at, blk, coin, derive, disp, fmt, mul, nn, pick, polyTex, randInt, retry, scale, shuffle, step, text, trim, wl, wlShow, type Poly } from "./util-k11-k5";
import { polyFn as polyFnRaw } from "./util-k11-poly";
import { numMist, selFixed } from "./util-k11-k5b";

export const stetigBlocks: BlockDef[] = [];
const LET = ["A", "B", "C"];
/** polyFn mit auf 6 Stellen gerundeten Koeffizienten (keine Gleitkomma-Reste in den Vorschriften) */
const polyFn = (p: Poly) => polyFnRaw(p.map((c) => Math.round(c * 1e6) / 1e6));

type Coord = Extract<Content, { t: "coord" }>;

// ---------------------------------------------------------------------------
// Stückweise Kurven (kubische Hermite-Stücke)

type JType = "glatt" | "knick" | "sprung" | "luecke";
interface Junction { x: number; type: JType }

/** kubisches Hermite-Polynom über [xa, xb] mit Werten ya, yb und Steigungen ma, mb */
function hermite(xa: number, ya: number, ma: number, xb: number, yb: number, mb: number): Poly {
  const h = xb - xa;
  const t: Poly = [-xa / h, 1 / h];
  const t2 = mul(t, t), t3 = mul(t2, t);
  const h00 = add(add(scale(t3, 2), scale(t2, -3)), [1]);
  const h10 = add(add(t3, scale(t2, -2)), t);
  const h01 = add(scale(t3, -2), scale(t2, 3));
  const h11 = add(t3, scale(t2, -1));
  return trim(add(add(scale(h00, ya), scale(h10, h * ma)), add(scale(h01, yb), scale(h11, h * mb))));
}

interface Piecewise { coord: Coord; ys: { x: number; yL: number; yR: number }[]; closed: ("left" | "right" | "none")[]; pieces: { p: Poly; lo: number; hi: number }[] }

const XLO = -5, XHI = 5;
const RAD = 0.16;

/** baut eine stückweise Kurve mit den gewünschten Stellen; null, wenn sie nicht ins Fenster passt */
function piecewise(rng: Rng, js: Junction[]): Piecewise | null {
  const xs = [XLO, ...js.map((j) => j.x), XHI];
  const nodeY = [randInt(rng, 1, 4), ...js.map(() => randInt(rng, 1, 5)), randInt(rng, 1, 4)];
  const jump = (): number => pick(rng, [-3, -2, 2, 3]);
  const yL = js.map((_, i) => nodeY[i + 1]);
  const yR = js.map((j, i) => (j.type === "sprung" ? nodeY[i + 1] + jump() : nodeY[i + 1]));
  // Steigungen
  const secant = (xa: number, ya: number, xb: number, yb: number) => Math.max(-2, Math.min(2, (yb - ya) / (xb - xa)));
  const mEnd0 = secant(xs[0], nodeY[0], xs[1], yR.length ? yL[0] : nodeY[1]);
  const pieces: { p: Poly; lo: number; hi: number }[] = [];
  let startY = nodeY[0], startM = mEnd0, startX = XLO;
  for (let i = 0; i <= js.length; i++) {
    const endX = i < js.length ? js[i].x : XHI;
    const endY = i < js.length ? yL[i] : nodeY[nodeY.length - 1];
    const prevY = startY, nextY = i < js.length ? yR[i] : endY;
    const sNext = i < js.length ? secant(js[i].x, yR[i], i + 1 < js.length ? js[i + 1].x : XHI, i + 1 < js.length ? yL[i + 1] : nodeY[nodeY.length - 1]) : 0;
    const sPrev = secant(startX, prevY, endX, endY);
    let mEnd: number;
    if (i < js.length) {
      const base = (sPrev + sNext) / 2;
      if (js[i].type === "knick") mEnd = base - 2;
      else mEnd = base;
    } else mEnd = secant(startX, prevY, endX, endY);
    if (i === 0) startM = sPrev;
    const lo = startX, hi = i < js.length && (js[i].type === "sprung" || js[i].type === "luecke") ? endX - (js[i].type === "luecke" ? RAD : 0) : endX;
    pieces.push({ p: hermite(startX, startY, startM, endX, endY, mEnd), lo, hi });
    if (i < js.length) {
      const mStart = js[i].type === "knick" ? (sPrev + sNext) / 2 + 2 : (sPrev + sNext) / 2;
      startX = js[i].x + (js[i].type === "luecke" ? RAD : 0);
      startY = yR[i]; startM = mStart;
      void nextY;
    }
  }
  // die rechten Stücke beginnen bei x + RAD (Lücke): Hermite ist über [x, …] definiert – nur Anfangsstück anpassen
  const fixed: { p: Poly; lo: number; hi: number }[] = [];
  let k = 0;
  for (let i = 0; i <= js.length; i++) {
    const lo = i === 0 ? XLO : js[i - 1].x + (js[i - 1].type === "luecke" ? RAD : 0);
    const hi = i < js.length ? js[i].x - (js[i].type === "luecke" ? RAD : 0) : XHI;
    fixed.push({ p: pieces[k++].p, lo, hi });
  }
  // Fensterprüfung
  for (const pc of fixed) for (let x = pc.lo; x <= pc.hi + 1e-9; x += 0.1) { const v = at(pc.p, x); if (v < -1.5 || v > 7.5) return null; }
  const closed: ("left" | "right" | "none")[] = js.map((j) => (j.type === "sprung" ? (coin(rng) ? "left" : "right") : "none"));
  const dots: [number, number][] = [], circles: { center: [number, number]; r: number }[] = [];
  js.forEach((j, i) => {
    if (j.type === "sprung") {
      const c = closed[i];
      dots.push(c === "left" ? [j.x, yL[i]] : [j.x, yR[i]]);
      circles.push({ center: c === "left" ? [j.x, yR[i]] : [j.x, yL[i]], r: RAD });
    } else if (j.type === "luecke") circles.push({ center: [j.x, yL[i]], r: RAD });
  });
  const coord: Coord = {
    t: "coord", xMin: XLO, xMax: XHI, yMin: -2, yMax: 8, xStep: 1, yStep: 1, yLabelEvery: 2,
    graphs: fixed.map((pc) => ({ fn: polyFn(pc.p), domain: [pc.lo, pc.hi] as [number, number] })),
    ...(dots.length ? { dots } : {}), ...(circles.length ? { circles } : {}),
    vlines: js.map((j, i) => ({ x: j.x, label: LET[i] })),
  };
  return { coord, ys: js.map((j, i) => ({ x: j.x, yL: yL[i], yR: yR[i] })), closed, pieces: fixed };
}

// ===========================================================================
// 41. stetigkeit-graph-erkennen

const OPT_A = ["stetig", "unstetig: Sprung", "unstetig: Lücke"];
const OPT_D = ["stetig und differenzierbar", "stetig, aber nicht differenzierbar", "nicht stetig"];

const TYPE_A: Record<string, number> = { glatt: 0, sprung: 1, luecke: 2 };
const TYPE_D: Record<string, number> = { glatt: 0, knick: 1, sprung: 2 };

function gapA(type: JType): SelectGap {
  const ai = TYPE_A[type];
  return selFixed(OPT_A, ai, (i) => {
    if (ai === 0) return "Hier kannst du den Graphen ohne Absetzen des Stiftes zeichnen: Er ist stetig.";
    if (i === 0) return "An dieser Stelle musst du den Stift absetzen: Der Graph ist nicht stetig.";
    if (ai === 2) return "Bei einem Sprung laufen die beiden Seiten auseinander. Hier fehlt nur ein Punkt: Die Seiten laufen zusammen.";
    return "Bei einer Lücke laufen die beiden Seiten zusammen. Hier liegen sie auseinander.";
  }, { tag: "Stetigkeit", code: "k11.stetigkeit-art" });
}
function gapD(type: JType): SelectGap {
  const ai = TYPE_D[type];
  return selFixed(OPT_D, ai, (i) => {
    if (ai === 2) return i === 0 ? "An dieser Stelle musst du den Stift absetzen: Der Graph ist nicht stetig, also auch nicht differenzierbar." : "Wenn du den Stift absetzen musst, ist der Graph nicht stetig.";
    if (ai === 1) return i === 0 ? "Am Knick ändert sich die Steigung sprunghaft: Es gibt keine eindeutige Tangente." : "Am Knick kannst du den Graphen ohne Absetzen zeichnen: Er ist stetig.";
    return i === 1 ? "Der Graph verläuft hier glatt, ohne Knick: Es gibt eine Tangente." : "Hier kannst du den Graphen ohne Absetzen zeichnen: Er ist stetig.";
  }, { tag: "Stetigkeit", code: "k11.differenzierbar-art" });
}

const WORK_A: Record<string, string> = { glatt: "Der Graph lässt sich durchgehend zeichnen: stetig.", sprung: "Die beiden Seiten enden auf verschiedenen Höhen: ein Sprung.", luecke: "Beide Seiten laufen auf denselben Punkt zu, der Punkt fehlt: eine Lücke." };
const WORK_D: Record<string, string> = { glatt: "Kein Absetzen, kein Knick: stetig und differenzierbar.", knick: "Kein Absetzen, aber ein Knick: stetig, aber nicht differenzierbar.", sprung: "Der Graph springt: nicht stetig." };

function erkenL1(rng: Rng) {
  const type = pick(rng, ["glatt", "sprung", "luecke"] as JType[]);
  const pw = retry(() => piecewise(rng, [{ x: pick(rng, [-2, -1, 0, 1, 2]), type }]));
  const s = step("Was liegt bei A vor?", [pw.coord, text("Bei A ist der Graph ", gapA(type), ".")],
    `Bei A liegt die Stelle x = ${fmt(pw.ys[0].x)}. Laufen die beiden Seiten dort auf denselben Punkt zu?`, `Bei A: ${OPT_A[TYPE_A[type]]}.`, [wl("Verlauf", WORK_A[type])]);
  return { context: "erk1-" + type, steps: [s] };
}

function erkenL2(rng: Rng) {
  const types = shuffle(rng, ["glatt", "sprung", "luecke"] as JType[]);
  const pw = retry(() => piecewise(rng, types.map((t, i) => ({ x: [-3, 0, 3][i], type: t }))));
  const s = step("Was liegt an den Stellen A, B und C vor?", [pw.coord, text("A: ", gapA(types[0]), "   B: ", gapA(types[1]), "   C: ", gapA(types[2]))],
    `Die Stellen sind x = −3, x = 0 und x = 3. Kannst du an jeder ohne Absetzen zeichnen?`, types.map((t, i) => `${LET[i]}: ${OPT_A[TYPE_A[t]]}`).join("; ") + ".", types.map((t, i) => wl(LET[i], WORK_A[t])));
  return { context: "erk2", steps: [{ ...s, hintRetry: `Fange bei x = −3 an: Haben die beiden Seiten dort dieselbe Höhe?` }] };
}

function erkenL3(rng: Rng) {
  const types = shuffle(rng, ["glatt", "knick", "sprung"] as JType[]);
  const pw = retry(() => piecewise(rng, types.map((t, i) => ({ x: [-3, 0, 3][i], type: t }))));
  const s = step("Untersuche die Stellen A, B und C.", [pw.coord, text("A: ", gapD(types[0]), "   B: ", gapD(types[1]), "   C: ", gapD(types[2]))],
    `Die Stellen sind x = −3, x = 0 und x = 3. Wo musst du den Stift absetzen, wo gibt es einen Knick?`, types.map((t, i) => `${LET[i]}: ${OPT_D[TYPE_D[t]]}`).join("; ") + ".", types.map((t, i) => wl(LET[i], WORK_D[t])));
  const betrag: Coord = {
    t: "coord", xMin: -4, xMax: 4, yMin: -1, yMax: 4, xStep: 1, yStep: 1, yLabelEvery: 1,
    graphs: [{ fn: polyFn([0, -1]), domain: [-4, 0] }, { fn: polyFn([0, 1]), domain: [0, 4] }], points: [{ at: [0, 0] as [number, number], label: "P" }],
  };
  const s2 = step("Was gilt bei P für f(x) = |x|?", [betrag, text("Bei P ist f ", gapD("knick"), "."),
    text("Stimmt die Aussage „Jede stetige Funktion ist differenzierbar“? ", selFixed(["stimmt", "stimmt nicht"], 1, (i) => i === 0 ? "Der Graph von |x| ist bei P stetig, hat dort aber einen Knick: Er ist dort nicht differenzierbar." : "Genau: Der Graph von |x| ist das Gegenbeispiel.", { tag: "Umkehrung", code: "k11.stetig-nicht-diffbar" }), ".")],
    `Bei P liegt die Stelle x = 0. Hat der Graph dort eine eindeutige Tangente?`, "Bei P: stetig, aber nicht differenzierbar; die Aussage stimmt nicht.",
    [wl("|x| in P", WORK_D["knick"]), wl("Umkehrung", "Aus stetig folgt nicht differenzierbar: |x| ist bei P das Gegenbeispiel.")]);
  return { context: "erk3", steps: [
    { ...s, hintRetry: `Fange bei x = −3 an: Haben die beiden Seiten dort dieselbe Höhe? Erst danach zählt die Steigung.` },
    { ...s2, hintRetry: `Bei P = (0 | 0) laufen beide Stücke auf dieselbe Höhe zu. Vergleiche dann die Steigung links und rechts von P.` },
  ] };
}
stetigBlocks.push(blk("stetigkeit-graph-erkennen", (level, rng) => (level === 1 ? erkenL1(rng) : level === 2 ? erkenL2(rng) : erkenL3(rng))));


// ===========================================================================
// 42. stetigkeit-grenzwerte-ablesen

/** Gitter-Graph mit einer Nahtstelle x0: links Gerade (Wert yL bei x0), rechts Gerade (Wert yR bei x0); Funktionswert als ausgefüllter Punkt (fv) */
function gitterGraph(x0: number, yL: number, mL: number, yR: number, mR: number, fv: number): Coord {
  const left: Poly = [yL - mL * x0, mL], right: Poly = [yR - mR * x0, mR];
  const dots: [number, number][] = [[x0, fv]], circles: { center: [number, number]; r: number }[] = [];
  const hole = yL === yR && fv !== yL;
  if (hole) circles.push({ center: [x0, yL], r: RAD });
  if (yL !== yR) circles.push({ center: [x0, fv === yL ? yR : yL], r: RAD });
  const gap = hole ? RAD : 0;
  return {
    t: "coord", xMin: -4, xMax: 4, yMin: -4, yMax: 6, xStep: 1, yStep: 1, yLabelEvery: 2,
    graphs: [{ fn: polyFn(left), domain: [-4, x0 - gap] }, { fn: polyFn(right), domain: [x0 + gap, 4] }],
    dots, ...(circles.length ? { circles } : {}),
    vlines: [{ x: x0, label: "x₀" }],
  };
}

const JA_NEIN = ["ja", "nein"];
const ART3S = ["stetig", "Sprung", "Lücke"];
const nnS = (answer: number, mist: Parameters<typeof numMist>[1], extra: Record<string, unknown> = {}) => nn(answer, numMist(answer, mist), { decimal: true, ...extra });

interface Naht { x0: number; yL: number; yR: number; mL: number; mR: number; fv: number; kind: "stetig" | "sprung" | "luecke" }
function gitterNaht(rng: Rng, kinds: ("stetig" | "sprung" | "luecke")[]): Naht {
  return retry(() => {
    const x0 = randInt(rng, -2, 2), yL = randInt(rng, -1, 4), kind = pick(rng, kinds);
    const yR = kind === "sprung" ? yL + pick(rng, [-3, -2, 2, 3]) : yL;
    const mL = pick(rng, [-1, 0, 1]), mR = pick(rng, [-1, 0, 1, 2]);
    const fv = kind === "stetig" ? yL : kind === "sprung" ? (coin(rng) ? yL : yR) : yL + pick(rng, [-2, -1, 1, 2]);
    if (yR < -2 || yR > 5 || yL < -2 || yL > 5 || fv < -3 || fv > 5) return null;
    for (const x of [-4, 4]) { const a = x < x0 ? yL + mL * (x - x0) : yR + mR * (x - x0); if (a < -3.5 || a > 5.5) return null; }
    return { x0, yL, yR, mL, mR, fv, kind };
  });
}

function sideFields(n: Naht, name = "f"): (string | ReturnType<typeof nn>)[] {
  return [
    `Bei x = ${fmt(n.x0)}: linksseitig ${"\u200b".slice(0, 0)}`, nnS(n.yL, [[n.yR, "Das ist der Wert, auf den der Graph von rechts zuläuft.", "Du hast die rechte Seite abgelesen.", "Verfolge das linke Stück bis zur Stelle.", "k11.links-rechts"]]),
    ", rechtsseitig ", nnS(n.yR, [[n.yL, "Das ist der Wert, auf den der Graph von links zuläuft.", "Du hast die linke Seite abgelesen.", "Verfolge das rechte Stück bis zur Stelle.", "k11.links-rechts"]]),
    `, ${name}(${fmt(n.x0)}) = `, nnS(n.fv, [[n.fv === n.yL ? n.yR : n.yL, "Der Funktionswert ist der ausgefüllte Punkt, nicht der offene Kreis.", "Du hast den offenen Kreis als Wert genommen.", "Der ausgefüllte Punkt gehört zum Graphen.", "k11.funktionswert"]]),
  ];
}

function grenzStetigStep(n: Naht, ask: "jn" | "art"): Step {
  const ai = n.kind === "stetig" ? 0 : n.kind === "sprung" ? 1 : 2;
  const why = n.kind === "stetig" ? "Linksseitiger Wert, rechtsseitiger Wert und Funktionswert sind gleich: stetig." : n.kind === "sprung" ? "Links und rechts laufen auf verschiedene Werte zu: Sprung." : "Links und rechts laufen auf denselben Wert zu, der Funktionswert weicht ab: Lücke.";
  const field: SelectGap = ask === "jn"
    ? selFixed(JA_NEIN, n.kind === "stetig" ? 0 : 1, (i) => (i === 1 ? "Sind alle drei Werte gleich? Dann ist f stetig." : "Sind die drei Werte verschieden? Dann ist f nicht stetig."), { tag: "Stetigkeit", code: "k11.stetigkeit-jn" })
    : selFixed(ART3S, ai, (i) => (ai === 0 ? "Alle drei Werte sind gleich: Der Graph hängt zusammen." : i === 0 ? "Die Werte stimmen nicht überein: Der Graph ist nicht stetig." : ai === 2 ? "Die einseitigen Werte sind gleich, nur der Funktionswert weicht ab." : "Die einseitigen Werte sind verschieden."), { tag: "Art", code: "k11.stetigkeit-art" });
  const s = step(ask === "jn" ? `Ist f bei x = ${fmt(n.x0)} stetig?` : `Was liegt bei x = ${fmt(n.x0)} vor?`, [text(`linksseitig ${fmt(n.yL)}, rechtsseitig ${fmt(n.yR)}, f(${fmt(n.x0)}) = ${fmt(n.fv)}.`), ask === "jn" ? text("Ist f stetig? ", field) : text("An der Stelle liegt ", field, " vor.")],
    `Bei x = ${fmt(n.x0)}: Stimmen linksseitiger Wert, rechtsseitiger Wert und f(${fmt(n.x0)}) überein?`, ask === "jn" ? (n.kind === "stetig" ? "ja" : "nein") : ART3S[ai], [wl("Vergleich", why)]);
  return { ...s, hintRetry: `Vergleiche zuerst nur die beiden Seitenwerte. Erst wenn sie gleich sind, schau den Funktionswert an.` };
}

function grenzL1(rng: Rng) {
  const n = gitterNaht(rng, ["stetig", "sprung"]);
  const g = gitterGraph(n.x0, n.yL, n.mL, n.yR, n.mR, n.fv);
  const s1 = step(`Lies die Werte bei x = ${fmt(n.x0)} ab.`, [g, text(...sideFields(n))],
    `Bei x = ${fmt(n.x0)}: Welchen Wert trifft das linke Stück, welchen das rechte?`, `links ${fmt(n.yL)}, rechts ${fmt(n.yR)}, f(${fmt(n.x0)}) = ${fmt(n.fv)}.`,
    [wl("Links", `Das linke Stück läuft auf y = ${fmt(n.yL)} zu.`), wl("Rechts", `Das rechte Stück beginnt bei y = ${fmt(n.yR)}.`), wl("Funktionswert", `Der ausgefüllte Punkt liegt bei y = ${fmt(n.fv)}.`)]);
  return { context: "grenz1-" + n.kind, steps: [
    { ...s1, hintRetry: `Folge dem linken Stück bis x = ${fmt(n.x0)} und dem rechten ab dieser Stelle. Lies dazu die Höhe des Punktes bei x = ${fmt(n.x0)} ab.` },
    grenzStetigStep(n, "jn"),
  ] };
}

/** Werte-Tabelle für h → 0 */
function tabelleFn(rng: Rng, kind: "luecke" | "sprung" | "stetig") {
  const a = pick(rng, [-2, -1, 1, 2, 3]);
  const hs = [0.1, 0.01, 0.001];
  if (kind === "luecke") {
    const b = pick(rng, [-3, -2, -1, 1, 2, 3].filter((v) => a + v !== 0));
    const num: Poly = trim([-a * b, b - a, 1]);
    const f = (x: number) => x + b;
    const L = a + b;
    return { a, L, left: hs.map((h) => ({ x: a - h, y: f(a - h) })), right: hs.map((h) => ({ x: a + h, y: f(a + h) })), fa: null as number | null, yl: L, yr: L, def: `f(x) = (${polyTex(num).replace(/\^\{(\d)\}/g, "^$1").replace(/-/g, "−")})/(x − ${fmt(a)})`.replace("x − -", "x + "), texDef: `f(x)=\\frac{${polyTex(num)}}{x${a > 0 ? "-" : "+"}${Math.abs(a)}}` };
  }
  if (kind === "sprung") {
    const k = pick(rng, [1, 2]), m = pick(rng, [0, 1, 2, 3]);
    const f = (x: number) => (x < a ? m - k : m + k);
    return { a, L: m, left: hs.map((h) => ({ x: a - h, y: f(a - h) })), right: hs.map((h) => ({ x: a + h, y: f(a + h) })), fa: null as number | null, yl: m - k, yr: m + k, def: "", texDef: `f(x)=${m === 0 ? "" : m + "+"}${k === 1 ? "" : k}\\frac{x${a > 0 ? "-" : "+"}${Math.abs(a)}}{|x${a > 0 ? "-" : "+"}${Math.abs(a)}|}` };
  }
  const c = pick(rng, [1, 2, 3]), d = pick(rng, [-3, -2, -1, 0, 1, 2]);
  const p: Poly = [d + c * a * a, -2 * c * a, c];
  const f = (x: number) => at(p, x);
  return { a, L: f(a), left: hs.map((h) => ({ x: a - h, y: f(a - h) })), right: hs.map((h) => ({ x: a + h, y: f(a + h) })), fa: f(a) as number | null, yl: f(a), yr: f(a), def: "", texDef: `f(x)=${polyTex(p)}` };
}
const r3 = (v: number) => Math.round(v * 1e6) / 1e6;

function grenzL2(rng: Rng) {
  const kind = pick(rng, ["luecke", "sprung", "stetig"] as const);
  const t = tabelleFn(rng, kind);
  const n: Naht = { x0: t.a, yL: r3(t.yl), yR: r3(t.yr), mL: 0, mR: 0, fv: t.fa === null ? NaN : r3(t.fa), kind };
  const head: Content = { t: "math", tex: t.texDef };
  const rows = (pts: { x: number; y: number }[]) => pts.map((p) => [[`x = ${fmt(r3(p.x))}`], [fmt(r3(p.y))]]);
  const tab: Content = { t: "table", head: [["x"], ["f(x)"]], rows: [...rows(t.left), [[`x = ${fmt(t.a)}`], [t.fa === null ? "nicht definiert" : fmt(r3(t.fa))]], ...rows(t.right)] as never, rowHeads: true };
  const s1 = step("Wohin laufen die Funktionswerte?", [head, tab, text(`Von links nähern sich die Werte ${""}`, nnS(n.yL, [[n.yR, "Das ist der Wert von der rechten Seite. Schau auf die Zeilen mit x < " + fmt(t.a) + ".", "Du hast die rechte Seite abgelesen.", "Die Zeilen oberhalb von x = " + fmt(t.a) + " gehören zur linken Seite.", "k11.links-rechts"]]), ", von rechts ", nnS(n.yR, [[n.yL, "Das ist der Wert von der linken Seite. Schau auf die Zeilen mit x > " + fmt(t.a) + ".", "Du hast die linke Seite abgelesen.", "Die Zeilen unterhalb von x = " + fmt(t.a) + " gehören zur rechten Seite.", "k11.links-rechts"]]), ".")],
    `In der Tabelle rückt x von beiden Seiten an ${fmt(t.a)} heran. Welche Werte zeigen die Zeilen links, welche rechts?`, `links ${fmt(n.yL)}, rechts ${fmt(n.yR)}.`, [wl("Links", `Die Werte nähern sich ${fmt(n.yL)}.`), wl("Rechts", `Die Werte nähern sich ${fmt(n.yR)}.`)]);
  const ai = kind === "stetig" ? 0 : kind === "sprung" ? 1 : 2;
  const s2 = step(`Was liegt bei x = ${fmt(t.a)} vor?`, [head, text(`Linksseitig ${fmt(n.yL)}, rechtsseitig ${fmt(n.yR)}; f(${fmt(t.a)}) ${t.fa === null ? "ist nicht definiert" : "= " + fmt(r3(t.fa))}.`), text("An der Stelle liegt ", selFixed(ART3S, ai, (i) => (ai === 0 ? "Die einseitigen Werte sind gleich dem Funktionswert: Der Graph hängt zusammen." : i === 0 ? "Hier ist der Funktionswert nicht definiert oder die einseitigen Werte sind verschieden: nicht stetig." : ai === 2 ? "Die einseitigen Werte sind gleich, nur der Funktionswert fehlt." : "Die einseitigen Werte sind verschieden."), { tag: "Art", code: "k11.stetigkeit-art" }), " vor.")],
    `Bei x = ${fmt(t.a)}: Sind die Werte von links und rechts gleich? Passt f(${fmt(t.a)}) dazu?`, ART3S[ai], [wl("Vergleich", ai === 0 ? "Links, rechts und Funktionswert stimmen überein." : ai === 1 ? "Links und rechts laufen auf verschiedene Werte zu." : "Links und rechts laufen auf denselben Wert, aber f ist dort nicht definiert.")]);
  return { context: "grenz2-" + kind, steps: [
    { ...s1, hintRetry: `Die Zeilen mit x < ${fmt(t.a)} gehören zur linken Seite, die mit x > ${fmt(t.a)} zur rechten. Lies dort die f(x)-Werte ab.` },
    { ...s2, hintRetry: `Vergleiche zuerst nur die beiden Seitenwerte. Erst wenn sie gleich sind, schau den Funktionswert an.` },
  ] };
}

function grenzL3(rng: Rng) {
  const n = gitterNaht(rng, ["luecke"]);
  const g = gitterGraph(n.x0, n.yL, n.mL, n.yR, n.mR, n.fv);
  const s1 = step(`Lies die Werte bei x = ${fmt(n.x0)} ab.`, [g, text(...sideFields(n))],
    `Bei x = ${fmt(n.x0)}: Welchen Wert trifft das linke Stück, welchen das rechte, und wo liegt der ausgefüllte Punkt?`, `links ${fmt(n.yL)}, rechts ${fmt(n.yR)}, f(${fmt(n.x0)}) = ${fmt(n.fv)}.`,
    [wl("Links", `Das linke Stück läuft auf y = ${fmt(n.yL)} zu.`), wl("Rechts", `Das rechte Stück beginnt bei y = ${fmt(n.yR)}.`), wl("Funktionswert", `Der ausgefüllte Punkt liegt bei y = ${fmt(n.fv)}.`)]);
  return { context: "grenz3-" + n.kind, steps: [
    { ...s1, hintRetry: `Folge dem linken Stück bis x = ${fmt(n.x0)} und dem rechten ab dieser Stelle. Lies dazu die Höhe des Punktes bei x = ${fmt(n.x0)} ab.` },
    grenzStetigStep(n, "art"),
  ] };
}
stetigBlocks.push(blk("stetigkeit-grenzwerte-ablesen", (level, rng) => (level === 1 ? grenzL1(rng) : level === 2 ? grenzL2(rng) : grenzL3(rng))));

// ===========================================================================
// Bild zur abschnittsweisen Funktion (nur im Lösungsweg: Sprung bzw. Knick wäre sonst ablesbar)

/** Graph beider Stücke um die Nahtstelle x0: linkes Stück mit vollem Punkt, rechtes Stück bei Sprung mit offenem Kreis;
 *  tangents = die beiden Tangenten an der Nahtstelle als kurze Strecken (ohne Werte) */
function pieceCoord(l: Poly, r: Poly, x0: number, tangents = false): Coord {
  const lo = x0 - 2, hi = x0 + 2;
  const ys: number[] = [];
  for (let i = 0; i <= 16; i++) { const x = lo + (i * (hi - lo)) / 16; ys.push(x <= x0 ? at(l, x) : at(r, x)); }
  ys.push(at(r, x0), 0);
  const span0 = Math.max(...ys) - Math.min(...ys);
  const yStep = span0 <= 10 ? 1 : span0 <= 20 ? 2 : span0 <= 50 ? 5 : 10;
  const yMin = (Math.floor(Math.min(...ys) / yStep) - 1) * yStep, yMax = (Math.ceil(Math.max(...ys) / yStep) + 1) * yStep;
  const xMin = Math.min(Math.floor(lo), -1), xMax = Math.max(Math.ceil(hi), 1);
  const vl = at(l, x0), vr = at(r, x0);
  const jump = Math.abs(vl - vr) > 1e-9;
  const tl = at(derive(l), x0), tr = at(derive(r), x0);
  const tan = (m: number, y0: number, from: number, to: number) => ({ fn: polyFn([y0 - m * x0, m]), domain: [from, to] as [number, number], color: "aux" as const, dashed: true });
  return {
    t: "coord", xMin, xMax, yMin, yMax, xStep: 1, yStep, yLabelEvery: yStep * ((yMax - yMin) / yStep > 10 ? 2 : 1),
    graphs: [{ fn: polyFn(l), domain: [lo, x0], color: "g1" }, { fn: polyFn(r), domain: [x0, hi], color: "g1" }, ...(tangents ? [tan(tl, vl, x0 - 1, x0 + 0.6), tan(tr, vr, x0 - 0.6, x0 + 1)] : [])],
    vlines: [{ x: x0, color: "aux", label: `x = ${fmt(x0)}` }],
    dots: [[x0, vl]],
    ...(jump ? { holes: [[x0, vr] as [number, number]] } : {}),
  };
}

// ===========================================================================
// 43. stetigkeit-abschnittsweise

const pwLines = (f: Poly, g: Poly, x0: number) => [
  disp(`f(x)=${polyTex(f)}\\quad\\text{für } x\\le ${x0}`),
  disp(`f(x)=${polyTex(g)}\\quad\\text{für } x>${x0}`),
];

const STETIG2 = ["stetig", "nicht stetig"];
function pieceStep(which: "links" | "rechts", p: Poly, x0: number, given: Content[], other: number[]): Step {
  const v = at(p, x0);
  const ph = which === "links" ? `x ≤ ${fmt(x0)}` : `x > ${fmt(x0)}`;
  const gapW = nnS(v, [[other[0], `Für ${ph} gilt das ${which === "links" ? "linke" : "rechte"} Stück, nicht das andere.`, "Du hast in das falsche Stück eingesetzt.", `Setze x = ${fmt(x0)} in den Term ein, der für ${ph} gilt.`, "k11.stueck-falsch"], [at(p, -x0), "Achte beim Einsetzen auf das Vorzeichen.", "Du hast mit dem Gegenwert der Stelle gerechnet.", "Setze genau die Nahtstelle ein.", "k11.vz-testwert"]]);
  const label = `Wert bei x = ${fmt(x0)}:`;
  return step(`Berechne den Wert des ${which === "links" ? "linken" : "rechten"} Stücks bei x = ${fmt(x0)}.`, [...given, text(`Stück für ${ph}: ${label} `, gapW)],
    `Welcher Term gilt für ${ph}? Setze die Nahtstelle dort ein.`, `Wert: ${fmt(v)}.`, [wl("Einsetzen", `Term für ${ph} bei x = ${fmt(x0)}: ${fmt(v)}.`)]);
}

function abschnL1(rng: Rng) {
  const x0 = randInt(rng, -2, 3), a = pick(rng, [1, 2, -1, -2]), b = randInt(rng, -3, 3);
  const cont = coin(rng);
  const l: Poly = trim([b, a]);
  const vl = at(l, x0);
  const c = pick(rng, [1, 2, 3, -1, -2].filter((c) => c !== a));
  const d = cont ? vl - c * x0 : vl - c * x0 + pick(rng, [-2, -1, 1, 2]);
  const r: Poly = trim([d, c]);
  const g = pwLines(l, r, x0);
  const s1 = pieceStep("links", l, x0, g, [at(r, x0)]);
  const s2 = pieceStep("rechts", r, x0, [...g, text(`Linkes Stück: ${fmt(at(l, x0))}.`)], [vl]);
  const same = Math.abs(at(l, x0) - at(r, x0)) < 1e-9;
  const s3 = step("Ist f an der Nahtstelle stetig?", [...g, text(`Linkes Stück: ${fmt(at(l, x0))}; rechtes Stück: ${fmt(at(r, x0))}.`), text(`Bei x = ${fmt(x0)} ist f `, selFixed(STETIG2, same ? 0 : 1, (i) => (i === 1 ? "Die Werte beider Stücke stimmen überein: Die Stücke treffen sich." : "Die Werte der Stücke sind verschieden: Die Stücke treffen sich nicht."), { tag: "Stetigkeit", code: "k11.stetigkeit-jn" }), ".")],
    `Bei x = ${fmt(x0)}: Welchen Wert liefert das linke Stück, welchen das rechte?`, same ? "stetig" : "nicht stetig", [wl("Vergleich", `${fmt(at(l, x0))} ${same ? "=" : "≠"} ${fmt(at(r, x0))}.`), wlShow("Graph", same ? `Die Stücke treffen sich bei x = ${fmt(x0)}: Der Graph hat dort keinen Sprung.` : `Die Stücke treffen sich bei x = ${fmt(x0)} nicht: Der Graph springt dort.`, [pieceCoord(l, r, x0)])]);
  return { context: "abs1", steps: [s1, s2, s3] };
}

function abschnL2(rng: Rng) {
  const x0 = pick(rng, [-2, -1, 1, 2]);
  const a = pick(rng, [1, 2, 3, -1]);
  const cont = coin(rng);
  // links lineares Stück a·x (Steigung a), rechts quadratisches Stück x² + d
  const l: Poly = [0, a];
  const vl = at(l, x0);
  const dd = cont ? vl - x0 * x0 : vl - x0 * x0 + pick(rng, [-2, -1, 1, 2]);
  const r: Poly = trim([dd, 0, 1]);
  const g = pwLines(l, r, x0);
  const s1 = pieceStep("links", l, x0, g, [at(r, x0)]);
  const s2 = pieceStep("rechts", r, x0, [...g, text(`Linkes Stück: ${fmt(vl)}.`)], [vl]);
  const same = Math.abs(vl - at(r, x0)) < 1e-9;
  const s3 = step("Ist f an der Nahtstelle stetig?", [...g, text(`Linkes Stück: ${fmt(vl)}; rechtes Stück: ${fmt(at(r, x0))}.`), text(`Bei x = ${fmt(x0)} ist f `, selFixed(STETIG2, same ? 0 : 1, (i) => (i === 1 ? "Die Werte beider Stücke stimmen überein: Die Stücke treffen sich." : "Die Werte der Stücke sind verschieden: Die Stücke treffen sich nicht."), { tag: "Stetigkeit", code: "k11.stetigkeit-jn" }), ".")],
    `Bei x = ${fmt(x0)}: Welchen Wert liefert das linke Stück, welchen das rechte?`, same ? "stetig" : "nicht stetig", [wl("Vergleich", `${fmt(vl)} ${same ? "=" : "≠"} ${fmt(at(r, x0))}.`), wlShow("Graph", same ? `Die Stücke treffen sich bei x = ${fmt(x0)}: Der Graph hat dort keinen Sprung.` : `Die Stücke treffen sich bei x = ${fmt(x0)} nicht: Der Graph springt dort.`, [pieceCoord(l, r, x0)])]);
  return { context: "abs2", steps: [s1, s2, s3] };
}

function eqGapA(answer: string, vars: string[], mistakes: NonNullable<EquationGap["mistakes"]> = []): EquationGap {
  return { gap: "equation", answer, vars, form: "model", mistakes };
}

function abschnL3(rng: Rng) {
  const x0 = pick(rng, [2, 3]);
  const quad = coin(rng);
  const a0 = pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
  const left: Poly = quad ? [0, 0, a0] : [0, a0];
  const pw = quad ? x0 * x0 : x0;
  // a·x0^k = v, rechts m·x + c
  const v = a0 * pw;
  const m = pick(rng, [1, 2, -1, 3]);
  const c = v - m * x0;
  const right: Poly = trim([c, m]);
  const leftTex = quad ? "a x^{2}" : "a x";
  const g: Content[] = [disp(`f(x)=${leftTex}\\quad\\text{für } x\\le ${x0}`), disp(`f(x)=${polyTex(right)}\\quad\\text{für } x>${x0}`), text("f soll an der Stelle " + x0 + " stetig sein.")];
  const vr = at(right, x0);
  const s1 = step(`Berechne den Wert des rechten Stücks bei x = ${x0}.`, [...g, text(`Rechtes Stück bei x = ${x0}: `, nnS(vr, [[at(right, -x0), "Achte beim Einsetzen auf das Vorzeichen.", "Du hast mit dem Gegenwert der Stelle gerechnet.", "Setze genau die Nahtstelle ein.", "k11.vz-testwert"], [at(right, 0), "Setze x = " + x0 + " ein, nicht 0.", "Du hast die falsche Stelle eingesetzt.", "Setze die Nahtstelle ein.", "k11.stueck-falsch"]]))],
    "Welcher Term gilt für x > " + x0 + "? Setze die Nahtstelle dort ein.", `Wert: ${fmt(vr)}.`, [wl("Einsetzen", `Rechtes Stück bei x = ${x0}: ${fmt(vr)}.`)]);
  const eqAns = quad ? `a*${x0 * x0}=${fmt(vr)}` : `a*${x0}=${fmt(vr)}`;
  const s2 = step("Stelle die Gleichung für a auf.", [...g, text(`Rechtes Stück: ${fmt(vr)}.`), text("Gleichung: ", eqGapA(eqAns.replace(/,/g, "."), ["a"], [
    { equation: `a=${fmt(vr)}`.replace(/,/g, "."), message: "Setze die Nahtstelle auch im linken Stück ein: Dort steht a · " + (quad ? x0 + "²" : String(x0)) + ".", tag: "linkes Stück nicht eingesetzt", code: "k11.nahtstelle-links", why: "Du hast vergessen, die Nahtstelle im linken Stück einzusetzen." }]))],
    `Bei x = ${x0} liefert das rechte Stück ${fmt(vr)}. Welche Gleichung ergibt der linke Term?`, `${quad ? `a · ${x0}² ` : `a · ${x0} `}= ${fmt(vr)}.`, [wl("Stetigkeit", "Linker Wert = rechter Wert an der Nahtstelle."), wl("Gleichung", `${quad ? `a · ${x0 * x0}` : `a · ${x0}`} = ${fmt(vr)}.`)]);
  const s3 = step("Löse die Gleichung.", [...g, text(`${quad ? `a · ${x0 * x0}` : `a · ${x0}`} = ${fmt(vr)}.`), text("a = ", nnS(a0, [[vr, "Teile noch durch den Faktor vor a.", "Du hast den Wert des rechten Stücks als a genommen.", "Löse die Gleichung nach a auf.", "k11.halbe-loesung"], [-a0, "Prüfe das Vorzeichen.", "Du hast das Vorzeichen vertauscht.", "Setze a in die Gleichung ein.", "k11.vz"]]))],
    `In ${quad ? `a · ${x0 * x0}` : `a · ${x0}`} = ${fmt(vr)}: Durch welche Zahl teilst du?`, `a = ${fmt(a0)}.`, [wl("Teilen", `a = ${fmt(vr)} : ${fmt(pw)} = ${fmt(a0)}.`), wlShow("Graph", `Mit a = ${fmt(a0)} treffen sich die Stücke bei x = ${x0}: kein Sprung.`, [pieceCoord(left, right, x0)])]);
  return { context: "abs3", steps: [
    s1,
    { ...s2, hintRetry: `Linkes und rechtes Stück müssen bei x = ${x0} denselben Wert haben.` },
    s3,
  ] };
}
stetigBlocks.push(blk("stetigkeit-abschnittsweise", (level, rng) => (level === 1 ? abschnL1(rng) : level === 2 ? abschnL2(rng) : abschnL3(rng))));

// ===========================================================================
// 44. diffbar-abschnitt-pruefen

const DIFF3 = ["differenzierbar", "nicht differenzierbar (Knick)", "nicht stetig"];

function diffAnswer(vl: number, vr: number, sl: number, sr: number): number { return Math.abs(vl - vr) > 1e-9 ? 2 : Math.abs(sl - sr) > 1e-9 ? 1 : 0; }

function diffSteps(l: Poly, r: Poly, x0: number, ctx: string) {
  const dl = derive(l), dr = derive(r);
  const vl = at(l, x0), vr = at(r, x0), sl = at(dl, x0), sr = at(dr, x0);
  const ans = diffAnswer(vl, vr, sl, sr);
  const g = [disp(`f(x)=${polyTex(l)}\\quad\\text{für } x\\le ${x0}`), disp(`f(x)=${polyTex(r)}\\quad\\text{für } x>${x0}`)];
  const s1 = step(`Prüfe die Stetigkeit bei x = ${fmt(x0)}.`, [...g, text("Linker Wert ", nnS(vl, [[vr, "Für x ≤ " + fmt(x0) + " gilt das linke Stück.", "Du hast in das rechte Stück eingesetzt.", "Setze die Nahtstelle in den Term ein, der für x ≤ " + fmt(x0) + " gilt.", "k11.stueck-falsch"]]), ", rechter Wert ", nnS(vr, [[vl, "Für x > " + fmt(x0) + " gilt das rechte Stück.", "Du hast in das linke Stück eingesetzt.", "Setze die Nahtstelle in den Term ein, der für x > " + fmt(x0) + " gilt.", "k11.stueck-falsch"]]))],
    `Bei x = ${fmt(x0)}: Welchen Wert liefert das linke Stück, welchen das rechte?`, `Linker Wert ${fmt(vl)}, rechter Wert ${fmt(vr)}.`, [wl("Links", `Linkes Stück: ${fmt(vl)}.`), wl("Rechts", `Rechtes Stück: ${fmt(vr)}.`)]);
  const s2 = step(`Bestimme die Steigung von links bei x = ${fmt(x0)}.`, [...g, text(`f′ des linken Stücks bei x = ${fmt(x0)}: `, nnS(sl, [[sr, "Leite das Stück ab, das für x ≤ " + fmt(x0) + " gilt.", "Du hast das rechte Stück abgeleitet.", "Leite das linke Stück ab und setze die Nahtstelle ein.", "k11.stueck-falsch"], [vl, "Das ist der Funktionswert. Gesucht ist die Steigung, also die Ableitung.", "Du hast f statt f′ eingesetzt.", "Leite das Stück ab.", "k11.f-statt-fs"]]))],
    `Leite das linke Stück ab. Welche Steigung hat es bei x = ${fmt(x0)}?`, `Steigung von links: ${fmt(sl)}.`, [wl("Ableiten", `f′(x) = ${polyText(dl)} für x ≤ ${fmt(x0)}.`), wl("Einsetzen", `Bei x = ${fmt(x0)}: ${fmt(sl)}.`)]);
  const s3 = step(`Bestimme die Steigung von rechts bei x = ${fmt(x0)}.`, [...g, text(`f′ des rechten Stücks bei x = ${fmt(x0)}: `, nnS(sr, [[sl, "Leite das Stück ab, das für x > " + fmt(x0) + " gilt.", "Du hast das linke Stück abgeleitet.", "Leite das rechte Stück ab und setze die Nahtstelle ein.", "k11.stueck-falsch"], [vr, "Das ist der Funktionswert. Gesucht ist die Steigung, also die Ableitung.", "Du hast f statt f′ eingesetzt.", "Leite das Stück ab.", "k11.f-statt-fs"]]))],
    `Leite das rechte Stück ab. Welche Steigung hat es bei x = ${fmt(x0)}?`, `Steigung von rechts: ${fmt(sr)}.`, [wl("Ableiten", `f′(x) = ${polyText(dr)} für x > ${fmt(x0)}.`), wl("Einsetzen", `Bei x = ${fmt(x0)}: ${fmt(sr)}.`)]);
  const s4 = step("Was gilt an der Nahtstelle?", [...g, text(`Werte: ${fmt(vl)} und ${fmt(vr)}; Steigungen: ${fmt(sl)} und ${fmt(sr)}.`), text(`Bei x = ${fmt(x0)} ist f `, selFixed(DIFF3, ans, (i) => (ans === 2 ? "Die Werte beider Stücke sind verschieden: Die Stücke treffen sich nicht, f ist nicht stetig." : ans === 1 ? (i === 0 ? "Die Steigungen sind verschieden: Es gibt einen Knick, keine eindeutige Tangente." : "Die Werte stimmen überein: f ist stetig.") : (i === 1 ? "Die Steigungen sind gleich: Es gibt keinen Knick." : "Die Werte stimmen überein: f ist stetig.")), { tag: "Differenzierbarkeit", code: "k11.diffbar-art" }), ".")],
    `Bei x = ${fmt(x0)}: Sind die Werte gleich, und sind die Steigungen gleich?`, DIFF3[ans], [wl("Werte", `${fmt(vl)} ${vl === vr ? "=" : "≠"} ${fmt(vr)}.`), wl("Steigungen", `${fmt(sl)} ${sl === sr ? "=" : "≠"} ${fmt(sr)}.`), wl("Schluss", DIFF3[ans] + "."),
      wlShow("Graph", ans === 2 ? "Die Stücke treffen sich nicht: Der Graph springt an der Nahtstelle." : ans === 1 ? "Die Tangenten der beiden Stücke (gestrichelt) haben verschiedene Richtungen: ein Knick." : "Die Tangenten der beiden Stücke (gestrichelt) fallen zusammen: kein Knick.", [pieceCoord(l, r, x0, true)])]);
  return { context: ctx, steps: [
    { ...s1, hintRetry: `Setze x = ${fmt(x0)} zuerst in das linke Stück ${polyText(l)} ein. Danach dasselbe mit dem rechten Stück ${polyText(r)}.` },
    s2,
    s3,
    s4,
  ] };
}
const polyText = (p: Poly) => polyTex(p).replace(/\^\{(\d+)\}/g, (_m, n: string) => "^" + n).replace(/-/g, "−");

function diffL1(rng: Rng) {
  const x0 = pick(rng, [-1, 1, 2]);
  const kind = pick(rng, ["glatt", "knick", "sprung"]);
  const l: Poly = [0, 0, 1];
  const vl = x0 * x0, sl = 2 * x0;
  const m = kind === "glatt" ? sl : pick(rng, [1, 2, 3, -1, 0].filter((v) => v !== sl));
  const c = vl - m * x0 + (kind === "sprung" ? pick(rng, [-2, -1, 1, 2]) : 0);
  return diffSteps(l, trim([c, m]), x0, "diff1-" + kind);
}
function diffL2(rng: Rng) {
  const x0 = pick(rng, [-1, 1, 2]);
  const kind = pick(rng, ["glatt", "knick", "sprung"]);
  const a = pick(rng, [1, 2, -1]);
  const l: Poly = [0, 0, a];
  const vl = a * x0 * x0, sl = 2 * a * x0;
  const p = pick(rng, [1, -1, 2, -2]);
  const s = kind === "glatt" ? sl : sl + pick(rng, [-2, -1, 1, 2]);
  const v0 = vl + (kind === "sprung" ? pick(rng, [-2, -1, 1, 2]) : 0);
  // rechts p(x−x0)² + s(x−x0) + v0
  const r: Poly = add(add(scale(mul([-x0, 1], [-x0, 1]), p), scale([-x0, 1], s)), [v0]);
  return diffSteps(l, r, x0, "diff2-" + kind);
}
/** Koeffizient vor einer Variablen als Text für Gleichungs-Felder: 1 → „a“, −1 → „-a“, 2 → „2a“ */
const coT = (n: number, v: string) => (n === 1 ? v : n === -1 ? `−${v}` : `${fmt(n)}${v}`);
const co = (n: number, v: string) => (n === 1 ? v : n === -1 ? `-${v}` : `${n}${v}`);

function diffL3(rng: Rng) {
  const fam = coin(rng) ? 1 : 2;
  const x0 = pick(rng, [-2, -1, 1, 2]);
  const x2 = x0 * x0;
  const c = x2 === 1 ? pick(rng, [-8, -6, -4, -3, -2, -1, 1, 2, 3, 4, 6, 8]) : pick(rng, [-16, -12, -8, -4, 4, 8, 12, 16]);
  const cTxt = c >= 0 ? `+${c}` : `${c}`;
  const cTex = c >= 0 ? `+${c}` : `-${Math.abs(c)}`;
  const cShow = `${c >= 0 ? "+" : "−"} ${Math.abs(c)}`;
  const xs = x0 < 0 ? `(${fmt(x0)})` : `${fmt(x0)}`;
  if (fam === 1) {
    // links a x², rechts b x + c
    const a = -c / x2, b = 2 * a * x0;
    const tex = [disp(`f(x)=a x^{2}\\quad\\text{für } x\\le ${x0}`), disp(`f(x)=b x${cTex}\\quad\\text{für } x>${x0}`), text(`f soll bei x = ${fmt(x0)} stetig und differenzierbar sein.`)];
    const eq1 = `${co(x2, "a")}=${co(x0, "b")}${cTxt}`, eq2 = `${co(2 * x0, "a")}=b`;
    const s1 = step("Stelle die Gleichung für die Stetigkeit auf.", [...tex, text("Gleichung: ", eqGapA(eq1, ["a", "b"], [...(x0 !== 1 ? [{ equation: `${co(x0, "a")}=${co(x0, "b")}${cTxt}`, message: "Im linken Stück steht a · x²: Setze die Nahtstelle in x² ein.", tag: "Quadrat vergessen", code: "k11.nahtstelle-links", why: "Du hast x statt x² eingesetzt." }] : [])]))],
      `Bei x = ${fmt(x0)}: Welchen Wert liefert das linke Stück, welchen das rechte?`, `${coT(x2, "a")} = ${coT(x0, "b")} ${cShow}.`, [wl("Stetigkeit", "Linker Wert = rechter Wert."), wl("Gleichung", `a · ${xs}² = b · ${xs} ${cShow}.`)]);
    const s2 = step("Stelle die Gleichung für die Differenzierbarkeit auf.", [...tex, text("Gleichung: ", eqGapA(eq2, ["a", "b"], [{ equation: `${co(x0, "a")}=b`, message: "Die Ableitung von a x² ist 2a x: Der Exponent wird zum Faktor.", tag: "nicht abgeleitet", code: "k11.ableitung-potenz", why: "Du hast die Ableitung von a x² falsch gebildet." }]))],
      `Bei x = ${fmt(x0)}: Welche Steigung hat das linke Stück, welche das rechte?`, `${coT(2 * x0, "a")} = b.`, [wl("Ableitungen", `Links: 2a x, rechts: b. Bei x = ${fmt(x0)}: ${coT(2 * x0, "a")} = b.`)]);
    const s3 = step("Bestimme a.", [...tex, text(`${coT(x2, "a")} = ${coT(x0, "b")} ${cShow}; ${coT(2 * x0, "a")} = b.`), text("a = ", nnS(a, [[b, "Setze b = " + fmt(2 * x0) + "a in die erste Gleichung ein und löse nach a.", "Du hast b als a genommen.", "Ersetze b durch " + fmt(2 * x0) + "a.", "k11.einsetzen"], [-a, "Prüfe das Vorzeichen beim Einsetzen.", "Du hast das Vorzeichen vertauscht.", "Setze a in beide Gleichungen ein.", "k11.vz"]]))],
      "Ersetze b in der ersten Gleichung durch " + fmt(2 * x0) + "a.", `a = ${fmt(a)}.`, [wl("Einsetzen", `${coT(x2, "a")} = ${xs} · ${coT(2 * x0, "a")} ${cShow} = ${coT(2 * x2, "a")} ${cShow}.`), wl("Lösen", `${coT(x2, "a")} − ${coT(2 * x2, "a")} = ${fmt(c)} ergibt ${coT(-x2, "a")} = ${fmt(c)}, also a = ${fmt(a)}.`)]);
    const s4 = step("Bestimme b.", [...tex, text(`a = ${fmt(a)}; ${coT(2 * x0, "a")} = b.`), text("b = ", nnS(b, [[a, "Setze a in b = " + fmt(2 * x0) + "a ein.", "Du hast a als b genommen.", "Rechne mit b = " + fmt(2 * x0) + "a.", "k11.einsetzen"], [-b, "Prüfe das Vorzeichen.", "Du hast das Vorzeichen vertauscht.", "Setze a ein.", "k11.vz"]]))],
      `Mit a = ${fmt(a)}: Was ergibt ${coT(2 * x0, "a")} = b?`, `b = ${fmt(b)}.`, [wl("Einsetzen", `b = ${fmt(2 * x0)} · ${a < 0 ? `(${fmt(a)})` : fmt(a)} = ${fmt(b)}.`), wlShow("Graph", `Mit a = ${fmt(a)} und b = ${fmt(b)} gehen die Stücke bei x = ${fmt(x0)} ohne Sprung und ohne Knick ineinander über.`, [pieceCoord([0, 0, a], [c, b], x0, true)])]);
    return { context: "diff3a", steps: [s1, s2, s3, s4] };
  }
  // links a x + c, rechts b x²
  const b = -c / x2, a = 2 * b * x0;
  const tex = [disp(`f(x)=a x${cTex}\\quad\\text{für } x\\le ${x0}`), disp(`f(x)=b x^{2}\\quad\\text{für } x>${x0}`), text(`f soll bei x = ${fmt(x0)} stetig und differenzierbar sein.`)];
  const eq1 = `${co(x0, "a")}${cTxt}=${co(x2, "b")}`, eq2 = `a=${co(2 * x0, "b")}`;
  const s1 = step("Stelle die Gleichung für die Stetigkeit auf.", [...tex, text("Gleichung: ", eqGapA(eq1, ["a", "b"], [...(x0 !== 1 ? [{ equation: `${co(x0, "a")}${cTxt}=${co(x0, "b")}`, message: "Im rechten Stück steht b · x²: Setze die Nahtstelle in x² ein.", tag: "Quadrat vergessen", code: "k11.nahtstelle-links", why: "Du hast x statt x² eingesetzt." }] : [])]))],
    `Bei x = ${fmt(x0)}: Welchen Wert liefert das linke Stück, welchen das rechte?`, `${coT(x0, "a")} ${cShow} = ${coT(x2, "b")}.`, [wl("Stetigkeit", "Linker Wert = rechter Wert."), wl("Gleichung", `a · ${xs} ${cShow} = b · ${xs}².`)]);
  const s2 = step("Stelle die Gleichung für die Differenzierbarkeit auf.", [...tex, text("Gleichung: ", eqGapA(eq2, ["a", "b"], [{ equation: `a=${co(x0, "b")}`, message: "Die Ableitung von b x² ist 2b x: Der Exponent wird zum Faktor.", tag: "nicht abgeleitet", code: "k11.ableitung-potenz", why: "Du hast die Ableitung von b x² falsch gebildet." }]))],
    `Bei x = ${fmt(x0)}: Welche Steigung hat das linke Stück, welche das rechte?`, `a = ${coT(2 * x0, "b")}.`, [wl("Ableitungen", `Links: a, rechts: 2b x. Bei x = ${fmt(x0)}: a = ${coT(2 * x0, "b")}.`)]);
  const s3 = step("Bestimme b.", [...tex, text(`${coT(x0, "a")} ${cShow} = ${coT(x2, "b")}; a = ${coT(2 * x0, "b")}.`), text("b = ", nnS(b, [[a, "Ersetze a in der ersten Gleichung durch " + fmt(2 * x0) + "b und löse nach b.", "Du hast a als b genommen.", "Ersetze a durch " + fmt(2 * x0) + "b.", "k11.einsetzen"], [-b, "Prüfe das Vorzeichen beim Einsetzen.", "Du hast das Vorzeichen vertauscht.", "Setze b in beide Gleichungen ein.", "k11.vz"]]))],
    "Ersetze a in der ersten Gleichung durch " + fmt(2 * x0) + "b.", `b = ${fmt(b)}.`, [wl("Einsetzen", `${xs} · ${coT(2 * x0, "b")} ${cShow} = ${coT(x2, "b")}, also ${coT(2 * x2, "b")} ${cShow} = ${coT(x2, "b")}.`), wl("Lösen", `${coT(2 * x2, "b")} − ${coT(x2, "b")} = ${fmt(-c)} ergibt ${coT(x2, "b")} = ${fmt(-c)}, also b = ${fmt(b)}.`)]);
  const s4 = step("Bestimme a.", [...tex, text(`b = ${fmt(b)}; a = ${coT(2 * x0, "b")}.`), text("a = ", nnS(a, [[b, "Setze b in a = " + fmt(2 * x0) + "b ein.", "Du hast b als a genommen.", "Rechne mit a = " + fmt(2 * x0) + "b.", "k11.einsetzen"], [-a, "Prüfe das Vorzeichen.", "Du hast das Vorzeichen vertauscht.", "Setze b ein.", "k11.vz"]]))],
    `Mit b = ${fmt(b)}: Was ergibt a = ${coT(2 * x0, "b")}?`, `a = ${fmt(a)}.`, [wl("Einsetzen", `a = ${fmt(2 * x0)} · ${b < 0 ? `(${fmt(b)})` : fmt(b)} = ${fmt(a)}.`), wlShow("Graph", `Mit a = ${fmt(a)} und b = ${fmt(b)} gehen die Stücke bei x = ${fmt(x0)} ohne Sprung und ohne Knick ineinander über.`, [pieceCoord([c, a], [0, 0, b], x0, true)])]);
  return { context: "diff3b", steps: [s1, s2, s3, s4] };
}
stetigBlocks.push(blk("diffbar-abschnitt-pruefen", (level, rng) => (level === 1 ? diffL1(rng) : level === 2 ? diffL2(rng) : diffL3(rng))));
