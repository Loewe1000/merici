// Jahrgang 12/13 · Kapitel 2.8 Begrenztes Wachstum (Teil 2): begrw-graph-zuordnen, begrw-zufluss-abbau [eA], begrw-aussagen-pruefen [eA].
// Siehe scratchpad q/DESIGN-KAP2.md, 2.8 und util-k12-k2b-begr.ts.

import { keyless } from "@schule/luecken/src/content/helpers";
import { tank } from "@schule/luecken/src/content/sketchkit";
import type { BlockDef, Content, Rng } from "../types";
import { ensure, near, S, T, blk, chc, coin, fmt, mathGap, mathOf, mis, nIn, nTex, nn, nnR, pick, randInt, retry, shuffle, text, tm, withRetry, wl } from "./util-k12-k2b";
import { kC, kV, rnd } from "./util-k12-k2b-begr";

export const begr2Blocks: BlockDef[] = [];
const NAMES = ["f", "g", "h"];
const LET = ["A", "B", "C", "D"];

type Coord = Extract<Content, { t: "coord" }>;
interface GSpec { fn: string; S: number }
/** Kärtchen mit Graph und Asymptote */
function gCard(spec: GSpec, ymax: number, ystep: number, xmax = 8): Coord {
  return { t: "coord", xMin: 0, xMax: xmax, yMin: 0, yMax: ymax, xStep: 2, yStep: ystep, xLabelEvery: 2, yLabelEvery: ystep, graphs: [{ fn: spec.fn }], hlines: [{ y: spec.S }] };
}
const winOf = (vals: number[]): { ymax: number; ystep: number } => {
  const mx = Math.max(...vals);
  const ystep = mx <= 10 ? 2 : mx <= 24 ? 4 : mx <= 60 ? 10 : 20;
  return { ymax: Math.ceil((mx + 0.5) / ystep) * ystep, ystep };
};
const fnE = (S0: number, c: number, k: number) => `${S0}${c >= 0 ? "-" : "+"}${Math.abs(c)}*exp(-${k}*x)`;
const fnQ = (S0: number, c: number, q: number) => `${S0}${c >= 0 ? "-" : "+"}${Math.abs(c)}*${q}^x`;
const expTexM = (S0: number, c: number, k: number, v = "x") => `${S0}${c >= 0 ? "-" : "+"}${Math.abs(c) === 1 ? "" : Math.abs(c)}e^{-${nTex(k)}${v}}`;
const qTexM = (S0: number, c: number, q: number, v = "x") => `${S0}${c >= 0 ? "-" : "+"}${Math.abs(c) === 1 ? "" : `${Math.abs(c)}\\cdot `}${nTex(q)}^{${v}}`;

// ===========================================================================
// 5. begrw-graph-zuordnen

function graphL1(rng: Rng) {
  const nm = pick(rng, NAMES);
  const useQ = coin(rng);
  const sg = coin(rng) ? 1 : -1;
  const Sv = pick(rng, [5, 6, 7, 8, 9]);
  const c0 = pick(rng, [2, 3]);
  const c = sg * c0;
  const k = pick(rng, [0.3, 0.5, 0.7]), q = pick(rng, [0.5, 0.6, 0.7, 0.8]);
  const mk = (S0: number, cc: number): GSpec => ({ fn: useQ ? fnQ(S0, cc, q) : fnE(S0, cc, k), S: S0 });
  const otherS = Sv + pick(rng, [3, -2]) < 3 ? Sv + 3 : Sv + pick(rng, [3, -2]);
  const specs = [mk(Sv, c), mk(Sv, -c), mk(otherS, c), mk(otherS, -c)];
  const f0s = [Sv - c, Sv + c, otherS - c, otherS + c];
  const ymaxData = Math.max(...f0s, Sv, otherS);
  const { ymax, ystep } = winOf([ymaxData]);
  const order = shuffle(rng, [0, 1, 2, 3]);
  const cards = order.map((i) => gCard(specs[i], ymax, ystep));
  const ans = order.indexOf(0);
  const term = useQ ? qTexM(Sv, c, q) : expTexM(Sv, c, k);
  const msgs = Object.fromEntries(order.map((i, pos) => [pos, i === 1 ? { message: "Prüfe, ob der Graph steigt oder fällt: Das Vorzeichen vor dem Potenz-Summanden entscheidet.", why: c > 0 ? "Hier wird etwas von S abgezogen: f liegt unter der Schranke und steigt." : "Hier wird etwas zu S addiert: f liegt über der Schranke und fällt.", next: "Vergleiche f(0) mit S.", short: "Anfangswert und Schranke vergleichen." } : { message: "Die Schranke des Graphen stimmt nicht mit dem Term überein.", why: "Der Graph nähert sich der waagerechten Linie y = S.", next: `Suche den Graphen, der sich der Linie y = ${fmt(Sv)} nähert.`, short: "Die Schranke ist der Summand ohne Potenz." }]));
  const s1 = S(`Welcher Graph gehört zu ${nm}?`, [mathOf(`${nm}(x)=${term}`), chc(rng, LET.slice(0, 4), ans, msgs, { keep: true, ...{} })],
    `Zu $${nm}(x) = ${term}$: Welche waagerechte Linie und welcher Startwert bei x = 0 gehören dazu?`, `Zu ${nm} gehört Graph ${LET[ans]}.`,
    [wl("Schranke", `Für große x geht die Potenz gegen 0: Die Schranke ist ${fmt(Sv)}.`, `\\lim_{x\\to\\infty}${nm}(x)=${nTex(Sv)}`), wl("Anfangswert", "Für x = 0 ist die Potenz 1.", `${nm}(0)=${nTex(Sv - c)}`), wl("Verlauf", `f startet ${c > 0 ? "unter" : "über"} der Schranke und ${c > 0 ? "steigt" : "fällt"} auf sie zu.`)]);
  (s1.content[1] as Extract<Content, { t: "choice" }>).cards = cards;
  const s2 = S("Welche Gerade ist die waagerechte Asymptote?", [mathOf(`${nm}(x)=${term}`), text("y = ", nn(Sv, [mis(c > 0 ? Sv - c : Sv + c, "Das ist der Anfangswert, nicht die Schranke.", "Der Anfangswert ist f(0); die Asymptote ist der Wert für große x.", "Was bleibt für große x übrig?", 0, "Asymptote ≠ Anfangswert.")], { decimal: true }))],
    `In $${nm}(x) = ${term}$: Welcher Summand verschwindet für große x?`, `$y=${nTex(Sv)}$`, [wl("Grenzwert", "Die Potenz geht gegen 0.", `\\lim_{x\\to\\infty}${nm}(x)=${nTex(Sv)}`), wl("Asymptote", `Die Asymptote ist y = ${fmt(Sv)}.`)]);
  return { context: `l1-${useQ ? "q" : "e"}-${c > 0 ? "zu" : "ab"}`, steps: [s1, s2] };
}

function graphL2(rng: Rng) {
  const k = pick(rng, [0.3, 0.5, 0.7]);
  const Sa = pick(rng, [2, 3, 4]), Sb = Sa + pick(rng, [4, 5, 6]);
  const ca = pick(rng, [1, 2]), cb = pick(rng, [2, 3]);
  const items = [{ S0: Sa, c: ca }, { S0: Sa, c: -ca }, { S0: Sb, c: cb }, { S0: Sb, c: -cb }];
  const specs = items.map((it) => ({ fn: fnE(it.S0, it.c, k), S: it.S0 }));
  const f0 = items.map((it) => it.S0 - it.c);
  const { ymax, ystep } = winOf([Math.max(...f0, Sa, Sb)]);
  const order = shuffle(rng, [0, 1, 2, 3]);
  const cards = order.map((i) => gCard(specs[i], ymax, ystep));
  const left = items.map((it) => `$f(x)=${expTexM(it.S0, it.c, k)}$`);
  const answer = items.map((_, i) => order.indexOf(i));
  const mistakes = items.flatMap((_it, i) => items.map((_, j) => ({ left: i, right: order.indexOf(j), message: j === (i ^ 1) ? "Gleiche Schranke, aber der Graph steigt bzw. fällt anders: Vergleiche f(0) mit S." : "Die Schranke dieses Graphen stimmt nicht.", why: j === (i ^ 1) ? "Gleiche Asymptote: Der Anfangswert unterscheidet die beiden Graphen." : "Die Asymptote ist der Summand ohne e-Potenz.", next: "Prüfe zuerst die Asymptote, dann den Anfangswert.", short: "Asymptote und Anfangswert prüfen." })).filter((m) => m.right !== answer[i]));
  const s1 = S("Ordne jedem Term den passenden Graphen zu.", [{ t: "match", left, right: LET.slice(0, 4).map((_, pos) => LET[pos]), answer, rightCards: cards, mistakes }],
    `Die Schranken sind ${fmt(Sa)} und ${fmt(Sb)}: Welcher Startwert f(0) gehört zu welchem Term?`, left.map((l, i) => `${l.replace(/\$/g, "")} → ${LET[answer[i]]}`).join("; "),
    items.map((it, i) => wl(`Term ${i + 1}`, `Schranke ${fmt(it.S0)}, Anfangswert ${fmt(it.S0 - it.c)}: ${it.c > 0 ? "steigt" : "fällt"}.`, `f(0)=${nTex(it.S0 - it.c)}`)));
  const j = randInt(rng, 0, 3);
  const s2 = S("Berechne f(0) für diesen Term.", [mathOf(`f(x)=${expTexM(items[j].S0, items[j].c, k)}`), text("f(0) = ", nn(f0[j], [mis(items[j].S0, "Für x = 0 ist e^0 = 1, aber der Summand bleibt.", "Der Potenz-Summand wird nicht 0, sondern c.", "Setze x = 0 ein und rechne.", 0, "e^0 = 1.")], { decimal: true }))],
    `In $${expTexM(items[j].S0, items[j].c, k)}$: Setze x = 0 ein. Welcher Summand bleibt?`, `$f(0)=${nTex(f0[j])}$`, [wl("Einsetzen", "x = 0:", `f(0)=${nTex(items[j].S0)}${items[j].c >= 0 ? "-" : "+"}${nTex(Math.abs(items[j].c))}\\cdot 1=${nTex(f0[j])}`)]);
  return { context: "l2", steps: [s1, s2] };
}

function graphL3(rng: Rng) {
  const nm = pick(rng, NAMES);
  const q = pick(rng, [0.5, 0.6, 0.8]);
  const Sv = pick(rng, [12, 20, 30, 40]);
  const c0 = pick(rng, [5, 10, 15, 20, 25]);
  const sg = coin(rng) ? 1 : -1;
  const c = sg * c0;
  if (c > 0 && c >= Sv) return graphL3(rng);
  const f0 = Sv - c;
  const specs: GSpec[] = [{ fn: fnQ(Sv, c, q), S: Sv }, { fn: fnQ(Sv, -c, q), S: Sv }, { fn: `${rnd(Math.max(2, Math.round(f0)), 1)}*1.2^x`, S: Sv }, { fn: fnQ(Math.round(Sv * 0.6), c, q), S: Math.round(Sv * 0.6) }];
  const specs3 = [specs[0], specs[1], specs[2], specs[3]];
  const { ymax, ystep } = winOf([Math.max(Sv + c0, f0, Sv)]);
  const order = shuffle(rng, [0, 1, 2, 3]);
  const cards = order.map((i) => gCard(specs3[i], ymax, ystep));
  const ans = order.indexOf(0);
  const term = qTexM(Sv, c, q);
  const msgs = Object.fromEntries(order.map((i, pos) => [pos, i === 1 ? { message: "Vergleiche f(0) mit der Schranke: Zunahme oder Abnahme?", why: c > 0 ? "f(0) liegt unter der Schranke: f steigt." : "f(0) liegt über der Schranke: f fällt.", next: "Setze x = 0 ein.", short: "Zunahme oder Abnahme?" } : i === 2 ? { message: "Dieser Graph wächst über alle Grenzen: kein begrenztes Wachstum.", why: "Der Term hat eine Schranke; der Graph nähert sich ihr.", next: "Suche den Graphen mit waagerechter Asymptote.", short: "Der Graph hat eine Schranke." } : { message: "Die Schranke dieses Graphen stimmt nicht.", why: "Die Asymptote ist der Summand ohne Potenz.", next: `Suche den Graphen, der sich der Linie y = ${fmt(Sv)} nähert.`, short: "Schranke prüfen." }]));
  const s1 = S(`Welcher Graph gehört zu ${nm}?`, [mathOf(`${nm}(x)=${term}`), chc(rng, LET.slice(0, 4), ans, msgs, { keep: true })],
    `Welche waagerechte Linie und welcher Startwert bei x = 0 gehören zu $${nm}(x) = ${term}$? Prüfe beides am Term.`, `Zu ${nm} gehört Graph ${LET[ans]}.`,
    [wl("Schranke", `Die Potenz mit der Basis ${fmt(q)} geht gegen 0: Die Schranke ist ${fmt(Sv)}.`, `\\lim_{x\\to\\infty}${nm}(x)=${nTex(Sv)}`), wl("Anfangswert", "Für x = 0 ist die Potenz 1.", `${nm}(0)=${nTex(f0)}`), wl("Verlauf", `f ${c > 0 ? "steigt" : "fällt"} auf die Schranke zu.`)]);
  (s1.content[1] as Extract<Content, { t: "choice" }>).cards = cards;
  const s2 = S(`Berechne ${nm}(0).`, [mathOf(`${nm}(x)=${term}`), text(`${nm}(0) = `, nn(f0, [mis(Sv, "Für x = 0 ist die Potenz 1: Der Summand bleibt.", "q^0 = 1.", "Setze x = 0 ein und rechne.", 0, "q^0 = 1.")], { decimal: true }))],
    `In $${nm}(x) = ${term}$: Was ergibt $${nTex(q)}^0$?`, `$${nm}(0)=${nTex(f0)}$`, [wl("Einsetzen", "x = 0:", `${nm}(0)=${nTex(Sv)}${c >= 0 ? "-" : "+"}${nTex(Math.abs(c))}\\cdot 1=${nTex(f0)}`)]);
  return { context: `l3-${c > 0 ? "zu" : "ab"}`, steps: [s1, s2] };
}
begr2Blocks.push(blk("begrw-graph-zuordnen", (level, rng) => (level === 1 ? graphL1(rng) : level === 2 ? graphL2(rng) : graphL3(rng))));

// ===========================================================================
// 6. begrw-zufluss-abbau [eA]

interface ZCtx { key: string; unit: string; unitTex: string; t: string; tTex: string; tLong: string; z: number[]; p: number[]; intro: (z: number, pp: string) => string; what: string }
const ZCTX: ZCtx[] = [
  { key: "becken", unit: "l", unitTex: "\\text{l}", t: "min", tTex: "\\text{min}", tLong: "Minuten", z: [20, 30, 45, 60, 90, 120, 150], p: [0.02, 0.03, 0.04, 0.05, 0.06, 0.08, 0.1, 0.12], what: "Wassermenge im Becken",
    intro: (z, pp) => `In ein Klärbecken fließen pro Minute ${z} Liter zu. Durch das Reinigen gehen pro Minute ${pp} % des Inhalts ab.` },
  { key: "infusion", unit: "mg", unitTex: "\\text{mg}", t: "h", tTex: "\\text{h}", tLong: "Stunden", z: [10, 20, 30, 40, 50], p: [0.1, 0.2, 0.25], what: "Wirkstoffmenge im Körper",
    intro: (z, pp) => `Ein Patient erhält pro Stunde ${z} mg eines Wirkstoffs per Infusion. Der Körper baut pro Stunde ${pp} % der vorhandenen Menge ab.` },
  { key: "tank", unit: "l", unitTex: "\\text{l}", t: "h", tTex: "\\text{h}", tLong: "Stunden", z: [50, 100, 150, 200], p: [0.05, 0.1, 0.2, 0.25], what: "Wassermenge im Tank",
    intro: (z, pp) => `In einen Regenwassertank fließen pro Stunde ${z} Liter zu. Pro Stunde laufen ${pp} % des Inhalts durch den Überlauf ab.` },
];
const pct = (p: number) => fmt(rnd(p * 100, 2));

function zuflussPick(rng: Rng) {
  return retry(() => {
    const ctx = pick(rng, ZCTX);
    const z = pick(rng, ctx.z), p = pick(rng, ctx.p);
    const Sv = z / p;
    return Number.isInteger(rnd(Sv, 6)) && Sv >= 100 && Sv <= 5000 ? { ctx, z, p, Sv: rnd(Sv, 6) } : null;
  });
}

function zuflussTask(level: number, rng: Rng) {
  const { ctx, z, p, Sv } = zuflussPick(rng);
  ensure(near(p * Sv, z), "Gleichgewicht");
  const u = ctx.unitTex, tt = ctx.tTex;
  // Becken/Tank im Querschnitt: Zulauf und Ablauf wie im Text, Füllstand ohne Zahl; die Schranke S steht nicht im Bild
  const bild: Content[] = ctx.key === "infusion" ? [] : [keyless(tank({ inflow: `${fmt(z)} ${ctx.unit}/${ctx.t}`, outflow: `${pct(p)} % des Inhalts pro ${ctx.t}`, level: 0.5 }))];
  const intro = [text(ctx.intro(z, pct(p))), ...bild];
  if (level === 1) {
    // S wird vor der Gleichung erklärt (neuer Satz, zählt nicht zum Fingerabdruck)
    const s1 = S("Im Gleichgewicht fließt genauso viel zu, wie abgebaut wird.", [keyless(text(`S ist der Bestand im Gleichgewicht (die Schranke). Der Abbau ist dann ${fmt(p)} · S.`)), mathGap(`${nTex(p)}\\cdot S=\\slot{0}`, nn(z, [mis(p, "Rechts steht die Menge, die pro Zeiteinheit zufließt.", "Im Gleichgewicht ist der Abbau p · S gleich dem Zufluss.", "Welche Menge fließt pro Zeiteinheit zu?", 0, "Rechts steht der Zufluss.")], { decimal: true, unit: `${ctx.unit}/${ctx.t}` }))],
      `Im Gleichgewicht: Wie groß ist der Abbau (${pct(p)} % von S) im Vergleich zum Zufluss ${fmt(z)} ${ctx.unit}?`, `$${nTex(p)}\\cdot S=${nTex(z)}$`,
      [wl("Gleichgewicht", `Der Abbau (${fmt(p)} · S) ist so groß wie der Zufluss.`, `${nTex(p)}\\,\\tfrac{1}{${tt}}\\cdot S=${nTex(z)}\\,\\tfrac{${u}}{${tt}}`), wl("Zufluss", `Es fließen ${fmt(z)} ${ctx.unit} pro ${ctx.t} zu.`)]);
    const s2 = S("Wie groß ist die Schranke S?", [mathOf(`${nTex(p)}\\cdot S=${nTex(z)}`), text("S = ", nn(Sv, [mis(z * p, "Teile durch p, statt zu multiplizieren.", "Aus p · S = z folgt S = z : p.", "Teile den Zufluss durch p.", 0, "S = z : p."), mis(z, "Der Zufluss ist nicht die Schranke.", "Die Schranke ist der Bestand, bei dem Zufluss und Abbau gleich sind.", "Teile den Zufluss durch p.", 0, "S = z : p.")], { decimal: true, unit: ctx.unit }))],
      `In $${nTex(p)}\\cdot S = ${nTex(z)}$: Wie löst du nach S auf?`, `$S=${nTex(Sv)}\\,${u}$`,
      [wl("Umstellen", "Nach S auflösen.", `S=\\frac{${nTex(z)}\\,\\frac{${u}}{${tt}}}{${nTex(p)}\\,\\frac{1}{${tt}}}`), wl("Ergebnis", "Die Zeiteinheiten kürzen sich.", `S=${nTex(Sv)}\\,${u}`)]);
    return { context: `l1-${ctx.key}`, intro, steps: [s1, s2] };
  }
  if (level === 2) {
    const ok = coin(rng);
    const k = ok ? p : rnd(p + pick(rng, [-0.01, 0.01, 0.02, -0.02]), 4);
    if (k <= 0 || k === p === !ok) return zuflussTask(level, rng);
    const mt = `m(t)=${nTex(Sv)}-${nTex(Sv)}e^{-${nTex(k)}t}`;
    const dEx = rnd(Sv * k, 4);
    const d1 = `${nIn(dEx)}e^(-${nIn(k)}t)`;
    const intro2 = [...intro, text("Für die Menge m(t) gilt:"), mathOf(`m'(t)=${nTex(z)}-${nTex(p)}\\cdot m(t)`), text("Es wird die Funktion"), mathOf(mt), text("vorgeschlagen. Prüfe, ob sie die Gleichung erfüllt.")];
    const s1 = withRetry(S("Bilde die Ableitung m′.", [text("m′(t) = ", T(d1, kV(["t"]), [tm(`-${d1}`, "Beim Ableiten von −S · e^(−kt) heben sich die Minuszeichen auf.", "−S · (−k) = + S·k.", "Multipliziere die Vorzeichen: −S und die innere Ableitung −k.", "Vorzeichen.", { tag: "Vorzeichen", code: "begr.ableitung-vorzeichen" }), tm(`${nIn(Sv)}e^(-${nIn(k)}t)`, "Der Faktor k aus der Hochzahl fehlt.", "Die innere Ableitung von −kt ist −k.", "Kettenregel: Ableitung der Hochzahl mal e hoch (−kt).", "Faktor k fehlt.", { tag: "innere Ableitung fehlt", code: "kette.innere" })]))],
      `In $${mt}$: Welcher Faktor kommt beim Ableiten aus dem Exponenten nach vorn?`, `$m'(t)=${nTex(dEx)}e^{-${nTex(k)}t}$`,
      [wl("Term", "Der konstante Summand fällt weg.", mt), wl("Kettenregel", "Ableitung der Hochzahl mal e hoch (…).", `m'(t)=${nTex(-Sv)}\\cdot(${nTex(-k)})\\cdot e^{-${nTex(k)}t}=${nTex(dEx)}e^{-${nTex(k)}t}`)]),
      `Multipliziere die Faktoren: $${nTex(-Sv)}$ mal $${nTex(-k)}$ ergibt $${nTex(dEx)}$. Jetzt fehlt noch der e-Faktor.`);
    const rhs = `${nIn(z)}e^(-${nIn(k)}t)`;
    const s2 = S("Berechne die rechte Seite z − p · m(t) und fasse zusammen.", [mathOf(`${nTex(z)}-${nTex(p)}\\cdot\\left(${nTex(Sv)}-${nTex(Sv)}e^{-${nTex(k)}t}\\right)`), text("z − p · m(t) = ", T(rhs, kV(["t"]), [tm(`${nIn(z)}-${nIn(z)}e^(-${nIn(k)}t)`, "Beim Ausmultiplizieren bleibt p · S = z übrig: Es hebt sich die Konstante weg.", "p · S ist gleich dem Zufluss z, also fällt z − z weg.", "Multipliziere p mit der Klammer: p · S ist z.", "z − z = 0.", { tag: "nicht zusammengefasst", code: "begr.zusammenfassen" })]))],
      `In $${nTex(z)} - ${nTex(p)}\\cdot\\left(${nTex(Sv)} - ${nTex(Sv)}e^{-${nTex(k)}t}\\right)$: Was bleibt nach dem Ausmultiplizieren übrig?`, `$z-p\\cdot m(t)=${nTex(z)}e^{-${nTex(k)}t}$`,
      [wl("Ausmultiplizieren", "p mal die Klammer.", `${nTex(z)}-${nTex(p * Sv)}+${nTex(p * Sv)}e^{-${nTex(k)}t}`), wl("Zusammenfassen", "z − p·S = 0.", `${nTex(z)}e^{-${nTex(k)}t}`)]);
    const good = Math.abs(dEx - z) < 1e-9;
    const s3 = S("Erfüllt m die Gleichung m′ = z − p · m?", [chc(rng, ["Ja, m erfüllt die Gleichung.", "Nein, m erfüllt die Gleichung nicht."], good ? 0 : 1, { [good ? 1 : 0]: { message: good ? "Beide Seiten stimmen überein." : "Die Vorfaktoren der beiden Seiten sind verschieden.", why: "Gleich sind m′ und z − p·m nur, wenn die Faktoren vor e^(−kt) übereinstimmen.", next: "Vergleiche die beiden Faktoren aus den ersten Schritten.", short: "Faktoren vergleichen." } }, { keep: true })],
      `In $m'(t)$ und $${nTex(z)} - ${nTex(p)}\\cdot m(t)$: Welcher Faktor steht in beiden vor $e^{-${nTex(k)}t}$?`, good ? "Ja: beide Seiten sind gleich." : "Nein: Die Vorfaktoren sind verschieden.",
      [wl("Vergleich", "Beide Seiten haben die Form Faktor mal e^(−kt).", `${nTex(dEx)}e^{-${nTex(k)}t}\\ ${good ? "=" : "\\ne"}\\ ${nTex(z)}e^{-${nTex(k)}t}`), wl("Ergebnis", good ? "m erfüllt die Gleichung." : "m erfüllt die Gleichung nicht: k und p müssen übereinstimmen.")]);
    return { context: `l2-${ctx.key}-${good ? "ja" : "nein"}`, intro: intro2, steps: [s1, s2, s3] };
  }
  const r = pick(rng, [2, 3, 4, 5, 10]);
  const Tg = Sv * (r - 1) / r;
  if (!Number.isInteger(rnd(Tg, 6))) return zuflussTask(level, rng);
  const tVal = Math.log(r) / p;
  ensure(near(Sv - Sv * Math.exp(-p * tVal), Tg, 1e-9), "Zielzeit Zufluss");
  const intro3 = [...intro, text("Zu Beginn ist nichts vorhanden: m(0) = 0."), mathOf(`m(t)=S-S\\cdot e^{-${nTex(p)}t}`), text(`Wann sind ${fmt(Tg)} ${ctx.unit} erreicht?`)];
  const s1 = S("Bestimme die Schranke S.", [mathOf(`${nTex(p)}\\cdot S=${nTex(z)}`), text("S = ", nn(Sv, [mis(z * p, "Teile durch p.", "Aus p · S = z folgt S = z : p.", "Teile den Zufluss durch p.", 0, "S = z : p.")], { decimal: true, unit: ctx.unit }))],
    `In $${nTex(p)}\\cdot S = ${nTex(z)}$ steht S mit dem Faktor $${nTex(p)}$. Was musst du tun, damit S allein steht?`, `$S=${nTex(Sv)}\\,${u}$`, [wl("Gleichgewicht", "Der Abbau ist so groß wie der Zufluss.", `${nTex(p)}\\,\\tfrac{1}{${tt}}\\cdot S=${nTex(z)}\\,\\tfrac{${u}}{${tt}}`), wl("Schranke", "Nach S auflösen.", `S=${nTex(Sv)}\\,${u}`)]);
  const tEx = `${nIn(1 / p)}ln(${r})`;
  const s2 = withRetry(S("Löse m(t) = Zielwert nach t. Gib die Zeit exakt an.", [mathOf(`${nTex(Tg)}=${nTex(Sv)}-${nTex(Sv)}e^{-${nTex(p)}t}`), text("t = ", T(tEx, kC(["t"]), [tm(`ln(${r})`, "Noch durch p teilen.", "Aus −pt = ln(1/r) folgt t = ln(r)/p.", "Teile durch p.", "Durch p teilen.", { tag: "nicht durch p geteilt", code: "begr.t-nicht-geteilt" }), tm(`-${tEx}`, "Die Zeit ist positiv: Prüfe das Vorzeichen.", "ln(1/r) = −ln(r); das Minus kürzt sich.", "Wende ln an und kürze die Minuszeichen.", "t ist positiv.", { tag: "Vorzeichen", code: "begr.t-vorzeichen" })]))],
    `In $${nTex(Tg)} = ${nTex(Sv)} - ${nTex(Sv)}e^{-${nTex(p)}t}$: Wie holst du t aus der Hochzahl?`, `$t=\\frac{\\ln(${r})}{${nTex(p)}}$`,
    [wl("Isolieren", `Restbestand ${unitTx(ctx, Sv - Tg)} durch S teilen.`, `e^{-${nTex(p)}\\,\\frac{1}{${tt}}\\cdot t}=\\frac{${nTex(Sv - Tg)}\\,${u}}{${nTex(Sv)}\\,${u}}=\\frac{1}{${r}}`), wl("Auflösen", "ln anwenden und durch p teilen.", `t=\\frac{\\ln(${r})}{${nTex(p)}}\\,${tt}`)]),
    `Teile $${nTex(Sv - Tg)}$ durch $${nTex(Sv)}$: Das ergibt 1/${r}. Nach dem Logarithmieren steht $-${nTex(p)}t=\\ln\\left(\\frac{1}{${r}}\\right)$.`);
  const s3 = S("Berechne t.", [text("t ≈ ", nnR(tVal, 1, [mis(Math.log(r), "Noch durch p teilen.", "Der Logarithmus allein ist noch nicht die Zeit.", "Teile durch p.", 0, "Durch p teilen.")], { decimal: true, unit: ctx.t }))],
    `Für ${fmt(Tg)} ${ctx.unit}: Tippe den exakten Wert aus dem vorigen Schritt ein und runde auf 1 Stelle.`, `$t\\approx ${nTex(rnd(tVal, 1))}\\,${tt}$`,
    [wl("Exakter Wert", "Aus dem vorigen Schritt:", `t=\\frac{\\ln(${r})}{${nTex(p)}}\\,${tt}`), wl("Näherung", `Gerundet auf eine Nachkommastelle in ${ctx.tLong}.`, `t\\approx ${nTex(rnd(tVal, 1))}\\,${tt}`)]);
  return { context: `l3-${ctx.key}`, intro: intro3, steps: [s1, s2, s3] };
}
const unitTx = (ctx: ZCtx, v: number) => `${fmt(v)} ${ctx.unit}`;
begr2Blocks.push(blk("begrw-zufluss-abbau", (level, rng) => zuflussTask(level, rng)));

// ===========================================================================
// 7. begrw-aussagen-pruefen [eA]

interface Stmt { t: string; ok: boolean; reason: string }

const REASON_POS = (fn: string) => `Anfangswert und Schranke sind positiv, und ${fn} bleibt auf dem Weg dazwischen stets positiv.`;
const REASON_SPEED = () => "Die Geschwindigkeit ist proportional zum Abstand von der Schranke; der ist zu Beginn am größten.";
const REASON_NEVER = () => "Dafür müsste $e^{-kt}$ den Wert 0 annehmen, und genau das tut eine Potenz von e niemals.";
const REASON_SIGN = (fn: string) => `$${fn}'(t)=k\\cdot c\\cdot e^{-kt}$ hat das Vorzeichen von $c$, weil $k$ und $e^{-kt}$ positiv sind.`;
const REASON_BELOW = () => "Die Differenz $S-f(t)=c\\cdot e^{-kt}$ hat immer das Vorzeichen von $c$: Der Graph liegt stets auf derselben Seite von $S$.";
const REASON_ASYM = (fn: string) => `Für große $t$ geht $e^{-kt}$ gegen 0, deshalb nähert sich ${fn} der Schranke immer weiter an.`;

function modelStatements(rng: Rng, fn: string, S0: number, c: number, k: number, lvl: number, unit: string, tu: string): Stmt[] {
  const up = c > 0;
  const f0 = S0 - c;
  const out: Stmt[] = [];
  out.push({ t: `${fn} ist für alle t ≥ 0 positiv.`, ok: f0 > 0 && S0 > 0, reason: REASON_POS(fn) });
  const verb = pick(rng, ["wächst", "fällt"]);
  const okSpeed = (verb === "wächst") === up;
  out.push({ t: `${fn} ${verb} zu Beginn am stärksten.`, ok: okSpeed, reason: okSpeed ? REASON_SPEED() : `Der Anfangswert ${fn}(0) = ${fmt(f0)} liegt ${up ? "unter" : "über"} der Schranke ${fmt(S0)}: ${fn} ${up ? "wächst" : "fällt"}, es ${up ? "fällt" : "wächst"} nicht.` });
  out.push({ t: `${fn} erreicht irgendwann den Wert ${fmt(S0)}.`, ok: false, reason: REASON_NEVER() });
  const sg = pick(rng, ["positiv", "negativ"]);
  out.push({ t: `${fn}′ ist für alle t ≥ 0 ${sg}.`, ok: (sg === "positiv") === up, reason: REASON_SIGN(fn) });
  const op = pick(rng, ["<", ">"]);
  out.push({ t: `Für alle t gilt ${fn}(t) ${op} ${fmt(S0)}.`, ok: (op === "<") === up, reason: REASON_BELOW() });
  out.push({ t: `Der Graph hat die Asymptote y = ${fmt(S0)}.`, ok: true, reason: REASON_ASYM(fn) });
  if (lvl >= 2) {
    const x0 = rnd(2 / k, 4);
    const th = S0 - c / 8;
    const opN = pick(rng, ["<", ">"]);
    out.push({ t: `Nach ${fmt(x0)} ${tu} gilt ${fn}(${fmt(x0)}) ${opN} ${fmt(th)} ${unit}.`, ok: (opN === "<") === up, reason: `$e^{2}<8$, also $e^{-2}>\\frac{1}{8}$: Dann liegt ${fn}(${fmt(x0)}) ${up ? "unter" : "über"} ${fmt(th)}.` });
  }
  return out;
}

function aussagenTask(level: number, rng: Rng) {
  const ctxs = [{ fn: "T", S: [18, 20, 22, 24], unit: "°C", tu: "min", lead: "Ein Getränk nähert sich der Raumtemperatur" }, { fn: "h", S: [40, 60, 80, 100, 150], unit: "cm", tu: "h", lead: "Der Wasserstand in einem Becken nähert sich einer Grenze" }, { fn: "N", S: [5, 8, 10, 12], unit: "Tausend", tu: "Jahren", lead: "Ein Fischbestand nähert sich einer Grenze" }];
  const cx = pick(rng, ctxs);
  const S0 = pick(rng, cx.S);
  const up = coin(rng, 0.7);
  const cMag = level === 1 ? pick(rng, [4, 5, 6, 8]) : pick(rng, [8, 16, 24, 40]);
  if (cMag >= S0 && up) return aussagenTask(level, rng);
  const c = up ? cMag : -cMag;
  const k = pick(rng, [0.1, 0.2, 0.25, 0.5]);
  const f = `${cx.fn}(t)=${S0}${c > 0 ? "-" : "+"}${Math.abs(c)}e^{-${nTex(k)}t}`;
  let bank: Stmt[];
  let table: Content | null = null;
  let tv: number[] = [];
  if (level < 3) bank = modelStatements(rng, cx.fn, S0, c, k, level, cx.unit, cx.tu);
  else {
    const vals = [0, 1, 2, 3].map((i) => rnd(S0 - c * Math.exp(-k * i * 2), 2));
    tv = vals;
    table = { t: "table", head: [["t"], [`${cx.fn}(t)`]], rows: [0, 2, 4, 6].map((tv, i) => [[String(tv)], [fmt(vals[i])]]) } as Content;
    bank = [
      { t: "Der Bestand verdoppelt sich in jeweils gleichen Zeitabständen.", ok: false, reason: "Verdoppeln würde exponentielles Wachstum bedeuten; hier nähert sich der Bestand einer Grenze." },
      { t: `Der ${up ? "Zuwachs" : "Rückgang"} pro Zeiteinheit nimmt ab.`, ok: true, reason: `Je näher der Wert an der Schranke liegt, desto kleiner ist der Abstand und damit die Änderungsrate (hier: ${up ? "der Zuwachs" : "der Rückgang"}).` },
      { t: "Der Abstand zur Schranke nimmt in gleichen Zeitspannen mit demselben Faktor ab.", ok: true, reason: "Der Restbestand ist $c\\cdot e^{-kt}$: Er wird je Zeitspanne mit gleichem Faktor kleiner." },
      { t: "In gleich langen Zeitspannen ändert sich der Wert um denselben Betrag.", ok: false, reason: "Das wäre lineares Wachstum mit gleichen Änderungen; hier werden die Änderungen bald kleiner." },
      { t: `Die Werte ${up ? "übersteigen" : "unterschreiten"} irgendwann ${fmt(S0)}.`, ok: false, reason: REASON_NEVER() },
    ];
  }
  const trues = bank.filter((b) => b.ok), falses = bank.filter((b) => !b.ok);
  const never = REASON_NEVER(), below = REASON_BELOW();
  const valid = (c: Stmt[]) => {
    if (c.length !== 4 || new Set(c.map((b) => b.reason)).size !== 4) return false;
    const nt = c.filter((b) => b.ok).length;
    if (nt < 1 || nt > 3) return false;
    if (c.some((b) => b.reason === below) && c.some((b) => b.reason === never)) return false;
    // falsche Richtungsvariante nie zusammen mit der Vorzeichen-Aussage über f′ (beide Begründungen würden tragen)
    if (c.some((b) => b.reason.startsWith("Der Anfangswert")) && c.some((b) => b.t.includes("′ ist für alle"))) return false;
    return true;
  };
  let nTrue = Math.min(trues.length, pick(rng, [1, 2, 2, 3]));
  let chosen: Stmt[] = [];
  for (let tries = 0; tries < 200; tries++) {
    const cand = shuffle(rng, [...shuffle(rng, trues).slice(0, nTrue), ...shuffle(rng, falses).slice(0, 4 - nTrue)]).slice(0, 4);
    if (valid(cand)) { chosen = cand; break; }
    if (tries % 20 === 19) nTrue = Math.min(trues.length, pick(rng, [1, 2, 3]));
  }
  if (chosen.length !== 4) return aussagenTask(level, rng);
  const right = chosen.map((b, i) => (b.ok ? i : -1)).filter((i) => i >= 0);
  const msgFor = (b: Stmt) => ({ message: b.ok ? "Prüfe auch die Aussagen, die du nicht angekreuzt hast." : "Eine angekreuzte Aussage stimmt nicht.", why: b.reason, next: "Prüfe jede Aussage mit dem Anfangswert, der Schranke und dem Verlauf.", short: b.reason });
  const mc = chc(rng, chosen.map((b) => b.t), right, Object.fromEntries(chosen.map((b, i) => [i, msgFor(b)])), { multiple: true, keep: true, missing: Object.fromEntries(chosen.map((b, i) => [i, msgFor(b)])) });
  const intro = [text(`${cx.lead} (t in ${cx.tu}, ${cx.fn} in ${cx.unit}):`), mathOf(f), ...(table ? [table] : [])];
  const s1 = S("Welche Aussagen sind wahr?", [mc], level === 3 ? `Vergleiche in der Tabelle die Änderung von t = 0 bis t = 2 mit der von t = 2 bis t = 4. Prüfe auch, ob ein Wert die Schranke ${fmt(S0)} erreicht.` : `Setze für jede Aussage den Startwert ${cx.fn}(0) und die Schranke ${fmt(S0)} ein: Welche Aussagen passen zum Verlauf?`, `Wahr: ${right.map((i) => `„${chosen[i].t}“`).join("; ")}`,
    chosen.map((b, i) => wl(`Aussage ${i + 1}`, `${b.ok ? "wahr" : "falsch"}: ${b.reason}`)));
  if (level === 3) s1.hintRetry = `Rechne ${fmt(tv[1])} − ${fmt(tv[0])} und ${fmt(tv[2])} − ${fmt(tv[1])}: Sind die beiden Änderungen gleich groß? Teile auch ${fmt(tv[1])} : ${fmt(tv[0])} und ${fmt(tv[2])} : ${fmt(tv[1])}.`;
  const target = pick(rng, chosen);
  const reasonOpts = chosen.map((b) => b.reason);
  const mc2 = chc(rng, reasonOpts, chosen.indexOf(target), Object.fromEntries(reasonOpts.map((_, i) => [i, { message: "Diese Begründung gehört zu einer anderen Aussage.", why: "Die Begründung muss genau zur Aussage passen.", next: "Lies die Aussage noch einmal und prüfe, welche Eigenschaft sie behauptet.", short: "Begründung gehört zu einer anderen Aussage." }])));
  const s2 = S(`Welche Begründung gehört zur Aussage „${target.t}“?`, [mc2], `In $${f}$: Welche Eigenschaft behauptet die Aussage „${target.t}“?`, target.reason,
    [wl("Aussage", target.t), wl("Begründung", target.reason)]);
  return { context: `l${level}-${up ? "auf" : "ab"}-${nTrue}`, intro, steps: [s1, s2] };
}
begr2Blocks.push(blk("begrw-aussagen-pruefen", (level, rng) => aussagenTask(level, rng)));
