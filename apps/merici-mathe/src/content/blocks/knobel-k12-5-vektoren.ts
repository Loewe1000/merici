// Qualifikationsphase · Kapitel 5 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Vektoren und Geraden im Raum.
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Nur vorhandene Formate: Punkt- und Vektorfelder (auch mit Regel „orthogonal“),
// Zahlenlücken mit Bedingung (accept, distinct), Formeln mit Lücken, Auswahl mit gezielter Rückmeldung je falscher Option.

import type { BlockDef, Level, MathContent, NumberGap, Rng, VecRule } from "../types";
import { S, blk, fm, line, mr, mt, mx, num, pick, pickOne, pt, randInt, retry, text, wl, N } from "./util-knobel-k12";
import {
  addV, crossV, dotV, gcdV, isZeroV, mulV, normV, ptInput, quadVec, randDir, randV, subV, texLine, texPt, texVec, tn, vecInput, type V3, type Wrong,
} from "./util-k12-k5";

const P = (name: string, p: readonly number[]) => `$${texPt(name, p)}$`;
const ptTxt = (name: string, p: readonly number[]) => `${name}(${p.map((x) => fm(x)).join(" | ")})`;
const vecTxt = (v: readonly number[]) => `(${v.map((x) => fm(x)).join(" | ")})ᵀ`;
const sg = (x: number) => `${x < 0 ? "−" : "+"} ${fm(Math.abs(x))}`;
const quad = (b: number, c: number) => `t²${b === 0 ? "" : ` ${b > 0 ? "−" : "+"} ${fm(Math.abs(b))}t`}${c === 0 ? "" : ` ${sg(c)}`}`;
const dotCalc = (a: readonly number[], b: readonly number[]) => `${a.map((x, i) => `${pt(x)} · ${pt(b[i])}`).join(" + ")} = ${fm(dotV(a, b))}`;

/** Spaltenvektor aus eigenen Zahlenlücken, optional mit Regel */
function colGaps(lead: string, gaps: NumberGap[], rule?: VecRule, trail = ""): MathContent {
  const m = mx().t(lead).t("\\begin{pmatrix}");
  const idx: number[] = [];
  gaps.forEach((g, i) => { if (i) m.t("\\\\"); m.gap(g); idx.push(m.slots.length - 1); });
  m.t("\\end{pmatrix}").t(trail);
  if (rule) m.groups.push({ kind: "vec", v: idx, rule });
  return m.done("left");
}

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

// ===========================================================================
// knobel-qvek-wuerfel: Der fehlende Punkt

function wuerfel(level: Level, rng: Rng) {
  if (level < 3) {
    const cube = level === 1;
    const edges: [number, number, number] = cube
      ? (() => { const s = pick(rng, [2, 4, 6, 8]); return [s, s, s] as [number, number, number]; })()
      : (() => { const q = quadVec(rng, { dMax: 13, noZero: true }); return [Math.abs(q[0]), Math.abs(q[1]), Math.abs(q[2])] as [number, number, number]; })();
    const [l, w, h] = edges;
    const A: V3 = randV(rng, -3, 3);
    const B: V3 = addV(A, [l, 0, 0]), D: V3 = addV(A, [0, w, 0]), E: V3 = addV(A, [0, 0, h]);
    const C = subV(addV(B, D), A), G = subV(addV(C, E), A);
    const gegeben = `Gegeben sind ${P("A", A)}, ${P("B", B)}, ${P("D", D)} und ${P("E", E)}.`;
    const wuerfelText = (lage: string) => text(`Ein Würfel ABCDEFGH hat die Kanten AB, AD und AE entlang der Koordinatenachsen. ${gegeben} Dabei ${lage}, und G liegt über C.`);
    const intro = [cube
      // keyAs: Fingerabdruck wie mit der früheren, falschen Lagebeschreibung
      ? { ...wuerfelText("ist C die Ecke im Grundquadrat gegenüber von A"), keyAs: [wuerfelText("liegt C über B und D im Grundquadrat")] }
      : text(`Ein Quader ABCDEFGH hat die Kanten AB, AD und AE entlang der Koordinatenachsen. ${gegeben} Dabei liegt C im Grundrechteck gegenüber von A, und G liegt über C.`)];
    const sCwrongs: Wrong[] = [{ v: B, message: "Das ist der Punkt B. Gesucht ist der Punkt C gegenüber von A im Grundrechteck." }, { v: D, message: "Das ist der Punkt D. Gesucht ist der Punkt C gegenüber von A im Grundrechteck." }];
    const sGwrongs: Wrong[] = [{ v: C, message: "Das ist der Punkt C im Grundrechteck. G liegt eine Kante höher, über C." }, { v: E, message: "Das ist der Punkt E. G liegt über C." }];
    const steps = [];
    if (level === 2) {
      steps.push(S("Bestimme die Koordinaten von C.",
        [ptInput(C, { name: "C", wrongs: sCwrongs, width: 3 })],
        "Wie kommst du von A nach C? Gehe die Kanten AB und AD nacheinander entlang.",
        "Welche zwei Kanten gehst du von A aus, um nach C zu kommen? Welche Koordinaten ändern sich dabei?",
        [wl("Verschiebung", "C erreichst du von A aus, indem du die Kante AB und die Kante AD entlanggehst.", undefined, [`C = A + AB + AD`, `C = ${ptTxt("", addV(addV(A, subV(B, A)), subV(D, A))).trim()}`])]));
    }
    steps.push(S("Bestimme die Koordinaten von G.",
      [ptInput(G, { name: "G", wrongs: sGwrongs, width: 3 })],
      level === 1 ? "G liegt über C. Wie kommst du von A nach G? Gehe nacheinander alle drei Kanten entlang." : "G liegt über C. Gehe von A aus alle drei Kanten entlang.",
      "Wie lang ist jede der drei Kanten, und in welche Achsenrichtung zeigt sie? Addiere die Kanten zum Ortsvektor von A.",
      [wl("Alle drei Kanten", "G ist die Ecke gegenüber von A. Von A aus geht man eine Kante in jede Achsenrichtung.", undefined, [`G = A + AB + AD + AE`, `G = ${ptTxt("", G).trim()}`])]));
    const BG = subV(G, B);
    steps.push(S("Welcher Vektor führt von B nach G?",
      [vecInput(BG, { lead: "\\overrightarrow{BG}=", wrongs: [{ v: subV(B, G), message: "Das ist der Vektor von G nach B. Der Vektor von B nach G ist die Gegenrichtung." }, { v: G, message: "Das ist der Ortsvektor von G. Gesucht ist der Verbindungsvektor von B nach G." }], width: 3 })],
      "Ein Verbindungsvektor entsteht als Zielpunkt minus Startpunkt.",
      "Welche Komponenten ändern sich von B nach G, und um wie viel? Welche bleiben gleich?",
      [wl("Verbindungsvektor", "Zielpunkt minus Startpunkt, Komponente für Komponente.", undefined, [`BG = G − B = ${vecTxt(G)} − ${vecTxt(B)} = ${vecTxt(BG)}`])]));
    if (level === 1) {
      const M = [0, 1, 2].map((i) => (A[i] + G[i]) / 2) as V3;
      steps.push(S("Bestimme die Mitte M der Raumdiagonalen AG.",
        [ptInput(M, { name: "M", wrongs: [{ v: G, message: "Das ist der Punkt G, das Ende der Raumdiagonalen. Gesucht ist die Mitte zwischen A und G." }], width: 3 })],
        "Die Mitte einer Strecke liegt zwischen den Endpunkten. Wie rechnest du aus den Koordinaten von A und G die Koordinaten der Mitte?",
        "Addiere die Koordinaten von A und G und halbiere jede Summe.",
        [wl("Mitte", "Die Koordinaten der Mitte sind die Mittelwerte der Koordinaten der Endpunkte.", undefined, [`M = (A + G) : 2 = ${ptTxt("", M).trim()}`])]));
    } else {
      const d = Math.round(normV(subV(G, A)));
      steps.push(S("Wie lang ist die Raumdiagonale AG?",
        [line("|AG| = ", N(d, [mr(l + w + h, "Das ist die Summe der Kantenlängen. Die Länge einer Raumdiagonalen entsteht mit dem Satz des Pythagoras im Raum.", 0), mr(l * l + w * w + h * h, "Das ist die Summe der Quadrate. Zum Schluss muss noch die Wurzel gezogen werden.", 0)], { width: 3 }))],
        "Die Raumdiagonale ist der Betrag des Vektors von A nach G. Wie berechnest du den Betrag eines Vektors?",
        `Der Vektor AG hat die Komponenten ${vecTxt(subV(G, A))}. Quadriere sie, addiere und ziehe die Wurzel.`,
        [wl("Betrag", "Der Betrag ist die Wurzel aus der Summe der Quadrate der Komponenten.", undefined, [`|AG| = √(${fm(l)}² + ${fm(w)}² + ${fm(h)}²) = √${fm(l * l + w * w + h * h)} = ${fm(d)}`])]));
    }
    return { intro, steps };
  }
  // Stufe 3: nur A und G gegeben (gegenüberliegende Ecken eines Quaders mit achsenparallelen Kanten)
  const q = quadVec(rng, { dMax: 13, noZero: true });
  const [l, w, h] = [Math.abs(q[0]), Math.abs(q[1]), Math.abs(q[2])];
  const A = randV(rng, -3, 3);
  const [sx, sy, sz] = [1, 1, 1];
  const G: V3 = addV(A, [sx * l, sy * w, sz * h]);
  const B: V3 = [G[0], A[1], A[2]], D: V3 = [A[0], G[1], A[2]], E: V3 = [A[0], A[1], G[2]];
  const C: V3 = [G[0], G[1], A[2]], F: V3 = [G[0], A[1], G[2]], H: V3 = [A[0], G[1], G[2]];
  const intro = [text(`Ein Quader ABCDEFGH hat achsenparallele Kanten. A, B, C und D bilden das Grundrechteck, E, F, G und H das Deckrechteck. Die Kante AB ist parallel zur x₁-Achse, AD zur x₂-Achse und AE zur x₃-Achse. Gegeben sind die gegenüberliegenden Ecken ${P("A", A)} und ${P("G", G)}.`)];
  const s1 = S("Bestimme die Koordinaten von B und E.",
    [ptInput(B, { name: "B", wrongs: [{ v: D, message: "Das ist der Punkt D, nicht B. B liegt auf einer anderen Kante von A." }, { v: C, message: "Das ist der Punkt C. B liegt auf einer Kante von A." }], width: 3 }), ptInput(E, { name: "E", wrongs: [{ v: G, message: "Das ist der Punkt G. E liegt auf der Kante von A nach oben." }], width: 3 })],
    "B liegt auf der Kante von A in die x₁-Richtung, E auf der Kante von A in die x₃-Richtung. Welche Koordinaten ändern sich von A zu B, welche bleiben?",
    "B hat von G die x₁-Koordinate, aber von A die übrigen Koordinaten. E hat von G die x₃-Koordinate, aber von A die übrigen.",
    [wl("Koordinaten mischen", "Eine Kante ändert nur eine Koordinate. B übernimmt von G die x₁-Koordinate und von A die anderen. E übernimmt von G die x₃-Koordinate und von A die anderen.", undefined, [`B = ${ptTxt("", B).trim()}`, `E = ${ptTxt("", E).trim()}`])]);
  const s2 = S("Bestimme die Koordinaten von H.",
    [ptInput(H, { name: "H", wrongs: [{ v: D, message: "Das ist der Punkt D, ein Punkt des Grundrechtecks. H gehört zum Deckrechteck." }, { v: F, message: "Das ist der Punkt F. H liegt neben E, nicht neben B." }], width: 3 })],
    "H liegt am Ende der Kante, die von D parallel zu AE verläuft. Welche Koordinaten stimmen mit A überein, welche mit G?",
    "H stimmt mit A in der x₁-Koordinate überein, mit G in den anderen beiden.",
    [wl("H", "H liegt auf der Kante von D parallel zu AE. Es stimmt in der x₁-Koordinate mit A überein, in x₂ und x₃ mit G.", undefined, [`H = ${ptTxt("", H).trim()}`])]);
  const FD = subV(D, F);
  const s3 = S("Welcher Vektor führt von F nach D?",
    [vecInput(FD, { lead: "\\overrightarrow{FD}=", wrongs: [{ v: subV(F, D), message: "Das ist der Vektor von D nach F. Der Vektor von F nach D hat die Gegenrichtung." }], width: 3 })],
    "Zielpunkt minus Startpunkt. F liegt am Ende der Kante von B parallel zu AE, D am Ende der Kante von A in x₂-Richtung.",
    "Welche Koordinaten haben F und D? Ziehe dann komponentenweise Start von Ziel ab.",
    [wl("Verbindungsvektor", "Zielpunkt minus Startpunkt, Komponente für Komponente.", undefined, [`FD = D − F = ${vecTxt(D)} − ${vecTxt(F)} = ${vecTxt(FD)}`])]);
  return { intro, steps: [s1, s2, s3] };
}

// ===========================================================================
// knobel-qvek-schnitt: Schnittpunkt gesucht

function schnitt(level: Level, rng: Rng) {
  const dMax = level === 1 ? 2 : 3;
  const g = retry(() => {
    const S0 = randV(rng, -4, 4);
    const u = randDir(rng, dMax, { maxZeros: 1 }), v = randDir(rng, dMax, { maxZeros: 1 });
    const cr = crossV(u, v);
    if (isZeroV(cr) || cr[2] === 0) return null;
    const nzi = (m: number) => retry(() => { const k = randInt(rng, -m, m); return k === 0 ? null : k; });
    const r0 = nzi(3), s0 = nzi(3);
    const p = subV(S0, mulV(u, r0)), q = subV(S0, mulV(v, s0));
    if ([...p, ...q].some((x) => Math.abs(x) > 12)) return null;
    return { S0, u, v, r0, s0, p, q };
  });
  const { S0, u, v, r0, s0, p, q } = g;
  const a0 = q[2];
  const gLine = mt(texLine("g", p, u, "r"));
  const hLine = (gap: NumberGap) => {
    const m = mx().t("h\\colon\\ \\vec{x}=").t("\\begin{pmatrix}").t(tn(q[0])).t("\\\\").t(tn(q[1])).t("\\\\").gap(gap).t("\\end{pmatrix}").t("+s\\cdot ").t(texVec(v));
    return m.done("left");
  };
  const intro = [text("Gegeben sind die Geraden g und h. In der Gleichung von h fehlt die dritte Koordinate des Stützvektors. Sie heißt a."), gLine];
  const gapA = num(a0, [], { accept: `x = ${a0}`, acceptMessage: "Mit dieser Zahl schneiden sich g und h nicht, sie sind windschief. Stelle die drei Gleichungen für r und s auf und prüfe, ob sie eine gemeinsame Lösung haben.", width: 3, signed: true });
  const s1 = S("Wähle a so, dass sich g und h schneiden.",
    [hLine(gapA)],
    "Zwei Geraden schneiden sich, wenn es Zahlen r und s gibt, mit denen beide Geradengleichungen denselben Punkt liefern. Wie viele Gleichungen entstehen, wenn du die Stützvektoren und Richtungsvektoren gleichsetzt?",
    "Löse die ersten beiden Gleichungen nach r und s auf. Setze dann r und s in die dritte Gleichung ein. Was ergibt sich für a?",
    [
      wl("Gleichsetzen", "Setze g und h gleich. Das gibt drei Gleichungen mit den Unbekannten r, s und a.", undefined, [`${fm(p[0])} + r · ${pt(u[0])} = ${fm(q[0])} + s · ${pt(v[0])}`, `${fm(p[1])} + r · ${pt(u[1])} = ${fm(q[1])} + s · ${pt(v[1])}`, `${fm(p[2])} + r · ${pt(u[2])} = a + s · ${pt(v[2])}`]),
      wl("r und s", "Die ersten beiden Gleichungen enthalten a nicht. Aus ihnen folgen r und s.", undefined, [`r = ${fm(r0)}`, `s = ${fm(s0)}`]),
      wl("a bestimmen", "Setze r und s in die dritte Gleichung ein und löse nach a auf.", undefined, [`a = ${fm(p[2])} + ${pt(r0)} · ${pt(u[2])} − ${pt(s0)} · ${pt(v[2])} = ${fm(a0)}`]),
    ]);
  const steps = [s1];
  if (level === 3) {
    steps.push(S("Gib die Parameterwerte r und s an, die zum Schnittpunkt gehören.",
      [line("r = ", N(r0, [mr(s0, "Das ist der Wert von s. Der Wert r gehört zur Geraden g.", 0)].filter((m) => m.value !== r0), { width: 3 })), line("s = ", N(s0, [mr(r0, "Das ist der Wert von r. Der Wert s gehört zur Geraden h.", 0)].filter((m) => m.value !== s0), { width: 3 }))],
      "Beim Lösen der Gleichungen hast du r und s gefunden. Welcher Wert gehört zu g, welcher zu h?",
      "In g wird mit r gerechnet, in h mit s.",
      [wl("Parameterwerte", "Die Zahl r gehört zu g, die Zahl s gehört zu h.", undefined, [`r = ${fm(r0)}`, `s = ${fm(s0)}`])]));
  }
  steps.push(S("Bestimme den Schnittpunkt von g und h für dieses a.",
    [ptInput(S0, { name: "S", wrongs: [{ v: p, message: "Das ist der Stützpunkt von g. Der Schnittpunkt liegt auf g bei einem anderen Parameter." }, { v: q, message: "Das ist der Stützpunkt von h. Der Schnittpunkt liegt auf h bei einem anderen Parameter." }], width: 3 })],
    "Setze r in g oder s in h ein.",
    "Welcher Parameter r gehört zum Schnittpunkt? Setze ihn in die Gleichung von g ein.",
    [wl("Einsetzen", "Setze den Parameterwert in die Geradengleichung ein.", undefined, [`S = ${vecTxt(p)} + ${pt(r0)} · ${vecTxt(u)} = ${vecTxt(S0)}`])]));
  steps.push(S("Für welche Zahlen a sind g und h windschief?",
    [pickOne(rng, `Für jede Zahl a außer a = ${fm(a0)}, also für alle anderen Zahlen.`, [[`Nur für Zahlen a, die kleiner sind als ${fm(a0)}.`, "Auch größere Zahlen a verschieben h so, dass die Geraden aneinander vorbeilaufen."],
      [`Nur für Zahlen a, die größer sind als ${fm(a0)}.`, "Auch kleinere Zahlen a verschieben h so, dass die Geraden aneinander vorbeilaufen."],
      ["Nur für Zahlen a, bei denen sich g und h in einem Punkt treffen.", "Dort schneiden sich die Geraden. Gefragt sind die Zahlen, bei denen sie sich nicht schneiden."]], 1)],
    "g und h sind nicht parallel. Sie sind windschief, wenn sie sich nicht schneiden. Für welches a schneiden sie sich?",
    "Du kennst das a, für das sich die Geraden schneiden. Was gilt für jede andere Zahl?",
    [
      wl("Nicht parallel", "Die Richtungsvektoren sind keine Vielfachen voneinander. Parallel sind g und h also nie."),
      wl("Windschief", "Nur für ein einziges a schneiden sich die Geraden. Für jedes andere a sind sie windschief."),
    ]));
  steps.push(S("Warum schneiden sich g und h nur für genau ein a?",
    [pickOne(rng, "Nur in einer Lage von h, die durch a verschoben wird, trifft h die Gerade g.", [["Wenn sich a ändert, wird h gedreht und trifft g nur einmal.", "Die Richtung von h ändert sich nicht, nur der Stützvektor. h wird verschoben, nicht gedreht."],
      ["Zwei Geraden im Raum haben immer genau einen Schnittpunkt, wenn sie nicht parallel sind.", "Im Raum können nicht parallele Geraden aneinander vorbeilaufen: Sie sind windschief."]], 1)],
    "Was verändert die Zahl a an der Geraden h: die Richtung oder die Lage?",
    "Stell dir vor, h wird längs der x₃-Achse verschoben. Wie oft kann sie dabei g treffen?",
    [wl("Verschiebung", "Die Zahl a steht im Stützvektor. Sie verschiebt h in Richtung der x₃-Achse und lässt die Richtung gleich.")]));
  return { intro, steps };
}

// ===========================================================================
// knobel-qvek-rechtwinklig: Dreieck mit rechtem Winkel

function rechtwinklig(level: Level, rng: Rng) {
  const range = level === 1 ? 3 : 4;
  const triple = retry(() => {
    const A = randV(rng, -range, range), B = randV(rng, -range, range);
    const c2 = randInt(rng, -range, range), c3 = randInt(rng, -range, range);
    if (isZeroV(subV(A, B)) || c2 === A[1] || c2 === B[1]) return null;
    // Skalarprodukt bei B: (A − B)·(C − B) = 0, linear in t
    // bei A: (B − A)·(C − A) = 0, linear in t
    const lin = (O: V3, X: V3): number | null => {
      // (X − O)·(C − O) = 0 mit C = (t, c2, c3) → (X1−O1)(t − O1) + (X2−O2)(c2 − O2) + (X3−O3)(c3 − O3) = 0
      const dx = X[0] - O[0];
      if (dx === 0) return null;
      const rest = (X[1] - O[1]) * (c2 - O[1]) + (X[2] - O[2]) * (c3 - O[2]);
      const t = O[0] - rest / dx;
      return Number.isInteger(t) ? t : null;
    };
    const tB = lin(B, A), tA = lin(A, B);
    // bei C: (A − C)·(B − C) = t² − (a1 + b1) t + a1 b1 + K = 0
    const K = (A[1] - c2) * (B[1] - c2) + (A[2] - c3) * (B[2] - c3);
    const bq = A[0] + B[0], cq = A[0] * B[0] + K;
    const disc = bq * bq - 4 * cq;
    const sq = Math.round(Math.sqrt(Math.max(disc, 0)));
    const rootsC = disc > 0 && sq * sq === disc && (bq + sq) % 2 === 0 ? [(bq - sq) / 2, (bq + sq) / 2] : null;
    if (level === 1) return tB !== null && Math.abs(tB) <= 12 && A[0] !== B[0] && ![c2 - B[1], c3 - B[2], B[0], A[0]].includes(tB as number) ? { A, B, c2, c3, tB: tB as number, tA: tA as number | null, rootsC, K, bq, cq } : null;
    if (level === 2) return rootsC && rootsC[0] !== rootsC[1] ? { A, B, c2, c3, tB, tA, rootsC, K, bq, cq } : null;
    return tA !== null && tB !== null && Math.abs(tA) <= 12 && Math.abs(tB) <= 12 && rootsC && rootsC[0] !== rootsC[1] && new Set([tA, tB, ...rootsC]).size === 4 ? { A, B, c2, c3, tB, tA, rootsC, K, bq, cq } : null;
  });
  const { A, B, c2, c3, tB, tA, rootsC, K, bq, cq } = triple;
  const Ct = `C(t | ${fm(c2)} | ${fm(c3)})`;
  const intro = [text(`Gegeben sind ${P("A", A)}, ${P("B", B)} und ${Ct.replace(/^C/, "$C").replace(/\)$/, ")$").replace(/ \| /g, "\\,|\\,").replace(/−/g, "-")}. Der Punkt C kann sich auf einer Geraden bewegen, denn t ist frei wählbar. Das Dreieck ABC soll einen rechten Winkel haben.`)];
  const steps = [];
  if (level === 1) {
    const T = tB as number;
    const BA = subV(A, B);
    steps.push(S("Der rechte Winkel soll bei B liegen. Bestimme den Vektor von B nach A.",
      [vecInput(BA, { lead: "\\overrightarrow{BA}=", wrongs: [{ v: subV(B, A), message: "Das ist der Vektor von A nach B. Gesucht ist der Vektor von B nach A." }], width: 3 })],
      "Zielpunkt minus Startpunkt.",
      "Welcher Punkt ist der Startpunkt, welcher der Zielpunkt? Ziehe komponentenweise ab.",
      [wl("Verbindungsvektor", "Zielpunkt minus Startpunkt.", undefined, [`BA = A − B = ${vecTxt(BA)}`])]));
    steps.push(S("Für welches t hat das Dreieck bei B einen rechten Winkel?",
      [line("t = ", N(T, [mr(B[0], "Das ist die erste Koordinate von B. Der Vektor BC hat als erste Komponente t minus diese Zahl.", 1)].filter((m) => m.value !== T), { width: 3 }))],
      "Ein rechter Winkel bei B heißt: Die Vektoren BA und BC stehen senkrecht aufeinander. Was gilt dann für ihr Skalarprodukt?",
      `Der Vektor BC hat die Komponenten (t − ${pt(B[0])} | ${fm(c2 - B[1])} | ${fm(c3 - B[2])}). Bilde das Skalarprodukt mit BA und setze es gleich 0.`,
      [
        wl("Bedingung", "Zwei Vektoren stehen senkrecht aufeinander, wenn ihr Skalarprodukt 0 ist."),
        wl("Gleichung", `Das Skalarprodukt von BA und BC ist 0. Es ist linear in t.`, undefined, [`${fm(BA[0])} · (t − ${pt(B[0])}) + ${pt(BA[1])} · ${pt(c2 - B[1])} + ${pt(BA[2])} · ${pt(c3 - B[2])} = 0`]),
        wl("Lösung", "Löse die Gleichung nach t auf.", undefined, [`t = ${fm(T)}`]),
      ]));
    return { intro, steps };
  }
  if (level === 2) {
    steps.push(S("Der rechte Winkel soll bei C liegen. Stelle das Skalarprodukt von CA und CB als Term in t auf: t² − b·t + c. Gib b und c an.",
      [line("b = ", N(bq, [mr(-bq, "Prüfe das Vorzeichen. Der Term hat die Form t² − b·t + c.", 0)].filter((m) => m.value !== bq), { width: 3 })), line("c = ", N(cq, [mr(K, "Es fehlt noch das Produkt der ersten Komponenten von A und B. Beide Komponenten gehören zum Skalarprodukt.", 0)].filter((m) => m.value !== cq), { width: 3 }))],
      "CA und CB haben die Komponenten (a₁ − t | …) und (b₁ − t | …). Multipliziere die Komponenten und addiere. Welche Terme enthalten t?",
      `Das Produkt der ersten Komponenten ist (${fm(A[0])} − t) · (${fm(B[0])} − t). Dazu kommen die Produkte der zweiten und dritten Komponenten, in denen kein t steht.`,
      [
        wl("Vektoren", "CA und CB sind Zielpunkt minus Startpunkt.", undefined, [`CA = (${fm(A[0])} − t | ${fm(A[1] - c2)} | ${fm(A[2] - c3)})`, `CB = (${fm(B[0])} − t | ${fm(B[1] - c2)} | ${fm(B[2] - c3)})`]),
        wl("Skalarprodukt", "Multipliziere die Komponenten und addiere. Nur die erste Komponente enthält t.", undefined, [`(${fm(A[0])} − t)(${fm(B[0])} − t) ${sg((A[1] - c2) * (B[1] - c2))} ${sg((A[2] - c3) * (B[2] - c3))}`.replace(/ \+ /g, " + ").replace(/\) \+ /, ") + ").replace(/ ([+−]) ([+−]) /g, " $1 "), quad(bq, cq)]),
      ]));
  }
  const accC = `x = ${rootsC![0]} or x = ${rootsC![1]}`;
  const gapC = (e: number) => num(e, [], { accept: accC, distinct: "tc", acceptMessage: "Mit diesem t steht CA nicht senkrecht auf CB. Setze t in das Skalarprodukt ein und prüfe, ob 0 herauskommt.", width: 3, signed: true });
  if (level === 2) {
    steps.push(S("Für welche t hat das Dreieck bei C einen rechten Winkel? Es gibt zwei Lösungen. Gib beide an.",
      [line("t = ", gapC(rootsC![0]), "   und   t = ", gapC(rootsC![1]))],
      "Das Skalarprodukt muss 0 sein: Du hast eine Gleichung zweiten Grades in t.",
      "Löse t² − b·t + c = 0 mit deinen Zahlen b und c, zum Beispiel mit der Lösungsformel oder durch Faktorisieren.",
      [wl("Quadratische Gleichung", "Das Skalarprodukt ist 0. Das ist eine Gleichung zweiten Grades in t.", undefined, [`${quad(bq, cq)} = 0`]), wl("Lösungen", "Beide Lösungen gehören zu einem Punkt C mit rechtem Winkel.", undefined, [`t = ${fm(rootsC![0])} oder t = ${fm(rootsC![1])}`])]));
  } else {
    const gA = num(tA as number, [], { accept: `x = ${tA}`, acceptMessage: "Mit diesem t steht AB nicht senkrecht auf AC. Setze t in das Skalarprodukt von AB und AC ein.", width: 3, signed: true });
    const gB = num(tB as number, [], { accept: `x = ${tB}`, acceptMessage: "Mit diesem t steht BA nicht senkrecht auf BC. Setze t in das Skalarprodukt von BA und BC ein.", width: 3, signed: true });
    steps.push(S("Der rechte Winkel kann bei A, bei B oder bei C liegen. Gib für jede Ecke das passende t an.",
      [line("Rechter Winkel bei A: t = ", gA), line("Rechter Winkel bei B: t = ", gB), line("Rechter Winkel bei C: t = ", gapC(rootsC![0]), "   oder   t = ", gapC(rootsC![1]))],
      "Bilde für jede Ecke das Skalarprodukt der beiden Vektoren, die von dieser Ecke ausgehen, und setze es gleich 0.",
      "Bei A und bei B kommt t nur in einer Komponente vor, die Gleichung ist linear. Bei C kommt t in beiden Vektoren vor, die Gleichung ist quadratisch.",
      [
        wl("Bei A und B", "Das Skalarprodukt ist linear in t. Jede dieser Ecken liefert genau ein t.", undefined, [`A: t = ${fm(tA as number)}`, `B: t = ${fm(tB as number)}`]),
        wl("Bei C", "Das Skalarprodukt ist ein Term zweiten Grades in t. Es gibt zwei Lösungen.", undefined, [`${quad(bq, cq)} = 0`, `t = ${fm(rootsC![0])} oder t = ${fm(rootsC![1])}`]),
      ]));
  }
  steps.push(S("Warum gibt es bei der Ecke C zwei Lösungen?",
    [pickOne(rng, "Das Skalarprodukt ist in t quadratisch und hat hier zwei Nullstellen.", [["Das Skalarprodukt ist symmetrisch, CA · CB = CB · CA, deshalb gibt es zwei Lösungen.", "Die Symmetrie des Skalarprodukts ändert die Zahl der Lösungen nicht. Schau auf den Grad der Gleichung in t."],
      ["C liegt auf zwei Geraden, die beide einen rechten Winkel ergeben.", "C liegt auf einer einzigen Geraden, sie hängt vom Parameter t ab."],
      ["Das Skalarprodukt ist linear in t, aber der Winkel kann zweimal 90° haben.", "Bei einer linearen Gleichung gibt es nur eine Lösung, wie bei A und B."]], steps.length)],
    "Von welchem Grad ist die Gleichung in t? Wie viele Lösungen sind dann höchstens möglich?",
    "Wie viele Lösungen hat eine quadratische Gleichung höchstens? Vergleiche mit den Gleichungen bei A und B.",
    [wl("Grad der Gleichung", "Das Skalarprodukt ist in t quadratisch, deshalb gibt es höchstens zwei Lösungen. Geometrisch liegen alle Punkte C mit rechtem Winkel auf der Thaleskugel über AB, und eine Gerade trifft sie zweimal.")]));
  return { intro, steps };
}

// ===========================================================================
// knobel-qvek-senkrecht: Orthogonale Vektoren

function senkrecht(level: Level, rng: Rng) {
  if (level === 1) {
    const a = retry(() => { const v = randV(rng, -4, 4, { maxZeros: 1 }); return !isZeroV(v) && v[1] !== 0 && v[2] !== 0 ? v : null; });
    const sol = (() => { const k = pick(rng, [1, -1, 2]); return [0, a[2] * k, -a[1] * k] as V3; })();
    const solFree: V3 = [a[1], -a[0], 0];
    const ex: V3 = isZeroV(solFree) ? [0, a[2], -a[1]] : solFree;
    const ruleA: VecRule = { is: "orthogonal", to: [...a] };
    const intro = [text(`Gegeben ist der Vektor $\\vec{a}=${texVec(a)}$. Zwei Vektoren stehen senkrecht aufeinander, wenn ihr Skalarprodukt 0 ist.`)];
    const s1 = S("Gib einen Vektor b an, der senkrecht auf a steht. Er darf nicht der Nullvektor sein.",
      [vecInput(ex, { lead: "\\vec{b}=", rule: ruleA, wrongs: [], width: 3 })],
      "Das Skalarprodukt von a und b muss 0 sein. Mit den Komponenten b₁, b₂, b₃ ergibt sich eine Gleichung. Wie viele Komponenten darfst du frei wählen?",
      "Wähle zwei Komponenten selbst, zum Beispiel b₁ und b₂, und bestimme b₃ so, dass das Skalarprodukt 0 wird.",
      [wl("Bedingung", "Das Skalarprodukt von a und b muss 0 sein.", undefined, [`${fm(a[0])} · b₁ + ${pt(a[1])} · b₂ + ${pt(a[2])} · b₃ = 0`]), wl("Beispiel", "Wähle zwei Zahlen und löse nach der dritten auf.", undefined, [`b = ${vecTxt(ex)}`, dotCalc(a, ex)])]);
    const gaps = [num(0, [], { accept: "x = 0", acceptMessage: "Für diese Aufgabe soll die erste Komponente 0 sein.", width: 3, signed: true }), N(sol[1], [], { width: 3 }), N(sol[2], [], { width: 3 })];
    const s2 = S("Gib einen Vektor c an, der senkrecht auf a steht und dessen erste Komponente 0 ist.",
      [nullVorn("\\vec{c}=", gaps, [...a])],
      "Setze c₁ = 0 in das Skalarprodukt ein. Welche Gleichung bleibt für c₂ und c₃?",
      `Es bleibt ${pt(a[1])} · c₂ + ${pt(a[2])} · c₃ = 0. Wähle c₂ und bestimme c₃.`,
      [wl("c₁ = 0", "Das Skalarprodukt vereinfacht sich, weil der Summand mit c₁ wegfällt.", undefined, [`${pt(a[1])} · c₂ + ${pt(a[2])} · c₃ = 0`]), wl("Beispiel", "Wähle c₂ und löse nach c₃ auf. Jedes Vielfache passt ebenfalls.", undefined, [`c = ${vecTxt(sol)}`])]);
    const s3 = S("Wie viele verschiedene Richtungen gibt es für Vektoren, die senkrecht auf a stehen?",
      [pickOne(rng, "Unendlich viele, sie liegen alle in einer Ebene durch den Ursprung.", [["Genau eine Richtung, wie bei der Normalen einer Geraden in der Ebene.", "Das gilt nur in der Ebene. Im Raum gibt es viele Möglichkeiten, wie du in den Schritten gesehen hast."],
      ["Genau zwei Richtungen, b und −b.", "Du hast Vektoren gefunden, die nicht Vielfache von b sind. Es gibt mehr als zwei Richtungen."]], 2)],
      "Wie viele Komponenten durftest du frei wählen? Was heißt das für die Menge aller senkrechten Vektoren?",
      "Alle Vektoren b mit a · b = 0 bilden die Ebene a₁x₁ + a₂x₂ + a₃x₃ = 0. Wie viele Richtungen enthält eine Ebene?",
      [wl("Ebene", "Alle Vektoren b mit a · b = 0 liegen in einer Ebene durch den Ursprung. Dort gibt es unendlich viele Richtungen.")]);
    return { intro, steps: [s1, s2, s3] };
  }
  // Stufen 2 und 3: Richtung senkrecht zu zwei Vektoren
  const base = retry(() => {
    const nn: V3 = level === 3 ? quadVec(rng, { dMax: 15, noZero: false }) : randDir(rng, 3, { maxZeros: 1 });
    if (isZeroV(nn) || gcdV(nn) !== 1) return null;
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
    if (level === 2 && prim[2] === 0) return null;
    return { a, b, prim };
  });
  const { a, b, prim } = base;
  const rule2: VecRule = { is: "orthogonal", to: [[...a], [...b]] };
  const intro = [text(`Gegeben sind $\\vec{a}=${texVec(a)}$ und $\\vec{b}=${texVec(b)}$.`)];
  if (level === 2) {
    const k = pick(rng, [1, 2, -1]);
    const nk = mulV(prim, k);
    const s1 = S("Gib einen Vektor n an, der senkrecht auf a und auf b steht. Er darf nicht der Nullvektor sein.",
      [vecInput(prim, { lead: "\\vec{n}=", rule: rule2, wrongs: [{ v: a, message: "Das ist der Vektor a selbst. Er steht nicht senkrecht auf sich selbst." }, { v: b, message: "Das ist der Vektor b selbst. Er steht nicht senkrecht auf sich selbst." }], width: 3 })],
      "n muss zwei Skalarprodukte 0 machen: a · n = 0 und b · n = 0. Wie viele Gleichungen für wie viele Unbekannte sind das?",
      "Setze für eine Komponente von n eine Zahl ein und löse die zwei Gleichungen für die anderen beiden.",
      [wl("Zwei Bedingungen", "n steht senkrecht auf a und auf b. Das sind zwei Gleichungen für drei Unbekannte.", undefined, [`${vecTxt(a)} · n = 0`, `${vecTxt(b)} · n = 0`]), wl("Ein Beispiel", "Eine Komponente darf frei gewählt werden. Die anderen folgen daraus.", undefined, [`n = ${vecTxt(prim)}`])]);
    const gaps2 = nk.map((x, i) => (i === 2 ? num(x, [], { accept: `x = ${x}`, acceptMessage: `Für diese Aufgabe soll die dritte Komponente ${fm(x)} sein.`, width: 3, signed: true }) : N(x, [], { width: 3 })));
    const s2 = S(`Gib einen Vektor m an, der senkrecht auf a und auf b steht und dessen dritte Komponente ${fm(nk[2])} ist.`,
      [colGaps("\\vec{m}=", gaps2)],
      "Alle Vektoren, die senkrecht auf a und b stehen, sind Vielfache von n. Mit welcher Zahl musst du n multiplizieren, damit die dritte Komponente passt?",
      `Welche dritte Komponente hat dein n? Mit welcher Zahl multiplizierst du, damit ${fm(nk[2])} herauskommt?`,
      [wl("Vielfache von n", "Jeder Vektor, der senkrecht auf a und b steht, ist ein Vielfaches von n.", undefined, [`m = k · ${vecTxt(prim)}`]), wl("k bestimmen", "Die dritte Komponente legt k fest.", undefined, [`m = ${vecTxt(nk)}`])]);
    const s3 = S("Warum genügt eine einzige Richtung für alle Vektoren, die auf a und b senkrecht stehen?",
      [pickOne(rng, "Zwei nicht parallele Vektoren spannen eine Ebene auf, senkrecht dazu gibt es nur eine Richtung.", [["Zwei Bedingungen für drei Komponenten legen genau einen Vektor fest.", "Es bleibt ein Faktor frei: Jedes Vielfache von n ist ebenfalls richtig."],
      ["Beide Bedingungen zusammen lassen für n zwei Möglichkeiten übrig, die Richtung hat zwei Lösungen.", "n und −n zeigen in dieselbe Gerade. Es bleibt eine Richtung."]], 2)],
      "Wie viele Bedingungen legen die Richtung von n fest?",
      "Wie viele Komponenten von n lassen sich frei wählen, wenn zwei Gleichungen gelten?",
      [wl("Eindeutige Richtung", "Zwei Bedingungen legen von den drei Komponenten zwei fest. Nur ein gemeinsamer Faktor bleibt frei.")]);
    return { intro, steps: [s1, s2, s3] };
  }
  // Stufe 3: a, b, n paarweise orthogonal
  const s2 = S("Gib einen Vektor c an, der auf a und auf b senkrecht steht. Er darf nicht der Nullvektor sein.",
    [vecInput(prim, { lead: "\\vec{c}=", rule: rule2, wrongs: [{ v: a, message: "Das ist der Vektor a selbst. Er steht nicht senkrecht auf sich selbst." }, { v: b, message: "Das ist der Vektor b selbst. Er steht nicht senkrecht auf sich selbst." }], width: 3 })],
    "c muss zwei Skalarprodukte 0 machen: a · c = 0 und b · c = 0. Wie viele Gleichungen für wie viele Unbekannte sind das?",
    "Setze für eine Komponente von c eine Zahl ein und löse die zwei Gleichungen für die anderen beiden.",
    [wl("Zwei Bedingungen", "c steht senkrecht auf a und auf b.", undefined, [`${vecTxt(a)} · c = 0`, `${vecTxt(b)} · c = 0`]), wl("Ein Beispiel", "Eine Komponente darf frei gewählt werden.", undefined, [`c = ${vecTxt(prim)}`])]);
  const d = Math.round(normV(prim));
  const s3 = S("Wie lang ist der kürzeste Vektor mit ganzzahligen Komponenten, der in diese Richtung zeigt? Gib den Betrag an.",
    [line("|c| = ", N(d, [mr(Math.abs(prim[0]) + Math.abs(prim[1]) + Math.abs(prim[2]), "Das ist die Summe der Beträge der Komponenten. Der Betrag ist die Wurzel aus der Summe der Quadrate.", 0), mr(rq2(prim[0] * prim[0] + prim[1] * prim[1] + prim[2] * prim[2]), "Das ist die Summe der Quadrate. Es fehlt noch die Wurzel.", 0)], { width: 3 }))],
    "Wie bekommst du aus deinem c einen Vektor ohne gemeinsamen Teiler der Komponenten? Wie rechnest du dann den Betrag?",
    "Der Betrag ist die Wurzel aus der Summe der Quadrate der Komponenten.",
    [wl("Betrag", "Der kürzeste ganzzahlige Vektor hat keinen gemeinsamen Teiler der Komponenten. Sein Betrag ist die Wurzel aus der Summe der Quadrate.", undefined, [`|c| = √(${prim.map((x) => `${pt(x)}²`).join(" + ")}) = ${fm(d)}`])]);
  const fi = prim.findIndex((x) => x !== 0);
  const sol: V3 = mulV(prim, prim[fi] > 0 ? 2 : -2) as V3;
  const s4 = S(`Gib den Vektor in dieser Richtung an, der doppelt so lang ist wie der kürzeste ganzzahlige Vektor aus dem vorigen Schritt und dessen ${fi + 1}. Komponente positiv ist.`,
    [vecInput(sol, { lead: "\\vec{e}=", wrongs: [{ v: mulV(sol, -1), message: `Die ${fi + 1}. Komponente soll positiv sein. Prüfe die Richtung.` }, { v: prim, message: "Dieser Vektor ist nur einfach so lang. Gesucht ist der doppelt so lange." }], width: 3 })],
    "Doppelt so lang heißt: Alle Komponenten werden mit demselben Faktor multipliziert. Mit welchem?",
    "Prüfe zum Schluss das Vorzeichen der geforderten Komponente.",
    [wl("Verdoppeln", "Jede Komponente wird verdoppelt. Das Vorzeichen richtet sich nach der Vorgabe.", undefined, [`e = ${vecTxt(sol)}`])]);
  return { intro, steps: [s2, s3, s4] };
}
const rq2 = (v: number) => Math.round(v * 1e6) / 1e6;

// ===========================================================================
// knobel-qvek-schwerpunkt: Schwerpunkt als Mittelwert

function schwerpunkt(level: Level, rng: Rng) {
  const n = level === 3 ? 4 : 3;
  const pts = retry(() => {
    const ps = Array.from({ length: n }, () => randV(rng, -4, 4));
    const sum = ps.reduce((s, p) => addV(s, p), [0, 0, 0] as V3);
    if (sum.some((x) => x % n !== 0)) return null;
    if (n === 4) { const s3 = addV(addV(ps[0], ps[1]), ps[2]); if (s3.some((x) => x % 3 !== 0)) return null; }
    if (new Set(ps.map((p) => p.join(","))).size < n || isZeroV(sum)) return null;
    // nicht alle in einer Ebene (Tetraeder) bzw. nicht kollinear (Dreieck)
    if (n === 3 && isZeroV(crossV(subV(ps[1], ps[0]), subV(ps[2], ps[0])))) return null;
    if (n === 4 && dotV(crossV(subV(ps[1], ps[0]), subV(ps[2], ps[0])), subV(ps[3], ps[0])) === 0) return null;
    return ps;
  });
  const labels = ["A", "B", "C", "D"].slice(0, n);
  const sum = pts.reduce((s, p) => addV(s, p), [0, 0, 0] as V3);
  const Sg = mulV(sum, 1 / n);
  const intro = [text(n === 3
    ? `Ein Dreieck hat die Ecken ${labels.map((l, i) => P(l, pts[i])).join(", ")}. Der Schwerpunkt S ist der Mittelwert der Ortsvektoren der Ecken.`
    : `Ein Tetraeder hat die Ecken ${labels.map((l, i) => P(l, pts[i])).join(", ")}. Der Schwerpunkt S ist der Mittelwert der Ortsvektoren der vier Ecken.`)];
  const steps = [];
  if (level >= 2) {
    steps.push(S(`Berechne die Summe der ${n} Ortsvektoren.`,
      [vecInput(sum, { lead: n === 3 ? "\\vec{a}+\\vec{b}+\\vec{c}=" : "\\vec{a}+\\vec{b}+\\vec{c}+\\vec{d}=", wrongs: [{ v: Sg, message: "Das ist schon der Mittelwert. Hier ist zunächst die Summe der Vektoren gefragt." }], width: 3 })],
      "Addiere die Vektoren komponentenweise: erst alle ersten Komponenten, dann alle zweiten, dann alle dritten.",
      `Die ersten Komponenten sind ${pts.map((p) => pt(p[0])).join(", ")}. Addiere sie.`,
      [wl("Komponentenweise addieren", "Jede Komponente der Summe ist die Summe der entsprechenden Komponenten.", undefined, [`Summe = ${vecTxt(sum)}`])]));
  }
  steps.push(S("Berechne den Schwerpunkt S.",
    [ptInput(Sg, { name: "S", wrongs: [{ v: sum, message: `Das ist die Summe der Ortsvektoren. Der Mittelwert entsteht, wenn du noch durch ${n} teilst.` }], width: 3 })],
    `Der Schwerpunkt ist der Mittelwert der Ortsvektoren: Addiere und teile durch ${n}.`,
    `Addiere die x₁-Koordinaten aller Ecken und teile durch ${n}. Mache dasselbe mit x₂ und x₃.`,
    [wl("Mittelwert", `Jede Koordinate von S ist der Mittelwert der entsprechenden Koordinaten der ${n} Ecken.`, undefined, [`S = (${labels.join(" + ")}) : ${n} = ${ptTxt("", Sg).trim()}`])]));
  if (n === 3) {
    const Ma = mulV(addV(pts[1], pts[2]), 0.5) as V3;
    if (Ma.some((x) => !Number.isInteger(x))) {
      // halbe Zahlen sind erlaubt: Dezimalfelder
    }
    steps.push(S("Bestimme den Mittelpunkt M der Seite BC.",
      [ptInput(Ma, { name: "M", wrongs: [{ v: Sg, message: "Das ist der Schwerpunkt. Gesucht ist die Mitte der Seite BC." }], width: 4 })],
      "Die Mitte einer Strecke ist der Mittelwert der Ortsvektoren ihrer Endpunkte.",
      "Addiere die Koordinaten von B und C und halbiere.",
      [wl("Mitte der Seite", "Der Mittelpunkt von BC ist der Mittelwert von B und C.", undefined, [`M = (B + C) : 2 = ${ptTxt("", Ma).trim()}`])]));
    const fo = pick(rng, [{ l: "AS : SM", x: 2, y: 1 }, { l: "AS : AM", x: 2, y: 3 }, { l: "SM : AM", x: 1, y: 3 }, { l: "AM : SM", x: 3, y: 1 }]);
    const [l1, l2] = fo.l.split(" : ");
    steps.push(verhaeltnis("S liegt auf der Strecke AM.", fo,
      `Vergleiche die Längen der Strecken ${l1} und ${l2}. Wie verhalten sich ihre Vektoren zueinander?`,
      "Schreibe die beiden Strecken als Vielfache desselben Vektors und vergleiche die Faktoren.",
      [wl("Vektoren vergleichen", "Alle drei Punkte liegen auf einer Geraden. Die Vektoren sind Vielfache voneinander.", undefined, [`AS = ${vecTxt(subV(Sg, pts[0]))}`, `SM = ${vecTxt(subV(Ma, Sg))}`]), wl("Verhältnis", "Der Schwerpunkt teilt die Seitenhalbierende von der Ecke aus im Verhältnis 2 : 1.", undefined, [`${fo.l} = ${fo.x} : ${fo.y}`])]));
  } else {
    const Sface = mulV(addV(addV(pts[0], pts[1]), pts[2]), 1 / 3) as V3;
    steps.push(S("Der Punkt T ist der Schwerpunkt des Dreiecks ABC (ohne D). Bestimme T.",
      [ptInput(Sface, { name: "T", wrongs: [{ v: Sg, message: "Das ist der Schwerpunkt aller vier Ecken. Gesucht ist der Schwerpunkt der drei Ecken A, B und C." }], width: 4 })],
      "Der Schwerpunkt eines Dreiecks ist der Mittelwert der drei Ecken.",
      "Addiere die Koordinaten von A, B und C und teile durch 3.",
      [wl("Schwerpunkt des Dreiecks", "Mittelwert der drei Ortsvektoren.", undefined, [`T = (A + B + C) : 3 = ${ptTxt("", Sface).trim()}`])]));
    const fo = pick(rng, [{ l: "DS : ST", x: 3, y: 1 }, { l: "DS : DT", x: 3, y: 4 }, { l: "ST : DT", x: 1, y: 4 }, { l: "DT : ST", x: 4, y: 1 }]);
    const [l1, l2] = fo.l.split(" : ");
    steps.push(verhaeltnis("S liegt auf der Strecke DT.", fo,
      `Schreibe S als gewichteten Mittelwert von D und T. Wie schwer ist D, wie schwer sind A, B und C zusammen? Vergleiche dann ${l1} und ${l2}.`,
      "Der Punkt mit dem größeren Gewicht liegt näher an S. Wie verhalten sich die Abstände zu den Gewichten?",
      [wl("Gewichte", "Der Schwerpunkt des Tetraeders ist der gewichtete Mittelwert aus D (Gewicht 1) und T (Gewicht 3).", undefined, ["S = (D + 3 · T) : 4"]), wl("Verhältnis", "S liegt dreimal so weit von D entfernt wie von T.", undefined, [`${fo.l} = ${fo.x} : ${fo.y}`])]));
  }
  steps.push(S("Warum ist der Schwerpunkt der Mittelwert der Ortsvektoren?",
    [pickOne(rng, "Gleich schwere Ecken balancieren beim Mittelwert der Ortsvektoren.", [["S ist der Mittelpunkt einer Seitenhalbierenden.", "S teilt die Seitenhalbierende im Verhältnis, nicht in der Mitte."],
      ["Der Schwerpunkt ist der Punkt, der von allen Ecken gleich weit entfernt ist.", "Der gleiche Abstand zu allen Ecken gehört zum Umkreismittelpunkt, nicht zum Schwerpunkt."]], steps.length)],
    "Schau in deine Formel für S. Zählt eine Ecke mehr als die anderen?",
    "Prüfe jede Antwort an deinen Ergebnissen. Ist S eine Mitte? Ist S von allen Ecken gleich weit entfernt?",
    [wl("Balancepunkt", "Der Mittelwert gewichtet jede Ecke gleich. Das ist der Balancepunkt gleich schwerer Punkte.")]));
  return { intro, steps };
}

/** Verhältnis x : y in gekürzter Form; keyInstruction: Fingerabdruck wie ohne den Zusatz „gekürzt“ */
function verhaeltnis(punkte: string, fo: { l: string; x: number; y: number }, hint: string, hintRetry: string, worked: Parameters<typeof S>[4]) {
  const reihe = "Prüfe die Reihenfolge: Welche der beiden Strecken ist die längere?";
  const feld = (v: number, other: number) => num(v, [
    mr(other, other === 2 * v || other === 3 * v ? "Prüfe die Reihenfolge der Strecken und ob du vollständig gekürzt hast." : reihe, 0),
    ...[2 * v, 3 * v].filter((w) => w !== other).map((w) => mr(w, "Kürze das Verhältnis so weit wie möglich.", 0)),
  ].filter((m) => m.value !== v), { width: 2 });
  const vorn = `${punkte} Gib das Verhältnis ${fo.l} der Längen an`;
  return {
    ...S(`${punkte} Gib das Verhältnis ${fo.l} der Längen an. Kürze so weit wie möglich.`, [text(`${fo.l} = `, feld(fo.x, fo.y), " : ", feld(fo.y, fo.x))], hint, hintRetry, worked),
    keyInstruction: `${vorn}, mit kleinen ganzen Zahlen.`,
  };
}

export const knobelK12VektorenBlocks: BlockDef[] = [
  blk("knobel-qvek-wuerfel", wuerfel as never),
  blk("knobel-qvek-schnitt", schnitt as never),
  blk("knobel-qvek-rechtwinklig", rechtwinklig as never),
  blk("knobel-qvek-senkrecht", senkrecht as never),
  blk("knobel-qvek-schwerpunkt", schwerpunkt as never),
];

