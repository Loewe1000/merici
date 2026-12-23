// Klasse 7 · Kapitel 5 · Abschnitt „Knobeln und Spielen“: Knobelaufgaben zu geometrischen Konstruktionen.
// Siehe docs/plan-knobeln/KLASSE-7-8.md. Die Konstruktionen selbst (Zirkel, Geodreieck) stehen im Kapitel; hier wird mit
// Winkeln, Koordinaten und Auswahlfragen geknobelt, damit jede Antwort automatisch geprüft werden kann.

import type { Content, FigureItem, GridPointGap, Pt, Step } from "../types";
import {
  ALL, block, choiceBal, choiceM, coin, fmt, type Inline, mk, multiChoiceM, pick, randInt, retry, sample, selectM, sgap, shuffle, step, table, text,
  type BlockDef, type Draft, type Level, type Rng,
} from "./util-f7-knobel";

const deg = (x: number) => (x * Math.PI) / 180;
const gd = (v: number, extra: Parameters<typeof sgap>[1] = {}) => sgap(v, { width: 4, decimal: !Number.isInteger(v), unit: "°", ...extra });
const gs = (v: number, extra: Parameters<typeof sgap>[1] = {}) => sgap(v, { width: 3, ...extra });

// ===========================================================================
// knobel-kons-umkreis: Wo liegt der Umkreismittelpunkt?

type Kind = 0 | 1 | 2; // 0 = spitzwinklig, 1 = rechtwinklig, 2 = stumpfwinklig
const POS = ["im Dreieck", "auf einer Seite", "außerhalb des Dreiecks"];

function cosAt(P: Pt, Q: Pt, R: Pt): number {
  const u: Pt = [Q[0] - P[0], Q[1] - P[1]], v: Pt = [R[0] - P[0], R[1] - P[1]];
  return (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v));
}

function coordTriangle(rng: Rng, kind: Kind): [Pt, Pt, Pt] {
  if (kind === 1) {
    const p = randInt(rng, 3, 7), q = randInt(rng, 3, 7);
    const base: Pt[] = [[0, 0], [p, 0], [0, q]];
    const turn = randInt(rng, 0, 3), mirror = coin(rng);
    const pts = base.map(([x, y]) => { let a = x, b = y; for (let i = 0; i < turn; i++) [a, b] = [-b, a]; return [mirror ? -a : a, b] as Pt; });
    const mx = Math.min(...pts.map((p0) => p0[0])), my = Math.min(...pts.map((p0) => p0[1]));
    const ox = randInt(rng, 1, 3), oy = randInt(rng, 1, 3);
    return pts.map(([x, y]) => [x - mx + ox, y - my + oy] as Pt) as [Pt, Pt, Pt];
  }
  return retry(() => {
    const pts: Pt[] = [0, 1, 2].map(() => [randInt(rng, 1, 10), randInt(rng, 1, 10)] as Pt);
    const area = Math.abs((pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[2][0] - pts[0][0]) * (pts[1][1] - pts[0][1])) / 2;
    if (area < (kind === 0 ? 14 : 8)) return null;
    const cs = [cosAt(pts[0], pts[1], pts[2]), cosAt(pts[1], pts[0], pts[2]), cosAt(pts[2], pts[0], pts[1])];
    if (cs.some((c) => Math.abs(c) < 0.12)) return null;
    if (kind === 0 && cs.every((c) => c > 0.15)) return pts as [Pt, Pt, Pt];
    if (kind === 2 && cs.some((c) => c < -0.25)) return pts as [Pt, Pt, Pt];
    return null;
  });
}

function umkreis(level: Level, rng: Rng): Draft {
  if (level === 1) return umkreisBild(rng);
  if (level === 2) return umkreisWinkel(rng);
  return umkreisTabelle(rng);
}

function umkreisBild(rng: Rng): Draft {
  const kind = pick(rng, [0, 1, 2]) as Kind;
  const tri = coordTriangle(rng, kind);
  const board: Content = { t: "coord", xMax: 12, yMax: 12, polygons: [{ points: tri, fill: false }], points: tri.map((p, i) => ({ at: p, label: "ABC"[i] })) };
  const posChoice: Content = {
    t: "choice", options: POS, answer: [kind === 0 ? 0 : kind === 1 ? 1 : 2],
    mistakes: [0, 1, 2].filter((i) => i !== (kind === 0 ? 0 : kind === 1 ? 1 : 2)).map((i) => ({
      option: i, message: i === 0
        ? "Der Mittelpunkt läge nur dann im Dreieck, wenn alle drei Winkel kleiner als 90° sind. Schätze den größten Winkel: Stimmt das hier?"
        : i === 1
          ? "Der Mittelpunkt läge nur dann auf einer Seite, wenn ein Winkel genau 90° ist. Lege eine Gitterecke an den größten Winkel: Passt er?"
          : "Der Mittelpunkt läge nur dann außerhalb, wenn ein Winkel größer als 90° ist. Vergleiche den größten Winkel mit einer Gitterecke.",
    })),
  };
  const ANGLE = ["Alle drei Winkel sind kleiner als 90°.", "Ein Winkel ist genau 90°.", "Ein Winkel ist größer als 90°.", "Alle drei Seiten sind gleich lang."];
  const reason = choiceM(rng, ANGLE[kind], ANGLE.filter((_, i) => i !== kind), (option) => option === ANGLE[3]
    ? "Zähle die Kästchen der Seiten nach. Haben alle drei Seiten dieselbe Länge?"
    : option === ANGLE[1] ? "Lege die Ecke eines Geodreiecks oder einer Gitterecke an den größten Winkel. Passt er genau?"
      : option === ANGLE[2] ? "Vergleiche den größten Winkel mit einem rechten Winkel einer Gitterecke. Ist er wirklich größer?"
        : "Prüfe den größten Winkel: Ist er wirklich kleiner als ein rechter Winkel?", 4);
  return {
    intro: [text("Der Umkreis eines Dreiecks geht durch alle drei Ecken. Sein Mittelpunkt liegt gleich weit von allen Ecken entfernt.")],
    steps: [
      { ...step("Wo liegt der Mittelpunkt des Umkreises dieses Dreiecks?", [board, posChoice],
        "Der Umkreismittelpunkt ist der Schnittpunkt der Mittelsenkrechten. Schätze: Wie groß ist der größte Winkel des Dreiecks?",
        kind === 0 ? "Alle Winkel sind kleiner als 90°. Dann liegt der Umkreismittelpunkt im Dreieck."
          : kind === 1 ? "Ein Winkel ist genau 90°. Dann liegt der Umkreismittelpunkt in der Mitte der Hypotenuse, also auf einer Seite."
            : "Ein Winkel ist größer als 90°. Dann liegt der Umkreismittelpunkt außerhalb des Dreiecks."),
        hintRetry: "Zeichne dir die Mittelsenkrechten von zwei Seiten ein, oder prüfe den größten Winkel mit der Gitterecke." },
      step("Woran erkennst du das?", [reason],
        "Der größte Winkel entscheidet, wo der Mittelpunkt liegt. Wie groß ist er hier?",
        `${ANGLE[kind]}; Deshalb liegt der Mittelpunkt ${POS[kind === 0 ? 0 : kind === 1 ? 1 : 2]}.`),
    ],
  };
}

/** zwei Winkel und der dritte aus der Winkelsumme, die Art des Dreiecks steht fest */
function anglesFor(rng: Rng, kind: Kind): [number, number, number] {
  if (kind === 1) { const a = pick(rng, [20, 25, 30, 35, 40, 50, 55, 60, 65, 70]); return [a, 90 - a, 90]; }
  if (kind === 2) { const a = pick(rng, [15, 20, 25, 30, 35, 40]), b = pick(rng, [15, 20, 25, 30, 35, 40, 45]); return [a, b, 180 - a - b]; }
  return retry(() => { const a = pick(rng, [45, 50, 55, 60, 65, 70]), b = pick(rng, [45, 50, 55, 60, 65, 70, 75]); const c = 180 - a - b; return c > 40 && c < 85 ? [a, b, c] : null; }) as [number, number, number];
}

const GREEK = ["α", "β", "γ"];

function umkreisWinkel(rng: Rng): Draft {
  const kind = pick(rng, [0, 1, 2]) as Kind;
  const angles = anglesFor(rng, kind);
  const order = shuffle(rng, [0, 1, 2]); // order[2] = gesuchter Winkel
  const unknown = order[2];
  const given = [order[0], order[1]].sort();
  const full = shuffle(rng, angles) as [number, number, number];
  const posIdx = kind;
  const posChoice: Content = {
    t: "choice", options: POS, answer: [posIdx],
    mistakes: [0, 1, 2].filter((i) => i !== posIdx).map((i) => ({
      option: i,
      message: "Der Umkreismittelpunkt hängt vom größten Winkel ab. Vergleiche ihn mit 90°.",
    })),
  };
  const steps: Step[] = [
    { ...step("Berechne den dritten Winkel.",
      [text(`${GREEK[unknown]} = `, gd(full[unknown], { mistakes: [mk(full[given[0]] + full[given[1]], "Das ist die Summe der beiden bekannten Winkel. Die drei Winkel ergeben zusammen 180°.")] }))],
      "In jedem Dreieck ergeben die drei Winkel zusammen 180°. Wie viel Grad haben die beiden gegebenen Winkel zusammen?",
      `Die Winkelsumme im Dreieck ist 180°. ${GREEK[given[0]]} + ${GREEK[given[1]]} = ${fmt(full[given[0]])}° + ${fmt(full[given[1]])}° = ${fmt(full[given[0]] + full[given[1]])}°.; ${GREEK[unknown]} = 180° − ${fmt(full[given[0]] + full[given[1]])}° = ${fmt(full[unknown])}°.`),
      hintRetry: `Addiere die beiden bekannten Winkel ${fmt(full[given[0]])}° und ${fmt(full[given[1]])}°. Wie viel fehlt dann bis 180°?` },
    step("Wo liegt der Mittelpunkt des Umkreises?", [posChoice],
      "Der größte Winkel entscheidet. Ist er kleiner als, genau gleich oder größer als 90°?",
      kind === 0 ? "Alle Winkel sind kleiner als 90°, der Mittelpunkt liegt im Dreieck."
        : kind === 1 ? "Ein Winkel ist 90°, der Mittelpunkt liegt auf der Seite gegenüber dem rechten Winkel."
          : "Ein Winkel ist größer als 90°, der Mittelpunkt liegt außerhalb."),
  ];
  if (kind === 1) {
    const right = full.indexOf(90);
    const sideNames = ["a", "b", "c"];
    const sideChoice = choiceM(rng, `Seite ${sideNames[right]}`, sideNames.filter((_, i) => i !== right).map((s) => `Seite ${s}`), (option) =>
      `Die ${option.toLowerCase()} liegt dem Winkel ${GREEK[sideNames.indexOf(option.slice(-1))]} gegenüber. Welcher Winkel ist ${fmt(90)}°, und welche Seite liegt ihm gegenüber?`.replace("Die seite", "Die Seite"), 3);
    steps.push({ ...step("Auf welcher Seite liegt der Mittelpunkt?", [sideChoice],
      "Welcher Winkel ist 90°, und welche Seite liegt ihm gegenüber? Was ist diese Seite für den Umkreis?",
      `Der Winkel ${GREEK[right]} ist 90°. Ihm liegt die Seite ${sideNames[right]} gegenüber.; Nach dem Satz des Thales ist die Hypotenuse ein Durchmesser des Umkreises, sein Mittelpunkt liegt in ihrer Mitte.`),
      showIf: { step: 1, equals: [1] } });
  }
  return {
    intro: [text(`Ein Dreieck ABC hat die Winkel ${GREEK[given[0]]} = ${fmt(full[given[0]])}° und ${GREEK[given[1]]} = ${fmt(full[given[1]])}°. Die Seite a liegt dem Winkel α gegenüber, b dem Winkel β und c dem Winkel γ.`)],
    steps,
  };
}

function umkreisTabelle(rng: Rng): Draft {
  const kinds = shuffle(rng, [1, pick(rng, [0, 2]), 0, 2] as Kind[]);
  const rows = kinds.map((kind, i) => {
    const angles = shuffle(rng, anglesFor(rng, kind)) as [number, number, number];
    const unknown = randInt(rng, 0, 2);
    const known = [0, 1, 2].filter((k) => k !== unknown);
    return { kind, angles, unknown, known, idx: i };
  });
  const body: Inline[][][] = rows.map((r) => [
    [`Dreieck ${r.idx + 1}`],
    [`${GREEK[r.known[0]]} = ${fmt(r.angles[r.known[0]])}°, ${GREEK[r.known[1]]} = ${fmt(r.angles[r.known[1]])}°`],
    [`${GREEK[r.unknown]} = `, gd(r.angles[r.unknown], { mistakes: [mk(r.angles[r.known[0]] + r.angles[r.known[1]], "Das ist die Summe der beiden bekannten Winkel. Die drei Winkel ergeben zusammen 180°.")] })],
    [selectM(POS, r.kind, () => "Prüfe den größten Winkel des Dreiecks: Ist er kleiner als, genau gleich oder größer als 90°?")],
  ]);
  const grid: Content = { t: "table", head: [[""], ["gegeben"], ["gesucht"], ["Mittelpunkt des Umkreises liegt …"]], rows: body };
  const right = rows.find((r) => r.kind === 1)!;
  const r = pick(rng, [2, 2.5, 3, 3.5, 4, 5, 6]);
  const sideName = ["a", "b", "c"][right.angles.indexOf(90)];
  return {
    intro: [text("Vier Dreiecke sind nur durch zwei Winkel beschrieben. Eines von ihnen ist rechtwinklig. Du bestimmst den dritten Winkel und die Lage des Umkreismittelpunkts. Die Seite a liegt dem Winkel α gegenüber, b dem Winkel β und c dem Winkel γ.")],
    steps: [
      { ...step("Berechne jeweils den dritten Winkel und wähle die Lage des Umkreismittelpunkts.", [grid],
        "Der dritte Winkel ergibt sich aus der Winkelsumme 180°. Danach entscheidet der größte Winkel über die Lage.",
        "Die Winkelsumme ist 180°. Ist der größte Winkel kleiner als 90°, liegt der Mittelpunkt im Dreieck, ist er 90°, auf einer Seite, ist er größer, außerhalb."),
        hintRetry: "Rechne bei jedem Dreieck zuerst die beiden bekannten Winkel zusammen. Wie viel fehlt bis 180°?" },
      { ...step(`Der Umkreis des rechtwinkligen Dreiecks hat den Radius ${fmt(r)} cm. Wie lang ist die Seite ${sideName}?`,
        [text(`${sideName} = `, sgap(2 * r, { width: 4, decimal: true, unit: "cm", mistakes: [mk(r, "Das ist nur der Radius. Die Seite gegenüber dem rechten Winkel ist ein Durchmesser des Umkreises.")] }))],
        `Welche Seite liegt dem rechten Winkel gegenüber? Was ist sie für den Umkreis?`,
        `Die Seite ${sideName} liegt dem rechten Winkel gegenüber, sie ist die Hypotenuse.; Nach dem Satz des Thales ist die Hypotenuse ein Durchmesser: ${sideName} = 2 · ${fmt(r)} cm = ${fmt(2 * r)} cm.`),
        hintRetry: `Ein Durchmesser ist doppelt so lang wie der Radius ${fmt(r)} cm. Gehört die Seite ${sideName} zu einem Durchmesser?` },
    ],
  };
}

// ===========================================================================
// knobel-kons-thales: Der Satz des Thales in Zahlen

function thales(level: Level, rng: Rng): Draft {
  // Ausgangswert: Stufe 1 der Mittelpunktswinkel AMC, Stufe 2 der Winkel α, Stufe 3 der Mittelpunktswinkel BMC
  const alpha = retry(() => { const v = randInt(rng, 12, 78); return v === 45 ? null : v; });
  const amc = 180 - 2 * alpha, bmc = 2 * alpha, beta = 90 - alpha;
  const R = 5;
  const ox = R + 2, oy = R + 2;
  const M: Pt = [ox, oy], A: Pt = [ox - R, oy], B: Pt = [ox + R, oy];
  const theta = deg(bmc); // Winkel von MB nach MC, gegen den Uhrzeigersinn (y nach unten: Minus)
  const C: Pt = [ox + R * Math.cos(theta), oy - R * Math.sin(theta)];
  const given = level === 1 ? { name: "∠AMC", value: amc } : level === 2 ? { name: "α", value: alpha } : { name: "∠BMC", value: bmc };
  const items: FigureItem[] = [
    { k: "circle", center: M, r: R, dashed: true, color: "muted" } as FigureItem,
    { k: "segment", from: A, to: B }, { k: "segment", from: A, to: C }, { k: "segment", from: C, to: B }, { k: "segment", from: M, to: C, dashed: true },
    { k: "point", at: A, label: "A" }, { k: "point", at: B, label: "B" }, { k: "point", at: M, label: "M" }, { k: "point", at: C, label: "C" },
  ];
  const label = `${given.value}°`;
  if (level === 1) items.push({ k: "angle", at: M, a: A, b: C, label } as FigureItem);
  if (level === 2) items.push({ k: "angle", at: A, a: B, b: C, label } as FigureItem);
  if (level === 3) items.push({ k: "angle", at: M, a: B, b: C, label } as FigureItem);
  const fig: Content = { t: "figure", width: 2 * R + 4, height: R + 4, grid: false, items } as Content;
  type G = { text: string; value: number; hint: string; why: string; kind: "apex" | "supp" | "base" };
  const hApex = "Das Dreieck AMC ist gleichschenklig, weil MA und MC Radien sind. Wie groß ist dann der Winkel an der Spitze M?";
  const hSupp = "A, M und B liegen auf einer Geraden. Wie groß sind ∠AMC und ∠BMC zusammen?";
  const hAlpha = "MA und MC sind Radien, also gleich lang. Was weißt du dann über die Winkel bei A und C im Dreieck AMC?";
  const hBeta = "MB und MC sind Radien, also gleich lang. Was weißt du dann über die Winkel bei B und C im Dreieck BMC?";
  const list: G[] = level === 1
    ? [
      { text: "∠BMC", value: bmc, kind: "supp", hint: hSupp, why: `∠BMC = 180° − ${fmt(amc)}° = ${fmt(bmc)}°` },
      { text: "α", value: alpha, kind: "base", hint: hAlpha, why: `α = (180° − ${fmt(amc)}°) : 2 = ${fmt(alpha)}°` },
      { text: "β", value: beta, kind: "base", hint: hBeta, why: `β = (180° − ${fmt(bmc)}°) : 2 = ${fmt(beta)}°` },
    ]
    : level === 2
      ? [
        { text: "∠AMC", value: amc, kind: "apex", hint: hApex, why: `∠AMC = 180° − 2 · ${fmt(alpha)}° = ${fmt(amc)}°` },
        { text: "∠BMC", value: bmc, kind: "supp", hint: hSupp, why: `∠BMC = 180° − ${fmt(amc)}° = ${fmt(bmc)}°` },
        { text: "β", value: beta, kind: "base", hint: hBeta, why: `β = (180° − ${fmt(bmc)}°) : 2 = ${fmt(beta)}°` },
      ]
      : [
        { text: "∠AMC", value: amc, kind: "supp", hint: hSupp, why: `∠AMC = 180° − ${fmt(bmc)}° = ${fmt(amc)}°` },
        { text: "α", value: alpha, kind: "base", hint: hAlpha, why: `α = (180° − ${fmt(amc)}°) : 2 = ${fmt(alpha)}°` },
        { text: "β", value: beta, kind: "base", hint: hBeta, why: `β = (180° − ${fmt(bmc)}°) : 2 = ${fmt(beta)}°` },
      ];
  const lines: Content[] = list.map((g) => text(`${g.text} = `, gd(g.value, { mistakes: (
    g.kind === "base" ? [mk(2 * g.value, "Das ist die Summe der beiden Basiswinkel. Beide sind gleich groß, also teile sie auf.")]
      : g.kind === "supp" ? [mk(given.value, "Das ist der Winkel aus der Angabe. Die beiden Winkel an M ergänzen sich zu 180°, weil A, M und B auf einer Geraden liegen.")]
        : [mk(180 - alpha, "Im gleichschenkligen Dreieck gibt es zwei gleich große Basiswinkel. Ziehe beide von 180° ab.")]
  ).filter((m) => Math.abs(m.value - g.value) > 1e-9) })));
  const why = choiceBal(rng, "γ besteht aus α und β, und α + β + γ = 180° ergibt γ = 90°.", [
    "Jeder Winkel in einem Halbkreis ist rund, deshalb 90°.",
    "Das große Dreieck ist gleichschenklig, deshalb sind beide Basiswinkel gleich und γ ist 90°.",
    "Weil C auf dem Kreis um M liegt, ist jeder Winkel an C ein rechter Winkel, und das gilt auch dann, wenn A und B keinen Durchmesser bilden.",
    "α und β sind immer 45°, deshalb ist γ 90°.",
    "Das gilt nur, wenn C genau über M liegt.",
    "Die Basiswinkel α und β sind immer gleich groß, nämlich α = β = 45°, deshalb ergeben sie zusammen immer 90° und der Winkel γ bei C ist ein rechter Winkel.",
  ], (option) => option.startsWith("Jeder Winkel")
    ? "Das erklärt nichts. Rechne nach: Welche Winkel stecken in γ, und was ergeben die drei Winkel des großen Dreiecks?"
    : option.startsWith("Das große Dreieck")
      ? "Prüfe mit deinen Winkeln: Sind α und β gleich groß? Welche Winkel sind in einem gleichschenkligen Dreieck gleich?"
      : option.startsWith("Die Basiswinkel") || option.startsWith("α und β sind immer")
        ? "α und β sind nicht immer gleich groß. Prüfe das mit deinen Winkeln von oben."
        : option.startsWith("Weil C auf dem Kreis")
          ? "Liegen A und B nicht auf einem Durchmesser, ist der Winkel bei C nicht 90°. Welche Rolle spielt der Mittelpunkt M auf der Strecke AB?"
          : "C kann überall auf dem Halbkreis liegen und muss nicht über M sein. Woran liegt es dann?", 4);
  return {
    intro: [text("A und B sind die Enden eines Durchmessers. M ist der Mittelpunkt des Kreises. C liegt auf dem Kreis. Du untersuchst die Winkel im Dreieck ABC.")],
    steps: [
      { ...step(`Bestimme die drei Winkel. Gegeben ist ${given.name} = ${label}.`, [fig, ...lines],
        `Die Strecken MA, MB und MC sind Radien, also gleich lang. Was folgt für die Dreiecke AMC und BMC?`,
        list.map((g, gi) => `${g.kind === "supp" ? "A, M und B liegen auf einer Geraden, die beiden Winkel an M ergeben zusammen 180°." : g.kind === "apex" ? "Das Dreieck AMC ist gleichschenklig, die Winkelsumme ist 180°."   : list.slice(0, gi).some((q) => q.kind === "base") ? "Ebenso sind hier die beiden Basiswinkel gleich groß." : "Das Dreieck ist gleichschenklig (zwei Radien), die beiden Basiswinkel sind gleich groß."} ${g.why}.`).join("; ")),
        hintRetry: list[0].hint },
      { ...step("Der Winkel bei C besteht aus zwei Teilwinkeln. Bestimme sie und danach den Winkel ACB.",
        [text("∠ACM = ", gd(alpha, { mistakes: [mk(amc, "Das ist der Winkel an der Spitze M. ∠ACM ist ein Basiswinkel im Dreieck AMC.")].filter((m) => m.value !== alpha) })), text("∠MCB = ", gd(beta, { mistakes: [mk(bmc, "Das ist der Winkel an der Spitze M. ∠MCB ist ein Basiswinkel im Dreieck BMC.")].filter((m) => m.value !== beta) })),
          text("∠ACB = ", gd(90, { mistakes: [mk(alpha, "Das ist nur ein Teilwinkel. Der Winkel bei C besteht aus den beiden Teilwinkeln."), mk(beta, "Das ist nur ein Teilwinkel. Der Winkel bei C besteht aus den beiden Teilwinkeln.")] }))],
        "∠ACM ist ein Basiswinkel im gleichschenkligen Dreieck AMC, ∠MCB einer im Dreieck BMC. Mit welchen Winkeln aus Schritt 1 hängen sie zusammen?",
        `∠ACM ist ein Basiswinkel im Dreieck AMC und so groß wie α, also ${fmt(alpha)}°.; ∠MCB ist ein Basiswinkel im Dreieck BMC und so groß wie β, also ${fmt(beta)}°.; Der Winkel bei C besteht aus beiden Teilwinkeln: ${fmt(alpha)}° + ${fmt(beta)}° = 90°.`),
        hintRetry: "Basiswinkel im gleichschenkligen Dreieck sind gleich groß. Welche zwei Winkel in der Zeichnung sind Basiswinkel zum Winkel bei A, welche zum Winkel bei B?" },
      step("Warum ergibt sich immer 90°, egal wo C auf dem Halbkreis liegt?", [why],
        "Schau auf die Winkel des großen Dreiecks ABC: α, β und γ. Was ergeben sie zusammen? Was ist γ in α und β ausgedrückt?",
        "Der Winkel γ besteht aus α und β. Die drei Winkel des Dreiecks ABC ergeben α + β + γ = 180°.; Mit γ = α + β folgt 2 · (α + β) = 180°, also α + β = 90° und γ = 90°."),
    ],
  };
}

// ===========================================================================
// knobel-kons-schwerpunkt: Das Verhältnis 2 zu 1 mit Koordinaten

function schwerpunkt(level: Level, rng: Rng): Draft {
  const lim = level === 3 ? 6 : 5;
  const { A, B, C, S } = retry(() => {
    const sx = randInt(rng, -2, 2), sy = randInt(rng, -2, 2);
    const same = (v: number, ref: number) => (((v - ref) % 2) + 2) % 2 === 0;
    const mkp = (): Pt => retry(() => { const x = randInt(rng, -lim, lim), y = randInt(rng, -lim, lim); return same(x, sx) && same(y, sy) ? ([x, y] as Pt) : null; });
    const a = mkp(), b = mkp();
    const c: Pt = [3 * sx - a[0] - b[0], 3 * sy - a[1] - b[1]];
    if (Math.abs(c[0]) > lim + 1 || Math.abs(c[1]) > lim + 1) return null;
    const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
    if (area < 6) return null;
    if (a[0] === b[0] && a[1] === b[1]) return null;
    return { A: a, B: b, C: c, S: [sx, sy] as Pt };
  });
  const Ma: Pt = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2];
  const Mb: Pt = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2];
  const win = { xMin: -8, xMax: 8, yMin: -8, yMax: 8 };
  const board = (withC: boolean, withS: boolean, withM: boolean): Content => ({
    t: "coord", ...win,
    polygons: withC ? [{ points: [A, B, C], fill: false }] : [],
    lines: withC ? [] : [{ points: [A, B] as Pt[], dashed: false, color: "muted" as const }],
    points: [
      { at: A, label: "A" }, { at: B, label: "B" }, ...(withC ? [{ at: C, label: "C" }] : []),
      ...(withS ? [{ at: S, label: "S", place: "se" as const }] : []),
      ...(withM ? [{ at: Ma, label: "M", place: "nw" as const }] : []),
    ],
  } as Content);
  const P = (p: Pt) => `(${fmt(p[0])} | ${fmt(p[1])})`;
  const pairGaps = (name: string, v: Pt, wrong: (Pt | null)[] = [], msg = ""): Content =>
    text(`${name} = (`, gs(v[0], { mistakes: wrong.filter((w): w is Pt => !!w).map((w) => mk(w[0], msg)) }), " | ", gs(v[1], { mistakes: wrong.filter((w): w is Pt => !!w).map((w) => mk(w[1], msg)) }), ")");
  const steps: Step[] = [];
  if (level === 1) {
    steps.push(
      { ...step("Bestimme die Mitte M der Seite BC.", [pairGaps("M", Ma, [B, C], "Das ist ein Eckpunkt der Seite. Gesucht ist die Mitte zwischen B und C.")],
        "Die Mitte liegt genau zwischen den Koordinaten von B und C. Wie berechnest du sie für die x-Koordinate?",
        `Die Mitte hat den Mittelwert der Koordinaten: x = (${fmt(B[0])} + ${C[0] < 0 ? `(${fmt(C[0])})` : fmt(C[0])}) : 2 = ${fmt(Ma[0])}, y = (${fmt(B[1])} + ${C[1] < 0 ? `(${fmt(C[1])})` : fmt(C[1])}) : 2 = ${fmt(Ma[1])}.`),
        hintRetry: `Addiere die x-Koordinaten von B und C und halbiere. Mache dasselbe mit den y-Koordinaten.` },
      { ...step("Wie weit geht man von A nach M?", [text("nach rechts: ", gs(Ma[0] - A[0])), text("nach oben: ", gs(Ma[1] - A[1]))],
        "Ziehe die Koordinaten von A von denen von M ab. Ein negativer Wert heißt nach links oder nach unten.",
        `Von A = ${P(A)} nach M = ${P(Ma)}: x ändert sich um ${fmt(Ma[0] - A[0])}, y um ${fmt(Ma[1] - A[1])}.`),
        hintRetry: `Rechne x von M minus x von A: ${fmt(Ma[0])} − ${A[0] < 0 ? `(${fmt(A[0])})` : fmt(A[0])}.` },
      { ...step("Der Schwerpunkt S ist eingezeichnet. Wie weit geht man von A nach S, und wie weit von S nach M?",
        [text("A nach S, nach rechts: ", gs(S[0] - A[0])), text("A nach S, nach oben: ", gs(S[1] - A[1])), text("S nach M, nach rechts: ", gs(Ma[0] - S[0])), text("S nach M, nach oben: ", gs(Ma[1] - S[1]))],
        "Lies die Koordinaten von S im Koordinatensystem ab. Ziehe dann die Koordinaten des Anfangspunkts von denen des Endpunkts ab.",
        `S hat die Koordinaten ${P(S)}.; Von A nach S ändert sich x um ${fmt(S[0] - A[0])} und y um ${fmt(S[1] - A[1])}, von S nach M um ${fmt(Ma[0] - S[0])} und ${fmt(Ma[1] - S[1])}.`),
        hintRetry: "Rechne für jeden Weg: Koordinate des Endpunkts minus Koordinate des Anfangspunkts, getrennt für x und y." },
      { ...step("Vergleiche die beiden Wege. In welchem Verhältnis teilt S die Strecke AM? Schreibe das Verhältnis AS : SM mit möglichst kleinen ganzen Zahlen.",
        [text("AS : SM = ", gs(2, { width: 2, mistakes: [mk(1, "Vergleiche die Länge von AS mit der von SM. Der Abschnitt AS steht vorn.")] }), " : ", gs(1, { width: 2, mistakes: [mk(2, "Vergleiche die Länge von AS mit der von SM. Der Abschnitt SM steht hinten.")] }))],
        "Wie oft passt der Weg von S nach M in den Weg von A nach S? Kürze, bis die Zahlen möglichst klein sind.",
        "Der Weg von A nach S ist doppelt so lang wie der Weg von S nach M.; Das Verhältnis ist 2 : 1."),
        hintRetry: "Vergleiche die x-Schritte: Wie oft passt der Schritt von S nach M in den Schritt von A nach S?" },
    );
  } else if (level === 2) {
    const mean = choiceM(rng, "S ist der Mittelwert der Koordinaten der drei Ecken.", [
      "S ist der Mittelwert der Koordinaten von A und B.",
      "S liegt immer in der Mitte einer Seite.",
      "S hat dieselben Koordinaten wie eine der Ecken.",
    ], (option) => option.startsWith("S ist der Mittelwert der Koordinaten von A")
      ? "Prüfe mit den Zahlen: Was ergibt (x_A + x_B) : 2, und stimmt das mit x_S überein?"
      : option.startsWith("S liegt immer")
        ? "Die Mitte einer Seite ist M. Liegt S dort? Vergleiche die Koordinaten."
        : "Vergleiche die Koordinaten von S mit denen von A, B und C.", 4);
    steps.push(
      { ...step("Bestimme die Mitte M der Seite BC und den Schwerpunkt S. S liegt auf der Seitenhalbierenden AM, von A aus auf zwei Dritteln des Weges zu M.", [pairGaps("M", Ma, [B, C], "Das ist ein Eckpunkt der Seite. Gesucht ist die Mitte zwischen B und C."), pairGaps("S", S, [Ma], "Das ist die Mitte der Seite. S liegt zwei Drittel des Weges von A entfernt.")],
        "Die Mitte ist der Mittelwert. S liegt auf dem Weg von A nach M zwei Drittel von A entfernt.",
        `M = ${P(Ma)}.; Der Weg von A nach M ist (${fmt(Ma[0] - A[0])} | ${fmt(Ma[1] - A[1])}). Zwei Drittel davon führen von A = ${P(A)} nach S = ${P(S)}.`),
        hintRetry: "Teile den Weg von A nach M in drei gleiche Teile und gehe zwei Teile von A aus." },
      { ...step("Rechne die x-Koordinaten der drei Ecken zusammen und teile die Summe durch 3. Vergleiche das Ergebnis mit der x-Koordinate von S.",
        [text("x_A + x_B + x_C = ", gs(A[0] + B[0] + C[0])), text("Summe : 3 = ", gs((A[0] + B[0] + C[0]) / 3))],
        "Addiere die x-Koordinaten von A, B und C. Teile die Summe danach durch 3. Achte auf negative Zahlen.",
        `Die Summe der x-Koordinaten ist ${fmt(A[0])} + ${B[0] < 0 ? `(${fmt(B[0])})` : fmt(B[0])} + ${C[0] < 0 ? `(${fmt(C[0])})` : fmt(C[0])} = ${fmt(A[0] + B[0] + C[0])}.; Durch 3 geteilt ergibt das ${fmt(S[0])}, genau die x-Koordinate von S.`),
        hintRetry: `Rechne zuerst ${fmt(A[0])} + ${B[0] < 0 ? `(${fmt(B[0])})` : fmt(B[0])}. Addiere danach die x-Koordinate von C.` },
      step("Was fällt auf?", [mean],
        "Vergleiche die beiden Zahlen aus dem letzten Schritt. Was bedeutet es, wenn die Summe das Dreifache von x_S ist?",
        `Weil x_A + x_B + x_C = 3 · x_S ist, gilt x_S = (x_A + x_B + x_C) : 3.; Das gilt auch für y. S ist also der Mittelwert der Koordinaten der drei Ecken.`),
    );
  } else {
    const rowOf = (name: string, value: Pt): string => `${name} = ${P(value)}`;
    const why = choiceBal(rng, "Rechne 3 · S − A − B, denn S ist der Mittelwert von A, B und C.", [
      "Rechne S − A − B, denn S liegt zwischen den Ecken.",
      "Rechne 2 · S − A, denn S teilt die Strecke im Verhältnis 2 : 1.",
      "Rechne A + B − S, denn C liegt gegenüber von S.",
      "Rechne 3 · S − A.",
      "Rechne (S − A − B) · 3, denn zuerst zieht man die bekannten Ecken ab und dann multipliziert man mit der Zahl der Ecken.",
    ], (option) => option.startsWith("Rechne S")
      ? "Der Mittelwert ist (A + B + C) : 3. Löse diese Gleichung nach C auf."
      : option.startsWith("Rechne 2")
        ? "Prüfe die Rechnung mit der Probe: Kommt mit dem C, das du so erhältst, (A + B + C) : 3 = S heraus?"
        : "Löse (A + B + C) : 3 = S nach C auf. Mit welcher Zahl musst du S zuerst multiplizieren?", 4);
    steps.push(
      { ...step(`Von einem Dreieck ABC kennst du ${rowOf("A", A)}, ${rowOf("B", B)} und den Schwerpunkt ${rowOf("S", S)}. Bestimme C.`, [{
        t: "coord", ...win, points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: S, label: "S", place: "se" as const }],
      } as Content, pairGaps("C", C, [S, [A[0] + B[0] - S[0], A[1] + B[1] - S[1]]], "Prüfe mit der Probe: Ist (A + B + C) : 3 = S?")],
        "S ist der Mittelwert der Koordinaten von A, B und C. Wie viel ergeben x_A + x_B + x_C zusammen, wenn x_S der Mittelwert ist?",
        `Es gilt x_S = (x_A + x_B + x_C) : 3, also x_A + x_B + x_C = 3 · x_S = ${fmt(3 * S[0])}.; x_C = ${fmt(3 * S[0])} − ${A[0] < 0 ? `(${fmt(A[0])})` : fmt(A[0])} − ${B[0] < 0 ? `(${fmt(B[0])})` : fmt(B[0])} = ${fmt(C[0])}, ebenso y_C = ${fmt(C[1])}.`),
        hintRetry: `Berechne 3 · x_S = 3 · ${S[0] < 0 ? `(${fmt(S[0])})` : fmt(S[0])}. Davon ziehst du x_A und x_B ab.` },
      step("Welche Rechnung führt immer zu C?", [why],
        "Schreibe den Mittelwert von x_A, x_B und x_C auf und löse nach x_C auf.",
        "Aus S = (A + B + C) : 3 folgt 3 · S = A + B + C.; Also ist C = 3 · S − A − B, getrennt für x und y."),
    );
  }
  void Mb; void table; void board;
  const intro = level === 3 ? "S ist der Schwerpunkt eines Dreiecks, also der Schnittpunkt seiner Seitenhalbierenden." : level === 1 ? "Die Seitenhalbierende von A geht von A zur Mitte M der Seite BC. Der Schwerpunkt S ist der Schnittpunkt der Seitenhalbierenden und im Koordinatensystem eingezeichnet." : "Die Seitenhalbierende von A geht von A zur Mitte M der Seite BC. Der Schwerpunkt S ist der Schnittpunkt der Seitenhalbierenden.";
  return {
    intro: [text(intro), ...(level === 3 ? [] : [board(true, level === 1, false)])],
    steps,
  };
}

// ===========================================================================
// knobel-kons-winkel: Welche Winkel lassen sich nur mit Zirkel und Lineal konstruieren?

const isK = (v: number) => Math.abs(v / 7.5 - Math.round(v / 7.5)) < 1e-9;

function winkel(level: Level, rng: Rng): Draft {
  if (level === 1) return winkelWeg(rng);
  return winkelAuswahl(rng, level);
}

interface Op { text: string; f: (v: number) => number; hint: string }
const OPS: Op[] = [
  { text: "Halbiere den Winkel.", f: (v) => v / 2, hint: "Halbieren heißt durch 2 teilen." },
  { text: "Addiere 60°.", f: (v) => v + 60, hint: "Rechne den Winkel plus 60°." },
  { text: "Addiere 90°.", f: (v) => v + 90, hint: "Rechne den Winkel plus 90°." },
  { text: "Ziehe 30° ab.", f: (v) => v - 30, hint: "Rechne den Winkel minus 30°." },
];

function winkelWeg(rng: Rng): Draft {
  const start = pick(rng, [60, 90]);
  const ops = retry(() => {
    const list = [0, 1, 2].map(() => pick(rng, OPS));
    // nicht zweimal dieselbe Rechnung hintereinander, jeder Zwischenwert ein konstruierbarer Winkel unter 180°
    let v = start;
    for (let i = 0; i < 3; i++) {
      if (i && list[i] === list[i - 1]) return null;
      v = list[i].f(v);
      if (v <= 0 || v >= 180 || !isK(v)) return null;
    }
    return list.some((o) => o === OPS[0]) ? list : null;
  });
  const values: number[] = [];
  let cur = start;
  for (const o of ops) { cur = o.f(cur); values.push(cur); }
  const fin = values[2];
  const gapOf = (v: number) => gd(v, { width: 5 });
  const how = choiceBal(rng, "Jedes Vielfache von 7,5° lässt sich so konstruieren.", [
    "Man kann so jeden Winkel zwischen 0° und 180° erreichen.",
    "Jedes Vielfache von 10° lässt sich so konstruieren.",
    "Jedes Vielfache von 5° lässt sich so konstruieren.",
    "Man kann so nur Winkel erreichen, die durch 15 teilbar sind.",
    "Man kann so nur Winkel erreichen, die größer als 60° sind.",
    "Man kann so nur 30° und 45° erreichen.",
    "Man kann so alle ganzen Gradzahlen erreichen, wenn man oft genug halbiert, addiert und abzieht, denn die Schritte lassen sich beliebig kombinieren.",
  ], (option) => option.includes("jeden Winkel") || option.includes("alle ganzen")
    ? "Halbieren, Addieren und Subtrahieren von 60° und 90° führt nicht zu jedem Winkel. Versuche zum Beispiel, 20° zu erreichen."
    : option.includes("durch 15")
      ? "Halbiere 15° noch einmal. Was entsteht, und ist das durch 15 teilbar?"
      : option.includes("nur 30°")
        ? "Auch 15° und 7,5° entstehen durch Halbieren, und durch Addieren noch viele weitere. Probiere es aus."
        : "Das Halbieren macht Winkel kleiner. Wie klein werden sie, wenn du immer weiter halbierst?", 4);
  return {
    intro: [text(`Nur mit Zirkel und Lineal kannst du 60° und 90° konstruieren, jeden Winkel halbieren und Winkel addieren oder subtrahieren. Du beginnst mit einem Winkel von ${start}°.`)],
    steps: [
      { ...step("Führe die Schritte nacheinander aus. Wie groß ist der Winkel nach jedem Schritt?",
        ops.map((o, i) => text(`${o.text} `, gapOf(values[i]))),
        "Der Winkel wird bei jedem Schritt aus dem Ergebnis des Schritts davor weiterberechnet. Beginne mit dem Startwinkel.",
        ops.map((o, i) => `${o.text} Das ergibt ${fmt(values[i])}°.`).join("; ")),
        hintRetry: `Im ersten Schritt gilt: ${ops[0].hint} Der Startwinkel ist ${start}°.` },
      step("Welche dieser Aussagen ist wahr?", [how],
        "Beginne mit 60° und halbiere immer weiter: 30°, 15°, … Welche Winkel kannst du daraus durch Addieren und Subtrahieren zusammensetzen?",
        `Durch Halbieren von 60° entstehen 30°, 15° und 7,5°. Jedes Vielfache von 7,5° lässt sich daraus durch Addieren und Subtrahieren zusammensetzen, zum Beispiel ${fmt(fin)}°.`),
    ],
  };
}

function winkelAuswahl(rng: Rng, level: Level): Draft {
  const yes = level === 2 ? [15, 22.5, 30, 45, 75, 105, 120, 135, 150, 60, 90] : [37.5, 52.5, 67.5, 82.5, 97.5, 112.5, 127.5, 142.5, 165, 105, 120, 135];
  const no = level === 2 ? [10, 20, 25, 35, 40, 50, 55, 80, 100, 110, 17.5, 12.5, 27.5, 32.5, 47.5] : [35, 40, 55, 65, 70, 85, 95, 115, 125, 130, 17.5, 32.5, 62.5, 77.5, 92.5];
  const k = randInt(rng, 2, 4);
  const right = sample(rng, yes, k);
  const wrong = sample(rng, no, 6 - k);
  const opt = (v: number) => `${fmt(v)}°`;
  const sel = multiChoiceM(rng, right.map(opt), wrong.map(opt), (option, isCorrect) => isCorrect
    ? "Eine richtige Antwort fehlt noch. Prüfe die Winkel, die du nicht gewählt hast: Lässt sich einer aus 60°, 30°, 15°, 7,5° und 90° durch Addieren und Subtrahieren zusammensetzen?"
    : `Schreibe die Winkel auf, die du durch Halbieren erreichst: 60°, 30°, 15°, 7,5°. Kannst du ${option} aus diesen Winkeln und 90° durch Addieren und Subtrahieren bilden?`);
  void isK;
  return {
    intro: [text("Mit Zirkel und Lineal kannst du 60° und 90° konstruieren, jeden Winkel halbieren und Winkel addieren oder subtrahieren.")],
    steps: [
      { ...step("Welche dieser Winkel kannst du auf diese Weise konstruieren? Wähle alle aus.", [sel],
        "Halbiere 60° mehrmals und notiere die Winkel: 30°, 15°, … Prüfe dann, ob sich der gesuchte Winkel aus ihnen zusammensetzen lässt.",
        "Durch Halbieren von 60° und 90° entstehen 45°, 30°, 15° und 7,5°. Aus diesen Winkeln lässt sich jedes Vielfache von 7,5° zusammensetzen.; Winkel wie 20° oder 40° lassen sich aus 60° und 90° durch Halbieren, Addieren und Subtrahieren nicht zusammensetzen."),
        hintRetry: "Welche Winkel erhältst du, wenn du 60° mehrmals halbierst? Lässt sich der gesuchte Winkel damit durch Addieren und Subtrahieren zusammensetzen?" },
    ],
  };
}

// ===========================================================================
// knobel-kons-schatz: Die Schatzinsel (Mittelsenkrechte und Winkelhalbierende in Koordinaten)

function schatz(level: Level, rng: Rng): Draft {
  const anyQuadrant = pick(rng, [[1, 1], [-1, 1], [-1, -1], [1, -1]]);
  const [qx, qy] = level === 3 ? anyQuadrant : [anyQuadrant[0], 1]; // Stufe 1 und 2: oben rechts oder oben links
  const { A, B, P } = retry(() => {
    const t = randInt(rng, 2, 5);
    const P: Pt = [qx * t, qy * t];
    const mkTrees = (): [Pt, Pt] | null => {
      if (level === 1) {
        const u = randInt(rng, 1, 4), v = randInt(rng, 1, 7) * qy;
        const left: Pt = [P[0] - u, v], right: Pt = [P[0] + u, v];
        return coin(rng) ? [left, right] : [right, left];
      }
      const rsq = randInt(rng, 5, 30);
      const d2: Pt[] = [];
      for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) if (x !== 0 && y !== 0 && (x - P[0]) ** 2 + (y - P[1]) ** 2 === rsq) d2.push([x, y]);
      return d2.length >= 2 ? (sample(rng, d2, 2) as [Pt, Pt]) : null;
    };
    const trees = mkTrees();
    if (!trees) return null;
    const [a, b] = trees;
    if (Math.hypot(a[0] - P[0], a[1] - P[1]) < 1.5) return null;
    if (Math.abs(Math.hypot(a[0] - P[0], a[1] - P[1]) - Math.hypot(b[0] - P[0], b[1] - P[1])) > 1e-9) return null;
    if (a[0] === b[0] && a[1] === b[1]) return null;
    // Die Mittelsenkrechte von AB darf nicht die Winkelhalbierende sein (sonst gibt es unendlich viele Punkte)
    const dir: Pt = [b[0] - a[0], b[1] - a[1]];
    const bis: Pt = [qx, qy];
    // Winkelhalbierende hat Richtung (qx, qy); Mittelsenkrechte hat Richtung senkrecht zu dir. Parallel, wenn dir ∥ (qx, -qy) gespiegelt.
    if (dir[0] * bis[0] + dir[1] * bis[1] === 0) return null;
    // beide Bäume nicht auf den Wegen
    if (a[0] === 0 || a[1] === 0 || b[0] === 0 || b[1] === 0) return null;
    // Bäume im Bild
    if ([a, b].some((p) => Math.abs(p[0]) > 8 || Math.abs(p[1]) > 8)) return null;
    return { A: a, B: b, P };
  });
  const range = { xMin: -9, xMax: 9, yMin: -9, yMax: 9 };
  const quadName = qx > 0 && qy > 0 ? "oben rechts" : qx < 0 && qy > 0 ? "oben links" : qx < 0 ? "unten links" : "unten rechts";
  const place: GridPointGap = { gap: "gridpoint", label: "S", answer: P, accept: [] };
  const lineChoice = (() => {
    const same = qx === qy ? "y = x" : "y = −x";
    const other = qx === qy ? "y = −x" : "y = x";
    return choiceM(rng, same, [other, "y = 2x", "y = 5"], (option) =>
      option === other ? `Prüfe mit einem Punkt im Quadranten ${quadName}: Ist er von der x-Achse und von der y-Achse gleich weit entfernt?` : "Prüfe mit einem Punkt dieser Geraden: Hat er von beiden Wegen (den Achsen) denselben Abstand?", 4);
  })();
  const steps: Step[] = [
    step(`Alle Punkte im Quadranten ${quadName}, die von beiden Wegen (den Achsen) gleich weit entfernt sind, liegen auf einer Geraden. Welche ist es?`, [lineChoice],
      "Wähle einen Punkt in diesem Quadranten und miss seinen Abstand zur x-Achse und zur y-Achse. Wann sind beide gleich?",
      qx === qy ? "Die Punkte mit gleichem Abstand zu beiden Achsen haben dieselbe x- und y-Koordinate: y = x." : "Die Punkte mit gleichem Abstand zu beiden Achsen haben entgegengesetzte Koordinaten: y = −x."),
    { ...step(`Der Schatz liegt im Quadranten ${quadName}, gleich weit von beiden Wegen entfernt und gleich weit von den Bäumen A und B. Setze den Punkt S.`,
      [{ t: "coord", ...range, points: [{ at: A, label: "A" }, { at: B, label: "B" }], place: [place] } as Content],
      "Welche Gerade hast du schon gefunden? Auf ihr suchst du einen Punkt, der von A und B gleich weit entfernt ist. Zähle Kästchen.",
      `Der Schatz liegt auf der Winkelhalbierenden der Wege und auf der Mittelsenkrechten von AB.; Der Schnittpunkt ist S = (${fmt(P[0])} | ${fmt(P[1])}).`),
      hintRetry: "Die Mittelsenkrechte von AB enthält alle Punkte mit gleichem Abstand zu A und B. Suche auf der gefundenen Geraden den Punkt, der von A und B gleich weit entfernt ist." },
  ];
  void table; void coin;
  return { intro: [text("Auf einer Insel stehen zwei Bäume A und B. Zwei Wege kreuzen sich im Nullpunkt, sie sind die Achsen des Koordinatensystems.")], steps };
}

// ===========================================================================

export const k7Knobel5Blocks: BlockDef[] = [
  block("knobel-kons-umkreis", ALL, umkreis),
  block("knobel-kons-thales", ALL, thales),
  block("knobel-kons-schwerpunkt", ALL, schwerpunkt),
  block("knobel-kons-winkel", ALL, winkel),
  block("knobel-kons-schatz", ALL, schatz),
];
void shuffle; void gs;
