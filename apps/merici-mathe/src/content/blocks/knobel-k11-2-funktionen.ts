// Klasse 11 · Kapitel 2 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Funktionen.
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Termlücken (Scheitelform), Zahlenlücken mit Bedingung (accept, distinct),
// Zuordnen und Auswahl mit Rückmeldung je falscher Option, Punkte setzen im Koordinatensystem.

import type { BlockDef, Level, Mistake, NumberGap, Pt, Rng, TermGap } from "../types";
import { block, type Draft, fmt, line, mr, num, pick, randInt, retry, S, text, wl } from "./util-knobel-k11";
import { coord, type Win } from "./util-k8-k4";
import { vertexIn, vertexTex } from "./util-knobel-k11-funktionen";
import { symmetrieSteps } from "./util-knobel-k11-symmetrie";
import { umkehrSteps } from "./util-knobel-k11-umkehr";

const nz = (rng: Rng, lo: number, hi: number): number => retry(() => { const v = randInt(rng, lo, hi); return v === 0 ? null : v; });
const W6: Win = { xMin: -6, xMax: 6, yMin: -6, yMax: 6 };
const sq = (v: number) => v * v;
/** Zahl mit echtem Minus als Text */
const t = (v: number) => fmt(v);

// ===========================================================================
// knobel-k11-scheitel: Welche Gleichung hat der Graph?

interface TermMistake { term: string; message: string; row: number }

function scheitelMistakes(a: number, d: number, e: number, probe: Pt, check: string): TermMistake[] {
  const cands: { a: number; d: number; e: number; message: string; row: number }[] = [
    { a, d: -d, e, message: `Dein Term hat seinen Scheitel bei x = ${t(-d)}. ${check}`, row: 0 },
    { a, d, e: -e, message: `Dein Term hat seinen Scheitel auf der Höhe y = ${t(-e)}. ${check}`, row: 0 },
    { a: -a, d, e, message: `Dein Term ist nach ${a > 0 ? "unten" : "oben"} geöffnet. ${check}`, row: 1 },
    { a: Math.sign(a), d, e, message: `Dein Term liefert bei x = ${t(probe[0])} die Höhe ${t(Math.sign(a) * sq(probe[0] - d) + e)}, der Punkt liegt aber auf der Höhe ${t(probe[1])}.`, row: 1 },
    { a: 1 / a, d, e, message: `Dein Term liefert bei x = ${t(probe[0])} die Höhe ${t(sq(probe[0] - d) / a + e)}, der Punkt liegt aber auf der Höhe ${t(probe[1])}.`, row: 1 },
  ];
  const out: TermMistake[] = [];
  const same = (p: { a: number; d: number; e: number }, q: { a: number; d: number; e: number }) =>
    [-3, -1, 0.5, 2, 4].every((x) => Math.abs(p.a * sq(x - p.d) + p.e - (q.a * sq(x - q.d) + q.e)) < 1e-9);
  const seen: { a: number; d: number; e: number }[] = [{ a, d, e }];
  for (const c of cands) {
    if (!Number.isFinite(c.a) || ![1, 2, 3, 0.5, -0.5, -1, -2, -3].includes(Math.round(c.a * 2) / 2) || Math.abs(c.a * 2 - Math.round(c.a * 2)) > 1e-9) continue;
    if (seen.some((s) => same(s, c))) continue;
    seen.push(c);
    out.push({ term: vertexIn(c.a, c.d, c.e), message: c.message, row: c.row });
  }
  return out;
}

function scheitel(level: Level, rng: Rng): Draft {
  const A3 = [-2, -1, -0.5, 0.5, 1, 2];
  if (level === 3) {
    const p = retry(() => {
      const a = pick(rng, A3);
      const d = nz(rng, -3, 3), e = nz(rng, -4, 4);
      const k = pick(rng, [1, 2, 3]);
      const m = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
      if (sq(m) === sq(k)) return null;
      const y1 = e + a * sq(k), y2 = e + a * sq(m);
      if (!Number.isInteger(y1) || !Number.isInteger(y2)) return null;
      const pts: Pt[] = [[d - k, y1], [d + k, y1], [d + m, y2]];
      if (pts.some(([x, y]) => Math.abs(x) > 6 || Math.abs(y) > 6)) return null;
      return { a, d, e, k, m, pts, y1, y2 };
    });
    const { a, d, e, k, pts } = p;
    const [A, B, C] = pts;
    const mis = scheitelMistakes(a, d, e, C, "Setze die Koordinaten der drei Punkte in deinen Term ein.");
    const figure = coord(W6, { points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }] });
    const symmetry = S("Wo liegt die Symmetrieachse der Parabel?",
      [text(`Die Parabel geht durch die drei Punkte A, B und C.`), figure,
        line("Die Achse ist die Gerade x = ", num(d, { width: 3, mistakes: [mr(2 * d, "Das ist die Summe der beiden x-Werte. Die Mitte ist halb so weit.", 0), mr(k, "Das ist der Abstand von A zur Mitte, nicht die Stelle der Mitte.", 0)].filter((x) => x.value !== d) }))],
      "Zwei Punkte auf gleicher Höhe liegen spiegelbildlich zur Achse. Wo liegt die Mitte zwischen ihren x-Werten?",
      `Die x-Werte von A und B sind ${t(A[0])} und ${t(B[0])}. Addiere sie und überlege, was für die Mitte noch fehlt.`,
      [wl("Mitte bestimmen", `A und B haben dieselbe Höhe, also liegen sie spiegelbildlich zur Symmetrieachse. Die Achse geht durch die Mitte ihrer x-Werte.`, undefined, [`(${t(A[0])} + ${t(B[0])}) : 2 = ${t(d)}`]),
        wl("Scheitel", `Der Scheitel liegt auf der Achse, also gilt d = ${t(d)}.`)]);
    const form = S("Bestimme die Gleichung der Parabel in Scheitelform.",
      [text(`Die Parabel geht durch A(${t(A[0])} | ${t(A[1])}), B(${t(B[0])} | ${t(B[1])}) und C(${t(C[0])} | ${t(C[1])}). Ihre Symmetrieachse ist die Gerade x = ${t(d)}.`),
        line("f(x) = ", termGap(vertexIn(a, d, e), mis))],
      "Die Scheitelform ist a(x − d)² + e, und d kennst du schon. Setze die Koordinaten von A ein.",
      `Setze für x die Zahl ${t(A[0])} und für f(x) die Zahl ${t(A[1])} ein. Mit den Koordinaten von C bekommst du eine zweite Gleichung.`,
      [wl("Ansatz", `Mit d = ${t(d)} lautet der Ansatz f(x) = a(x ${d > 0 ? "−" : "+"} ${t(Math.abs(d))})² + e.`, vertexTex(undefined, d)),
        wl("Zwei Gleichungen", `A und C liegen auf der Parabel. Ihre Koordinaten ergeben zwei Gleichungen für a und e.`, undefined, [`${t(A[1])} = a · ${t(sq(A[0] - d))} + e`, `${t(C[1])} = a · ${t(sq(C[0] - d))} + e`]),
        wl("a und e", `Wenn du die beiden Gleichungen voneinander abziehst, fällt e weg. Daraus folgt a, danach e.`, undefined, [`${t(C[1] - A[1])} = a · ${t(sq(C[0] - d) - sq(A[0] - d))}`, `a = ${t(a)}, e = ${t(e)}`]),
        wl("Gleichung", `Einsetzen in die Scheitelform ergibt die Gleichung.`, vertexTex(a, d, e))]);
    return { steps: [symmetry, form] };
  }
  return tor(level, rng);
}

/** Stufe 1 und 2: Parabel mit gegebenem Scheitel durch ein Tor (zwei Punkte übereinander) schicken, a gesucht */
function tor(level: Level, rng: Rng): Draft {
  const W10: Win = { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };
  const p = retry(() => {
    const sgn = pick(rng, [-1, 1]);
    const d = nz(rng, -3, 3), e = randInt(rng, -2, 2);
    type Gate = { k: number; x: number; lo: number; hi: number };
    const gates: Gate[] = [];
    let L: number, H: number;
    if (level === 1) {
      const k = pick(rng, [1, 2]);
      L = k === 1 ? pick(rng, [1, 2]) : pick(rng, [0.5, 0.75]);
      H = L + (k === 1 ? pick(rng, [2, 3]) : pick(rng, [0.5, 0.75, 1]));
      gates.push({ k, x: d + pick(rng, [-1, 1]) * k, lo: L, hi: H });
    } else {
      L = 1; H = pick(rng, [1.5, 1.75, 2]);
      const s1 = pick(rng, [-1, 1]);
      gates.push({ k: 1, x: d + s1, lo: L, hi: Math.ceil(H) + 1 });
      gates.push({ k: 2, x: d - s1 * 2, lo: 0.25, hi: H });
    }
    const ys = gates.map((g) => [e + sgn * g.lo * g.k * g.k, e + sgn * g.hi * g.k * g.k]);
    if (ys.some((pair) => pair.some((y) => !Number.isInteger(y) || Math.abs(y) > 9))) return null;
    return { sgn, d, e, gates, ys, L, H };
  });
  const { sgn, d, e, gates, ys, L, H } = p;
  const names = ["A", "B", "C", "D"];
  const pts = gates.flatMap((g, i) => ys[i].map((y, j) => ({ at: [g.x, y] as Pt, label: names[2 * i + j] })));
  const figure = coord(W10, { points: [{ at: [d, e], label: "S" }, ...pts] });
  const cond = sgn > 0 ? `${L} < x and x < ${H}` : `${-H} < x and x < ${-L}`;
  const ex = [L + (H - L) * 0.4, L + (H - L) * 0.7].map((v) => sgn * Math.round(v * 100) / 100);
  const msg = "Mit diesem a läuft der Graph nicht zwischen den Punkten hindurch. Setze die x-Koordinate eines Punktes in f(x) ein.";
  const gap = (v: number): NumberGap => num(v, { width: 5, accept: cond, distinct: "a", acceptMessage: msg });
  const gateTxt = gates.length === 1
    ? "Der Graph soll zwischen A und B hindurchlaufen, ohne die Punkte zu berühren."
    : "Der Graph soll zwischen A und B und zwischen C und D hindurchlaufen, ohne die Punkte zu berühren.";
  const eTeil = e === 0 ? "" : ` ${e < 0 ? "−" : "+"} ${Math.abs(e)}`;
  const gleichung = (tex: string) => text(`Die Parabel hat die Gleichung $${tex}$ und den Scheitel S(${t(d)} | ${t(e)}). ${gateTxt}`);
  const tex = vertexTex(undefined, d, e);
  const worked = gates.map((g, i) =>
    wl(gates.length === 1 ? "Höhe beim Tor" : `Höhe beim Tor ${i + 1}`, `Das Tor liegt ${g.k} ${g.k === 1 ? "Einheit" : "Einheiten"} neben dem Scheitel. Dort hat f die Höhe a · ${g.k * g.k}${eTeil}, und die muss zwischen ${t(Math.min(...ys[i]))} und ${t(Math.max(...ys[i]))} liegen.`, undefined,
      [`${t(Math.min(...ys[i]))} < a · ${g.k * g.k}${eTeil} < ${t(Math.max(...ys[i]))}`]));
  worked.push(wl("Bedingung für a", gates.length === 1 ? "Aufgelöst ergibt sich ein Bereich für a. Jede Zahl darin passt." : "Beide Bedingungen zusammen ergeben einen Bereich für a. Jede Zahl darin passt.", undefined, [sgn > 0 ? `${t(L)} < a < ${t(H)}` : `${t(-H)} < a < ${t(-L)}`, `zum Beispiel a = ${t(ex[0])} und a = ${t(ex[1])}`]));
  return {
    steps: [S("Finde zwei verschiedene Werte für a, bei denen der Graph durch das Tor läuft.",
      [e === 0 ? { ...gleichung(tex), keyAs: [gleichung(`${tex} + 0`)] } : gleichung(tex), figure,
        text("a = ", gap(ex[0]), "  und  a = ", gap(ex[1]))],
      "Setze die x-Koordinate des Tors in f(x) = a(x − d)² + e ein. Was muss für den Funktionswert dort gelten?",
      "Der Funktionswert muss zwischen den y-Werten der beiden Punkte liegen. Was folgt daraus für a?",
      worked)],
  };
}

function termGap(answer: string, mistakes: TermMistake[]): TermGap {
  return { gap: "term", answer, form: "vertex", vars: ["x"], fraction: true, width: 14, mistakes: mistakes.map((m) => ({ ...m })) };
}

// ===========================================================================
// knobel-k11-beruehren: Berühren statt schneiden

const ZERO_COUNT = "Mit diesem Wert hat die Parabel nicht genau zwei Schnittpunkte mit der x-Achse.";

/** Zahlenlücke mit Bedingung (mehrere richtige Werte) */
const open = (answer: number, accept: string, group: string | undefined, message: string, mistakes: Mistake[] = []): NumberGap =>
  num(answer, { width: 4, accept, ...(group ? { distinct: group } : {}), acceptMessage: message, mistakes });

function beruehren(level: Level, rng: Rng): Draft {
  const name = pick(rng, ["f", "g", "h"]);
  if (level === 1) {
    const p = pick(rng, [2, 3, 4, 5, 6]);
    const sign = pick(rng, [-1, 1]);
    const par = pick(rng, ["c", "t", "m"]);
    const vertexY = (c: number) => c - sq(p);
    const form = `${name}(x) = x² ${sign < 0 ? "−" : "+"} ${2 * p}x + ${par}`;
    const head = text(`Gegeben ist die Parabel $${name}(x) = x^2 ${sign < 0 ? "-" : "+"} ${2 * p}x + ${par}$. Der Wert von ${par} ist noch frei.`);
    const wrongBecause = (c: number) => `Mit ${par} = ${t(c)} liegt der Scheitel auf der Höhe y = ${t(vertexY(c))}. Für einen einzigen Berührpunkt muss er genau auf der x-Achse liegen.`;
    const rows = (extra: ReturnType<typeof wl>[]) => [
      wl("Scheitelform", `Mit der quadratischen Ergänzung wird aus ${form} die Scheitelform. Die Höhe des Scheitels hängt von ${par} ab.`, undefined,
        [`x² ${sign < 0 ? "−" : "+"} ${2 * p}x + ${par} = (x ${sign < 0 ? "−" : "+"} ${p})² + (${par} − ${sq(p)})`, `Scheitel: S(${t(-sign * p)} | ${par} − ${sq(p)})`]),
      ...extra,
    ];
    const touch = S(`Für welchen Wert von ${par} berührt die Parabel die x-Achse in genau einem Punkt?`,
      [head, line(`${par} = `, num(sq(p), { width: 3, mistakes: [mr(p, wrongBecause(p), 0), mr(2 * p, wrongBecause(2 * p), 0)] }))],
      "Berührt die Parabel die x-Achse nur einmal, liegt ein bestimmter Punkt von ihr genau auf der Achse. Welcher?",
      `Schreibe die Parabel in Scheitelform und bestimme die Höhe des Scheitels mit ${par}. Diese Höhe muss null sein.`,
      rows([wl("Berühren", `Eine Parabel berührt die x-Achse genau dann, wenn ihr Scheitel auf der Achse liegt. Dann muss die Scheitelhöhe ${par} − ${sq(p)} null sein.`, undefined, [`${par} − ${sq(p)} = 0`, `${par} = ${sq(p)}`])]));
    const two = S(`Nenne zwei verschiedene positive Werte für ${par}, bei denen die Parabel die x-Achse in zwei Punkten schneidet.`,
      [head, text(`${par} = `, open(sq(p) - 1, `0 < x and x < ${sq(p)}`, par, ZERO_COUNT), `  und  ${par} = `, open(sq(p) - 3, `0 < x and x < ${sq(p)}`, par, ZERO_COUNT))],
      "Die Parabel ist nach oben geöffnet. Wo muss ihr Scheitel liegen, damit sie die x-Achse zweimal schneidet?",
      `Die Scheitelhöhe ist ${par} − ${sq(p)} und muss für zwei Schnittpunkte unter der Achse liegen. Was heißt das für ${par}?`,
      rows([wl("Zwei Schnittpunkte", `Die Parabel ist nach oben geöffnet. Liegt der Scheitel unter der x-Achse, schneidet sie die Achse zweimal: ${par} − ${sq(p)} < 0.`, undefined, [`${par} < ${sq(p)}, und positiv soll ${par} auch sein`, `zum Beispiel ${par} = ${sq(p) - 1} oder ${par} = ${sq(p) - 3}`])]));
    const none = S(`Nenne einen Wert für ${par}, bei dem die Parabel die x-Achse gar nicht trifft.`,
      [head, line(`${par} = `, open(sq(p) + 2, `x > ${sq(p)}`, undefined, "Mit diesem Wert trifft die Parabel die x-Achse noch."))],
      "Wo muss der Scheitel einer nach oben geöffneten Parabel liegen, wenn sie die x-Achse nie trifft?",
      `Die Scheitelhöhe ist ${par} − ${sq(p)} und muss über der Achse liegen. Was heißt das für ${par}?`,
      rows([wl("Kein Schnittpunkt", `Liegt der Scheitel über der x-Achse und ist die Parabel nach oben geöffnet, trifft sie die Achse nie: ${par} − ${sq(p)} > 0.`, undefined, [`${par} > ${sq(p)}`, `zum Beispiel ${par} = ${sq(p) + 2}`])]));
    return { steps: [touch, two, none] };
  }
  if (level === 2) {
    const combos: { a0: number; c: number }[] = [];
    for (let c = 1; c <= 12; c++) for (let a0 = 1; a0 <= 6; a0++) { const s = Math.round(Math.sqrt(a0 * c)); if (s * s === a0 * c && !(a0 === 1 && c === 1)) combos.push({ a0, c }); }
    const { a0, c } = pick(rng, combos);
    const sign = pick(rng, [-1, 1]);
    const half = sign * Math.round(Math.sqrt(a0 * c));
    const b = 2 * half;
    const P = sq(half);
    const head = text(`Gegeben ist $${name}(x) = a x^2 ${b < 0 ? "-" : "+"} ${Math.abs(b)}x + ${c}$. Der Wert von a ist noch frei.`);
    const because = (a: number) => `Mit a = ${t(a)} wird D · a² gleich ${t(P - a * c)}. Prüfe, was das für die Zahl der Schnittpunkte bedeutet.`;
    const ca = c === 1 ? "a" : `${c}a`;
    const lines = [
      wl("Normalform", `Teile die Gleichung durch a. Dann ist p = b : a und q = c : a, und die Diskriminante ist D = (p : 2)² − q.`, undefined, [`p = ${t(b)} : a, q = ${c} : a`]),
      wl("D vereinfachen", `Multiplizierst du D mit a² (das ist positiv), ändert sich das Vorzeichen nicht. Es bleibt ein einfacher Ausdruck.`, undefined, [`D · a² = ${half < 0 ? `(${t(half)})` : t(half)}² − ${ca} = ${P} − ${ca}`]),
    ];
    const touch = S("Für welchen Wert von a berührt die Parabel die x-Achse in genau einem Punkt?",
      [head, line("a = ", num(a0, { width: 3, mistakes: [mr(Math.abs(half), because(Math.abs(half)), 1), mr(c, because(c), 1), mr(Math.abs(half) / 2, because(Math.abs(half) / 2), 1)].filter((m) => m.value !== a0) }))],
      "Berühren heißt eine Lösung, also D = 0. Teile die Gleichung zuerst durch a.",
      "Bestimme p und q nach dem Teilen durch a. Wann ist (p : 2)² − q gleich null?",
      [...lines, wl("Berühren", `Berührt die Parabel die Achse, ist D = 0, also auch D · a² = 0.`, undefined, [`${P} − ${ca} = 0`, `a = ${a0}`])]);
    const twoCond = `0 < x and x < ${a0}`;
    const ex2 = a0 === 1 ? [0.5, 0.25] : [a0 - 1, a0 - 0.5];
    const twoMsg = `${ZERO_COUNT} Oder der Wert ist nicht positiv.`;
    const two = S("Nenne zwei verschiedene positive Werte für a, bei denen die Parabel die x-Achse in zwei Punkten schneidet.",
      [head, text("a = ", open(ex2[0], twoCond, "a", twoMsg), "  und  a = ", open(ex2[1], twoCond, "a", twoMsg))],
      "Zwei Schnittpunkte bedeuten D > 0. Für welche positiven a trifft das zu?",
      `D · a² ist ${P} − ${ca}. Wann ist das größer als 0?`,
      [...lines, wl("Zwei Schnittpunkte", `Zwei Lösungen gibt es, wenn D größer als null ist. Das gilt für alle a unter ${a0}. Für negative a gilt es auch, und bei a = 0 ist es keine Parabel mehr. Gefragt sind positive Werte.`, undefined, [`${P} − ${ca} > 0`, `0 < a < ${a0}`, `zum Beispiel a = ${t(ex2[0])} oder a = ${t(ex2[1])}`])]);
    const none = S("Nenne einen Wert für a, bei dem die Parabel die x-Achse gar nicht trifft.",
      [head, line("a = ", open(a0 + 1, `x > ${a0}`, undefined, "Mit diesem Wert trifft die Parabel die x-Achse noch."))],
      "Keine Schnittpunkte bedeuten keine Lösung. Was muss dann für D gelten?",
      `D · a² ist ${P} − ${ca}. Wann ist das kleiner als null?`,
      [...lines, wl("Kein Schnittpunkt", `Keine Lösung gibt es, wenn D kleiner als null ist. Das gilt für alle a über ${a0}.`, undefined, [`${P} − ${ca} < 0`, `a > ${a0}`, `zum Beispiel a = ${a0 + 1}`])]);
    return { steps: [touch, two, none] };
  }
  // Stufe 3: Parameter im linearen Glied
  const combos: { a: number; c: number }[] = [];
  for (const a of [-3, -2, -1, 1, 2, 3, 4]) for (let n = 1; n <= 6; n++) if (!(Math.abs(a) === 1 && n === 1) && Math.abs(a * n * n) <= 50) combos.push({ a, c: a * n * n });
  const { a, c } = pick(rng, combos);
  const r = Math.round(Math.sqrt(a * c));
  const kInfo = 2 * r;
  const par = pick(rng, ["k", "m"]);
  const head = text(`Gegeben ist $${name}(x) = ${a === 1 ? "" : a === -1 ? "-" : a}x^2 + ${par}x ${c < 0 ? "-" : "+"} ${Math.abs(c)}$. Der Wert von ${par} ist noch frei.`);
  const because = (v: number) => `Mit ${par} = ${t(v)} wird D · a² gleich ${t(sq(v) / 4 - a * c)}. Berühren heißt D = 0.`;
  const lines = a === 1
    ? [wl("Diskriminante", `Die Gleichung hat schon die Normalform mit p = ${par} und q = ${c}. Die Diskriminante ist D = (p : 2)² − q.`, undefined, [`D = (${par} : 2)² − ${c}`])]
    : [
      wl("Normalform", `Teile die Gleichung durch a = ${t(a)}. Dann ist p = ${par} : ${t(a)} und q = ${t(c)} : ${t(a)}, und die Diskriminante ist D = (p : 2)² − q.`, undefined, [`p = ${par} : ${t(a)}, q = ${t(c / a)}`]),
      wl("D vereinfachen", `Multiplizierst du D mit a² (das ist positiv), ändert sich das Vorzeichen nicht. Es bleibt ein einfacher Ausdruck.`, undefined, [`D · a² = (${par} : 2)² − ${t(a * c)}`]),
    ];
  const touchCond = `x^2 = ${4 * a * c}`;
  const touchMsg = "Bei diesem Wert berührt die Parabel die x-Achse nicht.";
  const touch = S(`Nenne beide Werte von ${par}, bei denen die Parabel die x-Achse berührt.`,
    [head, text(`${par} = `, num(kInfo, { width: 3, accept: touchCond, distinct: par, acceptMessage: touchMsg, mistakes: [mr(r, because(r), 1), mr(c, because(c), 1)].filter((m) => Math.abs(m.value) !== kInfo) }), `  und  ${par} = `, num(-kInfo, { width: 3, accept: touchCond, distinct: par, acceptMessage: touchMsg }))],
    "Berühren heißt D = 0. Bringe die Gleichung zuerst auf die Normalform mit p und q.",
    `Setze p und q in D = (p : 2)² − q ein. Für welche ${par} ist D gleich 0?`,
    [...lines, wl("Berühren", `Berührt die Parabel die Achse, ist D · a² = 0. Das ergibt ${par}² = ${4 * a * c}, und diese Gleichung hat zwei Lösungen.`, undefined, [`(${par} : 2)² = ${t(a * c)}`, `${par} = ${kInfo} oder ${par} = ${t(-kInfo)}`])]);
  const noneCond = `x*x > 1 and x*x < ${sq(kInfo)}`;
  const noneMsg = "Bei diesem Wert schneidet oder berührt die Parabel die x-Achse, oder ihr Betrag ist kleiner als 2.";
  const none = S(`Nenne drei verschiedene ganze Zahlen für ${par}, bei denen es keinen Schnittpunkt gibt. Der Betrag von ${par} soll mindestens 2 sein.`,
    [head, text(`${par} = `, num(2, { width: 3, signed: true, decimal: false, accept: noneCond, distinct: `${par}2`, acceptMessage: noneMsg }),
      `,  ${par} = `, num(-2, { width: 3, signed: true, decimal: false, accept: noneCond, distinct: `${par}2`, acceptMessage: noneMsg }),
      `  und  ${par} = `, num(3, { width: 3, signed: true, decimal: false, accept: noneCond, distinct: `${par}2`, acceptMessage: noneMsg }))],
    "Keine Schnittpunkte heißen D < 0. Welchen Bereich für den Parameter ergibt das?",
    `Du kennst die beiden Werte mit D = 0. Zwischen ihnen und außerhalb davon hat D verschiedene Vorzeichen.`,
    [...lines, wl("Kein Schnittpunkt", `Ohne Schnittpunkt ist D · a² < 0, also ${par}² < ${4 * a * c}. Das gilt für alle ${par} zwischen ${t(-kInfo)} und ${kInfo}. Mit Betrag mindestens 2 bleiben die Werte von ${t(-kInfo + 1)} bis ${t(-2)} und von 2 bis ${kInfo - 1}.`, undefined, [`${t(-kInfo)} < ${par} < ${kInfo}`, `zum Beispiel ${par} = 2, ${par} = −2 und ${par} = 3`])]);
  const twoMsg = "Bei diesem Wert hat die Parabel nicht zwei Schnittpunkte, oder der Wert ist nicht positiv.";
  const two = S(`Nenne zwei verschiedene positive ganze Zahlen für ${par}, bei denen die Parabel die x-Achse zweimal schneidet.`,
    [head, text(`${par} = `, num(kInfo + 1, { width: 3, signed: false, decimal: false, accept: `x > ${kInfo}`, distinct: `${par}3`, acceptMessage: twoMsg }), `  und  ${par} = `, num(kInfo + 3, { width: 3, signed: false, decimal: false, accept: `x > ${kInfo}`, distinct: `${par}3`, acceptMessage: twoMsg }))],
    `Zwei Schnittpunkte heißen D > 0. Für welche Zahlen ist (${par} : 2)² größer als a · c?`,
    `Du kennst den positiven Wert mit D = 0. Größere positive Werte machen D · a² größer als null.`,
    [...lines, wl("Zwei Schnittpunkte", `Zwei Schnittpunkte gibt es, wenn D · a² > 0 ist, also ${par}² > ${4 * a * c}. Für positive ${par} heißt das ${par} > ${kInfo}.`, undefined, [`${par} > ${kInfo}`, `zum Beispiel ${par} = ${kInfo + 1} und ${par} = ${kInfo + 3}`])]);
  return { steps: [touch, none, two] };
}

// ===========================================================================

export const knobelK11FunktionenBlocks: BlockDef[] = [
  block("knobel-k11-scheitel", scheitel),
  block("knobel-k11-beruehren", beruehren),
  block("knobel-k11-symmetrie", (level, rng) => ({ steps: symmetrieSteps(level, rng) })),
  block("knobel-k11-umkehr", (level, rng) => ({ steps: umkehrSteps(level, rng) })),
];

