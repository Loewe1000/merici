// Klasse 11 · Kapitel 2 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Funktionen.
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Termlücken (Scheitelform), Zahlenlücken mit Bedingung (accept, distinct),
// Zuordnen und Auswahl mit Rückmeldung je falscher Option, Punkte setzen im Koordinatensystem.

import type { BlockDef, Content, Level, Mistake, NumberGap, Pt, Rng, Step, TermGap } from "../types";
import { block, type Draft, fmt, line, mr, num, pick, randInt, retry, S, shuffle, text, wl } from "./util-knobel-k11";
import { coord, type Win } from "./util-k8-k4";
import { parabelFn, vertexIn, vertexTex } from "./util-knobel-k11-funktionen";
import { symmetriePartnerSteps } from "./util-knobel-k11-symmetrie";
import { umkehrRaetselSteps } from "./util-knobel-k11-umkehr";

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
      [wl("Mitte bestimmen", `A und B haben dieselbe Höhe, also liegen sie spiegelbildlich zur Symmetrieachse. Die Achse geht durch die Mitte ihrer x-Werte.`, undefined, [`(${t(A[0])} + ${B[0] < 0 ? `(${t(B[0])})` : t(B[0])}) : 2 = ${t(d)}`]),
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
      // Ein Tor liefert die untere Grenze, das andere die obere; beide wechseln
      L = pick(rng, [0.5, 0.75, 1, 1.25, 1.5]);
      H = L + pick(rng, [0.25, 0.5, 0.75]);
      const [ku, ko] = shuffle(rng, [1, 2, 3]);
      const side = pick(rng, [-1, 1]);
      const unten: Gate = { k: ku, x: d + side * ku, lo: L, hi: H + pick(rng, [0.25, 0.5, 1]) };
      const oben: Gate = { k: ko, x: d - side * ko, lo: L - pick(rng, [0.25, 0.5]), hi: H };
      if (oben.lo <= 0) return null;
      gates.push(...(rng() < 0.5 ? [unten, oben] : [oben, unten]));
    }
    const ys = gates.map((g) => [e + sgn * g.lo * g.k * g.k, e + sgn * g.hi * g.k * g.k]);
    if (ys.some((pair) => pair.some((y) => !Number.isInteger(level === 1 ? y : 2 * y) || Math.abs(y) > 9 || Math.abs(gates[0].x) > 9 || Math.abs(gates[gates.length - 1].x) > 9))) return null;
    return { sgn, d, e, gates, ys, L, H };
  });
  const { sgn, d, e, gates, ys, L, H } = p;
  const names = ["A", "B", "C", "D"];
  const pts = gates.flatMap((g, i) => ys[i].map((y, j) => ({ at: [g.x, y] as Pt, label: names[2 * i + j] })));
  const figure = coord(W10, { points: [{ at: [d, e], label: "S" }, ...pts] });
  const lower = sgn > 0 ? L : -H, upper = sgn > 0 ? H : -L;
  const gateTxt = gates.length === 1
    ? "Der Graph soll zwischen A und B hindurchlaufen, ohne die Punkte zu berühren."
    : "Der Graph soll zwischen A und B und zwischen C und D hindurchlaufen, ohne die Punkte zu berühren.";
  const tex = vertexTex(undefined, d, e);
  const koord = pts.map((q) => `${q.label}(${t(q.at[0])} | ${t(q.at[1])})`).join(", ");
  const eTeil = e === 0 ? "" : ` ${e < 0 ? "−" : "+"} ${Math.abs(e)}`;
  const grenzen = (i: number) => [Math.min(...ys[i]), Math.max(...ys[i])];
  const worked = gates.map((g, i) =>
    wl(gates.length === 1 ? "Höhe beim Tor" : `Höhe beim Tor ${i + 1}`, `Das Tor liegt ${g.k} ${g.k === 1 ? "Einheit" : "Einheiten"} neben dem Scheitel. Dort hat f die Höhe a · ${g.k * g.k}${eTeil}, und die muss zwischen den beiden Punkten liegen.`, undefined,
      [`${t(grenzen(i)[0])} < a · ${g.k * g.k}${eTeil} < ${t(grenzen(i)[1])}`]));
  const bild = coord(W10, { points: [{ at: [d, e], label: "S" }, ...pts], graphs: [{ fn: parabelFn(lower, d, e), dashed: true }, { fn: parabelFn(upper, d, e), dashed: true }] });
  worked.push({ ...wl("Die Grenzen", gates.length === 1 ? "Aufgelöst ergibt sich ein Bereich für a. Die gestrichelten Parabeln gehen genau durch die Punkte." : "Beide Tore zusammen: Gültig ist nur, was zu beiden passt. Die gestrichelten Parabeln berühren je ein Tor.", undefined, [`${t(lower)} < a < ${t(upper)}`]), show: [bild] });
  const ms = (own: number, other: number) => [
    mr(other, "Das ist die andere Grenze. Welche Zahl ist kleiner?", worked.length - 1),
    ...(-own !== other ? [mr(-own, "Prüfe das Vorzeichen. Ist die Parabel nach oben oder nach unten geöffnet?", worked.length - 1)] : []),
  ];
  const main = S("Zwischen welchen Zahlen muss a liegen, damit der Graph durch das Tor läuft?",
      [e === 0 ? { ...text(`Die Parabel hat die Gleichung $${tex}$ und den Scheitel S(${t(d)} | ${t(e)}). ${gateTxt}`), keyAs: [text(`Die Parabel hat die Gleichung $${tex} + 0$ und den Scheitel S(${t(d)} | ${t(e)}). ${gateTxt}`)] } : text(`Die Parabel hat die Gleichung $${tex}$ und den Scheitel S(${t(d)} | ${t(e)}). ${gateTxt}`), figure,
        ...(level === 2 ? [text(`Die Punkte sind ${koord}.`)] : []),
        text("a liegt zwischen ", num(lower, { width: 5, mistakes: ms(lower, upper) }), " und ", num(upper, { width: 5, mistakes: ms(upper, lower) }), ".")],
      "Die Parabel soll jeden Punkt des Tors gerade noch verfehlen. Was passiert, wenn sie genau durch einen Punkt geht?",
      "Setze die x-Koordinate eines Punktes in f(x) ein und rechne aus, bei welchem a die Parabel genau durch ihn geht.",
      worked);
  if (level === 1) return { steps: [main, torHoehe(rng, sgn, d, gates[0], ys[0])] };

  // Welche zwei Punkte legen die Grenzen fest?
  const eng = [L, H].map((grenze, j) => {
    const i = gates.findIndex((g) => (j === 0 ? g.lo : g.hi) === grenze);
    return 2 * i + j;
  }).sort((x, y) => x - y);
  const entscheidet: Content = {
    t: "choice", options: pts.map((q) => q.label), answer: eng, multiple: true,
    mistakes: pts.map((q, i) => ({
      option: i, row: 0,
      message: eng.includes(i) ? "Es fehlt noch ein Punkt, der eine Grenze festlegt." : `Rechne aus, bei welchem a die Parabel genau durch ${q.label} geht. Ist diese Zahl eine deiner beiden Grenzen?`,
    })),
  };
  const welche = S("Nur zwei der vier Punkte legen die Grenzen für a fest. Welche?",
    [text(`Die Parabel hat die Gleichung $${tex}$. Die Punkte sind ${koord}.`), figure, entscheidet],
    "Die anderen beiden Punkte könnte man verschieben, ohne dass sich an den Grenzen etwas ändert.",
    "Berechne für jeden Punkt das a, bei dem die Parabel genau durch ihn geht. Vergleiche mit deinen Grenzen.",
    [wl("Ein a je Punkt", `Durch die Punkte geht die Parabel bei diesen Werten von a. Grenzen sind nur die Werte, die zu ${eng.map((i) => pts[i].label).join(" und ")} gehören.`, undefined,
      pts.map((q) => `${q.label}: a = ${t((q.at[1] - e) / ((q.at[0] - d) * (q.at[0] - d)))}`))]);
  return { steps: [main, welche] };
}

/** Stufe 1, Schritt 2: umgekehrt gedacht. a ist fest, die Höhe des Scheitels wird gesucht */
function torHoehe(rng: Rng, sgn: number, d: number, g: { k: number; x: number }, ys: number[]): Step {
  const a = sgn * pick(rng, g.k === 1 ? [1, 2, 3] : [0.5, 1, 1.5]);
  const [u, o] = [Math.min(...ys), Math.max(...ys)];
  const lo = u - a * g.k * g.k, hi = o - a * g.k * g.k;
  return S("Jetzt ist a fest, und der Scheitel darf nach oben oder unten rutschen. Zwischen welchen Zahlen muss e liegen?",
    [text(`Die Parabel hat die Gleichung $${vertexTex(a, d, undefined)}$. Das Tor liegt bei x = ${t(g.x)} zwischen den Höhen ${t(u)} und ${t(o)}.`),
      text("e liegt zwischen ", num(lo, { width: 5, mistakes: [mr(u + a * g.k * g.k, "Welche Höhe hat die Parabel über ihrem Scheitel an der Torstelle? Rechne von dort zurück.", 0)].filter((m) => m.value !== lo && m.value !== hi) }), " und ", num(hi, { width: 5, mistakes: [mr(o + a * g.k * g.k, "Welche Höhe hat die Parabel über ihrem Scheitel an der Torstelle? Rechne von dort zurück.", 0)].filter((m) => m.value !== hi && m.value !== lo) }), ".")],
    "Wie weit liegt die Parabel an der Torstelle über oder unter ihrem Scheitel?",
    "Setze die Torstelle in f(x) ein. Das Ergebnis mit e muss zwischen den beiden Höhen liegen.",
    [wl("Höhe an der Torstelle", "An der Torstelle ist die Höhe eine feste Zahl plus e.", undefined, [`${t(u)} < ${t(a * g.k * g.k)} + e < ${t(o)}`]),
      wl("Nach e auflösen", "Ziehe auf allen drei Seiten dieselbe Zahl ab.", undefined, [`${t(lo)} < e < ${t(hi)}`])]);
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
    const bild = (cs: number[]) => coord({ xMin: -10, xMax: 10, yMin: -8, yMax: 14 }, { graphs: cs.map((c) => ({ fn: `x^2+(${sign * 2 * p})*x+(${c})`, label: `${par} = ${t(c)}` })) });
    for (const [st, cs] of [[touch, [sq(p)]], [two, [sq(p) - 3]], [none, [sq(p) + 3]]] as const) {
      const w = st.worked!;
      st.worked = [...w.slice(0, -1), { ...w[w.length - 1], show: [bild([...cs])] }];
    }
    // Umgekehrt gedacht: jetzt ist die Zahl vor x frei, und es gibt zwei Lösungen
    const k = pick(rng, [2, 3, 4, 5, 6, 7].filter((v) => v !== p));
    const gapB = (v: number) => open(v, `x = ${2 * k} or x = ${-2 * k}`, "b", "Mit diesem b berührt die Parabel die x-Achse nicht. Bestimme die Höhe des Scheitels.", [mr(k, `Setze b = ${k} ein und bestimme die Höhe des Scheitels. Liegt er auf der x-Achse?`, 0)]);
    const beide = S("Jetzt ist die Zahl vor x frei. Für welche zwei Werte von b berührt die Parabel die x-Achse?",
      [text(`Neue Parabel: $${name}(x) = x^2 + b x + ${sq(k)}$.`), text("b = ", gapB(2 * k), "  oder  b = ", gapB(-2 * k))],
      "Der Scheitel muss wieder auf der x-Achse liegen. Er darf links oder rechts der y-Achse sein.",
      "Schreibe die Parabel als Quadrat einer Klammer. Welche Zahl kann in der Klammer stehen?",
      [wl("Quadrat erkennen", `Berührt die Parabel die x-Achse, ist sie ein Quadrat (x + d)². Dann ist d² = ${sq(k)}, also gibt es zwei Möglichkeiten für d.`, undefined, [`(x + ${k})² = x² + ${2 * k}x + ${sq(k)}`, `(x − ${k})² = x² − ${2 * k}x + ${sq(k)}`])]);
    return { steps: [touch, two, none, beide] };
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
    const oneCond = `x = ${a0} or x = 0`;
    const oneMsg = "Bei diesem a hat der Graph nicht genau einen Punkt mit der x-Achse gemeinsam.";
    const oneGap = (v: number) => num(v, { width: 3, accept: oneCond, distinct: "a1", acceptMessage: oneMsg, mistakes: [mr(Math.abs(half), because(Math.abs(half)), 1), mr(c, because(c), 1)].filter((m) => m.value !== a0 && m.value !== 0) });
    const touch = S("Nenne alle Werte von a, bei denen der Graph genau einen Punkt mit der x-Achse gemeinsam hat.",
      [head, text("Es sind zwei Werte."), text("a = ", oneGap(a0), "  und  a = ", oneGap(0))],
      "Ist der Graph für jeden Wert von a eine Parabel?",
      "Eine Parabel berührt bei D = 0. Und was für ein Graph entsteht bei a = 0?",
      [...lines, wl("Berühren", `Berührt die Parabel die Achse, ist D = 0, also auch D · a² = 0.`, undefined, [`${P} − ${ca} = 0`, `a = ${a0}`]),
        wl("Der zweite Fall", `Bei a = 0 ist es keine Parabel, sondern eine Gerade mit Steigung ${t(b)}. Sie schneidet die x-Achse genau einmal.`, undefined, [`${name}(x) = ${t(b)}x + ${c}`])]);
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
  const nB = Math.round(r / Math.abs(a));
  const xCond = `x = ${nB} or x = ${-nB}`;
  const xGap = (v: number) => num(v, { width: 3, decimal: false, accept: xCond, distinct: "xb", acceptMessage: "An dieser Stelle berührt keine der beiden Parabeln die x-Achse." });
  const where = S("Wo berühren die beiden Parabeln die x-Achse?",
    [text(`Du kennst jetzt die beiden Werte von ${par}: ${t(kInfo)} und ${t(-kInfo)}. Gib die beiden Berührstellen an.`), head, text("x = ", xGap(nB), "  und  x = ", xGap(-nB))],
    "An der Berührstelle liegt der Scheitel der Parabel.",
    "Setze eine der beiden Zahlen ein und bestimme den Scheitel.",
    [{ ...wl("Scheitelstelle", `Die Berührstelle ist die Scheitelstelle −${par} : (2 · a). Zu den beiden Werten von ${par} gehören zwei gespiegelte Stellen.`, undefined, [`x = ${t(nB)} oder x = ${t(-nB)}`]),
      show: [coord({ xMin: -8, xMax: 8, yMin: -12, yMax: 12, yStep: 2 }, { graphs: [kInfo, -kInfo].map((k) => ({ fn: `(${a})*x^2+(${k})*x+(${c})`, label: `${par} = ${t(k)}` })) })] }]);
  const anz = 2 * kInfo - 1;
  const none = S(`Wie viele ganze Zahlen ${par} gibt es, bei denen die Parabel die x-Achse gar nicht trifft?`,
    [head, line("Es sind ", num(anz, { width: 3, signed: false, decimal: false, mistakes: [
      mr(2 * kInfo + 1, "Bei den Grenzwerten berührt die Parabel die x-Achse. Sie trifft sie also dort.", 1),
      mr(kInfo - 1, "Du hast nur die positiven Zahlen gezählt. Was ist mit den negativen und der Null?", 1),
      mr(2 * kInfo - 2, "Die Null gehört auch dazu. Setze sie ein.", 1),
      mr(2 * kInfo, "Zähle die Zahlen zwischen den beiden Grenzwerten noch einmal einzeln.", 1),
    ].filter((m) => m.value !== anz && m.value >= 0) }), " Zahlen.")],
    "Du kennst die beiden Werte, bei denen die Parabel gerade berührt. Was passiert dazwischen?",
    "Zähle alle ganzen Zahlen zwischen den beiden Grenzwerten, die Grenzen selbst nicht mit.",
    [...lines, wl("Zählen", `Ohne Schnittpunkt ist D · a² < 0, also ${par}² < ${4 * a * c}. Das gilt für alle ganzen Zahlen zwischen ${t(-kInfo)} und ${kInfo}.`, undefined, [`von ${t(-kInfo + 1)} bis ${kInfo - 1}: ${anz} Zahlen`])]);
  return { steps: [touch, where, none] };
}

// ===========================================================================

export const knobelK11FunktionenBlocks: BlockDef[] = [
  block("knobel-k11-scheitel", scheitel),
  block("knobel-k11-beruehren", beruehren),
  block("knobel-k11-symmetrie", (level, rng) => ({ steps: symmetriePartnerSteps(level, rng) })),
  block("knobel-k11-umkehr", (level, rng) => ({ steps: umkehrRaetselSteps(level, rng) })),
];

