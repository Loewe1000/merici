// Qualifikationsphase · Kapitel 5 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Vektoren und Geraden im Raum.
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Muster: erst vermuten (ohne Wertung), dann prüfen. Raumbilder (coord3, solid3d)
// sind reine Anzeige (keyless) und verraten keine Koordinaten.

import type { BlockDef, Content, Level, MathContent, NumberGap, Rng, VecRule, WorkedLine } from "../types";
import { S, blk, fm, line, mr, mt, mx, num, pick, pickOne, pt, randInt, retry, shuffle, text, wl, N } from "./util-knobel-k12";
import { coord3Lint } from "@schule/luecken/src/ui/content/coord3Layout";
import {
  addV, crossV, dotV, gcdV, isZeroV, mulV, normV, ptInput, quadVec, randDir, randV, subV, texLine, texPt, texVec, tn, vecInput, type V3,
} from "./util-k12-k5";

const P = (name: string, p: readonly number[]) => `$${texPt(name, p)}$`;
const ptTxt = (name: string, p: readonly number[]) => `${name}(${p.map((x) => fm(x)).join(" | ")})`;
const vecTxt = (v: readonly number[]) => `(${v.map((x) => fm(x)).join(" | ")})ᵀ`;
const sg = (x: number) => `${x < 0 ? "−" : "+"} ${fm(Math.abs(x))}`;
const quad = (b: number, c: number) => `t²${b === 0 ? "" : ` ${b > 0 ? "−" : "+"} ${fm(Math.abs(b))}t`}${c === 0 ? "" : ` ${sg(c)}`}`;
const dotCalc = (a: readonly number[], b: readonly number[]) => `${a.map((x, i) => `${pt(x)} · ${pt(b[i])}`).join(" + ")} = ${fm(dotV(a, b))}`;

/** Spaltenvektor mit erster Komponente 0: diese Lücke prüft für sich, die Regel „senkrecht“ gilt nur für die beiden anderen
    (eine Vektorgruppe über alle drei würde die Vorgabe überschreiben). Die Regel rechnet mit dem ganzen Vektor (fest: [0]). */
function nullVorn(lead: string, gaps: NumberGap[], to: number[]): MathContent {
  const m = mx().t(lead).t("\\begin{pmatrix}");
  const idx: number[] = [];
  gaps.forEach((g, i) => { if (i) m.t("\\\\"); m.gap(g); idx.push(m.slots.length - 1); });
  m.t("\\end{pmatrix}");
  m.groups.push({ kind: "vec", v: idx.slice(1), fest: [0], rule: { is: "orthogonal", to } });
  return m.done("left");
}

type Pt3 = [number, number, number];

/** Raumbild ist auch auf schmalen Bildschirmen groß genug und ohne überdeckte Namen */
const lesbar = (pic: Content): boolean => pic.t !== "coord3" || coord3Lint(pic).every((m) => m.startsWith("Hinweis"));

/** Vermutung ohne Wertung: jede Wahl zählt, `shown` erscheint nur bei „Lösung zeigen“ */
const guess = (question: string, options: string[], shown: number) =>
  S(`Vermute zuerst: ${question}`, [{ t: "choice", options, answer: [shown], free: true }],
    "Hier zählt jede Vermutung. Du prüfst sie gleich.", "Wähle, was du für richtig hältst.",
    [wl("Vermutung", "Jede Vermutung ist erlaubt. Die nächsten Schritte zeigen, was stimmt.")]);

// Schematischer, schief stehender Würfel (immer dasselbe Bild, keine Koordinaten der Aufgabe)
// B liegt im Bild höher als D (Stufe 3 fragt nach der höheren Ecke)
const U: Pt3 = [-2, 1, 2], V: Pt3 = [-2, -2, -1], W: Pt3 = [1, -2, 2];
const corner = (i: number, j: number, k: number): Pt3 => [0, 1, 2].map((n) => i * U[n] + j * V[n] + k * W[n]) as Pt3;
const CUBE: Record<string, Pt3> = { A: corner(0, 0, 0), B: corner(1, 0, 0), C: corner(1, 1, 0), D: corner(0, 1, 0), E: corner(0, 0, 1), F: corner(1, 0, 1), G: corner(1, 1, 1), H: corner(0, 1, 1) };
function cubePic(given: string[], sought: string[]): Content {
  const names = Object.keys(CUBE);
  const edges: [string, string][] = [["A", "B"], ["B", "C"], ["C", "D"], ["D", "A"], ["E", "F"], ["F", "G"], ["G", "H"], ["H", "E"], ["A", "E"], ["B", "F"], ["C", "G"], ["D", "H"]];
  return {
    t: "solid3d",
    segments: edges.map(([a, b]) => ({ from: CUBE[a], to: CUBE[b] })),
    points: names.map((n) => ({ at: CUBE[n], label: given.includes(n) ? n : sought.includes(n) ? `${n}?` : n, ...(sought.includes(n) ? { hollow: true } : {}) })),
    keyAs: [],
    alt: `Schiefer Würfel ABCDEFGH. Gegeben: ${given.join(", ")}. Gesucht: ${sought.join(", ")}.`,
  };
}

// ===========================================================================
// knobel-qvek-wuerfel: Der schiefe Würfel

/** drei paarweise senkrechte, gleich lange ganzzahlige Kanten */
const BASES: { len: number; k: [Pt3, Pt3, Pt3] }[] = [
  { len: 3, k: [[2, 2, 1], [-2, 1, 2], [1, -2, 2]] },
  { len: 7, k: [[2, 3, 6], [3, -6, 2], [6, 2, -3]] },
  { len: 9, k: [[1, 4, 8], [4, 7, -4], [8, -4, 1]] },
];

function edgesOf(rng: Rng, lens: number[]) {
  return retry(() => {
    const base = pick(rng, BASES.filter((b) => lens.includes(b.len)));
    const perm = shuffle(rng, [0, 1, 2]);
    const signs = [0, 1, 2].map(() => pick(rng, [1, -1]));
    const vs = shuffle(rng, base.k).map((v) => perm.map((p, i) => v[p] * signs[i]) as Pt3);
    let [u, v, w] = vs;
    if (w[2] < 0) w = w.map((x) => -x) as Pt3;
    if (u[2] < v[2]) [u, v] = [v, u];
    return u[2] !== v[2] ? { len: base.len, u, v, w } : null;
  });
}

function wuerfel(level: Level, rng: Rng) {
  const { len, u, v, w } = edgesOf(rng, level === 1 ? [3, 7] : [3, 7, 9]);
  const A = randV(rng, -3, 3);
  const B = addV(A, u), D = addV(A, v), E = addV(A, w), C = addV(B, v);
  const facts = wl("Würfel", "An jeder Ecke stehen drei gleich lange Kanten paarweise senkrecht aufeinander.", undefined, [`AB = B − A = ${vecTxt(u)}`, `AD = D − A = ${vecTxt(v)}`]);

  if (level === 1) {
    const F = addV(B, w), H = addV(D, w), G = addV(C, w);
    const intro = [text(`Ein Würfel ABCDEFGH steht schief im Raum. Gegeben sind ${P("A", A)}, ${P("C", C)}, ${P("F", F)} und ${P("H", H)}. Keine zwei dieser Ecken sind durch eine Kante verbunden.`), cubePic(["A", "C", "F", "H"], ["G"])];
    const s0 = guess("Wie viele verschiedene Längen haben die sechs Strecken zwischen A, C, F und H?",
      ["Nur eine: Alle sechs sind gleich lang.", "Zwei verschiedene Längen.", "Drei verschiedene Längen."], 0);
    const s1 = S("Wie lang ist eine Kante des Würfels?",
      [line("|AC|² = ", num(2 * len * len, [mr(len * len, "Das wäre eine Kante zum Quadrat. AC ist aber keine Kante.", 0)], { width: 4 })),
        line("Kante = ", num(len, [mr(2 * len * len, "Das ist AC zum Quadrat. Eine Kante ist kürzer als AC.", 1)].filter((m) => m.value !== len), { width: 3 }))],
      "Was für eine Strecke ist AC im Würfel?",
      "AC ist die Diagonale eines Quadrats. Denke an den Satz des Pythagoras.",
      [wl("Flächendiagonale", "AC ist die Diagonale der Grundfläche.", undefined, [`|AC|² = ${2 * len * len}`]),
        wl("Kante", "Im Quadrat ist die Diagonale zum Quadrat doppelt so groß wie die Seite zum Quadrat.", undefined, [`Kante = √(${2 * len * len} : 2) = ${len}`])]);
    const s2 = S("Wo liegt die Ecke G?",
      [ptInput(G, { name: "G", wrongs: [
        { v: subV(addV(F, H), A), message: "Du bist eine Kante zu weit gegangen. Zeichne den Weg am Bild nach." },
        { v: subV(addV(addV(C, F), H), mulV(A, 2)), message: "In diesem Weg steckt jede Kante zweimal." },
      ], width: 3 })],
      "Schreibe die Wege von A nach C, F und H mit den drei Kanten auf. Addiere sie.",
      "Jede Kante kommt in AC, AF und AH zusammen genau zweimal vor.",
      [wl("Drei Wege", "Jede der drei Kanten kommt in zwei der Wege vor.", undefined, ["AC + AF + AH = 2 · AG"]),
        wl("Ecke G", "Die Hälfte der Summe führt von A nach G.", undefined, [`AG = ${vecTxt(subV(G, A))}`, `G = ${ptTxt("", G).trim()}`])]);
    const s3 = S("Wie lang ist die Raumdiagonale AG?",
      [line("|AG| = √", num(3 * len * len, [mr(2 * len * len, "Das gehört zur Flächendiagonale. AG läuft quer durch den Würfel.", 0)], { width: 4 }))],
      "Die Länge ist der Betrag des Vektors.",
      "Quadriere die Komponenten von AG und addiere sie.",
      [wl("Raumdiagonale", "Betrag von AG.", undefined, [`|AG| = √${3 * len * len} = ${len} · √3`])]);
    return { intro, steps: [s0, s1, s2, s3] };
  }

  if (level === 2) {
    const E2 = subV(A, w);
    const intro = [text(`Von einem Würfel ABCDEFGH kennt man nur drei Ecken: ${P("A", A)}, ${P("B", B)} und ${P("D", D)}. Er steht schief im Raum.`), cubePic(["A", "B", "D"], ["E"])];
    const s0 = guess("Wie viele Würfel passen zu diesen drei Ecken?", ["Genau einer.", "Genau zwei.", "Unendlich viele."], 1);
    const wr = (target: Pt3) => [{ v: C, message: "Das ist C. C liegt in derselben Fläche wie A, B und D." }, { v: target, message: "Das ist die andere Lösung. Achte auf die x₃-Koordinate." }];
    const s1 = S("Finde alle Lagen der Ecke E. E₁ hat die größere x₃-Koordinate, E₂ die kleinere.",
      [ptInput(E, { name: "E₁", wrongs: wr(E2), width: 3 }), ptInput(E2, { name: "E₂", wrongs: wr(E), width: 3 })],
      "Die Kante AE steht senkrecht auf AB und auf AD. Wie lang muss sie sein?",
      "Suche einen Vektor n mit n · AB = 0 und n · AD = 0. Passe dann seine Länge an.",
      [facts,
        wl("Senkrecht", "AE steht senkrecht auf beiden Kanten. Das sind zwei Gleichungen.", undefined, ["AE · AB = 0", "AE · AD = 0"]),
        wl("Länge", `AE ist so lang wie AB, also ${len}. Damit bleiben zwei Richtungen.`, undefined, [`AE = ±${vecTxt(w)}`]),
        wl("Punkte", "Von A aus in beide Richtungen gehen.", undefined, [`E₁ = ${ptTxt("", E).trim()}`, `E₂ = ${ptTxt("", E2).trim()}`])]);
    const s2 = S("Wie liegen die beiden Würfel zueinander?",
      [pickOne(rng, "Sie sind Spiegelbilder an der Ebene, in der A, B und D liegen.", [
        ["Sie sind um eine Kantenlänge in Richtung der Kante AB gegeneinander verschoben.", "Beide Würfel haben die Ecken A, B und D gemeinsam. Sie können nicht verschoben sein."],
        ["Sie sind gleich, nur ihre Ecken E und G haben die Namen miteinander getauscht.", "Vergleiche E₁ und E₂: Es sind verschiedene Punkte im Raum."],
      ])],
      "Vergleiche die Vektoren von A nach E₁ und von A nach E₂.",
      "Welche Fläche haben beide Würfel gemeinsam?",
      [wl("Spiegelung", "Beide Würfel teilen die Fläche ABCD. Der eine steht auf der einen Seite, der andere auf der anderen.", undefined, ["AE₂ = −AE₁"])]);
    return { intro, steps: [s0, s1, s2] };
  }

  const M = [0, 1, 2].map((i) => (A[i] + C[i]) / 2) as Pt3;
  const intro = [text(`Ein Würfel ABCDEFGH steht schief im Raum. Man kennt ${P("A", A)}, ${P("C", C)} und ${P("E", E)}. AC ist eine Flächendiagonale, AE eine Kante.`), cubePic(["A", "C", "E"], ["B", "D"])];
  const s0 = guess("Wie weit ist die Ecke B von der Mitte der Diagonale AC entfernt?",
    ["Genauso weit wie A von dieser Mitte.", "So weit, wie eine Kante des Würfels lang ist.", "Halb so weit wie A von dieser Mitte."], 0);
  const wrongB = (other: Pt3) => [{ v: other, message: "Das ist die andere Ecke. Achte darauf, welche die größere x₃-Koordinate hat." }, { v: M, message: "Das ist die Mitte von AC. B liegt seitlich daneben." }];
  const work: WorkedLine[] = [
    wl("Mitte", "B und D liegen auf der zweiten Diagonale des Quadrats. Beide Diagonalen haben dieselbe Mitte M.", undefined, [`M = (A + C) : 2 = ${ptTxt("", M).trim()}`]),
    wl("Richtung", "Die zweite Diagonale steht senkrecht auf AC und auf AE.", undefined, ["n · AC = 0", "n · AE = 0"]),
    wl("Länge", "MB ist halb so lang wie BD, also so lang wie MA.", undefined, [`MB = ±${vecTxt([0, 1, 2].map((i) => (u[i] - v[i]) / 2))}`]),
  ];
  const s1 = S("Finde die Ecke B. Von B und D hat B die größere x₃-Koordinate.",
    [ptInput(B, { name: "B", wrongs: wrongB(D), width: 3 })],
    "Was weißt du über die beiden Diagonalen eines Quadrats? Und welche Richtung steht auf AE senkrecht?",
    "Starte in der Mitte von AC. Suche eine Richtung, die senkrecht auf AC und auf AE steht.",
    [...work, wl("B", "Von M aus nach oben gehen.", undefined, [`B = ${ptTxt("", B).trim()}`])]);
  const s2 = S("Finde auch die Ecke D.",
    [ptInput(D, { name: "D", wrongs: [{ v: B, message: "Das ist noch einmal B. D liegt auf der anderen Seite der Mitte." }], width: 3 })],
    "D liegt B gegenüber. Welche Rolle spielt die Mitte von AC?",
    "Gehe von der Mitte genauso weit wie nach B, nur in die Gegenrichtung.",
    [wl("Punktspiegelung an M", "D liegt B gegenüber.", undefined, [`D = 2 · M − B = ${ptTxt("", D).trim()}`])]);
  return { intro, steps: [s0, s1, s2] };
}

// ===========================================================================
// knobel-qvek-schnitt: Treffen sich die Sonden?

function schnitt(level: Level, rng: Rng) {
  const dMax = level === 1 ? 2 : 3;
  const g = retry(() => {
    const S0 = randV(rng, -3, 3);
    const u = randDir(rng, dMax, { maxZeros: 1 }), v = randDir(rng, dMax, { maxZeros: 1 });
    const cr = crossV(u, v);
    if (isZeroV(cr) || cr[2] === 0) return null;
    const r0 = randInt(rng, 1, 4);
    const s0 = level !== 1 ? randInt(rng, 1, 4) : rng() < 0.4 ? r0 : randInt(rng, 1, 4);
    if (level !== 1 && r0 === s0) return null;
    // Stufe 3: die neue Geschwindigkeit (s0 / r0) · v hat ganze Komponenten
    if (level === 3 && v.some((x) => (x * s0) % r0 !== 0)) return null;
    const p = subV(S0, mulV(u, r0)), q = subV(S0, mulV(v, s0));
    if ([...p, ...q].some((x) => Math.abs(x) > 9)) return null;
    const off = pick(rng, [-3, -2, 2, 3]);
    const range: [number, number] = [0, Math.max(r0, s0) + 1];
    const pic: Content = { t: "coord3", rotatable: true, numbers: false, keyAs: [], lines: [
      { p: p as Pt3, u: u as Pt3, range, label: "g", arrow: true },
      { p: [q[0], q[1], q[2] + off], u: v as Pt3, range, label: "h", dashed: true, color: "coral", arrow: true },
    ] };
    return lesbar(pic) ? { S0, u, v, r0, s0, p, q, pic } : null;
  });
  const { S0, u, v, r0, s0, p, q, pic } = g;
  const a0 = q[2];
  const hLine = (gap: NumberGap) => mx().t("h\\colon\\ \\vec{x}=").t("\\begin{pmatrix}").t(tn(q[0])).t("\\\\").t(tn(q[1])).t("\\\\").gap(gap).t("\\end{pmatrix}").t("+s\\cdot ").t(texVec(v)).done("left");
  const intro: Content[] = [text("Zwei Raumsonden starten gleichzeitig. Sonde 1 ist nach r Stunden am Punkt von g zum Parameter r, Sonde 2 nach s Stunden am Punkt von h zum Parameter s."), mt(texLine("g", p, u, "r")), text("In der Gleichung von h fehlt eine Zahl. Sie heißt a. Im Bild ist h gestrichelt und mit einem falschen a gezeichnet."), pic];
  const s0g = guess("Wenn sich die beiden Flugbahnen kreuzen, stoßen die Sonden dann zusammen?",
    ["Ja, auf jeden Fall.", "Nicht unbedingt.", "Nein, das ist unmöglich."], 1);
  const gapA = num(a0, [], { accept: `x = ${a0}`, acceptMessage: "Mit dieser Zahl kreuzen sich die Bahnen nicht. Prüfe alle drei Gleichungen.", width: 3, signed: true });
  const s1 = S("Für welches a kreuzen sich die Flugbahnen?",
    [hLine(gapA)],
    "Gesucht ist ein gemeinsamer Punkt. Wie viele Gleichungen bekommst du, wenn du g und h gleichsetzt?",
    "Löse zwei Gleichungen nach r und s auf und setze beides in die dritte ein.",
    [wl("Gleichsetzen", "Drei Gleichungen für r, s und a.", undefined, [`${fm(p[0])} + r · ${pt(u[0])} = ${fm(q[0])} + s · ${pt(v[0])}`, `${fm(p[1])} + r · ${pt(u[1])} = ${fm(q[1])} + s · ${pt(v[1])}`, `${fm(p[2])} + r · ${pt(u[2])} = a + s · ${pt(v[2])}`]),
      wl("r und s", "Die ersten beiden Gleichungen enthalten a nicht.", undefined, [`r = ${fm(r0)}`, `s = ${fm(s0)}`]),
      wl("a bestimmen", "Die dritte Gleichung liefert a.", undefined, [`a = ${fm(a0)}`])]);
  const timeWorked = wl("Zeiten", "Die Parameter am Kreuzungspunkt sind die Flugzeiten.", undefined, [`r = ${fm(r0)} (Sonde 1)`, `s = ${fm(s0)} (Sonde 2)`]);
  const hit = r0 === s0;
  const verdict = () => {
    const yes = "Ja, beide sind zur selben Zeit am Kreuzungspunkt.";
    const no = "Nein, sie erreichen den Punkt zu verschiedenen Zeiten.";
    return S("Stoßen die Sonden zusammen?",
      [pickOne(rng, hit ? yes : no, [
        [hit ? no : yes, "Vergleiche die Flugzeiten r und s am Kreuzungspunkt."],
        ["Ja, denn ihre beiden Flugbahnen haben einen gemeinsamen Punkt.", "Ein gemeinsamer Punkt der Bahnen sagt noch nichts darüber, wann die Sonden dort sind."],
        ["Nein, denn ihre Startpunkte liegen an verschiedenen Stellen im Raum.", "Auch von verschiedenen Startpunkten aus kann man sich treffen."],
      ])],
      "Zum Zusammenstoß müssen Ort und Zeit übereinstimmen. Welche Zahlen stehen für die Zeit?",
      "Vergleiche, nach wie vielen Stunden jede Sonde am Kreuzungspunkt ist.",
      [timeWorked, wl("Urteil", hit ? "Beide Zeiten sind gleich: Die Sonden stoßen zusammen." : "Die Zeiten sind verschieden: Die Sonden verfehlen sich.")]);
  };

  if (level === 1) {
    const s2 = S("Wo kreuzen sich die Bahnen?",
      [ptInput(S0, { name: "S", wrongs: [{ v: p, message: "Das ist der Start von Sonde 1." }, { v: q, message: "Das ist der Start von Sonde 2." }], width: 3 })],
      "Du kennst die Parameter am Kreuzungspunkt. In welche Gleichung kannst du sie einsetzen?",
      "Setze r in die Gleichung von g ein.",
      [wl("Einsetzen", "Den Parameter in g einsetzen.", undefined, [`S = ${vecTxt(p)} + ${pt(r0)} · ${vecTxt(u)} = ${vecTxt(S0)}`])]);
    let s3: ReturnType<typeof S>;
    if (hit) {
      const d = pick(rng, [1, 2]);
      const at = addV(p, mulV(u, r0 + d)) as V3;
      s3 = S(`Jetzt startet Sonde 2 ${d === 1 ? "eine Stunde" : "zwei Stunden"} später, sonst bleibt alles gleich. Wo ist Sonde 1 in dem Moment, in dem Sonde 2 den Kreuzungspunkt erreicht?`,
        [ptInput(at, { name: "X", wrongs: [{ v: S0, message: "Zu diesem Zeitpunkt ist Sonde 1 schon weitergeflogen." }, { v: addV(p, mulV(u, r0 - d)), message: "Prüfe die Richtung: Kommt Sonde 2 früher oder später an?" }], width: 3 })],
        "Wie lange ist Sonde 1 schon unterwegs, wenn Sonde 2 ankommt?",
        "Sonde 2 kommt nach ihrem späteren Start an. Rechne die Verspätung zur Flugzeit dazu und setze in g ein.",
        [wl("Zeit", `Sonde 1 ist dann ${r0 + d} Stunden unterwegs.`, undefined, [`r = ${r0} + ${d} = ${r0 + d}`]),
          wl("Ort", "Die Zeit in g einsetzen.", undefined, [`X = ${vecTxt(p)} + ${r0 + d} · ${vecTxt(u)} = ${vecTxt(at)}`])]);
    } else {
      const diff = r0 - s0;
      const later = diff > 0 ? 1 : 0;
      s3 = S("Sonde 2 soll genau dann am Kreuzungspunkt sein, wenn Sonde 1 dort ist. Wie viel früher oder später muss sie starten?",
        [line("Sonde 2 startet ", num(Math.abs(diff), [mr(r0 + s0, "Die Flugzeiten werden nicht addiert. Vergleiche, wer wie lange braucht.", 0)].filter((m) => m.value !== Math.abs(diff)), { width: 3 }), " Stunden ", {
          gap: "select", options: ["früher", "später"], answer: later,
          mistakes: [{ option: 1 - later, message: "Wer braucht länger bis zum Kreuzungspunkt, Sonde 1 oder Sonde 2?" }],
        }, ".")],
        "Wie lange fliegt jede Sonde bis zum Kreuzungspunkt?",
        "Die Flugzeiten sind r und s. Der Unterschied muss beim Start ausgeglichen werden.",
        [timeWorked, wl("Ausgleichen", `Sonde 2 startet ${Math.abs(diff)} Stunden ${later ? "später" : "früher"}.`, undefined, [`${fm(r0)} − ${fm(s0)} = ${fm(diff)}`])]);
    }
    return { intro, steps: [s0g, s1, s2, verdict(), s3] };
  }
  if (level === 2) {
    const start = addV(q, mulV(v, s0 - r0)) as V3;
    const s2 = S("Sonde 2 behält Startzeit und Geschwindigkeit, darf aber an einer anderen Stelle auf h starten. Wo muss sie starten, damit die Sonden zusammenstoßen?",
      [ptInput(start, { name: "Q", wrongs: [{ v: addV(q, mulV(v, r0 - s0)), message: "Prüfe die Richtung: Muss Sonde 2 näher an den Kreuzungspunkt heran oder weiter weg?" }, { v: S0, message: "Das ist der Kreuzungspunkt. Von dort würde Sonde 2 sofort wegfliegen." }], width: 3 })],
      "Wann ist Sonde 1 am Kreuzungspunkt? Wie weit kommt Sonde 2 in genau dieser Zeit?",
      "Gehe vom Kreuzungspunkt aus so viele Stunden zurück, wie Sonde 1 bis dorthin braucht.",
      [timeWorked, wl("Rückwärts gehen", "Sonde 2 muss zur Zeit r am Kreuzungspunkt S sein.", undefined, [`Q = S − ${fm(r0)} · ${vecTxt(v)} = ${vecTxt(start)}`])]);
    return { intro, steps: [s0g, s1, verdict(), s2] };
  }
  const w = mulV(v, s0).map((x) => x / r0) as V3;
  const s2 = S("Sonde 2 behält Startpunkt und Startzeit, fliegt aber schneller oder langsamer auf h. Welchen Geschwindigkeitsvektor w braucht sie, damit die Sonden zusammenstoßen?",
    [vecInput(w, { lead: "\\vec{w}=", wrongs: [{ v, message: "Das ist die bisherige Geschwindigkeit. Damit verfehlen sich die Sonden." }], width: 3 })],
    "Welche Strecke muss Sonde 2 vom Start bis zum Kreuzungspunkt fliegen, und wie viel Zeit hat sie dafür?",
    "Sonde 2 muss genau dann ankommen, wenn Sonde 1 dort ist. Teile die Strecke durch diese Zeit.",
    [timeWorked, wl("Strecke durch Zeit", "Der Weg zum Kreuzungspunkt muss in der Zeit r geschafft sein.", undefined, [`w = (S − Q) : ${fm(r0)} = ${vecTxt(w)}`])]);
  const meet = ptInput(S0, { name: "S", wrongs: [{ v: p, message: "Das ist der Start von Sonde 1." }, { v: q, message: "Das ist der Start von Sonde 2." }], width: 3 });
  const s3 = S("Wo findet der Zusammenstoß dann statt?",
    [meet],
    "Ändert eine andere Geschwindigkeit die Flugbahn oder nur die Zeit?",
    "Setze den Parameter am Kreuzungspunkt in die Gleichung von g ein.",
    [wl("Ort", "Die Bahn bleibt gleich, nur das Tempo ändert sich.", undefined, [`S = ${vecTxt(p)} + ${pt(r0)} · ${vecTxt(u)} = ${vecTxt(S0)}`])]);
  return { intro, steps: [s0g, s1, s2, s3] };
}

// ===========================================================================
// knobel-qvek-rechtwinklig: Dreieck mit rechtem Winkel

function rechtwinklig(level: Level, rng: Rng) {
  const range = level === 1 ? 3 : 4;
  /** Zahl der Lagen bei C in Stufe 3 */
  const wantC = level === 3 ? pick(rng, [2, 1, 0]) : 2;
  const triple = retry(() => {
    const A = randV(rng, -range, range), B = randV(rng, -range, range);
    const c2 = randInt(rng, -range, range), c3 = randInt(rng, -range, range);
    if (A[0] === B[0] || c2 === A[1] || c2 === B[1]) return null;
    // Skalarprodukt bei O: (X − O)·(C − O) = 0 ist linear in t
    const lin = (O: V3, X: V3): number | null => {
      const t = O[0] - ((X[1] - O[1]) * (c2 - O[1]) + (X[2] - O[2]) * (c3 - O[2])) / (X[0] - O[0]);
      return Number.isInteger(t) && Math.abs(t) <= 12 ? t : null;
    };
    const tB = lin(B, A), tA = lin(A, B);
    const K = (A[1] - c2) * (B[1] - c2) + (A[2] - c3) * (B[2] - c3);
    const bq = A[0] + B[0], cq = A[0] * B[0] + K;
    const disc = bq * bq - 4 * cq;
    const sq = Math.round(Math.sqrt(Math.max(disc, 0)));
    let rootsC: number[] | null = null;
    if (disc < 0) rootsC = [];
    else if (sq * sq === disc && (bq + sq) % 2 === 0) rootsC = disc === 0 ? [bq / 2] : [(bq - sq) / 2, (bq + sq) / 2];
    if (tA === null || tB === null || tA === tB || !rootsC) return null;
    if (rootsC.some((t) => Math.abs(t) > 12 || t === tA || t === tB)) return null;
    if (rootsC.length !== wantC) return null;
    const lo = Math.min(tA, tB, ...rootsC, A[0], B[0]) - 1, hi = Math.max(tA, tB, ...rootsC, A[0], B[0]) + 1;
    const cLine = { p: [0, c2, c3] as Pt3, u: [1, 0, 0] as Pt3, range: [lo, hi] as [number, number], label: "Bahn von C" };
    const pic: Content = { t: "coord3", rotatable: true, numbers: false, keyAs: [], points: [{ at: A as Pt3, label: "A" }, { at: B as Pt3, label: "B" }], segments: [{ from: A as Pt3, to: B as Pt3 }], lines: [cLine] };
    if (!lesbar(pic)) return null;
    return { A, B, c2, c3, tA, tB, rootsC, cLine, pic };
  });
  const { A, B, c2, c3, tA, tB, rootsC, cLine, pic } = triple;
  const bq = A[0] + B[0], cq = A[0] * B[0] + (A[1] - c2) * (B[1] - c2) + (A[2] - c3) * (B[2] - c3);
  const ab = { from: A as Pt3, to: B as Pt3 };
  const points = [{ at: A as Pt3, label: "A" }, { at: B as Pt3, label: "B" }];
  const intro: Content[] = [text(`Gegeben sind ${P("A", A)}, ${P("B", B)} und $C\\left(t\\,|\\,${tn(c2)}\\,|\\,${tn(c3)}\\right)$. Der Punkt C wandert auf einer Geraden, denn t ist frei wählbar. Das Dreieck ABC soll einen rechten Winkel haben.`), pic];
  const linear = (corner: "A" | "B") => {
    const O = corner === "A" ? A : B, X = corner === "A" ? B : A, T = corner === "A" ? tA : tB;
    const d = subV(X, O);
    return { d, T, worked: [
      wl("Bedingung", `Rechter Winkel bei ${corner}: Die beiden Vektoren an dieser Ecke haben das Skalarprodukt 0.`),
      wl("Gleichung", "Die Gleichung ist linear in t.", undefined, [`${fm(d[0])} · (t − ${pt(O[0])}) + ${pt(d[1])} · ${pt(c2 - O[1])} + ${pt(d[2])} · ${pt(c3 - O[2])} = 0`, `t = ${fm(T)}`]),
    ] };
  };
  const tGap = (value: number, message: string) => num(value, [], { accept: `x = ${value}`, acceptMessage: message, width: 3, signed: true });
  const M = [0, 1, 2].map((i) => (A[i] + B[i]) / 2) as Pt3;
  const sphere = (ts: number[]): Content => ({ t: "coord3", rotatable: true, numbers: false, points: [...points, ...ts.map((t) => ({ at: [t, c2, c3] as Pt3, label: "C", color: "coral" as const }))], segments: [ab], lines: [cLine], spheres: [{ c: M, r: normV(subV(B, A)) / 2 }] });
  const where = () => S("Stell dir alle Punkte C im ganzen Raum vor, bei denen der Winkel bei C ein rechter ist. Welche Form bilden sie?",
    [pickOne(rng, "Die Oberfläche einer Kugel, die die Strecke AB als Durchmesser hat.", [
      ["Ein Kreis in einer einzigen Ebene, der die Strecke AB als Durchmesser hat.", "Das gilt in der Ebene. Im Raum darfst du den Kreis noch um AB drehen."],
      ["Eine Ebene durch die Mitte von AB, die senkrecht auf der Strecke AB steht.", "Dort sind A und B gleich weit entfernt. Der Winkel ist aber nicht überall 90°."],
    ])],
    "Was weißt du aus der Ebene über Dreiecke mit rechtem Winkel über einer Strecke AB?",
    "Denke an den Satz des Thales und drehe das Bild um die Strecke AB.",
    [{ title: "Thales im Raum", text: "Alle Punkte mit rechtem Winkel über AB liegen auf der Kugel mit Durchmesser AB. Eine Gerade trifft sie höchstens zweimal.", show: [sphere(rootsC)] }]);
  const quadWorked = [
    wl("Bei C", "Beide Vektoren an C enthalten t. Das Skalarprodukt ist quadratisch.", undefined, [`${quad(bq, cq)} = 0`]),
  ];

  if (level === 1) {
    const s0 = guess("Wie viele Stellen auf der Geraden geben einen rechten Winkel bei B?", ["Keine einzige.", "Genau eine.", "Genau zwei."], 1);
    const b = linear("B"), a = linear("A");
    const s1 = S("Für welches t liegt der rechte Winkel bei B?",
      [line("t = ", tGap(b.T, "Mit diesem t stehen BA und BC nicht senkrecht aufeinander."))],
      "Welche zwei Vektoren beginnen in B? Was muss ihr Skalarprodukt sein?",
      "Stelle BA und BC auf und setze ihr Skalarprodukt gleich 0.",
      b.worked);
    const s2 = S("Und für welches t liegt er bei A?",
      [line("t = ", tGap(a.T, "Mit diesem t stehen AB und AC nicht senkrecht aufeinander."))],
      "Jetzt beginnen beide Vektoren in A.",
      "Stelle AB und AC auf und setze ihr Skalarprodukt gleich 0.",
      a.worked);
    const s3 = S("Alle Punkte C im ganzen Raum mit rechtem Winkel bei B bilden eine Form. Welche?",
      [pickOne(rng, "Eine Ebene durch B, die senkrecht auf der Strecke AB steht.", [
        ["Eine Kugel um den Punkt B, deren Radius so lang ist wie die Strecke AB.", "Der Abstand von C zu B ist beliebig. Es kommt nur auf den Winkel an."],
        ["Eine Gerade durch B, die im rechten Winkel zur Strecke AB verläuft.", "Im Raum gibt es durch B unendlich viele Geraden, die senkrecht auf AB stehen."],
      ])],
      "Wie viele Richtungen stehen im Raum senkrecht auf BA?",
      "Alle diese Richtungen zusammen füllen eine Fläche oder eine Linie?",
      [wl("Ebene", "Alle Vektoren senkrecht zu AB bilden eine Ebene. Die Gerade von C durchsticht sie genau einmal.")]);
    return { intro, steps: [s0, s1, s2, s3] };
  }

  const accC = `x = ${rootsC[0]} or x = ${rootsC[1] ?? rootsC[0]}`;
  const gapC = (e: number) => num(e, [], { accept: accC, distinct: "tc", acceptMessage: "Mit diesem t steht CA nicht senkrecht auf CB.", width: 3, signed: true });
  if (level === 2) {
    const s0 = guess("Wie viele Stellen auf der Geraden geben einen rechten Winkel bei C?", ["Genau eine.", "Genau zwei.", "Unendlich viele."], 1);
    const s1 = S("Finde alle t, für die der rechte Winkel bei C liegt.",
      [line("t = ", gapC(rootsC[0]), "   und   t = ", gapC(rootsC[1]))],
      "Stelle CA und CB mit t auf. Was muss ihr Skalarprodukt sein?",
      "Multipliziere aus. Es entsteht eine quadratische Gleichung in t.",
      [...quadWorked, wl("Lösungen", "Beide Lösungen gehören zu einem Punkt C.", undefined, [`t = ${fm(rootsC[0])} oder t = ${fm(rootsC[1])}`])]);
    return { intro, steps: [s0, s1, where()] };
  }

  const total = 2 + rootsC.length;
  const s0 = guess("Wie viele Stellen auf der Geraden geben ein rechtwinkliges Dreieck?", ["Immer genau drei, eine je Ecke.", "Verschieden viele, aber höchstens vier.", "Unendlich viele."], 1);
  const a = linear("A"), b = linear("B");
  const cText = rootsC.length === 0 ? "Die Gleichung bei C hat keine Lösung." : rootsC.length === 1 ? "Die Gleichung bei C hat genau eine Lösung." : "Die Gleichung bei C hat zwei Lösungen.";
  const s1 = S("Prüfe nach: Wie viele verschiedene t gibt es insgesamt, bei denen das Dreieck rechtwinklig ist?",
    [line("Anzahl = ", num(total, [mr(3, "Schau bei C genau hin: Wie viele Lösungen hat diese Gleichung?", 2), mr(4, "Hat die quadratische Gleichung bei C wirklich zwei verschiedene Lösungen?", 2)].filter((m) => m.value !== total), { width: 3 }))],
    "Jede Ecke kann den rechten Winkel haben. Wie viele Lösungen hat die Gleichung bei jeder Ecke?",
    "Bei A und B ist die Gleichung linear. Bei C ist sie quadratisch: Prüfe die Zahl unter der Wurzel.",
    [wl("Bei A und B", "Jede dieser linearen Gleichungen liefert genau ein t."), ...quadWorked, wl("Zählen", `${cText} Zusammen sind es ${total} Stellen.`)]);
  const rows: Content[] = [line("Rechter Winkel bei A: t = ", tGap(tA, "Mit diesem t steht AB nicht senkrecht auf AC.")), line("Rechter Winkel bei B: t = ", tGap(tB, "Mit diesem t steht BA nicht senkrecht auf BC."))];
  if (rootsC.length === 2) rows.push(line("Rechter Winkel bei C: t = ", gapC(rootsC[0]), "   oder   t = ", gapC(rootsC[1])));
  if (rootsC.length === 1) rows.push(line("Rechter Winkel bei C: t = ", tGap(rootsC[0], "Mit diesem t steht CA nicht senkrecht auf CB.")));
  const s2 = S("Gib alle diese t an.", rows,
    "Bilde für jede Ecke das Skalarprodukt der zwei Vektoren, die dort beginnen.",
    "Setze jedes Skalarprodukt gleich 0 und löse nach t auf.",
    [wl("Bei A", "Lineare Gleichung.", undefined, [`t = ${fm(a.T)}`]), wl("Bei B", "Lineare Gleichung.", undefined, [`t = ${fm(b.T)}`]), ...(rootsC.length ? [wl("Bei C", cText, undefined, [`t = ${rootsC.map((t) => fm(t)).join(" oder t = ")}`])] : [])]);
  return { intro, steps: [s0, s1, s2, where()] };
}

// ===========================================================================
// knobel-qvek-senkrecht: Orthogonale Vektoren

function senkrecht(level: Level, rng: Rng) {
  if (level === 1) {
    const a = retry(() => { const v = randV(rng, -3, 3, { maxZeros: 1 }); return !isZeroV(v) && v[1] !== 0 && v[2] !== 0 ? v : null; });
    const sol = (() => { const k = pick(rng, [1, -1, 2]); return [0, a[2] * k, -a[1] * k] as V3; })();
    const solFree: V3 = [a[1], -a[0], 0];
    const ex: V3 = isZeroV(solFree) ? [0, a[2], -a[1]] : solFree;
    const ruleA: VecRule = { is: "orthogonal", to: [...a] };
    const intro = [text(`Gegeben ist der Vektor $\\vec{a}=${texVec(a)}$. Zwei Vektoren stehen senkrecht aufeinander, wenn ihr Skalarprodukt 0 ist.`)];
    const s0 = guess("Alle Vektoren, die senkrecht auf a stehen, beginnen im Ursprung. Wo liegen ihre Spitzen?",
      ["Auf einer Geraden.", "Auf einer Ebene.", "Auf einer Kugel."], 1);
    const s1 = S("Gib einen Vektor b an, der senkrecht auf a steht. Er darf nicht der Nullvektor sein.",
      [vecInput(ex, { lead: "\\vec{b}=", rule: ruleA, wrongs: [], width: 3 })],
      "Das Skalarprodukt von a und b muss 0 sein. Mit den Komponenten b₁, b₂, b₃ ergibt sich eine Gleichung. Wie viele Komponenten darfst du frei wählen?",
      "Wähle zwei Komponenten selbst, zum Beispiel b₁ und b₂, und bestimme b₃ so, dass das Skalarprodukt 0 wird.",
      [wl("Bedingung", "Das Skalarprodukt von a und b muss 0 sein.", undefined, [`${fm(a[0])} · b₁ + ${pt(a[1])} · b₂ + ${pt(a[2])} · b₃ = 0`]), wl("Beispiel", "Wähle zwei Zahlen und löse nach der dritten auf.", undefined, [`b = ${vecTxt(ex)}`, dotCalc(a, ex)])]);
    const gaps = [num(0, [], { accept: "x = 0", acceptMessage: "Für diese Aufgabe soll die erste Komponente 0 sein.", width: 3, signed: true }), N(sol[1], [], { width: 3 }), N(sol[2], [], { width: 3 })];
    const s2 = S("Gib einen Vektor c an, der senkrecht auf a steht und dessen erste Komponente 0 ist. Er darf nicht der Nullvektor sein.",
      [nullVorn("\\vec{c}=", gaps, [...a])],
      "Setze c₁ = 0 in das Skalarprodukt ein. Welche Gleichung bleibt für c₂ und c₃?",
      `Es bleibt ${pt(a[1])} · c₂ + ${pt(a[2])} · c₃ = 0. Wähle c₂ und bestimme c₃.`,
      [wl("c₁ = 0", "Das Skalarprodukt vereinfacht sich, weil der Summand mit c₁ wegfällt.", undefined, [`${pt(a[1])} · c₂ + ${pt(a[2])} · c₃ = 0`]), wl("Beispiel", "Wähle c₂ und löse nach c₃ auf. Jedes Vielfache passt ebenfalls.", undefined, [`c = ${vecTxt(sol)}`])]);
    const s3 = S("Prüfe deine Vermutung: Du hast verschiedene Vektoren gefunden, die senkrecht auf a stehen. Wo liegen alle solchen Spitzen?",
      [pickOne(rng, "Auf einer Ebene durch den Ursprung.", [
        ["Auf einer Geraden durch den Ursprung.", "Deine Vektoren b und c zeigen meist in verschiedene Richtungen. Eine Gerade hat nur eine."],
        ["Auf einer Kugel um den Ursprung.", "Auch 2 · b steht senkrecht auf a. Der Abstand zum Ursprung ist also nicht fest."],
      ], 0)],
      "Darfst du b verlängern? Darfst du b und c addieren?",
      "Wie viele Komponenten durftest du frei wählen?",
      [{ title: "Ebene", text: "Zwei Komponenten sind frei wählbar. Alle passenden Vektoren liegen in einer Ebene durch den Ursprung.", show: [{ t: "coord3", rotatable: true, numbers: false, vectors: [{ v: a, label: "a", color: "coral" }], planes: [{ p: [0, 0, 0], u: ex, v: crossV(a, ex).map((x) => x / normV(a)) as [number, number, number], r: [-1, 1], s: [-1, 1] }] }] }]);
    // v = λ · a + b mit b senkrecht auf a
    const lam = pick(rng, [-2, -1, 2, 3]);
    const part = pick(rng, [1, -1]) === 1 ? ex : sol;
    const v = addV(mulV(a, lam), part) as V3;
    const s4 = S(`Knacke den Vektor $\\vec{v}=${texVec(v)}$: Er besteht aus einem Stück in Richtung a und einem Stück b, das senkrecht auf a steht. Es gilt v = k · a + b.`,
      [line("k = ", num(lam, [mr(dotV(v, a), "Das ist das Skalarprodukt von v und a. In k · a · a steckt noch eine Zahl.", 0)].filter((m) => m.value !== lam), { signed: true, width: 3 })),
        vecInput(part, { lead: "\\vec{b}=", wrongs: [{ v: subV(v, a) as V3, message: "Damit steht b noch nicht senkrecht auf a. Prüfe das Skalarprodukt." }], width: 3 })],
      "Bilde auf beiden Seiten das Skalarprodukt mit a. Was wird aus dem Stück b?",
      "Weil b senkrecht auf a steht, fällt b beim Skalarprodukt mit a weg. Übrig bleibt eine Gleichung für k.",
      [wl("Skalarprodukt mit a", "Das Stück b fällt weg.", undefined, [`v · a = k · (a · a)`, `${fm(dotV(v, a))} = k · ${fm(dotV(a, a))}`, `k = ${fm(lam)}`]),
        wl("Rest", "Ziehe k · a von v ab.", undefined, [`b = ${vecTxt(part)}`])]);
    return { intro, steps: [s0, s1, s2, s3, s4] };
  }
  // Stufen 2 und 3: Richtung senkrecht zu zwei Vektoren
  const base = retry(() => {
    const nn: V3 = level === 3 ? quadVec(rng, { dMax: 15, noZero: false }) : randDir(rng, 3, { maxZeros: 1 });
    if (isZeroV(nn) || gcdV(nn) !== 1 || (level === 3 && nn[2] === 0)) return null;
    const plane: V3[] = [];
    for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) {
      const v: V3 = [x, y, z];
      if (!isZeroV(v) && dotV(v, nn) === 0 && Math.abs(x) + Math.abs(y) + Math.abs(z) <= 8) plane.push(v);
    }
    if (plane.length < 6) return null;
    const a = pick(rng, plane), b = pick(rng, plane);
    const cr = crossV(a, b);
    if (isZeroV(cr)) return null;
    const gc = gcdV(cr) || 1;
    const prim = mulV(cr, 1 / gc) as V3;
    if (level === 3 && prim.some((x, i) => Math.abs(x) !== Math.abs(nn[i]))) return null;
    if (level === 2 && (prim[2] === 0 || prim.some((x) => Math.abs(x) > 12))) return null;
    const len = normV(prim);
    const vectors = [{ v: a, label: "a", color: "coral" as const }, { v: b, label: "b", color: "coral" as const }];
    const pic: Content = { t: "coord3", rotatable: true, numbers: false, keyAs: [], vectors };
    const picLine: Content = { t: "coord3", rotatable: true, numbers: false, keyAs: [], vectors, lines: [{ p: [0, 0, 0], u: prim.map((x) => (4 * x) / len) as Pt3, range: [-1, 1], dashed: true }] };
    return lesbar(pic) && lesbar(picLine) ? { a, b, prim, pic, picLine } : null;
  });
  const { a, b, prim, pic, picLine } = base;
  const rule2: VecRule = { is: "orthogonal", to: [[...a], [...b]] };
  const intro = [text(`Gegeben sind $\\vec{a}=${texVec(a)}$ und $\\vec{b}=${texVec(b)}$.`), pic];
  const s0 = guess("Wo liegen alle Vektoren, die senkrecht auf a und auf b stehen, wenn sie im Ursprung beginnen?",
    ["Auf einer einzigen Geraden.", "In einer ganzen Ebene.", "Nur der Nullvektor passt."], 0);
  const sN = (name: string) => S(`Gib einen Vektor ${name} an, der senkrecht auf a und auf b steht. Er darf nicht der Nullvektor sein.`,
    [vecInput(prim, { lead: `\\vec{${name}}=`, rule: rule2, wrongs: [{ v: a, message: "Das ist der Vektor a selbst. Er steht nicht senkrecht auf sich selbst." }, { v: b, message: "Das ist der Vektor b selbst. Er steht nicht senkrecht auf sich selbst." }], width: 3 })],
    `${name} muss zwei Skalarprodukte 0 machen: a · ${name} = 0 und b · ${name} = 0. Wie viele Gleichungen für wie viele Unbekannte sind das?`,
    `Setze für eine Komponente von ${name} eine Zahl ein und löse die zwei Gleichungen für die anderen beiden.`,
    [wl("Zwei Bedingungen", `${name} steht senkrecht auf a und auf b. Das sind zwei Gleichungen für drei Unbekannte.`, undefined, [`${vecTxt(a)} · ${name} = 0`, `${vecTxt(b)} · ${name} = 0`]), wl("Ein Beispiel", "Eine Komponente darf frei gewählt werden. Die anderen folgen daraus.", undefined, [`${name} = ${vecTxt(prim)}`])]);
  if (level === 2) {
    // Lot auf den Boden: von P aus in Richtung n bis x3 = 0
    const k = pick(rng, Math.abs(prim[2]) <= 4 ? [1, -1, 2, -2] : [1, -1]);
    const Pt: V3 = [randInt(rng, -4, 4), randInt(rng, -4, 4), -k * prim[2]];
    const Q = addV(Pt, mulV(prim, k)) as V3;
    const s2 = S(`Vom Punkt ${P("P", Pt)} aus gehst du senkrecht zu a und zu b, bis du auf den Boden triffst (die x₁x₂-Ebene). In welchem Punkt Q kommst du an?`,
      [ptInput(Q, { name: "Q", wrongs: [{ v: subV(Pt, mulV(prim, k)) as V3, message: "Du gehst in die falsche Richtung. Die dritte Koordinate muss am Ende 0 sein." }, { v: [Pt[0], Pt[1], 0], message: "Das ist der Weg senkrecht zum Boden. Gefragt ist senkrecht zu a und b." }], width: 3 })],
      "Welche Vektoren darfst du zum Gehen benutzen? Was weißt du über die dritte Koordinate von Q?",
      "Q ist P plus ein Vielfaches deines Vektors n. Wähle das Vielfache so, dass die dritte Koordinate 0 wird.",
      [wl("Weg", "Du gehst ein Vielfaches von n.", undefined, [`Q = P + k · ${vecTxt(prim)}`]),
        wl("Boden", "Auf dem Boden ist die dritte Koordinate 0.", undefined, [`${fm(Pt[2])} + k · ${pt(prim[2])} = 0`, `k = ${fm(k)}`, `Q = ${ptTxt("", Q).trim()}`])]);
    const s3 = S("Warum gibt es nur diese eine Stelle am Boden?",
      [picLine, pickOne(rng, "Alle Vektoren senkrecht zu a und b liegen auf einer Geraden, und die trifft den Boden nur einmal.", [["Zwei Bedingungen für drei Komponenten legen genau einen Vektor fest, deshalb gibt es nur einen Weg.", "Es bleibt ein Faktor frei: Jedes Vielfache von n ist ebenfalls richtig."],
      ["Senkrecht zu a und b kann man von P aus nur nach unten gehen, nie nach oben.", "Auch −n steht senkrecht auf a und b."]], 2)],
      "Wie viele Richtungen stehen senkrecht auf a und auf b?",
      "Dreh das Bild. Wie oft schneidet eine Gerade eine Ebene, wenn sie nicht parallel zu ihr ist?",
      [wl("Eine Richtung", "Zwei Bedingungen lassen nur eine Richtung übrig. Die Gerade durch P in dieser Richtung durchstößt den Boden genau einmal.")]);
    return { intro, steps: [s0, sN("n"), s2, s3] };
  }
  // Stufe 3: Länge und Richtung vorgeben, dann zählen
  const d = Math.round(normV(prim));
  const s2 = sN("c");
  const s3 = S("Wie lang ist der kürzeste Vektor mit ganzzahligen Komponenten, der in diese Richtung zeigt? Gib den Betrag an.",
    [line("Betrag = ", N(d, [mr(Math.abs(prim[0]) + Math.abs(prim[1]) + Math.abs(prim[2]), "Das ist die Summe der Beträge der Komponenten. Der Betrag ist die Wurzel aus der Summe der Quadrate.", 0), mr(rq2(dotV(prim, prim)), "Das ist die Summe der Quadrate. Es fehlt noch die Wurzel.", 0)].filter((m) => m.value !== d), { width: 3 }))],
    "Wie bekommst du aus deinem c einen Vektor ohne gemeinsamen Teiler der Komponenten? Wie rechnest du dann den Betrag?",
    "Der Betrag ist die Wurzel aus der Summe der Quadrate der Komponenten.",
    [wl("Betrag", "Der kürzeste ganzzahlige Vektor hat keinen gemeinsamen Teiler der Komponenten.", undefined, [`Betrag = √(${prim.map((x) => `${pt(x)}²`).join(" + ")}) = ${fm(d)}`])]);
  const factor = pick(rng, [2, 3]);
  const up = mulV(prim, prim[2] > 0 ? factor : -factor) as V3;
  const s4 = S(`Gib den Vektor w an, der senkrecht auf a und auf b steht, den Betrag ${fm(factor * d)} hat und dessen dritte Komponente positiv ist.`,
    [vecInput(up, { lead: "\\vec{w}=", wrongs: [{ v: mulV(up, -1) as V3, message: "Die Länge stimmt, aber die dritte Komponente soll positiv sein." }, { v: mulV(up, 1 / factor) as V3, message: "Die Richtung stimmt, die Länge noch nicht." }], width: 3 })],
    "Mit welcher Zahl musst du den kürzesten Vektor multiplizieren? Welches Vorzeichen braucht diese Zahl?",
    "Teile den gewünschten Betrag durch den kürzesten Betrag. Prüfe dann die dritte Komponente.",
    [wl("Faktor", "Der Betrag bestimmt die Größe des Faktors.", undefined, [`${fm(factor * d)} : ${fm(d)} = ${factor}`]), wl("Vorzeichen", "Die dritte Komponente soll positiv sein.", undefined, [`w = ${vecTxt(up)}`])]);
  // Grenze, die kein Vielfaches des kürzesten Betrags ist
  const M = retry(() => { const x = randInt(rng, 2 * d + 1, 6 * d - 1); return x % d === 0 ? null : x; });
  const half = Math.floor(M / d);
  const s5 = S(`Wie viele Vektoren mit ganzzahligen Komponenten stehen senkrecht auf a und auf b, sind nicht der Nullvektor und haben höchstens den Betrag ${fm(M)}?`,
    [line("Anzahl = ", num(2 * half, [mr(half, "Auf der Geraden kann man in zwei Richtungen gehen.", 0), mr(2 * half + 1, "Der Nullvektor zählt hier nicht mit.", 0), mr(2 * (half + 1), "Der längste Vektor, den du mitzählst, ist zu lang.", 0)].filter((m) => m.value !== 2 * half), { width: 3 }))],
    "Alle passenden Vektoren liegen auf einer Geraden. Welche Vielfachen deines kürzesten Vektors sind erlaubt?",
    "Wie oft passt der kürzeste Betrag in die Grenze? Denke auch an negative Faktoren.",
    [wl("Vielfache", "Jeder passende Vektor ist ein ganzzahliges Vielfaches k · c des kürzesten Vektors.", undefined, [`|k| · ${fm(d)} ≤ ${fm(M)}`]),
      wl("Zählen", `Der Betrag von k ist höchstens ${half}. Ohne die 0 sind das ${2 * half} Vektoren.`)]);
  return { intro, steps: [s0, s2, s3, s4, s5] };
}
const rq2 = (v: number) => Math.round(v * 1e6) / 1e6;

// ===========================================================================
// knobel-qvek-schwerpunkt: Schwerpunkt rückwärts

const flat = (items: Extract<Content, { t: "figure" }>["items"], alt: string): Content => ({ t: "figure", width: 14, height: 9, items, keyAs: [], alt } as Content);
const vsum = (...vs: readonly (readonly number[])[]): Pt3 => vs.reduce<Pt3>((s, p) => addV(s, p) as Pt3, [0, 0, 0]);

function schwerpunkt(level: Level, rng: Rng) {
  if (level === 1) {
    const g = retry(() => {
      const A = randV(rng, -5, 5);
      const d = randV(rng, -3, 3);
      const B = addV(A, mulV(d, 2));
      const Sg = randV(rng, -3, 3);
      const C = subV(mulV(Sg, 3), addV(A, B));
      if (C.some((x) => Math.abs(x) > 12) || isZeroV(crossV(subV(B, A), subV(C, A)))) return null;
      return { A, B, C, Sg };
    });
    const { A, B, C, Sg } = g;
    const M = mulV(addV(A, B), 0.5);
    const pic = flat([
      { k: "polygon", points: [[1, 8], [10, 8], [13, 1]] },
      { k: "point", at: [1, 8], label: "A" }, { k: "point", at: [10, 8], label: "B" }, { k: "point", at: [13, 1], label: "C?" }, { k: "point", at: [8, 5.67], label: "S" },
    ], "Skizze eines Dreiecks ABC mit Schwerpunkt S. C ist gesucht.");
    const intro: Content[] = [text(`Von einem Dreieck ABC sind zwei Ecken bekannt: ${P("A", A)} und ${P("B", B)}. Außerdem kennt man den Schwerpunkt ${P("S", Sg)}. Die Ecke C ist verloren gegangen.`), pic];
    const s0 = guess("Ist die dritte Ecke damit eindeutig festgelegt?", ["Ja, es gibt genau einen Punkt C.", "Nein, es passen genau zwei Punkte.", "Nein, es passen unendlich viele Punkte."], 0);
    const s1 = S("Finde die Ecke C.",
      [ptInput(C, { name: "C", wrongs: [{ v: subV(subV(mulV(Sg, 2), A), B), message: "Der Mittelwert hat drei Ecken. Wie oft steckt S in der Summe der Ecken?" }, { v: subV(mulV(Sg, 2), M), message: "S liegt nicht in der Mitte zwischen C und der Seitenmitte." }], width: 3 })],
      "Der Schwerpunkt ist der Mittelwert der drei Ecken. Was ist dann die Summe der drei Ortsvektoren?",
      "Stelle die Formel für den Mittelwert nach dem Ortsvektor von C um.",
      [wl("Mittelwert", "S ist die Summe der Ecken geteilt durch 3.", undefined, ["3 · S = A + B + C"]), wl("Umstellen", "A und B abziehen.", undefined, [`C = 3 · S − A − B = ${ptTxt("", C).trim()}`])]);
    const s2 = S("Entdecke etwas: Bestimme die Mitte M von AB. Wie oft passt die Strecke MS in die Strecke SC?",
      [ptInput(M, { name: "M", wrongs: [{ v: Sg, message: "Das ist S. Gesucht ist die Mitte von A und B." }], width: 3 }),
        line("SC ist ", num(2, [mr(3, "MC ist dreimal so lang wie MS. Gefragt ist SC.", 1), mr(0.5, "Prüfe die Reihenfolge: SC ist die längere Strecke.", 1)], { width: 3 }), "-mal so lang wie MS.")],
      "Vergleiche die Vektoren von M nach S und von S nach C.",
      "Berechne beide Vektoren. Mit welcher Zahl wird aus dem einen der andere?",
      [wl("Mitte", "Mittelwert von A und B.", undefined, [`M = ${ptTxt("", M).trim()}`]), wl("Vergleich", "Die Vektoren sind Vielfache voneinander.", undefined, [`MS = ${vecTxt(subV(Sg, M))}`, `SC = ${vecTxt(subV(C, Sg))} = 2 · MS`])]);
    return { intro, steps: [s0, s1, s2] };
  }

  if (level === 2) {
    const g = retry(() => {
      const A = randV(rng, -4, 4);
      const d = randV(rng, -3, 3), e = randV(rng, -3, 3);
      if (vsum(d, e).some((x) => x % 3 !== 0) || isZeroV(crossV(d, e))) return null;
      return { A, B: addV(A, mulV(d, 2)), C: addV(A, mulV(e, 2)) };
    });
    const { A, B, C } = g;
    const mid = (p: V3, q: V3) => mulV(addV(p, q), 0.5) as V3;
    const Ma = mid(B, C), Mb = mid(A, C), Mc = mid(A, B);
    const Sg = mulV(vsum(A, B, C), 1 / 3);
    const pic = flat([
      { k: "polygon", points: [[1, 8], [13, 8], [5, 1]] },
      { k: "polygon", points: [[9, 4.5], [3, 4.5], [7, 8]], dashed: true } as never,
      { k: "point", at: [1, 8], label: "A?" }, { k: "point", at: [13, 8], label: "B?" }, { k: "point", at: [5, 1], label: "C?" },
      { k: "point", at: [9, 4.5], label: "Ma" }, { k: "point", at: [3, 4.5], label: "Mb" }, { k: "point", at: [7, 8], label: "Mc" },
    ], "Skizze eines Dreiecks ABC mit den Seitenmitten Ma, Mb und Mc. Die Ecken sind gesucht.");
    const intro: Content[] = [text(`Von einem Dreieck ABC sind nur noch die drei Seitenmitten bekannt: ${P("M_a", Ma)}, ${P("M_b", Mb)} und ${P("M_c", Mc)}. Dabei liegt $M_a$ gegenüber von A, $M_b$ gegenüber von B und $M_c$ gegenüber von C.`), pic];
    const s0 = guess("Kann man aus den drei Seitenmitten das Dreieck zurückgewinnen?", ["Ja, es gibt genau ein passendes Dreieck.", "Es passen zwei verschiedene Dreiecke.", "Es passen unendlich viele Dreiecke."], 0);
    const wr = (own: V3) => [{ v: own, message: "Das ist eine Seitenmitte. Die Ecke liegt weiter außen." }, { v: vsum(Ma, Mb, Mc), message: "Du hast alle drei addiert. Eine der Mitten muss abgezogen werden." }];
    const s1 = S("Finde die drei Ecken.",
      [ptInput(A, { name: "A", wrongs: wr(Ma), width: 3 }), ptInput(B, { name: "B", wrongs: wr(Mb), width: 3 }), ptInput(C, { name: "C", wrongs: wr(Mc), width: 3 })],
      "Sieh dir das Viereck aus A, $M_c$, $M_a$ und $M_b$ an. Was für ein Viereck ist das?",
      "Im Parallelogramm sind gegenüberliegende Seiten gleiche Vektoren. Gehe von $M_b$ aus.",
      [wl("Parallelogramm", "A, $M_c$, $M_a$ und $M_b$ bilden ein Parallelogramm.", undefined, ["A − M_b = M_c − M_a"]),
        wl("Ecken", "Nach der Ecke umstellen. Bei B und C geht es genauso.", undefined, [`A = M_b + M_c − M_a = ${ptTxt("", A).trim()}`, `B = M_a + M_c − M_b = ${ptTxt("", B).trim()}`, `C = M_a + M_b − M_c = ${ptTxt("", C).trim()}`])]);
    const s2 = S("Bestimme den Schwerpunkt S des großen Dreiecks ABC.",
      [ptInput(Sg as V3, { name: "S", wrongs: [{ v: vsum(A, B, C), message: "Das ist die Summe. Zum Mittelwert fehlt noch das Teilen." }], width: 3 })],
      "Der Schwerpunkt ist der Mittelwert der drei Ecken.",
      "Addiere die Ecken komponentenweise und teile durch 3.",
      [wl("Mittelwert", "Ecken addieren und durch 3 teilen.", undefined, [`S = ${ptTxt("", Sg).trim()}`])]);
    const s3 = S("Berechne im Kopf auch den Mittelwert von $M_a$, $M_b$ und $M_c$. Warum haben beide Dreiecke denselben Schwerpunkt?",
      [pickOne(rng, "Die Summe der drei Seitenmitten ist genauso groß wie die Summe der drei Ecken.", [
        ["Jede Seitenmitte liegt vom Schwerpunkt genauso weit entfernt wie die Ecke gegenüber.", "Vergleiche die Längen: Die Ecke ist weiter von S entfernt als die Mitte gegenüber."],
        ["Das kleine Dreieck ist nur verschoben, deshalb bleibt sein Schwerpunkt an derselben Stelle.", "Eine Verschiebung würde den Schwerpunkt mitverschieben."],
      ])],
      "Schreibe jede Seitenmitte mit den Ecken auf und addiere alle drei.",
      "Wie oft kommt jede Ecke in der Summe vor, und welchen Vorfaktor hat sie?",
      [wl("Summe", "Jede Ecke kommt zweimal mit dem Faktor ein Halb vor.", undefined, ["M_a + M_b + M_c = A + B + C"])]);
    return { intro, steps: [s0, s1, s2, s3] };
  }

  const g = retry(() => {
    const A = randV(rng, -2, 2);
    const ds = [randV(rng, -2, 2), randV(rng, -2, 2), randV(rng, -2, 2)];
    const P4: V3[] = [A, ...ds.map((d) => addV(A, mulV(d, 3)) as V3)];
    if (vsum(...P4).some((x) => x % 4 !== 0)) return null;
    if (dotV(crossV(ds[0], ds[1]), ds[2]) === 0) return null;
    return P4;
  });
  const total = vsum(...g);
  const faces = g.map((p) => mulV(subV(total, p), 1 / 3) as V3);
  const Sg = mulV(total, 1 / 4) as V3;
  const [TA, TB, TC, TD] = faces;
  const D = g[3];
  const tet: Pt3[] = [[0, 0, 0], [6, 1, 0], [2, 5, 0], [2.5, 2, 5]];
  const pic: Content = { t: "solid3d", keyAs: [], segments: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].map(([i, j]) => ({ from: tet[i], to: tet[j] })),
    points: tet.map((at, i) => ({ at, label: `${"ABCD"[i]}?` })), alt: "Skizze eines Tetraeders ABCD. Die Ecken sind gesucht." };
  const intro: Content[] = [text(`Ein Tetraeder ABCD ist verschwunden. Geblieben sind die Schwerpunkte seiner vier Seitenflächen: ${P("T_A", TA)}, ${P("T_B", TB)}, ${P("T_C", TC)} und ${P("T_D", TD)}. $T_A$ ist der Schwerpunkt der Fläche gegenüber von A, entsprechend die anderen.`), pic];
  const s0 = guess("Kann man aus diesen vier Punkten die Ecken zurückgewinnen?", ["Ja, alle vier Ecken sind eindeutig bestimmt.", "Nur den Mittelpunkt, aber nicht die Ecken.", "Nein, dafür fehlt mindestens eine Angabe."], 0);
  const s1 = S("Finde die Ecke D.",
    [ptInput(D, { name: "D", wrongs: [{ v: TD, message: "Das ist der Flächenschwerpunkt gegenüber von D." }, { v: vsum(TA, TB, TC), message: "Du hast drei Flächenschwerpunkte addiert. In dieser Summe steckt noch mehr als D." }], width: 3 })],
    "Schreibe jeden Flächenschwerpunkt mit den Ecken auf. Was passiert, wenn du alle vier addierst?",
    "Die Summe der vier Flächenschwerpunkte ist so groß wie die Summe der vier Ecken. Welche drei stecken in $3 \\cdot T_D$?",
    [wl("Alle addieren", "Jede Ecke gehört zu drei Flächen.", undefined, ["T_A + T_B + T_C + T_D = A + B + C + D"]),
      wl("Fläche ohne D", "Drei Ecken stecken in $T_D$.", undefined, ["3 · T_D = A + B + C"]),
      wl("Differenz", "Zieht man das ab, bleibt D.", undefined, [`D = T_A + T_B + T_C − 2 · T_D = ${ptTxt("", D).trim()}`])]);
  const s2 = S("Wo liegt der Schwerpunkt S des Tetraeders (Mittelwert der vier Ecken)?",
    [ptInput(Sg, { name: "S", wrongs: [{ v: total, message: "Das ist die Summe. Zum Mittelwert fehlt noch das Teilen." }], width: 3 })],
    "Brauchst du dafür wirklich alle vier Ecken?",
    "Die Summe der Ecken ist so groß wie die Summe der Flächenschwerpunkte.",
    [wl("Abkürzung", "S ist auch der Mittelwert der vier Flächenschwerpunkte.", undefined, [`S = (T_A + T_B + T_C + T_D) : 4 = ${ptTxt("", Sg).trim()}`])]);
  return { intro, steps: [s0, s1, s2] };
}

export const knobelK12VektorenBlocks: BlockDef[] = [
  blk("knobel-qvek-wuerfel", wuerfel as never),
  blk("knobel-qvek-schnitt", schnitt as never),
  blk("knobel-qvek-rechtwinklig", rechtwinklig as never),
  blk("knobel-qvek-senkrecht", senkrecht as never),
  blk("knobel-qvek-schwerpunkt", schwerpunkt as never),
];
