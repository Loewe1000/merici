// Klasse 7 · Kapitel 5 · Abschnitt „Knobeln und Spielen“: Knobelaufgaben zu geometrischen Konstruktionen.
// Siehe docs/plan-knobeln/KLASSE-7-8.md. Die Konstruktionen selbst (Zirkel, Geodreieck) stehen im Kapitel; hier wird mit
// Punkten auf dem Gitter, Winkelkarten, Koordinaten und Auswahlfragen geknobelt, damit jede Antwort automatisch geprüft werden kann.

import type { Content, FigureItem, GridPointGap, Pt, Step } from "../types";
import {
  ALL, block, choiceBal, choiceM, coin, fmt, type Inline, mk, multiChoiceM, pick, randInt, retry, sample, selectM, sgap, shuffle, step, table, text,
  type BlockDef, type Draft, type Level, type Rng,
} from "./util-f7-knobel";

const deg = (x: number) => (x * Math.PI) / 180;
const gd = (v: number, extra: Parameters<typeof sgap>[1] = {}) => sgap(v, { width: 4, decimal: !Number.isInteger(v), unit: "°", ...extra });
const gs = (v: number, extra: Parameters<typeof sgap>[1] = {}) => sgap(v, { width: 3, ...extra });

/** Vermutung ohne Wertung: Jede Wahl zählt, die Prüfung folgt danach. */
const vote = (instruction: string, content: Content[], options: string[], answer: number, hint: string): Step =>
  step(instruction, [...content, { t: "choice", options, answer: [answer], free: true }], hint,
    "Das war deine Vermutung. In den nächsten Schritten prüfst du sie.");

// ===========================================================================
// knobel-kons-umkreis: Der Brunnen für drei Dörfer

type Kind = 0 | 1 | 2; // 0 = spitzwinklig, 1 = rechtwinklig, 2 = stumpfwinklig
const POS = ["im Dreieck", "auf einer Seite", "außerhalb des Dreiecks"];
const SIZE = 14;
const RADII = [26, 20, 17, 13];

/** Gitterpunkte im Abstand √r2 vom Ursprung */
function ring(r2: number): Pt[] {
  const out: Pt[] = [];
  for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) if (x * x + y * y === r2) out.push([x, y]);
  return out;
}
function cosAt(P: Pt, Q: Pt, R: Pt): number {
  const u: Pt = [Q[0] - P[0], Q[1] - P[1]], v: Pt = [R[0] - P[0], R[1] - P[1]];
  return (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v));
}
const kindOf = (t: Pt[]): Kind => {
  const cs = [cosAt(t[0], t[1], t[2]), cosAt(t[1], t[0], t[2]), cosAt(t[2], t[0], t[1])];
  return cs.some((c) => Math.abs(c) < 1e-9) ? 1 : cs.some((c) => c < 0) ? 2 : 0;
};

/** Dreieck aus Gitterpunkten eines Kreises: Der Mittelpunkt ist selbst ein Gitterpunkt */
function village(rng: Rng, kind: Kind): { tri: [Pt, Pt, Pt]; M: Pt; r2: number } {
  return retry(() => {
    // Nur Radien mit einem einzigen Schrittpaar (z. B. 1 und 5), damit gleiche Abstände abzählbar sind
    const r2 = pick(rng, RADII);
    const t = sample(rng, ring(r2), 3);
    if (kindOf(t) !== kind) return null;
    // Winkel deutlich spitz bzw. stumpf, keine sehr schmalen Dreiecke
    const cs = [cosAt(t[0], t[1], t[2]), cosAt(t[1], t[0], t[2]), cosAt(t[2], t[0], t[1])];
    if (kind !== 1 && cs.some((c) => Math.abs(c) < 0.12)) return null;
    if (kind === 2 && !cs.some((c) => c < -0.25)) return null;
    if (cs.some((c) => c > 0.93)) return null;
    const M: Pt = [randInt(rng, 5, 9), randInt(rng, 5, 9)];
    const tri = t.map((p) => [p[0] + M[0], p[1] + M[1]] as Pt) as [Pt, Pt, Pt];
    if (tri.some((p) => p[0] < 1 || p[1] < 1 || p[0] > SIZE - 1 || p[1] > SIZE - 1)) return null;
    return { tri, M, r2 };
  });
}

const triItems = (tri: Pt[]): FigureItem[] => [
  { k: "polygon", points: tri, fill: false },
  ...tri.map((p, i) => ({ k: "point", at: p, label: "ABC"[i] }) as FigureItem),
];
const villageFig = (tri: Pt[], extra: FigureItem[] = [], place?: GridPointGap[]): Content =>
  ({ t: "figure", width: SIZE, height: SIZE, grid: true, items: [...triItems(tri), ...extra], ...(place ? { place } : {}) } as Content);
const circleAround = (tri: Pt[], M: Pt, r2: number): Content => villageFig(tri, [
  { k: "circle", center: M, r: Math.sqrt(r2), dashed: true, color: "muted" }, { k: "point", at: M, label: "M" },
]);

function umkreis(level: Level, rng: Rng): Draft {
  if (level === 3) return umkreisStrasse(rng);
  const kind: Kind = level === 1 ? pick(rng, [0, 0, 1]) as Kind : 2;
  const { tri, M, r2 } = village(rng, kind);
  const posIdx = kind;
  const place: GridPointGap = {
    gap: "gridpoint", label: "M", answer: M,
    mistakes: tri.map((p, i) => ({ at: p, message: `Das ist das Dorf ${"ABC"[i]} selbst. Der Brunnen soll von allen drei Dörfern gleich weit entfernt sein.` })),
  };
  const guess = vote("Drei Dörfer A, B und C wollen sich einen Brunnen teilen. Er soll von allen drei Dörfern gleich weit entfernt sein. Vermute zuerst: Wo wird er liegen?",
    [villageFig(tri)], POS, posIdx, "Stell dir vor, wo ein Punkt gleich weit von allen Ecken liegt.");
  const build: Step = {
    ...step("Setze den Brunnen M auf den Gitterpunkt, der von A, B und C gleich weit entfernt ist.", [villageFig(tri, [], [place])],
      "Alle Punkte mit gleichem Abstand zu A und B liegen auf einer Geraden. Welche ist es? Zähle für jeden Kandidaten die Kästchen quer und hoch.",
      `M liegt auf den Mittelsenkrechten der Seiten. Von M aus sind es zu allen drei Dörfern dieselben Kästchenschritte, nur gedreht oder gespiegelt.; Der Brunnen liegt bei dem Punkt, um den man einen Kreis durch A, B und C zeichnen kann.`),
    hintRetry: "Gehe von M zu jedem Dorf: erst quer, dann hoch oder runter. Bei allen drei Wegen müssen dieselben zwei Zahlen vorkommen.",
  };
  build.worked = [{ title: "Der Kreis", text: "Alle drei Dörfer liegen auf einem Kreis um den Brunnen.", show: [circleAround(tri, M, r2)] }];
  const ANGLE = ["Alle drei Winkel sind kleiner als 90°.", "Ein Winkel ist genau 90°.", "Ein Winkel ist größer als 90°."];
  const reason = choiceM(rng, ANGLE[kind], ANGLE.filter((_, i) => i !== kind).concat("Alle drei Seiten sind verschieden lang."), (o) =>
    o.startsWith("Alle drei Seiten") ? "Verschieden lange Seiten gibt es bei Brunnen innen und außen. Schau auf die Winkel."
      : "Lege die Ecke eines Geodreiecks an den größten Winkel. Ist er kleiner, gleich oder größer als 90°?", 4);
  const why = step("Woran liegt es, dass der Brunnen dort liegt?", [circleAround(tri, M, r2), reason],
    "Der größte Winkel entscheidet. Wie groß ist er bei diesem Dreieck?",
    `${ANGLE[kind]}; Deshalb liegt der Mittelpunkt ${POS[posIdx]}.`);
  return { steps: [guess, build, why] };
}

/** Stufe 3: C verschieben, bis der Brunnen auf der Straße AB liegt (Satz des Thales entdecken) */
function umkreisStrasse(rng: Rng): Draft {
  const r2 = pick(rng, RADII);
  const pts = ring(r2);
  const M: Pt = [7, 7];
  const abs = (p: Pt): Pt => [p[0] + M[0], p[1] + M[1]];
  const d = pick(rng, pts);
  const A = abs(d), B = abs([-d[0], -d[1]]);
  const others = pts.map(abs).filter((p) => !(p[0] === A[0] && p[1] === A[1]) && !(p[0] === B[0] && p[1] === B[1]));
  const C = pick(rng, others);
  const road: FigureItem[] = [{ k: "segment", from: A, to: B }, { k: "point", at: A, label: "A" }, { k: "point", at: B, label: "B" }, { k: "point", at: M, label: "M" }];
  const fig = (items: FigureItem[], place?: GridPointGap[]): Content => ({ t: "figure", width: SIZE, height: SIZE, grid: true, items: [...road, ...items], ...(place ? { place } : {}) } as Content);
  const place: GridPointGap = {
    gap: "gridpoint", label: "C", answer: C, accept: others.filter((p) => p[0] !== C[0] || p[1] !== C[1]),
    mistakes: [{ at: A, message: "Das ist das Dorf A. C soll ein drittes Dorf sein." }, { at: B, message: "Das ist das Dorf B. C soll ein drittes Dorf sein." }, { at: M, message: "Hier steht schon der Brunnen." }],
  };
  const first: Step = {
    ...step("Die Dörfer A und B stehen an einer Straße. Der Brunnen M liegt genau in der Mitte der Straße. Setze ein drittes Dorf C, das auch gleich weit von M entfernt ist wie A und B.",
      [fig([], [place])],
      "Wie weit ist M von A entfernt, in Kästchenschritten? Gesucht ist ein Punkt mit demselben Abstand, der nicht auf der Straße liegt.",
      "M soll Mittelpunkt des Umkreises sein, also MC = MA = MB.; Alle passenden C liegen auf dem Kreis um M durch A und B."),
    hintRetry: "Von M nach A gehst du quer und hoch. Gehe von M mit denselben zwei Zahlen in eine andere Richtung.",
  };
  const angle = step("Wie groß ist jetzt der Winkel bei C?", [
    fig([{ k: "segment", from: A, to: C }, { k: "segment", from: C, to: B }, { k: "point", at: C, label: "C" }]),
    text("∠ACB = ", gd(90))],
    "Zeichne MC ein. Welche Dreiecke sind gleichschenklig?",
    "MA = MC = MB. Die Basiswinkel in AMC und BMC zusammen ergeben γ, und α + β + γ = 180°.; Daraus folgt γ = 90°.");
  const general = choiceBal(rng, "Er ist immer 90°, egal wo C auf dem Kreis um M liegt.", [
    "Er ist nur dann 90°, wenn C genau über der Mitte der Straße liegt.",
    "Er ist größer, wenn C nahe bei A liegt, und kleiner, wenn C nahe bei B liegt.",
    "Er ist immer 90°, auch wenn C weit außerhalb des Kreises liegt.",
    "Er wird kleiner, wenn man die Straße AB länger macht und den Kreis mitwachsen lässt.",
  ], (o) => o.includes("außerhalb") ? "Liegt C außerhalb des Kreises, ist MC länger als MA. Sind die Dreiecke dann noch gleichschenklig?"
    : o.includes("genau über") ? "Setze C an eine andere Stelle des Kreises. Sind MA und MC dann noch gleich lang?"
      : "Prüfe mit zwei verschiedenen Orten für C. Ändert sich α + β?", 4);
  return {
    steps: [first, angle, step("Was gilt für den Winkel bei C?", [general],
      "Die Begründung benutzt nur MA = MC = MB. Gilt das für jeden Punkt des Kreises?",
      "Für jeden Punkt C auf dem Kreis mit Durchmesser AB ist der Winkel bei C 90°.; Das ist der Satz des Thales.")],
  };
}

// ===========================================================================
// knobel-kons-thales: Der Satz des Thales in Zahlen

function thales(level: Level, rng: Rng): Draft {
  if (level === 3) return thalesUmkehr(rng);
  // Ausgangswert: Stufe 1 der Mittelpunktswinkel AMC, Stufe 2 der Winkel α
  const alpha = retry(() => { const v = randInt(rng, 12, 78); return v === 45 ? null : v; });
  const amc = 180 - 2 * alpha, bmc = 2 * alpha, beta = 90 - alpha;
  const R = 5;
  const ox = R + 2, oy = R + 2;
  const M: Pt = [ox, oy], A: Pt = [ox - R, oy], B: Pt = [ox + R, oy];
  const theta = deg(bmc); // Winkel von MB nach MC, gegen den Uhrzeigersinn (y nach unten: Minus)
  const C: Pt = [ox + R * Math.cos(theta), oy - R * Math.sin(theta)];
  const given = level === 1 ? { name: "∠AMC", value: amc } : { name: "α", value: alpha };
  const items: FigureItem[] = [
    { k: "circle", center: M, r: R, dashed: true, color: "muted" } as FigureItem,
    { k: "segment", from: A, to: B }, { k: "segment", from: A, to: C }, { k: "segment", from: C, to: B }, { k: "segment", from: M, to: C, dashed: true },
    { k: "point", at: A, label: "A" }, { k: "point", at: B, label: "B" }, { k: "point", at: M, label: "M" }, { k: "point", at: C, label: "C" },
  ];
  const label = `${given.value}°`;
  if (level === 1) items.push({ k: "angle", at: M, a: A, b: C, label } as FigureItem);
  if (level === 2) items.push({ k: "angle", at: A, a: B, b: C, label } as FigureItem);
  const fig: Content = { t: "figure", width: 2 * R + 4, height: R + 4, grid: false, items } as Content;
  // drei Lagen von C zum Vermuten
  const spots = [35, 80, 135].map((t, i) => ({ p: [ox + R * Math.cos(deg(t)), oy - R * Math.sin(deg(t))] as Pt, name: `C${"₁₂₃"[i]}` }));
  const three: Content = { t: "figure", width: 2 * R + 4, height: R + 4, grid: false, items: [
    { k: "circle", center: M, r: R, dashed: true, color: "muted" }, { k: "segment", from: A, to: B },
    ...spots.flatMap((c): FigureItem[] => [{ k: "segment", from: A, to: c.p, color: "muted" }, { k: "segment", from: c.p, to: B, color: "muted" }, { k: "point", at: c.p, label: c.name }]),
    { k: "point", at: A, label: "A" }, { k: "point", at: B, label: "B" },
  ] } as Content;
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
    : [
      { text: "∠AMC", value: amc, kind: "apex", hint: hApex, why: `∠AMC = 180° − 2 · ${fmt(alpha)}° = ${fmt(amc)}°` },
      { text: "∠BMC", value: bmc, kind: "supp", hint: hSupp, why: `∠BMC = 180° − ${fmt(amc)}° = ${fmt(bmc)}°` },
      { text: "β", value: beta, kind: "base", hint: hBeta, why: `β = (180° − ${fmt(bmc)}°) : 2 = ${fmt(beta)}°` },
    ];
  const lines: Content[] = list.map((g) => text(`${g.text} = `, gd(g.value, { mistakes: (
    g.kind === "base" ? [mk(2 * g.value, "Das ist die Summe der beiden Basiswinkel. Beide sind gleich groß, also teile sie auf.")]
      : g.kind === "supp" ? [mk(given.value, "Das ist der Winkel aus der Angabe. Die beiden Winkel an M ergänzen sich zu 180°, weil A, M und B auf einer Geraden liegen.")]
        : [mk(180 - alpha, "Im gleichschenkligen Dreieck gibt es zwei gleich große Basiswinkel. Ziehe beide von 180° ab.")]
  ).filter((m) => Math.abs(m.value - g.value) > 1e-9) })));
  const proof = [
    "MA, MB und MC sind Radien, also gleich lang.",
    "Die Dreiecke AMC und BMC sind gleichschenklig: Die Winkel bei C sind so groß wie α und wie β.",
    "Der Winkel bei C ist zusammen γ = α + β.",
    "Im großen Dreieck gilt α + β + γ = 180°.",
    "Also ist 2 · γ = 180°, das heißt γ = 90°.",
  ];
  const order = retry(() => { const o = shuffle(rng, [0, 1, 2, 3, 4]); return o.every((v, i) => v === i) ? null : o; });
  const sortNode: Content = {
    t: "sort", items: order.map((i) => proof[i]), answer: [0, 1, 2, 3, 4].map((i) => order.indexOf(i)),
    direction: "von der ersten Beobachtung bis zum Ergebnis", groups: [[2, 3]].map((g) => g.map((i) => order.indexOf(i))),
  };
  const guessStep = vote("Die Punkte C₁, C₂ und C₃ liegen auf dem Kreis. Vermute: Wie verhalten sich die Winkel bei C?",
    [three], ["Alle drei sind gleich groß.", "Je höher C liegt, desto größer ist der Winkel.", "Je näher C bei A liegt, desto größer ist der Winkel."], 0, "Schätze mit den Augen, du prüfst es gleich.");
  return {
    intro: [text("A und B sind die Enden eines Durchmessers. M ist der Mittelpunkt des Kreises.")],
    steps: [
      guessStep,
      { ...step(`Jetzt rechnest du für einen Punkt C nach. Gegeben ist ${given.name} = ${label}.`, [fig, ...lines],
        `Die Strecken MA, MB und MC sind Radien, also gleich lang. Was folgt für die Dreiecke AMC und BMC?`,
        list.map((g, gi) => `${g.kind === "supp" ? "A, M und B liegen auf einer Geraden, die beiden Winkel an M ergeben zusammen 180°." : g.kind === "apex" ? "Das Dreieck AMC ist gleichschenklig, die Winkelsumme ist 180°." : list.slice(0, gi).some((q) => q.kind === "base") ? "Ebenso sind hier die beiden Basiswinkel gleich groß." : "Das Dreieck ist gleichschenklig (zwei Radien), die beiden Basiswinkel sind gleich groß."} ${g.why}.`).join("; ")),
        hintRetry: list[0].hint },
      step("Bringe die Begründung in die richtige Reihenfolge: Warum ist der Winkel bei C immer 90°, egal wo C liegt?", [sortNode],
        "Beginne mit dem, was du ohne Rechnen siehst: die Radien. Das Ergebnis kommt ganz zum Schluss.",
        "Zuerst die Radien, dann die gleichschenkligen Dreiecke, dann γ = α + β und die Winkelsumme.; Daraus folgt γ = 90°."),
    ],
  };
}

/** Stufe 3: Umkehrung. Wo liegt C, wenn der Winkel bei C größer oder kleiner als 90° ist? */
function thalesUmkehr(rng: Rng): Draft {
  const R = 5, M: Pt = [6, 6], A: Pt = [1, 6], B: Pt = [11, 6];
  const circle: FigureItem = { k: "circle", center: M, r: R, dashed: true, color: "muted" };
  const ends: FigureItem[] = [{ k: "segment", from: A, to: B }, { k: "point", at: A, label: "A" }, { k: "point", at: B, label: "B" }];
  const guess = vote("Vermute zuerst: Wo muss C liegen, damit der Winkel bei C größer als 90° ist?",
    [{ t: "figure", width: 12, height: 12, grid: true, items: [circle, ...ends] } as Content],
    ["innerhalb des Kreises", "außerhalb des Kreises", "auf dem Kreis, ganz nah bei A"], 0, "Stell dir C sehr nah an der Strecke AB vor.");

  const right = coin(rng);
  const inside: Pt[] = [], on: Pt[] = [], outside: Pt[] = [], wrongSide: Pt[] = [];
  for (let x = 0; x <= 12; x++) for (let y = 0; y <= 12; y++) {
    if (y === M[1]) continue;
    const d = (x - M[0]) ** 2 + (y - M[1]) ** 2;
    if (d > R * R) outside.push([x, y]);
    else if (d === R * R) on.push([x, y]);
    else if (right ? x > M[0] : x < M[0]) inside.push([x, y]);
    else wrongSide.push([x, y]);
  }
  const near = right ? "B" : "A", far = right ? "A" : "B";
  const answer: Pt = [M[0] + (right ? 2 : -2), M[1] - 2];
  const place: GridPointGap = {
    gap: "gridpoint", label: "C", answer, accept: inside.filter((p) => p[0] !== answer[0] || p[1] !== answer[1]),
    mistakes: [
      ...on.map((at) => ({ at, message: "Hier liegt C auf dem Kreis. Dann ist der Winkel genau 90°, er soll aber größer sein." })),
      ...outside.map((at) => ({ at, message: "Hier liegt C außerhalb des Kreises. Ist der Winkel dort größer oder kleiner als 90°?" })),
      ...wrongSide.map((at) => ({ at, message: `C soll näher bei ${near} als bei ${far} liegen.` })),
    ],
  };
  const placeStep: Step = {
    ...step(`Setze C so, dass der Winkel bei C größer als 90° ist und C näher bei ${near} als bei ${far} liegt.`,
      [{ t: "figure", width: 12, height: 12, grid: true, items: [circle, ...ends], place: [place] } as Content],
      "Auf dem Kreis ist der Winkel genau 90°. Was passiert, wenn du C von dort näher an die Strecke AB schiebst?",
      "Je näher C an die Strecke AB rückt, desto weiter öffnet sich der Winkel.; Alle Punkte innerhalb des Kreises (nicht auf AB) haben einen Winkel über 90°."),
    hintRetry: "Stell dir C fast auf der Strecke AB vor. Wie groß ist der Winkel dann ungefähr?",
  };

  const alpha = randInt(rng, 24, 36);
  const d = retry(() => { const v = randInt(rng, 15, 38); return v < 80 - alpha && v !== 45 - alpha / 2 ? v : null; });
  const D: Pt = [M[0] + R * Math.cos(deg(2 * alpha)), M[1] - R * Math.sin(deg(2 * alpha))];
  const AC = 2 * R * (Math.cos(deg(alpha)) - Math.sin(deg(alpha)) * Math.tan(deg(d)));
  const C: Pt = [A[0] + AC * Math.cos(deg(alpha)), A[1] - AC * Math.sin(deg(alpha))];
  const proofFig: Content = { t: "figure", width: 12, height: 8, grid: false, items: [
    circle, ...ends,
    { k: "segment", from: A, to: D }, { k: "segment", from: C, to: B }, { k: "segment", from: D, to: B, dashed: true },
    { k: "angle", at: B, a: C, b: D, label: `${d}°`, r: 2 },
    { k: "point", at: C, label: "C" }, { k: "point", at: D, label: "D" },
  ] } as Content;
  const calc: Step = {
    ...step(`Warum ist das so? C liegt im Kreis. Verlängere AC bis zum Kreis, dort liegt D. Es ist ∠CBD = ${d}°. Wie groß sind die Winkel bei D und C?`,
      [proofFig,
        text("∠ADB = ", gd(90)),
        text("∠ACB = ", gd(90 + d, { mistakes: [mk(90 - d, "Das ist der Winkel ∠BCD im kleinen Dreieck. Gesucht ist der Winkel daneben, auf der anderen Seite von CB.")] }))],
      "D liegt auf dem Kreis. Rechne dann im Dreieck CBD. A, C und D liegen auf einer Geraden.",
      `Nach Thales ist ∠ADB = 90°.; Im Dreieck CBD ist ∠BCD = 180° − 90° − ${d}° = ${90 - d}°. Daneben liegt ∠ACB = 180° − ${90 - d}° = ${90 + d}°.`),
    hintRetry: "Bestimme zuerst den dritten Winkel im Dreieck CBD. Er und ∠ACB ergeben zusammen 180°.",
  };

  const WHERE = ["innerhalb des Kreises", "auf dem Kreis", "außerhalb des Kreises"];
  const cases = shuffle(rng, [
    { v: randInt(rng, 100, 160), k: 0 }, { v: 90, k: 1 }, { v: randInt(rng, 25, 80), k: 2 },
  ]);
  const where: Content = { t: "table", head: [["Der Winkel bei C ist …"], ["Dann liegt C …"]],
    rows: cases.map((c) => [[`${c.v}°`], [selectM(WHERE, c.k, () => "Vergleiche den Winkel mit 90°. Denke an deinen Punkt C von vorhin.")]]) };
  return {
    intro: [text("A und B sind die Enden eines Durchmessers. Du weißt schon: Liegt C auf dem Kreis, ist der Winkel bei C genau 90°.")],
    steps: [guess, placeStep, calc, step("Jetzt rückwärts: Du kennst nur den Winkel bei C (C liegt nicht auf AB). Wo liegt C?", [where],
      "Bei genau 90° weißt du es von Thales. Was ändert sich nach innen, was nach außen?",
      "Bei 90° liegt C auf dem Kreis.; Ist der Winkel größer, liegt C innerhalb, ist er kleiner, liegt C außerhalb.")],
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
  const Mc: Pt = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
  // Balance-Vermutung: S gegen zwei andere Punkte
  const decoys = retry(() => {
    const cands: Pt[] = [];
    for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) if (Math.hypot(x - S[0], y - S[1]) >= 2 && Math.hypot(x - A[0], y - A[1]) >= 1.5 && Math.hypot(x - B[0], y - B[1]) >= 1.5 && Math.hypot(x - C[0], y - C[1]) >= 1.5) cands.push([x, y]);
    const two = sample(rng, cands, 2);
    return Math.hypot(two[0][0] - two[1][0], two[0][1] - two[1][1]) >= 2 ? two : null;
  });
  const spots = shuffle(rng, [S, ...decoys]);
  const spotNames = ["P", "Q", "R"];
  const guessBoard: Content = { t: "coord", ...win, polygons: [{ points: [A, B, C], fill: true }], points: [
    { at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }, ...spots.map((p, i) => ({ at: p, label: spotNames[i] })),
  ] } as Content;
  const guess = vote("Ein Pappdreieck ABC soll auf einer Fingerspitze balancieren. Vermute: Unter welchem Punkt muss der Finger liegen?", [guessBoard], spotNames, spots.indexOf(S), "Stell dir vor, wo gleich viel Pappe nach allen Seiten liegt.");
  const medianPlace: GridPointGap = { gap: "gridpoint", label: "S", answer: S, mistakes: [
    { at: Ma, message: "Das ist die Mitte der Seite BC. Gesucht ist der Schnittpunkt der beiden Seitenhalbierenden." },
  ] };
  const medians: Content = { t: "coord", ...win, polygons: [{ points: [A, B, C], fill: false }],
    lines: [{ points: [A, Ma] as Pt[], color: "g1" as const }, { points: [C, Mc] as Pt[], color: "g2" as const }],
    points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }, { at: Ma, label: "M" }, { at: Mc, label: "N" }],
    place: [medianPlace],
  } as Content;
  const placeStep: Step = {
    ...step("Die Linien von A zur Mitte M von BC und von C zur Mitte N von AB heißen Seitenhalbierende. Setze ihren Schnittpunkt S.", [medians],
      "Wo kreuzen sich die beiden Linien?", `S ist der Schnittpunkt der Seitenhalbierenden, hier bei ${P(S)}.; Er ist der Schwerpunkt: Dort balanciert das Dreieck.`),
    hintRetry: "Folge beiden Linien, bis sie sich treffen. Der Punkt liegt genau auf einem Gitterpunkt.",
  };
  const ratioStep: Step = {
    ...step("Vergleiche die Teile der Strecke AM. In welchem Verhältnis teilt S sie? Schreibe AS : SM mit kleinen ganzen Zahlen.",
      [text("AS : SM = ", gs(2, { width: 2, mistakes: [mk(1, "Vergleiche die Länge von AS mit der von SM. Der Abschnitt AS steht vorn.")] }), " : ", gs(1, { width: 2, mistakes: [mk(2, "Vergleiche die Länge von AS mit der von SM. Der Abschnitt SM steht hinten.")] }))],
      "Zähle von A nach S und von S nach M die Kästchenschritte quer und hoch.",
      `Von A nach S sind es ${fmt(S[0] - A[0])} quer und ${fmt(S[1] - A[1])} hoch, von S nach M ${fmt(Ma[0] - S[0])} und ${fmt(Ma[1] - S[1])}.; Der erste Weg ist doppelt so lang, das Verhältnis ist 2 : 1.`),
    hintRetry: "Wie oft passt der Schritt von S nach M in den Schritt von A nach S?",
  };
  const midStep: Step = {
    ...step("Bestimme die Mitte M der Seite BC.", [{ t: "coord", ...win, polygons: [{ points: [A, B, C], fill: false }], points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }] } as Content,
      pairGaps("M", Ma, [B, C], "Das ist ein Eckpunkt der Seite. Gesucht ist die Mitte zwischen B und C.")],
      "Die Mitte liegt genau zwischen den Koordinaten von B und C. Wie berechnest du sie für die x-Koordinate?",
      `Die Mitte hat den Mittelwert der Koordinaten: x = (${fmt(B[0])} + ${C[0] < 0 ? `(${fmt(C[0])})` : fmt(C[0])}) : 2 = ${fmt(Ma[0])}, y = (${fmt(B[1])} + ${C[1] < 0 ? `(${fmt(C[1])})` : fmt(C[1])}) : 2 = ${fmt(Ma[1])}.`),
    hintRetry: `Addiere die x-Koordinaten von B und C und halbiere. Mache dasselbe mit den y-Koordinaten.`,
  };
  if (level === 1) {
    steps.push(guess, midStep, placeStep, ratioStep);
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
    steps.push(guess, placeStep, ratioStep,
      { ...step("Rechne die x-Koordinaten der drei Ecken zusammen und teile die Summe durch 3. Vergleiche mit der x-Koordinate von S.",
        [text("x_A + x_B + x_C = ", gs(A[0] + B[0] + C[0])), text("Summe : 3 = ", gs((A[0] + B[0] + C[0]) / 3))],
        "Addiere die x-Koordinaten von A, B und C. Achte auf negative Zahlen.",
        `Die Summe der x-Koordinaten ist ${fmt(A[0] + B[0] + C[0])}, durch 3 geteilt ${fmt(S[0])}, genau die x-Koordinate von S.`),
        hintRetry: `Rechne zuerst ${fmt(A[0])} + ${B[0] < 0 ? `(${fmt(B[0])})` : fmt(B[0])}. Addiere danach die x-Koordinate von C.` },
      step("Was fällt auf?", [mean],
        "Vergleiche die Zahl aus dem letzten Schritt mit S. Gilt das auch für y?",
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
  return {
    ...(level === 3 ? { intro: [text("S ist der Schwerpunkt eines Dreiecks, also der Schnittpunkt seiner Seitenhalbierenden. Dort balanciert es auf einer Fingerspitze.")] } : {}),
    steps,
  };
}

// ===========================================================================
// knobel-kons-winkel: Die Winkel-Werkstatt

/** Karten aus 60° und 90°, höchstens dreimal halbiert */
const CARDS = [90, 45, 22.5, 11.25, 60, 30, 15, 7.5];
const SIGNED = [...CARDS, ...CARDS.map((c) => -c)];
const ACCEPT = SIGNED.map((c) => `x = ${c}`).join(" or ");
const gradText = (v: number) => `${fmt(v)}°`;

/** alle Zerlegungen von t in genau k Karten (mit Vorzeichen), als sortierte Liste */
function ways(t: number, k: number): number[][] {
  const out: number[][] = [];
  const seen = new Set<string>();
  const go = (cur: number[], sum: number, from: number) => {
    if (cur.length === k) {
      if (Math.abs(sum - t) < 1e-9) { const key = [...cur].sort((a, b) => a - b).join(","); if (!seen.has(key)) { seen.add(key); out.push(cur); } }
      return;
    }
    for (let i = from; i < SIGNED.length; i++) go([...cur, SIGNED[i]], sum + SIGNED[i], i);
  };
  go([], 0, 0);
  return out;
}
/** kleinste Kartenzahl für t (1 bis 3), sonst 4 */
const need = (t: number) => (CARDS.includes(t) ? 1 : ways(t, 2).length ? 2 : ways(t, 3).length ? 3 : 4);
const TARGETS = Array.from({ length: 47 }, (_, i) => (i + 1) * 3.75).filter((t) => t > 20 && t < 175);
const TWO = TARGETS.filter((t) => need(t) === 2 && ways(t, 2).length >= 2);
const THREE = TARGETS.filter((t) => need(t) === 3 && ways(t, 3).length >= 2);

/** eine Zeile „Ziel = ☐ + ☐ (+ ☐)“; Karten mit Minus werden abgezogen */
function cardRow(label: string, t: number, group: string, way: number[], family: string): Content {
  return text(`${label}: `, ...way.flatMap((v, i): Inline[] => [i ? " und " : "", sgap(v, {
    width: 5, decimal: true, unit: "°", accept: ACCEPT,
    acceptMessage: "Diese Karte gibt es nicht. Halbiere 60° oder 90° höchstens dreimal. Minus davor heißt abziehen.",
    sum: { group, total: t, family, message: `Zusammen ergeben die Karten nicht ${gradText(t)}. Rechne noch einmal.` },
  })]));
}
const wayText = (t: number, w: number[]) => `${w.map((v, i) => (i === 0 ? gradText(v) : v < 0 ? ` − ${gradText(-v)}` : ` + ${gradText(v)}`)).join("")} = ${gradText(t)}`;

function buildStep(rng: Rng, t: number, k: number, twoWays: boolean, tag: string): Step {
  const all = shuffle(rng, ways(t, k)).slice(0, 2).map((w) => [...w].sort((a, b) => b - a));
  const rows = twoWays ? all : [all[0]];
  return {
    ...step(`Baue ${gradText(t)} aus ${k === 2 ? "zwei" : "drei"} Karten${twoWays ? ", und zwar auf zwei verschiedene Arten" : ""}. Schreibe jede Karte in ein Feld. Ein Minus davor heißt abziehen.`,
      rows.map((w, i) => cardRow(twoWays ? `Weg ${i + 1}` : "Karten", t, `${tag}-${i}`, w, tag)),
      `Schreibe dir die Karten auf, die aus 60° und 90° durch Halbieren entstehen. Welche liegt nahe an ${gradText(t)}, und was fehlt dann noch?`,
      `Zum Beispiel ${rows.map((w) => wayText(t, w)).join(" oder ")}.`),
    hintRetry: "Beginne mit der größten passenden Karte. Überlege dann, ob du etwas dazuzählen oder wieder abziehen musst.",
  };
}

function winkel(level: Level, rng: Rng): Draft {
  const intro = text("In der Werkstatt gibt es nur Zirkel und Lineal. Damit konstruierst du 60° und 90°. Jeden Winkel darfst du höchstens dreimal halbieren. Die Karten kannst du mehrfach nehmen, addieren und abziehen.");
  const impossible = pick(rng, [20, 40, 50, 100, 80]);
  const reason = choiceBal(rng, "Jede Karte ist ein Vielfaches von 3,75°, also auch jede Summe. Diese Zahl ist keines.", [
    "Man müsste öfter als dreimal halbieren. Mit mehr Halbieren kommt jeder Winkel genau heraus.",
    "Der Winkel ist zu klein, um ihn mit Zirkel und Lineal überhaupt zu zeichnen.",
    "Ungerade Winkel lassen sich nie konstruieren, gerade Winkel wie dieser aber schon.",
    "Mit zwei Karten geht es nicht, mit vielen Karten klappt es aber immer.",
  ], (o) => o.startsWith("Man müsste") ? "Halbiere 60° immer weiter: 30°, 15°, 7,5°, 3,75°. Triffst du so genau den Winkel?"
    : o.startsWith("Der Winkel ist zu klein") ? "7,5° ist viel kleiner und geht. An der Größe liegt es nicht."
      : o.startsWith("Ungerade") ? `${gradText(impossible)} ist doch gerade und geht trotzdem nicht. Woran liegt es dann?`
        : "Teile die Zielzahl durch 3,75. Was fällt auf?", 4);
  const guess = vote(`Jemand möchte ${gradText(impossible)} bauen. Vermute: Geht das mit den Karten?`, [], ["Ja, mit genug Karten.", "Nein, das geht nie."], 1, "Überlege, welche Zahlen die Karten haben.");
  const why = step(`Warum lässt sich ${gradText(impossible)} nicht bauen?`, [reason],
    "Was haben alle Kartenwerte gemeinsam? Teile sie durch 3,75.",
    `Alle Karten sind Vielfache von 3,75°. Plus und Minus ändern daran nichts.; ${fmt(impossible)} : 3,75 ist keine ganze Zahl.`);
  if (level === 1) {
    const [a, b] = sample(rng, TWO, 2);
    return { intro: [intro], steps: [buildStep(rng, a, 2, false, "erst"), buildStep(rng, b, 2, true, "zweit")] };
  }
  if (level === 2) {
    return { intro: [intro], steps: [buildStep(rng, pick(rng, TWO), 2, true, "zwei"), buildStep(rng, pick(rng, THREE), 3, false, "drei"), guess, why] };
  }
  const [a, b] = sample(rng, THREE, 2);
  // Unmögliche und mögliche Winkel mischen: In beiden Gruppen gibt es Zehner und Zahlen auf 5, damit man nichts am Aussehen abliest.
  const nNo = pick(rng, [2, 3]);
  const tensNo = nNo === 2 ? 1 : pick(rng, [1, 2]);
  const no = shuffle(rng, [...sample(rng, [20, 40, 50, 70, 80, 100, 110, 140, 160], tensNo), ...sample(rng, [25, 35, 55, 65, 85, 95, 115, 125], nNo - tensNo)]);
  const tensYes = pick(rng, [1, 2]);
  const yes = shuffle(rng, [
    ...sample(rng, [30, 120, 150].filter((t) => t !== a && t !== b), tensYes),
    ...sample(rng, [15, 45, 75, 105, 135, 165].filter((t) => t !== a && t !== b), 6 - nNo - tensYes),
  ]);
  const sel = multiChoiceM(rng, no.map(gradText), yes.map(gradText), (o, isCorrect) => isCorrect
    ? "Ein unmöglicher Winkel fehlt noch. Teile die übrigen durch 3,75."
    : `${o} lässt sich bauen. Teile die Zahl durch 3,75 und suche dann Karten.`);
  return { intro: [intro], steps: [buildStep(rng, a, 3, false, "erst"), buildStep(rng, b, 3, true, "zweit"),
    step("Welche dieser Winkel lassen sich nie bauen? Wähle alle.", [sel], "Was haben alle Kartenwerte gemeinsam?",
      `Alle Karten sind Vielfache von 3,75°, also auch jede Summe und jede Differenz.; ${no.map((v) => gradText(v)).join(" und ")} sind keine Vielfachen von 3,75°.`)] };
}

// ===========================================================================
// knobel-kons-schatz: Die Schatzinsel (Mittelsenkrechte und Winkelhalbierende in Koordinaten)

function schatz(level: Level, rng: Rng): Draft {
  if (level === 3) return zweiSchaetze(rng);
  const anyQuadrant = pick(rng, [[1, 1], [-1, 1], [-1, -1], [1, -1]]);
  const [qx, qy] = [anyQuadrant[0], 1]; // oben rechts oder oben links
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
  const chooseLine = step(`Alle Punkte im Quadranten ${quadName}, die von beiden Wegen (den Achsen) gleich weit entfernt sind, liegen auf einer Geraden. Welche ist es?`, [lineChoice],
    "Wähle einen Punkt in diesem Quadranten und miss seinen Abstand zur x-Achse und zur y-Achse. Wann sind beide gleich?",
    qx === qy ? "Die Punkte mit gleichem Abstand zu beiden Achsen haben dieselbe x- und y-Koordinate: y = x." : "Die Punkte mit gleichem Abstand zu beiden Achsen haben entgegengesetzte Koordinaten: y = −x.");
  const find: Step = { ...step(`Der Schatz liegt im Quadranten ${quadName}, gleich weit von beiden Wegen entfernt und gleich weit von den Bäumen A und B. Setze den Punkt S.`,
    [{ t: "coord", ...range, points: [{ at: A, label: "A" }, { at: B, label: "B" }], place: [place] } as Content],
    level === 1 ? "Welche Gerade hast du schon gefunden? Auf ihr suchst du einen Punkt, der von A und B gleich weit entfernt ist." : "Welche zwei Bedingungen muss S erfüllen? Jede liefert eine Linie, auf der S liegen muss.",
    `Der Schatz liegt auf der Winkelhalbierenden der Wege und auf der Mittelsenkrechten von AB.; Der Schnittpunkt ist S = (${fmt(P[0])} | ${fmt(P[1])}).`),
    hintRetry: "Die Mittelsenkrechte von AB enthält alle Punkte mit gleichem Abstand zu A und B. Gleich weit von beiden Wegen sind die Punkte der Winkelhalbierenden." };
  void table; void coin;
  return { intro: [text("Auf einer Insel stehen zwei Bäume A und B. Zwei Wege kreuzen sich im Nullpunkt, sie sind die Achsen des Koordinatensystems. Ein Pirat hat den Schatz gleich weit von beiden Wegen und gleich weit von beiden Bäumen vergraben.")], steps: level === 1 ? [chooseLine, find] : [find] };
}

/** Stufe 3: zwei Stellen passen (je eine auf y = x und auf y = −x) */
function zweiSchaetze(rng: Rng): Draft {
  const { A, B, P1, P2 } = retry(() => {
    const t = pick(rng, [-5, -4, -3, -2, 2, 3, 4, 5]), u = pick(rng, [-5, -4, -3, -2, 2, 3, 4, 5]);
    const P1: Pt = [t, t], P2: Pt = [-u, u];
    const pairs: [Pt, Pt][] = [];
    const pts: Pt[] = [];
    for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) if (x !== 0 && y !== 0) pts.push([x, y]);
    const d = (p: Pt, q: Pt) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    const byKey = new Map<string, Pt[]>();
    for (const p of pts) { const key = `${d(p, P1)}/${d(p, P2)}`; byKey.set(key, [...(byKey.get(key) ?? []), p]); }
    for (const list of byKey.values()) if (list.length === 2 && list[0][0] !== list[1][0] && list[0][1] !== list[1][1] && d(list[0], list[1]) >= 16 && list.every((p) => d(p, P1) > 4 && d(p, P2) > 4)) pairs.push([list[0], list[1]]);
    if (!pairs.length) return null;
    const [A, B] = pick(rng, pairs);
    return { A, B, P1, P2 };
  });
  const range = { xMin: -9, xMax: 9, yMin: -9, yMax: 9 };
  const place: GridPointGap[] = [
    { gap: "gridpoint", label: "S₁", answer: P1, accept: [P2], distinctFrom: [1] },
    { gap: "gridpoint", label: "S₂", answer: P2, accept: [P1], distinctFrom: [0] },
  ];
  const find: Step = { ...step("Finde beide Stellen, an denen ein Schatz liegen kann: gleich weit von beiden Wegen und gleich weit von den Bäumen A und B.",
    [{ t: "coord", ...range, points: [{ at: A, label: "A" }, { at: B, label: "B" }], place } as Content],
    "Gleich weit von beiden Wegen: Das sind zwei Geraden durch den Nullpunkt. Welche Linie gehört zu den Bäumen?",
    `Gleich weit von den Wegen liegen die Punkte auf y = x und auf y = −x.; Gleich weit von A und B liegen die Punkte der Mittelsenkrechten von AB. Sie schneidet beide Geraden, in (${fmt(P1[0])} | ${fmt(P1[1])}) und (${fmt(P2[0])} | ${fmt(P2[1])}).`),
    hintRetry: "Suche auf der Geraden y = x den Punkt mit gleichem Abstand zu A und B. Suche dann dasselbe auf y = −x." };
  return { intro: [text("Auf einer Insel stehen zwei Bäume A und B. Zwei Wege kreuzen sich im Nullpunkt, sie sind die Achsen des Koordinatensystems. Zwei Piraten haben je einen Schatz gleich weit von beiden Wegen und gleich weit von beiden Bäumen vergraben.")], steps: [find] };
}

// ===========================================================================

export const k7Knobel5Blocks: BlockDef[] = [
  block("knobel-kons-umkreis", ALL, umkreis),
  block("knobel-kons-thales", ALL, thales),
  block("knobel-kons-schwerpunkt", ALL, schwerpunkt),
  block("knobel-kons-winkel", ALL, winkel),
  block("knobel-kons-schatz", ALL, schatz),
];
void gs; void coin; void selectM; void choiceM;
