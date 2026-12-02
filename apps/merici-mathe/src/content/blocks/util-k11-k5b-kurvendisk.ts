// Klasse 11 · Kapitel 5.5 Vom Funktionsterm zum Graphen (Blöcke kurvendisk-bedingung-eigenschaft, kurvendisk-skizze-eigenschaften,
// kurvendisk-term-graph-zuordnen, kurvendisk-komplett-kubik, kurvendisk-komplett-grad4).
// Ketten: jeder Schritt hat eigene Prüfung, eigenen Tipp, eigene typische Fehler; Folgeschritte zeigen das RICHTIGE Vorergebnis als Anzeige.

import type { BlockDef, Content, Inline, Pt, Rng, SelectGap, Step } from "../types";
import {
  ART3, add, analyse, artGap, at, blk, coin, derive, derivMistakes, disp, famB, famK3, famS4, fmt, fromRoots, graphCoord, K3_PAIRS,
  lm, lmPairs, nn, pick, pickGap, pin, plainTable, polyText, polyTex, ptTxt, randInt, retry, rootMist, scale, shuffle, step, text, tf, trim, wl, type Poly,
} from "./util-k11-k5";
import { factorsText } from "./util-k11-k3b";
import { symmetry } from "./util-k11-poly";
import { exponentText, extWin, factorText, farApart, firstDerivStep, numExtrema, numMist, polyCards, ptGaps, selFixed, type PolyWin } from "./util-k11-k5b";

export const kurvendiskBlocks: BlockDef[] = [];
const LET = ["A", "B", "C", "D", "E"];

// ===========================================================================
// 22. kurvendisk-bedingung-eigenschaft

type MatchMist = NonNullable<Extract<Content, { t: "match" }>["mistakes"]>;

interface Pair { key: string; left: string; right: string }

const FALLBACK = "Achte darauf, was die Bedingung genau sagt: Funktionswert, Steigung oder Krümmung?";
const PAIR_MSG: Record<string, string> = {
  "symy|sym0": "Bei f(−x) = f(x) liegt zu jedem Punkt auch der an der y-Achse gespiegelte Punkt auf dem Graphen. Das ist Achsensymmetrie.",
  "sym0|symy": "Bei f(−x) = −f(x) wird der Punkt an beiden Achsen gespiegelt, also am Ursprung.",
  "null|yach": "Steht rechts vom Gleichheitszeichen 0, ist die Höhe 0: Der Punkt liegt auf der x-Achse. Die y-Achse wird bei der Stelle x = 0 geschnitten.",
  "yach|null": "In f(0) steht die Stelle x = 0 in der Klammer: Dort schneidet der Graph die y-Achse.",
  "hoch|tief": "f″ < 0 heißt Rechtskurve. Ein Hochpunkt liegt oben, dort ist der Graph nach unten gebogen.",
  "tief|hoch": "f″ > 0 heißt Linkskurve. Ein Tiefpunkt liegt unten, dort ist der Graph nach oben gebogen.",
  "hoch|wende": "Bei einem Extrempunkt ist f′ = 0. Bei einer Wendestelle ist f″ = 0.",
  "tief|wende": "Bei einem Extrempunkt ist f′ = 0. Bei einer Wendestelle ist f″ = 0.",
  "wende|hoch": "Bei einer Wendestelle wechselt die Krümmung: f″ = 0 mit Vorzeichenwechsel. Ein Extrempunkt braucht f′ = 0.",
  "wende|tief": "Bei einer Wendestelle wechselt die Krümmung: f″ = 0 mit Vorzeichenwechsel. Ein Extrempunkt braucht f′ = 0.",
  "sattel|hoch": "Wechselt f′ das Vorzeichen nicht, ist es kein Extrempunkt: Die Tangente ist waagerecht, der Graph läuft aber durch.",
  "sattel|tief": "Wechselt f′ das Vorzeichen nicht, ist es kein Extrempunkt: Die Tangente ist waagerecht, der Graph läuft aber durch.",
  "hoch|sattel": "Ein Hochpunkt braucht einen Vorzeichenwechsel von f′ (von + nach −).",
  "tief|sattel": "Ein Tiefpunkt braucht einen Vorzeichenwechsel von f′ (von − nach +).",
  "sattel|wende": "Bei einer Sattelstelle ist f′ = 0 (waagerechte Tangente). Bei einer Wendestelle kommt es auf f″ an.",
  "wende|sattel": "Eine Wendestelle hat f″ = 0 mit Vorzeichenwechsel; eine waagerechte Tangente ist dafür nicht nötig.",
};

function matchTask(rng: Rng, pairs: Pair[], extraRight: string[], context: string, instruction: string, hint: string, explanation: string, fallback = FALLBACK, hintRetry?: string) {
  const rightAll = shuffle(rng, [...pairs.map((p, i) => ({ t: p.right, i })), ...extraRight.map((t) => ({ t, i: -1 }))]);
  const right = rightAll.map((r) => r.t);
  const answer = pairs.map((_, i) => rightAll.findIndex((r) => r.i === i));
  const mistakes: MatchMist = [];
  pairs.forEach((lp, li) => rightAll.forEach((r, ri) => {
    if (ri === answer[li]) return;
    const other = r.i >= 0 ? pairs[r.i].key : "";
    mistakes.push({ left: li, right: ri, message: PAIR_MSG[`${lp.key}|${other}`] ?? fallback, code: "k11.bedingung-zuordnen", tag: "falsch zugeordnet" });
  }));
  const s = step(instruction, [{ t: "match", left: pairs.map((p) => p.left), right, answer, mistakes }], hint, explanation,
    pairs.map((p, i) => wl(p.left, `→ ${right[answer[i]]}`)));
  return { context, steps: [hintRetry ? { ...s, hintRetry } : s] };
}

const numS = (v: number) => fmt(v);

function bedL1(rng: Rng) {
  const x0 = retry(() => { const v = randInt(rng, -4, 4); return v !== 0 ? v : null; });
  const y0 = retry(() => { const v = randInt(rng, -5, 5); return v !== 0 ? v : null; });
  const a = retry(() => { const v = randInt(rng, -3, 3); return v !== 0 && v !== x0 ? v : null; }), b = retry(() => { const v = randInt(rng, -5, 5); return v !== 0 ? v : null; });
  const all: Pair[] = [
    { key: "symy", left: "f(−x) = f(x) für alle x", right: "Der Graph ist symmetrisch zur y-Achse." },
    { key: "sym0", left: "f(−x) = −f(x) für alle x", right: "Der Graph ist symmetrisch zum Ursprung." },
    { key: "null", left: `f(${numS(x0)}) = 0`, right: `Der Graph schneidet die x-Achse bei x = ${numS(x0)}.` },
    { key: "yach", left: `f(0) = ${numS(y0)}`, right: `Der Graph schneidet die y-Achse bei y = ${numS(y0)}.` },
    { key: "punkt", left: `f(${numS(a)}) = ${numS(b)}`, right: `Der Graph geht durch den Punkt P(${numS(a)} | ${numS(b)}).` },
  ];
  const chosen = retry(() => {
    const pick3 = shuffle(rng, all).slice(0, 3);
    const keys = pick3.map((p) => p.key);
    return keys.includes("punkt") && (keys.includes("null") || keys.includes("yach")) ? null : pick3;
  });
  const probe = chosen.find((p) => p.key === "null") ?? chosen.find((p) => p.key === "yach");
  const hint = probe?.key === "null"
    ? `Die Bedingung f(${numS(x0)}) = 0 nennt eine Stelle. Auf welcher Achse liegt der Punkt dann?`
    : probe?.key === "yach"
      ? `Die Bedingung f(0) = ${numS(y0)} nennt eine Höhe. Auf welcher Achse liegt der Punkt dann?`
      : `Prüfe bei ${chosen.map((p) => p.left).join(", ")}: Welche Bedingung nennt eine Stelle, welche eine Höhe?`;
  return matchTask(rng, chosen, [], "bedL1", "Ordne jeder Bedingung die passende Eigenschaft des Graphen zu.",
    hint, chosen.map((p) => `${p.left} ⇒ ${p.right}`).join(" "), "Lies die Bedingung genau: Geht es um Symmetrie, um die x-Achse (Höhe 0) oder um die y-Achse (Stelle x = 0)?");
}

const VAR2: Record<string, (a: string) => string[]> = {
  hoch: (a) => [`f′(${a}) = 0 und f″(${a}) < 0`, `f′(${a}) = 0 und f′ wechselt bei ${a} von + nach −`],
  tief: (a) => [`f′(${a}) = 0 und f″(${a}) > 0`, `f′(${a}) = 0 und f′ wechselt bei ${a} von − nach +`],
  wende: (a) => [`f″(${a}) = 0 und f″ wechselt bei ${a} das Vorzeichen`, `f′ hat bei x = ${a} einen Extrempunkt`],
  sattel: (a) => [`f′(${a}) = 0, aber f′ wechselt bei ${a} das Vorzeichen nicht`, `f′(${a}) = 0 und f″(${a}) = 0, f′ ohne Vorzeichenwechsel`],
};
const RIGHT2 = (a: string): Record<string, string> => ({ hoch: `Hochpunkt bei x = ${a}`, tief: `Tiefpunkt bei x = ${a}`, wende: `Wendestelle bei x = ${a}`, sattel: `Sattelpunkt bei x = ${a}` });

function bedL2(rng: Rng) {
  const a = fmt(retry(() => { const v = randInt(rng, -4, 4); return v; }));
  const pairs: Pair[] = (["hoch", "tief", "wende", "sattel"] as const).map((k) => ({ key: k, left: pick(rng, VAR2[k](a)), right: RIGHT2(a)[k] }));
  return matchTask(rng, shuffle(rng, pairs), [`f hat bei x = ${a} eine Nullstelle.`], "bedL2", "Ordne jeder Bedingung die passende Aussage zu. Eine Aussage bleibt übrig.",
    `Bei x = ${a}: Welche Bedingungen enthalten f′(${a}) = 0, und was steht jeweils noch dabei?`, pairs.map((p) => `${p.left}: ${p.right}`).join("; ") + ".", "Prüfe: Geht es um f′ = 0, um f″ = 0 und um einen Vorzeichenwechsel?",
    bedL2Retry(a, pairs));
}
function bedL2Retry(a: string, pairs: Pair[]): string {
  const lefts = pairs.map((p) => p.left);
  if (lefts.some((l) => l.includes(`f″(${a}) = 0`))) return `Bei x = ${a}: f″(${a}) = 0 betrifft die Krümmung, f′(${a}) = 0 die Steigung. Ein Vorzeichenwechsel von f′ unterscheidet Hoch, Tief und Sattel.`;
  if (lefts.some((l) => l.includes(`f″(${a}) <`) || l.includes(`f″(${a}) >`))) return `Bei x = ${a}: Ob f″(${a}) kleiner oder größer als 0 ist, betrifft die Krümmung. Ein Vorzeichenwechsel von f′ betrifft die Steigung.`;
  return `Bei x = ${a}: f′(${a}) = 0 steht bei mehreren Bedingungen. Achte darauf, ob f′ das Vorzeichen wechselt und in welche Richtung.`;
}

interface Stmt { key: string; text: (x: string, v0: number) => string; truth: (v0: number, v1: number, v2: number) => boolean | null; yes: string; no: string }
const STMTS: Stmt[] = [
  { key: "xach", text: (x) => `Der Graph schneidet die x-Achse bei x = ${x}.`, truth: (v0) => v0 === 0, yes: "Ist der Funktionswert 0, liegt der Punkt auf der x-Achse.", no: "Nur bei Funktionswert 0 liegt der Punkt auf der x-Achse. Hier ist der Funktionswert nicht 0." },
  { key: "punkt", text: (x, v) => `Der Graph geht durch den Punkt P(${x} | ${fmt(v)}).`, truth: () => true, yes: "Der Funktionswert ist die Höhe des Graphen an dieser Stelle: Der Punkt liegt auf dem Graphen.", no: "" },
  { key: "steigt", text: (x) => `Der Graph steigt bei x = ${x}.`, truth: (_a, v1) => v1 > 0, yes: "f′ > 0 heißt: Der Graph steigt.", no: "Das Vorzeichen von f′ entscheidet: Steigt der Graph, ist f′ positiv." },
  { key: "faellt", text: (x) => `Der Graph fällt bei x = ${x}.`, truth: (_a, v1) => v1 < 0, yes: "f′ < 0 heißt: Der Graph fällt.", no: "Das Vorzeichen von f′ entscheidet: Fällt der Graph, ist f′ negativ." },
  { key: "waag", text: (x) => `Der Graph hat bei x = ${x} eine waagerechte Tangente.`, truth: (_a, v1) => v1 === 0, yes: "Ist f′ an der Stelle 0, ist die Tangente waagerecht.", no: "Waagerecht ist die Tangente nur dort, wo f′ gleich 0 ist." },
  { key: "zu", text: (x) => `Die Steigung nimmt bei x = ${x} zu.`, truth: (_a, _b, v2) => (v2 > 0 ? true : v2 < 0 ? false : null), yes: "f″ > 0 heißt: Die Steigung f′ nimmt zu.", no: "f″ ist die Änderung der Steigung: Bei f″ < 0 nimmt sie ab." },
  { key: "ab", text: (x) => `Die Steigung nimmt bei x = ${x} ab.`, truth: (_a, _b, v2) => (v2 < 0 ? true : v2 > 0 ? false : null), yes: "f″ < 0 heißt: Die Steigung f′ nimmt ab.", no: "f″ ist die Änderung der Steigung: Bei f″ > 0 nimmt sie zu." },
  { key: "links", text: (x) => `Der Graph ist bei x = ${x} eine Linkskurve.`, truth: (_a, _b, v2) => (v2 > 0 ? true : v2 < 0 ? false : null), yes: "f″ > 0 heißt Linkskurve.", no: "Linkskurve heißt f″ > 0. Hier ist f″ negativ: Rechtskurve." },
  { key: "hp", text: (x) => `Bei x = ${x} hat f einen Hochpunkt.`, truth: (_a, v1, v2) => (v1 !== 0 || v2 > 0 ? false : v2 < 0 ? true : null), yes: "f′ = 0 und f″ < 0: Das ist ein Hochpunkt.", no: "Für einen Hochpunkt braucht es f′ = 0 und f″ < 0 (Rechtskurve)." },
  { key: "tp", text: (x) => `Bei x = ${x} hat f einen Tiefpunkt.`, truth: (_a, v1, v2) => (v1 !== 0 || v2 < 0 ? false : v2 > 0 ? true : null), yes: "f′ = 0 und f″ > 0: Das ist ein Tiefpunkt.", no: "Für einen Tiefpunkt braucht es f′ = 0 und f″ > 0 (Linkskurve)." },
  { key: "wp", text: (x) => `Bei x = ${x} hat f einen Wendepunkt.`, truth: (_a, _b, v2) => (v2 !== 0 ? false : null), yes: "", no: "Ein Wendepunkt braucht f″ = 0. Hier ist f″ nicht 0." },
];

function bedL3(rng: Rng) {
  const x0 = fmt(randInt(rng, -4, 4));
  const g = retry(() => {
    const v0 = randInt(rng, -2, 2), v1 = randInt(rng, -2, 2), v2 = randInt(rng, -2, 2);
    const evaluated = STMTS.map((s) => ({ s, t: s.truth(v0, v1, v2) })).filter((e) => e.t !== null) as { s: Stmt; t: boolean }[];
    const tr = shuffle(rng, evaluated.filter((e) => e.t)), fa = shuffle(rng, evaluated.filter((e) => !e.t));
    const k = pick(rng, [1, 2, 2, 3]);
    if (tr.length < k || fa.length < 4 - k) return null;
    const opts = shuffle(rng, [...tr.slice(0, k), ...fa.slice(0, 4 - k)]);
    return { v0, v1, v2, opts };
  });
  const { v0, v1, v2, opts } = g;
  const cs = opts.map((o) => o.s.text(x0, g.v0));
  const answer = opts.flatMap((o, i) => (o.t ? [i] : []));
  const mistakes = opts.map((o, i) => ({ option: i, message: (o.t ? o.s.yes : o.s.no) || FALLBACK, tag: o.t ? "vergessen" : "zu viel angekreuzt", code: o.t ? "k11.folgerung-vergessen" : "k11.folgerung-falsch" }));
  const given = `Gegeben: f(${x0}) = ${fmt(v0)}, f′(${x0}) = ${fmt(v1)}, f″(${x0}) = ${fmt(v2)}.`;
  const s = step("Welche Aussagen folgen sicher aus den Angaben? Wähle alle aus.", [text(given), { t: "choice", options: cs, answer, multiple: true, mistakes }],
    `Ordne zuerst die drei Angaben bei x = ${x0}: Höhe, Steigung oder Krümmung?`, answer.map((i) => cs[i]).join(" ") || "Keine.",
    opts.map((o, i) => wl(cs[i], o.t ? "folgt sicher." : "folgt nicht.")));
  const hintRetry = v1 !== 0
    ? `Hier ist f′(${x0}) = ${fmt(v1)}. Was sagt das Vorzeichen von f′ über den Graphen, und welche Aussagen brauchen mehr als diese Angabe?`
    : `Hier ist f′(${x0}) = 0. Was sagt das über die Tangente, und welche Aussagen brauchen mehr als diese Angabe?`;
  return { context: "bedL3", steps: [{ ...s, hintRetry }] };
}

kurvendiskBlocks.push(blk("kurvendisk-bedingung-eigenschaft", (level, rng) => (level === 1 ? bedL1(rng) : level === 2 ? bedL2(rng) : bedL3(rng))));

// ===========================================================================
// 23. kurvendisk-skizze-eigenschaften

/** Kubik mit Hoch- und Tiefpunkt, kleine Werte (Kärtchen gut lesbar) */
function smallK(rng: Rng) {
  return retry(() => {
    const k = pick(rng, [3, -3]);
    const p = randInt(rng, -2, 1), q = p + randInt(rng, 2, 3);
    if (q > 2 || (p + q) % 2 !== 0) return null;
    const d = randInt(rng, -2, 2);
    const f: Poly = trim([d, k * p * q, -(k / 2) * (p + q), k / 3]);
    const an = analyse(f);
    if (an.extrema.length !== 2 || an.extrema.some((e) => Math.abs(e.y) > 8)) return null;
    return { f, an };
  });
}

function skizzeL1(rng: Rng) {
  const { f, an } = smallK(rng);
  const H = an.extrema.find((e) => e.kind === "H")!, T = an.extrema.find((e) => e.kind === "T")!;
  const cands = retry(() => {
    const sx = pick(rng, [-2, 2]);
    const dy = pick(rng, [-3, 3]);
    const mirror = scale(f, -1);
    const moved: Poly = movedX(f, sx);
    const lifted = add(f, [dy]);
    const parab = trim([(H.y + T.y) / 2 - 2, 0, 0.5 * (f[3] > 0 ? 1 : -1)]);
    const pool = shuffle(rng, [mirror, moved, lifted, parab]);
    const win = extWin([f], -4, 4);
    const trio = retry(() => { const t = shuffle(rng, pool).slice(0, 3); return farApart([f, ...t], win) ? t : null; });
    return { trio, win };
  });
  const order = shuffle(rng, [f, ...cands.trio]);
  const correct = order.indexOf(f);
  const cards = polyCards(order, cands.win);
  const mistakes = order.map((p, i) => {
    if (p === f) return null;
    const isMirror = p.length === f.length && p.every((c, j) => Math.abs(c + f[j]) < 1e-9);
    return { option: i, message: isMirror ? "Hier liegen Hochpunkt und Tiefpunkt vertauscht. Prüfe: Wo liegt der höchste Punkt, wo der tiefste?" : "Prüfe die Lage der Extrempunkte: Sind Stellen und Höhen richtig?", tag: isMirror ? "H/T vertauscht" : "Lage falsch", code: "k11.skizze-falsch" };
  }).filter((m): m is NonNullable<typeof m> => !!m);
  const s = step("Welcher Graph passt zu den Angaben?", [text(`Der Graph hat den Hochpunkt ${ptTxt("H", H.x, H.y)} und den Tiefpunkt ${ptTxt("T", T.x, T.y)}.`), { t: "choice", options: order.map((_, i) => LET[i]), answer: [correct], cards, mistakes }],
    `Suche in den Bildern den Punkt H(${fmt(H.x)} | ${fmt(H.y)}). Liegt dort wirklich ein Hochpunkt?`, `Graph ${LET[correct]}.`,
    [wl("Hochpunkt", `${ptTxt("H", H.x, H.y)}: bei x = ${fmt(H.x)} liegt der Graph bei ${fmt(H.y)}.`), wl("Tiefpunkt", `${ptTxt("T", T.x, T.y)}.`), wl("Graph", `Nur Graph ${LET[correct]} hat beide Punkte.`)]);
  return { context: "skizzeL1", steps: [{ ...s, hintRetry: `Bei x = ${fmt(H.x)} muss der Graph auf der Höhe ${fmt(H.y)} liegen und links und rechts davon tiefer verlaufen. Prüfe das in den Bildern.` }] };
}
/** f(x − s) */
function movedX(f: Poly, s: number): Poly {
  let out: Poly = [0];
  let pw: Poly = [1];
  for (const c of f) { out = add(out, scale(pw, c)); pw = pw.length === 1 ? [-s, 1] : polyMul(pw, [-s, 1]); }
  return out;
}
const polyMul = (p: Poly, q: Poly): Poly => { const o = new Array(p.length + q.length - 1).fill(0); p.forEach((a, i) => q.forEach((b, j) => { o[i + j] += a * b; })); return trim(o); };

function skizzeL2(rng: Rng) {
  const t = retry(() => {
    const [r, s] = pick(rng, K3_PAIRS);
    const a = pick(rng, [1, -1, 2, -2]);
    const f = fromRoots([r, r, s], a);
    const xe = (r + 2 * s) / 3, ye = at(f, xe);
    if (Math.abs(ye) > 14 || Math.abs(r) > 4 || Math.abs(s) > 4 || Math.abs(xe) > 4) return null;
    const lo = Math.min(0, ye) - 2, hi = Math.max(0, ye) + 2;
    const yStep = hi - lo <= 10 ? 1 : 2;
    if (yStep === 2 && Math.abs(ye % 2) > 1e-9) return null;
    const win: PolyWin = { xMin: -5, xMax: 5, yMin: Math.floor(lo / yStep) * yStep, yMax: Math.ceil(hi / yStep) * yStep, xStep: 1, yStep, yLabelEvery: yStep };
    return { f, r, s, xe, ye, a, win };
  });
  const pts = [{ x: t.r, y: 0, k: "touch" }, { x: t.xe, y: t.ye, k: "ext" }, { x: t.s, y: 0, k: "cross" }].sort((p, q) => p.x - q.x);
  const desc = (k: string, x: number, y: number) => k === "touch" ? `berührt die x-Achse bei x = ${fmt(x)}` : k === "cross" ? `schneidet die x-Achse bei x = ${fmt(x)}` : `ist der zweite Extrempunkt bei x = ${fmt(x)} mit dem y-Wert ${fmt(y)}`;
  const lines = pts.map((p, i) => `${LET[i]} ${p.k === "ext" ? "" : "liegt auf der x-Achse: Der Graph "}${desc(p.k, p.x, p.y)}.`.replace("A ist der", "A ist der"));
  const place = pts.map((p, i) => ({ gap: "gridpoint" as const, label: LET[i], answer: [p.x, p.y] as Pt }));
  const w = t.win;
  const cc = { t: "coord" as const, xMin: w.xMin, xMax: w.xMax, yMin: w.yMin, yMax: w.yMax, xStep: 1, yStep: w.yStep, yLabelEvery: w.yLabelEvery, place, connect: "open" as const };
  const s1 = step("Setze die Punkte A, B und C nach den Angaben.", [text("Ein Graph dritten Grades hat drei besondere Punkte:"), ...lines.map((l) => text(l)), cc],
    `Bei x = ${fmt(pts[0].x)} liegt ein Punkt auf der x-Achse. Welche Höhe trägst du dort ein?`, pts.map((p, i) => `${LET[i]}(${fmt(p.x)} | ${fmt(p.y)})`).join(", ") + ".",
    pts.map((p, i) => wl(LET[i], `${LET[i]}(${fmt(p.x)} | ${fmt(p.y)}): ${desc(p.k, p.x, p.y)}.`)));
  const plus = coin(rng);
  const lineShow = { ...cc, place: undefined, connect: undefined, lines: [{ points: pts.map((p) => [p.x, p.y] as Pt), dots: true }], points: pts.map((p, i) => ({ at: [p.x, p.y] as Pt, label: LET[i] })) };
  delete (lineShow as { place?: unknown }).place; delete (lineShow as { connect?: unknown }).connect;
  const lead = t.a > 0;
  const ans = plus ? (lead ? 0 : 1) : (lead ? 1 : 0);
  const s2 = step(plus ? "Wohin läuft der Graph rechts?" : "Wohin läuft der Graph links?", [text("Die Punkte A, B und C stehen fest. Der Linienzug verbindet nur die Punkte; der Graph selbst verläuft dazwischen glatt."), lineShow as Content,
    text(plus ? "Für x → +∞ geht f(x) gegen " : "Für x → −∞ geht f(x) gegen ", selFixed(["+∞", "−∞"], ans, "B liegt zwischen den beiden Nullstellen; sein y-Wert verrät dir das Vorzeichen des Leitkoeffizienten.", { tag: "Richtung vertauscht", code: "k11.globalverhalten" }))],
    plus ? `Rechts von x = ${fmt(pts[2].x)}: Liegt der Graph über oder unter der x-Achse?` : `Links von x = ${fmt(pts[0].x)}: Liegt der Graph über oder unter der x-Achse?`, (plus ? "x → +∞: " : "x → −∞: ") + ["+∞", "−∞"][ans] + ".",
    [wl("Verlauf", plus ? `Rechts von ${LET[2]} ist f ${lead ? "positiv: nach oben" : "negativ: nach unten"}.` : `Links von ${LET[0]} ist f ${lead ? "negativ: nach unten" : "positiv: nach oben"}.`)]);
  return { context: "skizzeL2", steps: [
    { ...s1, hintRetry: `Punkte auf der x-Achse haben die Höhe 0. Trage bei A(${fmt(pts[0].x)} | 0) ein und lies die x-Werte von B und C ab.` },
    { ...s2, hintRetry: `Der Punkt B liegt zwischen den Nullstellen, sein y-Wert ist ${fmt(pts[1].y)}. Ist er positiv, liegt der Graph dort über der x-Achse.` },
  ] };
}

interface Sc { text: (w: string, v: string) => string; correct: (w: number, v: number) => Poly; wrong: ((w: number, v: number) => { p: Poly; msg: string })[] }
const cub = (w: number, v: number, sgn: number): Poly => add(scale(movedX([0, 0, 0, 1], w), 0.25 * sgn), [v]);
const quart = (w: number, v: number, sgn: number): Poly => add(scale(movedX([0, 0, 0, 0, 1], w), 0.0625 * sgn), [v]);
const SC: Sc[] = [
  { text: (w, v) => `f(${w}) = ${v}, f′(${w}) = 0, f″(${w}) = 0, und f′(x) > 0 für alle x ≠ ${w}.`, correct: (w, v) => cub(w, v, 1),
    wrong: [(w, v) => ({ p: quart(w, v, 1), msg: "Bei diesem Graphen ist f′ links von der Stelle negativ. Hier ist f′ überall ≥ 0: Der Graph steigt immer." }), (w, v) => ({ p: cub(w, v, -1), msg: "f′ > 0 heißt: Der Graph steigt. Dieser Graph fällt." }), (w, v) => ({ p: cub(w + 2, v, 1), msg: "Die waagerechte Tangente muss bei der angegebenen Stelle liegen." }), (w, v) => ({ p: quart(w, v, -1), msg: "Dieser Graph hat dort einen Hochpunkt. Hier ist f′ überall ≥ 0." })] },
  { text: (w, v) => `f(${w}) = ${v}, f′(${w}) = 0, f″(${w}) = 0, und f′(x) < 0 für alle x ≠ ${w}.`, correct: (w, v) => cub(w, v, -1),
    wrong: [(w, v) => ({ p: quart(w, v, -1), msg: "Bei diesem Graphen ist f′ links von der Stelle positiv. Hier ist f′ überall ≤ 0: Der Graph fällt immer." }), (w, v) => ({ p: cub(w, v, 1), msg: "f′ < 0 heißt: Der Graph fällt. Dieser Graph steigt." }), (w, v) => ({ p: cub(w - 2, v, -1), msg: "Die waagerechte Tangente muss bei der angegebenen Stelle liegen." }), (w, v) => ({ p: quart(w, v, 1), msg: "Dieser Graph hat dort einen Tiefpunkt. Hier ist f′ überall ≤ 0." })] },
  { text: (w, v) => `f(${w}) = ${v}, f′(${w}) = 0, f″(${w}) = 0, f′(x) < 0 für x < ${w} und f′(x) > 0 für x > ${w}.`, correct: (w, v) => quart(w, v, 1),
    wrong: [(w, v) => ({ p: cub(w, v, 1), msg: "Bei diesem Graphen ist f′ links von der Stelle positiv. Hier wechselt f′ von − nach +: Tiefpunkt." }), (w, v) => ({ p: quart(w, v, -1), msg: "f′ wechselt von − nach +: Der Graph fällt und steigt dann. Das ist ein Tiefpunkt." }), (w, v) => ({ p: cub(w, v, -1), msg: "Hier wechselt f′ das Vorzeichen: Es liegt ein Extrempunkt vor, kein Sattelpunkt." }), (w, v) => ({ p: quart(w + 2, v, 1), msg: "Der Tiefpunkt muss bei der angegebenen Stelle liegen." })] },
  { text: (w, v) => `f(${w}) = ${v}, f′(${w}) = 0, f″(${w}) = 0, f′(x) > 0 für x < ${w} und f′(x) < 0 für x > ${w}.`, correct: (w, v) => quart(w, v, -1),
    wrong: [(w, v) => ({ p: cub(w, v, -1), msg: "Bei diesem Graphen ist f′ überall negativ. Hier wechselt f′ von + nach −: Hochpunkt." }), (w, v) => ({ p: quart(w, v, 1), msg: "f′ wechselt von + nach −: Der Graph steigt und fällt dann. Das ist ein Hochpunkt." }), (w, v) => ({ p: cub(w, v, 1), msg: "Hier wechselt f′ das Vorzeichen: Es liegt ein Extrempunkt vor, kein Sattelpunkt." }), (w, v) => ({ p: quart(w - 2, v, -1), msg: "Der Hochpunkt muss bei der angegebenen Stelle liegen." })] },
];

function skizzeL3(rng: Rng) {
  const sc = pick(rng, SC);
  const w = randInt(rng, -2, 2), v = randInt(rng, -2, 2);
  const f = sc.correct(w, v);
  const win: PolyWin = { xMin: -5, xMax: 5, yMin: -6, yMax: 6, xStep: 1, yStep: 1, yLabelEvery: 2 };
  const trio = retry(() => {
    const t = shuffle(rng, sc.wrong).slice(0, 3).map((g) => g(w, v));
    return farApart([f, ...t.map((x) => x.p)], win, 0.12) ? t : null;
  });
  const order = shuffle(rng, [{ p: f, msg: "" }, ...trio]);
  const correct = order.findIndex((o) => o.p === f);
  const cards = order.map((o) => graphCoord([{ p: o.p }], win));
  const mistakes = order.map((o, i) => ({ option: i, message: o.msg, tag: "Verlauf falsch", code: "k11.skizze-verlauf" })).filter((m) => m.message);
  const s = step("Welcher Graph passt zu den Angaben?", [text(sc.text(String(w).replace("-", "−"), String(v).replace("-", "−"))), { t: "choice", options: order.map((_, i) => LET[i]), answer: [correct], cards, mistakes }],
    `Bei x = ${fmt(w)} liegt der Punkt auf der Höhe ${fmt(v)}. Steigt oder fällt der Graph davor und danach?`, `Graph ${LET[correct]}.`,
    [wl("Punkt", `Bei x = ${fmt(w)} liegt der Graph auf der Höhe ${fmt(v)} und hat eine waagerechte Tangente.`), wl("Vorzeichen von f′", "Steigt der Graph davor und danach? Fällt er davor und steigt danach? Das entscheidet die Art der Stelle."), wl("Graph", `Graph ${LET[correct]} erfüllt alle Angaben.`)]);
  return { context: "skizzeL3", steps: [{ ...s, hintRetry: `Wegen f′(${fmt(w)}) = 0 liegt bei x = ${fmt(w)} eine waagerechte Tangente. Prüfe dann, ob der Graph links und rechts davon steigt oder fällt.` }] };
}

kurvendiskBlocks.push(blk("kurvendisk-skizze-eigenschaften", (level, rng) => (level === 1 ? skizzeL1(rng) : level === 2 ? skizzeL2(rng) : skizzeL3(rng))));

// ===========================================================================
// 24. kurvendisk-term-graph-zuordnen

type Shape = "Qup" | "Qdown" | "Kup" | "Kdown" | "K0";
interface Item { shape: Shape; p: Poly; term: string }

/** Polynom je Form; Nullstellen ganzzahlig in [−3; 3] */
function shapeItem(rng: Rng, shape: Shape): Item {
  const two = (): [number, number] => retry(() => { const r = randInt(rng, -3, 2), s = r + randInt(rng, 1, 4); return s <= 3 ? [r, s] : null; });
  if (shape === "Qup" || shape === "Qdown") {
    const [r, s] = two();
    const a = shape === "Qup" ? 1 : -1;
    const p = fromRoots([r, s], a);
    return { shape, p, term: polyText(p) };
  }
  if (shape === "K0") {
    const w = randInt(rng, -1, 1), m = pick(rng, [1, 2]);
    const p = movedX([0, m, 0, 1], w);
    return { shape, p, term: polyText(p) };
  }
  const roots = retry(() => {
    const r = [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3)].sort((x, y) => x - y);
    if (r[0] === r[1] || r[1] === r[2] || r[2] - r[0] > 5) return null;
    const p = fromRoots(r, 1);
    const ex = numExtrema(p);
    return ex.length === 2 && ex.every((e) => Math.abs(e.y) <= 10) ? r : null;
  });
  const sg = shape === "Kup" ? 1 : -1;
  const p = fromRoots(roots, sg);
  return { shape, p, term: polyText(p) };
}
const SHAPE_NAME: Record<Shape, string> = { Qup: "nach oben geöffnete Parabel", Qdown: "nach unten geöffnete Parabel", Kup: "Kurve dritten Grades, die rechts nach oben läuft", Kdown: "Kurve dritten Grades, die rechts nach unten läuft", K0: "Kurve dritten Grades ohne Extrempunkte" };

function zuordnenL1(rng: Rng) {
  const q = shapeItem(rng, pick(rng, ["Qup", "Qdown"] as Shape[]));
  const k = shapeItem(rng, pick(rng, ["Kup", "Kdown"] as Shape[]));
  const x = shapeItem(rng, pick(rng, ["Qup", "Qdown", "Kup", "Kdown"].filter((t) => t !== q.shape && t !== k.shape) as Shape[]));
  const items = [q, k, x];
  const win = extWin([q.p, k.p, x.p], -4, 4);
  if (!farApart(items.map((i) => i.p), win, 0.12)) return zuordnenL1(rng);
  const order = shuffle(rng, [0, 1, 2]);
  const right = order.map((_, i) => LET[i]);
  const answer = [0, 1].map((l) => order.indexOf(l));
  const names = ["f", "g"];
  const kindOf = (sh: Shape) => (sh.startsWith("Q") ? "q" : "k");
  const mistakes: NonNullable<Extract<Content, { t: "match" }>["mistakes"]> = [];
  [q, k].forEach((t, li) => order.forEach((idx, ri) => {
    if (ri === answer[li]) return;
    const o = items[idx];
    mistakes.push({ left: li, right: ri, code: "k11.grad-graph", message: kindOf(t.shape) !== kindOf(o.shape) ? (li === 0 ? "Ein Term mit x² als höchster Potenz gehört zu einer Parabel: ein Bogen mit genau einem Extrempunkt." : "Mit x³ als höchster Potenz verläuft der Graph links und rechts auf verschiedenen Seiten der x-Achse: keine Parabel.") : "Beide haben denselben Grad. Schau auf das Vorzeichen vor der höchsten Potenz: Positiv heißt, der Graph läuft rechts nach oben." });
  }));
  const s = step("Ordne jedem Term seinen Graphen zu. Ein Graph bleibt übrig.", [{ t: "match", left: [q, k].map((it, i) => `${names[i]}(x) = ${it.term}`), right, answer, rightCards: polyCards(order.map((i) => items[i].p), win), mistakes }],
    `Welche höchste Potenz hat der Term ${q.term}? Und öffnet der Graph nach oben oder unten?`, [q, k].map((_it, i) => `${names[i]}: Graph ${right[answer[i]]}`).join("; ") + ".",
    [q, k].map((it, i) => wl(`${names[i]}(x) = ${it.term}`, it.shape.startsWith("Q") ? "Grad 2: Parabel." : "Grad 3: Kurve mit Wendepunkt.")));
  return { context: "zordL1", steps: [{ ...s, hintRetry: `Vor x² in ${q.term} steht ein ${q.shape === "Qup" ? "Plus" : "Minus"}. Das Vorzeichen entscheidet, ob die Parabel nach oben oder unten geöffnet ist.` }] };
}

/** Merkmale eines Polynoms für die Mehrfachauswahl (mit Rückmeldung je Aussage) */
function features(p: Poly): { text: string; ok: boolean; msg: string }[] {
  const ex = numExtrema(p);
  const deg = trim(p).length - 1, lead = trim(p)[deg];
  const c0 = p[0] ?? 0;
  const roots = rootCount(p);
  const sym = symmetry(p);
  const symMsg = "Symmetrie zur y-Achse braucht nur gerade Exponenten, Symmetrie zum Ursprung nur ungerade. Welche Exponenten kommen vor?";
  const yMsg = "Setze x = 0 in den Term ein: Der Funktionswert ist der y-Achsenabschnitt.";
  const rMsg = "Die Nullstellen erkennst du nur am Term, wenn du ihn in Linearfaktoren zerlegst oder f(x) = 0 löst. Wie oft kann der Graph die x-Achse höchstens schneiden?";
  const lMsg = "Bei x → +∞ entscheidet die höchste Potenz: Das Vorzeichen vor ihr sagt, ob der Graph rechts nach oben oder unten läuft.";
  const eMsg = deg === 2 ? "Eine Parabel hat genau einen Extrempunkt: Ist sie nach oben geöffnet, ist es ein Tiefpunkt, sonst ein Hochpunkt." : "Ob es Extrempunkte gibt, hängt vom Term ab: Bei Grad 3 sind es null oder zwei.";
  const out: { text: string; ok: boolean; msg: string }[] = [
    { text: "Der Graph ist symmetrisch zur y-Achse.", ok: sym === "achse", msg: symMsg },
    { text: "Der Graph ist symmetrisch zum Ursprung.", ok: sym === "ursprung", msg: symMsg },
    { text: `Der Graph schneidet die y-Achse bei y = ${fmt(c0)}.`, ok: true, msg: yMsg },
    { text: `Der Graph schneidet die y-Achse bei y = ${fmt(c0 === 0 ? 2 : -c0)}.`, ok: false, msg: yMsg },
    { text: `Der Graph hat genau ${roots} Nullstellen.`, ok: true, msg: rMsg },
    { text: `Der Graph hat genau ${roots === 3 ? 2 : 3} Nullstellen.`, ok: false, msg: rMsg },
    { text: `Für x → +∞ geht f(x) gegen ${lead > 0 ? "+∞" : "−∞"}.`, ok: true, msg: lMsg },
    { text: `Für x → +∞ geht f(x) gegen ${lead > 0 ? "−∞" : "+∞"}.`, ok: false, msg: lMsg },
    { text: "Der Graph hat einen Hochpunkt.", ok: ex.some((e) => e.kind === "H"), msg: eMsg },
    { text: "Der Graph hat einen Tiefpunkt.", ok: ex.some((e) => e.kind === "T"), msg: eMsg },
  ];
  return out.filter((f, i, a) => a.findIndex((g) => g.text === f.text) === i);
}
function rootCount(p: Poly): number {
  let c = 0; let prev = at(p, -10);
  for (let x = -10; x <= 10; x += 0.01) { const v = at(p, x); if (prev !== 0 && Math.sign(v) !== Math.sign(prev) && v !== 0) c++; else if (v === 0 && x > -10 && Math.abs(prev) > 1e-12) c++; prev = v; }
  return c;
}

function zuordnenL2(rng: Rng) {
  const shapes = shuffle(rng, ["Qup", "Qdown", "Kup", "Kdown"] as Shape[]);
  const its = shapes.map((s) => shapeItem(rng, s));
  const win = extWin(its.map((i) => i.p), -4, 4);
  if (!farApart(its.map((i) => i.p), win, 0.12)) return zuordnenL2(rng);
  const names = ["f", "g", "h"];
  const terms = its.slice(0, 3);
  const order = shuffle(rng, [0, 1, 2, 3]);
  const right = order.map((_, i) => LET[i]);
  const answer = [0, 1, 2].map((l) => order.indexOf(l));
  const kindOf = (s: Shape) => (s.startsWith("Q") ? "q" : "k");
  const mistakes: NonNullable<Extract<Content, { t: "match" }>["mistakes"]> = [];
  terms.forEach((t, li) => order.forEach((idx, ri) => {
    if (ri === answer[li]) return;
    const o = its[idx];
    const msg = kindOf(t.shape) !== kindOf(o.shape) ? (t.shape.startsWith("Q") ? "Der höchste Exponent ist 2: Der Graph ist eine Parabel." : "Der höchste Exponent ist 3: Der Graph hat die Form einer Kurve dritten Grades, keine Parabel.") : (t.shape.endsWith("up") && !o.shape.endsWith("up") || t.shape.endsWith("down") && !o.shape.endsWith("down") ? "Schau auf das Vorzeichen vor der höchsten Potenz: Positiv heißt, der Graph läuft rechts nach oben." : "Prüfe Nullstellen und Extrempunkte: Wo schneidet der Graph die x-Achse?");
    mistakes.push({ left: li, right: ri, message: msg, code: "k11.term-graph" });
  }));
  const lead0 = terms[0];
  const deg0 = trim(lead0.p).length - 1;
  const s1 = step("Ordne jedem Term einen Graphen zu. Ein Graph bleibt übrig.", [{ t: "match", left: terms.map((it, i) => `${names[i]}(x) = ${it.term}`), right, answer, rightCards: polyCards(order.map((i) => its[i].p), win), mistakes }],
    deg0 === 2 ? `Der Term ${lead0.term} hat Grad 2. Ist der Graph eine nach oben oder unten geöffnete Parabel?` : `Der Term ${lead0.term} hat Grad 3. Läuft der Graph rechts nach oben oder unten?`, terms.map((_it, i) => `${names[i]}: Graph ${right[answer[i]]}`).join("; ") + ".",
    terms.map((it, i) => wl(`${names[i]}(x) = ${it.term}`, `${SHAPE_NAME[it.shape]}.`)));
  // Schritt 2: Merkmale des ersten Terms
  const f0 = terms[0];
  const feats = features(f0.p);
  const trues = shuffle(rng, feats.filter((x) => x.ok)), falses = shuffle(rng, feats.filter((x) => !x.ok));
  const k = Math.min(pick(rng, [1, 2, 2, 3]), trues.length);
  const opts = shuffle(rng, [...trues.slice(0, k), ...falses.slice(0, 4 - k)]);
  const ans2 = opts.flatMap((o, i) => (o.ok ? [i] : []));
  const mist2 = opts.map((o, i) => ({ option: i, message: o.msg, tag: o.ok ? "vergessen" : "zu viel", code: "k11.merkmale" }));
  const s2 = step(`Welche Merkmale passen zum Graphen von ${names[0]}? Wähle alle aus.`, [disp(`f(x)=${polyTex(f0.p)}`), { t: "choice", options: opts.map((o) => o.text), answer: ans2, multiple: true, mistakes: mist2 }],
    `Setze x = 0 in ${polyText(f0.p)} ein. Welche Potenzen kommen außerdem vor?`, ans2.map((i) => opts[i].text).join(" "),
    opts.map((o) => wl(o.text, o.ok ? "stimmt." : "stimmt nicht.")));
  const leadUp = trim(lead0.p)[deg0] > 0;
  return { context: "zordL2", steps: [
    { ...s1, hintRetry: `Vor x${deg0 === 2 ? "²" : "³"} in ${lead0.term} steht ein ${leadUp ? "Plus" : "Minus"}. Damit läuft der Graph rechts nach ${leadUp ? "oben" : "unten"}.` },
    { ...s2, hintRetry: `Setze x = 0 in ${polyText(f0.p)} ein: f(0) = ${fmt(f0.p[0] ?? 0)}.` },
  ] };
}

function zuordnenL3(rng: Rng) {
  const [u, v] = retry(() => { const a = randInt(rng, -3, 0), b = a + randInt(rng, 3, 4); return b <= 3 ? [a, b] : null; });
  const defs: { a: number; roots: number[]; p: Poly; touch: number; lead: number }[] = [
    { a: 1, roots: [u, u, v], p: fromRoots([u, u, v], 1), touch: u, lead: 1 },
    { a: 1, roots: [u, v, v], p: fromRoots([u, v, v], 1), touch: v, lead: 1 },
    { a: -1, roots: [u, u, v], p: fromRoots([u, u, v], -1), touch: u, lead: -1 },
    { a: -1, roots: [u, v, v], p: fromRoots([u, v, v], -1), touch: v, lead: -1 },
  ];
  const win = extWin(defs.map((d) => d.p), -4, 4, 4, false);
  const peak = Math.max(...defs.flatMap((d) => [at(d.p, (2 * u + v) / 3), at(d.p, (u + 2 * v) / 3)].map(Math.abs)));
  if (peak > 12 || !farApart(defs.map((d) => d.p), win, 0.1)) return zuordnenL3(rng);
  const names = ["f", "g", "h", "k"];
  const order = shuffle(rng, [0, 1, 2, 3]);
  const right = order.map((_, i) => LET[i]);
  const answer = [0, 1, 2, 3].map((l) => order.indexOf(l));
  const mistakes: NonNullable<Extract<Content, { t: "match" }>["mistakes"]> = [];
  defs.forEach((d, li) => order.forEach((idx, ri) => {
    if (ri === answer[li]) return;
    const o = defs[idx];
    const sameLead = o.lead === d.lead, sameTouch = o.touch === d.touch;
    mistakes.push({ left: li, right: ri, message: sameLead ? "Bei einer Doppelnullstelle berührt der Graph die x-Achse nur. Welche Nullstelle ist hier doppelt?" : sameTouch ? "Für x → ∞ geht ein Graph mit positivem Vorfaktor nach oben, mit negativem nach unten." : "Prüfe zwei Dinge: Wo berührt der Graph die x-Achse (Doppelnullstelle)? Und wohin läuft er rechts?", code: "k11.doppelnullstelle" });
  }));
  const s = step("Ordne jedem Term seinen Graphen zu.", [{ t: "match", left: defs.map((d, i) => `${names[i]}(x) = ${factorsText(d.roots, d.a)}`), right, answer, rightCards: polyCards(order.map((i) => defs[i].p), win), mistakes }],
    `Bei x = ${fmt(u)} oder x = ${fmt(v)} berührt der Graph die Achse nur. Welcher Faktor steht dort im Quadrat?`, defs.map((_d, i) => `${names[i]}: Graph ${right[answer[i]]}`).join("; ") + ".",
    defs.map((d, i) => wl(`${names[i]}(x) = ${factorsText(d.roots, d.a)}`, `Der Graph berührt die x-Achse bei x = ${fmt(d.touch)} und schneidet sie bei x = ${fmt(d.roots.find((r) => r !== d.touch)!)}; rechts geht er nach ${d.lead > 0 ? "oben" : "unten"}.`)));
  return { context: "zordL3", steps: [{ ...s, hintRetry: `In f(x) = ${factorsText(defs[0].roots, defs[0].a)} steht ${factorText(u)} im Quadrat. Die doppelte Nullstelle berührt die x-Achse bei x = ${fmt(u)}.` }] };
}

kurvendiskBlocks.push(blk("kurvendisk-term-graph-zuordnen", (level, rng) => (level === 1 ? zuordnenL1(rng) : level === 2 ? zuordnenL2(rng) : zuordnenL3(rng))));


// ===========================================================================
// gemeinsame Schritt-Bausteine der Kurvendiskussion (Blöcke 25 und 26)

const SYM3 = ["symmetrisch zur $y$-Achse", "symmetrisch zum Ursprung", "nicht symmetrisch"];
const INF2 = ["+∞", "−∞"];
const symIdx = (p: Poly) => { const s = symmetry(p); return s === "achse" ? 0 : s === "ursprung" ? 1 : 2; };

function symGap(f: Poly): SelectGap {
  const ai = symIdx(f);
  return { gap: "select", options: SYM3, answer: ai, mistakes: [0, 1, 2].filter((i) => i !== ai).map((i) => ({ option: i, message: ai === 2 ? "Kommen gerade und ungerade Exponenten vor, gibt es keine der beiden Symmetrien." : i === 2 ? "Prüfe die Exponenten: Nur gerade Exponenten ergeben Symmetrie zur y-Achse, nur ungerade Symmetrie zum Ursprung." : "Gerade Exponenten: Symmetrie zur y-Achse. Ungerade Exponenten: Symmetrie zum Ursprung.", tag: "Symmetrie", code: "k11.symmetrie" })) };
}
function limGap(up: boolean, which: "+" | "−"): SelectGap {
  const ai = up ? 0 : 1;
  return { gap: "select", options: INF2, answer: ai, mistakes: [{ option: 1 - ai, message: which === "+" ? "Für x → +∞ entscheidet die höchste Potenz: Positiver Vorfaktor heißt, der Graph läuft rechts nach oben." : "Bei ungeradem Grad läuft der Graph links entgegengesetzt wie rechts. Bei geradem Grad auf derselben Seite.", tag: "Verhalten", code: "k11.globalverhalten" }] };
}
/** Globalverhalten: Vorzeichen der höchsten Potenz, Grad */
function limits(f: Poly): { right: boolean; left: boolean } {
  const t = trim(f), deg = t.length - 1, lead = t[deg];
  return { right: lead > 0, left: deg % 2 === 0 ? lead > 0 : lead < 0 };
}
function limitStep(f: Poly, given: Content[]): Step {
  const { right, left } = limits(f);
  const t = trim(f), deg = t.length - 1, lead = t[deg];
  const s = step("Bestimme das Verhalten für x → ±∞.", [...given, text("Für x → +∞ geht f(x) gegen ", limGap(right, "+"), "; für x → −∞ geht f(x) gegen ", limGap(left, "−"), ".")],
    `Ein Term vom Grad ${f.length - 1}: Welche Potenz überwiegt für sehr große x, und welches Vorzeichen hat sie?`,
    `x → +∞: ${INF2[right ? 0 : 1]}; x → −∞: ${INF2[left ? 0 : 1]}.`,
    [wl("Höchste Potenz", `Die höchste Potenz ${polyText([...Array(trim(f).length - 1).fill(0), trim(f)[trim(f).length - 1]])} bestimmt das Verhalten außen.`), wl("Ergebnis", `Rechts ${INF2[right ? 0 : 1]}, links ${INF2[left ? 0 : 1]}.`)]);
  return { ...s, hintRetry: `Der Summand mit der höchsten Potenz ist ${polyText([...Array(deg).fill(0), lead])}. Sein Vorzeichen entscheidet über den Verlauf für große x.` };
}
function symmetryStep(f: Poly, given: Content[]): Step {
  const ai = symIdx(f);
  const s = step("Untersuche die Symmetrie.", [...given, text("Der Graph von f ist ", symGap(f), ".")],
    `Ein Term vom Grad ${f.length - 1}: Kommen nur gerade, nur ungerade oder beide Exponenten vor?`, `Der Graph ist ${SYM3[ai]}.`,
    [wl("Exponenten", ai === 2 ? "Gerade und ungerade Exponenten kommen vor." : ai === 0 ? "Nur gerade Exponenten (auch die Zahl ohne x zählt als gerade)." : "Nur ungerade Exponenten."), wl("Ergebnis", `${SYM3[ai]}.`)]);
  return { ...s, hintRetry: `Im Term stehen die Exponenten ${exponentText(f)}. Zähle, welche davon gerade und welche ungerade sind.` };
}
function yStep(f: Poly, given: Content[]): Step {
  const c0 = f[0] ?? 0;
  const s = step("Bestimme den Schnittpunkt mit der y-Achse.", [...given, text("S(0 | ", nn(c0, numMist(c0, [[f[1] ?? null, "Das ist der Faktor vor x. Setze x = 0 in den Term ein.", "Du hast einen Faktor statt des Funktionswerts genommen.", "Setze x = 0 in f ein.", "k11.y-achsenabschnitt"]])), ")")],
    `Ein Term vom Grad ${f.length - 1}: Welche Stelle x gehört zu jedem Punkt auf der y-Achse? Setze sie in den Term ein.`, `S(0 | ${fmt(c0)}).`, [wl("Einsetzen", `f(0) = ${fmt(c0)}.`, `f(0)=${fmt(c0)}`)]);
  return { ...s, hintRetry: `Auf der y-Achse ist x = 0. Setze 0 für jedes x ein, dann fallen alle Potenzen weg.` };
}
function rootStepK(roots: number[], given: Content[], f: Poly, hint: string, worked: string): Step {
  const flips = roots.filter((r) => r !== 0 && !roots.includes(-r)).map((r) => ({ value: -r, message: "Aus x − a = 0 folgt x = a: Prüfe das Vorzeichen.", why: "Du hast das Vorzeichen der Nullstelle vertauscht.", next: "Setze die Lösung in f ein: Kommt 0 heraus?", code: "k11.nullfaktor" }));
  void f;
  const s = step("Bestimme die Nullstellen.", [...given, lm(roots, { lead: "x =", mistakes: flips })], hint, `x = ${roots.map(fmt).join(", ")}.`, [wl("Nullstellen", worked), wl("Ergebnis", `x = ${roots.map(fmt).join(", ")}.`)]);
  return { ...s, hintRetry: `Der Faktor ${factorText(roots[0])} wird 0 für x = ${fmt(roots[0])}. Setze die übrigen Faktoren ebenfalls gleich 0.` };
}
function derivs2Step(f: Poly, given: Content[]): Step {
  const d1 = derive(f), d2 = derive(f, 2);
  const s = step("Bilde f′ und f″.", [...given, text("f′(x) = ", tf(pin(d1), { mistakes: derivMistakes(f, 1), fraction: true }), "   f″(x) = ", tf(pin(d2), { mistakes: derivMistakes(f, 2), fraction: true }))],
    `Leite den Term vom Grad ${f.length - 1} zweimal ab. Was bleibt nach dem ersten Schritt?`, `f′(x) = ${polyText(d1)}, f″(x) = ${polyText(d2)}.`,
    [wl("Ableiten", "Zweimal ableiten.", `f'(x)=${polyTex(d1)}\\qquad f''(x)=${polyTex(d2)}`)]);
  return { ...s, hintRetry: `${firstDerivStep(f)} Leite den Rest danach noch einmal ab.` };
}
/** Punktfelder mit typischen Fehlern: (x | y) eines Extrem- bzw. Wendepunkts */
function ptFields(name: string, x: number, y: number, f: Poly, others: { x: number; y: number }[]): Inline[] {
  const d1 = derive(f);
  const mx = numMist(x, [...others.map((o) => [o.x, "Das ist die Stelle des anderen Punkts. Prüfe mit f″, welcher Punkt welcher ist.", "Du hast die Stelle des anderen Punkts genommen.", "Löse f′(x) = 0 und setze mit f″ in die Art ein.", "k11.art-vertauscht"] as [number, string, string, string, string]), [y, "Zuerst kommt die x-Koordinate.", "Du hast x und y vertauscht.", "Schreibe (x | y).", "k11.xy-vertauscht"]]);
  const my = numMist(y, [...others.map((o) => [o.y, "Das ist der y-Wert des anderen Punkts. Berechne f an dieser Stelle.", "Du hast den y-Wert des anderen Punkts genommen.", "Setze die Stelle in f ein.", "k11.art-vertauscht"] as [number, string, string, string, string]), [at(d1, x), "Den y-Wert berechnest du mit f, nicht mit f′.", "Du hast die Stelle in f′ eingesetzt.", "Setze in f ein.", "k11.y-in-fs"], [x, "Zuerst kommt die x-Koordinate.", "Du hast x und y vertauscht.", "Schreibe (x | y).", "k11.xy-vertauscht"]]);
  return ptGaps(name, nn(x, mx), nn(y, my));
}
function cardChoice(rng: Rng, f: Poly, o: { distinct?: Poly[] } = {}): { cards: Content[]; options: string[]; correct: number; mistakes: { option: number; message: string; tag: string; code: string }[] } {
  const pool: { p: Poly; msg: string }[] = [
    { p: scale(f, -1), msg: "Dieser Graph ist an der x-Achse gespiegelt: Er läuft rechts in die andere Richtung. Wohin läuft f für x → +∞?" },
    { p: f.map((c, i) => (i % 2 === 0 ? c : -c)), msg: "Hier ist der Graph an der y-Achse gespiegelt. Prüfe die Lage der Nullstellen und der Extrempunkte." },
    { p: scale(f.map((c, i) => (i % 2 === 0 ? c : -c)), -1), msg: "Prüfe Nullstellen und Verhalten für x → ±∞: Stimmen sie mit deinen Ergebnissen überein?" },
    { p: movedX(f, 2), msg: "Die Nullstellen stimmen nicht mit deinen Ergebnissen überein. Schau, wo der Graph die x-Achse trifft." },
    { p: movedX(f, -2), msg: "Die Nullstellen stimmen nicht mit deinen Ergebnissen überein. Schau, wo der Graph die x-Achse trifft." },
    { p: add(f, [pick(rng, [-3, 3])]), msg: "Prüfe den Schnittpunkt mit der y-Achse: Er muss mit deinem Ergebnis übereinstimmen." },
  ];
  const win = extWin([f], -5, 5);
  const trio = retry(() => { const t = shuffle(rng, pool).slice(0, 3); return farApart([f, ...t.map((x) => x.p)], win, 0.16) ? t : null; });
  void o;
  const order = shuffle(rng, [{ p: f, msg: "" }, ...trio]);
  const correct = order.findIndex((x) => x.p === f);
  return { cards: polyCards(order.map((x) => x.p), win), options: order.map((_, i) => LET[i]), correct, mistakes: order.map((x, i) => ({ option: i, message: x.msg, tag: "Graph passt nicht", code: "k11.graph-wahl" })).filter((m) => m.message) };
}
function graphStep(rng: Rng, f: Poly, given: Content[], worked: string): Step {
  const c = cardChoice(rng, f);
  const s = step("Welcher Graph gehört zu f?", [...given, { t: "choice", options: c.options, answer: [c.correct], cards: c.cards, mistakes: c.mistakes }],
    `Ein Term vom Grad ${f.length - 1}: Welche Nullstellen und welchen y-Achsenabschnitt zeigt er?`, `Graph ${LET[c.correct]}.`, [wl("Merkmale", worked), wl("Graph", `Nur Graph ${LET[c.correct]} erfüllt alle Merkmale.`)]);
  return { ...s, hintRetry: `Setze x = 0: f(0) = ${fmt(f[0] ?? 0)}. Welcher Graph schneidet die y-Achse bei dieser Höhe?` };
}

// ===========================================================================
// 25. kurvendisk-komplett-kubik

function kubik1(rng: Rng) {
  const sym = coin(rng, 0.25);
  const t = retry(() => {
    const r = sym ? (() => { const v = randInt(rng, 1, 3); return [-v, 0, v]; })() : [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3)].sort((x, y) => x - y);
    if (r[0] === r[1] || r[1] === r[2] || r[2] - r[0] > 6) return null;
    const a = pick(rng, [1, -1]);
    const f = fromRoots(r, a);
    const ex = numExtrema(f);
    return ex.length === 2 && ex.every((e) => Math.abs(e.y) <= 11) ? { r, a, f } : null;
  });
  const { r, a, f } = t;
  const g: Content[] = [disp(`f(x)=${factoredTexK(r, a)}=${polyTex(f)}`)];
  const s1 = symmetryStep(f, g);
  const s2 = limitStep(f, g);
  const s3 = yStep(f, g);
  const s4 = rootStepK(r, [disp(`f(x)=${factoredTexK(r, a)}`)], f, `Der Term ${factoredTexK(r, a)} ist ein Produkt. Wann wird ein Produkt gleich 0?`, "Jeder Linearfaktor liefert eine Nullstelle.");
  const s5 = graphStep(rng, f, [disp(`f(x)=${polyTex(f)}`), text(`Nullstellen: ${r.map((x) => fmt(x)).join(", ")}; y-Achsenabschnitt: ${fmt(f[0])}.`)], `Nullstellen ${r.map(fmt).join(", ")}; rechts ${a > 0 ? "nach oben" : "nach unten"}; y-Achsenabschnitt ${fmt(f[0])}.`);
  return { context: "kubik1", steps: [s1, s2, s3, s4, s5] };
}
const factoredTexK = (roots: number[], a: number) => factoredTexLocal(roots, a);
function factoredTexLocal(roots: number[], a: number): string {
  const counts = new Map<number, number>();
  for (const r of roots) counts.set(r, (counts.get(r) ?? 0) + 1);
  const pre = a === 1 ? "" : a === -1 ? "-" : String(a).replace("-", "-");
  const parts = [...counts.entries()].sort((x, y) => x[0] - y[0]).map(([r, n]) => {
    const base = r === 0 ? "x" : `(x${r < 0 ? "+" : "-"}${Math.abs(r)})`;
    return n > 1 ? `${base}^{${n}}` : base;
  });
  return pre + parts.join("");
}

function k3form(rng: Rng, as: number[], maxExt: number) {
  const k = famK3(rng, { as, maxExt });
  const an = analyse(k.f);
  return { ...k, an, xe: (k.r + 2 * k.s) / 3, xw: (2 * k.r + k.s) / 3 };
}

function kubik2(rng: Rng) {
  const k = k3form(rng, [1, -1, 2, -2], 16);
  const { f, r, s, a, an } = k;
  const d1 = derive(f), d2 = derive(f, 2);
  const H = an.extrema.find((e) => e.kind === "H")!, T = an.extrema.find((e) => e.kind === "T")!, W = an.wend[0];
  const g: Content[] = [disp(`f(x)=${polyTex(f)}=${factoredTexK([r, r, s], a)}`)];
  const s1 = symmetryStep(f, g);
  const s2 = limitStep(f, g);
  const s3 = yStep(f, g);
  const roots = [...new Set([r, s])].sort((x, y) => x - y);
  const s4 = rootStepK(roots, [disp(`f(x)=${factoredTexK([r, r, s], a)}`)], f, `Der Faktor im Quadrat zählt doppelt. Wann wird ein Faktor gleich 0?`, "Der Faktor im Quadrat liefert eine doppelte Nullstelle.");
  const s5 = derivs2Step(f, [disp(`f(x)=${polyTex(f)}`)]);
  const s6 = step("Bestimme die Extrempunkte.", [disp(`f'(x)=${polyTex(d1)}\\qquad f''(x)=${polyTex(d2)}`), text("Hochpunkt ", ...ptFields("H", H.x, H.y, f, [T]), "   Tiefpunkt ", ...ptFields("T", T.x, T.y, f, [H]))],
    `Ein Term vom Grad 3: Setze f′(x) = 0. Woran erkennst du mit f″ einen Hochpunkt?`, `${ptTxt("H", H.x, H.y)}, ${ptTxt("T", T.x, T.y)}.`,
    [wl("f′ = 0", `f′(x) = 0 hat die Lösungen x = ${fmt(Math.min(H.x, T.x))} und x = ${fmt(Math.max(H.x, T.x))}.`), wl("Art", `f″(${fmt(H.x)}) = ${fmt(at(d2, H.x))} < 0: Hochpunkt; f″(${fmt(T.x)}) = ${fmt(at(d2, T.x))} > 0: Tiefpunkt.`), wl("y-Werte", `f(${fmt(H.x)}) = ${fmt(H.y)}, f(${fmt(T.x)}) = ${fmt(T.y)}.`)]);
  const s7 = step("Bestimme den Wendepunkt.", [disp(`f(x)=${polyTex(f)}\\qquad f''(x)=${polyTex(d2)}`), text("Wendepunkt ", ...ptFields("W", W.x, W.y, f, []))],
    `Setze f″(x) = ${polyText(d2)} gleich 0. Welchen y-Wert liefert dann f?`, `${ptTxt("W", W.x, W.y)}.`,
    [wl("f″ = 0", `f″(x) = 0 hat die Lösung x = ${fmt(W.x)}.`), wl("y-Wert", `f(${fmt(W.x)}) = ${fmt(W.y)}.`)]);
  const s8 = graphStep(rng, f, [disp(`f(x)=${polyTex(f)}`), text(`${ptTxt("H", H.x, H.y)}, ${ptTxt("T", T.x, T.y)}, ${ptTxt("W", W.x, W.y)}; y-Achsenabschnitt ${fmt(f[0])}.`)], `${ptTxt("H", H.x, H.y)}, ${ptTxt("T", T.x, T.y)}, ${ptTxt("W", W.x, W.y)}.`);
  return { context: "kubik2", steps: [s1, s2, s3, s4, s5,
    { ...s6, hintRetry: `Setze die angezeigte Ableitung gleich null: Die quadratische Gleichung hat zwei Lösungen, das sind die x-Werte von Hoch- und Tiefpunkt.` },
    { ...s7, hintRetry: `f″(x) = ${polyText(d2)} ist linear. Bringe die Zahl ohne x auf die andere Seite und teile durch den Faktor vor x.` },
    s8] };
}

function kubik3(rng: Rng) {
  const k = k3form(rng, [1, -1, 2, -2], 20);
  const { f, r, s, a, an } = k;
  const d1 = derive(f), d2 = derive(f, 2);
  const H = an.extrema.find((e) => e.kind === "H")!, T = an.extrema.find((e) => e.kind === "T")!, W = an.wend[0];
  const roots = [...new Set([r, s])].sort((x, y) => x - y);
  const g: Content[] = [text(`Gegeben ist f(x) = ${polyText(f)}. Es gilt f(${fmt(s)}) = 0.`)];
  const s1 = step("Untersuche Symmetrie und Verhalten.", [...g, text("Der Graph ist ", symGap(f), ". Für x → +∞ geht f(x) gegen ", limGap(limits(f).right, "+"), ", für x → −∞ gegen ", limGap(limits(f).left, "−"), ".")],
    `Ein Term vom Grad ${f.length - 1}: Welche Potenz überwiegt außen, und welches Vorzeichen hat sie?`, `${SYM3[symIdx(f)]}; x → +∞: ${INF2[limits(f).right ? 0 : 1]}; x → −∞: ${INF2[limits(f).left ? 0 : 1]}.`,
    [wl("Symmetrie", "Gerade und ungerade Exponenten kommen vor: nicht symmetrisch."), wl("Verhalten", `Höchste Potenz x³ mit ${a > 0 ? "positivem" : "negativem"} Vorfaktor.`)]);
  const flips = roots.filter((x) => x !== 0 && !roots.includes(-x)).map((x) => ({ value: -x, message: "Aus x − a = 0 folgt x = a: Prüfe das Vorzeichen.", why: "Du hast das Vorzeichen der Nullstelle vertauscht.", next: "Setze die Lösung in f ein: Kommt 0 heraus?", code: "k11.nullfaktor" }));
  const c0 = f[0];
  const s2 = step("Bestimme die Achsenschnittpunkte.", [...g, text("Nullstellen:"), lm(roots, { lead: "x =", mistakes: flips }), text("y-Achsenabschnitt: S(0 | ", nn(c0, numMist(c0, [[f[1] ?? null, "Das ist der Faktor vor x. Setze x = 0 in den Term ein.", "Du hast einen Faktor statt des Funktionswerts genommen.", "Setze x = 0 in f ein.", "k11.y-achsenabschnitt"]])), ")")],
    `Eine Nullstelle ist gegeben: Teile f durch (x ${s > 0 ? "−" : "+"} ${fmt(Math.abs(s))}) und löse den Rest.`, `x = ${roots.map(fmt).join(", ")}; S(0 | ${fmt(c0)}).`,
    [wl("Polynomdivision", `f durch (x ${s > 0 ? "−" : "+"} ${fmt(Math.abs(s))}) teilen: Es bleibt ${polyText(trim(fromRoots([r, r], a)))}.`), wl("Rest lösen", `${polyText(trim(fromRoots([r, r], a)))} = 0 hat die Lösung x = ${fmt(r)} (doppelt).`), wl("y-Achsenabschnitt", `f(0) = ${fmt(c0)}.`)]);
  const s3 = derivs2Step(f, [disp(`f(x)=${polyTex(f)}`)]);
  const s4 = step("Bestimme Extrem- und Wendepunkte.", [disp(`f'(x)=${polyTex(d1)}\\qquad f''(x)=${polyTex(d2)}`), text("Hochpunkt ", ...ptFields("H", H.x, H.y, f, [T, W]), "   Tiefpunkt ", ...ptFields("T", T.x, T.y, f, [H, W])), text("Wendepunkt ", ...ptFields("W", W.x, W.y, f, [H, T]))],
    `Setze f′(x) = ${polyText(d1)} gleich 0. Wo wird f″(x) = ${polyText(d2)} gleich 0?`, `${ptTxt("H", H.x, H.y)}, ${ptTxt("T", T.x, T.y)}, ${ptTxt("W", W.x, W.y)}.`,
    [wl("Extremstellen", `f′(x) = 0 ⇒ x = ${fmt(Math.min(H.x, T.x))} oder x = ${fmt(Math.max(H.x, T.x))}; f″ zeigt die Art.`), wl("Wendestelle", `f″(x) = 0 ⇒ x = ${fmt(W.x)}.`), wl("y-Werte", `H: ${fmt(H.y)}, T: ${fmt(T.y)}, W: ${fmt(W.y)}.`)]);
  const s5 = graphStep(rng, f, [disp(`f(x)=${polyTex(f)}`), text(`${ptTxt("H", H.x, H.y)}, ${ptTxt("T", T.x, T.y)}, ${ptTxt("W", W.x, W.y)}.`)], `${ptTxt("H", H.x, H.y)}, ${ptTxt("T", T.x, T.y)}, ${ptTxt("W", W.x, W.y)}; y-Achsenabschnitt ${fmt(f[0])}.`);
  return { context: "kubik3", steps: [
    { ...s1, hintRetry: `Der Summand mit der höchsten Potenz ist ${polyText([...Array(trim(f).length - 1).fill(0), a])}. Sein Vorzeichen entscheidet über den Verlauf für große x.` },
    { ...s2, hintRetry: `Beginne die Polynomdivision: ${polyText([0, 0, 0, a])} : x = ${polyText([0, 0, a])}. Multipliziere ${polyText([0, 0, a])} · ${factorText(s)} und ziehe das Ergebnis ab.` },
    s3,
    { ...s4, hintRetry: `Setze f′(x) = ${polyText(d1)} gleich null. Löse diese quadratische Gleichung, zum Beispiel mit der Lösungsformel.` },
    s5,
  ] };
}

kurvendiskBlocks.push(blk("kurvendisk-komplett-kubik", (level, rng) => (level === 1 ? kubik1(rng) : level === 2 ? kubik2(rng) : kubik3(rng))));


// ===========================================================================
// 26. kurvendisk-komplett-grad4

const F2OPT = ["Hochpunkt", "Tiefpunkt", "keine Aussage"];
function f2Sel(v: number): SelectGap {
  const ans = v < -1e-9 ? 0 : v > 1e-9 ? 1 : 2;
  return { gap: "select", options: F2OPT, answer: ans, mistakes: [0, 1, 2].filter((i) => i !== ans).map((i) => ({ option: i, message: ans === 2 ? "Ist f″ an der Stelle 0, sagt das Kriterium nichts: Damit kannst du hier nicht entscheiden." : i === 2 ? "Hier ist f″ nicht 0, also liefert das Kriterium eine Aussage." : "f″ > 0 heißt Linkskurve, also Tiefpunkt; f″ < 0 heißt Rechtskurve, also Hochpunkt.", tag: ans === 2 ? "f″ = 0 missdeutet" : i === 2 ? "zu vorsichtig" : "Art vertauscht", code: ans === 2 ? "k11.f2-null-kein-extrem" : i === 2 ? "k11.f2-aussage" : "k11.art-vertauscht" })) };
}
const kindIdx = (k: "H" | "T" | "S") => (k === "H" ? 0 : k === "T" ? 1 : 2);

function grad1(rng: Rng) {
  const b = famB(rng, { maxDepth: 16 });
  const f = b.f, d1 = derive(f), d2 = derive(f, 2), xs = [-b.m, 0, b.m];
  const an = analyse(f);
  const g: Content[] = [disp(`f(x)=${polyTex(f)}`)];
  const s1 = symmetryStep(f, g);
  const s2 = yStep(f, g);
  const s3 = step("Bilde f′.", [...g, text("f′(x) = ", tf(pin(d1), { mistakes: derivMistakes(f, 1), fraction: true }))], `In ${polyText(f)}: Welcher Exponent wird beim Ableiten zum Faktor?`, `f′(x) = ${polyText(d1)}.`, [wl("Ableiten", "Exponent als Faktor, Exponent um 1 kleiner.", `f'(x)=${polyTex(d1)}`)]);
  const s4 = step("Bestimme die möglichen Extremstellen.", [disp(`f'(x)=${polyTex(d1)}`), lm(xs, { lead: "x =", mistakes: rootMist(f, xs) })], `In f′(x) = ${polyText(d1)} steckt x in jedem Summanden. Was bleibt nach dem Ausklammern?`, `x = ${xs.map(fmt).join(", ")}.`,
    [wl("Ausklammern", "x ausklammern.", `${polyTex(d1)}=0`), wl("Lösen", `x = ${xs.map(fmt).join(", ")}.`)]);
  const rows: Inline[][][] = xs.map((x) => {
    const c = an.crit.find((e) => e.x === x)!;
    const others = an.crit.filter((e) => e.x !== x);
    return [[`x = ${fmt(x)}`], [artGap(ART3, kindIdx(c.kind), { swapMsg: "f″ < 0 heißt Rechtskurve, also Hochpunkt; f″ > 0 heißt Tiefpunkt.", why: "Du hast die Art vertauscht.", next: "Setze die Stelle in f″ ein." })],
      [nn(c.y, numMist(c.y, [...others.map((o) => [o.y, "Das ist der y-Wert einer anderen Stelle. Berechne f an dieser Stelle.", "Du hast den y-Wert einer anderen Stelle genommen.", "Setze diese Stelle in f ein.", "k11.y-falsch"] as [number, string, string, string, string]), [at(d1, x), "Den y-Wert berechnest du mit f, nicht mit f′.", "Du hast die Stelle in f′ eingesetzt.", "Setze in f ein.", "k11.y-in-fs"]]))]];
  });
  const s5 = step("Bestimme die Art und den y-Wert jeder Stelle.", [disp(`f''(x)=${polyTex(d2)}`), text(`Mögliche Extremstellen: x = ${xs.map(fmt).join(", ")}.`), plainTable(["Stelle", "Art", "y = f(x)"], rows)],
    `Setze x = ${xs.map(fmt).join(", x = ")} in f″ ein: Welche Art ergibt sich? Und welchen y-Wert liefert f?`, an.crit.map((c) => `x = ${fmt(c.x)}: ${ART3[kindIdx(c.kind)]}, y = ${fmt(c.y)}`).join("; ") + ".",
    an.crit.map((c) => wl(`x = ${fmt(c.x)}`, `f″(${fmt(c.x)}) = ${fmt(at(d2, c.x))}: ${ART3[kindIdx(c.kind)]}; f(${fmt(c.x)}) = ${fmt(c.y)}.`)));
  return { context: "grad1", steps: [s1, s2,
    { ...s3, hintRetry: `${firstDerivStep(f)} Leite die übrigen Summanden genauso einzeln ab.` },
    { ...s4, hintRetry: `In f′(x) = ${polyText(d1)} steckt x in jedem Summanden. Klammere x aus und setze jeden Faktor gleich 0.` },
    { ...s5, hintRetry: `f″(x) = ${polyText(d2)}. Setze die erste Stelle ein: Das Vorzeichen von f″ sagt, ob Hoch- oder Tiefpunkt.` },
  ] };
}

function grad2(rng: Rng) {
  const sf = famS4(rng, { pairs: [[1, 3], [1, -3], [0.25, 3], [0.25, -3]], neg: true });
  const f = sf.f, d1 = derive(f), d2 = derive(f, 2), s = sf.s, c = sf.c;
  const xs = [0, s].sort((x, y) => x - y);
  const wx = [0, (2 * s) / 3].sort((x, y) => x - y);
  const yE = at(f, s), yW2 = at(f, (2 * s) / 3);
  const g: Content[] = [disp(`f(x)=${polyTex(f)}`)];
  const s1 = yStep(f, g);
  const s2 = derivs2Step(f, g);
  const s3 = step("Bestimme die möglichen Extremstellen.", [disp(`f'(x)=${polyTex(d1)}`), lm(xs, { lead: "x =", mistakes: rootMist(f, xs) })], `In f′(x) = ${polyText(d1)} steckt x in jedem Summanden. Was bleibt nach x²-Ausklammern?`, `x = ${xs.map(fmt).join(", ")}.`,
    [wl("Ausklammern", "x² ausklammern.", `${polyTex(d1)}=0`), wl("Lösen", `x = ${xs.map(fmt).join(" und ")}.`)]);
  const rows4: Inline[][][] = xs.map((x) => [[`x = ${fmt(x)}`], [nn(at(d2, x), numMist(at(d2, x), [[at(d1, x), `Du hast f′(${fmt(x)}) berechnet. Gesucht ist f″(${fmt(x)}).`, "Du hast in f′ statt in f″ eingesetzt.", "Setze die Stelle in f″ ein.", "k11.falsche-funktion"], [at(f, x), `Du hast f(${fmt(x)}) berechnet. Gesucht ist f″(${fmt(x)}).`, "Du hast in f statt in f″ eingesetzt.", "Setze die Stelle in f″ ein.", "k11.falsche-funktion"]]))], [f2Sel(at(d2, x))]]);
  const s4 = step("Wende das f″-Kriterium an.", [disp(`f''(x)=${polyTex(d2)}`), text(`Mögliche Extremstellen: x = ${xs.map(fmt).join(", ")}.`), plainTable(["Stelle", "f″(x)", "Art"], rows4)], `Setze x = ${fmt(xs[0])} und x = ${fmt(xs[1])} in f″ ein. Was bedeutet f″ = 0 dort?`,
    xs.map((x) => `x = ${fmt(x)}: f″ = ${fmt(at(d2, x))}, ${F2OPT[at(d2, x) < 0 ? 0 : at(d2, x) > 0 ? 1 : 2]}`).join("; ") + ".", xs.map((x) => wl(`x = ${fmt(x)}`, `f″(${fmt(x)}) = ${fmt(at(d2, x))}.`)));
  const tl = -1, tr = 1, vl = at(d1, tl), vr = at(d1, tr);
  const valM = (t: number) => numMist(at(d1, t), [[at(d2, t), `Du hast f″(${fmt(t)}) berechnet. Gesucht ist f′(${fmt(t)}).`, "Du hast in f″ statt in f′ eingesetzt.", "Setze die Zahl in f′ ein.", "k11.falsche-funktion"], [at(d1, -t), "Achte beim Einsetzen auf das Vorzeichen der Zahl.", "Du hast mit dem Gegenwert der Zahl gerechnet.", "Setze genau diese Zahl ein.", "k11.vz-testwert"]]);
  const s5 = step("Entscheide bei x = 0 mit dem Vorzeichenwechsel von f′.", [disp(`f'(x)=${polyTex(d1)}`), text("Bei x = 0 ist f″ = 0."), text(`f′(${fmt(tl)}) = `, nn(vl, valM(tl)), `   f′(${fmt(tr)}) = `, nn(vr, valM(tr)), "   Also liegt bei x = 0 ein ", pickGap(ART3, 2, "Wechselt f′ das Vorzeichen? Hier bleibt es gleich.", { tag: "Vorzeichenwechsel", code: "k11.null-gleich-extrem" }), ".")],
    `Setze x = ${fmt(tl)} und x = ${fmt(tr)} in f′ ein. Wechselt das Vorzeichen bei x = 0?`, `f′(${fmt(tl)}) = ${fmt(vl)}, f′(${fmt(tr)}) = ${fmt(vr)}: Sattelpunkt.`, [wl("Testwerte", `f′(${fmt(tl)}) = ${fmt(vl)}, f′(${fmt(tr)}) = ${fmt(vr)}.`), wl("Schluss", "Kein Vorzeichenwechsel: Sattelpunkt.")]);
  const s6 = step("Bestimme die Wendestellen.", [disp(`f''(x)=${polyTex(d2)}`), lm(wx, { lead: "x =", mistakes: rootMist(f, wx, { name: "f″", other: f }) })], `In f″(x) = ${polyText(d2)} steckt x in jedem Summanden. Was bleibt nach dem Ausklammern?`, `x = ${wx.map(fmt).join(", ")}.`,
    [wl("Ausklammern", "x ausklammern.", `${polyTex(d2)}=0`), wl("Lösen", `x = ${wx.map(fmt).join(" und ")}.`)]);
  const E = { x: s, y: yE }, Ws = wx.map((x) => ({ x, y: at(f, x) }));
  const s7 = step("Gib Extrempunkt und Wendepunkte an.", [text(`${ptTxtK("Extremstelle", s)}; Wendestellen x = ${wx.map(fmt).join(", ")}.`), text("Extrempunkt ", ...ptFields("E", E.x, E.y, f, Ws), "   ", ...ptFields("W₁", Ws[0].x, Ws[0].y, f, [E, Ws[1]]), "   ", ...ptFields("W₂", Ws[1].x, Ws[1].y, f, [E, Ws[0]]))],
    `Setze x = ${[s, Ws[0].x, Ws[1].x].map(fmt).join(", x = ")} in f ein: Welche y-Werte ergeben sich?`, `${ptTxt("E", E.x, E.y)}, ${ptTxt("W₁", Ws[0].x, Ws[0].y)}, ${ptTxt("W₂", Ws[1].x, Ws[1].y)}.`,
    [wl("Extrempunkt", `f(${fmt(s)}) = ${fmt(yE)}.`), wl("Wendepunkte", `f(${fmt(Ws[0].x)}) = ${fmt(Ws[0].y)}, f(${fmt(Ws[1].x)}) = ${fmt(Ws[1].y)}.`)]);
  void c; void yW2;
  return { context: "grad2", steps: [s1, s2,
    { ...s3, hintRetry: `In f′(x) = ${polyText(d1)} steckt x² in jedem Summanden. Klammere x² aus und setze jeden Faktor gleich 0.` },
    { ...s4, hintRetry: `In f″(x) = ${polyText(d2)} steckt x. Klammere x aus: Der Faktor x liefert eine Stelle mit f″ = 0.` },
    { ...s5, hintRetry: `Setze x = ${fmt(tl)} zuerst in f′(x) = ${polyText(d1)} ein. Vergleiche das Vorzeichen mit dem bei x = ${fmt(tr)}.` },
    { ...s6, hintRetry: `f″(x) = ${polyText(d2)} hat den Faktor x. Die zweite Wendestelle steckt in der Klammer.` },
    { ...s7, hintRetry: `Setze x = ${fmt(s)} in den Funktionsterm ein: Der y-Wert gehört zum Extrempunkt E.` },
  ] };
}
const ptTxtK = (_w: string, s: number) => `Extremstelle: x = ${fmt(s)}`;

function grad3(rng: Rng) {
  const sf = famS4(rng, { pairs: [[1, 3], [1, -3]], neg: true, cLo: -7, cHi: 7 });
  const f = sf.f, d1 = derive(f), d2 = derive(f, 2), s = sf.s;
  const wx = [0, (2 * s) / 3].sort((x, y) => x - y);
  const Ws = wx.map((x) => ({ x, y: at(f, x), m: at(d1, x) }));
  const tw = Ws.find((w) => w.x !== 0)!;
  const E = { x: s, y: at(f, s) };
  const sat = { x: 0, y: f[0] };
  const s1 = derivs2Step(f, [text(`Untersuche f(x) = ${polyText(f)}.`)]);
  const s2 = step("Bestimme den Extrempunkt.", [disp(`f'(x)=${polyTex(d1)}\\qquad f''(x)=${polyTex(d2)}`), lmPairs([[E.x, E.y]], { lead: "", decimal: true, mistakes: [{ value: [sat.x, sat.y] as Pt, message: "Bei x = 0 liegt nur ein Sattelpunkt, kein Extrempunkt.", why: "Der Sattelpunkt ist kein Hoch- oder Tiefpunkt.", next: "Gib nur die Punkte an, die Hoch- oder Tiefpunkte sind.", code: "k11.sattel-als-extrem" }, { value: [E.y, E.x] as Pt, message: "Zuerst kommt die x-Koordinate.", why: "Du hast x und y vertauscht.", next: "Schreibe (x | y).", code: "k11.xy-vertauscht" }] })],
    `Setze f′(x) = ${polyText(d1)} gleich 0. Woran erkennst du die Stelle mit Vorzeichenwechsel?`, `${ptTxt(E.y < Ws[0].y ? "T" : "E", E.x, E.y)}.`, [wl("f′ = 0", `x = 0 (Sattelpunkt, kein Vorzeichenwechsel) und x = ${fmt(s)} (Vorzeichenwechsel).`), wl("y-Wert", `f(${fmt(s)}) = ${fmt(E.y)}.`)]);
  const s3 = step("Bestimme die Wendestellen.", [disp(`f''(x)=${polyTex(d2)}`), lm(wx, { lead: "x =", mistakes: rootMist(f, wx, { name: "f″", other: f }) })], `Setze f″(x) = ${polyText(d2)} gleich 0. Wie viele Lösungen hat die Gleichung?`, `x = ${wx.map(fmt).join(", ")}.`, [wl("Ausklammern", "x ausklammern.", `${polyTex(d2)}=0`), wl("Lösen", `x = ${wx.map(fmt).join(" und ")}.`)]);
  const s4 = step("Gib die Wendepunkte an.", [text(`Wendestellen: x = ${wx.map(fmt).join(", ")}.`), text("", ...ptFields("W₁", Ws[0].x, Ws[0].y, f, [E]), "   ", ...ptFields("W₂", Ws[1].x, Ws[1].y, f, [E]))],
    `Setze x = ${fmt(wx[0])} und x = ${fmt(wx[1])} in f ein. Welcher y-Wert gehört zu W₁?`, `${ptTxt("W₁", Ws[0].x, Ws[0].y)}, ${ptTxt("W₂", Ws[1].x, Ws[1].y)}.`, Ws.map((w, i) => wl(`W${i + 1}`, `f(${fmt(w.x)}) = ${fmt(w.y)}.`)));
  const b = tw.y - tw.m * tw.x;
  const s5 = step("Bestimme die Gleichung der Wendetangente.", [text(`Gesucht ist die Tangente im Wendepunkt mit x ≠ 0, also in ${ptTxt("W", tw.x, tw.y)}.`), disp(`f'(x)=${polyTex(d1)}`), text("y = ", tf(pin([b, tw.m]), { mistakes: [
    { term: pin([0, tw.m]), message: "Die Steigung stimmt. Der y-Achsenabschnitt fehlt noch: Setze den Wendepunkt in y = m·x + b ein.", tag: "b vergessen", code: "k11.tangente-b", why: "Du hast nur die Steigung aufgeschrieben." },
    { term: pin([b, -tw.m]), message: "Die Steigung der Tangente ist f′ an der Stelle des Wendepunkts. Prüfe das Vorzeichen.", tag: "Steigung", code: "k11.tangente-m", why: "Das Vorzeichen der Steigung ist vertauscht." },
    { term: pin([tw.y, tw.m]), message: "Der y-Achsenabschnitt ist nicht der y-Wert des Wendepunkts. Setze x = Stelle des Wendepunkts in y = m·x + b ein und löse nach b.", tag: "b falsch", code: "k11.tangente-b", why: "Du hast den y-Wert des Wendepunkts als y-Achsenabschnitt genommen." },
  ], fraction: true }))],
    `Die Steigung bei x = ${fmt(tw.x)} ist f′(${fmt(tw.x)}). Welchen y-Achsenabschnitt erzwingt W(${fmt(tw.x)} | ${fmt(tw.y)})?`, `y = ${polyText([b, tw.m])}.`,
    [wl("Steigung", `m = f′(${fmt(tw.x)}) = ${fmt(tw.m)}.`), wl("Achsenabschnitt", `${fmt(tw.y)} = ${fmt(tw.m)} · ${tw.x < 0 ? `(${fmt(tw.x)})` : fmt(tw.x)} + b ⇒ b = ${fmt(b)}.`), wl("Tangente", `y = ${polyText([b, tw.m])}.`)]);
  return { context: "grad3", steps: [s1,
    { ...s2, hintRetry: `f′(x) = ${polyText(d1)} hat den Faktor x. Die Klammer liefert die Stelle mit Vorzeichenwechsel.` },
    { ...s3, hintRetry: `Setze f″(x) = ${polyText(d2)} gleich 0. Klammere x aus, dann bleibt eine lineare Gleichung.` },
    { ...s4, hintRetry: `Setze zuerst x = ${fmt(wx[0])} in f ein. Das ergibt den y-Wert von W₁.` },
    { ...s5, hintRetry: `f′(${fmt(tw.x)}) = ${fmt(tw.m)} ist die Steigung der Tangente. Setze dann W(${fmt(tw.x)} | ${fmt(tw.y)}) in y = m · x + b ein.` },
  ] };
}

kurvendiskBlocks.push(blk("kurvendisk-komplett-grad4", (level, rng) => (level === 1 ? grad1(rng) : level === 2 ? grad2(rng) : grad3(rng))));
