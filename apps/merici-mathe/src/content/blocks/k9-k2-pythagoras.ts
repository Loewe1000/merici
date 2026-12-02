// Klasse 9 · Kapitel 2 Satzgruppe des Pythagoras (2.1–2.4)
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-9.md. Helfer in util-k9-k2.ts (Rundung, Wurzeln, Tripel,
// Dreieck nach Rolle, Quader) – baut auf util-k8-k2.ts und helpers.ts auf.
import { roundTo } from "@schule/luecken/src/content/formats";
import { chainTex, m, texNum, textWithMath } from "@schule/luecken/src/content/math";
import type { BlockDef, ConstrContent, ConstrElem, Content, DrawColor, EquationGap, FigureItem, Inline, Level, MathSlot, Mistake, Pt, Rng, SelectGap, TermGap } from "../types";
import {
  altitudeFoot, block, lintChecked, padLabels, box, centroid, chance, choiceWith, clean, cornerOf, dec, type Draft, type Fig, fit, fmt, fr, isSquare,
  lower, mapItem, mid, mk, multiWith, sample, nameAt, nu, pick, PRIMITIVE, pyramid, randInt, rd, retry, rootEq, rootText, roundWord, rp, rtFig, shuffle,
  simplifyRoot, st, text, triples, u, W,
} from "./util-k9-k2";
import { constrCards } from "@schule/luecken/src/content/constr";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";
import { rectangle } from "@schule/luecken/src/content/sketchkit";

// ===========================================================================
// Gemeinsame Bausteine

const UNITS = ["cm", "m", "dm", "mm"] as const;
const LETTER_SETS: [string, string, string][] = [["R", "S", "T"], ["P", "Q", "R"], ["D", "E", "F"], ["K", "L", "M"], ["U", "V", "W"], ["X", "Y", "Z"], ["E", "F", "G"]];
const ROT_ANY = [20, 35, 60, 110, 135, 160, 200, 225, 250, 290, 315, 340];

/** Subtrahend in Klammern, nur wenn er negativ ist: „(−2)“, aber „5“ */
const brk = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));

/** Länge in Klammern zum Quadrieren: „(8 cm)²“ */
const sqL = (v: number, unit: string) => `(${fmt(v)} ${unit})²`;
/** Quadrat einer Länge als Flächenmaß: v = 8, „cm“ → „64 cm²“ */
const sqA = (v: number, unit: string) => `${fmt(clean(v * v))} ${unit}²`;

/** Zahl mit Einheit als TeX-Baustein für Formeln in Anweisungen: „3,5 cm“ → „3{,}5\,\text{cm}“ */
const uTex = (v: number, unit: string) => `${fmt(v).replace(",", "{,}")}\\,\\text{${unit}}`;

/** zyklische Anordnung der Namen, sodass der rechte Winkel bei `right` liegt (rightTriangle: rechter Winkel bei names[2]) */
function namesWithRight(set: readonly [string, string, string], rightIndex: number): [string, string, string] {
  return [set[(rightIndex + 1) % 3], set[(rightIndex + 2) % 3], set[rightIndex]];
}

/** Auswahl „Hypotenuse / Kathete“ mit Hinweisen */
function roleSel(isHyp: boolean): SelectGap {
  return isHyp
    ? { gap: "select", options: ["Hypotenuse", "Kathete"], answer: 0, mistakes: [{ option: 1, message: "Diese Seite liegt dem rechten Winkel gegenüber – sie ist die längste Seite." }] }
    : { gap: "select", options: ["Hypotenuse", "Kathete"], answer: 1, mistakes: [{ option: 0, message: "Diese Seite liegt am rechten Winkel an. Die Hypotenuse liegt ihm gegenüber." }] };
}

const eqGap = (answer: string, vars: string[], mistakes: { equation: string; message: string }[] = []): EquationGap => {
  const gap: EquationGap = { gap: "equation", answer, vars };
  if (mistakes.length) gap.mistakes = mistakes;
  return gap;
};

const termGap = (answer: string, vars: string[], extra: Partial<TermGap> = {}): TermGap => ({ gap: "term", answer, vars, ...extra });

/** Mathe-Koordinaten (y nach oben) → Kästchen (y nach unten) */
const up = (ps: readonly Pt[]): Pt[] => ps.map(([x, y]) => rp([x, -y]));

// ===========================================================================
// 2.1 Satz des Pythagoras

// pyth-seiten-benennen ------------------------------------------------------------------------

function seitenBenennen(level: Level, rng: Rng): Draft {
  const la = randInt(rng, 3, 9), lb = randInt(rng, 3, 9);
  const mirror = chance(rng, 0.5);
  const size = randInt(rng, 6, 8);
  if (level === 3 && chance(rng, 0.5)) return teildreieckHyp(rng, la, lb, mirror);
  let names: [string, string, string];
  if (level === 1) names = ["A", "B", "C"];
  else if (level === 2) names = pick(rng, [["B", "C", "A"], ["C", "A", "B"]] as [string, string, string][]);
  else names = namesWithRight(pick(rng, LETTER_SETS), randInt(rng, 0, 2));
  const [x, y, z] = names.map(lower);
  const fig = rtFig(la, lb, { names, sides: { a: x, b: y, c: z }, rotate: level === 1 ? 0 : pick(rng, ROT_ANY), mirror }, size);
  const letters = [x, y, z].sort();
  const table: Content = { t: "table", head: [["Seite"], ["Rolle"]], rows: letters.map((s) => [[s], [roleSel(s === z)]]) };
  return {
    steps: [st(
      "Gib für jede Seite an, ob sie Hypotenuse oder Kathete ist.",
      [fig, table],
      `Der rechte Winkel ist bei ${names[2]} markiert. Welche Seite liegt ihm direkt gegenüber?`,
      `Der rechte Winkel liegt bei ${names[2]}. Gegenüber liegt ${z} – das ist die Hypotenuse. ${x} und ${y} liegen am rechten Winkel an: Das sind die Katheten.`,
      [
        W("Rechten Winkel suchen", `Der rechte Winkel ist bei ${names[2]} markiert.`),
        W("Hypotenuse", `Die Seite gegenüber dem rechten Winkel ist ${z}. Sie ist die längste Seite.`),
        W("Katheten", `Die beiden Seiten am rechten Winkel, ${x} und ${y}, sind die Katheten.`),
      ],
    )],
  };
}

const FOOTS = ["D", "H", "F", "N"];

/** Stufe 3: Hypotenuse eines Teildreiecks (Höhe auf die Hypotenuse eingezeichnet) */
function teildreieckHyp(rng: Rng, la: number, lb: number, mirror: boolean): Draft {
  const set = pick(rng, [["A", "B", "C"] as [string, string, string], ...LETTER_SETS]);
  const names = namesWithRight(set, randInt(rng, 0, 2));
  const footName = FOOTS.find((f) => !names.includes(f))!;
  const fig = rtFig(la, lb, { names, rotate: pick(rng, [0, ...ROT_ANY]), mirror, altitude: {} }, 8);
  const foot = altitudeFoot(fig)!;
  const C = cornerOf(fig, 2);
  fig.items.push(nameAt(foot, C, footName, 0.8));
  const seg = (p: string, q: string) => [p, q].sort().join("");
  const left = chance(rng, 0.5);
  const other = left ? names[0] : names[1];
  const tri = `${other}${footName}${names[2]}`;
  const hyp = seg(other, names[2]);
  const leg = seg(other, footName);
  const alt = seg(footName, names[2]);
  const big = seg(names[0], names[1]);
  const correct = hyp;
  return {
    steps: [st(
      `Welche Strecke ist im Teildreieck ${tri} die Hypotenuse?`,
      [fig, choiceWith(rng, correct, [
        { option: alt, message: `${alt} ist die Höhe. Im Teildreieck ${tri} liegt sie am rechten Winkel bei ${footName} an – sie ist eine Kathete.` },
        { option: leg, message: `${leg} liegt am rechten Winkel bei ${footName} an – das ist eine Kathete.` },
        { option: big, message: `${big} ist die Hypotenuse des großen Dreiecks; im Teildreieck ${tri} kommt ${big} nur als Teilstück vor. Die Hypotenuse von ${tri} liegt gegenüber dem rechten Winkel bei ${footName}.` },
      ])],
      `Wo steht die Höhe senkrecht auf der Grundseite ${big}?`,
      `Das Teildreieck ${tri} hat den rechten Winkel bei ${footName}. Gegenüber liegt ${hyp}: Das ist seine Hypotenuse.`,
      [
        W("Rechter Winkel im Teildreieck", `Die Höhe steht senkrecht auf ${big}. Das Teildreieck ${tri} hat seinen rechten Winkel also bei ${footName}.`),
        W("Hypotenuse", `Gegenüber von ${footName} liegt die Strecke ${hyp}. Sie ist die Hypotenuse des Teildreiecks.`),
      ],
    )],
  };
}

// pyth-gleichung-aufstellen ------------------------------------------------------------------

function gleichungAufstellen(level: Level, rng: Rng): Draft {
  if (level === 3) return gleichungZweiDreiecke(rng);
  const la = randInt(rng, 3, 9), lb = randInt(rng, 3, 9);
  const names: [string, string, string] = level === 1 ? ["A", "B", "C"] : pick(rng, [["B", "C", "A"], ["C", "A", "B"]] as [string, string, string][]);
  const [x, y, z] = names.map(lower);
  const fig = rtFig(la, lb, {
    names, sides: { a: x, b: y, c: z }, rotate: level === 1 ? pick(rng, [0, 0, 15, 345, 180]) : pick(rng, ROT_ANY), mirror: chance(rng, 0.5),
  }, randInt(rng, 6, 8));
  const vars = [x, y, z].sort();
  const wrongHyp = "Allein auf einer Seite steht das Quadrat der Hypotenuse – der Seite gegenüber dem rechten Winkel.";
  const gap = eqGap(`${x}^2+${y}^2=${z}^2`, vars, [
    { equation: `${x}^2+${z}^2=${y}^2`, message: wrongHyp },
    { equation: `${y}^2+${z}^2=${x}^2`, message: wrongHyp },
    { equation: `${x}+${y}=${z}`, message: "Im Satz des Pythagoras werden die Seitenlängen quadriert." },
  ]);
  return {
    steps: [st(
      "Stelle für das Dreieck die Gleichung nach dem Satz des Pythagoras auf.",
      [fig, text("Gleichung: ", gap)],
      `Welche Seite liegt dem rechten Winkel bei ${names[2]} gegenüber? Ihr Quadrat steht allein auf der linken Seite der Gleichung.`,
      `Rechter Winkel bei ${names[2]}, also ist ${z} die Hypotenuse: ${x}² + ${y}² = ${z}².`,
      [
        W("Hypotenuse finden", `Der rechte Winkel liegt bei ${names[2]}. Gegenüber liegt ${z}: Das ist die Hypotenuse.`),
        W("Gleichung", `Kathetenquadrate addieren ergibt das Hypotenusenquadrat: ${x}² + ${y}² = ${z}².`),
      ],
    )],
  };
}

const PIECES: [string, string][] = [["x", "y"], ["u", "v"], ["m", "n"], ["r", "s"]];

/** Stufe 3: Dreieck mit Höhe – zwei rechtwinklige Teildreiecke, zwei Gleichungen */
function gleichungZweiDreiecke(rng: Rng): Draft {
  const set = pick(rng, [["A", "B", "C"], ["P", "Q", "R"], ["K", "L", "M"], ["E", "F", "G"]] as [string, string, string][]);
  const footName = FOOTS.find((f) => !set.includes(f))!;
  const sides = set.map(lower);
  const [p1, p2] = pick(rng, PIECES.filter((pp) => !pp.some((l) => sides.includes(l))));
  const base = randInt(rng, 9, 12), d = randInt(rng, 3, base - 3), H = randInt(rng, 5, 7);
  const [A, B, C] = up([[0, 0], [base, 0], [d, H]]);
  const D: Pt = [d, 0];
  const [a, b] = [sides[0], sides[1]];
  const items: FigureItem[] = [
    { k: "polygon", points: [A, B, C], sideLabels: [null, a, b] },
    { k: "segment", from: C, to: D, dashed: true, label: "h" },
    { k: "right-angle", at: D, a: C, b: B },
    { k: "text", at: [d / 2, 0.8], text: p1 },
    { k: "text", at: [(d + base) / 2, 0.8], text: p2 },
    { k: "text", at: [d, 1.1], text: footName },
    nameAt(A, [base / 2, -H / 3], set[0]), nameAt(B, [base / 2, -H / 3], set[1]), nameAt(C, [d, 0], set[2]),
  ];
  const fig = fit(items, { keepLabels: true });
  const leftTri = `${set[0]}${footName}${set[2]}`, rightTri = `${footName}${set[1]}${set[2]}`;
  const mk1 = (tri: string, piece: string, hyp: string, otherHyp: string, varsList: string[]) => st(
    `Stelle die Gleichung nach dem Satz des Pythagoras für das Teildreieck ${tri} auf.`,
    [text("Gleichung: ", eqGap(`${piece}^2+h^2=${hyp}^2`, varsList, [
      { equation: `${piece}^2+${hyp}^2=h^2`, message: `Die Höhe h ist hier eine Kathete. Allein steht die Seite gegenüber dem rechten Winkel bei ${footName}.` },
      { equation: `h^2+${hyp}^2=${piece}^2`, message: `Allein steht die Seite gegenüber dem rechten Winkel bei ${footName}.` },
      { equation: `${piece}^2+h^2=${otherHyp}^2`, message: `Die Seite ${otherHyp} gehört nicht zum Teildreieck ${tri}.` },
    ]))],
    `Im Teildreieck ${tri} liegt der rechte Winkel bei ${footName}. Welche seiner Seiten liegt ihm gegenüber?`,
    `Im Teildreieck ${tri} liegt der rechte Winkel bei ${footName}, die Hypotenuse ist ${hyp}: ${piece}² + h² = ${hyp}².`,
    [
      W("Teildreieck", `Das Teildreieck ${tri} hat die Seiten ${piece}, h und ${hyp}.`),
      W("Hypotenuse", `Die Höhe steht senkrecht, der rechte Winkel ist bei ${footName}. Gegenüber liegt ${hyp}.`),
      W("Gleichung", `${piece}² + h² = ${hyp}²`),
    ],
  );
  const s1 = mk1(leftTri, p1, b, a, [a, b, "h", p1].sort());
  const s2 = mk1(rightTri, p2, a, b, [a, b, "h", p2].sort());
  return { intro: [fig, text(`Die Abschnitte auf der Grundseite heißen ${p1} und ${p2}; die Höhe heißt h.`)], steps: chance(rng, 0.5) ? [s1, s2] : [s2, s1] };
}

// pyth-quadrate-flaeche ----------------------------------------------------------------------

const AREA_UNITS = ["cm²", "m²", "dm²", "mm²"];

function quadrateFlaeche(level: Level, rng: Rng): Draft {
  if (level === 3) return pythagorasBaum(rng);
  const unit = pick(rng, AREA_UNITS);
  const [Aa, Ab] = retry(() => [randInt(rng, 5, 90), randInt(rng, 5, 90)], ([p, q]) => p !== q && Math.min(p, q) / Math.max(p, q) > 0.3);
  const Ac = Aa + Ab;
  const seekHyp = level === 1;
  const seekA = chance(rng, 0.5);
  const lab = (v: number) => `${fmt(v)} ${unit}`;
  const squares = seekHyp ? { a: lab(Aa), b: lab(Ab), c: "?" } : seekA ? { a: "?", b: lab(Ab), c: lab(Ac) } : { a: lab(Aa), b: "?", c: lab(Ac) };
  const fig = rtFig(Math.sqrt(Aa), Math.sqrt(Ab), { squares, seek: seekHyp ? "c" : seekA ? "a" : "b", rotate: pick(rng, [0, 0, 180, 20, 340]), mirror: chance(rng, 0.5), names: ["A", "B", "C"] }, 4.5);
  const answer = seekHyp ? Ac : seekA ? Aa : Ab;
  const known = seekHyp ? null : seekA ? Ab : Aa;
  // Fehllesart Seitenlänge: Wurzel gezogen (auch gerundet) oder noch einmal quadriert
  const root = Math.sqrt(answer);
  const rootMs: Mistake[] = Number.isInteger(root)
    ? [mk(root, "Das wäre die Seitenlänge des Quadrats. Gefragt ist der Flächeninhalt.")]
    : [mk(clean(Math.round(root * 10) / 10), "Das wäre die gerundete Seitenlänge. Die Zahl im Quadrat ist schon der Flächeninhalt, da musst du keine Wurzel ziehen."),
      mk(Math.round(root), "Auch auf ganze Zahlen gerundet bleibt das die Seitenlänge. Gefragt ist der Flächeninhalt, also die Zahl, die im Quadrat stehen würde.")];
  const squaredM = mk(answer * answer, "Die Zahlen in den Quadraten sind schon Flächeninhalte. Quadriere nicht noch einmal.");
  const mistakes: Mistake[] = (seekHyp
    ? [mk(Math.abs(Aa - Ab), "Das große Quadrat ist so groß wie die beiden kleinen zusammen, nicht wie ihr Unterschied."),
      mk(Math.sqrt(Aa) + Math.sqrt(Ab), "Die Zahlen in den Quadraten sind Flächeninhalte. Du musst keine Wurzeln ziehen, die Flächeninhalte addierst du direkt."),
      ...rootMs, squaredM]
    : [mk(Ac + known!, "Das gesuchte Quadrat liegt an einer Kathete. Es ist kleiner als das Quadrat über der Hypotenuse."),
      mk(Ac - Math.sqrt(known!), "Die Zahlen in den Quadraten sind Flächeninhalte. Du musst keine Wurzeln ziehen, du subtrahierst die Flächeninhalte direkt."),
      ...rootMs, squaredM]
  ).filter((m, i, arr) => m.value !== answer && Number.isFinite(m.value) && arr.findIndex((o) => o.value === m.value) === i);
  const recognize = "Das Quadrat über der Hypotenuse liegt dem rechten Winkel gegenüber.";
  return {
    steps: [{
      ...st(
        "Die Zahlen in den Quadraten sind Flächeninhalte in " + unit + ". Berechne den Flächeninhalt des Quadrats mit dem Fragezeichen.",
        [fig, text("Flächeninhalt: ", nu(answer, unit, mistakes))],
        seekHyp
          ? `${recognize} Welches Quadrat ist das hier? Wie hängt es mit den beiden anderen (${u(Aa, unit)} und ${u(Ab, unit)}) zusammen?`
          : `${recognize} Welches Quadrat ist das hier? Es ist ${u(Ac, unit)} groß, das bekannte kleine ${u(known!, unit)}.`,
        seekHyp ? "Hypotenusenquadrat = Kathetenquadrat + Kathetenquadrat" : "Hypotenusenquadrat − bekanntes Kathetenquadrat = gesuchtes Kathetenquadrat",
        [
          W("Satz des Pythagoras", "Die beiden Kathetenquadrate zusammen sind so groß wie das Hypotenusenquadrat."),
          seekHyp ? W("Addieren", "Das Hypotenusenquadrat ist gesucht. Addiere die Flächeninhalte der beiden kleinen Quadrate.")
            : W("Subtrahieren", "Ein Kathetenquadrat ist gesucht. Ziehe vom großen Quadrat das bekannte kleine ab."),
        ],
      ),
      hintRetry: seekHyp
        ? `Die beiden Kathetenquadrate zusammen sind so groß wie das Hypotenusenquadrat. Was machst du mit ${fmt(Aa)} und ${fmt(Ab)}?`
        : `Das Hypotenusenquadrat ist so groß wie beide Kathetenquadrate zusammen. Was musst du von ${fmt(Ac)} abziehen, damit das gesuchte Quadrat übrig bleibt?`,
    }],
  };
}

/** Quadrat über pq auf der Seite gegenüber von `away` (Mathe-Koordinaten) */
function sqOn(p: Pt, q: Pt, away: Pt): Pt[] {
  const dx = q[0] - p[0], dy = q[1] - p[1];
  let nx = -dy, ny = dx;
  const mm = mid(p, q);
  if ((away[0] - mm[0]) * nx + (away[1] - mm[1]) * ny > 0) { nx = -nx; ny = -ny; }
  return [p, q, [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]];
}

/** Spitze eines rechtwinkligen Dreiecks über pq (rechter Winkel an der Spitze), |p Spitze| = lp, weg von `away` */
function apexOn(p: Pt, q: Pt, away: Pt, lp: number): Pt {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L;
  let nx = -uy, ny = ux;
  const mm = mid(p, q);
  if ((away[0] - mm[0]) * nx + (away[1] - mm[1]) * ny > 0) { nx = -nx; ny = -ny; }
  const cos = lp / L, sin = Math.sqrt(Math.max(0, 1 - cos * cos));
  return [p[0] + lp * (cos * ux + sin * nx), p[1] + lp * (cos * uy + sin * ny)];
}

/** Stufe 3: Pythagoras-Baum mit zwei Stufen */
function pythagorasBaum(rng: Rng): Draft {
  const unit = pick(rng, ["cm²", "cm²", "m²", "dm²"]);
  const [A11, A12, A2] = retry(
    () => [randInt(rng, 4, 30), randInt(rng, 4, 30), randInt(rng, 6, 40)],
    ([p, q, r]) => p !== q && Math.min(p, q) / Math.max(p, q) > 0.35 && (p + q) / r > 0.45 && (p + q) / r < 2.6,
  );
  const A1 = A11 + A12, A0 = A1 + A2;
  const splitLeft = chance(rng, 0.5);
  // Maßstab: unterstes Quadrat 4,5 Kästchen
  const f = 4.5 / Math.sqrt(A0);
  const s0 = 4.5;
  const P: Pt = [0, s0], Q: Pt = [s0, s0];
  const base: Pt[] = [[0, 0], [s0, 0], Q, P];
  // Teilung: links (an P) liegt das Quadrat, das weiter geteilt wird
  const leftArea = splitLeft ? A1 : A2;
  const R = apexOn(P, Q, [s0 / 2, s0 / 2], Math.sqrt(leftArea) * f);
  const sqL = sqOn(P, R, Q), sqR = sqOn(R, Q, P);
  const outer = splitLeft ? sqL : sqR;
  // äußere Kante des geteilten Quadrats: Ecken 3 → 2
  const p2 = outer[3], q2 = outer[2];
  const R2 = apexOn(p2, q2, centroid(outer), Math.sqrt(A11) * f);
  const sq11 = sqOn(p2, R2, q2), sq12 = sqOn(R2, q2, p2);
  const variant = randInt(rng, 0, 2);
  // 0: unterstes Quadrat gesucht · 1: ungeteiltes Quadrat gesucht · 2: ein äußeres kleines Quadrat gesucht
  const lab = (v: number) => fmt(v);
  const whole = splitLeft ? sqR : sqL;
  const polys: { pts: Pt[]; label?: string; seek?: boolean }[] = [
    { pts: base, label: variant === 0 ? "?" : lab(A0), seek: variant === 0 },
    { pts: outer },
    { pts: whole, label: variant === 1 ? "?" : lab(A2), seek: variant === 1 },
    { pts: sq11, label: lab(A11) },
    { pts: sq12, label: variant === 2 ? "?" : lab(A12), seek: variant === 2 },
  ];
  const items: FigureItem[] = polys.map((pp) => {
    const it: FigureItem = { k: "polygon", points: up(pp.pts), fill: pp.seek ? "coral" : true };
    if (pp.label) it.label = pp.label;
    return it;
  });
  items.push({ k: "polygon", points: up([P, Q, R]) }, { k: "polygon", points: up([p2, q2, R2]) });
  // rechte Winkel in beiden Dreiecken
  const [uR, uP, uQ, uR2, up2, uq2] = up([R, P, Q, R2, p2, q2]);
  items.push({ k: "right-angle", at: uR, a: uP, b: uQ }, { k: "right-angle", at: uR2, a: up2, b: uq2 });
  const fig = fit(items, { margin: 0.8, keepLabels: true });
  const answer = variant === 0 ? A0 : variant === 1 ? A2 : A12;
  const mistakes: Mistake[] = variant === 0
    ? [mk(A11 + A12, "Das ist das mittlere Quadrat. Das ungeteilte Quadrat gehört noch dazu."), mk(A11 + A2, `Das Quadrat mit ${fmt(A12)} ${unit} fehlt noch.`), mk(A12 + A2, `Das Quadrat mit ${fmt(A11)} ${unit} fehlt noch.`)]
    : variant === 1
      ? [mk(A0 - A11, `Du hast nur das Quadrat mit ${fmt(A11)} ${unit} abgezogen. Das andere kleine Quadrat gehört auch dazu.`), mk(A0 - A12, `Du hast nur das Quadrat mit ${fmt(A12)} ${unit} abgezogen. Das andere kleine Quadrat gehört auch dazu.`), mk(A0 + A1, "Das gesuchte Quadrat ist kleiner als das unterste, du musst abziehen.")]
      : [mk(A0 - A11, "Du hast das bekannte kleine Quadrat abgezogen. Das ungeteilte Quadrat gehört auch dazu."), mk(A0 - A2, "Das ist das mittlere Quadrat. Das bekannte kleine Quadrat musst du noch abziehen."), mk(A1 + A11, "Das gesuchte Quadrat ist kleiner als das mittlere Quadrat, du musst abziehen.")];
  const worked = variant === 0
    ? [W("Obere Stufe", "Die beiden kleinsten Quadrate sind zusammen so groß wie das mittlere Quadrat, auf dem sie sitzen.", [`${u(A11, unit)} + ${u(A12, unit)} = ${u(A1, unit)}`]),
      W("Untere Stufe", "Das mittlere und das ungeteilte Quadrat ergeben das unterste Quadrat.", [`${u(A1, unit)} + ${u(A2, unit)} = ${u(A0, unit)}`])]
    : variant === 1
      ? [W("Obere Stufe", "Die beiden kleinsten Quadrate ergeben zusammen das mittlere Quadrat, auf dem sie sitzen.", [`${u(A11, unit)} + ${u(A12, unit)} = ${u(A1, unit)}`]),
        W("Untere Stufe", "Das unterste Quadrat minus das mittlere Quadrat ergibt das gesuchte.", [`${u(A0, unit)} − ${u(A1, unit)} = ${u(A2, unit)}`])]
      : [W("Untere Stufe", "Ziehe vom untersten Quadrat das ungeteilte ab. Das ergibt das mittlere Quadrat.", [`${u(A0, unit)} − ${u(A2, unit)} = ${u(A1, unit)}`]),
        W("Obere Stufe", "Ziehe davon das bekannte kleine Quadrat ab.", [`${u(A1, unit)} − ${u(A11, unit)} = ${u(A12, unit)}`])];
  const hint = variant === 0
    ? `Die äußeren Quadrate sind ${u(A11, unit)}, ${u(A12, unit)} und ${u(A2, unit)} groß. Wie hängen sie mit dem untersten Quadrat zusammen?`
    : variant === 1
      ? `Das unterste Quadrat ist ${u(A0, unit)} groß. Welche zwei bekannten Flächen ziehst du davon ab?`
      : `Das unterste Quadrat ist ${u(A0, unit)} groß. Welche Flächen musst du bis zum Fragezeichen abziehen?`;
  const reference = variant === 0
    ? "Unterstes Quadrat = alle drei äußeren Quadrate zusammen"
    : variant === 1
      ? "Unterstes Quadrat − mittleres Quadrat = gesuchtes Quadrat"
      : "Unterstes Quadrat − ungeteiltes Quadrat − bekanntes kleines Quadrat = gesuchtes Quadrat";
  const hintRetry = variant === 0
    ? `${u(A11, unit)} + ${u(A12, unit)} = ${u(A1, unit)}. Welche Fläche kommt danach dazu?`
    : variant === 1
      ? A1 === answer
        ? "Die beiden kleinsten Quadrate ergeben zusammen das mittlere Quadrat. Was kommt danach?"
        : `${u(A11, unit)} + ${u(A12, unit)} = ${u(A1, unit)} ist das mittlere Quadrat. Wie kommst du damit weiter?`
      : "Ziehe vom untersten Quadrat zuerst das ungeteilte Quadrat ab. Wie viel bleibt übrig?";
  return {
    steps: [{
      ...st(
        `Die Zahlen in den Quadraten sind Flächeninhalte in ${unit}. Berechne den Flächeninhalt des Quadrats mit dem Fragezeichen.`,
        [fig, text("Flächeninhalt: ", nu(answer, unit, mistakes))],
        hint,
        reference,
        worked,
      ),
      hintRetry,
    }],
  };
}

// pyth-hypotenuse -----------------------------------------------------------------------------

/** Verstehens-Item in L1: Welche Gleichung gehört zum rechtwinkligen Dreieck? (Störaufgabe ohne Rechnen) */
function hypoGleichung(rng: Rng): Draft {
  const unit = pick(rng, UNITS);
  const [p, q] = pick(rng, triples(30));
  const [a, b] = chance(rng, 0.5) ? [p, q] : [q, p];
  const fig = rtFig(a, b, { sides: { a: `a = ${u(a, unit)}`, b: `b = ${u(b, unit)}`, c: "c" }, rotate: pick(rng, [0, 0, 180]), mirror: chance(rng, 0.5) });
  return {
    steps: [st(
      "In dem Dreieck ist der rechte Winkel bei C eingezeichnet. Welche Gleichung gehört dazu?",
      [fig, choiceWith(rng, "$c^2 = a^2 + b^2$", [
        { option: "$c^2 = a^2 - b^2$", message: "Die Kathetenquadrate werden addiert, nicht subtrahiert." },
        { option: "$c = a + b$", message: "Nicht die Seitenlängen addieren – quadriere a und b und addiere die Quadrate." },
        { option: "$c^2 = a \\cdot b$", message: "Der Satz des Pythagoras addiert die Quadrate, nicht das Produkt der Seiten." },
      ])],
      `Die Katheten sind ${u(a, unit)} und ${u(b, unit)} lang. Welche Seite liegt dem rechten Winkel gegenüber?`,
      "Die Seite gegenüber dem rechten Winkel ist c, die Hypotenuse: c² = a² + b².",
      [
        W("Hypotenuse", "c liegt gegenüber dem rechten Winkel und ist die längste Seite."),
        W("Gleichung", "Die Kathetenquadrate ergeben zusammen das Hypotenusenquadrat.", ["c² = a² + b²"]),
      ],
    )],
  };
}

function hypotenuse(level: Level, rng: Rng): Draft {
  const unit = pick(rng, UNITS);
  const rot = pick(rng, [0, 0, 180, 30, 330, 200]);
  const mirror = chance(rng, 0.5);
  if (level === 1) {
    if (chance(rng, 0.25)) return hypoGleichung(rng);
    const [p, q, c] = pick(rng, triples(30));
    const [a, b] = chance(rng, 0.5) ? [p, q] : [q, p];
    const fig = rtFig(a, b, { sides: { a: `a = ${u(a, unit)}`, b: `b = ${u(b, unit)}`, c: "c" }, rotate: rot, mirror });
    const c2 = c * c;
    return {
      steps: [{
        ...st(
          "Berechne erst ¤c^2¤ und dann die Länge der Hypotenuse ¤c¤.",
        [fig,
          text("¤c^2 =¤ ", nu(c2, `${unit}²`, [
            mk((a + b) ** 2, "Quadriere a und b einzeln und addiere dann die Quadrate."),
            mk(2 * a + 2 * b, "Hoch 2 heißt: die Zahl mal sich selbst – nicht mal 2."),
            mk(a + b, "Addiere die Quadrate von a und b, nicht die Längen."),
          ])),
          text("c = ", nu(c, unit, [
            mk(c2, "Das ist c². Zieh noch die Wurzel."),
            mk(a + b, "Die Hypotenuse ist kürzer als a und b zusammen."),
          ]))],
        `Die Katheten sind ${u(a, unit)} und ${u(b, unit)} lang. Welche Seite liegt dem rechten Winkel gegenüber?`,
        `c² = ${sqL(a, unit)} + ${sqL(b, unit)} = ${sqA(a, unit)} + ${sqA(b, unit)} = ${u(c2, `${unit}²`)}, also c = √(${u(c2, `${unit}²`)}) = ${u(c, unit)}`,
        [
          W("Satz des Pythagoras", "Der rechte Winkel liegt bei C, also ist c die Hypotenuse.", ["c² = a² + b²"]),
          W("Einsetzen", "Beide Katheten quadrieren und addieren.", [`c² = ${sqL(a, unit)} + ${sqL(b, unit)} = ${sqA(a, unit)} + ${sqA(b, unit)} = ${u(c2, `${unit}²`)}`]),
          W("Wurzel ziehen", "Die Länge ist die Wurzel aus c².", [`c = √(${u(c2, `${unit}²`)}) = ${u(c, unit)}`]),
        ],
        ),
        hintRetry: `${a}² = ${a * a} und ${b}² = ${b * b}. Addiere beide Quadrate.`,
      }],
    };
  }
  if (level === 2) {
    const [a, b] = retry(() => [dec(rng, 2, 15, 1), dec(rng, 2, 15, 1)], ([p, q]) => Math.min(p, q) / Math.max(p, q) > 0.3 && !isSquare(Math.round((p * p + q * q) * 100)));
    const d = pick(rng, [1, 1, 2]);
    const c = Math.sqrt(a * a + b * b);
    const fig = rtFig(a, b, { sides: { a: `a = ${u(a, unit)}`, b: `b = ${u(b, unit)}`, c: "c" }, rotate: rot, mirror });
    const c2 = clean(a * a + b * b);
    return {
      steps: [{
        ...st(
        `Berechne die Länge der Hypotenuse c und runde ${roundWord(d)}.`,
        [fig, text("c ≈ ", rd(c, d, unit, [
          mk(c2, `${fr(c2, d)} ${unit}² ist c² (gerundet). Gesucht ist die Länge c: Zieh noch die Wurzel aus c².`),
          mk(a + b, "Die Hypotenuse ist kürzer als a und b zusammen. Addiere die Quadrate."),
          mk(Math.sqrt(Math.abs(a * a - b * b)), "Bei der Hypotenuse werden die Quadrate addiert, nicht subtrahiert."),
        ]))],
        `Rechne (${u(a, unit)})² und (${u(b, unit)})² aus. Was ist dann noch zu tun, um c statt c² zu erhalten?`,
        `c = √(${sqL(a, unit)} + ${sqL(b, unit)}) = √(${u(c2, `${unit}²`)}) ≈ ${fr(c, d)} ${unit}`,
        [
          W("Satz des Pythagoras", "c ist die Hypotenuse.", ["c² = a² + b²"]),
          W("Einsetzen", "Quadrieren und addieren.", [`c² = ${sqL(a, unit)} + ${sqL(b, unit)} = ${sqA(a, unit)} + ${sqA(b, unit)} = ${u(c2, `${unit}²`)}`]),
          W("Wurzel und Runden", `Wurzel ziehen und ${roundWord(d)} runden.`, [`c = √(${u(c2, `${unit}²`)}) ≈ ${fr(c, d)} ${unit}`]),
        ],
        ),
        hintRetry: `${fr(a, 1)}² = ${fmt(clean(a * a))} und ${fr(b, 1)}² = ${fmt(clean(b * b))}. Addiere beide Quadrate.`,
      }],
    };
  }
  if (chance(rng, 0.25)) {
    const [a, b, c] = pick(rng, triples(30));
    const fig = rtFig(a, b, { sides: { a: `a = ${u(a, unit)}`, b: `b = ${u(b, unit)}`, c: "c" }, rotate: rot, mirror });
    return {
      steps: [st(
        `Tom behauptet: „$c = a + b$, hier also $c = ${uTex(a, unit)} + ${uTex(b, unit)} = ${uTex(a + b, unit)}$.“ Stimmt das?`,
        [fig, choiceWith(rng, "stimmt nicht", [
          { option: "stimmt", message: `c ist nicht die Summe der Längen: c = √(${sqL(a, unit)} + ${sqL(b, unit)}) = ${u(c, unit)}.` },
        ])],
        `Tom addiert die Längen ${u(a, unit)} und ${u(b, unit)}. Ist die Hypotenuse c länger oder kürzer als diese Summe?`,
        `c ist die Hypotenuse: c = √(${sqL(a, unit)} + ${sqL(b, unit)}) = ${u(c, unit)} – nicht ${u(a + b, unit)}.`,
        [
          W("Hypotenuse", "c liegt gegenüber dem rechten Winkel."),
          W("Rechnung", "", [`c = √(${sqL(a, unit)} + ${sqL(b, unit)}) = ${u(c, unit)}`]),
        ],
      )],
    };
  }
  if (chance(rng, 0.5)) {
    // exakt als Wurzel
    const [a, b] = retry(() => [randInt(rng, 2, 9), randInt(rng, 2, 9)], ([p, q]) => !isSquare(p * p + q * q));
    const n = a * a + b * b;
    const fig = rtFig(a, b, { sides: { a: `a = ${u(a, unit)}`, b: `b = ${u(b, unit)}`, c: "c" }, rotate: rot, mirror });
    const [k, r] = simplifyRoot(n);
    const aq = a * a, bq = b * b;
    const badSq = (v: number) => v === k || v === r || v === 0;
    const parts = [`${a}² = ${aq}`, `${b}² = ${bq}`].filter((_, i) => !badSq(i === 0 ? aq : bq));
    const hintRetry = a === b
      ? `Beide Katheten sind ${u(a, unit)} lang, also ${a}² = ${aq}. Addiere diese Fläche zweimal.`
      : parts.length
        ? `${parts.join(" und ")}. Addiere beide Quadrate.`
        : `Quadriere ${a} und ${b} und addiere die Quadrate.`;
    return {
      steps: [{
        ...st(
        "Gib die Länge der Hypotenuse c exakt an (als Wurzel, nicht gerundet).",
        [fig, rootEq("c", n, unit)],
        `Quadriere ${u(a, unit)} und ${u(b, unit)}. Welche Quadratzahl steckt danach als Faktor in der Summe?`,
        `c = √(${sqL(a, unit)} + ${sqL(b, unit)}) = √(${u(n, `${unit}²`)})${k > 1 ? ` = √(${k * k} · ${r} ${unit}²) = ${rootText(n)} ${unit}` : ` = √${n} ${unit}`}`,
        [
          W("Einsetzen", "c² = a² + b²", [`c² = ${sqL(a, unit)} + ${sqL(b, unit)} = ${sqA(a, unit)} + ${sqA(b, unit)} = ${u(n, `${unit}²`)}`]),
          k > 1
            ? W("Teilweise Wurzel ziehen", `$${n} = ${k * k} \\cdot ${r}$, und $\\sqrt{${k * k}} = ${k}$.`, [`c = √(${u(n, `${unit}²`)}) = √(${k * k} · ${r} ${unit}²) = ${rootText(n)} ${unit}`])
            : W("Exakt angeben", `$${n}$ enthält keine Quadratzahl als Faktor – die Wurzel bleibt stehen.`, [`c = √(${u(n, `${unit}²`)}) = √${n} ${unit}`]),
        ],
        ),
        hintRetry,
      }],
    };
  }
  // gemischte Einheiten
  const mixed = pick(rng, [
    { small: "cm", big: "m", f: 100, scale: 10 },
    { small: "mm", big: "cm", f: 10, scale: 1 },
    { small: "cm", big: "dm", f: 10, scale: 1 },
  ]);
  const [p, q, c0] = pick(rng, triples(40, mixed.small === "mm" ? 25 : 5));
  const s = mixed.scale * (mixed.small === "cm" && mixed.big === "m" ? pick(rng, [1, 2]) : 1);
  const [a, b, c] = chance(rng, 0.5) ? [p * s, q * s, c0 * s] : [q * s, p * s, c0 * s];
  const bBig = clean(b / mixed.f);
  const inBig = chance(rng, 0.4);
  const ansUnit = inBig ? mixed.big : mixed.small;
  const answer = inBig ? clean(c / mixed.f) : c;
  const fig = rtFig(a, b, { sides: { a: `a = ${u(a, mixed.small)}`, b: `b = ${u(bBig, mixed.big)}`, c: "c" }, rotate: rot, mirror });
  const raw = Math.sqrt(a * a + bBig * bBig);
  return {
    steps: [{
      ...st(
      `Berechne die Länge der Hypotenuse c in ${ansUnit}.`,
      [fig, text("c = ", nu(answer, ansUnit, [
        mk(Math.round(raw * 100) / 100, `Rechne erst beide Katheten in dieselbe Einheit um.`),
        mk(Math.round(raw * 10) / 10, `Rechne erst beide Katheten in dieselbe Einheit um.`),
        mk(inBig ? c : clean(c / mixed.f), `Gefragt ist die Länge in ${ansUnit}.`),
      ]))],
      `a steht in ${mixed.small}, b in ${mixed.big}. In welcher Einheit rechnest du beide zuerst?`,
      `b = ${u(bBig, mixed.big)} = ${u(b, mixed.small)}; c = √(${sqL(a, mixed.small)} + ${sqL(b, mixed.small)}) = √(${u(a * a + b * b, `${mixed.small}²`)}) = ${u(c, mixed.small)}${inBig ? ` = ${u(answer, mixed.big)}` : ""}`,
      [
        W("Einheiten angleichen", `Beide Katheten in ${mixed.small}: b = ${u(bBig, mixed.big)} = ${u(b, mixed.small)}.`),
        W("Satz des Pythagoras", "c² = a² + b²", [`c² = ${sqL(a, mixed.small)} + ${sqL(b, mixed.small)} = ${sqA(a, mixed.small)} + ${sqA(b, mixed.small)} = ${u(a * a + b * b, `${mixed.small}²`)}`, `c = √(${u(a * a + b * b, `${mixed.small}²`)}) = ${u(c, mixed.small)}`]),
        ...(inBig ? [W("Umrechnen", `In ${mixed.big} umrechnen.`, [`${u(c, mixed.small)} = ${u(answer, mixed.big)}`])] : []),
      ],
      ),
      hintRetry: `${u(bBig, mixed.big)} = ${u(b, mixed.small)}. Setze beide Katheten in ${mixed.small} ein.`,
    }],
  };
}

// pyth-kathete --------------------------------------------------------------------------------

/** Verstehens-Item in L1: Nach welcher Form wird umgestellt? (Störaufgabe ohne Rechnen) */
function katheteGleichung(rng: Rng): Draft {
  const unit = pick(rng, UNITS);
  const [p, q, c] = pick(rng, triples(40));
  const seekB = chance(rng, 0.5);
  const [a, b] = chance(rng, 0.5) ? [p, q] : [q, p];
  const sn = seekB ? "b" : "a", kn = seekB ? "a" : "b";
  const fig = rtFig(a, b, { sides: { c: `c = ${u(c, unit)}`, a: seekB ? `a = ${u(a, unit)}` : "a", b: seekB ? "b" : `b = ${u(b, unit)}` }, rotate: pick(rng, [0, 0, 180]), mirror: chance(rng, 0.5) });
  return {
    steps: [st(
      `Die Kathete ${sn} ist gesucht. Welche Gleichung stellst du dafür um?`,
      [fig, choiceWith(rng, `$${sn}^2 = c^2 - ${kn}^2$`, [
        { option: `$${sn}^2 = c^2 + ${kn}^2$`, message: "Die Kathete ist kürzer als die Hypotenuse c – subtrahiere die Quadrate." },
        { option: `$${sn} = c - ${kn}$`, message: "Nicht die Längen subtrahieren – subtrahiere die Quadrate." },
        { option: `$${sn}^2 = ${kn}^2 - c^2$`, message: `Das Hypotenusenquadrat steht vorn: c² − ${kn}².` },
      ])],
      `Die Hypotenuse ist ${u(c, unit)} lang, die Kathete ${u(seekB ? a : b, unit)}. Wie stellst du c² = a² + b² nach ${sn}² um?`,
      `c² = ${kn}² + ${sn}² umgestellt: ${sn}² = c² − ${kn}².`,
      [W("Umstellen", "Hypotenusenquadrat minus bekanntes Kathetenquadrat.", [`${sn}^2 = c^2 - ${kn}^2`])],
    )],
  };
}

function kathete(level: Level, rng: Rng): Draft {
  const unit = pick(rng, UNITS);
  const rot = pick(rng, [0, 0, 180, 30, 330, 200, 150]);
  const mirror = chance(rng, 0.5);
  if (level === 1) {
    if (chance(rng, 0.25)) return katheteGleichung(rng);
    const [p, q, c] = pick(rng, triples(40));
    const seekB = chance(rng, 0.5);
    const [a, b] = chance(rng, 0.5) ? [p, q] : [q, p];
    const known = seekB ? a : b, sought = seekB ? b : a;
    const kn = seekB ? "a" : "b", sn = seekB ? "b" : "a";
    const fig = rtFig(a, b, { sides: { c: `c = ${u(c, unit)}`, a: seekB ? `a = ${u(a, unit)}` : "a", b: seekB ? "b" : `b = ${u(b, unit)}` }, rotate: rot, mirror });
    const s2 = sought * sought;
    return {
      steps: [{
        ...st(
        `Berechne erst ¤${sn}^2¤ und dann die Länge der Kathete ¤${sn}¤.`,
        [fig,
          text(`¤${sn}^2 =¤ `, nu(s2, `${unit}²`, [
            mk(c * c + known * known, "Gesucht ist eine Kathete: Ziehe das bekannte Kathetenquadrat vom Hypotenusenquadrat ab."),
            mk((c - known) ** 2, "Erst quadrieren, dann subtrahieren."),
            mk(c - known, `Subtrahiere die Quadrate: c² − ${kn}².`),
          ])),
          text(`${sn} = `, nu(sought, unit, [
            mk(s2, `Das ist ${sn}². Zieh noch die Wurzel.`),
            mk(c - known, "Die Längen darfst du nicht einfach subtrahieren – rechne mit den Quadraten."),
          ]))],
        `Die Hypotenuse c ist ${u(c, unit)} lang, die Kathete ${kn} misst ${u(known, unit)}. Was ziehst du wovon ab?`,
        `${sn}² = ${sqL(c, unit)} − ${sqL(known, unit)} = ${sqA(c, unit)} − ${sqA(known, unit)} = ${u(s2, `${unit}²`)}, also ${sn} = √(${u(s2, `${unit}²`)}) = ${u(sought, unit)}`,
        [
          W("Umstellen", "c ist die Hypotenuse. Für eine Kathete wird subtrahiert.", [`${sn}² = c² − ${kn}²`]),
          W("Einsetzen", "Quadrieren und subtrahieren.", [`${sn}² = ${sqL(c, unit)} − ${sqL(known, unit)} = ${sqA(c, unit)} − ${sqA(known, unit)} = ${u(s2, `${unit}²`)}`]),
          W("Wurzel ziehen", "", [`${sn} = √(${u(s2, `${unit}²`)}) = ${u(sought, unit)}`]),
        ],
        ),
        hintRetry: `${c}² = ${c * c} und ${known}² = ${known * known}. Ziehe das kleinere Quadrat vom größeren ab.`,
      }],
    };
  }
  const digits = pick(rng, [1, 1, 2]);
  const [c, k] = retry(() => { const cc = dec(rng, 4, 20, 1); return [cc, dec(rng, cc * 0.3, cc * 0.85, 1)]; }, ([cc, kk]) => kk < cc * 0.9 && !isSquare(Math.round((cc * cc - kk * kk) * 100)));
  const sought = Math.sqrt(c * c - k * k);
  const s2 = clean(c * c - k * k);
  if (level === 2) {
    const seekB = chance(rng, 0.5);
    const kn = seekB ? "a" : "b", sn = seekB ? "b" : "a";
    const [a, b] = seekB ? [k, sought] : [sought, k];
    const fig = rtFig(a, b, { sides: { c: `c = ${u(c, unit)}`, a: seekB ? `a = ${u(k, unit)}` : "a", b: seekB ? "b" : `b = ${u(k, unit)}` }, rotate: rot, mirror });
    return {
      steps: [{
        ...st(
        `Berechne die Länge der Kathete ${sn} und runde ${roundWord(digits)}.`,
        [fig, text(`${sn} ≈ `, rd(sought, digits, unit, [
          mk(Math.sqrt(c * c + k * k), "Du hast die Quadrate addiert. Bei einer Kathete wird subtrahiert: c² − " + kn + "²."),
          mk(s2, `Das ist ${sn}². Zieh noch die Wurzel.`),
          mk(c - k, "Die Längen darfst du nicht einfach subtrahieren – rechne mit den Quadraten."),
        ]))],
        `Die Hypotenuse c ist ${u(c, unit)} lang, die andere Kathete ${u(k, unit)}. Welche Größe ziehst du vom Hypotenusenquadrat ab?`,
        `${sn} = √(${sqL(c, unit)} − ${sqL(k, unit)}) = √(${u(s2, `${unit}²`)}) ≈ ${fr(sought, digits)} ${unit}`,
        [
          W("Umstellen", "Für eine Kathete: Hypotenusenquadrat minus bekanntes Kathetenquadrat.", [`${sn}² = c² − ${kn}²`]),
          W("Einsetzen", "", [`${sn}² = ${sqL(c, unit)} − ${sqL(k, unit)} = ${sqA(c, unit)} − ${sqA(k, unit)} = ${u(s2, `${unit}²`)}`]),
          W("Wurzel und Runden", "", [`${sn} = √(${u(s2, `${unit}²`)}) ≈ ${fr(sought, digits)} ${unit}`]),
        ],
        ),
        hintRetry: `${fr(c, 1)}² = ${fmt(clean(c * c))} und ${fr(k, 1)}² = ${fmt(clean(k * k))}. Ziehe das kleinere Quadrat vom größeren ab.`,
      }],
    };
  }
  if (chance(rng, 0.25)) {
    const [p, q, c0] = pick(rng, triples(40));
    const fig = rtFig(p, q, { sides: { c: `c = ${u(c0, unit)}`, a: `a = ${u(p, unit)}`, b: "b" }, rotate: pick(rng, ROT_ANY), mirror: chance(rng, 0.5) });
    return {
      steps: [st(
        `Lisa behauptet: „$b = c - a$, hier also $b = ${uTex(c0, unit)} - ${uTex(p, unit)} = ${uTex(clean(c0 - p), unit)}$.“ Stimmt das?`,
        [fig, choiceWith(rng, "stimmt nicht", [
          { option: "stimmt", message: `b ist nicht die Längendifferenz: b = √(${sqL(c0, unit)} − ${sqL(p, unit)}) = ${u(q, unit)}.` },
        ])],
        `Lisas Ansatz ist b = c − a. Rechne ihn mit ${u(c0, unit)} und ${u(p, unit)} nach und vergleiche mit b² = c² − a².`,
        `b = √(${sqL(c0, unit)} − ${sqL(p, unit)}) = ${u(q, unit)} – nicht ${u(clean(c0 - p), unit)}.`,
        [
          W("Umstellen", "c² − a² = b²", [`b² = ${sqL(c0, unit)} − ${sqL(p, unit)}`]),
          W("Rechnung", "", [`b = ${u(q, unit)}`]),
        ],
      )],
    };
  }
  // Stufe 3: andere Buchstaben, rechter Winkel irgendwo
  const set = pick(rng, LETTER_SETS);
  const names = namesWithRight(set, randInt(rng, 0, 2));
  const [x, y, z] = names.map(lower);
  const seekX = chance(rng, 0.5);
  const kn = seekX ? y : x, sn = seekX ? x : y;
  const [lx, ly] = seekX ? [sought, k] : [k, sought];
  const sides = { a: seekX ? x : `${x} = ${u(k, unit)}`, b: seekX ? `${y} = ${u(k, unit)}` : y, c: `${z} = ${u(c, unit)}` };
  const fig = rtFig(lx, ly, { names, sides, rotate: pick(rng, ROT_ANY), mirror });
  return {
    steps: [{
      ...st(
      `Berechne die Länge der Seite ${sn} und runde ${roundWord(digits)}.`,
      [fig, text(`${sn} ≈ `, rd(sought, digits, unit, [
        mk(Math.sqrt(c * c + k * k), `Du hast die Quadrate addiert. ${z} ist hier die Hypotenuse – für die Kathete ${sn} wird subtrahiert.`),
        mk(s2, `Das ist ${sn}². Zieh noch die Wurzel.`),
        mk(c - k, "Die Längen darfst du nicht einfach subtrahieren – rechne mit den Quadraten."),
      ]))],
      `Die Seite ${z} ist ${u(c, unit)} lang. Wo liegt der rechte Winkel, und welche Rolle hat ${z} deshalb?`,
      `Rechter Winkel bei ${names[2]}, Hypotenuse ${z}: ${sn} = √(${sqL(c, unit)} − ${sqL(k, unit)}) = √(${u(s2, `${unit}²`)}) ≈ ${fr(sought, digits)} ${unit}`,
      [
        W("Hypotenuse finden", `Der rechte Winkel liegt bei ${names[2]}, gegenüber liegt ${z}. ${z} ist die Hypotenuse, ${x} und ${y} sind die Katheten.`),
        W("Gleichung aufstellen", "", [`${x}² + ${y}² = ${z}²`, `${sn}² = ${z}² − ${kn}²`]),
        W("Einsetzen und Runden", "", [`${sn}² = ${sqL(c, unit)} − ${sqL(k, unit)} = ${u(s2, `${unit}²`)}`, `${sn} = √(${u(s2, `${unit}²`)}) ≈ ${fr(sought, digits)} ${unit}`]),
      ],
      ),
      hintRetry: `${fr(c, 1)}² = ${fmt(clean(c * c))} und ${fr(k, 1)}² = ${fmt(clean(k * k))}. Ziehe das kleinere Quadrat vom größeren ab.`,
    }],
  };
}

// pyth-beweis-ordnen --------------------------------------------------------------------------

const PROOF_LETTERS: [string, string, string][] = [["a", "b", "c"], ["x", "y", "z"], ["r", "s", "t"], ["u", "v", "w"], ["e", "f", "g"], ["m", "n", "k"], ["d", "e", "f"]];

/** Ergänzungsfigur: großes Quadrat (a + b) mit vier Dreiecken und innerem Quadrat c (Seitenlängen in Kästchen) */
function proofFigA(a: number, b: number, L: [string, string, string], values?: [string, string]): Fig {
  const S = a + b;
  const inner: Pt[] = [[a, 0], [S, a], [b, S], [0, b]];
  const outer: Pt[] = [[0, 0], [S, 0], [S, S], [0, S]];
  const [la, lb] = values ?? [L[0], L[1]];
  const tris: Pt[][] = [[[0, 0], [a, 0], [0, b]], [[a, 0], [S, 0], [S, a]], [[S, a], [S, S], [b, S]], [[b, S], [0, S], [0, b]]];
  const items: FigureItem[] = [
    ...tris.map((t): FigureItem => ({ k: "polygon", points: up(t), fill: true })),
    { k: "polygon", points: up(inner), fill: "coral" },
    // c innen an der Seite des inneren Quadrats (außen stehen a und b)
    { k: "text", at: rp(up([[a + b / 2 - (0.65 * a) / Math.hypot(a, b), a / 2 + (0.65 * b) / Math.hypot(a, b)]])[0]), text: L[2] },
    { k: "polygon", points: up(outer) },
    // Beschriftung außen: unten a | b, rechts a | b
    { k: "text", at: rp([a / 2, 0.95]), text: la }, { k: "text", at: rp([a + b / 2, 0.95]), text: lb },
    { k: "text", at: rp([S + 0.45 + la.length * 0.22, -a / 2]), text: la }, { k: "text", at: rp([S + 0.45 + lb.length * 0.22, -(a + b / 2)]), text: lb },
  ];
  return fit(items, { keepLabels: true });
}

/** zweite Figur: Quadrat mit Seite c, innen vier Dreiecke und ein kleines Quadrat (b − a), b > a */
function proofFigB(a: number, b: number, L: [string, string, string]): Fig {
  const S = a + b;
  const outer: Pt[] = [[a, 0], [S, a], [b, S], [0, b]];
  const tris: Pt[][] = [[[a, 0], [S, a], [a, a]], [[S, a], [b, S], [b, a]], [[b, S], [0, b], [b, b]], [[0, b], [a, 0], [a, b]]];
  const small: Pt[] = [[a, a], [b, a], [b, b], [a, b]];
  const items: FigureItem[] = [
    ...tris.map((t): FigureItem => ({ k: "polygon", points: up(t), fill: true })),
    { k: "polygon", points: up(small), fill: "coral" },
    { k: "polygon", points: up(outer), sideLabels: [L[2], null, null, null] },
    // Katheten des unteren Dreiecks beschriften
    // innen im unteren Dreieck, neben seinen Katheten
    { k: "text", at: rp([a + 0.45, -a * 0.62]), text: L[0] },
    { k: "text", at: rp([a + b * 0.45, -(a - 0.55)]), text: L[1] },
  ];
  return fit(items, { keepLabels: true });
}

function beweisOrdnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const unit = pick(rng, ["cm", "cm", "m", "dm"]);
    const [a, b] = retry(() => [randInt(rng, 2, 9), randInt(rng, 2, 9)], ([p, q]) => p !== q);
    const s = 8 / (a + b);
    const fig = proofFigA(a * s, b * s, ["a", "b", "c"], [`a = ${u(a, unit)}`, `b = ${u(b, unit)}`]);
    const tri = clean(a * b / 2), big = (a + b) ** 2, inner = a * a + b * b;
    const u2 = `${unit}²`;
    return {
      steps: [{
        ...st(
        "Berechne die Flächeninhalte in der Beweisfigur.",
        [fig, { t: "table", rows: [
          [["ein Dreieck"], [nu(tri, u2, [mk(a * b, "Ein rechtwinkliges Dreieck ist ein halbes Rechteck: a · b : 2."), mk(a + b, "Multipliziere die beiden Katheten und halbiere.")])]],
          [["großes Quadrat"], [nu(big, u2, [mk(a * a + b * b, "Die Seite des großen Quadrats ist a + b. Quadriere die ganze Summe."), mk(2 * (a + b), "Quadrieren heißt: (a + b) · (a + b).")])]],
          [["inneres Quadrat"], [nu(inner, u2, [...(Number.isInteger(big - tri) ? [mk(big - tri, "Im großen Quadrat liegen vier Dreiecke – zieh alle vier ab.")] : []), mk(big - 4 * a * b, "Jedes Dreieck hat nur a · b : 2 – nicht a · b.")])]],
        ] }],
        `Die Katheten im Dreieck sind ${u(a, unit)} und ${u(b, unit)}. Wie groß ist die Fläche eines dieser vier Dreiecke?`,
        `Dreieck: ${u(a, unit)} · ${u(b, unit)} : 2 = ${u(tri, u2)}; großes Quadrat: (${u(a, unit)} + ${u(b, unit)})² = ${u(big, u2)}; inneres Quadrat: ${u(big, u2)} − 4 · ${u(tri, u2)} = ${u(inner, u2)} (= ${sqL(a, unit)} + ${sqL(b, unit)})`,
        [
          W("Ein Dreieck", "Halbes Rechteck mit den Katheten als Seiten.", [`${u(a, unit)} · ${u(b, unit)} : 2 = ${u(tri, u2)}`]),
          W("Großes Quadrat", "Seitenlänge a + b.", [`(${u(a, unit)} + ${u(b, unit)})² = (${u(a + b, unit)})² = ${u(big, u2)}`]),
          W("Inneres Quadrat", "Großes Quadrat minus vier Dreiecke.", [`${u(big, u2)} − 4 · ${u(tri, u2)} = ${u(inner, u2)}`, `Probe: ${sqL(a, unit)} + ${sqL(b, unit)} = ${sqA(a, unit)} + ${sqA(b, unit)} = ${u(inner, u2)}`]),
        ],
        ),
        hintRetry: `${a} · ${b} = ${a * b} ${u2}. Halbiere dieses Produkt.`,
      }],
    };
  }
  const L = pick(rng, PROOF_LETTERS);
  const [a, b, c] = L;
  const variantB = chance(rng, 0.5);
  const ka = randInt(rng, 2, 4), kb = ka + randInt(rng, 1, 4);
  const s = 8 / (ka + kb);
  const fig = variantB ? proofFigB(ka * s, kb * s, L) : proofFigA(ka * s, kb * s, L);
  if (level === 2) {
    const items = variantB
      ? [
        `Das große Quadrat hat die Seitenlänge $${c}$, also den Flächeninhalt $${c}^2$.`,
        `Es besteht aus vier Dreiecken mit je $\\frac{1}{2}${a}${b}$ und dem kleinen Quadrat mit der Seitenlänge $${b} - ${a}$.`,
        `Also gilt $${c}^2 = 4 \\cdot \\frac{1}{2}${a}${b} + (${b} - ${a})^2 = 2${a}${b} + (${b} - ${a})^2$.`,
        `Mit der 2. binomischen Formel folgt $${c}^2 = 2${a}${b} + ${b}^2 - 2${a}${b} + ${a}^2$.`,
        `Zusammenfassen ergibt $${c}^2 = ${a}^2 + ${b}^2$.`,
      ]
      : [
        `Das große Quadrat hat die Seitenlänge $${a} + ${b}$, also den Flächeninhalt $(${a} + ${b})^2$.`,
        `Es besteht aus vier Dreiecken mit je $\\frac{1}{2}${a}${b}$ und dem inneren Quadrat $${c}^2$.`,
        `Also gilt $(${a} + ${b})^2 = ${c}^2 + 4 \\cdot \\frac{1}{2}${a}${b} = ${c}^2 + 2${a}${b}$.`,
        `Mit der 1. binomischen Formel folgt $${a}^2 + 2${a}${b} + ${b}^2 = ${c}^2 + 2${a}${b}$.`,
        `Auf beiden Seiten $2${a}${b}$ subtrahieren ergibt $${a}^2 + ${b}^2 = ${c}^2$.`,
      ];
    const order = retry(() => shuffle(rng, [0, 1, 2, 3, 4]), (o) => o.some((v, i) => v !== i));
    const shown = order.map((i) => items[i]);
    const answer = [0, 1, 2, 3, 4].map((i) => order.indexOf(i));
    const mistakes: ({ order: number[]; message: string })[] = [
      { order: [4, 0, 1, 2, 3].map((i) => order.indexOf(i)), message: "Ein Beweis beginnt mit der Figur, nicht mit dem Ergebnis: erst den Flächeninhalt des großen Quadrats, dann die Zerlegung." },
      { order: [0, 1, 3, 2, 4].map((i) => order.indexOf(i)), message: "Erst wird die Flächengleichung aufgestellt, dann wird umgeformt." },
    ];
    return {
      steps: [st(
        "Bringe die Schritte des Beweises in die richtige Reihenfolge.",
        [fig, { t: "sort", items: shown, answer, direction: "vom Anfang bis zum Ergebnis", mistakes }],
        variantB
          ? `Das große Quadrat hat die Seitenlänge ${c}. Wie viele Dreiecke und welches kleine Quadrat liegen darin?`
          : `Das große Quadrat hat die Seitenlänge ${a} + ${b}. Wie viele Dreiecke und welches innere Quadrat liegen darin?`,
        variantB
          ? `Flächeninhalt ${c}², Zerlegung in vier Dreiecke und ein kleines Quadrat, Gleichung aufstellen, ausmultiplizieren, zusammenfassen.`
          : `Flächeninhalt (${a} + ${b})², Zerlegung in vier Dreiecke und das innere Quadrat, Gleichung aufstellen, ausmultiplizieren, 2${a}${b} abziehen.`,
        items.map((it, i) => W(`Schritt ${i + 1}`, it)),
      )],
    };
  }
  // Stufe 3: Umformung mit Lücken
  const V = [a, b, c].sort();
  const T = (ans: string, form?: TermGap["form"]) => termGap(ans, V, form ? { fraction: true, form } : { fraction: true });
  const half = `${a}${b}/2`;
  let lines: { l: (string | MathSlot)[]; r: (string | MathSlot)[] }[];
  let pool: number[];
  const combos: number[][] = [];
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (let k = j + 1; k < 5; k++) combos.push([i, j, k]);
  if (!variantB) {
    const g = [T(half), T(`2${a}${b}`), T(`${a}^2+2${a}${b}+${b}^2`, "expanded"), T(`${c}^2`), T(`${a}^2+${b}^2`)];
    pool = pick(rng, combos.filter((cb) => !(cb.includes(3) && cb.includes(4))));
    const G = (i: number, fallback: string) => (pool.includes(i) ? g[i] : fallback);
    lines = [
      { l: [`(${a} + ${b})^2`], r: [`${c}^2 + 4 \\cdot `, G(0, `\\frac{1}{2}${a}${b}`)] },
      { l: [`(${a} + ${b})^2`], r: [`${c}^2 + `, G(1, `2${a}${b}`)] },
      { l: [G(2, `${a}^2 + 2${a}${b} + ${b}^2`)], r: [`${c}^2 + 2${a}${b}`] },
      { l: [G(4, `${a}^2 + ${b}^2`)], r: [G(3, `${c}^2`)] },
    ];
  } else {
    const binom = termGap(`${b}^2-2${a}${b}+${a}^2`, V, { fraction: true, form: "expanded", mistakes: [
      { term: `${b}^2+${a}^2`, message: `2. binomische Formel: (${b} − ${a})² = ${b}² − 2${a}${b} + ${a}².` },
      { term: `${b}^2+2${a}${b}+${a}^2`, message: `2. binomische Formel: In der Mitte steht −2${a}${b}.` },
    ] });
    const g = [T(half), T(`2${a}${b}`), binom, T(`${a}^2+${b}^2`), T(`(${b}-${a})^2`)];
    pool = pick(rng, combos.filter((cb) => !(cb.includes(0) && cb.includes(4))));
    const G = (i: number, fallback: string) => (pool.includes(i) ? g[i] : fallback);
    lines = [
      { l: [`${c}^2`], r: [`4 \\cdot `, G(0, `\\frac{1}{2}${a}${b}`), ` + `, G(4, `(${b} - ${a})^2`)] },
      { l: [`${c}^2`], r: [G(1, `2${a}${b}`), ` + (${b} - ${a})^2`] },
      { l: [`${c}^2`], r: [`2${a}${b} + `, G(2, `${b}^2 - 2${a}${b} + ${a}^2`)] },
      { l: [`${c}^2`], r: [G(3, `${a}^2 + ${b}^2`)] },
    ];
  }
  const cat = (parts: (string | MathSlot)[]) => {
    const strings: string[] = [""];
    const values: MathSlot[] = [];
    for (const part of parts) { if (typeof part === "string") strings[strings.length - 1] += part; else { values.push(part); strings.push(""); } }
    return m(Object.assign([...strings], { raw: [...strings] }) as unknown as TemplateStringsArray, ...values);
  };
  const chain = chainTex(lines.map((ln) => ({ l: cat(ln.l), r: cat(ln.r) })));
  return {
    steps: [st(
      "Ergänze die fehlenden Terme im Beweis.",
      [fig, chain],
      variantB
        ? `Links steht ${c}². Welche vier Dreiecke und welches kleine Quadrat füllen diese Fläche?`
        : `Links steht (${a} + ${b})². Aus welchen Flächen setzt sich das große Quadrat zusammen?`,
      variantB
        ? `${c}² = 4 · ½${a}${b} + (${b} − ${a})² = 2${a}${b} + ${b}² − 2${a}${b} + ${a}² = ${a}² + ${b}²`
        : `(${a} + ${b})² = ${c}² + 4 · ½${a}${b} = ${c}² + 2${a}${b}; ${a}² + 2${a}${b} + ${b}² = ${c}² + 2${a}${b}; ${a}² + ${b}² = ${c}²`,
      variantB
        ? [
          W("Flächen", `Ein Dreieck hat ½ · ${a} · ${b}, das kleine Quadrat die Seite ${b} − ${a}.`, [`${c}² = 4 · ½${a}${b} + (${b} − ${a})²`]),
          W("Ausmultiplizieren", "2. binomische Formel.", [`${c}² = 2${a}${b} + ${b}² − 2${a}${b} + ${a}²`]),
          W("Zusammenfassen", `+2${a}${b} und −2${a}${b} heben sich auf.`, [`${c}² = ${a}² + ${b}²`]),
        ]
        : [
          W("Flächen", `Ein Dreieck hat ½ · ${a} · ${b}, das innere Quadrat ${c}².`, [`(${a} + ${b})² = ${c}² + 4 · ½${a}${b} = ${c}² + 2${a}${b}`]),
          W("Ausmultiplizieren", "1. binomische Formel.", [`${a}² + 2${a}${b} + ${b}² = ${c}² + 2${a}${b}`]),
          W("Subtrahieren", `Auf beiden Seiten 2${a}${b} abziehen.`, [`${a}² + ${b}² = ${c}²`]),
        ],
    )],
  };
}

// pyth-abstand-punkte -------------------------------------------------------------------------

type Coord = Extract<Content, { t: "coord" }>;

function abstandPunkte(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [dx, dy] = pick(rng, [[3, 4], [4, 3], [3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]] as [number, number][]);
    const dist0 = Math.hypot(dx, dy);
    const XM = dx > 9 ? 14 : 10, YM = dy > 7 ? 13 : 8;
    const sx = chance(rng, 0.5) ? 1 : -1, sy = chance(rng, 0.5) ? 1 : -1;
    const A: Pt = [sx > 0 ? randInt(rng, 0, XM - dx) : randInt(rng, dx, XM), sy > 0 ? randInt(rng, 0, YM - dy) : randInt(rng, dy, YM)];
    const B: Pt = [A[0] + sx * dx, A[1] + sy * dy];
    const coord: Coord = {
      t: "coord", xMax: XM, yMax: YM,
      points: [{ at: A, label: "A" }, { at: B, label: "B" }],
      lines: [{ points: [A, [B[0], A[1]], B], dashed: true, color: "muted" }, { points: [A, B], color: "accent" }],
    };
    return {
      steps: [st(
        "Lies die Katheten des Hilfsdreiecks ab und berechne den Abstand der Punkte A und B.",
        [coord, { t: "table", rows: [
          [["waagerechte Kathete"], [nu(dx, "", [mk(dy, "Waagerecht heißt: in x-Richtung. Zähle die Kästchen nach rechts bzw. links.")])]],
          [["senkrechte Kathete"], [nu(dy, "", [mk(dx, "Senkrecht heißt: in y-Richtung. Zähle die Kästchen nach oben bzw. unten.")])]],
          [["Abstand AB"], [nu(dist0, "", [mk(dx + dy, "Der Abstand ist die Hypotenuse, nicht die Summe der Katheten."), mk(dist0 * dist0, "Das ist AB². Zieh noch die Wurzel.")])]],
        ] }],
        `A liegt bei (${A[0]} | ${A[1]}), B bei (${B[0]} | ${B[1]}). Welche Strecke des Hilfsdreiecks liegt waagerecht, welche senkrecht?`,
        `AB = √(${dx}² + ${dy}²) = √${dist0 * dist0} = ${dist0}`,
        [
          W("Katheten ablesen", `Von A nach B geht es ${dx} Einheiten ${sx > 0 ? "nach rechts" : "nach links"} und ${dy} ${sy > 0 ? "nach oben" : "nach unten"}.`),
          W("Satz des Pythagoras", "AB ist die Hypotenuse.", [`AB² = ${dx}² + ${dy}² = ${dx * dx} + ${dy * dy} = ${dist0 * dist0}`, `AB = ${dist0}`]),
        ],
      )],
    };
  }
  if (level === 2) {
    const [A, B] = retry(() => [[randInt(rng, 0, 10), randInt(rng, 0, 8)] as Pt, [randInt(rng, 0, 10), randInt(rng, 0, 8)] as Pt],
      ([p, q]) => p[0] !== q[0] && p[1] !== q[1] && !isSquare((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2));
    const dx = Math.abs(B[0] - A[0]), dy = Math.abs(B[1] - A[1]);
    const n = dx * dx + dy * dy;
    const [P1, P2] = pick(rng, [["A", "B"], ["P", "Q"], ["R", "S"], ["C", "D"]] as [string, string][]);
    const coord: Coord = { t: "coord", xMax: 10, yMax: 8, points: [{ at: A, label: P1 }, { at: B, label: P2 }] };
    return {
      steps: [{
        ...st(
        `Berechne den Abstand der Punkte ${P1}(${A[0]} | ${A[1]}) und ${P2}(${B[0]} | ${B[1]}) exakt.`,
        [coord, text(`¤${P1}${P2}^2 =¤ `, nu(n, "", [mk(dx + dy, "Quadriere die Koordinatendifferenzen, bevor du addierst."), mk((dx + dy) ** 2, "Quadriere jede Differenz einzeln und addiere dann.")])), rootEq(`${P1}${P2}`, n)],
        `${P1} liegt bei (${A[0]} | ${A[1]}), ${P2} bei (${B[0]} | ${B[1]}). Welche Differenz gehört zur waagerechten Kathete?`,
        `${P1}${P2} = √(${dx}² + ${dy}²) = √${n}${simplifyRoot(n)[0] > 1 ? ` = ${rootText(n)}` : ""}`,
        [
          W("Differenzen", "Unterschied der x-Werte und der y-Werte.", [`Δx = ${Math.max(A[0], B[0])} − ${Math.min(A[0], B[0])} = ${dx}`, `Δy = ${Math.max(A[1], B[1])} − ${Math.min(A[1], B[1])} = ${dy}`]),
          W("Satz des Pythagoras", "", [`${P1}${P2}² = ${dx}² + ${dy}² = ${n}`, `${P1}${P2} = √${n}${simplifyRoot(n)[0] > 1 ? ` = ${rootText(n)}` : ""}`]),
        ],
        ),
        hintRetry: `${dx}² = ${dx * dx} und ${dy}² = ${dy * dy}. Addiere beide Quadrate.`,
      }],
    };
  }
  const R = 6;
  const rpt = () => [randInt(rng, -R, R), randInt(rng, -R, R)] as Pt;
  const d = (p: Pt, q: Pt) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const wrongD = (p: Pt, q: Pt) => Math.hypot(Math.abs(p[0]) + Math.abs(q[0]) === Math.abs(p[0] - q[0]) ? Math.abs(Math.abs(p[0]) - Math.abs(q[0])) : Math.abs(p[0] - q[0]), Math.abs(p[1]) + Math.abs(q[1]) === Math.abs(p[1] - q[1]) ? Math.abs(Math.abs(p[1]) - Math.abs(q[1])) : Math.abs(p[1] - q[1]));
  const digits = 1;
  const pt = (p: Pt) => `(${fmt(p[0]).replace("-", "−")} | ${fmt(p[1]).replace("-", "−")})`;
  if (chance(rng, 0.5)) {
    const [A, B] = retry(() => [rpt(), rpt()], ([p, q]) => Math.sign(p[0]) * Math.sign(q[0]) < 0 && p[1] !== q[1] && !isSquare((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2));
    const coord: Coord = { t: "coord", xMin: -R, xMax: R, yMin: -R, yMax: R, points: [{ at: A, label: "A" }, { at: B, label: "B" }] };
    const dx = Math.abs(A[0] - B[0]), dy = Math.abs(A[1] - B[1]);
    return {
      steps: [{
        ...st(
        `Berechne den Abstand der Punkte A${pt(A)} und B${pt(B)} und runde ${roundWord(digits)}.`,
        [coord, text("AB ≈ ", rd(d(A, B), digits, "", [
          mk(wrongD(A, B), "Achte bei negativen Koordinaten auf die Differenz: Von −2 bis 3 sind es 5 Einheiten."),
          mk(dx + dy, "Der Abstand ist die Hypotenuse, nicht die Summe der Katheten."),
          mk(dx * dx + dy * dy, "Das ist AB². Zieh noch die Wurzel."),
        ]))],
        `A${pt(A)} und B${pt(B)} liegen nicht im selben Quadranten. Welche Vorzeichen haben die beiden x-Werte?`,
        `AB = √(${dx}² + ${dy}²) = √${dx * dx + dy * dy} ≈ ${fr(d(A, B), digits)}`,
        [
          W("Differenzen", "", [`Δx = ${fmt(Math.max(A[0], B[0]))} − ${brk(Math.min(A[0], B[0]))} = ${dx}`, `Δy = ${fmt(Math.max(A[1], B[1]))} − ${brk(Math.min(A[1], B[1]))} = ${dy}`].map((t) => t.replace(/-/g, "−"))),
          W("Satz des Pythagoras", "", [`AB = √(${dx}² + ${dy}²) = √${dx * dx + dy * dy} ≈ ${fr(d(A, B), digits)}`]),
        ],
        ),
        hintRetry: `${dx}² = ${dx * dx} und ${dy}² = ${dy * dy}. Addiere beide Quadrate.`,
      }],
    };
  }
  // Umfang eines Dreiecks
  const [A, B, C] = retry(() => [rpt(), rpt(), rpt()], ([p, q, r]) => {
    const area = Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) / 2;
    const quads = new Set([p, q, r].map(([x, y]) => (x > 0 ? 1 : x < 0 ? 2 : 0) * 3 + (y > 0 ? 1 : y < 0 ? 2 : 0)));
    const slanted = [[p, q], [q, r], [r, p]].filter(([s1, s2]) => s1[0] !== s2[0] && s1[1] !== s2[1]).length;
    return [p, q, r].every(([x, y]) => x !== 0 && y !== 0) && area >= 8 && quads.size === 3 && slanted >= 2
      && [d(p, q), d(q, r), d(r, p)].every((len) => len >= 3) && !Number.isInteger(Math.round((d(p, q) + d(q, r) + d(r, p)) * 1e6) / 1e6)
      && [1, 2].every((dd) => roundTo([d(p, q), d(q, r), d(r, p)].reduce((acc, len) => acc + roundTo(len, dd), 0), 1) === roundTo(d(p, q) + d(q, r) + d(r, p), 1));
  });
  const sAB = d(A, B), sBC = d(B, C), sCA = d(C, A);
  const U = sAB + sBC + sCA;
  const coord: Coord = { t: "coord", xMin: -R, xMax: R, yMin: -R, yMax: R, points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }], polygons: [{ points: [A, B, C] }] };
  const lens = [[A, B, "AB"], [B, C, "BC"], [C, A, "CA"]] as [Pt, Pt, string][];
  return {
    steps: [{
      ...st(
      `Berechne den Umfang des Dreiecks ABC und runde ${roundWord(digits)}.`,
      [coord, text("u ≈ ", rd(U, digits, "", [
        mk(sAB + sBC, "Es fehlt die Seite CA – der Umfang ist AB + BC + CA."),
        mk(sBC + sCA, "Es fehlt die Seite AB – der Umfang ist AB + BC + CA."),
        mk(sCA + sAB, "Es fehlt die Seite BC – der Umfang ist AB + BC + CA."),
        mk(wrongD(A, B) + wrongD(B, C) + wrongD(C, A), "Achte bei negativen Koordinaten auf die Differenzen."),
      ]))],
      `Beginne mit AB: A${pt(A)}, B${pt(B)}. Welche zwei weiteren Seiten kommen zum Umfang dazu?`,
      lens.map(([p, q, name]) => `${name} = √${(p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2}`).join(", ") + `; u ≈ ${fr(U, digits)}`,
      [
        ...lens.map(([p, q, name]) => W(name, "", [`${name} = √(${Math.abs(p[0] - q[0])}² + ${Math.abs(p[1] - q[1])}²) = √${(p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2} ≈ ${fr(d(p, q), 2)}`])),
        W("Umfang", "Alle drei Seiten addieren, erst dann runden.", [`u ≈ ${fr(U, digits)}`]),
      ],
      ),
      hintRetry: `AB = √(${Math.abs(A[0] - B[0])}² + ${Math.abs(A[1] - B[1])}²) ≈ ${fr(sAB, 1)}. Dazu kommen noch BC und CA.`,
    }],
  };
}

// ===========================================================================
// 2.2 Längen berechnen in Figuren und Körpern

/** Beschriftung einer Strecke (Mathe-Koordinaten), auf der von `away` abgewandten Seite */
function lab(p: Pt, q: Pt, away: Pt, label: string, d = 0.7): FigureItem {
  const [P, Q, A] = up([p, q, away]);
  const mm = mid(P, Q);
  const dx = Q[0] - P[0], dy = Q[1] - P[1];
  const l = Math.hypot(dx, dy) || 1;
  let nx = -dy / l, ny = dx / l;
  if ((A[0] - mm[0]) * nx + (A[1] - mm[1]) * ny > 0) { nx = -nx; ny = -ny; }
  const extra = Math.abs(nx) * label.length * 0.12;
  return { k: "text", at: rp([mm[0] + nx * (d + extra), mm[1] + ny * (d + 0.05)]), text: label };
}

/** Maßlinie p–q (Mathe-Koordinaten) mit Endstrichen und Beschriftung, um `off` versetzt */
function measureLine(p: Pt, q: Pt, off: Pt, label: string): FigureItem[] {
  const [P, Q] = up([p, q]);
  const dx = Q[0] - P[0], dy = Q[1] - P[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = (-dy / l) * 0.3, ny = (dx / l) * 0.3;
  const mm = mid(p, q);
  return [
    { k: "segment", from: P, to: Q, color: "muted" },
    { k: "segment", from: rp([P[0] - nx, P[1] - ny]), to: rp([P[0] + nx, P[1] + ny]), color: "muted" },
    { k: "segment", from: rp([Q[0] - nx, Q[1] - ny]), to: rp([Q[0] + nx, Q[1] + ny]), color: "muted" },
    { k: "text", at: rp(up([[mm[0] + off[0], mm[1] + off[1]]])[0]), text: label },
  ];
}

/** Eckennamen (Mathe-Koordinaten) nach außen */
function names2(pts: Pt[], nm: string[], center?: Pt): FigureItem[] {
  const c = center ?? centroid(pts);
  return pts.map((p, i) => nameAt(up([p])[0], up([c])[0], nm[i], 0.75));
}

// pyth-teildreieck-finden -------------------------------------------------------------------

interface Cand { option: string; tri: Pt[]; correct: boolean; message: string }

function teildreieckFinden(level: Level, rng: Rng): Draft {
  if (level === 3) return chance(rng, 0.5) ? teilQuader(rng) : teilPyramide(rng);
  let base: FigureItem[];
  let cands: Cand[];
  let instruction: string;
  let hint: string;
  let explanation: string;
  if (level === 1) {
    const w = randInt(rng, 5, 12), h = retry(() => randInt(rng, 3, 7), (v) => Math.abs(v - w) >= 2);
    const A: Pt = [0, 0], B: Pt = [w, 0], C: Pt = [w, h], D: Pt = [0, h], M: Pt = [w / 2, h / 2];
    base = [
      { k: "polygon", points: up([A, B, C, D]) },
      { k: "segment", from: up([A])[0], to: up([C])[0], color: "coral" },
      { k: "segment", from: up([B])[0], to: up([D])[0], color: "muted" },
      lab(A, B, M, "a"), lab(B, C, M, "b"),
      { k: "text", at: rp(up([[w * 0.3 - 0.3, h * 0.3 + 0.5]])[0]), text: "e" },
      ...names2([A, B, C, D], ["A", "B", "C", "D"]),
      nameAt(up([M])[0], up([[w / 2, 0]])[0], "M", 0.7),
    ];
    cands = [
      { option: "ABC", tri: [A, B, C], correct: true, message: "Auch in ABC ist e die Hypotenuse (Katheten a und b). Prüfe für jedes Teildreieck: rechtwinklig, e enthalten, zwei bekannte Seiten?" },
      { option: "ACD", tri: [A, C, D], correct: true, message: "Auch in ACD ist e die Hypotenuse (Katheten so lang wie a und b). Prüfe für jedes Teildreieck: rechtwinklig, e enthalten, zwei bekannte Seiten?" },
      // nicht ABD/BCD: Im Rechteck ist BD so lang wie e, dort ginge es auch (Rückmeldung 9. Klasse, 28.11.2026)
      { option: "BCM", tri: [B, C, M], correct: false, message: "Das Dreieck BCM hat keinen rechten Winkel, und CM ist nur die halbe Diagonale." },
      { option: "ABM", tri: [A, B, M], correct: false, message: "Das Dreieck ABM hat keinen rechten Winkel. Die Diagonalen schneiden sich schräg." },
    ];
    instruction = "Wähle alle Teildreiecke, in denen du die Diagonale e aus a und b mit dem Satz des Pythagoras berechnen kannst.";
    hint = "Gesucht ist ein rechtwinkliges Dreieck mit e als Hypotenuse. Welche zwei Seiten kennst du dafür schon?";
    explanation = "In ABC und ACD ist e die Hypotenuse, die Katheten sind a und b.";
  } else if (chance(rng, 0.5)) {
    // gleichschenkliges Trapez
    const c = randInt(rng, 3, 6), o = randInt(rng, 2, 3), h = randInt(rng, 3, 5);
    const a = c + 2 * o;
    const A: Pt = [0, 0], B: Pt = [a, 0], C: Pt = [a - o, h], D: Pt = [o, h], F: Pt = [o, 0], G: Pt = [a - o, 0];
    const seekH = chance(rng, 0.5);
    const cen: Pt = [a / 2, h / 2];
    base = [
      { k: "polygon", points: up([A, B, C, D]) },
      { k: "segment", from: up([D])[0], to: up([F])[0], dashed: true },
      { k: "segment", from: up([C])[0], to: up([G])[0], dashed: true },
      { k: "right-angle", at: up([F])[0], a: up([D])[0], b: up([B])[0] },
      { k: "right-angle", at: up([G])[0], a: up([C])[0], b: up([A])[0] },
      lab(A, B, cen, "a"), lab(D, C, cen, "c"), lab(A, D, cen, "d"), lab(B, C, cen, "d"),
      { k: "text", at: rp(up([[o + 0.45, h / 2]])[0]), text: "h" },
      ...names2([A, B, C, D], ["A", "B", "C", "D"], cen),
      { k: "text", at: rp(up([[o, -0.8]])[0]), text: "F" }, { k: "text", at: rp(up([[a - o, -0.8]])[0]), text: "G" },
    ];
    cands = [
      { option: "AFD", tri: [A, F, D], correct: true, message: "Auch im Dreieck AFD geht es: rechter Winkel bei F, AF ist halb so lang wie a − c." },
      { option: "GBC", tri: [G, B, C], correct: true, message: "Auch im Dreieck GBC geht es: rechter Winkel bei G, GB ist halb so lang wie a − c." },
      { option: "FBD", tri: [F, B, D], correct: false, message: seekH ? "Im Dreieck FBD ist die Diagonale BD unbekannt – dir fehlt eine zweite Seite." : "Das Dreieck FBD enthält den Schenkel d gar nicht." },
      { option: "ABD", tri: [A, B, D], correct: false, message: "Das Dreieck ABD hat keinen rechten Winkel." },
    ];
    instruction = seekH
      ? "Wähle alle Teildreiecke, in denen du die Höhe h aus a, c und d mit dem Satz des Pythagoras berechnen kannst."
      : "Wähle alle Teildreiecke, in denen du den Schenkel d aus a, c und h mit dem Satz des Pythagoras berechnen kannst.";
    hint = seekH
      ? "Am Rand steht die Höhe senkrecht auf der Grundseite. In welchem Dreieck ist der Schenkel d die Hypotenuse?"
      : "Die Höhe h und der Abschnitt (a − c) : 2 bilden ein rechtwinkliges Dreieck. Wo liegt dort der Schenkel d?";
    explanation = "In AFD und GBC: rechter Winkel am Höhenfußpunkt, Katheten h und (a − c) : 2, Hypotenuse d.";
  } else {
    // Raute
    const e2 = randInt(rng, 3, 5), f2 = retry(() => randInt(rng, 2, 4), (v) => v !== e2);
    const A: Pt = [-e2, 0], B: Pt = [0, -f2], C: Pt = [e2, 0], D: Pt = [0, f2], M: Pt = [0, 0];
    base = [
      { k: "polygon", points: up([A, B, C, D]) },
      { k: "segment", from: up([A])[0], to: up([C])[0], dashed: true },
      { k: "segment", from: up([B])[0], to: up([D])[0], dashed: true },
      { k: "right-angle", at: up([M])[0], a: up([C])[0], b: up([D])[0] },
      lab(A, B, M, "a"),
      ...measureLine([-e2, -f2 - 1.8], [e2, -f2 - 1.8], [0, -0.6], "e"),
      ...measureLine([e2 + 1.8, -f2], [e2 + 1.8, f2], [0.6, 0], "f"),
      ...names2([A, B, C, D], ["A", "B", "C", "D"], M),
      { k: "text", at: rp(up([[-0.5, 0.5]])[0]), text: "M" },
    ];
    cands = [
      { option: "ABM", tri: [A, B, M], correct: true, message: "Auch ABM ist rechtwinklig mit den halben Diagonalen als Katheten." },
      { option: "BCM", tri: [B, C, M], correct: true, message: "Auch BCM ist rechtwinklig mit den halben Diagonalen als Katheten." },
      { option: "ABC", tri: [A, B, C], correct: false, message: "Das Dreieck ABC hat keinen rechten Winkel." },
      { option: "ABD", tri: [A, B, D], correct: false, message: "Das Dreieck ABD hat keinen rechten Winkel." },
    ];
    instruction = "Wähle alle Teildreiecke, in denen du die Seite a aus den Diagonalen e und f mit dem Satz des Pythagoras berechnen kannst.";
    hint = "Die Diagonalen sind e und f. Welche Länge haben die Katheten im Teildreieck am Mittelpunkt M?";
    explanation = "In ABM und BCM: rechter Winkel bei M, Katheten e : 2 und f : 2, Hypotenuse a.";
  }
  // Lage variieren: waagerecht und/oder senkrecht gespiegelt
  const fx = chance(rng, 0.5) ? -1 : 1, fy = chance(rng, 0.5) ? -1 : 1;
  const T = (pt: Pt): Pt => [pt[0] * fx, pt[1] * fy];
  base = base.map((it) => mapItem(it, T));
  const card = (cd: Cand): Content => fit([{ k: "polygon", points: up(cd.tri).map(T), fill: "accent" }, ...base], { keepLabels: true });
  return {
    steps: [st(
      instruction,
      [fit(base, { keepLabels: true }), multiWith(rng, cands.map((cd) => ({ option: cd.option, correct: cd.correct, message: cd.message, card: card(cd) })))],
      hint,
      explanation,
      [
        W("Rechter Winkel", "Nur in einem rechtwinkligen Dreieck gilt der Satz des Pythagoras."),
        W("Bekannte Seiten", "Das Dreieck muss die gesuchte Strecke enthalten und zwei bekannte Seiten haben."),
        W("Ergebnis", explanation),
      ],
    )],
  };
}

/** Quader: Raumdiagonale d, wenn die Diagonale e der Grundfläche bekannt ist */
function teilQuader(rng: Rng): Draft {
  const a = randInt(rng, 6, 9), b = randInt(rng, 4, 6), c = randInt(rng, 3, 5);
  const bx = box(a, b, c);
  const { V } = bx;
  const P = (k: keyof typeof V) => bx.s.P(V[k]);
  const base: FigureItem[] = [
    ...bx.s.items,
    // Raumdiagonale BH mit Grundflächendiagonale BD: Das Dreieck BDH (rechter Winkel bei D, DH senkrecht) ist im Schrägbild
    // gut zu sehen; AG läge beim Würfel auf einer Linie mit Kanten
    { k: "segment", from: P("B"), to: P("D"), dashed: true, color: "accent" },
    { k: "segment", from: P("B"), to: P("H"), dashed: true, color: "coral" },
  ];
  // Eckennamen an freie Stellen (nicht auf gestrichelte Kanten), danach die Diagonalen-Beschriftungen
  for (const k of ["A", "B", "C", "D", "E", "F", "G", "H"] as const) base.push(placeNearPoint(base, P(k), bx.s.center, k));
  base.push(...placeDiagLabel(base, P("B"), P("D"), "e", "accent"));
  base.push(...placeDiagLabel(base, P("B"), P("H"), "d", "coral"));
  const tri = (ks: (keyof typeof V)[]) => ks.map((k) => bx.s.P(V[k]));
  const all: Cand[] = [
    { option: "BDH", tri: tri(["B", "D", "H"]), correct: true, message: "" },
    { option: "ABD", tri: tri(["A", "B", "D"]), correct: false, message: "Das Dreieck ABD liegt in der Grundfläche – es enthält d nicht." },
    { option: "ABH", tri: tri(["A", "B", "H"]), correct: false, message: "ABH ist zwar rechtwinklig, aber die Strecke AH kennst du noch nicht." },
    { option: "BCH", tri: tri(["B", "C", "H"]), correct: false, message: "BCH ist zwar rechtwinklig, aber die Strecke CH kennst du noch nicht." },
  ];
  const cands: Cand[] = shuffle(rng, [all[0], ...shuffle(rng, all.slice(1)).slice(0, 2)]);
  // Bildkarten klein: nur Linien und das markierte Dreieck (die Namen stehen in der großen Figur und unter der Karte)
  const card = (cd: Cand): Content => fit([{ k: "polygon", points: cd.tri, fill: "accent" }, ...base.filter((it) => it.k !== "text")], { keepLabels: true });
  const correct = cands.find((cd) => cd.correct)!;
  const node: Content = {
    t: "choice", options: cands.map((cd) => cd.option), answer: [cands.indexOf(correct)],
    cards: cands.map(card),
    mistakes: cands.flatMap((cd, i) => (cd.correct ? [] : [{ option: i, message: cd.message }])),
  };
  return {
    steps: [st(
      "Die Kanten a, b, c und die Diagonale e der Grundfläche sind bekannt. In welchem Teildreieck kannst du die Raumdiagonale d direkt berechnen?",
      [fit(base, { keepLabels: true }), node],
      "Gesucht ist ein Dreieck mit der Raumdiagonale d als Hypotenuse. Welche zwei Kanten stehen dort senkrecht aufeinander?",
      "Im Dreieck BDH ist der Winkel bei D ein rechter: Katheten e und c, Hypotenuse d.",
      [
        W("Rechter Winkel", "Die Kante DH steht senkrecht auf der Grundfläche, also auch auf e."),
        W("Bekannte Seiten", "Im Dreieck BDH kennst du e und DH = c. d ist die Hypotenuse."),
      ],
    )],
  };
}

/** quadratische Pyramide: Seitenhöhe aus a und h */
function teilPyramide(rng: Rng): Draft {
  const a = randInt(rng, 6, 8), h = randInt(rng, 5, 8);
  const s = pyramidSolid(a, h);
  const V = { A: [0, 0, 0], B: [a, 0, 0], C: [a, 0, a], D: [0, 0, a], S: [a / 2, h, a / 2], M: [a / 2, 0, a / 2], E: [a, 0, a / 2] } as Record<string, [number, number, number]>;
  const P = (k: string) => s.P(V[k]);
  const base: FigureItem[] = [
    ...s.items,
    { k: "segment", from: P("M"), to: P("S"), dashed: true, color: "accent" },
    { k: "segment", from: P("M"), to: P("E"), dashed: true },
    { k: "segment", from: P("E"), to: P("S"), color: "coral" },
  ];
  // Namen und Beschriftungen an freie Stellen (nicht auf Kanten)
  base.push(
    { k: "text", at: rp([P("M")[0] - 0.45, (P("M")[1] + P("S")[1]) / 2]), text: "h" },
    { k: "text", at: rp([(P("E")[0] + P("S")[0]) / 2 + 0.6, (P("E")[1] + P("S")[1]) / 2]), text: "hₛ" },
  );
  for (const k of ["A", "B", "C", "D", "S", "M", "E"]) base.push(placeNearPoint(base, P(k), s.center, k));
  const all: Cand[] = [
    { option: "MES", tri: ["M", "E", "S"].map(P), correct: true, message: "" },
    { option: "MCS", tri: ["M", "C", "S"].map(P), correct: false, message: "MCS ist rechtwinklig, enthält aber die Seitenkante CS, nicht die Seitenhöhe." },
    { option: "BES", tri: ["B", "E", "S"].map(P), correct: false, message: "BES enthält hₛ, aber die Seitenkante BS kennst du nicht." },
    { option: "ABS", tri: ["A", "B", "S"].map(P), correct: false, message: "Das Seitendreieck ABS hat keinen rechten Winkel." },
  ];
  const cands = shuffle(rng, [all[0], ...shuffle(rng, all.slice(1)).slice(0, 2)]);
  const correct = cands.find((cd) => cd.correct)!;
  // Bildkarten klein: nur Linien und das markierte Dreieck (die Namen stehen in der großen Figur und unter der Karte)
  const card = (cd: Cand): Content => fit([{ k: "polygon", points: cd.tri, fill: "accent" }, ...base.filter((it) => it.k !== "text")], { keepLabels: true });
  const node: Content = {
    t: "choice", options: cands.map((cd) => cd.option), answer: [cands.indexOf(correct)],
    cards: cands.map(card),
    mistakes: cands.flatMap((cd, i) => (cd.correct ? [] : [{ option: i, message: cd.message }])),
  };
  return {
    steps: [st(
      "Die Grundkante a und die Höhe h sind bekannt. In welchem Teildreieck kannst du die Seitenhöhe hₛ direkt berechnen?",
      [fit(base, { keepLabels: true }), node],
      "Die Höhe h und die halbe Grundkante a : 2 stehen senkrecht aufeinander. Welches Dreieck enthält beide und hₛ?",
      "Im Dreieck MES ist der Winkel bei M ein rechter: Katheten h und a : 2, Hypotenuse hₛ.",
      [
        W("Rechter Winkel", "Die Höhe MS steht senkrecht auf der Grundfläche, also auch auf ME."),
        W("Bekannte Seiten", "ME ist halb so lang wie a, MS = h. Die Seitenhöhe ES ist die Hypotenuse."),
      ],
    )],
  };
}

/** quadratische Pyramide (konvex, verdeckte Kanten über Flächennormalen) */
function pyramidSolid(a: number, h: number) {
  return pyramid([[0, 0], [a, 0], [a, a], [0, a]], h);
}

// pyth-diagonale ----------------------------------------------------------------------------

interface RectCtx { ctx: string; intro: (a: string, b: string) => string; unit: string; a: [number, number]; b: [number, number]; digits: number; dec: number }
const RECT_CTX: RectCtx[] = [
  { ctx: "tisch", intro: (a, b) => `Eine rechteckige Tischplatte ist ${a} lang und ${b} breit.`, unit: "cm", a: [110, 180], b: [60, 95], digits: 0, dec: 0 },
  { ctx: "handy", intro: (a, b) => `Das Display eines Handys ist ${a} hoch und ${b} breit.`, unit: "cm", a: [13, 16.5], b: [6, 7.8], digits: 1, dec: 1 },
  { ctx: "fussball", intro: (a, b) => `Ein Fußballplatz ist ${a} lang und ${b} breit.`, unit: "m", a: [90, 110], b: [60, 75], digits: 1, dec: 0 },
  { ctx: "beet", intro: (a, b) => `Ein rechteckiges Gemüsebeet ist ${a} lang und ${b} breit.`, unit: "m", a: [2.5, 6], b: [1.2, 2.4], digits: 2, dec: 1 },
  { ctx: "fenster", intro: (a, b) => `Ein Fenster ist ${a} hoch und ${b} breit.`, unit: "cm", a: [110, 160], b: [70, 100], digits: 0, dec: 0 },
  { ctx: "zimmer", intro: (a, b) => `Ein Klassenraum ist ${a} lang und ${b} breit.`, unit: "m", a: [8, 10], b: [6, 7.5], digits: 1, dec: 1 },
  { ctx: "rahmen", intro: (a, b) => `Ein Bilderrahmen ist ${a} hoch und ${b} breit.`, unit: "cm", a: [30, 60], b: [20, 40], digits: 1, dec: 0 },
  { ctx: "hallenfeld", intro: (a, b) => `Ein Spielfeld in der Sporthalle ist ${a} lang und ${b} breit.`, unit: "m", a: [18, 40], b: [9, 20], digits: 1, dec: 0 },
  { ctx: "tischtennis", intro: (a, b) => `Eine Tischtennisplatte ist ${a} lang und ${b} breit.`, unit: "cm", a: [270, 274], b: [150, 153], digits: 0, dec: 0 },
];

function rectFig(a: number, b: number, la: string, lb: string, ld: string): Fig {
  const s = Math.min(10 / a, 6 / b);
  const [w, h] = [a * s, b * s];
  const A: Pt = [0, 0], B: Pt = [w, 0], C: Pt = [w, h], D: Pt = [0, h], M: Pt = [w / 2, h / 2];
  return fit([
    { k: "polygon", points: up([A, B, C, D]) },
    { k: "segment", from: up([A])[0], to: up([C])[0], color: "coral" },
    { k: "right-angle", at: up([B])[0], a: up([A])[0], b: up([C])[0] },
    lab(A, B, M, la), lab(B, C, M, lb),
    { k: "text", at: rp(up([[w * 0.45 - 0.5, h * 0.45 + 0.6]])[0]), text: ld },
  ], { keepLabels: true });
}

function diagonale(level: Level, rng: Rng): Draft {
  if (level === 1) {
    if (chance(rng, 0.3)) {
      const cx = pick(rng, RECT_CTX);
      const f = 10 ** cx.dec;
      const [a, b] = retry(() => [randInt(rng, Math.round(cx.a[0] * f), Math.round(cx.a[1] * f)) / f, randInt(rng, Math.round(cx.b[0] * f), Math.round(cx.b[1] * f)) / f], ([p, q]) => !isSquare(Math.round((p * p + q * q) * f * f)));
      const d = Math.sqrt(a * a + b * b);
      const unit = cx.unit, digits = cx.digits;
      return {
        context: cx.ctx,
        steps: [st(
          `${cx.intro(u(a, unit), u(b, unit))} Mia behauptet: „Die Diagonale ist $${uTex(a, unit)} + ${uTex(b, unit)} = ${uTex(a + b, unit)}$.“ Stimmt das?`,
          [rectFig(a, b, u(a, unit), u(b, unit), "d"), choiceWith(rng, "stimmt nicht", [
            { option: "stimmt", message: "Die Diagonale ist länger als jede Seite, aber nicht die Summe der Seiten: d² = a² + b²." },
          ])],
          `Das Rechteck ist ${u(a, unit)} lang und ${u(b, unit)} breit. Welche Rolle hat die Diagonale im rechtwinkligen Dreieck?`,
          `Die Diagonale ist die Hypotenuse: d = √(${sqL(a, unit)} + ${sqL(b, unit)}) = √(${u(clean(a * a + b * b), `${unit}²`)}) ≈ ${fr(d, digits)} ${unit} – nicht ${u(a + b, unit)}.`,
          [
            W("Teildreieck", "Die Diagonale teilt das Rechteck in zwei rechtwinklige Dreiecke; sie ist die Hypotenuse."),
            W("Rechnung", "", [`d = √(${sqL(a, unit)} + ${sqL(b, unit)}) ≈ ${fr(d, digits)} ${unit}`]),
          ],
        )],
      };
    }
    const cx = pick(rng, RECT_CTX);
    const f = 10 ** cx.dec;
    const [a, b] = retry(() => [randInt(rng, Math.round(cx.a[0] * f), Math.round(cx.a[1] * f)) / f, randInt(rng, Math.round(cx.b[0] * f), Math.round(cx.b[1] * f)) / f], ([p, q]) => !isSquare(Math.round((p * p + q * q) * f * f)));
    const d = Math.sqrt(a * a + b * b);
    const unit = cx.unit, digits = cx.digits;
    const sq1 = clean(a * a), sq2 = clean(b * b);
    const near = (v: number) => Math.abs(v - d) < 0.005;
    const hintRetry = near(sq1) && near(sq2)
      ? "Quadriere beide Seiten und addiere die Quadrate."
      : near(sq1)
        ? `${sqL(b, unit)} = ${sqA(b, unit)}. Addiere das Quadrat der anderen Seite dazu.`
        : `${sqL(a, unit)} = ${sqA(a, unit)}${near(sq2) ? "" : ` und ${sqL(b, unit)} = ${sqA(b, unit)}`}. Addiere beide Quadrate.`;
    return {
      context: cx.ctx,
      steps: [{
        ...st(
        `${cx.intro(u(a, unit), u(b, unit))} Berechne die Länge der Diagonale d und runde ${roundWord(digits)}.`,
        [rectFig(a, b, u(a, unit), u(b, unit), "d"), text("d ≈ ", rd(d, digits, unit, [
          mk(a + b, "Die Diagonale ist kürzer als die beiden Seiten zusammen. Rechne mit den Quadraten."),
          mk(a * a + b * b, "Das ist d². Zieh noch die Wurzel."),
          mk(Math.sqrt(Math.abs(a * a - b * b)), "Die Diagonale ist die Hypotenuse – die Quadrate werden addiert."),
        ]))],
        `${u(a, unit)} und ${u(b, unit)} sind die Katheten. Was ist dann d?`,
        `d = √(${sqL(a, unit)} + ${sqL(b, unit)}) = √(${u(clean(a * a + b * b), `${unit}²`)}) ≈ ${fr(d, digits)} ${unit}`,
        [
          W("Teildreieck", "Die Diagonale ist die Hypotenuse, die Seiten sind die Katheten.", ["d² = a² + b²"]),
          W("Rechnen", `Mit dem Taschenrechner, dann ${roundWord(digits)} runden.`, [`d = √(${sqL(a, unit)} + ${sqL(b, unit)}) = √(${u(clean(a * a + b * b), `${unit}²`)}) ≈ ${fr(d, digits)} ${unit}`]),
        ],
        ),
        hintRetry,
      }],
    };
  }
  const unit = pick(rng, ["cm", "cm", "m", "dm", "mm"]);
  if (level === 2) {
    const a = randInt(rng, 2, 25);
    return {
      steps: [{
        ...st(
        "Berechne ¤d^2¤ und gib die Länge der Diagonale ¤d¤ des Quadrats exakt an.",
        [rectFig(1, 1, u(a, unit), u(a, unit), "d"),
          text("¤d^2 =¤ ", nu(2 * a * a, `${unit}²`, [mk(a * a, "Beide Seiten zählen: d² = a² + a²."), mk(4 * a, "Quadriere die Seite, statt sie zu verdoppeln.")])),
          rootEq("d", 2 * a * a, unit)],
        `Beide Katheten des Quadrats sind ${u(a, unit)} lang. Wie oft kommt a² in d² vor?`,
        `d² = ${sqL(a, unit)} + ${sqL(a, unit)} = 2 · ${sqA(a, unit)}, also d = ${fmt(a)}√2 ${unit}`,
        [
          W("Satz des Pythagoras", "Beide Katheten sind a.", [`d² = ${sqL(a, unit)} + ${sqL(a, unit)} = 2 · ${sqL(a, unit)}`]),
          W("Wurzel ziehen", "√(2 · a²) = √2 · √(a²) = a · √2", [`d = ${fmt(a)}√2 ${unit}`]),
        ],
        ),
        hintRetry: `${a}² = ${a * a}. Beide Katheten sind gleich lang, also zählt dieser Wert zweimal.`,
      }],
    };
  }
  if (chance(rng, 0.25)) {
    const d = chance(rng, 0.5) ? randInt(rng, 5, 40) : dec(rng, 3, 20, 1);
    const a = d / Math.SQRT2;
    const digits = 1;
    return {
      steps: [st(
        `Ein Quadrat hat die Diagonale $d = ${uTex(d, unit)}$. Paul rechnet: $a = ${uTex(d, unit)} : 2 = ${uTex(clean(d / 2), unit)}$. Stimmt das?`,
        [rectFig(1, 1, "a", "a", `d = ${u(d, unit)}`), choiceWith(rng, "stimmt nicht", [
          { option: "stimmt", message: `Im Quadrat gilt d = a · √2, also a = d : √2 ≈ ${fr(a, digits)} ${unit}.` },
        ])],
        `Rechne mit der Diagonale ${u(d, unit)}: a = d : 2 und a = d : √2. Welche Länge passt zur Figur?`,
        `a = d : √2 = ${u(d, unit)} : √2 ≈ ${fr(a, digits)} ${unit} – nicht d : 2.`,
        [
          W("Formel", "Im Quadrat gilt d² = 2a², also d = a · √2.", ["a = d : √2"]),
          W("Rechnung", "", [`a = ${u(d, unit)} : √2 ≈ ${fr(a, digits)} ${unit}`]),
        ],
      )],
    };
  }
  if (chance(rng, 0.55)) {
    const d = chance(rng, 0.5) ? randInt(rng, 5, 40) : dec(rng, 3, 20, 1);
    const a = d / Math.SQRT2;
    const digits = 1;
    return {
      steps: [{
        ...st(
        `Ein Quadrat hat eine ${u(d, unit)} lange Diagonale. Berechne die Seitenlänge a und runde ${roundWord(digits)}.`,
        [rectFig(1, 1, "a", "a", `d = ${u(d, unit)}`), text("a ≈ ", rd(a, digits, unit, [
          mk(d / 2, "Die Seite ist länger als die halbe Diagonale. Nutze d = a · √2."),
          mk(d * Math.SQRT2, "Du hast mit √2 multipliziert. Hier musst du durch √2 teilen."),
          mk(Math.sqrt(d), "Aus d² = 2a² folgt a² = d² : 2 – rechne mit d²."),
        ]))],
        `Die Diagonale ist ${u(d, unit)} lang, im Quadrat gilt d = a · √2. Was musst du mit d machen, um a zu erhalten?`,
        `a = d : √2 = ${u(d, unit)} : √2 ≈ ${fr(a, digits)} ${unit}`,
        [
          W("Formel", "Im Quadrat gilt d² = 2a², also d = a · √2.", ["a = d : √2"]),
          W("Rechnen", "", [`a = ${u(d, unit)} : √2 ≈ ${fr(a, digits)} ${unit}`]),
        ],
        ),
        hintRetry: `Aus d² = 2a² folgt a² = d² : 2. Setze d = ${u(d, unit)} ein.`,
      }],
    };
  }
  // Bildschirm 16 : 9
  const zoll = retry(() => pick(rng, [24, 27, 32, 40, 43, 50, 55, 65, 75]), (z) => {
    const kk = z / Math.sqrt(337);
    return [2, 3].every((dd) => roundTo(16 * roundTo(kk, dd) * 2.54, 0) === roundTo(16 * kk * 2.54, 0) && roundTo(9 * roundTo(kk, dd) * 2.54, 0) === roundTo(9 * kk * 2.54, 0));
  });
  const k = zoll / Math.sqrt(337);
  const wCm = 16 * k * 2.54, hCm = 9 * k * 2.54;
  const askW = chance(rng, 0.5);
  const answer = askW ? wCm : hCm;
  const wrong25 = (askW ? 16 : 9) * (zoll / 25) * 2.54;
  return {
    context: "bildschirm",
    steps: [{
      ...st(
      `Ein Fernseher im Format 16 : 9 hat eine Bildschirmdiagonale von ${zoll} Zoll (1 Zoll = 2,54 cm). Berechne die ${askW ? "Breite" : "Höhe"} des Bildschirms in cm und runde auf ganze cm.`,
      [rectFig(16, 9, "16x", "9x", `${zoll} Zoll`), text(`${askW ? "Breite" : "Höhe"} ≈ `, rd(answer, 0, "cm", [
        mk(wrong25, "16 + 9 = 25 gilt nicht für die Diagonale. Setze die Seiten 16x und 9x in den Satz des Pythagoras ein."),
        mk(answer / 2.54, "Das ist die Länge in Zoll. Rechne noch in cm um."),
        mk(askW ? hCm : wCm, askW ? "Das ist die Höhe. Die Breite gehört zu 16x." : "Das ist die Breite. Die Höhe gehört zu 9x."),
      ]))],
      `Die Diagonale misst ${zoll} Zoll. Was setzt du bei 16 : 9 als Katheten in den Satz des Pythagoras ein?`,
      `(16x)² + (9x)² = (${zoll} Zoll)² → 337x² = ${zoll * zoll} Zoll² → x ≈ ${fr(k, 4)} Zoll; ${askW ? "Breite" : "Höhe"} = ${askW ? 16 : 9} · ${fr(k, 4)} Zoll ≈ ${fr(answer / 2.54, 1)} Zoll ≈ ${fr(answer, 0)} cm`,
      [
        W("Gleichung", "Breite 16x und Höhe 9x sind die Katheten, die Diagonale ist die Hypotenuse.", [`(16x)² + (9x)² = (${zoll} Zoll)²`, `256x² + 81x² = 337x² = ${zoll * zoll} Zoll²`]),
        W("x berechnen", "", [`x = √(${zoll * zoll} Zoll² : 337) ≈ ${fr(k, 4)} Zoll`]),
        W("Seite in cm", "", [`${askW ? 16 : 9} · ${fr(k, 4)} Zoll ≈ ${fr(answer / 2.54, 2)} Zoll`, `${fr(answer / 2.54, 2)} Zoll = ${fr(answer / 2.54, 2)} · 2,54 cm ≈ ${fr(answer, 0)} cm`]),
      ],
      ),
      hintRetry: `Breite 16x und Höhe 9x sind die Katheten: (16x)² + (9x)² = (${zoll} Zoll)². Fasse die linke Seite zusammen.`,
    }],
  };
}

// pyth-dreieck-hoehe --------------------------------------------------------------------------

function isoFig(g: number, h: number, lg: string, ls: string, lh: string): Fig {
  const s = Math.min(10 / g, 7 / h);
  const G = g * s, H = h * s;
  const A: Pt = [0, 0], B: Pt = [G, 0], C: Pt = [G / 2, H], F: Pt = [G / 2, 0];
  const cen: Pt = [G / 2, H / 3];
  return fit([
    { k: "polygon", points: up([A, B, C]) },
    { k: "segment", from: up([C])[0], to: up([F])[0], dashed: true },
    { k: "right-angle", at: up([F])[0], a: up([C])[0], b: up([B])[0] },
    lab(A, B, cen, lg), lab(A, C, cen, ls), lab(B, C, cen, ls),
    { k: "text", at: rp(up([[G / 2 + 0.3 + lh.length * 0.12, H / 2]])[0]), text: lh },
  ], { keepLabels: true });
}

/** Kontexte mit plausiblen Basislängen g (in der Einheit des Kontexts) */
const GABLE_CTX: { ctx: string; intro: string; unit?: string; g: [number, number]; h: [number, number] }[] = [
  { ctx: "giebel", intro: "Die Giebelwand eines Hauses ist ein gleichschenkliges Dreieck.", unit: "m", g: [6, 14], h: [2, 6] },
  { ctx: "zelt", intro: "Die Eingangsseite eines Zelts ist ein gleichschenkliges Dreieck.", unit: "m", g: [1.5, 4], h: [1.2, 2.5] },
  { ctx: "wimpel", intro: "Ein Wimpel hat die Form eines gleichschenkligen Dreiecks.", unit: "cm", g: [15, 40], h: [30, 60] },
  { ctx: "dach", intro: "Die Stirnseite eines Carport-Dachs ist ein gleichschenkliges Dreieck.", unit: "m", g: [3, 7], h: [0.5, 1.5] },
  { ctx: "schaukel", intro: "Das Gestell einer Schaukel bildet von der Seite gesehen ein gleichschenkliges Dreieck.", unit: "m", g: [1.5, 3], h: [1.8, 2.5] },
  { ctx: "rein", intro: "", g: [4, 60], h: [2, 60] },
];

function dreieckHoehe(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const cx = pick(rng, GABLE_CTX);
    const unit = cx.unit ?? pick(rng, UNITS);
    const [half, h, s] = retry(() => {
      const [p, q, c] = pick(rng, PRIMITIVE.slice(0, 5));
      const k = pick(rng, [0.1, 0.2, 0.25, 0.5, 1, 2, 3, 4, 5, 10]);
      const [hf, hh] = chance(rng, 0.5) ? [p, q] : [q, p];
      return [clean(hf * k), clean(hh * k), clean(c * k)];
    }, ([hf, hh]) => inRange(2 * hf, cx.g) && inRange(hh, cx.h) && hh / (2 * hf) > 0.15 && hh / (2 * hf) < 2.5, 3000);
    const g = clean(2 * half);
    const A = g * h / 2;
    const u2 = `${unit}²`;
    return {
      context: cx.ctx,
      steps: [st(
        `${cx.intro ? cx.intro + " " : ""}Berechne mit der halben Basis die Höhe h und dann den Flächeninhalt A.`,
        [isoFig(g, h, `g = ${u(g, unit)}`, `s = ${u(s, unit)}`, "h"), { t: "table", rows: [
          [["halbe Basis"], [nu(half, unit, [mk(g, "Die Höhe teilt die Basis in zwei gleiche Hälften.")], { decimal: true })]],
          [["Höhe h"], [nu(h, unit, [mk(h * h, "Das ist h². Zieh noch die Wurzel."), mk(s - half, "Rechne mit den Quadraten: h² = s² − (g : 2)².")], { decimal: true })]],
          [["Flächeninhalt A"], [nu(A, u2, [mk(g * h, "Beim Dreieck musst du g · h noch halbieren."), mk(half * h / 2, "Nimm die ganze Basis g: A = g · h : 2.")], { decimal: true })]],
        ] }],
        `Der Schenkel s ist ${u(s, unit)} lang, die Basis ${u(g, unit)}. Was machst du mit der Basis, weil die Höhe sie halbiert?`,
        `g : 2 = ${u(half, unit)}; h = √(${sqL(s, unit)} − ${sqL(half, unit)}) = √(${u(clean(h * h), u2)}) = ${u(h, unit)}; A = ${u(g, unit)} · ${u(h, unit)} : 2 = ${u(clean(A), u2)}`,
        [
          W("Halbe Basis", "Die Höhe trifft die Basis genau in der Mitte.", [`${u(g, unit)} : 2 = ${u(half, unit)}`]),
          W("Höhe", "Im Teildreieck ist der Schenkel s die Hypotenuse.", [`h² = ${sqL(s, unit)} − ${sqL(half, unit)} = ${sqA(s, unit)} − ${sqA(half, unit)} = ${u(clean(h * h), u2)}`, `h = √(${u(clean(h * h), u2)}) = ${u(h, unit)}`]),
          W("Flächeninhalt", "", [`A = g · h : 2 = ${u(g, unit)} · ${u(h, unit)} : 2 = ${u(clean(A), u2)}`]),
        ],
      )],
    };
  }
  const unit = pick(rng, ["cm", "cm", "m", "dm"]);
  if (level === 2) {
    if (chance(rng, 0.5)) {
      const a = 2 * randInt(rng, 2, 12);
      const h2 = a * a * 3 / 4;
      return {
        steps: [{
          ...st(
          "Berechne ¤h^2¤ und gib die Höhe des gleichseitigen Dreiecks exakt an.",
          [isoFig(2, Math.sqrt(3), `a = ${u(a, unit)}`, `a = ${u(a, unit)}`, "h"),
            text("¤h^2 =¤ ", nu(h2, `${unit}²`, [mk(a * a + a * a / 4, "Im Teildreieck ist a die Hypotenuse – subtrahiere."), mk(a * a / 4, "Rechne a² − (a/2)².")])),
            rootEq("h", h2, unit)],
          `Im rechtwinkligen Teildreieck ist ${u(a, unit)} die Hypotenuse und ${u(a / 2, unit)} eine Kathete. Welche Gleichung gilt für h²?`,
          `h² = ${sqL(a, unit)} − ${sqL(a / 2, unit)} = ${sqA(a, unit)} − ${sqA(a / 2, unit)} = ${u(3 * a * a / 4, `${unit}²`)}, also h = ${a / 2}√3 ${unit}`,
          [
            W("Teildreieck", "Die Höhe halbiert die Grundseite.", [`h² = ${sqL(a, unit)} − ${sqL(a / 2, unit)} = ${u(3 * a * a / 4, `${unit}²`)}`]),
            W("Teilweise Wurzel ziehen", "", [`h = √(${(a / 2) ** 2} · 3 ${unit}²) = ${a / 2}√3 ${unit}`]),
          ],
          ),
          hintRetry: `${fmt(a)}² = ${fmt(clean(a * a))}. Ziehe davon das Quadrat der halben Grundseite ab.`,
        }],
      };
    }
    const a = retry(() => (chance(rng, 0.5) ? randInt(rng, 3, 20) : dec(rng, 2, 12, 1)), (v) => {
      const hh = v / 2 * Math.sqrt(3);
      return [1, 2].every((dd) => roundTo(v * roundTo(hh, dd) / 2, 1) === roundTo(v * hh / 2, 1));
    });
    const h = a / 2 * Math.sqrt(3), A = a * h / 2;
    const digits = 1;
    return {
      steps: [{
        ...st(
        `Berechne die Höhe h und den Flächeninhalt A des gleichseitigen Dreiecks und runde ${roundWord(digits)}.`,
        [isoFig(2, Math.sqrt(3), `a = ${u(a, unit)}`, `a = ${u(a, unit)}`, "h"), { t: "table", rows: [
          [["Höhe h"], [rd(h, digits, unit, [mk(Math.sqrt(a * a + a * a / 4), "Im Teildreieck ist a die Hypotenuse – subtrahiere."), mk(Math.sqrt(a * a - a * a), "")].filter((x) => x.message))]],
          [["Flächeninhalt A"], [rd(A, digits, `${unit}²`, [mk(a * h, "Beim Dreieck musst du a · h noch halbieren."), mk(a * a / 2, "Rechne mit der Höhe h, nicht mit der Seite a.")])]],
        ] }],
        `Die Seite a ist ${u(a, unit)} lang. Mit welchen zwei Längen rechnest du im Teildreieck?`,
        `h = √(${sqL(a, unit)} − ${sqL(a / 2, unit)}) ≈ ${fr(h, digits)} ${unit}; A = ${u(a, unit)} · h : 2 ≈ ${fr(A, digits)} ${unit}²`,
        [
          W("Höhe", "Teildreieck mit Hypotenuse a und Kathete a/2.", [`h = √(${sqL(a, unit)} − ${sqL(a / 2, unit)}) ≈ ${fr(h, 3)} ${unit} ≈ ${fr(h, digits)} ${unit}`]),
          W("Flächeninhalt", "Mit dem ungerundeten h rechnen, erst am Ende runden.", [`A = ${u(a, unit)} · ${fr(h, 3)} ${unit} : 2 ≈ ${fr(A, digits)} ${unit}²`]),
        ],
        ),
        hintRetry: `${fmt(a)}² = ${fmt(clean(a * a))}. Ziehe davon das Quadrat der halben Grundseite ab.`,
      }],
    };
  }
  const A = chance(rng, 0.5) ? randInt(rng, 10, 150) : dec(rng, 5, 60, 1);
  const a = Math.sqrt(4 * A / Math.sqrt(3));
  const digits = 1;
  return {
    steps: [{
      ...st(
      `Ein gleichseitiges Dreieck hat den Flächeninhalt ${u(A, `${unit}²`)}. Berechne die Seitenlänge a und runde ${roundWord(digits)}.`,
      [isoFig(2, Math.sqrt(3), "a", "a", "h"), text("a ≈ ", rd(a, digits, unit, [
        mk(Math.sqrt(A), "Das wäre die Seite eines Quadrats. Beim gleichseitigen Dreieck gilt A = a²/4 · √3."),
        mk(Math.sqrt(2 * A), "Die Höhe ist nicht a: Nutze h = a/2 · √3."),
        mk(4 * A / Math.sqrt(3), "Das ist a². Zieh noch die Wurzel."),
      ]))],
      `Der Flächeninhalt ist ${u(A, `${unit}²`)}. Wie hängt h bei einem gleichseitigen Dreieck mit a zusammen?`,
      `A = a²/4 · √3 → a² = 4 · ${u(A, `${unit}²`)} : √3 ≈ ${fr(4 * A / Math.sqrt(3), 2)} ${unit}² → a ≈ ${fr(a, digits)} ${unit}`,
      [
        W("Formel", "Mit h = a/2 · √3 wird A = a · h : 2 = a²/4 · √3.", ["A = a²/4 · √3"]),
        W("Umstellen", "", [`a² = 4 · A : √3`, `a² = 4 · ${u(A, `${unit}²`)} : √3 ≈ ${fr(4 * A / Math.sqrt(3), 2)} ${unit}²`]),
        W("Wurzel", "", [`a = √(${fr(4 * A / Math.sqrt(3), 2)} ${unit}²) ≈ ${fr(a, digits)} ${unit}`]),
      ],
      ),
      hintRetry: `Aus A = a² : 4 · √3 folgt a² = 4 · ${u(A, `${unit}²`)} : √3. Rechne diesen Wert aus.`,
    }],
  };
}

// pyth-vierecke -------------------------------------------------------------------------------

function vierecke(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "cm", "m", "dm"]);
  if (level === 1) {
    const [p, q, c] = pick(rng, triples(30));
    const [e2, f2] = chance(rng, 0.5) ? [p, q] : [q, p];
    const e = 2 * e2, f = 2 * f2;
    const s = 5 / Math.max(e2, f2);
    const A: Pt = [-e2 * s, 0], B: Pt = [0, -f2 * s], C: Pt = [e2 * s, 0], D: Pt = [0, f2 * s], M: Pt = [0, 0];
    const fig = fit([
      { k: "polygon", points: up([A, B, C, D]) },
      { k: "segment", from: up([A])[0], to: up([C])[0], dashed: true },
      { k: "segment", from: up([B])[0], to: up([D])[0], dashed: true },
      { k: "right-angle", at: up([M])[0], a: up([C])[0], b: up([D])[0] },
      lab(C, D, M, "a"),
      // Maßlinien außerhalb: e unter der Raute, f rechts daneben (die ganze Diagonale, nicht die Hälfte)
      ...measureLine([-e2 * s, -f2 * s - 1.2], [e2 * s, -f2 * s - 1.2], [0, -0.7], `e = ${u(e, unit)}`),
      ...measureLine([e2 * s + 1.2, -f2 * s], [e2 * s + 1.2, f2 * s], [1.6, 0], `f = ${u(f, unit)}`),
      { k: "segment", from: up([A])[0], to: up([[A[0], -f2 * s - 1.5]])[0], color: "muted", dashed: true },
      { k: "segment", from: up([C])[0], to: up([[C[0], -f2 * s - 1.5]])[0], color: "muted", dashed: true },
      { k: "segment", from: up([B])[0], to: up([[e2 * s + 1.5, B[1]]])[0], color: "muted", dashed: true },
      { k: "segment", from: up([D])[0], to: up([[e2 * s + 1.5, D[1]]])[0], color: "muted", dashed: true },
    ], { keepLabels: true });
    return {
      steps: [{
        ...st(
        "Berechne die Seitenlänge a der Raute aus ihren Diagonalen.",
        [fig, text("a = ", nu(c, unit, [
          mk(Math.sqrt(e * e + f * f), "Die Katheten sind die halben Diagonalen."),
          mk(e2 + f2, "Rechne mit den Quadraten der halben Diagonalen."),
          mk(c * c, "Das ist a². Zieh noch die Wurzel."),
        ]))],
        `Die Diagonale e ist ${u(e, unit)} lang, f ${u(f, unit)}. Welche Längen haben die Katheten im Teildreieck?`,
        `a = √(${sqL(e2, unit)} + ${sqL(f2, unit)}) = √(${u(c * c, `${unit}²`)}) = ${u(c, unit)}`,
        [
          W("Teildreieck", "Die Diagonalen zerlegen die Raute in vier rechtwinklige Dreiecke mit den halben Diagonalen als Katheten.", [`e : 2 = ${u(e2, unit)}`, `f : 2 = ${u(f2, unit)}`]),
          W("Satz des Pythagoras", "", [`a² = ${sqL(e2, unit)} + ${sqL(f2, unit)} = ${sqA(e2, unit)} + ${sqA(f2, unit)} = ${u(c * c, `${unit}²`)}`, `a = √(${u(c * c, `${unit}²`)}) = ${u(c, unit)}`]),
        ],
        ),
        hintRetry: `${u(e, unit)} : 2 = ${u(e2, unit)}. Wie lang ist die Hälfte der Diagonale f = ${u(f, unit)}?`,
      }],
    };
  }
  const digits = 1;
  if (level === 2) {
    const [a, c, h] = retry(() => { const aa = dec(rng, 6, 14, 1); const cc = dec(rng, 2.5, aa - 2, 1); return [aa, cc, dec(rng, 2, 7, 1)]; }, ([aa, cc]) => aa - cc >= 2);
    const o = clean((a - c) / 2);
    const d = Math.sqrt(o * o + h * h);
    const seekH = chance(rng, 0.5);
    const dGiven = clean(Math.round(d * 10) / 10);
    const hh = seekH ? Math.sqrt(dGiven * dGiven - o * o) : h;
    const s = 10 / a;
    const [A, B, C, D, F] = [[0, 0], [a * s, 0], [(a - o) * s, h * s], [o * s, h * s], [o * s, 0]] as Pt[];
    const cen: Pt = [a * s / 2, h * s / 2];
    const fig = fit([
      { k: "polygon", points: up([A, B, C, D]) },
      { k: "segment", from: up([D])[0], to: up([F])[0], dashed: true },
      { k: "right-angle", at: up([F])[0], a: up([D])[0], b: up([B])[0] },
      lab(A, B, cen, `a = ${u(a, unit)}`), lab(D, C, cen, `c = ${u(c, unit)}`),
      lab(B, C, cen, seekH ? `d = ${u(dGiven, unit)}` : "d"),
      { k: "text", at: rp(up([[o * s + 0.4 + (seekH ? 0.1 : 0.8), h * s / 2]])[0]), text: seekH ? "h" : `h = ${u(h, unit)}` },
    ], { keepLabels: true });
    const sought = seekH ? hh : d;
    const wrongO = a - c;
    return {
      steps: [st(
        `Berechne ${seekH ? "die Höhe h" : "die Schenkellänge d"} des gleichschenkligen Trapezes und runde ${roundWord(digits)}.`,
        [fig, text("Randstück: ¤(a - c) \\mathbin{:} 2 =¤ ", nu(o, unit, [mk(a - c, "Das ist a − c. Die Höhe schneidet links und rechts gleich lange Stücke ab – halbiere noch.")], { decimal: true })),
          text(`${seekH ? "h" : "d"} ≈ `, rd(sought, digits, unit, seekH
          ? [mk(Math.sqrt(Math.max(0, dGiven * dGiven - wrongO * wrongO)), "Die Kathete am Rand ist nur halb so lang wie a − c."), mk(Math.sqrt(dGiven * dGiven + o * o), "d ist die Hypotenuse – subtrahiere.")]
          : [mk(Math.sqrt(wrongO * wrongO + h * h), "Die Kathete am Rand ist nur halb so lang wie a − c."), mk(o + h, "Rechne mit den Quadraten.")]))],
        `a ist ${u(a, unit)} lang, c ${u(c, unit)}. Der Unterschied verteilt sich gleichmäßig auf beide Seiten: Was machst du damit?`,
        `(a − c) : 2 = (${u(a, unit)} − ${u(c, unit)}) : 2 = ${u(o, unit)}; ${seekH ? `h = √(${sqL(dGiven, unit)} − ${sqL(o, unit)})` : `d = √(${sqL(o, unit)} + ${sqL(h, unit)})`} ≈ ${fr(sought, digits)} ${unit}`,
        [
          W("Randstück", "Die Höhe schneidet links und rechts gleich lange Stücke ab.", [`(a − c) : 2 = (${u(a, unit)} − ${u(c, unit)}) : 2 = ${u(o, unit)}`]),
          W("Satz des Pythagoras", seekH ? "d ist die Hypotenuse, h eine Kathete." : "d ist die Hypotenuse.", [seekH ? `h = √(${sqL(dGiven, unit)} − ${sqL(o, unit)}) ≈ ${fr(sought, digits)} ${unit}` : `d = √(${sqL(o, unit)} + ${sqL(h, unit)}) ≈ ${fr(sought, digits)} ${unit}`]),
        ],
      )],
    };
  }
  // Drachen: e1 = AM, e2 = MC, f = BD
  const [e1, e2, f] = retry(() => [dec(rng, 1.5, 4, 1), dec(rng, 4, 9, 1), dec(rng, 3, 8, 1)], ([p, q, r]) => {
    const A1 = Math.sqrt(p * p + r * r / 4), B1 = Math.sqrt(q * q + r * r / 4);
    return q - p >= 2 && roundTo(2 * A1 + 2 * B1, 1) === roundTo(2 * roundTo(A1, 1) + 2 * roundTo(B1, 1), 1);
  });
  const sa = Math.sqrt(e1 * e1 + f * f / 4), sb = Math.sqrt(e2 * e2 + f * f / 4);
  const U = 2 * sa + 2 * sb;
  const s = 10 / (e1 + e2);
  const [A, B, C, D, M] = [[0, 0], [e1 * s, -f / 2 * s], [(e1 + e2) * s, 0], [e1 * s, f / 2 * s], [e1 * s, 0]] as Pt[];
  const cen: Pt = [(e1 + e2) * s / 2, 0];
  const fig = fit([
    { k: "polygon", points: up([A, B, C, D]) },
    { k: "segment", from: up([A])[0], to: up([C])[0], dashed: true },
    { k: "segment", from: up([B])[0], to: up([D])[0], dashed: true },
    { k: "right-angle", at: up([M])[0], a: up([C])[0], b: up([D])[0] },
    lab(A, D, cen, "a"), lab(D, C, cen, "b"),
    // Maßlinien außen: die beiden Abschnitte der Symmetrieachse unten, die ganze Diagonale f rechts
    ...measureLine([0, -f / 2 * s - 1.2], [e1 * s, -f / 2 * s - 1.2], [0, -0.7], u(e1, unit)),
    ...measureLine([e1 * s, -f / 2 * s - 1.2], [(e1 + e2) * s, -f / 2 * s - 1.2], [0, -0.7], u(e2, unit)),
    { k: "segment", from: up([A])[0], to: up([[0, -f / 2 * s - 1.5]])[0], color: "muted", dashed: true },
    { k: "segment", from: up([B])[0], to: up([[e1 * s, -f / 2 * s - 1.5]])[0], color: "muted", dashed: true },
    { k: "segment", from: up([C])[0], to: up([[(e1 + e2) * s, -f / 2 * s - 1.5]])[0], color: "muted", dashed: true },
    ...measureLine([(e1 + e2) * s + 1.2, -f / 2 * s], [(e1 + e2) * s + 1.2, f / 2 * s], [0.5 + (`f = ${u(f, unit)}`).length * 0.25, 0], `f = ${u(f, unit)}`),
    { k: "segment", from: up([B])[0], to: up([[(e1 + e2) * s + 1.5, B[1]]])[0], color: "muted", dashed: true },
    { k: "segment", from: up([D])[0], to: up([[(e1 + e2) * s + 1.5, D[1]]])[0], color: "muted", dashed: true },
    ...names2([A, C, D], ["A", "C", "D"], M),
    // B links unten neben die Ecke (darunter läuft die Hilfslinie zur Maßlinie)
    { k: "text", at: rp([up([B])[0][0] - 0.8, up([B])[0][1] + 0.45]), text: "B" },
  ], { keepLabels: true });
  return {
    steps: [{
      ...st(
      `Berechne die Seiten a und b des Drachenvierecks und seinen Umfang. Runde jeweils ${roundWord(digits)}.`,
      [fig, { t: "table", rows: [
        [["a"], [rd(sa, digits, unit, [mk(Math.sqrt(e1 * e1 + f * f), `Du hast mit der ganzen Diagonale f gerechnet – die Kathete im Teildreieck ist nur f : 2.`)])]],
        [["b"], [rd(sb, digits, unit, [mk(Math.sqrt(e2 * e2 + f * f), `Du hast mit der ganzen Diagonale f gerechnet – die Kathete im Teildreieck ist nur f : 2.`)])]],
        [["Umfang u"], [rd(U, digits, unit, [mk(sa + sb, "Das Drachenviereck hat vier Seiten: je zwei sind gleich lang."), mk(sa * 2 + sb, "Das Drachenviereck hat zwei Seiten a und zwei Seiten b."), mk(sa + 2 * sb, "Das Drachenviereck hat zwei Seiten a und zwei Seiten b.")])]],
      ] }],
      `Die Abschnitte auf der Symmetrieachse sind ${u(e1, unit)} und ${u(e2, unit)}. Welche Katheten hat das Teildreieck für die Seite a?`,
      `f : 2 = ${u(clean(f / 2), unit)}; a = √(${sqL(e1, unit)} + ${sqL(clean(f / 2), unit)}) ≈ ${fr(sa, digits)} ${unit}; b = √(${sqL(e2, unit)} + ${sqL(clean(f / 2), unit)}) ≈ ${fr(sb, digits)} ${unit}; u = 2a + 2b ≈ 2 · ${fr(sa, digits)} ${unit} + 2 · ${fr(sb, digits)} ${unit} ≈ ${fr(U, digits)} ${unit}`,
      [
        W("Halbe Diagonale", "Die Symmetrieachse halbiert f.", [`f : 2 = ${fmt(clean(f / 2))} ${unit}`]),
        W("Seite a", "Teildreieck links.", [`a = √(${sqL(e1, unit)} + ${sqL(clean(f / 2), unit)}) ≈ ${fr(sa, digits)} ${unit}`]),
        W("Seite b", "Teildreieck rechts.", [`b = √(${sqL(e2, unit)} + ${sqL(clean(f / 2), unit)}) ≈ ${fr(sb, digits)} ${unit}`]),
        W("Umfang", "Je zwei Seiten sind gleich lang.", [`u = 2a + 2b`, `u ≈ 2 · ${fr(sa, digits)} ${unit} + 2 · ${fr(sb, digits)} ${unit} ≈ ${fr(U, digits)} ${unit}`]),
      ],
      ),
      hintRetry: `Die halbe Diagonale ist ${u(clean(f / 2), unit)}. Für a bildet sie mit ${u(e1, unit)} ein Teildreieck, für b mit ${u(e2, unit)}.`,
    }],
  };
}

// pyth-quader-diagonale -----------------------------------------------------------------------

/** plausible Maße je Kontext: Breite a, Tiefe b, Höhe c (ganze cm; Container in m) */
const BOX_CTX: { ctx: string; name: string; unit: string; a: number[]; b: number[]; c: number[] }[] = [
  { ctx: "karton", name: "Ein Umzugskarton", unit: "cm", a: [40, 60], b: [30, 40], c: [30, 40] },
  { ctx: "aquarium", name: "Ein Aquarium", unit: "cm", a: [50, 100], b: [30, 40], c: [30, 50] },
  { ctx: "schuhkarton", name: "Ein Schuhkarton", unit: "cm", a: [30, 36], b: [18, 22], c: [10, 13] },
  { ctx: "kiste", name: "Eine Holzkiste", unit: "cm", a: [40, 80], b: [30, 50], c: [25, 45] },
  { ctx: "container", name: "Der Innenraum eines Containers", unit: "m", a: [6, 12], b: [2.4, 2.4], c: [2.6, 2.6] },
  { ctx: "rein", name: "Ein Quader", unit: "cm", a: [10, 60], b: [8, 50], c: [8, 50] },
];
const inRange = (v: number, r: number[]) => v >= r[0] && v <= r[1];

/** Quader-Figur mit Kantenbeschriftung und Diagonalen */
type BoxCorner = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H";

function boxFig(a: number, b: number, c: number, labels: { a: string; b: string; c: string }, diags: { from: "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H"; to: "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H"; label: string; dashed?: boolean; color: "accent" | "coral" }[], names = false): Fig {
  // Skizze: flache bzw. schmale Körper (Container) nicht maßstäblich plattdrücken – Höhe mindestens 3, Tiefe mindestens
  // 3,5 Kästchen (höchstens 2,5-fach gegenüber der Breite gestreckt), sonst passt keine Beschriftung neben die Diagonalen
  const s = Math.min(8 / a, 6 / c, 8 / b);
  const sa = Math.max(s, Math.min(4 / a, 2.5 * s)), sb = Math.max(s, Math.min(3.5 / b, 2.5 * s)), sc = Math.max(s, Math.min(3 / c, 2.5 * s));
  // Tiefe im Bild höchstens 1,25-mal die Breite: sonst liegen B, D und H übereinander (Raumdiagonale senkrecht auf DH)
  const sb2 = Math.min(sb, (1.25 * a * sa) / b);
  // Flächendiagonale: von den zwei Diagonalen der Fläche und einigen gezeichneten Tiefen die Kombination nehmen, bei der
  // die Diagonalen am weitesten von allen übrigen Ecken entfernt sind (keine Diagonale durch eine verdeckte Ecke)
  const ALT: Record<string, [BoxCorner, BoxCorner]> = { EG: ["F", "H"], AF: ["E", "B"], EB: ["A", "F"], BG: ["C", "F"] };
  let best: { bx: ReturnType<typeof box>; diags: typeof diags; score: number } | null = null;
  for (const f of [1, 0.8, 1.25, 0.65, 1.5, 0.5, 0.4]) {
    const cand = box(a * sa, b * sb2 * f, c * sc);
    const Pc = (k: BoxCorner) => cand.s.P(cand.V[k]);
    const clearance = (fr0: BoxCorner, to: BoxCorner) => Math.min(...(Object.keys(cand.V) as BoxCorner[]).filter((k) => k !== fr0 && k !== to).map((k) => {
      const [px2, py2] = Pc(k), [ax, ay] = Pc(fr0), [bx2, by2] = Pc(to);
      const ex = bx2 - ax, ey = by2 - ay, L2 = ex * ex + ey * ey;
      const tt = Math.max(0, Math.min(1, ((px2 - ax) * ex + (py2 - ay) * ey) / L2));
      return Math.hypot(px2 - ax - tt * ex, py2 - ay - tt * ey);
    }));
    const ds = diags.map((dg) => {
      const alt = ALT[dg.from + dg.to];
      return alt && clearance(alt[0], alt[1]) > clearance(dg.from, dg.to) ? { ...dg, from: alt[0], to: alt[1] } : dg;
    });
    const score = Math.min(...ds.map((dg) => clearance(dg.from, dg.to))) - (f === 1 ? 0 : 0.15);
    if (!best || score > best.score + 1e-9) best = { bx: cand, diags: ds, score };
    if (score >= 1) break;
  }
  const bx = best!.bx;
  diags = best!.diags;
  const { V } = bx;
  const P = (k: keyof typeof V) => bx.s.P(V[k]);
  const items: FigureItem[] = [...bx.s.items];
  // Breite unten vorn, Tiefe unten rechts, Höhe an der linken vorderen Kante (waagerecht nach links versetzt)
  const hMid = mid(P("A"), P("E"));
  items.push(besideEdge(bx, "A", "B", labels.a), besideEdge(bx, "B", "C", labels.b),
    { k: "text", at: rp([hMid[0] - 0.7 - labels.c.length * 0.25, hMid[1]]), text: labels.c });
  for (const dg of diags) {
    const seg: FigureItem = { k: "segment", from: P(dg.from), to: P(dg.to), color: dg.color };
    if (dg.dashed) seg.dashed = true;
    items.push(seg);
  }
  if (names) for (const k of ["A", "B", "C", "D", "E", "F", "G", "H"] as const) items.push(placeNearPoint(items, P(k), bx.s.center, k));
  // Beschriftungen der Diagonalen erst jetzt: an einer Stelle ohne Kante (sonst liest man z. B. EF = e)
  for (const dg of diags) items.push(...placeDiagLabel(items, P(dg.from), P(dg.to), dg.label, dg.color));
  return fit(items, { keepLabels: true });
}

/** Text-Kasten (Kästchen) grob wie gerendert: Breite je Zeichen ≈ 0,2, Höhe ≈ 0,6, mit Sicherheitsrand */
const labelBox = (at: Pt, text: string) => ({ x0: at[0] - 0.2 * text.length - 0.15, x1: at[0] + 0.2 * text.length + 0.15, y0: at[1] - 0.33, y1: at[1] + 0.33 });

function segHitsBox([ax, ay]: Pt, [bx2, by2]: Pt, bb: { x0: number; x1: number; y0: number; y1: number }): boolean {
  let t0 = 0, t1 = 1;
  const dx = bx2 - ax, dy = by2 - ay;
  const pp = [-dx, dx, -dy, dy], qq = [ax - bb.x0, bb.x1 - ax, ay - bb.y0, bb.y1 - ay];
  for (let i = 0; i < 4; i++) {
    if (pp[i] === 0) { if (qq[i] < 0) return false; } else {
      const r = qq[i] / pp[i];
      if (pp[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
    }
  }
  return true;
}

/** freie Stelle für einen Eckennamen: zuerst nach außen (weg von `away`), sonst reihum */
function placeNearPoint(items: FigureItem[], p: Pt, away: Pt, text: string): FigureItem {
  const segs: [Pt, Pt][] = [];
  const boxes: ReturnType<typeof labelBox>[] = [];
  for (const it of items) {
    if (it.k === "segment") segs.push([it.from, it.to]);
    else if (it.k === "polygon") it.points.forEach((pt, i) => segs.push([pt, it.points[(i + 1) % it.points.length]]));
    else if (it.k === "text") boxes.push(labelBox(it.at, it.text));
  }
  const base = Math.atan2(p[1] - away[1], p[0] - away[0]);
  for (const r of [0.7, 0.9, 1.1]) for (const da of [0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180]) {
    const ang = base + (da * Math.PI) / 180;
    const at: Pt = rp([p[0] + Math.cos(ang) * r, p[1] + Math.sin(ang) * r]);
    const bb = labelBox(at, text);
    if (!segs.some(([u1, u2]) => segHitsBox(u1, u2, bb)) && !boxes.some((o) => bb.x0 < o.x1 && o.x0 < bb.x1 && bb.y0 < o.y1 && o.y0 < bb.y1)) return { k: "text", at, text };
  }
  return nameAt(p, away, text, 0.7);
}

/** freie Stelle für die Beschriftung einer Diagonale: entlang der Diagonale beidseits, sonst außen hinter dem Ende */
/** Beschriftung einer Diagonale; passt sie nirgends daneben, steht sie außen mit Bezugslinie in der Diagonalenfarbe */
function placeDiagLabel(items: FigureItem[], p: Pt, q: Pt, text: string, color?: DrawColor): FigureItem[] {
  const direct = tryPlaceDiag(items, p, q, text) ?? tryPlaceDiag(items, p, q, text, 0.3);
  if (direct) return [direct];
  const pts = items.flatMap((it) => (it.k === "segment" ? [it.from, it.to] : it.k === "polygon" ? it.points : []));
  const cx = pts.reduce((acc, pt) => acc + pt[0], 0) / (pts.length || 1), cy = pts.reduce((acc, pt) => acc + pt[1], 0) / (pts.length || 1);
  const m: Pt = mid(p, q);
  // senkrecht zur Diagonale nach außen (so läuft die Bezugslinie nicht an einer Kante entlang)
  const dl = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  let ux = -(q[1] - p[1]) / dl, uy = (q[0] - p[0]) / dl;
  if ((m[0] - cx) * ux + (m[1] - cy) * uy < 0) { ux = -ux; uy = -uy; }
  const maxX = Math.max(...pts.map((pt) => pt[0])), maxY = Math.max(...pts.map((pt) => pt[1])), minX = Math.min(...pts.map((pt) => pt[0])), minY = Math.min(...pts.map((pt) => pt[1]));
  // vom Diagonalenmittelpunkt nach außen, bis der Punkt außerhalb der Zeichnung liegt
  let t = 0.5;
  while (t < 20) {
    const at: Pt = [m[0] + ux * t, m[1] + uy * t];
    if (at[0] < minX - 0.6 || at[0] > maxX + 0.6 || at[1] < minY - 0.6 || at[1] > maxY + 0.6) break;
    t += 0.25;
  }
  const at: Pt = rp([m[0] + ux * (t + 0.3), m[1] + uy * (t + 0.3)]);
  const lead: FigureItem = { k: "segment", from: rp([m[0] + ux * 0.25, m[1] + uy * 0.25]), to: rp([m[0] + ux * (t - 0.1), m[1] + uy * (t - 0.1)]) };
  if (color) lead.color = color;
  return [lead, { k: "text", at, text }];
}

function tryPlaceDiag(items: FigureItem[], p: Pt, q: Pt, text: string, minOther = 0.45): FigureItem | null {
  const segs: [Pt, Pt][] = [];
  const boxes: ReturnType<typeof labelBox>[] = [];
  for (const it of items) {
    if (it.k === "segment") segs.push([it.from, it.to]);
    else if (it.k === "polygon") it.points.forEach((pt, i) => segs.push([pt, it.points[(i + 1) % it.points.length]]));
    else if (it.k === "text") boxes.push(labelBox(it.at, it.text));
  }
  const dSeg = ([px, py]: Pt, [ax, ay]: Pt, [bx2, by2]: Pt) => {
    const ex = bx2 - ax, ey = by2 - ay, L2 = ex * ex + ey * ey;
    const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey) / L2)) : 0;
    return Math.hypot(px - ax - t * ex, py - ay - t * ey);
  };
  const same = (u1: Pt, u2: Pt) => (u1[0] === p[0] && u1[1] === p[1] && u2[0] === q[0] && u2[1] === q[1]) || (u1[0] === q[0] && u1[1] === q[1] && u2[0] === p[0] && u2[1] === p[1]);
  const free = (at: Pt) => {
    const bb = labelBox(at, text);
    if (segs.some(([u1, u2]) => segHitsBox(u1, u2, bb))) return false;
    if (boxes.some((o) => bb.x0 < o.x1 && o.x0 < bb.x1 && bb.y0 < o.y1 && o.y0 < bb.y1)) return false;
    // die eigene Diagonale muss die nächstgelegene Linie sein (sonst liest man z. B. DC = e)
    const own = dSeg(at, p, q);
    const other = Math.min(...segs.filter(([u1, u2]) => !same(u1, u2)).map(([u1, u2]) => dSeg(at, u1, u2)));
    return own < other - 0.05 && other >= minOther;
  };
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l, ny = dx / l;
  for (const off of [0.45, 0.6, 0.8, 1, 1.2]) for (const f of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.2, 0.8, 0.15, 0.85]) for (const sd of [1, -1]) {
    const at: Pt = rp([p[0] + dx * f + nx * off * sd, p[1] + dy * f + ny * off * sd]);
    if (free(at)) return { k: "text", at, text };
  }
  // Notlösung (sehr schmale Fläche): Beschriftung außen, mit kurzer Bezugslinie in der Farbe der Diagonale
  return null;
}

function besideEdge(bx: ReturnType<typeof box>, p: keyof ReturnType<typeof box>["V"], q: keyof ReturnType<typeof box>["V"], label: string): FigureItem {
  const P = bx.s.P(bx.V[p]), Q = bx.s.P(bx.V[q]);
  const mm = mid(P, Q);
  const dx = mm[0] - bx.s.center[0], dy = mm[1] - bx.s.center[1];
  const l = Math.hypot(dx, dy) || 1;
  const extra = Math.abs(dx / l) * label.length * 0.13;
  return { k: "text", at: rp([mm[0] + (dx / l) * (0.8 + extra), mm[1] + (dy / l) * 0.8]), text: label };
}

function quaderDiagonale(level: Level, rng: Rng): Draft {
  const cx = pick(rng, BOX_CTX);
  const unit = level === 3 ? pick(rng, ["cm", "dm", "mm"]) : cx.unit;
  if (level === 1) {
    const pickDims = () => {
      const cc = pick(rng, BOX_CTX.filter((bc) => bc.ctx !== "container"));
      const face = pick(rng, ["top", "front", "side"] as const);
      const [p, q] = pick(rng, triples(120, 5));
      const [x, y] = chance(rng, 0.5) ? [p, q] : [q, p];
      const rnd = (r: number[]) => randInt(rng, r[0], r[1]);
      const dims = face === "top" ? [x, y, rnd(cc.c)] : face === "front" ? [x, rnd(cc.b), y] : [rnd(cc.a), x, y];
      return { cc, face, dims };
    };
    const { cc, face, dims } = retry(pickDims, (v) => inRange(v.dims[0], v.cc.a) && inRange(v.dims[1], v.cc.b) && inRange(v.dims[2], v.cc.c), 2000);
    const [a, b, c] = dims;
    const cxName = cc.name;
    const unit = cc.unit;
    const diag = face === "top" ? { from: "E" as const, to: "G" as const } : face === "front" ? { from: "E" as const, to: "B" as const } : { from: "B" as const, to: "G" as const };
    const faceName = face === "top" ? "Deckfläche" : face === "front" ? "Vorderfläche" : "rechten Seitenfläche";
    const faceNom = face === "top" ? "Deckfläche" : face === "front" ? "Vorderfläche" : "rechte Seitenfläche";
    const [k1, k2] = face === "top" ? [a, b] : face === "front" ? [a, c] : [b, c];
    const e = Math.hypot(k1, k2);
    return {
      context: cc.ctx,
      steps: [{
        ...st(
        `${cxName} ist ${u(a, unit)} breit, ${u(b, unit)} tief und ${u(c, unit)} hoch. Berechne die Länge der Diagonale e der ${faceName}.`,
        [boxFig(a, b, c, { a: u(a, unit), b: u(b, unit), c: u(c, unit) }, [{ ...diag, label: "e", color: "accent" }]), text("(Skizze, nicht maßstäblich)"), text("e = ", nu(e, unit, [
          mk(k1 + k2, "Rechne mit den Quadraten der Kanten."),
          mk(e * e, "Das ist e². Zieh noch die Wurzel."),
          mk(Math.sqrt(a * a + b * b + c * c), "Das ist die Raumdiagonale. Gesucht ist die Diagonale einer Fläche."),
        ]))],
        `Die ${faceNom} ist ein Rechteck mit den Kanten ${u(k1, unit)} und ${u(k2, unit)}. Setze beide als Katheten in den Satz des Pythagoras ein.`,
        `e = √(${sqL(k1, unit)} + ${sqL(k2, unit)}) = √(${u(e * e, `${unit}²`)}) = ${u(e, unit)}`,
        [
          W("Fläche", `Die ${faceNom} ist ein Rechteck mit den Seiten ${u(k1, unit)} und ${u(k2, unit)}.`),
          W("Satz des Pythagoras", "", [`e² = ${sqL(k1, unit)} + ${sqL(k2, unit)} = ${sqA(k1, unit)} + ${sqA(k2, unit)} = ${u(e * e, `${unit}²`)}`, `e = √(${u(e * e, `${unit}²`)}) = ${u(e, unit)}`]),
        ],
        ),
        hintRetry: `${sqL(k1, unit)} = ${sqA(k1, unit)} und ${sqL(k2, unit)} = ${sqA(k2, unit)}. Addiere beide Quadrate.`,
      }],
    };
  }
  const digits = 1;
  if (level === 2) {
    const rnd = (r: number[]) => (r[0] === r[1] ? r[0] : randInt(rng, r[0], r[1]));
    // Container: echte Innenmaße gängiger Größen (m)
    const CONTAINERS = [[2.8, 2.35, 2.39], [5.9, 2.35, 2.39], [12.03, 2.35, 2.39], [12.03, 2.35, 2.69], [5.9, 2.35, 2.69], [4.5, 2.2, 2.2]];
    const [a, b, c] = retry(() => (cx.ctx === "container" ? pick(rng, CONTAINERS) : [rnd(cx.a), rnd(cx.b), rnd(cx.c)]), ([p, q, r]) => p !== q && !isSquare(Math.round((p * p + q * q + r * r) * 100)));
    const e2 = clean(a * a + b * b);
    const d = Math.sqrt(e2 + c * c);
    return {
      context: cx.ctx,
      steps: [{
        ...st(
        `${cx.name} ist ${u(a, unit)} ${cx.ctx === "container" ? "lang" : "breit"}, ${u(b, unit)} ${cx.ctx === "container" ? "breit" : "tief"} und ${u(c, unit)} hoch. Berechne erst ¤e^2¤ und dann die Raumdiagonale ¤d¤; runde ¤d¤ ${roundWord(digits)}.`,
        [boxFig(a, b, c, { a: u(a, unit), b: u(b, unit), c: u(c, unit) }, [{ from: "B", to: "D", label: "e", dashed: true, color: "accent" }, { from: "B", to: "H", label: "d", dashed: true, color: "coral" }], true),
          text("(Skizze, nicht maßstäblich)"),
          text("¤e^2 =¤ ", nu(e2, `${unit}²`, [mk(a + b, "Quadriere die Kanten, bevor du addierst."), mk(Math.sqrt(e2), "Gefragt ist e², nicht e."), mk(clean(e2 + c * c), "Das wäre d², das Quadrat der Raumdiagonale – für die Grundfläche brauchst du nur a und b."),
            ...(Number.isInteger(e2 * 10) ? [] : [mk(roundTo(e2, 1), "Rechne e² ohne zu runden."), mk(roundTo(e2, 2), "Rechne e² ohne zu runden.")])], { decimal: true })),
          text("d ≈ ", rd(d, digits, unit, [
            mk(Math.sqrt(e2), "Das ist e. Die Raumdiagonale ist länger: Rechne noch mit der Höhe."),
            mk(Math.sqrt(e2) + c, "Rechne mit den Quadraten: d² = e² + c²."),
            mk(e2 + c * c, "Das ist d². Zieh noch die Wurzel."),
          ]))],
        `Der Boden ist ${u(a, unit)} mal ${u(b, unit)} groß, der Körper ${u(c, unit)} hoch. Welche Diagonale berechnest du zuerst?`,
        `e² = ${sqL(a, unit)} + ${sqL(b, unit)} = ${u(e2, `${unit}²`)}; d = √(${u(e2, `${unit}²`)} + ${sqL(c, unit)}) = √(${u(clean(e2 + c * c), `${unit}²`)}) ≈ ${fr(d, digits)} ${unit}`,
        [
          W("Grundfläche", "e ist die Diagonale des Bodens.", [`e² = ${sqL(a, unit)} + ${sqL(b, unit)} = ${sqA(a, unit)} + ${sqA(b, unit)} = ${u(e2, `${unit}²`)}`]),
          W("Dreieck BDH", "Rechter Winkel bei D: Katheten e und c, Hypotenuse d.", [`d² = e² + c² = ${u(e2, `${unit}²`)} + ${sqA(c, unit)} = ${u(clean(e2 + c * c), `${unit}²`)}`, `d = √(${u(clean(e2 + c * c), `${unit}²`)}) ≈ ${fr(d, digits)} ${unit}`]),
        ],
        ),
        hintRetry: `${sqL(a, unit)} = ${sqA(a, unit)} und ${sqL(b, unit)} = ${sqA(b, unit)}. Addiere beide Quadrate zu e².`,
      }],
    };
  }
  if (chance(rng, 0.5)) {
    const a = randInt(rng, 2, 30);
    return {
      steps: [{
        ...st(
        `Ein Würfel hat die Kantenlänge ${u(a, unit)}. Berechne ¤d^2¤ und gib die Länge der Raumdiagonale ¤d¤ exakt an.`,
        [boxFig(1, 1, 1, { a: "a", b: "a", c: "a" }, [{ from: "B", to: "H", label: "d", dashed: true, color: "coral" }]),
          text("¤d^2 =¤ ", nu(3 * a * a, `${unit}²`, [mk(2 * a * a, "Das ist die Flächendiagonale zum Quadrat. Rechne noch mit der dritten Kante: d² = a² + a² + a²."), mk(a * a, "d² = a² + a² + a².")])),
          rootEq("d", 3 * a * a, unit)],
        `Der Würfel hat die Kante ${u(a, unit)}. Wie viele gleiche Quadrate kommen in d² zusammen?`,
        `d² = 3 · ${sqL(a, unit)} = ${u(3 * a * a, `${unit}²`)}, also d = ${a}√3 ${unit}`,
        [
          W("Zwei Schritte", "Flächendiagonale e² = a² + a², dann d² = e² + a².", [`d² = ${sqL(a, unit)} + ${sqL(a, unit)} + ${sqL(a, unit)} = 3 · ${sqA(a, unit)}`]),
          W("Wurzel", "", [`d = √(${a * a} · 3 ${unit}²) = ${a}√3 ${unit}`]),
        ],
        ),
        hintRetry: `${sqL(a, unit)} = ${sqA(a, unit)}. Diese Fläche zählt dreimal.`,
      }],
    };
  }
  const d = randInt(rng, 10, 90);
  const a = d / Math.sqrt(3);
  return {
    steps: [{
      ...st(
      `Die Raumdiagonale eines Würfels ist ${u(d, unit)} lang. Berechne die Kantenlänge a und runde ${roundWord(digits)}.`,
      [boxFig(1, 1, 1, { a: "a", b: "a", c: "a" }, [{ from: "B", to: "H", label: "d", dashed: true, color: "coral" }]), text("a ≈ ", rd(a, digits, unit, [
        mk(d / 3, "Die Raumdiagonale ist a · √3, nicht 3a."),
        mk(d / Math.SQRT2, "d = a · √2 gilt für die Flächendiagonale. Die Raumdiagonale ist a · √3."),
        mk(d * Math.sqrt(3), "Du hast mit √3 multipliziert. Hier musst du durch √3 teilen."),
      ]))],
      `Die Raumdiagonale ist ${u(d, unit)} lang, im Würfel gilt d = a · √3. Was rechnest du, um a zu erhalten?`,
      `a = d : √3 = ${u(d, unit)} : √3 ≈ ${fr(a, digits)} ${unit}`,
      [
        W("Formel", "d² = 3a², also d = a · √3.", ["a = d : √3"]),
        W("Rechnen", "", [`a = ${u(d, unit)} : √3 ≈ ${fr(a, digits)} ${unit}`]),
      ],
      ),
      hintRetry: `Im Würfel gilt d² = 3a², also ${sqA(d, unit)} = 3a². Was folgt für a²?`,
    }],
  };
}

// pyth-sachaufgabe ----------------------------------------------------------------------------

interface Sit {
  ctx: string;
  intro: string;
  /** Katheten (x waagerecht, y senkrecht) und Hypotenuse; gesucht: "x" | "y" | "h" */
  x: number; y: number; hyp: number;
  seek: "x" | "y" | "h";
  unit: string;
  digits: number;
  labels: { x: string; y: string; h: string };
  question: string;
}

function situation(rng: Rng): Sit {
  const kind = randInt(rng, 0, 7);
  const r1 = (lo: number, hi: number) => dec(rng, lo, hi, 1);
  switch (kind) {
    case 0: {
      const L = r1(3, 8), x = r1(0.8, L * 0.35);
      return { ctx: "leiter", intro: `Eine ${u(L, "m")} lange Leiter lehnt an einer Hauswand. Ihr Fuß steht ${u(x, "m")} von der Wand entfernt.`, x, y: Math.sqrt(L * L - x * x), hyp: L, seek: "y", unit: "m", digits: 2, labels: { x: "Abstand", y: "Höhe", h: "Leiter" }, question: "In welcher Höhe berührt die Leiter die Wand?" };
    }
    case 1: {
      const y = r1(0.3, 0.9), x = r1(4, 12);
      return { ctx: "rampe", intro: `Eine Rampe überwindet ${u(y, "m")} Höhe auf ${u(x, "m")} waagerechter Strecke.`, x, y, hyp: Math.hypot(x, y), seek: "h", unit: "m", digits: 2, labels: { x: "waagerecht", y: "Höhe", h: "Rampe" }, question: "Wie lang ist die Rampe?" };
    }
    case 2: {
      const w = r1(7, 12), y = r1(2.5, 5);
      return { ctx: "dach", intro: `Ein Haus mit Satteldach ist ${u(w, "m")} breit, der Dachfirst liegt ${u(y, "m")} über dem Dachboden.`, x: clean(w / 2), y, hyp: Math.hypot(w / 2, y), seek: "h", unit: "m", digits: 2, labels: { x: "halbe Breite", y: "Firsthöhe", h: "Sparren" }, question: "Wie lang ist ein Dachsparren (ohne Überstand)?" };
    }
    case 3: {
      const L = randInt(rng, 25, 50), x = randInt(rng, 15, Math.round(L * 0.7));
      return { ctx: "drachen", intro: `Die Schnur eines Drachens ist ${u(L, "m")} lang und straff gespannt. Waagerecht gemessen ist der Drachen ${u(x, "m")} vom Kind entfernt.`, x, y: Math.sqrt(L * L - x * x), hyp: L, seek: "y", unit: "m", digits: 1, labels: { x: "Abstand", y: "Höhe", h: "Schnur" }, question: "Wie hoch fliegt der Drachen (von der Hand aus gemessen)?" };
    }
    case 4: {
      const x = randInt(rng, 60, 110), y = randInt(rng, 40, 70);
      return { ctx: "sportplatz", intro: `Ein rechteckiger Sportplatz ist ${u(x, "m")} lang und ${u(y, "m")} breit. Ein Kind läuft quer über den Platz von einer Ecke zur gegenüberliegenden.`, x, y, hyp: Math.hypot(x, y), seek: "h", unit: "m", digits: 1, labels: { x: "Länge", y: "Breite", h: "Weg" }, question: "Wie lang ist dieser Weg?" };
    }
    case 5: {
      const hgt = randInt(rng, 6, 15), x = randInt(rng, 3, 8);
      return { ctx: "mast", intro: `Ein ${u(hgt, "m")} hoher Fahnenmast wird mit einem Seil von der Spitze zum Boden abgespannt. Das Seil ist ${u(x, "m")} vom Fuß des Masts im Boden verankert.`, x, y: hgt, hyp: Math.hypot(x, hgt), seek: "h", unit: "m", digits: 2, labels: { x: "Abstand", y: "Mast", h: "Seil" }, question: "Wie lang ist das Seil?" };
    }
    case 6: {
      const t = randInt(rng, 55, 70), H = randInt(rng, 200, 225);
      return { ctx: "schrank", intro: `Ein Schrank liegt auf dem Rücken und soll aufgestellt werden. Er ist ${u(H, "cm")} hoch und ${u(t, "cm")} tief.`, x: t, y: H, hyp: Math.hypot(t, H), seek: "h", unit: "cm", digits: 0, labels: { x: "Tiefe", y: "Höhe", h: "Diagonale" }, question: "Wie lang ist die Diagonale der Seitenwand, die beim Aufrichten unter die Decke passen muss?" };
    }
    default: {
      const L = randInt(rng, 15, 30), y = dec(rng, 1.5, 4, 1);
      return { ctx: "seilbahn", intro: `Eine Seilrutsche auf dem Spielplatz ist ${u(L, "m")} lang. Der Start liegt ${u(y, "m")} höher als das Ende.`, x: Math.sqrt(L * L - y * y), y, hyp: L, seek: "x", unit: "m", digits: 1, labels: { x: "waagerecht", y: "Höhe", h: "Seil" }, question: "Wie weit liegen Start und Ende waagerecht auseinander?" };
    }
  }
}

function sitFig(sit: Sit, swap: "none" | "hyp" | "angle" = "none"): Fig {
  const val = (k: "x" | "y" | "h") => (sit.seek === k ? `${sit.labels[k]}: ?` : `${sit.labels[k]}: ${u(k === "x" ? sit.x : k === "y" ? sit.y : sit.hyp, sit.unit)}`);
  // rightTriangle: a = senkrechte Kathete (BC), b = waagerechte Kathete (AC), c = Hypotenuse
  let sides = { a: val("y"), b: val("x"), c: val("h") };
  if (swap === "hyp") sides = { a: val("h"), b: val("x"), c: val("y") };
  if (swap === "angle") sides = { a: val("y"), b: val("h"), c: val("x") };
  // Planfigur, nicht maßstäblich: sehr flache Dreiecke etwas aufrichten, damit die Beschriftungen Platz haben
  const [fy, fx] = [Math.max(sit.y, 0.4 * sit.x), Math.max(sit.x, 0.4 * sit.y)];
  const fig = rtFig(fy, fx, { sides, mirror: true }, 7);
  fig.items = fig.items.filter((it) => !(it.k === "text" && ["A", "B", "C"].includes(it.text)));
  return fig;
}

function sachaufgabe(level: Level, rng: Rng): Draft {
  if (level === 3) return chance(rng, 0.6) ? sachGleichung(rng) : sachZoll(rng);
  const sit = retry(() => situation(rng), (sv) => Number.isFinite(sv.x) && Number.isFinite(sv.y) && sv.x > 0 && sv.y > 0 && Math.min(sv.x, sv.y) / Math.max(sv.x, sv.y) > 0.04);
  const sought = sit.seek === "x" ? sit.x : sit.seek === "y" ? sit.y : sit.hyp;
  const [k1, k2] = sit.seek === "h" ? [sit.x, sit.y] : sit.seek === "x" ? [sit.hyp, sit.y] : [sit.hyp, sit.x];
  const mistakes = sit.seek === "h"
    ? [mk(sit.x + sit.y, "Rechne mit den Quadraten der Katheten."), mk(Math.sqrt(Math.abs(sit.x ** 2 - sit.y ** 2)), "Gesucht ist die längste Seite – addiere die Quadrate.")]
    : [mk(Math.sqrt(k1 * k1 + k2 * k2), "Die gesuchte Strecke ist eine Kathete – subtrahiere die Quadrate."), mk(k1 - k2, "Rechne mit den Quadraten, nicht mit den Längen.")];
  const calc = sit.seek === "h" ? `√(${sqL(clean(sit.x), sit.unit)} + ${sqL(clean(sit.y), sit.unit)})` : `√(${sqL(clean(k1), sit.unit)} − ${sqL(clean(k2), sit.unit)})`;
  const pythEq = sit.seek === "h"
    ? `${sit.labels.x}² + ${sit.labels.y}² = ${sit.labels.h}²`
    : `${sit.labels.h}² − ${sit.seek === "x" ? sit.labels.y : sit.labels.x}² = ${sit.labels[sit.seek]}²`;
  const squarePairs = sit.seek === "h"
    ? `${sqL(clean(sit.x), sit.unit)} = ${sqA(clean(sit.x), sit.unit)} und ${sqL(clean(sit.y), sit.unit)} = ${sqA(clean(sit.y), sit.unit)}.`
    : `${sqL(clean(k1), sit.unit)} = ${sqA(clean(k1), sit.unit)} und ${sqL(clean(k2), sit.unit)} = ${sqA(clean(k2), sit.unit)}.`;
  const hintRetry = level === 2
    ? `${squarePairs} Was ergibt ${sit.seek === "h" ? "die Summe" : "die Differenz"}?`
    : `${squarePairs} ${sit.seek === "h" ? "Addiere beide Quadrate." : "Ziehe das kleinere Quadrat vom größeren ab."}`;
  const solve = {
    ...st(
    `${sit.question} Runde ${roundWord(sit.digits)}.`,
    [sitFig(sit), text("Ergebnis: ", rd(sought, sit.digits, sit.unit, mistakes))],
    sit.seek === "h"
      ? `Welche zwei Strecken stehen hier senkrecht aufeinander? Wo verläuft die mit „${sit.labels.h}“ bezeichnete Strecke?`
      : `Gesucht ist die mit „${sit.labels[sit.seek]}“ bezeichnete Strecke. Welche Strecke ist hier die Hypotenuse?`,
    `${calc} ≈ ${fr(sought, sit.digits)} ${sit.unit}`,
    [
      W("Planfigur", `Rechter Winkel zwischen ${sit.labels.x} und ${sit.labels.y}. Hypotenuse: ${sit.labels.h}.`, [pythEq]),
      W("Rechnen", "", [`${calc} ≈ ${fr(sought, sit.digits)} ${sit.unit}`]),
    ],
    ),
    hintRetry,
  };
  if (level === 1) return { context: sit.ctx, intro: [text(sit.intro)], steps: [solve] };
  const opts = shuffle(rng, ["A", "B", "C"]);
  const figs: Record<string, Fig> = { [opts[0]]: sitFig(sit), [opts[1]]: sitFig(sit, "hyp"), [opts[2]]: sitFig(sit, "angle") };
  const order = ["A", "B", "C"];
  const choose = st(
    "Welche Planfigur passt zur Situation?",
    [{
      t: "choice", options: order, answer: [order.indexOf(opts[0])], cards: order.map((o) => figs[o]),
      mistakes: [
        { option: order.indexOf(opts[1]), message: `Der rechte Winkel liegt zwischen ${sit.labels.x} und ${sit.labels.y} – gegenüber liegt ${sit.labels.h}.` },
        { option: order.indexOf(opts[2]), message: `Der rechte Winkel liegt zwischen ${sit.labels.x} und ${sit.labels.y} – gegenüber liegt ${sit.labels.h}.` },
      ],
    }],
    `${sit.labels.x} und ${sit.labels.y} stehen senkrecht aufeinander. An welcher Stelle der Situation ist das?`,
    `Der rechte Winkel liegt zwischen ${sit.labels.x} und ${sit.labels.y}; ${sit.labels.h} ist die Hypotenuse.`,
    [
      W("Rechten Winkel finden", `Waagerecht und senkrecht stehen aufeinander. Hier sind das „${sit.labels.x}“ (waagerecht) und „${sit.labels.y}“ (senkrecht). Zwischen diesen beiden Strecken ist der rechte Winkel.`),
      W("Hypotenuse", `Die dritte Strecke „${sit.labels.h}“ liegt dem rechten Winkel gegenüber. Sie verbindet die beiden anderen Enden und ist die Hypotenuse. „${sit.labels.x}“ und „${sit.labels.y}“ sind die Katheten.`),
      W("Längen eintragen", `Die gesuchte Größe bekommt ein Fragezeichen, die gegebenen Längen stehen an ihren Seiten.`, (["x", "y", "h"] as const).map((k) => `${sit.labels[k]}: ${sit.seek === k ? "?" : u(k === "x" ? sit.x : k === "y" ? sit.y : sit.hyp, sit.unit)}`)),
      W("Ergebnis", `Die richtige Planfigur ist ${opts[0]}: Der rechte Winkel liegt zwischen „${sit.labels.x}“ und „${sit.labels.y}“, die Hypotenuse ist „${sit.labels.h}“.`),
    ],
  );
  return { context: sit.ctx, intro: [text(sit.intro)], steps: [choose, solve] };
}

/** Stufe 3: Gleichung mit Unbekannter (Schilfrohr, abgeknickter Baum) */
function sachGleichung(rng: Rng): Draft {
  if (chance(rng, 0.5)) {
    // Schilfrohr: x² + d² = (x + h)²
    const [h, d, x] = retry(() => {
      const hh = pick(rng, [10, 20, 25, 30, 40, 50]);
      const dd = randInt(rng, 3, 14) * 10;
      return [hh, dd, (dd * dd - hh * hh) / (2 * hh)];
    }, ([, , xx]) => Number.isInteger(xx) && xx >= 40 && xx <= 150, 1000);
    const place = pick(rng, ["In einem Teich", "Am Rand eines Sees", "In einem Gartenteich", "In einem Wassergraben"]);
    return {
      context: "schilf",
      intro: [text(`${place} wächst ein Schilfrohr senkrecht aus dem Wasser. Es ragt ${u(h, "cm")} über die Wasseroberfläche. Zieht man seine Spitze ${u(d, "cm")} zur Seite, berührt sie gerade die Wasseroberfläche.`)],
      steps: [
        {
          ...st(
          "Stelle mit der Wassertiefe x (in cm) eine Gleichung nach dem Satz des Pythagoras auf.",
          [text("Gleichung: ", { gap: "equation", answer: `x^2+${d}^2=(x+${h})^2`, vars: ["x"], form: "model", mistakes: [
            { equation: `x^2+${h}^2=(x+${d})^2`, message: `Zur Seite gezogen wird um ${u(d, "cm")}; die Länge des Rohrs ist x + ${h}.` },
            { equation: `x^2+${d}^2=x^2+${h}^2`, message: "(x + " + h + ")² ist nicht x² + " + h + "² – nutze die binomische Formel." },
          ] })],
          `Das Rohr ragt ${u(h, "cm")} über das Wasser, zur Seite gezogen wird es ${u(d, "cm")}. Wie lang ist das ganze Rohr in x ausgedrückt?`,
          `x² + ${d}² = (x + ${h})²`,
          [
            W("Rohrlänge", `Das Rohr ragt ${u(h, "cm")} aus dem Wasser. Die Wassertiefe ist unbekannt, ich nenne sie x. Das ganze Rohr ist also x + ${h} lang.`, [`Rohr: x + ${h}`]),
            W("Rechtwinkliges Dreieck", `Wird die Spitze ${u(d, "cm")} zur Seite gezogen, bis sie die Wasseroberfläche berührt, entsteht ein rechtwinkliges Dreieck. Katheten: die Wassertiefe x und die Strecke ${u(d, "cm")} an der Oberfläche. Hypotenuse: das ganze Rohr, x + ${h}.`),
            W("Satz des Pythagoras", "Kathete² + Kathete² = Hypotenuse²", [`x² + ${d}² = (x + ${h})²`]),
          ],
          ),
          hintRetry: `Das ganze Rohr ist x + ${u(h, "cm")} lang. Senkrecht steht x, waagerecht die Strecke ${u(d, "cm")} an der Oberfläche.`,
        },
        {
          ...st(
          "Löse die Gleichung: Wie tief ist das Wasser?",
          [text("x = ", nu(x, "cm", [mk(x + h, `Das ist die Länge des Rohrs. Gesucht ist die Wassertiefe.`), mk(d - h, "Rechne mit den Quadraten – mit der binomischen Formel.")]))],
          `Links steht x², rechts (x + ${h})². Wie lautet die rechte Seite ausmultipliziert?`,
          `x² + ${d * d} = x² + ${2 * h}x + ${h * h} → ${d * d - h * h} = ${2 * h}x → x = ${x}`,
          [
            W("Ausmultiplizieren", "", [`x² + ${d * d} = x² + ${2 * h}x + ${h * h}`]),
            W("x² fällt weg", "", [`${d * d - h * h} = ${2 * h}x`, `x = ${x}`]),
          ],
          ),
          hintRetry: `(x + ${h})² = x² + ${2 * h}x + ${h * h}. Danach fällt x² auf beiden Seiten weg.`,
        },
      ],
    };
  }
  // abgeknickter Baum: x² + d² = (H − x)²
  const [H, d, x] = retry(() => {
    const HH = randInt(rng, 8, 24);
    const dd = randInt(rng, 3, HH - 2);
    return [HH, dd, (HH * HH - dd * dd) / (2 * HH)];
  }, ([HH, , xx]) => xx >= 1.5 && xx <= HH - 2 && Math.abs(Math.round(xx * 10) - xx * 10) < 1e-9, 1000);
  return {
    context: "baum",
    intro: [text(`Ein ${u(H, "m")} hoher Baum ist bei einem Sturm abgeknickt. Die Spitze berührt ${u(d, "m")} vom Stamm entfernt den Boden, der Stamm steht noch senkrecht.`)],
    steps: [
      {
        ...st(
        "Stelle mit der Höhe x (in m) der Knickstelle eine Gleichung nach dem Satz des Pythagoras auf.",
        [text("Gleichung: ", { gap: "equation", answer: `x^2+${d}^2=(${H}-x)^2`, vars: ["x"], form: "model", mistakes: [
          { equation: `x^2+(${H}-x)^2=${d}^2`, message: "Der abgeknickte Teil ist die Hypotenuse – er liegt dem rechten Winkel am Stamm gegenüber." },
          { equation: `x^2+${d}^2=${H}^2`, message: `Der abgeknickte Teil ist nicht ${u(H, "m")} lang, sondern ${H} − x.` },
        ] })],
        `Der Baum ist ${u(H, "m")} hoch, die Knickstelle liegt in der Höhe x. Wie lang ist der abgeknickte Teil?`,
        `x² + ${d}² = (${H} − x)²`,
        [
          W("Längen", `Der Baum ist ${u(H, "m")} hoch und in der Höhe x abgeknickt. Der Stammrest ist x hoch, der abgeknickte Teil ist ${H} − x lang.`, [`Stammrest: x`, `abgeknickter Teil: ${H} − x`]),
          W("Rechtwinkliges Dreieck", `Der Stammrest steht senkrecht auf dem Boden, die Spitze liegt ${u(d, "m")} vom Stamm entfernt. Katheten: x und ${u(d, "m")} am Boden. Hypotenuse: der abgeknickte Teil, ${H} − x.`),
          W("Satz des Pythagoras", "Kathete² + Kathete² = Hypotenuse²", [`x² + ${d}² = (${H} − x)²`]),
        ],
        ),
        hintRetry: `Der abgeknickte Teil ist ${H} − x Meter lang. Am Stamm steht x senkrecht, am Boden die Strecke ${u(d, "m")} waagerecht.`,
      },
      {
        ...st(
        "Löse die Gleichung: In welcher Höhe ist der Baum abgeknickt?",
        [text("x = ", nu(x, "m", [mk(clean(H - x), "Das ist die Länge des abgeknickten Teils."), mk(clean(H / 2), "Rechne mit der Gleichung, nicht mit der halben Höhe.")], { decimal: true }))],
        `Auf der rechten Seite steht (${H} − x)². Wie lautet das ausmultipliziert?`,
        `x² + ${d * d} = ${H * H} − ${2 * H}x + x² → ${2 * H}x = ${H * H - d * d} → x = ${fmt(x)}`,
        [
          W("Ausmultiplizieren", "", [`x² + ${d * d} = ${H * H} − ${2 * H}x + x²`]),
          W("x² fällt weg", "", [`${2 * H}x = ${H * H - d * d}`, `x = ${fmt(x)}`]),
        ],
        ),
        hintRetry: `(${H} − x)² = ${H * H} − ${2 * H}x + x². Danach fällt x² auf beiden Seiten weg.`,
      },
    ],
  };
}

/** Stufe 3: Bildschirmdiagonale in Zoll */
function sachZoll(rng: Rng): Draft {
  const dev = pick(rng, [
    { ctx: "laptop", name: "Der Bildschirm eines Laptops", w: [28, 36], formats: [[16, 9], [16, 10], [3, 2]] },
    { ctx: "tablet", name: "Das Display eines Tablets", w: [20, 27], formats: [[4, 3], [16, 10], [3, 2]] },
    { ctx: "monitor", name: "Ein Computermonitor", w: [50, 70], formats: [[16, 9], [16, 10]] },
    { ctx: "fernseher", name: "Ein Fernseher", w: [95, 145], formats: [[16, 9]] },
  ]);
  // Höhe aus einem echten Seitenverhältnis, auf mm gerundet
  const [fw, fh] = pick(rng, dev.formats);
  const w = dec(rng, dev.w[0], dev.w[1], 1);
  const h = Math.round((w * fh / fw) * 10) / 10;
  const dcm = Math.hypot(w, h);
  const z = dcm / 2.54;
  return {
    context: dev.ctx,
    steps: [{
      ...st(
      `${dev.name} ist ${u(w, "cm")} breit und ${u(h, "cm")} hoch. Berechne die Bildschirmdiagonale in Zoll (1 Zoll = 2,54 cm) und runde ${roundWord(1)}.`,
      [rectFig(w, h, u(w, "cm"), u(h, "cm"), "d"), text("d ≈ ", rd(z, 1, "Zoll", [
        mk(dcm, "Das ist die Diagonale in cm. Rechne noch in Zoll um."),
        mk(dcm * 2.54, "Beim Umrechnen in Zoll teilst du durch 2,54."),
        mk((w + h) / 2.54, "Rechne die Diagonale mit dem Satz des Pythagoras, nicht als Summe."),
      ]))],
      `Der Bildschirm ist ${u(w, "cm")} breit und ${u(h, "cm")} hoch. Welche Diagonale ergibt sich in cm?`,
      `d = √(${sqL(w, "cm")} + ${sqL(h, "cm")}) ≈ ${fr(dcm, 2)} cm; ${fr(dcm, 2)} cm : (2,54 cm/Zoll) ≈ ${fr(z, 1)} Zoll`,
      [
        W("Diagonale in cm", "", [`d = √(${sqL(w, "cm")} + ${sqL(h, "cm")}) ≈ ${fr(dcm, 2)} cm`]),
        W("In Zoll", "", [`${fr(dcm, 2)} cm : (2,54 cm/Zoll) ≈ ${fr(z, 1)} Zoll`]),
      ],
      ),
      hintRetry: `${sqL(w, "cm")} = ${sqA(w, "cm")} und ${sqL(h, "cm")} = ${sqA(h, "cm")}. Addiere beide Quadrate.`,
    }],
  };
}

// ===========================================================================
// 2.3 Umkehrung des Satzes des Pythagoras

// pyth-umkehr-pruefen -------------------------------------------------------------------------

const RIGHT_SEL = (right: boolean): SelectGap => ({
  gap: "select", options: ["rechtwinklig", "nicht rechtwinklig"], answer: right ? 0 : 1,
  mistakes: [right
    ? { option: 1, message: "Die Summe der beiden kleineren Quadrate ist genau so groß wie das größte Quadrat." }
    : { option: 0, message: "Die Summe der beiden kleineren Quadrate ist nicht genau so groß wie das größte Quadrat." }],
});

/** Seiten eines (fast) rechtwinkligen Dreiecks: Tripel, bei „nicht“ die längste Seite um ±1 bzw. ±2 verändert */
function nearTriple(rng: Rng, maxC: number, right: boolean): [number, number, number] {
  const [a, b, c] = pick(rng, triples(maxC));
  if (right) return [a, b, c];
  const cc = retry(() => c + pick(rng, [-2, -1, 1, 2]), (v) => v > b && v < a + b);
  return [a, b, cc];
}

function umkehrPruefen(level: Level, rng: Rng): Draft {
  const right = chance(rng, 0.5);
  if (level === 1) {
    const unit = pick(rng, UNITS);
    const [a, b, c] = nearTriple(rng, 41, right);
    return {
      steps: [st(
        `Ein Dreieck hat die Seiten a = ${u(a, unit)}, b = ${u(b, unit)} und c = ${u(c, unit)}. Prüfe mit der Umkehrung des Satzes des Pythagoras, ob es rechtwinklig ist.`,
        [
          { t: "table", head: [["¤a^2¤"], ["¤b^2¤"], ["¤a^2 + b^2¤"], ["¤c^2¤"]], rows: [[
            [nu(a * a, "", [mk(2 * a, "Quadrieren heißt: mal sich selbst, nicht mal 2.")])],
            [nu(b * b, "", [mk(2 * b, "Quadrieren heißt: mal sich selbst, nicht mal 2.")])],
            [nu(a * a + b * b, "", [mk((a + b) ** 2, "Addiere die beiden Quadrate, nicht erst die Seiten.")])],
            [nu(c * c, "", [mk(2 * c, "Quadrieren heißt: mal sich selbst, nicht mal 2.")])],
          ]] },
          text("Das Dreieck ist ", RIGHT_SEL(right), "."),
        ],
        `Die Seiten sind ${u(a, unit)}, ${u(b, unit)} und ${u(c, unit)}. Welche beiden Quadrate addierst du?`,
        `${sqA(a, unit)} + ${sqA(b, unit)} = ${u(a * a + b * b, `${unit}²`)}, c² = ${sqA(c, unit)}: ${right ? "gleich, also rechtwinklig (rechter Winkel gegenüber c)." : "verschieden, also nicht rechtwinklig."}`,
        [
          W("Quadrate", "", [`a² = ${sqL(a, unit)} = ${sqA(a, unit)}`, `b² = ${sqL(b, unit)} = ${sqA(b, unit)}`, `c² = ${sqL(c, unit)} = ${sqA(c, unit)}`]),
          W("Vergleich", right ? "Gilt a² + b² = c², ist das Dreieck rechtwinklig." : "Gilt a² + b² ≠ c², ist das Dreieck nicht rechtwinklig.", [`${u(a * a + b * b, `${unit}²`)} ${right ? "=" : "≠"} ${sqA(c, unit)}`]),
        ],
      )],
    };
  }
  if (level === 2) {
    const unit = pick(rng, UNITS);
    const sides = shuffle(rng, nearTriple(rng, 61, right));
    const names = ["a", "b", "c"];
    const iMax = sides.indexOf(Math.max(...sides));
    const others = sides.filter((_, i) => i !== iMax);
    const sum = others[0] ** 2 + others[1] ** 2;
    const wrongSum = sides[0] ** 2 + sides[1] ** 2;
    return {
      steps: [st(
        `Ein Dreieck hat die Seiten a = ${u(sides[0], unit)}, b = ${u(sides[1], unit)} und c = ${u(sides[2], unit)}. Prüfe, ob es rechtwinklig ist.`,
        [
          { t: "table", head: [["¤a^2¤"], ["¤b^2¤"], ["¤c^2¤"]], rows: [sides.map((s) => [nu(s * s, "", [mk(2 * s, "Quadrieren heißt: mal sich selbst, nicht mal 2.")])])] },
          text("Summe der Quadrate der beiden kürzeren Seiten: ", nu(sum, "", iMax !== 2 ? [mk(wrongSum, `Die längste Seite ist hier ${names[iMax]}. Addiere die Quadrate der beiden anderen.`)] : [])),
          text("Das Dreieck ist ", RIGHT_SEL(right), "."),
        ],
        `Die Seiten sind ${u(sides[0], unit)}, ${u(sides[1], unit)} und ${u(sides[2], unit)}. Welche ist die längste?`,
        `Längste Seite ${names[iMax]}: ${sqA(others[0], unit)} + ${sqA(others[1], unit)} = ${u(sum, `${unit}²`)}, ${names[iMax]}² = ${sqA(sides[iMax], unit)} – ${right ? "gleich, also rechtwinklig." : "verschieden, also nicht rechtwinklig."}`,
        [
          W("Längste Seite", `Die längste Seite ist ${names[iMax]} = ${u(sides[iMax], unit)}.`),
          W("Vergleich", "", [`${sqL(others[0], unit)} + ${sqL(others[1], unit)} = ${u(sum, `${unit}²`)}`, `${names[iMax]}² = ${sqL(sides[iMax], unit)} = ${sqA(sides[iMax], unit)}`, right ? "gleich → rechtwinklig" : "verschieden → nicht rechtwinklig"]),
        ],
      )],
    };
  }
  // Stufe 3: Dezimalzahlen, eine Seite in anderer Einheit, spitz / recht / stumpf
  const kind = pick(rng, ["spitz", "recht", "stumpf"] as const);
  // echtes, nicht fast entartetes Dreieck; Verschiebung höchstens 15 % der längsten Seite
  const sidesCm = retry(() => {
    const [p, q, r] = pick(rng, triples(30));
    const k = pick(rng, [0.5, 1.5, 2.5, 3.5, 4.5]);
    const shift = kind === "recht" ? 0 : (kind === "spitz" ? -1 : 1) * pick(rng, [0.5, 1, 1.5, 2]);
    return [clean(p * k), clean(q * k), clean(r * k + shift), Math.abs(shift) / (r * k)];
  }, ([x, y, z, rel]) => {
    const [s0, s1, s2] = [x, y, z].sort((m1, m2) => m1 - m2);
    return rel <= 0.15 && s0 >= 1.5 && s0 + s1 - s2 >= 0.3 * s0;
  }).slice(0, 3);
  const order = shuffle(rng, [0, 1, 2]);
  const shown = order.map((i) => sidesCm[i]);
  const inM = randInt(rng, 0, 2);
  const toM = shown[inM] >= 20;
  const txt = shown.map((v, i) => (i === inM ? (toM ? u(clean(v / 100), "m") : u(clean(v * 10), "mm")) : u(v, "cm")));
  const iMax = shown.indexOf(Math.max(...shown));
  const oth = shown.filter((_, i) => i !== iMax);
  const sum = clean(oth[0] ** 2 + oth[1] ** 2), big = clean(shown[iMax] ** 2);
  const raw = shown.map((v, i) => (i === inM ? (toM ? v / 100 : v * 10) : v));
  const wrongSum = clean(raw.filter((_, i) => i !== iMax).reduce((acc, v) => acc + v * v, 0));
  const realKind = Math.abs(sum - big) < 1e-9 ? "recht" : sum > big ? "spitz" : "stumpf";
  const sel3: SelectGap = {
    gap: "select", options: ["spitzwinklig", "rechtwinklig", "stumpfwinklig"], answer: ["spitz", "recht", "stumpf"].indexOf(realKind),
    mistakes: [
      ...(realKind === "spitz" ? [{ option: 2, message: "Ist die Summe größer als das größte Quadrat, ist der gegenüberliegende Winkel kleiner als 90°." }] : []),
      ...(realKind === "stumpf" ? [{ option: 0, message: "Ist die Summe kleiner als das größte Quadrat, ist der gegenüberliegende Winkel größer als 90°." }] : []),
      ...(realKind !== "recht" ? [{ option: 1, message: "Die Werte sind nicht genau gleich – das Dreieck ist nicht rechtwinklig." }] : [{ option: 0, message: "Die Werte sind genau gleich." }, { option: 2, message: "Die Werte sind genau gleich." }]),
    ],
  };
  return {
    steps: [{
      ...st(
      `Ein Dreieck hat die Seiten ${txt[0]}, ${txt[1]} und ${txt[2]}. Rechne in cm und entscheide, ob es spitz-, recht- oder stumpfwinklig ist. Gib die Quadrate in cm² an.`,
      [
        text("Summe der Quadrate der beiden kürzeren Seiten: ", nu(sum, "cm²", inM !== iMax ? [mk(wrongSum, "Rechne erst alle Seiten in cm um.")] : [])),
        text("Quadrat der längsten Seite: ", nu(big, "cm²", inM === iMax ? [mk(clean(raw[iMax] ** 2), "Rechne erst in cm um.")] : [])),
        text("Das Dreieck ist ", sel3, "."),
      ],
      `Die längste Seite ist ${u(shown[iMax], "cm")} lang. Vergleiche ihr Quadrat mit der Summe der beiden anderen.`,
      `${sqL(oth[0], "cm")} + ${sqL(oth[1], "cm")} = ${u(sum, "cm²")}; ${sqL(shown[iMax], "cm")} = ${u(big, "cm²")} → ${sum > big + 1e-9 ? "größer → spitzwinklig" : Math.abs(sum - big) < 1e-9 ? "gleich → rechtwinklig" : "kleiner → stumpfwinklig"}`,
      [
        W("Einheiten", "Alle Seiten in cm.", [shown.map((v) => u(v, "cm")).join(", ")]),
        W("Quadrate", "", [`${sqL(oth[0], "cm")} + ${sqL(oth[1], "cm")} = ${u(sum, "cm²")}`, `${sqL(shown[iMax], "cm")} = ${u(big, "cm²")}`]),
        W("Entscheiden", "Summe größer → spitzwinklig, gleich → rechtwinklig, kleiner → stumpfwinklig."),
      ],
      ),
      hintRetry: `Die Strecke ${txt[inM]} ist ${u(shown[inM], "cm")} lang. Schreibe auch die anderen beiden Längen in cm.`,
    }],
  };
}

// pyth-tripel ---------------------------------------------------------------------------------

function tripel(level: Level, rng: Rng): Draft {
  if (level === 1) {
    if (chance(rng, 0.3)) {
      const ks = sample(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 4);
      // 1 bis 3 richtige Tripel von 4
      const nOk = randInt(rng, 1, 3);
      const wrongKinds = shuffle(rng, [
        (k: number) => ({ t: [3 * k, 4 * k, 5 * k + pick(rng, [-1, 1, 2])], ok: false, msg: "Prüfe die größte Zahl: Das Tripel ist kein Vielfaches von (3, 4, 5)." }),
        (k: number) => ({ t: [3 * k + 1, 4 * k + 1, 5 * k + 1], ok: false, msg: "Zu jeder Zahl 1 addieren ist kein Vervielfachen." }),
        (k: number) => ({ t: [3 * k, 4 * k + pick(rng, [-2, 2]), 5 * k], ok: false, msg: "Prüfe die mittlere Zahl: Das Tripel ist kein Vielfaches von (3, 4, 5)." }),
      ]);
      const items: { t: number[]; ok: boolean; msg?: string }[] = ks.map((k, i) => (i < nOk ? { t: [3 * k, 4 * k, 5 * k], ok: true } : wrongKinds[(i - nOk) % 3](k)));
      return {
        steps: [st(
          "Wähle alle pythagoreischen Zahlentripel aus.",
          [multiWith(rng, items.map((it) => ({ option: `(${it.t.join(", ")})`, correct: it.ok, message: it.ok ? `Denke auch an (${it.t.join(", ")}) – auch das ist ein Vielfaches von (3, 4, 5).` : it.msg })))],
          `Teile bei jedem Tripel die erste Zahl durch 3, die zweite durch 4 und die dritte durch 5. Kommt dreimal dieselbe Zahl heraus?`,
          items.filter((it) => it.ok).map((it) => `(${it.t.join(", ")}) = ${it.t[0] / 3} · (3, 4, 5)`).join("; "),
          [
            W("Vielfache", "Jedes Vielfache von (3, 4, 5) ist wieder ein pythagoreisches Tripel."),
            W("Prüfen", "", items.map((it) => `${it.t[0]}² + ${it.t[1]}² = ${it.t[0] ** 2 + it.t[1] ** 2}, ${it.t[2]}² = ${it.t[2] ** 2} ${it.ok ? "✓" : "✗"}`)),
          ],
        )],
      };
    }
    const k = randInt(rng, 2, 20);
    const t = [3 * k, 4 * k, 5 * k];
    const miss = randInt(rng, 0, 2);
    const cells: Inline[] = ["("];
    t.forEach((v, i) => {
      cells.push(i === miss ? nu(v, "", [
        mk(v + 1, "Vervielfache (3, 4, 5) mit derselben Zahl."),
        mk(i === 2 ? t[0] + t[1] : t[2] - t[1 - i], "Addieren oder Subtrahieren der Zahlen reicht nicht – rechne mit dem Faktor."),
      ]) : String(v));
      if (i < 2) cells.push(", ");
    });
    cells.push(")");
    return {
      steps: [{
        ...st(
        "Ergänze zu einem Vielfachen des Tripels (3, 4, 5).",
        [text(...cells)],
        `Eine Zahl steht schon da: ${t[(miss + 1) % 3]}. Durch welche Zahl aus (3, 4, 5) teilst du sie?`,
        `Faktor ${k}: (${t.join(", ")}) = ${k} · (3, 4, 5)`,
        [
          W("Faktor", `Aus einer bekannten Zahl: ${t[(miss + 1) % 3]} : ${[3, 4, 5][(miss + 1) % 3]} = ${k}.`),
          W("Ergänzen", "", [`${[3, 4, 5][miss]} · ${k} = ${t[miss]}`]),
        ],
        ),
        hintRetry: `${t[(miss + 1) % 3]} : ${[3, 4, 5][(miss + 1) % 3]} = ${k}. Mit diesem Faktor rechnest du die fehlende Zahl aus.`,
      }],
    };
  }
  if (level === 2) {
    const base = pick(rng, PRIMITIVE.filter((tt) => tt[2] <= 89));
    const k = base[2] <= 17 ? pick(rng, [1, 2, 3, 4, 5]) : base[2] <= 29 ? pick(rng, [1, 2]) : 1;
    const t = base.map((v) => v * k);
    const miss = randInt(rng, 0, 2);
    const val = t[miss];
    const others = t.filter((_, i) => i !== miss);
    const ms = miss === 2
      ? [mk(others[0] + others[1], "Addiere die Quadrate, nicht die Zahlen."), mk(others[0] ** 2 + others[1] ** 2, "Das ist c². Zieh noch die Wurzel.")]
      : [mk(Math.sqrt(t[2] ** 2 + others[0] ** 2), "Gesucht ist eine der kleineren Zahlen – subtrahiere die Quadrate."), mk(t[2] - others[0], "Subtrahiere die Quadrate, nicht die Zahlen."), mk(t[2] ** 2 - others[0] ** 2, "Das ist das Quadrat. Zieh noch die Wurzel.")];
    const cells: Inline[] = ["("];
    t.forEach((v, i) => { cells.push(i === miss ? nu(val, "", ms) : String(v)); if (i < 2) cells.push(", "); });
    cells.push(")");
    return {
      steps: [{
        ...st(
        "Ergänze das pythagoreische Zahlentripel ¤(a, b, c)¤ mit ¤a^2 + b^2 = c^2¤.",
        [text(...cells)],
        miss === 2
          ? `Die bekannten Zahlen ${others[0]} und ${others[1]} sind die Katheten. Quadriere beide und addiere die Quadrate.`
          : `Die größere der bekannten Zahlen ${others[0]} und ${others[1]} ist die Hypotenuse. Quadriere beide und subtrahiere die kleinere von der größeren.`,
        miss === 2 ? `c = √(${others[0]}² + ${others[1]}²) = √${others[0] ** 2 + others[1] ** 2} = ${val}` : `√(${t[2]}² − ${others[0]}²) = √${t[2] ** 2 - others[0] ** 2} = ${val}`,
        [
          W("Gleichung", "a² + b² = c²"),
          W("Rechnen", "", [miss === 2 ? `c² = ${others[0] ** 2} + ${others[1] ** 2} = ${val * val}` : `${["a", "b"][miss]}² = ${t[2] ** 2} − ${others[0] ** 2} = ${val * val}`, `√${val * val} = ${val}`]),
        ],
        ),
        hintRetry: `${others[0]}² = ${others[0] ** 2} und ${others[1]}² = ${others[1] ** 2}. Was ergibt ${miss === 2 ? `${others[0] ** 2} + ${others[1] ** 2}` : `${Math.max(others[0] ** 2, others[1] ** 2)} − ${Math.min(others[0] ** 2, others[1] ** 2)}`}?`,
      }],
    };
  }
  const [mm, n] = retry(() => [randInt(rng, 2, 9), randInt(rng, 1, 8)], ([p, q]) => p > q);
  const A = mm * mm - n * n, B = 2 * mm * n, C = mm * mm + n * n;
  if (chance(rng, 0.5)) {
    const mSq = mm * mm;
    const hintRetry = mSq === A || mSq === B || mSq === C
      ? `n² = ${n * n}. Was ergibt m² − n²?`
      : `m² = ${mSq} und n² = ${n * n}. Was ergibt m² − n²?`;
    return {
      steps: [{
        ...st(
        `Bilde mit ¤m = ${mm}¤ und ¤n = ${n}¤ das Tripel ¤(m^2 - n^2, 2mn, m^2 + n^2)¤.`,
        [{ t: "table", head: [["¤m^2 - n^2¤"], ["¤2mn¤"], ["¤m^2 + n^2¤"]], rows: [[
          [nu(A, "", [mk((mm - n) ** 2, "Erst quadrieren, dann subtrahieren: m² − n²."), mk(mm - n, "Quadriere m und n.")])],
          [nu(B, "", [mk(mm * n, "Vergiss den Faktor 2 nicht."), mk(2 * mm + n, "2mn heißt 2 · m · n.")])],
          [nu(C, "", [mk((mm + n) ** 2, "Erst quadrieren, dann addieren: m² + n²."), mk(mm + n, "Quadriere m und n.")])],
        ]] }],
        `Setze m = ${mm} und n = ${n} in m² − n², 2mn und m² + n² ein. Welcher Term ergibt die größte Zahl?`,
        `(${mm}² − ${n}², 2 · ${mm} · ${n}, ${mm}² + ${n}²) = (${A}, ${B}, ${C})`,
        [
          W("Einsetzen", "", [`${mm}² − ${n}² = ${mm * mm} − ${n * n} = ${A}`, `2 · ${mm} · ${n} = ${B}`, `${mm}² + ${n}² = ${mm * mm} + ${n * n} = ${C}`]),
          W("Probe", "", [`${A}² + ${B}² = ${A * A + B * B} = ${C}²`]),
        ],
        ),
        hintRetry,
      }],
    };
  }
  const shown = [A, B, C];
  return {
    steps: [{
      ...st(
      `Das Tripel (${shown.join(", ")}) = ¤(m^2 - n^2, 2mn, m^2 + n^2)¤ entsteht aus der Bildungsregel. Bestimme ¤m¤ und ¤n¤ (¤m > n > 0¤).`,
      [text("m = ", nu(mm, "", [mk(n, "m ist die größere der beiden Zahlen.")])), text("n = ", nu(n, "", [mk(mm, "n ist die kleinere der beiden Zahlen.")]))],
      `Die erste und die dritte Zahl sind ${A} und ${C}. Was ergibt ihre Summe, und was folgt daraus für m?`,
      `2m² = ${A} + ${C} = ${A + C} → m² = ${mm * mm} → m = ${mm}; 2n² = ${C} − ${A} = ${C - A} → n = ${n}`,
      [
        W("m bestimmen", "(m² − n²) + (m² + n²) = 2m²", [`2m² = ${A} + ${C} = ${A + C}`, `m² = ${mm * mm}, m = ${mm}`]),
        W("n bestimmen", "(m² + n²) − (m² − n²) = 2n²", [`2n² = ${C} − ${A} = ${C - A}`, `n² = ${n * n}, n = ${n}`]),
        W("Probe", "", [`2mn = 2 · ${mm} · ${n} = ${B}`]),
      ],
      ),
      hintRetry: `${A} + ${C} = ${A + C}. Teile durch 2 und ziehe die Wurzel.`,
    }],
  };
}

// pyth-umkehr-koordinaten ---------------------------------------------------------------------

const d2 = (p: Pt, q: Pt) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;

function umkehrKoordinaten(level: Level, rng: Rng): Draft {
  const [lo, hi] = level === 1 ? [0, 10] : [-6, 6];
  const inside = (p: Pt) => p[0] >= lo && p[0] <= hi && p[1] >= lo && p[1] <= hi;
  if (level === 3) {
    const { A, B, sols } = retry(() => {
      const AA: Pt = [randInt(rng, lo + 1, hi - 1), randInt(rng, lo + 1, hi - 1)];
      const BB: Pt = [randInt(rng, lo + 1, hi - 1), randInt(rng, lo + 1, hi - 1)];
      const out: Pt[] = [];
      for (let x = lo; x <= hi; x++) for (let y = lo; y <= hi; y++) {
        const C: Pt = [x, y];
        if ((x === AA[0] && y === AA[1]) || (x === BB[0] && y === BB[1])) continue;
        if (d2(C, AA) + d2(C, BB) === d2(AA, BB)) out.push(C);
      }
      return { A: AA, B: BB, sols: out };
    }, (v) => v.sols.length >= 2 && v.A[0] !== v.B[0] && v.A[1] !== v.B[1] && d2(v.A, v.B) >= 20);
    const [first, ...rest] = shuffle(rng, sols);
    return {
      steps: [{
        ...st(
        "Setze den Punkt C so auf einen Gitterpunkt, dass das Dreieck ABC bei C einen rechten Winkel hat.",
        [{ t: "coord", xMin: lo, xMax: hi, yMin: lo, yMax: hi, points: [{ at: A, label: "A" }, { at: B, label: "B" }], lines: [{ points: [A, B] }],
          place: [{ gap: "gridpoint", label: "C", answer: first, accept: rest }] }],
        `A liegt bei (${fmt(A[0])} | ${fmt(A[1])}), B bei (${fmt(B[0])} | ${fmt(B[1])}). Wie groß ist AB², und welche Bedingung muss C erfüllen?`,
        `AB² = ${d2(A, B)}. Zum Beispiel C(${first[0]} | ${first[1]}): AC² + BC² = ${d2(first, A)} + ${d2(first, B)} = ${d2(A, B)}. Es gibt ${sols.length} passende Gitterpunkte.`.replace(/-/g, "−"),
        [
          W("Bedingung", "Bei C liegt der rechte Winkel, wenn AC² + BC² = AB² gilt (Umkehrung des Satzes des Pythagoras).", [`AB² = ${Math.abs(A[0] - B[0])}² + ${Math.abs(A[1] - B[1])}² = ${d2(A, B)}`]),
          W("Beispiel", "", [`C(${first[0]} | ${first[1]}): ${d2(first, A)} + ${d2(first, B)} = ${d2(A, B)} ✓`.replace(/-/g, "−")]),
          W("Weitere Lösungen", "Alle passenden Punkte liegen auf dem Thaleskreis über AB.", [sols.map((p) => `(${p[0]} | ${p[1]})`.replace(/-/g, "−")).join(", ")]),
        ],
        ),
        hintRetry: `AB² ist ${d2(A, B)}. Bei C muss AC² + BC² ebenso viel ergeben.`,
      }],
    };
  }
  const right = chance(rng, 0.6);
  const pts = retry(() => {
    const R: Pt = [randInt(rng, lo, hi), randInt(rng, lo, hi)];
    const v: Pt = [randInt(rng, 1, 3) * pick(rng, [1, -1]), randInt(rng, 1, 4) * pick(rng, [1, -1])];
    const t = pick(rng, [1, 2, 2, 3]);
    const P: Pt = [R[0] + v[0], R[1] + v[1]];
    let Q: Pt = [R[0] - t * v[1], R[1] + t * v[0]];
    if (!right) Q = [Q[0] + pick(rng, [-1, 1]), Q[1] + pick(rng, [-1, 0, 1])];
    return [R, P, Q] as Pt[];
  }, (ps) => {
    if (!ps.every(inside)) return false;
    const [R, P, Q] = ps;
    const s = [d2(P, Q), d2(R, Q), d2(R, P)];
    const isRight = [0, 1, 2].some((i) => s[i] === s[(i + 1) % 3] + s[(i + 2) % 3]);
    const area = Math.abs((P[0] - R[0]) * (Q[1] - R[1]) - (Q[0] - R[0]) * (P[1] - R[1]));
    const axisParallel = ps.some((p, i) => { const q = ps[(i + 1) % 3]; return p[0] === q[0] || p[1] === q[1]; });
    const quads = new Set(ps.map(([x, y]) => (x >= 0 ? 1 : 0) + (y >= 0 ? 2 : 0))).size;
    return isRight === right && area >= 6 && !axisParallel && (level === 1 || quads >= 3);
  });
  const lbl = shuffle(rng, ["A", "B", "C"]);
  const named = pts.map((p, i) => ({ p, n: lbl[i] })).sort((x, y) => x.n.localeCompare(y.n));
  const [A, B, C] = named.map((x) => x.p);
  const AB = d2(A, B), BC = d2(B, C), CA = d2(C, A);
  // rechter Winkel gegenüber der längsten Seite: AB ↔ C, BC ↔ A, CA ↔ B
  const opp = [{ s: AB, v: "C" }, { s: BC, v: "A" }, { s: CA, v: "B" }];
  const longest = opp.reduce((x, y) => (y.s > x.s ? y : x));
  const options = ["A", "B", "C", "keiner Ecke"];
  const ans = right ? options.indexOf(longest.v) : 3;
  const sel: SelectGap = {
    gap: "select", options, answer: ans,
    mistakes: options.map((_, i) => i).filter((i) => i !== ans).map((i) => ({
      option: i,
      message: i === 3 ? "Prüfe noch einmal: Die beiden kleineren Quadrate ergeben zusammen genau das größte." : right ? "Der rechte Winkel liegt gegenüber der längsten Seite." : "Kein Quadrat ist genau die Summe der beiden anderen.",
    })),
  };
  const pt = (p: Pt) => `(${p[0]} | ${p[1]})`.replace(/-/g, "−");
  const diff = (p: Pt, q: Pt) => `${Math.abs(p[0] - q[0])}² + ${Math.abs(p[1] - q[1])}²`;
  return {
    steps: [st(
      "Berechne die Quadrate der Seitenlängen und entscheide, ob das Dreieck einen rechten Winkel hat.",
      [
        { t: "coord", xMin: lo, xMax: hi, yMin: lo, yMax: hi, points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }], polygons: [{ points: [A, B, C] }] },
        { t: "table", head: [["¤AB^2¤"], ["¤BC^2¤"], ["¤CA^2¤"]], rows: [[AB, BC, CA].map((v, i) => {
          const [p, q] = [[A, B], [B, C], [C, A]][i];
          return [nu(v, "", [mk(Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]), "Quadriere die Differenzen, bevor du addierst."), mk((Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1])) ** 2, "Quadriere jede Differenz einzeln.")])];
        })] },
        text("Rechter Winkel bei ", sel),
      ],
      `Die Ecken sind A${pt(A)}, B${pt(B)} und C${pt(C)}. Welche Differenzen quadrierst du für AB², welche für BC² und CA²?`,
      `AB² = ${AB}, BC² = ${BC}, CA² = ${CA}. ${right ? `${[AB, BC, CA].filter((s) => s !== longest.s).join(" + ")} = ${longest.s}: rechter Winkel bei ${longest.v}.` : "Keine Summe passt: kein rechter Winkel."}`,
      [
        W("Quadrate", `A${pt(A)}, B${pt(B)}, C${pt(C)}`, [`AB² = ${diff(A, B)} = ${AB}`, `BC² = ${diff(B, C)} = ${BC}`, `CA² = ${diff(C, A)} = ${CA}`]),
        W("Umkehrung", right ? `Die beiden kleineren Quadrate ergeben zusammen das größte. Der rechte Winkel liegt gegenüber der längsten Seite, also bei ${longest.v}.` : "Kein Quadrat ist die Summe der beiden anderen – das Dreieck hat keinen rechten Winkel."),
      ],
    )],
  };
}

// pyth-umkehr-anwendung -----------------------------------------------------------------------

/** Kontexte mit plausiblen Seitenlängen (cm) */
const CHECK_CTX = [
  { ctx: "rahmen", thing: "einen Bilderrahmen", sides: "Die Seiten", unit: "cm", range: [20, 80] },
  { ctx: "beet", thing: "die Ecke eines Beets", sides: "Die Beetkanten", unit: "cm", range: [80, 400] },
  { ctx: "fundament", thing: "die Ecke eines Gartenhaus-Fundaments", sides: "Die Kanten", unit: "cm", range: [150, 400] },
  { ctx: "regal", thing: "ein Regal", sides: "Die Regalseiten", unit: "cm", range: [40, 200] },
  { ctx: "terrasse", thing: "die Ecke einer Terrasse", sides: "Die Kanten", unit: "cm", range: [200, 600] },
  { ctx: "tischplatte", thing: "eine Tischplatte", sides: "Die Tischkanten", unit: "cm", range: [60, 200] },
  { ctx: "sandkasten", thing: "einen Sandkasten", sides: "Die Seitenbretter", unit: "cm", range: [100, 250] },
];

/**
 * Knotenschnur als Dreieck (pyth-umkehr-anwendung, Stufe 1): Knoten nur an den Ecken – Knoten je Seite zählbar zu zeichnen
 * verriete die Anzahl. right = rechter Winkel ist im Text vorgegeben; labels = gegebene Anzahlen (Planfigur, nicht maßstäblich).
 */
function knotFig(right: boolean, labels?: [string, string, string]): Content {
  const P: Pt[] = right ? [[0, 0], [8, 0], [0, -5.4]] : [[0, 0], [8.4, 0], [3.2, -5.2]];
  const items: FigureItem[] = [
    { k: "polygon", points: P, color: "coral", ...(labels ? { sideLabels: labels } : {}) },
    ...(right ? [{ k: "right-angle", at: P[0], a: P[1], b: P[2] } as FigureItem] : []),
    ...P.map((at): FigureItem => ({ k: "point", at })),
  ];
  return fit(items, { keepLabels: true });
}

/** Rechteckige Ecke mit Diagonale (Rahmen, Beet, Terrasse …), maßstäblich nach den Seiten, ohne Markierung des rechten Winkels */
const cornerSketch = (a: number, b: number, unit: string, d: string): Content =>
  rectangle({ size: [a, b], wLabel: `${a} ${unit}`, hLabel: `${b} ${unit}`, diagonal: d });

function umkehrAnwendung(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const variant = randInt(rng, 0, 2);
    const spacing = 5 * randInt(rng, 2, 20);
    if (variant === 0) {
      // Knotenschnur: Umfang n, genau ein pythagoreisches Tripel mit dieser Summe
      const [ta, tb, tc] = pick(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [7, 24, 25]]);
      const n = ta + tb + tc;
      return {
        context: "knotenschnur",
        steps: [st(
          `Mit einer geschlossenen Schnur mit ${n} Knoten in gleichen Abständen steckt man ein rechtwinkliges Dreieck ab. Wie viele Abstände liegen auf den drei Seiten?`,
          // feste Form (maßstäblich verriete das Tripel), daher „nicht maßstäblich“; die Anzahlen erst im Lösungsweg am Bild
          [keyless(knotFig(true)), keyless(text("Skizze, nicht maßstäblich")), { t: "table", head: [["kürzeste Seite"], ["mittlere Seite"], ["längste Seite"]], rows: [[
            [nu(ta, "", [mk(tb, "Trage zuerst die kürzeste Seite ein.")])],
            [nu(tb, "", [mk(tc, "Die längste Seite kommt zuletzt."), mk(ta, "Hier gehört die mittlere Seite hin.")])],
            [nu(tc, "", [mk(tb, "Die längste Seite liegt dem rechten Winkel gegenüber – sie hat die meisten Abstände."), mk(n - ta - tb + 1, `Zusammen sind es nur ${n} Abstände.`)])],
          ]] }],
          `Zusammen sind es ${n} Abstände. Welches pythagoreische Tripel hat die Summe ${n}?`,
          `${ta} + ${tb} + ${tc} = ${n} und ${ta}² + ${tb}² = ${ta * ta} + ${tb * tb} = ${tc * tc} = ${tc}²: rechter Winkel zwischen den Seiten mit ${ta} und ${tb} Abständen.`,
          [
            W("Tripel", `Gesucht sind drei Zahlen mit a² + b² = c² und a + b + c = ${n}.`, [`${ta} + ${tb} + ${tc} = ${n}`, `${ta}² + ${tb}² = ${tc * tc} = ${tc}²`]),
            { ...W("Umkehrung", `Weil ${ta}² + ${tb}² = ${tc}² gilt, entsteht ein rechter Winkel gegenüber der Seite mit ${tc} Abständen.`), show: [knotFig(true, [`${tb} Abstände`, `${tc} Abstände`, `${ta} Abstände`])] },
          ],
        )],
      };
    }
    if (variant === 1) {
      const n = pick(rng, [12, 24, 36]);
      const k = n / 12;
      return {
        context: "knotenschnur",
        steps: [{
          ...st(
          `Eine geschlossene Schnur hat ${n} Knoten, der Abstand zwischen zwei Knoten beträgt ${u(spacing, "cm")}. Sie wird zu einem rechtwinkligen Dreieck mit den Seitenverhältnissen 3 : 4 : 5 gespannt. Wie lang sind die Seiten?`,
          [keyless(knotFig(true)), { t: "table", head: [["kürzeste Seite"], ["mittlere Seite"], ["längste Seite"]], rows: [[3, 4, 5].map((f) => [nu(f * k * spacing, "cm", [mk(f * spacing, `Bei ${n} Knoten liegen auf jeder Seite ${k}-mal so viele Abstände wie bei 12 Knoten.`), mk(f * k, "Das ist die Anzahl der Abstände. Multipliziere noch mit dem Knotenabstand.")])])] }],
          `Wie viele Abstände liegen auf jeder Seite, wenn es insgesamt ${n} sind?`,
          `${3 * k}, ${4 * k} und ${5 * k} Abstände zu je ${spacing} cm: ${3 * k} · ${spacing} cm = ${3 * k * spacing} cm, ${4 * k} · ${spacing} cm = ${4 * k * spacing} cm, ${5 * k} · ${spacing} cm = ${5 * k * spacing} cm`,
          [
            W("Abstände", `${n} Abstände im Verhältnis 3 : 4 : 5 (zusammen 12 Teile).`, [`${n} : 12 = ${k}`, `${3 * k}, ${4 * k}, ${5 * k} Abstände`]),
            W("Längen", "", [`${3 * k} · ${spacing} cm = ${3 * k * spacing} cm`, `${4 * k} · ${spacing} cm = ${4 * k * spacing} cm`, `${5 * k} · ${spacing} cm = ${5 * k * spacing} cm`]),
          ],
          ),
          hintRetry: `${n} : 12 = ${k}, also ${k} ${k === 1 ? "Abstand" : "Abstände"} je Teil. Wie viele Abstände entfallen auf 3, 4 und 5 Teile?`,
        }],
      };
    }
    const split = pick(rng, [[3, 4, 5], [2, 5, 5], [3, 3, 6], [4, 4, 4], [2, 4, 6], [1, 5, 6]].filter((s) => s[0] + s[1] > s[2]));
    const ok = split[0] ** 2 + split[1] ** 2 === split[2] ** 2;
    const sqParts = [split[0] ** 2, split[1] ** 2], sqBig = split[2] ** 2;
    const hintRetry = sqParts[0] !== sqBig && sqParts[1] !== sqBig
      ? `${split[0]}² = ${sqParts[0]} und ${split[1]}² = ${sqParts[1]}. Addiere beide und vergleiche mit ${split[2]}².`
      : `Rechne ${split[0]}² und ${split[1]}² getrennt aus. Vergleiche ihre Summe mit ${split[2]}².`;
    return {
      context: "knotenschnur",
      steps: [{
        ...st(
        `Eine geschlossene Schnur mit 12 Knoten wird als Dreieck mit ${split[0]}, ${split[1]} und ${split[2]} Abständen gespannt. Entsteht ein rechter Winkel?`,
        [keyless(knotFig(false, [`${split[0]} Abstände`, `${split[1]} Abstände`, `${split[2]} Abstände`])), keyless(text("Skizze, nicht maßstäblich")),
          text(`¤${split[0]}^2 + ${split[1]}^2 =¤ `, nu(split[0] ** 2 + split[1] ** 2), `, ¤${split[2]}^2 =¤ `, nu(split[2] ** 2)),
          text("Es entsteht ", { gap: "select", options: ["ein rechter Winkel", "kein rechter Winkel"], answer: ok ? 0 : 1, mistakes: [{ option: ok ? 1 : 0, message: ok ? "Die Summe der kleinen Quadrate ist gleich dem großen Quadrat." : "Die Summe der kleinen Quadrate ist nicht gleich dem großen Quadrat." }] }, ".")],
        `Die Seiten haben ${split[0]}, ${split[1]} und ${split[2]} Abstände. Welche zwei Quadrate addierst du?`,
        `${split[0] ** 2} + ${split[1] ** 2} = ${split[0] ** 2 + split[1] ** 2}, ${split[2]}² = ${split[2] ** 2}: ${ok ? "gleich → rechter Winkel" : "verschieden → kein rechter Winkel"}`,
        [W("Umkehrung", "Nur wenn a² + b² = c² gilt, entsteht ein rechter Winkel.", [`${split[0] ** 2 + split[1] ** 2} ${ok ? "=" : "≠"} ${split[2] ** 2}`])],
      ),
      hintRetry,
    }],
    };
  }
  const cx = pick(rng, CHECK_CTX);
  const [a, b, dExact] = retry(() => {
    const [p, q, r] = pick(rng, triples(25));
    const s = randInt(rng, 1, 60);
    return chance(rng, 0.5) ? [p * s, q * s, r * s] : [q * s, p * s, r * s];
  }, ([x, y]) => inRange(x, cx.range) && inRange(y, cx.range), 2000);
  if (level === 2) {
    const right = chance(rng, 0.5);
    // Abweichung deutlich (2 bis 6 %), damit „nicht rechtwinklig“ auch praktisch sichtbar ist
    const d = right ? dExact : dExact + (chance(rng, 0.5) ? 1 : -1) * Math.max(2, Math.round(dExact * (0.02 + 0.04 * rng())));
    const sum = a * a + b * b;
    const spitz = sum > d * d;
    const sel: SelectGap = {
      gap: "select", options: ["rechtwinklig", "nicht rechtwinklig"], answer: right ? 0 : 1,
      mistakes: [right
        ? { option: 1, message: "Die Summe der Seitenquadrate ist genau so groß wie das Diagonalenquadrat." }
        : { option: 0, message: `Die Summe der Seitenquadrate ist ${spitz ? "größer" : "kleiner"} als das Diagonalenquadrat – die Ecke ist ${spitz ? "spitz" : "stumpf"} und nicht rechtwinklig.` }],
    };
    return {
      context: cx.ctx,
      steps: [{
        ...st(
        `Du prüfst ${cx.thing}: ${cx.sides} sind ${u(a, cx.unit)} und ${u(b, cx.unit)} lang, die Diagonale misst ${u(d, cx.unit)}. Vergleiche zuerst die Summe der Seitenquadrate mit dem Quadrat der Diagonalen. Ist die Ecke rechtwinklig?`,
        [keyless(cornerSketch(a, b, cx.unit, `${d} ${cx.unit}`)), text("Summe der Quadrate der Seiten: ", nu(sum, `${cx.unit}²`, [mk((a + b) ** 2, "Quadriere jede Seite einzeln und addiere dann.")])),
          text("Quadrat der Diagonale: ", nu(d * d, `${cx.unit}²`, [mk(2 * d, "Quadrieren heißt: mal sich selbst.")])),
          text("Die Ecke ist ", sel, ".")],
        `Die Seiten sind ${u(a, cx.unit)} und ${u(b, cx.unit)}, die Diagonale ${u(d, cx.unit)}. Welche Summe vergleichst du mit dem Diagonalenquadrat?`,
        `${sqL(a, cx.unit)} + ${sqL(b, cx.unit)} = ${u(sum, `${cx.unit}²`)}, ${sqL(d, cx.unit)} = ${u(d * d, `${cx.unit}²`)} – ${right ? "gleich, die Ecke ist rechtwinklig." : `verschieden (${spitz ? "größer" : "kleiner"}), die Ecke ist ${spitz ? "spitz" : "stumpf"} und nicht rechtwinklig.`}`,
        [
          W("Quadrate", "", [`${sqL(a, cx.unit)} + ${sqL(b, cx.unit)} = ${sqA(a, cx.unit)} + ${sqA(b, cx.unit)} = ${u(sum, `${cx.unit}²`)}`, `${sqL(d, cx.unit)} = ${u(d * d, `${cx.unit}²`)}`]),
          W("Umkehrung", right ? "Gleichheit: rechter Winkel gegenüber der Diagonale." : `Keine Gleichheit: die Ecke ist ${spitz ? "spitz" : "stumpf"} und nicht rechtwinklig.`),
        ],
        ),
        hintRetry: `${sqL(a, cx.unit)} = ${sqA(a, cx.unit)} und ${sqL(b, cx.unit)} = ${sqA(b, cx.unit)}. Addiere beide und vergleiche mit dem Quadrat der Diagonalen.`,
      }],
    };
  }
  const [aa, bb] = retry(() => [randInt(rng, cx.range[0], cx.range[1]), randInt(rng, cx.range[0], cx.range[1])], ([x, y]) => x !== y && !isSquare(x * x + y * y));
  const dd = Math.hypot(aa, bb);
  const digits = pick(rng, [0, 1]);
  return {
    context: cx.ctx,
    steps: [{
      ...st(
      `Du baust ${cx.thing} mit den Kantenlängen ${u(aa, cx.unit)} und ${u(bb, cx.unit)}. Wie lang muss die Diagonale sein, damit die Ecke rechtwinklig wird? Runde ${roundWord(digits)}.`,
      [keyless(cornerSketch(aa, bb, cx.unit, "?")), text("Diagonale ≈ ", rd(dd, digits, cx.unit, [
        mk(aa + bb, "Die Diagonale ist die Hypotenuse – rechne mit den Quadraten."),
        mk(aa * aa + bb * bb, "Das ist das Quadrat der Diagonale. Zieh noch die Wurzel."),
      ]))],
      `Setze ${u(aa, cx.unit)} und ${u(bb, cx.unit)} in a² + b² = d² ein. Was ergibt die Summe, und welche Wurzel ziehst du daraus?`,
      `d = √(${sqL(aa, cx.unit)} + ${sqL(bb, cx.unit)}) = √(${u(aa * aa + bb * bb, `${cx.unit}²`)}) ≈ ${fr(dd, digits)} ${cx.unit}`,
      [
        W("Bedingung", "Nach der Umkehrung ist die Ecke genau dann rechtwinklig, wenn d² = a² + b².", [`d² = ${sqL(aa, cx.unit)} + ${sqL(bb, cx.unit)} = ${u(aa * aa + bb * bb, `${cx.unit}²`)}`]),
        W("Wurzel", "", [`d = √(${u(aa * aa + bb * bb, `${cx.unit}²`)}) ≈ ${fr(dd, digits)} ${cx.unit}`]),
      ],
      ),
      hintRetry: `${sqL(aa, cx.unit)} = ${sqA(aa, cx.unit)} und ${sqL(bb, cx.unit)} = ${sqA(bb, cx.unit)}. Addiere beide Quadrate.`,
    }],
  };
}

// pyth-umkehr-aussage -------------------------------------------------------------------------

interface Thm { pSub: string; pMain: string; qSub: string; qMain: string; pSubNeg: string; pMainNeg: string; qSubNeg: string; qMainNeg: string; converseTrue: boolean; why: string }

const THEOREMS: Thm[] = [
  { pSub: "zwei Geraden parallel sind", pMain: "sind die beiden Geraden parallel", qSub: "an zwei von einer dritten Geraden geschnittenen Geraden die Wechselwinkel gleich groß sind", qMain: "sind an ihnen die Wechselwinkel gleich groß",
    pSubNeg: "zwei Geraden nicht parallel sind", pMainNeg: "sind die beiden Geraden nicht parallel", qSubNeg: "an zwei von einer dritten Geraden geschnittenen Geraden die Wechselwinkel nicht gleich groß sind", qMainNeg: "sind an ihnen die Wechselwinkel nicht gleich groß",
    converseTrue: true, why: "Sind die Wechselwinkel gleich groß, sind die Geraden parallel." },
  { pSub: "eine Zahl durch 6 teilbar ist", pMain: "ist sie durch 6 teilbar", qSub: "eine Zahl durch 3 teilbar ist", qMain: "ist sie durch 3 teilbar",
    pSubNeg: "eine Zahl nicht durch 6 teilbar ist", pMainNeg: "ist sie nicht durch 6 teilbar", qSubNeg: "eine Zahl nicht durch 3 teilbar ist", qMainNeg: "ist sie nicht durch 3 teilbar",
    converseTrue: false, why: "9 ist durch 3 teilbar, aber nicht durch 6." },
  { pSub: "ein Viereck ein Quadrat ist", pMain: "ist es ein Quadrat", qSub: "in einem Viereck alle Seiten gleich lang sind", qMain: "sind alle seine Seiten gleich lang",
    pSubNeg: "ein Viereck kein Quadrat ist", pMainNeg: "ist es kein Quadrat", qSubNeg: "in einem Viereck nicht alle Seiten gleich lang sind", qMainNeg: "sind nicht alle seine Seiten gleich lang",
    converseTrue: false, why: "Eine Raute hat vier gleich lange Seiten, ist aber meist kein Quadrat." },
  { pSub: "ein Dreieck gleichschenklig ist", pMain: "ist es gleichschenklig", qSub: "ein Dreieck zwei gleich große Winkel hat", qMain: "hat es zwei gleich große Winkel",
    pSubNeg: "ein Dreieck nicht gleichschenklig ist", pMainNeg: "ist es nicht gleichschenklig", qSubNeg: "ein Dreieck keine zwei gleich großen Winkel hat", qMainNeg: "hat es keine zwei gleich großen Winkel",
    converseTrue: true, why: "Zwei gleich große Winkel liegen an der Basis – die Schenkel sind gleich lang." },
  { pSub: "ein Viereck ein Quadrat ist", pMain: "ist es ein Quadrat", qSub: "ein Viereck vier rechte Winkel hat", qMain: "hat es vier rechte Winkel",
    pSubNeg: "ein Viereck kein Quadrat ist", pMainNeg: "ist es kein Quadrat", qSubNeg: "ein Viereck keine vier rechten Winkel hat", qMainNeg: "hat es keine vier rechten Winkel",
    converseTrue: false, why: "Ein Rechteck hat auch vier rechte Winkel, ist aber meist kein Quadrat." },
  { pSub: "zwei Winkel Scheitelwinkel sind", pMain: "sind sie Scheitelwinkel", qSub: "zwei Winkel gleich groß sind", qMain: "sind sie gleich groß",
    pSubNeg: "zwei Winkel keine Scheitelwinkel sind", pMainNeg: "sind sie keine Scheitelwinkel", qSubNeg: "zwei Winkel nicht gleich groß sind", qMainNeg: "sind sie nicht gleich groß",
    converseTrue: false, why: "Zwei gleich große Winkel können ganz woanders liegen, z. B. in zwei verschiedenen Dreiecken." },
  { pSub: "eine Zahl durch 4 teilbar ist", pMain: "ist sie durch 4 teilbar", qSub: "eine Zahl gerade ist", qMain: "ist sie gerade",
    pSubNeg: "eine Zahl nicht durch 4 teilbar ist", pMainNeg: "ist sie nicht durch 4 teilbar", qSubNeg: "eine Zahl nicht gerade ist", qMainNeg: "ist sie nicht gerade",
    converseTrue: false, why: "6 ist gerade, aber nicht durch 4 teilbar." },
  { pSub: "ein Dreieck gleichseitig ist", pMain: "ist es gleichseitig", qSub: "in einem Dreieck alle Winkel gleich groß sind", qMain: "sind alle seine Winkel gleich groß",
    pSubNeg: "ein Dreieck nicht gleichseitig ist", pMainNeg: "ist es nicht gleichseitig", qSubNeg: "in einem Dreieck nicht alle Winkel gleich groß sind", qMainNeg: "sind nicht alle seine Winkel gleich groß",
    converseTrue: true, why: "Sind alle Winkel 60°, sind auch alle Seiten gleich lang." },
  { pSub: "ein Viereck ein Rechteck ist", pMain: "ist es ein Rechteck", qSub: "die Diagonalen eines Vierecks gleich lang sind", qMain: "sind seine Diagonalen gleich lang",
    pSubNeg: "ein Viereck kein Rechteck ist", pMainNeg: "ist es kein Rechteck", qSubNeg: "die Diagonalen eines Vierecks nicht gleich lang sind", qMainNeg: "sind seine Diagonalen nicht gleich lang",
    converseTrue: false, why: "Auch ein gleichschenkliges Trapez hat gleich lange Diagonalen." },
  { pSub: "ein Viereck ein Parallelogramm ist", pMain: "ist es ein Parallelogramm", qSub: "die Diagonalen eines Vierecks sich gegenseitig halbieren", qMain: "halbieren sich seine Diagonalen gegenseitig",
    pSubNeg: "ein Viereck kein Parallelogramm ist", pMainNeg: "ist es kein Parallelogramm", qSubNeg: "die Diagonalen eines Vierecks sich nicht gegenseitig halbieren", qMainNeg: "halbieren sich seine Diagonalen nicht gegenseitig",
    converseTrue: true, why: "Halbieren sich die Diagonalen, sind gegenüberliegende Seiten parallel." },
  { pSub: "¤x = 3¤ ist", pMain: "ist ¤x = 3¤", qSub: "¤x^2 = 9¤ ist", qMain: "ist ¤x^2 = 9¤",
    pSubNeg: "¤x \\ne 3¤ ist", pMainNeg: "ist ¤x \\ne 3¤", qSubNeg: "¤x^2 \\ne 9¤ ist", qMainNeg: "ist ¤x^2 \\ne 9¤",
    converseTrue: false, why: "Auch (−3)² = 9." },
  { pSub: "eine Zahl durch 10 teilbar ist", pMain: "ist sie durch 10 teilbar", qSub: "eine Zahl auf 0 endet", qMain: "endet sie auf 0",
    pSubNeg: "eine Zahl nicht durch 10 teilbar ist", pMainNeg: "ist sie nicht durch 10 teilbar", qSubNeg: "eine Zahl nicht auf 0 endet", qMainNeg: "endet sie nicht auf 0",
    converseTrue: true, why: "Jede Zahl mit der Endziffer 0 ist ein Vielfaches von 10." },
  { pSub: "ein Viereck eine Raute ist", pMain: "ist es eine Raute", qSub: "die Diagonalen eines Vierecks senkrecht aufeinander stehen", qMain: "stehen seine Diagonalen senkrecht aufeinander",
    pSubNeg: "ein Viereck keine Raute ist", pMainNeg: "ist es keine Raute", qSubNeg: "die Diagonalen eines Vierecks nicht senkrecht aufeinander stehen", qMainNeg: "stehen seine Diagonalen nicht senkrecht aufeinander",
    converseTrue: false, why: "Auch bei einem Drachenviereck stehen die Diagonalen senkrecht aufeinander." },
  { pSub: "der Punkt C auf dem Kreis mit dem Durchmesser AB liegt", pMain: "liegt C auf dem Kreis mit dem Durchmesser AB", qSub: "das Dreieck ABC bei C einen rechten Winkel hat", qMain: "hat das Dreieck ABC bei C einen rechten Winkel",
    pSubNeg: "C nicht auf dem Kreis mit dem Durchmesser AB liegt", pMainNeg: "liegt C nicht auf dem Kreis mit dem Durchmesser AB", qSubNeg: "das Dreieck ABC bei C keinen rechten Winkel hat", qMainNeg: "hat das Dreieck ABC bei C keinen rechten Winkel",
    converseTrue: true, why: "Das ist die Umkehrung des Satzes des Thales – sie gilt." },
  { pSub: "das Dreieck ABC bei C einen rechten Winkel hat", pMain: "hat das Dreieck ABC bei C einen rechten Winkel", qSub: "im Dreieck ABC ¤a^2 + b^2 = c^2¤ gilt", qMain: "gilt ¤a^2 + b^2 = c^2¤",
    pSubNeg: "das Dreieck ABC bei C keinen rechten Winkel hat", pMainNeg: "hat das Dreieck ABC bei C keinen rechten Winkel", qSubNeg: "im Dreieck ABC ¤a^2 + b^2 \\ne c^2¤ gilt", qMainNeg: "gilt ¤a^2 + b^2 \\ne c^2¤",
    converseTrue: true, why: "Das ist die Umkehrung des Satzes des Pythagoras – sie gilt." },
];

/** Satz des Pythagoras bzw. des Thales mit wechselnden Buchstaben */
function dynThm(rng: Rng): Thm {
  const set = pick(rng, [["A", "B", "C"], ["L", "M", "N"], ["F", "G", "H"], ...LETTER_SETS] as [string, string, string][]);
  const ri = randInt(rng, 0, 2);
  const R = set[ri];
  const [P, Q] = set.filter((_, i) => i !== ri);
  const tri = set.join("");
  if (chance(rng, 0.5)) {
    const eq = `¤${lower(P)}^2 + ${lower(Q)}^2 = ${lower(R)}^2¤`, ne = `¤${lower(P)}^2 + ${lower(Q)}^2 \\ne ${lower(R)}^2¤`;
    return {
      pSub: `das Dreieck ${tri} bei ${R} einen rechten Winkel hat`, pMain: `hat das Dreieck ${tri} bei ${R} einen rechten Winkel`,
      qSub: `im Dreieck ${tri} ${eq} gilt`, qMain: `gilt ${eq}`,
      pSubNeg: `das Dreieck ${tri} bei ${R} keinen rechten Winkel hat`, pMainNeg: `hat das Dreieck ${tri} bei ${R} keinen rechten Winkel`,
      qSubNeg: `im Dreieck ${tri} ${ne} gilt`, qMainNeg: `gilt ${ne}`,
      converseTrue: true, why: "Das ist die Umkehrung des Satzes des Pythagoras – sie gilt.",
    };
  }
  return {
    pSub: `der Punkt ${R} auf dem Kreis mit dem Durchmesser ${P}${Q} liegt`, pMain: `liegt ${R} auf dem Kreis mit dem Durchmesser ${P}${Q}`,
    qSub: `das Dreieck ${tri} bei ${R} einen rechten Winkel hat`, qMain: `hat das Dreieck ${tri} bei ${R} einen rechten Winkel`,
    pSubNeg: `${R} nicht auf dem Kreis mit dem Durchmesser ${P}${Q} liegt`, pMainNeg: `liegt ${R} nicht auf dem Kreis mit dem Durchmesser ${P}${Q}`,
    qSubNeg: `das Dreieck ${tri} bei ${R} keinen rechten Winkel hat`, qMainNeg: `hat das Dreieck ${tri} bei ${R} keinen rechten Winkel`,
    converseTrue: true, why: "Das ist die Umkehrung des Satzes des Thales – sie gilt.",
  };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const wenn = (sub: string, main: string) => `Wenn ${sub}, dann ${main}.`;

function umkehrAussage(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const set = pick(rng, [["A", "B", "C"], ["L", "M", "N"], ["F", "G", "H"], ["B", "C", "D"], ...LETTER_SETS] as [string, string, string][]);
    const ri = randInt(rng, 0, 2);
    const R = set[ri];
    const legs = set.filter((_, i) => i !== ri).map(lower);
    const hyp = lower(R);
    const other = set[(ri + 1) % 3];
    const eq = `$${legs[0]}^2 + ${legs[1]}^2 = ${hyp}^2$`;
    const eqPlain = `${legs[0]}² + ${legs[1]}² = ${hyp}²`;
    const wrongEq = `$${legs[0]}^2 + ${hyp}^2 = ${legs[1]}^2$`;
    const tri = `${set.join("")}`;
    const V = `Das Dreieck ${tri} hat bei ${R} einen rechten Winkel.`;
    const F = `Es gilt ${eq}.`;
    const converse = chance(rng, 0.5);
    const sentence = converse
      ? `Wenn im Dreieck ${tri} ${eq} gilt, dann hat es bei ${R} einen rechten Winkel.`
      : `Wenn das Dreieck ${tri} bei ${R} einen rechten Winkel hat, dann gilt ${eq}.`;
    const right = shuffle(rng, [V, F, `Das Dreieck ${tri} hat bei ${other} einen rechten Winkel.`, `Es gilt ${wrongEq}.`]);
    const [vi, fi] = converse ? [right.indexOf(F), right.indexOf(V)] : [right.indexOf(V), right.indexOf(F)];
    return {
      steps: [st(
        "Ordne Voraussetzung und Folgerung des Satzes zu.",
        [text(`„${sentence}“`), {
          t: "match", left: ["Voraussetzung", "Folgerung"], right, answer: [vi, fi],
          mistakes: [
            { left: 0, right: fi, message: "Die Voraussetzung steht im Wenn-Teil, die Folgerung im Dann-Teil." },
            { left: 1, right: vi, message: "Die Folgerung steht im Dann-Teil." },
          ],
        }],
        `Im Satz geht es um das Dreieck ${tri}, der Winkel bei ${R} spielt eine Rolle. Welcher Teil steht nach „Wenn“?`,
        converse ? `Voraussetzung: ${eqPlain} gilt. Folgerung: rechter Winkel bei ${R}.` : `Voraussetzung: rechter Winkel bei ${R}. Folgerung: ${eqPlain}.`,
        [
          W("Wenn-Teil", "Die Voraussetzung ist das, was man als gegeben annimmt."),
          W("Dann-Teil", "Die Folgerung ist das, was daraus folgt."),
          W("Ergebnis", converse ? `Hier ist es die Umkehrung: aus ${eqPlain} folgt der rechte Winkel bei ${R}.` : `Hier ist es der Satz des Pythagoras: aus dem rechten Winkel bei ${R} folgt ${eqPlain}.`),
        ],
      )],
    };
  }
  if (level === 2) {
    const th = chance(rng, 0.4) ? dynThm(rng) : pick(rng, THEOREMS);
    const sat = wenn(th.pSub, th.qMain);
    const conv = wenn(th.qSub, th.pMain);
    const inv = wenn(th.pSubNeg, th.qMainNeg);
    const contra = wenn(th.qSubNeg, th.pMainNeg);
    return {
      steps: [st(
        "Welcher Satz ist die Umkehrung?",
        [text(`„${sat}“`), choiceWith(rng, conv, [
          { option: sat, message: "Das ist der Satz selbst. Bei der Umkehrung tauschen Voraussetzung und Folgerung die Plätze." },
          { option: inv, message: "Hier wurde nur verneint, nicht getauscht." },
          { option: contra, message: "Hier wurde getauscht und zusätzlich verneint. Die Umkehrung tauscht nur." },
        ])],
        "Vergleiche die vier Sätze: In welchem sind Wenn-Teil und Dann-Teil vertauscht? Prüfe zuerst den Wenn-Teil.",
        `Umkehrung: ${conv}`,
        [
          W("Voraussetzung und Folgerung", `Voraussetzung: ${th.pSub}. Folgerung: ${th.qSub}.`),
          W("Tauschen", "Die Umkehrung macht die Folgerung zur Voraussetzung und umgekehrt.", [conv]),
        ],
      )],
    };
  }
  const chosen = retry(() => sample(rng, THEOREMS, 3), (ths) => ths.some((t) => t.converseTrue) && ths.some((t) => !t.converseTrue));
  const rows = chosen.map((th) => {
    const conv = wenn(th.qSub, th.pMain);
    const sel: SelectGap = { gap: "select", options: ["wahr", "falsch"], answer: th.converseTrue ? 0 : 1, mistakes: [{ option: th.converseTrue ? 1 : 0, message: th.converseTrue ? "Suche ein Gegenbeispiel – findest du wirklich eins?" : "Es gibt ein Gegenbeispiel." }] };
    return [[cap(conv)], [sel]] as Inline[][];
  });
  return {
    steps: [st(
      "Entscheide für jede Umkehrung, ob sie wahr oder falsch ist.",
      [{ t: "table", head: [["Umkehrung"], ["gilt sie?"]], rows }],
      "Prüfe eine Umkehrung nach der anderen. Reicht ein einziges Gegenbeispiel, um sie zu widerlegen?",
      chosen.map((th) => `${th.converseTrue ? "wahr" : "falsch"}: ${th.why}`).join(" "),
      chosen.map((th) => W(th.converseTrue ? "wahr" : "falsch", `${cap(wenn(th.qSub, th.pMain))} ${th.why}`)),
    )],
  };
}
// ===========================================================================
// 2.4 Höhensatz und Kathetensatz

/** Dreieck mit ganzzahligen Größen: p = k·s², q = k·t², c = k·r², h = k·s·t, a = k·s·r, b = k·t·r ((s, t, r) Tripel) */
interface HTri { a: number; b: number; c: number; p: number; q: number; h: number }
function niceTri(rng: Rng, maxC = 60): HTri {
  const opts: HTri[] = [];
  for (const [s0, t0, r] of PRIMITIVE.slice(0, 5)) {
    for (const [s, t] of [[s0, t0], [t0, s0]]) {
      for (const k of [0.1, 0.2, 0.5, 1, 2, 3, 4]) {
        const tri = { p: clean(k * s * s), q: clean(k * t * t), c: clean(k * r * r), h: clean(k * s * t), a: clean(k * s * r), b: clean(k * t * r) };
        if (tri.c <= maxC && tri.c >= 5 && Object.values(tri).every((v) => Math.abs(v * 10 - Math.round(v * 10)) < 1e-9)) opts.push(tri);
      }
    }
  }
  return pick(rng, opts);
}

/** Figur: rechtwinkliges Dreieck ABC (rechter Winkel bei C) mit Höhe; Beschriftungen frei */
function altFig(a: number, b: number, rng: Rng, given: { a?: string; b?: string; c?: string; h?: string; p?: string; q?: string }, turn: boolean, names = true): Fig {
  // In der Figur stehen nur die Buchstaben; gegebene Werte („c = 14,2 dm“) stehen gesammelt darunter
  const labels: typeof given = {};
  const legend: string[] = [];
  for (const k of ["c", "a", "b", "p", "q", "h"] as const) {
    const l = given[k];
    if (!l) continue;
    const m1 = l.match(/^(\S+) = (.+)$/);
    if (m1) { labels[k] = m1[1]; legend.push(l); } else labels[k] = l;
  }
  const base = rtFig(a, b, {
    sides: { a: labels.a, b: labels.b },
    altitude: {},
    rotate: turn ? pick(rng, [0, 20, 160, 180, 200, 340]) : 0,
    mirror: chance(rng, 0.5),
  }, 9);
  const A = cornerOf(base, 0), B = cornerOf(base, 1), C = cornerOf(base, 2), F = altitudeFoot(base)!;
  const items: FigureItem[] = base.items.filter((it) => names || !(it.k === "text" && ["A", "B", "C"].includes(it.text)));
  // Maßketten außen an der Hypotenuse: innen die Abschnitte q | p, außen die ganze Hypotenuse c – so liest niemand q = c
  const dx = B[0] - A[0], dy = B[1] - A[1];
  const len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len, ny = dx / len;
  const mAB = mid(A, B);
  if ((C[0] - mAB[0]) * nx + (C[1] - mAB[1]) * ny > 0) { nx = -nx; ny = -ny; }
  const at = (P: Pt, off: number): Pt => rp([P[0] + nx * off, P[1] + ny * off]);
  const tick = (P: Pt): FigureItem => ({ k: "segment", from: rp([P[0] - nx * 0.3, P[1] - ny * 0.3]), to: rp([P[0] + nx * 0.3, P[1] + ny * 0.3]), color: "muted" });
  const textAt = (P: Pt, Q: Pt, off: number, label: string): FigureItem => {
    const mm = mid(P, Q);
    const extra = Math.abs(nx) * label.length * 0.24;
    return { k: "text", at: rp([mm[0] + nx * (off + extra), mm[1] + ny * off]), text: label };
  };
  const chain = !!(labels.p || labels.q);
  const off1 = 1.2, off2 = chain ? 2.9 : 1.4;
  if (chain) {
    const [A1, F1, B1] = [at(A, off1), at(F, off1), at(B, off1)];
    items.push({ k: "segment", from: A1, to: B1, color: "muted" }, tick(A1), tick(F1), tick(B1),
      { k: "segment", from: F, to: at(F, off1 + 0.3), color: "muted", dashed: true });
    if (labels.q) items.push(textAt(A1, F1, 0.55, labels.q));
    if (labels.p) items.push(textAt(F1, B1, 0.55, labels.p));
  }
  if (labels.c || chain) {
    items.push(
      { k: "segment", from: A, to: at(A, (labels.c ? off2 : off1) + 0.3), color: "muted", dashed: true },
      { k: "segment", from: B, to: at(B, (labels.c ? off2 : off1) + 0.3), color: "muted", dashed: true },
    );
  }
  if (labels.c) {
    const [A2, B2] = [at(A, off2), at(B, off2)];
    items.push({ k: "segment", from: A2, to: B2, color: "muted" }, tick(A2), tick(B2), textAt(A2, B2, 0.55, labels.c));
  }
  if (labels.h) {
    // Höhe als eigener Text neben der gestrichelten Strecke, nahe am Fußpunkt und auf der Seite des größeren
    // Teildreiecks (an der längeren Kathete) – dort ist der meiste Platz, der Text rückt nicht auf eine Kathete
    const mm: Pt = [C[0] + (F[0] - C[0]) * 0.62, C[1] + (F[1] - C[1]) * 0.62];
    const hx = F[0] - C[0], hy = F[1] - C[1];
    const hl = Math.hypot(hx, hy) || 1;
    let kx = -hy / hl, ky = hx / hl;
    const wide = Math.hypot(A[0] - F[0], A[1] - F[1]) > Math.hypot(B[0] - F[0], B[1] - F[1]) ? A : B;
    if ((wide[0] - mm[0]) * kx + (wide[1] - mm[1]) * ky < 0) { kx = -kx; ky = -ky; }
    const extra = Math.abs(kx) * labels.h.length * 0.22;
    items.push({ k: "text", at: rp([mm[0] + kx * (0.6 + extra), mm[1] + ky * 0.6]), text: labels.h });
  }
  if (legend.length) {
    const ys = items.flatMap((it) => (it.k === "polygon" ? it.points : it.k === "segment" ? [it.from, it.to] : it.k === "text" ? [it.at] : [])).map((pt) => pt[1]);
    const xs = items.flatMap((it) => (it.k === "polygon" ? it.points : it.k === "segment" ? [it.from, it.to] : it.k === "text" ? [it.at] : [])).map((pt) => pt[0]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    items.push({ k: "text", at: rp([cx, Math.max(...ys) + 1.6]), text: legend.join(";  ") + "  (Skizze, nicht maßstäblich)" });
  }
  return padLabels(fit(items, { margin: 1, keepLabels: true }));
}

// hoehensatz-bezeichnungen --------------------------------------------------------------------

function hoehensatzBezeichnungen(level: Level, rng: Rng): Draft {
  const [a, b] = retry(() => [randInt(rng, 4, 9), randInt(rng, 4, 9)], ([x, y]) => Math.abs(x - y) >= 1);
  if (level === 3) {
    const pool = shuffle(rng, ["d", "e", "f", "g", "k", "m", "n", "r", "s", "t", "u", "v", "w", "x", "y", "z"]);
    const [la, lb, lc, lh, lp, lq] = pool;
    const fig = altFig(a, b, rng, { a: la, b: lb, c: lc, h: lh, p: lp, q: lq }, true, false);
    const correctItems = [
      { option: `$${lh}^2 = ${lp} \\cdot ${lq}$`, correct: true, message: `Auch diese Gleichung gilt: Die Höhe ${lh} teilt die Hypotenuse in ${lp} und ${lq} – Höhensatz.` },
      { option: `$${la}^2 = ${lc} \\cdot ${lp}$`, correct: true, message: `Auch diese Gleichung gilt: ${lp} liegt an der Kathete ${la} – Kathetensatz.` },
      { option: `$${lb}^2 = ${lc} \\cdot ${lq}$`, correct: true, message: `Auch diese Gleichung gilt: ${lq} liegt an der Kathete ${lb} – Kathetensatz.` },
    ];
    const wrongItems = [
      { option: `$${la}^2 = ${lc} \\cdot ${lq}$`, correct: false, message: `Zur Kathete ${la} gehört der Abschnitt, der an ihr anliegt – das ist ${lp}.` },
      { option: `$${lh}^2 = ${lp} + ${lq}$`, correct: false, message: `Beim Höhensatz werden die Abschnitte multipliziert.` },
      { option: `$${lc}^2 = ${la} \\cdot ${lb}$`, correct: false, message: `Das Hypotenusenquadrat ist ${la}² + ${lb}², nicht ${la} · ${lb}.` },
    ];
    const picked = shuffle(rng, [
      ...sample(rng, correctItems, randInt(rng, 1, 3)),
      ...sample(rng, wrongItems, randInt(rng, 1, 2)),
    ]);
    return {
      steps: [st(
        "Wähle alle Gleichungen, die für diese Figur gelten.",
        [fig, multiWith(rng, picked, true)],
        `Die Höhe steht senkrecht auf ${lc}, die Abschnitte ${lp} und ${lq} liegen auf ${lc}. Welcher Abschnitt grenzt an ${la}?`,
        `Höhensatz ${lh}² = ${lp} · ${lq}; Kathetensatz ${la}² = ${lc} · ${lp} und ${lb}² = ${lc} · ${lq}.`,
        [
          W("Rollen", `Hypotenuse ${lc}, Katheten ${la} und ${lb}, Höhe ${lh}, Abschnitte ${lp} (an ${la}) und ${lq} (an ${lb}).`),
          W("Höhensatz", "Höhe² = Produkt der Abschnitte", [`${lh}² = ${lp} · ${lq}`]),
          W("Kathetensatz", "Kathete² = Hypotenuse · anliegender Abschnitt", [`${la}² = ${lc} · ${lp}`, `${lb}² = ${lc} · ${lq}`]),
        ],
      )],
    };
  }
  const nums = shuffle(rng, ["1", "2", "3"]);
  const fig = altFig(a, b, rng, { a: "a", b: "b", c: "c", h: nums[2], p: nums[0], q: nums[1] }, level === 2);
  const right = ["p", "q", "h"];
  const left = ["Strecke 1", "Strecke 2", "Strecke 3"];
  const answer = left.map((_, i) => right[nums.indexOf(String(i + 1))] === "p" ? 0 : right[nums.indexOf(String(i + 1))] === "q" ? 1 : 2);
  const iP = answer.indexOf(0), iQ = answer.indexOf(1), iH = answer.indexOf(2);
  return {
    steps: [st(
      "Ordne den Strecken 1, 2 und 3 die Bezeichnungen p, q und h zu.",
      [fig, {
        t: "match", left, right, answer,
        mistakes: [
          { left: iP, right: 1, message: `Strecke ${iP + 1} ist der Abschnitt an der Kathete a: p. q liegt an der Kathete b.` },
          { left: iQ, right: 0, message: `Strecke ${iQ + 1} ist der Abschnitt an der Kathete b: q. p liegt an der Kathete a.` },
          { left: iH, right: 0, message: `Strecke ${iH + 1} steht senkrecht auf c – das ist die Höhe h, kein Abschnitt.` },
          { left: iH, right: 1, message: `Strecke ${iH + 1} steht senkrecht auf c – das ist die Höhe h, kein Abschnitt.` },
          { left: iP, right: 2, message: `Strecke ${iP + 1} liegt auf c – das ist der Abschnitt p. Die Höhe h steht senkrecht auf c.` },
          { left: iQ, right: 2, message: `Strecke ${iQ + 1} liegt auf c – das ist der Abschnitt q. Die Höhe h steht senkrecht auf c.` },
        ],
      }],
      "Der Abschnitt an der Kathete a heißt p, der an b heißt q. Welche Strecke steht senkrecht auf c?",
      `Strecke ${iP + 1} = p (an a), Strecke ${iQ + 1} = q (an b), Strecke ${iH + 1} = h.`,
      [
        W("Höhe", `Strecke ${iH + 1} steht senkrecht auf c – das ist h.`),
        W("Abschnitte", `Strecke ${iP + 1} liegt auf c neben der Kathete a: p. Strecke ${iQ + 1} liegt neben b: q.`),
      ],
    )],
  };
}

// hoehensatz-berechnen ------------------------------------------------------------------------

/** Verstehens-Item in L1: typischen Fehler prüfen („stimmt das?“) */
function hoehenStimmt(rng: Rng): Draft {
  const unit = pick(rng, UNITS);
  const [p, q] = pick(rng, [[2, 8], [4, 9], [3, 12], [5, 20], [8, 18]] as [number, number][]);
  const [pp, qq] = chance(rng, 0.5) ? [p, q] : [q, p];
  const h = Math.sqrt(pp * qq);
  const fig = altFig(Math.sqrt((pp + qq) * pp), Math.sqrt((pp + qq) * qq), rng, { p: `p = ${u(pp, unit)}`, q: `q = ${u(qq, unit)}`, h: "h" }, false);
  return {
    steps: [st(
      `Max behauptet: „$h = p \\cdot q$, hier also $h = ${fmt(pp)} \\cdot ${fmt(qq)} = ${uTex(pp * qq, unit)}$.“ Stimmt das?`,
      [fig, choiceWith(rng, "stimmt nicht", [
        { option: "stimmt", message: `Max hat h² berechnet. Aus h² = p · q folgt h = √(${u(pp, unit)} · ${u(qq, unit)}) = ${u(h, unit)} – die Wurzel fehlt.` },
      ])],
      `Max rechnet ${fmt(pp)} · ${fmt(qq)}. Ist das für sich schon die Höhe h?`,
      `h² = ${u(pp, unit)} · ${u(qq, unit)} = ${sqA(h, unit)}, also h = ${u(h, unit)}. Max hat die Wurzel vergessen.`,
      [
        W("Höhensatz", "Höhe² = Produkt der Abschnitte", [`h² = ${u(pp, unit)} · ${u(qq, unit)} = ${sqA(h, unit)}`]),
        W("Wurzel", "Gesucht ist die Länge h.", [`h = ${u(h, unit)}`]),
      ],
    )],
  };
}

function hoehensatzBerechnen(level: Level, rng: Rng): Draft {
  const unit = pick(rng, UNITS);
  if (level === 1) {
    if (chance(rng, 0.25)) return hoehenStimmt(rng);
    const { p, q, h } = retry(() => {
      const k = pick(rng, [1, 1, 2, 3]), s = randInt(rng, 1, 5), t = randInt(rng, 1, 6);
      return { p: k * s * s, q: k * t * t, h: k * s * t };
    }, (v) => v.p !== v.q && v.p + v.q <= 60 && v.p >= 1 && Math.min(v.p, v.q) / Math.max(v.p, v.q) > 0.2);
    const a = Math.sqrt((p + q) * p), b = Math.sqrt((p + q) * q);
    const fig = altFig(a, b, rng, { p: `p = ${u(p, unit)}`, q: `q = ${u(q, unit)}`, h: "h" }, false);
    const acc = `x = ${p} or x = ${q}`;
    const node = m`h^2 = ${nu(p, "", [], { accept: acc, distinct: "pq" })} \cdot ${nu(q, "", [], { accept: acc, distinct: "pq" })} = ${nu(p * q, "", [mk(p + q, "Beim Höhensatz werden p und q multipliziert.")])}`;
    return {
      steps: [st(
        "Setze in den Höhensatz ein und berechne die Höhe h.",
        [fig, node, text("h = ", nu(h, unit, [mk(p * q, "Das ist h². Zieh noch die Wurzel."), ...(Number.isInteger((p + q) / 2) ? [mk((p + q) / 2, "Nutze den Höhensatz h² = p · q.")] : [])]))],
        `Im Bild sind p = ${u(p, unit)} und q = ${u(q, unit)}. Was setzt du in h² = p · q ein?`,
        `h² = ${u(p, unit)} · ${u(q, unit)} = ${u(p * q, `${unit}²`)}, h = √(${u(p * q, `${unit}²`)}) = ${u(h, unit)}`,
        [
          W("Höhensatz", "", ["h² = p · q"]),
          W("Einsetzen", "", [`h² = ${u(p, unit)} · ${u(q, unit)} = ${u(p * q, `${unit}²`)}`, `h = √(${u(p * q, `${unit}²`)}) = ${u(h, unit)}`]),
        ],
      )],
    };
  }
  if (level === 2) {
    const { p, q, h } = retry(() => {
      const k = pick(rng, [1, 2, 3, 0.5]), s = randInt(rng, 1, 5), t = randInt(rng, 1, 6);
      return { p: clean(k * s * s), q: clean(k * t * t), h: clean(k * s * t) };
    }, (v) => v.p !== v.q && v.p + v.q <= 60 && Math.min(v.p, v.q) / Math.max(v.p, v.q) > 0.2);
    const seekP = chance(rng, 0.5);
    const known = seekP ? q : p, sought = seekP ? p : q;
    const sn = seekP ? "p" : "q", kn = seekP ? "q" : "p";
    const a = Math.sqrt((p + q) * p), b = Math.sqrt((p + q) * q);
    const fig = altFig(a, b, rng, { h: `h = ${u(h, unit)}`, p: seekP ? "p" : `p = ${u(p, unit)}`, q: seekP ? `q = ${u(q, unit)}` : "q" }, true);
    const hintRetry = known === 1 ? undefined : `h² = ${fmt(h)}² = ${sqA(h, unit)}, und ${kn} = ${u(known, unit)}. Was folgt aus h² = p · q für ${sn}?`;
    return {
      steps: [{
        ...st(
        `Berechne den Hypotenusenabschnitt ${sn} mit dem Höhensatz.`,
        [fig, text(`${sn} = `, nu(sought, unit, [
          mk(h * h * known, `Aus h² = p · q folgt ${sn} = h² : ${kn}.`),
          mk(h / known, "Rechne mit h², nicht mit h."),
          mk(h * h - known, "Beim Höhensatz wird multipliziert – umgekehrt also geteilt, nicht subtrahiert."),
        ], { decimal: true }))],
        `Bekannt sind h = ${u(h, unit)} und ${kn} = ${u(known, unit)}. Wie stellst du h² = p · q nach ${sn} um?`,
        `${sn} = h² : ${kn} = ${sqA(h, unit)} : ${u(known, unit)} = ${u(sought, unit)}`,
        [
          W("Umstellen", "", ["h² = p · q", `${sn} = h² : ${kn}`]),
          W("Einsetzen", "", [`${sn} = ${sqL(h, unit)} : ${u(known, unit)} = ${sqA(h, unit)} : ${u(known, unit)} = ${u(sought, unit)}`]),
        ],
        ),
        hintRetry,
      }],
    };
  }
  const [c, q] = retry(() => { const cc = dec(rng, 6, 20, 1); return [cc, dec(rng, cc * 0.2, cc * 0.8, 1)]; }, ([cc, qq]) => !isSquare(Math.round((cc - qq) * qq * 100)));
  const p = clean(c - q);
  const h = Math.sqrt(p * q);
  const digits = 1;
  const a = Math.sqrt(c * p), b = Math.sqrt(c * q);
  if (chance(rng, 0.25)) {
    const fig = altFig(a, b, rng, { c: `c = ${u(c, unit)}`, q: `q = ${u(q, unit)}`, p: "p", h: "h" }, true);
    return {
      steps: [st(
        `Max behauptet: „$h = p \\cdot q$, hier also $h = ${uTex(p, unit)} \\cdot ${uTex(q, unit)} = ${uTex(clean(p * q), unit)}$.“ Stimmt das?`,
        [fig, choiceWith(rng, "stimmt nicht", [
          { option: "stimmt", message: `h² = p · q, also h = √(${u(p, unit)} · ${u(q, unit)}) ≈ ${fr(h, 1)} ${unit} – die Wurzel fehlt.` },
        ])],
        `Rechne Max' Ansatz nach: Was ergibt ${u(p, unit)} · ${u(q, unit)}, was ergibt h? Vergleiche beide Werte.`,
        `h = √(${u(p, unit)} · ${u(q, unit)}) = √(${sqA(h, unit)}) ≈ ${fr(h, 1)} ${unit}; p · q ist h², nicht h.`,
        [
          W("Höhensatz", "", [`h² = p · q = ${u(p, unit)} · ${u(q, unit)}`]),
          W("Wurzel", "", [`h ≈ ${fr(h, 1)} ${unit}`]),
        ],
      )],
    };
  }
  const fig = altFig(a, b, rng, { c: `c = ${u(c, unit)}`, q: `q = ${u(q, unit)}`, p: "p", h: "h" }, true);
  return {
    steps: [st(
      `Berechne erst p und dann die Höhe h; runde h ${roundWord(digits)}.`,
      [fig, text("p = ", nu(p, unit, [mk(c + q, "p und q ergeben zusammen c – subtrahiere.")], { decimal: true })), text("h ≈ ", rd(h, digits, unit, [
        mk(Math.sqrt(c * q), "c · q gehört zum Kathetensatz. Für h brauchst du p · q."),
        mk(p * q, "Das ist h². Zieh noch die Wurzel."),
        mk(Math.sqrt(c * p), "Das ist die Kathete a. Für h brauchst du p · q."),
      ]))],
      `Bekannt sind c = ${u(c, unit)} und q = ${u(q, unit)}. Wie kommst du daraus zuerst auf p?`,
      `p = ${u(c, unit)} − ${u(q, unit)} = ${u(p, unit)}; h = √(${u(p, unit)} · ${u(q, unit)}) = √(${u(clean(p * q), `${unit}²`)}) ≈ ${fr(h, digits)} ${unit}`,
      [
        W("Abschnitt p", "", [`p = c − q = ${u(c, unit)} − ${u(q, unit)} = ${u(p, unit)}`]),
        W("Höhensatz", "", [`h² = p · q = ${u(p, unit)} · ${u(q, unit)} = ${u(clean(p * q), `${unit}²`)}`, `h = √(${u(clean(p * q), `${unit}²`)}) ≈ ${fr(h, digits)} ${unit}`]),
      ],
    )],
  };
}

// kathetensatz-berechnen ----------------------------------------------------------------------

function kathetensatzBerechnen(level: Level, rng: Rng): Draft {
  const unit = pick(rng, UNITS);
  const gen = () => retry(() => {
    const k = pick(rng, [1, 1, 2, 3, 0.5]), s = randInt(rng, 1, 5), t = randInt(rng, 2, 7);
    return { p: clean(k * s * s), c: clean(k * t * t), a: clean(k * s * t) };
  }, (v) => v.p < v.c * 0.82 && v.p > v.c * 0.18 && v.c <= 60);
  if (level === 1) {
    if (chance(rng, 0.25)) {
      const { p, c, a } = gen();
      const q = clean(c - p);
      const b = Math.sqrt(c * q);
      const fig = altFig(a, b, rng, { a: "a", c: `c = ${u(c, unit)}`, p: `p = ${u(p, unit)}` }, false);
      return {
        steps: [st(
          "Welche Gleichung gehört zum Kathetensatz für die Kathete a?",
          [fig, choiceWith(rng, "$a^2 = c \\cdot p$", [
            { option: "$a^2 = c \\cdot q$", message: "Zu a gehört der Abschnitt p, der an a anliegt." },
            { option: "$a^2 = c + p$", message: "Der Kathetensatz multipliziert Hypotenuse und Abschnitt." },
            { option: "$a^2 = c^2 + p^2$", message: "Das ist nicht der Kathetensatz: a² ist so groß wie das Rechteck c · p." },
          ])],
          `Im Bild sind c = ${u(c, unit)} und p = ${u(p, unit)}. Welcher Abschnitt grenzt direkt an die Kathete a?`,
          "a² = c · p (p liegt an a).",
          [W("Kathetensatz", "Kathetenquadrat = Hypotenuse · anliegender Abschnitt.", ["a² = c · p"])],
        )],
      };
    }
    const { p, c, a } = gen();
    const q = clean(c - p);
    const b = Math.sqrt(c * q);
    const fig = altFig(a, b, rng, { c: `c = ${u(c, unit)}`, p: `p = ${u(p, unit)}`, a: "a" }, false);
    return {
      steps: [st(
        "Berechne mit dem Kathetensatz erst ¤a^2¤ und dann die Kathete ¤a¤.",
        [fig, text("¤a^2 =¤ ", nu(a * a, `${unit}²`, [mk(c * q, "Zur Kathete a gehört der Abschnitt p, der an ihr anliegt."), mk(c + p, "Beim Kathetensatz wird multipliziert: a² = c · p."), mk(c * c - p * p, "Das ist der Satz des Pythagoras mit falschen Seiten – nutze a² = c · p.")], { decimal: true })),
          text("a = ", nu(a, unit, [mk(a * a, "Das ist a². Zieh noch die Wurzel."), mk(Math.sqrt(c * q), "Das ist b. Für a brauchst du p.")], { decimal: true }))],
        `Der Abschnitt p grenzt an die Kathete a. Wie hängen a², c und p zusammen?`,
        `a² = ${u(c, unit)} · ${u(p, unit)} = ${u(clean(a * a), `${unit}²`)}, a = √(${u(clean(a * a), `${unit}²`)}) = ${u(a, unit)}`,
        [
          W("Kathetensatz", "Das Quadrat über einer Kathete ist so groß wie das Rechteck aus Hypotenuse und anliegendem Abschnitt.", ["a² = c · p"]),
          W("Einsetzen", "", [`a² = ${u(c, unit)} · ${u(p, unit)} = ${u(clean(a * a), `${unit}²`)}`, `a = √(${u(clean(a * a), `${unit}²`)}) = ${u(a, unit)}`]),
        ],
      )],
    };
  }
  if (level === 2) {
    const { p, c, a } = gen();
    const q = clean(c - p);
    const b = Math.sqrt(c * q);
    const seekC = chance(rng, 0.5);
    const fig = altFig(a, b, rng, { a: `a = ${u(a, unit)}`, c: seekC ? "c" : `c = ${u(c, unit)}`, p: seekC ? `p = ${u(p, unit)}` : "p" }, true);
    const sought = seekC ? c : p, sn = seekC ? "c" : "p", kn = seekC ? "p" : "c", known = seekC ? p : c;
    const hintRetry = clean(a * a) === clean(sought)
      ? `Teile a² durch die bekannte Länge ${kn}. Setze a = ${u(a, unit)} ein.`
      : `a² = ${fmt(a)}² = ${sqA(a, unit)}, und ${kn} = ${u(known, unit)}. Was folgt aus a² = c · p für ${sn}?`;
    return {
      steps: [{
        ...st(
        `Berechne ${seekC ? "die Hypotenuse c" : "den Hypotenusenabschnitt p"} mit dem Kathetensatz.`,
        [fig, text(`${sn} = `, nu(sought, unit, [
          mk(a * a * known, `Aus a² = c · p folgt ${sn} = a² : ${kn}.`),
          mk(a / known, "Rechne mit a², nicht mit a."),
          mk(a * a - known, "Beim Kathetensatz wird multipliziert – umgekehrt also geteilt."),
        ], { decimal: true }))],
        `Bekannt sind a = ${u(a, unit)} und ${kn} = ${u(known, unit)}. Wie kommst du mit dem Kathetensatz auf ${sn}?`,
        `${sn} = a² : ${kn} = ${sqA(a, unit)} : ${u(known, unit)} = ${u(sought, unit)}`,
        [
          W("Umstellen", "", ["a² = c · p", `${sn} = a² : ${kn}`]),
          W("Einsetzen", "", [`${sn} = ${sqL(a, unit)} : ${u(known, unit)} = ${sqA(a, unit)} : ${u(known, unit)} = ${u(sought, unit)}`]),
        ],
        ),
        hintRetry,
      }],
    };
  }
  const [c, p] = retry(() => { const cc = dec(rng, 6, 20, 1); return [cc, dec(rng, cc * 0.15, cc * 0.8, 1)]; }, ([cc, pp]) => !isSquare(Math.round(cc * (cc - pp) * 100)) && Math.abs(Math.sqrt(cc * pp) - Math.sqrt(cc * (cc - pp))) >= 0.3);
  const q = clean(c - p);
  const b = Math.sqrt(c * q), a = Math.sqrt(c * p);
  const digits = 1;
  if (chance(rng, 0.25)) {
    const fig = altFig(a, b, rng, { c: `c = ${u(c, unit)}`, p: `p = ${u(p, unit)}`, q: "q", b: "b" }, true);
    return {
      steps: [st(
        `Tom behauptet: „$b^2 = c \\cdot p$, hier also $b^2 = ${uTex(c, unit)} \\cdot ${uTex(p, unit)} = ${uTex(clean(c * p), `${unit}²`)}$.“ Stimmt das?`,
        [fig, choiceWith(rng, "stimmt nicht", [
          { option: "stimmt", message: `Zu b gehört der Abschnitt q: b² = c · q = ${u(c, unit)} · ${u(q, unit)} = ${u(clean(c * q), `${unit}²`)}.` },
        ])],
        `Prüfe an der Figur, welcher Abschnitt an b liegt. Setze ihn in b² = c · q ein und vergleiche mit Toms Zahl.`,
        `b² = c · q = ${u(c, unit)} · ${u(q, unit)} = ${u(clean(c * q), `${unit}²`)}; c · p wäre a².`,
        [
          W("Kathetensatz", "q liegt an b.", [`b² = c · q`]),
          W("Rechnung", "", [`b² = ${u(c, unit)} · ${u(q, unit)} = ${u(clean(c * q), `${unit}²`)}`]),
        ],
      )],
    };
  }
  const fig = altFig(a, b, rng, { c: `c = ${u(c, unit)}`, p: `p = ${u(p, unit)}`, q: "q", b: "b" }, true);
  return {
    steps: [st(
      `Berechne erst q und dann die Kathete b; runde b ${roundWord(digits)}.`,
      [fig, text("q = ", nu(q, unit, [mk(c + p, "p und q ergeben zusammen c – subtrahiere.")], { decimal: true })), text("b ≈ ", rd(b, digits, unit, [
        mk(a, "Das ist a. Zur Kathete b gehört der Abschnitt q."),
        mk(c * q, "Das ist b². Zieh noch die Wurzel."),
        mk(Math.sqrt(p * q), "Das ist die Höhe h (Höhensatz). Für b brauchst du c · q."),
      ]))],
      `Bekannt sind c = ${u(c, unit)} und p = ${u(p, unit)}. Wie lang ist dann q, bevor du b berechnest?`,
      `q = ${u(c, unit)} − ${u(p, unit)} = ${u(q, unit)}; b = √(${u(c, unit)} · ${u(q, unit)}) = √(${u(clean(c * q), `${unit}²`)}) ≈ ${fr(b, digits)} ${unit}`,
      [
        W("Abschnitt q", "", [`q = c − p = ${u(c, unit)} − ${u(p, unit)} = ${u(q, unit)}`]),
        W("Kathetensatz", "q liegt an b.", [`b² = c · q = ${u(c, unit)} · ${u(q, unit)} = ${u(clean(c * q), `${unit}²`)}`, `b = √(${u(clean(c * q), `${unit}²`)}) ≈ ${fr(b, digits)} ${unit}`]),
      ],
    )],
  };
}

// satzgruppe-waehlen --------------------------------------------------------------------------

type Key = "a" | "b" | "c" | "p" | "q" | "h";
const THM = ["Satz des Pythagoras", "Höhensatz", "Kathetensatz"];
const COMBOS: { given: [Key, Key]; sought: Key; thm: 0 | 1 | 2; formula: string }[] = [
  { given: ["a", "b"], sought: "c", thm: 0, formula: "c² = a² + b²" },
  { given: ["a", "c"], sought: "b", thm: 0, formula: "b² = c² − a²" },
  { given: ["b", "c"], sought: "a", thm: 0, formula: "a² = c² − b²" },
  { given: ["h", "p"], sought: "a", thm: 0, formula: "a² = h² + p²" },
  { given: ["h", "q"], sought: "b", thm: 0, formula: "b² = h² + q²" },
  { given: ["a", "p"], sought: "h", thm: 0, formula: "h² = a² − p²" },
  { given: ["b", "q"], sought: "h", thm: 0, formula: "h² = b² − q²" },
  { given: ["p", "q"], sought: "h", thm: 1, formula: "h² = p · q" },
  { given: ["h", "p"], sought: "q", thm: 1, formula: "q = h² : p" },
  { given: ["h", "q"], sought: "p", thm: 1, formula: "p = h² : q" },
  { given: ["c", "p"], sought: "a", thm: 2, formula: "a² = c · p" },
  { given: ["c", "q"], sought: "b", thm: 2, formula: "b² = c · q" },
  { given: ["a", "p"], sought: "c", thm: 2, formula: "c = a² : p" },
  { given: ["b", "q"], sought: "c", thm: 2, formula: "c = b² : q" },
  { given: ["a", "c"], sought: "p", thm: 2, formula: "p = a² : c" },
  { given: ["b", "c"], sought: "q", thm: 2, formula: "q = b² : c" },
];

function satzgruppeWaehlen(level: Level, rng: Rng): Draft {
  const unit = pick(rng, UNITS);
  const T = niceTri(rng, 60);
  if (level === 3) {
    const pairs: [Key, Key][] = [["p", "q"], ["a", "b"], ["c", "p"], ["a", "c"], ["h", "p"], ["a", "p"], ["h", "q"], ["b", "q"], ["c", "q"]];
    const given = pick(rng, pairs);
    const keys: Key[] = ["a", "b", "c", "p", "q", "h"];
    const fig = altFig(T.a, T.b, rng, { a: "a", b: "b", c: "c", h: "h", p: "p", q: "q" }, true);
    const firstLines: Record<string, { t: string; c: string }> = {
      pq: { t: "Höhensatz", c: `h² = p · q = ${u(T.p, unit)} · ${u(T.q, unit)} = ${sqA(T.h, unit)} → h = ${u(T.h, unit)}` },
      ab: { t: "Satz des Pythagoras", c: `c² = a² + b² = ${sqA(T.a, unit)} + ${sqA(T.b, unit)} = ${sqA(T.c, unit)} → c = ${u(T.c, unit)}` },
      cp: { t: "Kathetensatz", c: `a² = c · p = ${u(T.c, unit)} · ${u(T.p, unit)} = ${sqA(T.a, unit)} → a = ${u(T.a, unit)}` },
      ac: { t: "Satz des Pythagoras", c: `b² = c² − a² = ${sqA(T.c, unit)} − ${sqA(T.a, unit)} = ${sqA(T.b, unit)} → b = ${u(T.b, unit)}` },
      hp: { t: "Höhensatz", c: `q = h² : p = ${sqA(T.h, unit)} : ${u(T.p, unit)} = ${u(T.q, unit)}` },
      ap: { t: "Satz des Pythagoras", c: `h² = a² − p² = ${sqA(T.a, unit)} − ${sqA(T.p, unit)} = ${sqA(T.h, unit)} → h = ${u(T.h, unit)}` },
      hq: { t: "Höhensatz", c: `p = h² : q = ${sqA(T.h, unit)} : ${u(T.q, unit)} = ${u(T.p, unit)}` },
      bq: { t: "Satz des Pythagoras", c: `h² = b² − q² = ${sqA(T.b, unit)} − ${sqA(T.q, unit)} = ${sqA(T.h, unit)} → h = ${u(T.h, unit)}` },
      cq: { t: "Kathetensatz", c: `b² = c · q = ${u(T.c, unit)} · ${u(T.q, unit)} = ${sqA(T.b, unit)} → b = ${u(T.b, unit)}` },
    };
    const first = firstLines[[given[0], given[1]].sort().join("")];
    return {
      steps: [st(
        `Gegeben sind ${given[0]} = ${u(T[given[0]], unit)} und ${given[1]} = ${u(T[given[1]], unit)}. Berechne alle anderen Größen.`,
        [fig, { t: "table", head: keys.map((k) => [k]), rows: [keys.map((k) => (given.includes(k) ? [fmt(T[k])] : [nu(T[k], "", [], { decimal: true })]))] }, text(`(alle Längen in ${unit})`)],
        `Bekannt sind ${given[0]} = ${u(T[given[0]], unit)} und ${given[1]} = ${u(T[given[1]], unit)}. Welche Gleichung enthält nur noch eine Unbekannte?`,
        keys.map((k) => `${k} = ${fmt(T[k])}`).join(", "),
        [
          W("Plan", "Mit jeder neu berechneten Größe wird die nächste Gleichung lösbar."),
          W("Erste Rechnung", first.t, [first.c]),
          W("Werte", "", keys.map((k) => `${k} = ${fmt(T[k])} ${unit}`)),
          W("Probe", "", [`h² = p · q: ${sqA(T.h, unit)} = ${u(T.p, unit)} · ${u(T.q, unit)}`, `a² + b² = c²: ${sqA(T.a, unit)} + ${sqA(T.b, unit)} = ${sqA(T.c, unit)}`]),
        ],
      )],
    };
  }
  const thm = pick(rng, [0, 1, 2]);
  const combo = pick(rng, COMBOS.filter((cb) => cb.thm === thm));
  const [g1, g2] = combo.given;
  const labels: Partial<Record<Key, string>> = {};
  for (const k of ["a", "b", "c", "h", "p", "q"] as Key[]) labels[k] = k === g1 || k === g2 ? `${k} = ${u(T[k], unit)}` : k === combo.sought ? `${k} = ?` : "";
  const fig = altFig(T.a, T.b, rng, { a: labels.a || undefined, b: labels.b || undefined, c: labels.c || undefined, h: labels.h || undefined, p: labels.p || undefined, q: labels.q || undefined }, true);
  const wrongMsg: Record<number, string> = {
    0: "Der Satz des Pythagoras braucht zwei Seiten eines rechtwinkligen Dreiecks – hier nicht direkt anwendbar.",
    1: "Der Höhensatz verbindet h mit p und q.",
    2: "Der Kathetensatz verbindet eine Kathete mit c und dem anliegenden Abschnitt.",
  };
  const choice: Content = {
    t: "choice", options: THM, answer: [combo.thm],
    mistakes: [0, 1, 2].filter((i) => i !== combo.thm).map((i) => ({ option: i, message: wrongMsg[i] })),
  };
  const s1 = st(
    `Gegeben: ${g1} = ${u(T[g1], unit)}, ${g2} = ${u(T[g2], unit)}. Gesucht: ${combo.sought}. Welcher Satz führt direkt zum Ziel?`,
    [fig, choice],
    `Prüfe die Formeln mit ${g1} = ${u(T[g1], unit)} und ${g2} = ${u(T[g2], unit)}. In welcher kommt ${combo.sought} ohne vierte Größe vor?`,
    `${THM[combo.thm]}: ${combo.formula}`,
    [
      W("Gegeben und gesucht", `Gegeben sind ${g1} = ${u(T[g1], unit)} und ${g2} = ${u(T[g2], unit)}, gesucht ist ${combo.sought}. Ich suche eine Formel, in der genau diese drei Größen vorkommen.`),
      W("Die drei Sätze", "Jeder Satz verbindet bestimmte Größen.", ["Satz des Pythagoras: Seiten eines rechtwinkligen Dreiecks, z. B. a² + b² = c² oder a² = h² + p²", "Höhensatz: h² = p · q", "Kathetensatz: a² = c · p und b² = c · q"]),
      W("Passende Formel", `${g1}, ${g2} und ${combo.sought} kommen zusammen vor in ${combo.formula}. Das ist eine Formel des Satzes: ${THM[combo.thm]}.`, [combo.formula]),
      W("Ergebnis", `Der ${THM[combo.thm]} führt direkt zum Ziel, denn die anderen beiden Sätze haben keine Formel, die genau ${g1}, ${g2} und ${combo.sought} enthält.`),
    ],
  );
  if (level === 1) return { steps: [s1] };
  const ans = T[combo.sought];
  // Formel mit eingesetzten Zahlen, z. B. „h² = 32 · 18 = 576“
  const rhs = combo.formula.split(" = ")[1].replace(/\b([abcpqh])\b/g, (_, k: Key) => fmt(T[k]));
  const rhsVal = combo.formula.includes(" : ") || combo.formula.startsWith(`${combo.sought} =`) ? ans : clean(ans * ans);
  const filled = `${combo.formula.split(" = ")[0]} = ${rhs} = ${fmt(clean(rhsVal))}`;
  const hintRetry = combo.formula.includes(" : ")
    ? (() => {
        const [num, den] = combo.formula.split(" = ")[1].split(" : ");
        const key = num.replace("²", "") as Key;
        return `${num} = ${fmt(T[key])}² = ${sqA(T[key], unit)}, und ${den} = ${u(T[den as Key], unit)}. Was folgt aus ${combo.formula} für ${combo.sought}?`;
      })()
    : `${combo.formula} = ${combo.formula.split(" = ")[1].replace(/\b([abcpqh])\b/g, (_, k: Key) => u(T[k], unit))} = ${u(clean(rhsVal), `${unit}²`)}. Was musst du mit ${combo.sought}² tun, um ${combo.sought} zu erhalten?`;
  const s2 = {
    ...st(
    `Berechne ${combo.sought}.`,
    [text(`${combo.sought} = `, nu(ans, unit, [mk(clean(ans * ans), `Das ist ${combo.sought}². Zieh noch die Wurzel.`)], { decimal: true }))],
    `Setze ${g1} = ${u(T[g1], unit)} und ${g2} = ${u(T[g2], unit)} in ${combo.formula} ein. Was ergibt die rechte Seite?`,
    `${combo.formula}: ${filled} → ${combo.sought} = ${u(ans, unit)}`,
    [
      W("Formel", `${THM[combo.thm]}`, [combo.formula]),
      W("Einsetzen", `${g1} = ${u(T[g1], unit)}, ${g2} = ${u(T[g2], unit)}`, [filled, `${combo.sought} = ${u(ans, unit)}`]),
    ],
    ),
    hintRetry,
  };
  return { steps: [s1, s2] };
}

// hoehensatz-flaeche-verwandeln ---------------------------------------------------------------

/** Rechteck p × q in ein flächengleiches Quadrat verwandeln (Höhensatz) – Schritte für die Bildkarten, Punkte aus Schnitten berechnet */
function hoehenDef(p: number, q: number): Pick<ConstrContent, "steps" | "given"> {
  const h = Math.sqrt(p * q);
  // Quadrat zur Seite mit mehr Platz (bei p > q liegt E sonst hinter B)
  const sx = p > q ? -1 : 1;
  const P = (id: string, at: Pt, label?: string, labelAt?: "s" | "n" | "nw" | "ne"): ConstrElem => ({ k: "pt", id, at, ...(label ? { label } : { dot: false }), ...(labelAt ? { labelAt } : {}) });
  return {
    steps: [
      { text: "Strecke AB = p + q, D bei AD = p", add: [P("A", [0, 0], "A"), P("B", [p + q, 0], "B"), P("D", [p, 0], "D", "s"), { k: "seg", id: "AD", from: "A", to: "D", label: "p" }, { k: "seg", id: "DB", from: "D", to: "B", label: "q" }] },
      { text: "Thaleskreis über AB", add: [{ k: "pt", id: "M", mid: ["A", "B"], dot: false }, { k: "circle", id: "th", center: "M", through: "A", arc: { from: 0, to: 180 } }] },
      { text: "Senkrechte in D", add: [{ k: "ray", id: "sk", from: "D", angle: 90, len: h + 1.2, dashed: true }, { k: "angle", at: "D", from: sx > 0 ? "B" : "A", to: 90, right: true }] },
      { text: "Schnittpunkt C, Höhe h = DC", add: [{ k: "pt", id: "C", cut: ["sk", "th"], label: "C", labelAt: sx > 0 ? "nw" : "ne" }, { k: "seg", from: "D", to: "C", label: "h" }] },
      { text: "Quadrat über DC", add: [P("E", [p + sx * h, 0]), P("F", [p + sx * h, h]), { k: "poly", pts: ["D", "E", "F", "C"], fill: true }] },
    ],
  };
}

function flaecheVerwandeln(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const nice = chance(rng, 0.5);
    const [p, q] = retry(() => [randInt(rng, 2, 12), randInt(rng, 2, 15)], ([x, y]) => x < y && isSquare(x * y) === nice);
    const A = p * q;
    const x = Math.sqrt(A);
    const ctx = pick(rng, [
      { c: "beet", t: `Ein rechteckiges Beet ist ${u(p, "m")} breit und ${u(q, "m")} lang. Ein quadratisches Beet soll genauso groß sein.`, u: "m" },
      { c: "karte", t: `Eine rechteckige Karte ist ${u(p, "cm")} breit und ${u(q, "cm")} lang. Eine quadratische Karte soll denselben Flächeninhalt haben.`, u: "cm" },
      { c: "rein", t: `Ein Rechteck hat die Seiten p = ${u(p, "cm")} und q = ${u(q, "cm")}. Es soll in ein flächengleiches Quadrat verwandelt werden.`, u: "cm" },
      { c: "tuch", t: `Ein rechteckiges Tuch ist ${u(p, "dm")} breit und ${u(q, "dm")} lang. Ein quadratisches Tuch soll genauso groß sein.`, u: "dm" },
    ]);
    const xg = nice ? nu(x, ctx.u, [mk(A, "Das ist der Flächeninhalt. Die Quadratseite ist seine Wurzel."), mk((p + q) / 2, `Nicht der Mittelwert: x² = ${fmt(p)} · ${fmt(q)}.`)]) : rd(x, 1, ctx.u, [mk(A, "Das ist der Flächeninhalt. Die Quadratseite ist seine Wurzel."), mk((p + q) / 2, `Nicht der Mittelwert: x² = ${fmt(p)} · ${fmt(q)}.`)]);
    return {
      context: ctx.c,
      steps: [st(
        `${ctx.t} Berechne die Seitenlänge x des Quadrats${nice ? "" : ` und runde ${roundWord(1)}.`}${nice ? "." : ""}`,
        [text("Flächeninhalt: ", nu(A, `${ctx.u}²`, [mk(2 * (p + q), "Das ist der Umfang. Gesucht ist der Flächeninhalt.")])), text("x ", nice ? "= " : "≈ ", xg)],
        `Das Rechteck ist ${u(p, ctx.u)} mal ${u(q, ctx.u)}. Was rechnest du, um seinen Flächeninhalt zu erhalten?`,
        `x² = ${u(p, ctx.u)} · ${u(q, ctx.u)} = ${u(A, `${ctx.u}²`)}, x = √(${u(A, `${ctx.u}²`)}) ${nice ? "=" : "≈"} ${nice ? u(x, ctx.u) : `${fr(x, 1)} ${ctx.u}`}`,
        [
          W("Flächeninhalt", "", [`${u(p, ctx.u)} · ${u(q, ctx.u)} = ${u(A, `${ctx.u}²`)}`]),
          W("Quadratseite", `Das Quadrat hat denselben Flächeninhalt: x² = ${u(p, ctx.u)} · ${u(q, ctx.u)}.`, [`x = √(${u(A, `${ctx.u}²`)}) ${nice ? "=" : "≈"} ${nice ? u(x, ctx.u) : `${fr(x, 1)} ${ctx.u}`}`]),
        ],
      )],
    };
  }
  const [p, q] = retry(() => [randInt(rng, 3, 13) / 2, randInt(rng, 4, 15) / 2], ([x, y]) => Math.abs(x - y) >= 1.5 && x + y <= 12 && !isSquare(Math.round(x * y * 4)));
  if (level === 2) {
    const steps = [
      `Zeichne eine Strecke AB der Länge ¤p + q = ${texNum(p + q)}\\,\\text{cm}¤ und markiere D mit ¤AD = ${texNum(p)}\\,\\text{cm}¤.`,
      "Konstruiere den Mittelpunkt M von AB und zeichne den Thaleskreis um M durch A und B.",
      "Errichte in D die Senkrechte zu AB.",
      "Der Schnittpunkt der Senkrechten mit dem Thaleskreis ist C; DC ist die Höhe h.",
      "Zeichne über DC das Quadrat mit der Seitenlänge h.",
    ];
    // Thaleskreis und Senkrechte in D sind gleichrangig (Reihenfolge egal)
    const order = retry(() => shuffle(rng, [0, 1, 2, 3, 4]), (o) => o.some((v, i) => v !== i) && !(o[0] === 0 && o[1] === 2 && o[2] === 1 && o[3] === 3 && o[4] === 4));
    const answer = [0, 1, 2, 3, 4].map((i) => order.indexOf(i));
    const sortNode: Content = { t: "sort", items: order.map((i) => steps[i]), answer, direction: "vom ersten bis zum letzten Schritt", groups: [[answer[1], answer[2]]],
      mistakes: [{ order: [0, 1, 2, 4, 3].map((i) => order.indexOf(i)), message: "Das Quadrat braucht die Seite h – erst muss C konstruiert sein." }] };
    // Bildkarten: jede Karte zeigt nur ihren Schritt, nie die fertige Konstruktion (Fingerabdruck wie die Textfassung)
    const names = ["Strecke AB, Punkt D", "Thaleskreis", "Senkrechte in D", "Punkt C, Höhe h", "Quadrat über DC"];
    return {
      steps: [st(
        `Ein Rechteck mit den Seiten p = ${fmt(p)} cm und q = ${fmt(q)} cm soll in ein flächengleiches Quadrat verwandelt werden. Bringe die Konstruktionsschritte in die richtige Reihenfolge.`,
        [keyLike({ ...sortNode, items: order.map((i) => names[i]), cards: constrCards(hoehenDef(p, q), order) } as Content, sortNode)],
        `D liegt ${fmt(p)} cm von A entfernt. Welche Bedeutung hat die Senkrechte in D für das gesuchte Quadrat?`,
        "Strecke p + q, Thaleskreis um den Mittelpunkt M und Senkrechte in D (beliebige Reihenfolge), Schnittpunkt C, Quadrat über DC.",
        steps.map((sv, i) => W(`Schritt ${i + 1}`, sv)),
      )],
    };
  }
  // Stufe 3: im Baukasten konstruieren (1 cm = 2 Kästchen)
  const y0 = p + q + 2;
  const A: Pt = [1, y0], B: Pt = [1 + 2 * (p + q), y0], D: Pt = [1 + 2 * p, y0], M: Pt = [1 + (p + q), y0];
  const r = p + q;
  const hK = 2 * Math.sqrt(p * q);
  const C: Pt = [D[0], clean(y0 - hK)];
  const top: Pt = [D[0], 1];
  return {
    steps: [
      { ...st(
        `Konstruiere zum Rechteck mit p = ${fmt(p)} cm und q = ${fmt(q)} cm den Punkt C: Zeichne den Thaleskreis über AB und setze C auf die Senkrechte in D.`,
        [{
          t: "figure", width: B[0] + 1, height: y0 + 1.5, grid: true,
          items: [
            { k: "segment", from: A, to: B },
            { k: "segment", from: D, to: top, dashed: true, color: "muted" },
            { k: "right-angle", at: D, a: B, b: top },
            { k: "point", at: A, label: "A" }, { k: "point", at: B, label: "B" }, { k: "point", at: D, label: "D" }, { k: "point", at: M, label: "M" },
            { k: "text", at: [(A[0] + D[0]) / 2, y0 + 0.9], text: "p" }, { k: "text", at: [(D[0] + B[0]) / 2, y0 + 0.9], text: "q" },
          ],
          compass: [{ gap: "circle", center: M, r, label: "Thaleskreis" }],
          place: [{ gap: "gridpoint", label: "C", answer: C, tolerance: 0.25 }],
        }],
        `D liegt ${fmt(p)} cm von A entfernt. Welchen Radius hat der Kreis um M, der durch A und B geht?`,
        `Kreis um M mit Radius ${fmt(p + q)} Kästchen (${fmt((p + q) / 2)} cm); C ist sein Schnittpunkt mit der Senkrechten in D.`,
        [
          W("Thaleskreis", "Mittelpunkt M, Radius MA = MB.", [`r = (p + q) : 2 = ${fmt((p + q) / 2)} cm`]),
          W("Punkt C", "Schnittpunkt des Kreises mit der Senkrechten in D. Das Dreieck ABC hat bei C einen rechten Winkel, DC ist die Höhe h."),
        ],
      ), hintRetry: `Von M bis A sind es ${fmt((p + q) / 2)} cm. So weit muss auch C von M entfernt sein.` },
      { ...st(
        `Wie lang ist die Quadratseite h = DC? Rechne mit dem Höhensatz und runde ${roundWord(1)}.`,
        [text("h ≈ ", rd(Math.sqrt(p * q), 1, "cm", [mk(p * q, "Das ist h². Zieh noch die Wurzel."), mk((p + q) / 2, "Das ist der Radius des Thaleskreises, nicht die Höhe.")]))],
        `Im Dreieck ABC ist DC die Höhe auf AB. Wie groß ist h², wenn D die Strecke in ${fmt(p)} cm und ${fmt(q)} cm teilt?`,
        `h = √(${u(p, "cm")} · ${u(q, "cm")}) = √(${u(p * q, "cm²")}) ≈ ${fr(Math.sqrt(p * q), 1)} cm`,
        [
          W("Höhensatz", "Im rechtwinkligen Dreieck ABC gilt: Die Höhe h im Quadrat ist gleich dem Produkt der beiden Hypotenusenabschnitte p und q.", [`h² = p · q`]),
          W("Einsetzen", `Hier ist p = ${u(p, "cm")} und q = ${u(q, "cm")}.`, [`h² = ${u(p, "cm")} · ${u(q, "cm")} = ${u(p * q, "cm²")}`]),
          W("Wurzel ziehen", "Gesucht ist h, nicht h². Deshalb ziehe ich die Wurzel.", [`h = √(${u(p * q, "cm²")}) ≈ ${fr(Math.sqrt(p * q), 1)} cm`]),
          W("Ergebnis", `Die Seite des flächengleichen Quadrats ist h ≈ ${fr(Math.sqrt(p * q), 1)} cm lang.`),
        ],
      ), hintRetry: `p · q = ${fmt(p)} · ${fmt(q)} = ${u(p * q, "cm²")}. Welche Seitenlänge hat ein Quadrat mit ${u(p * q, "cm²")} Fläche?` },
    ],
  };
}

// satzgruppe-begruenden -----------------------------------------------------------------------

function satzgruppeBegruenden(level: Level, rng: Rng): Draft {
  const [a, b] = retry(() => [randInt(rng, 4, 9), randInt(rng, 4, 9)], ([x, y]) => Math.abs(x - y) >= 1);
  const footName = pick(rng, ["D", "F", "H"]);
  const fig = altFig(a, b, rng, { a: "a", b: "b", c: "c", h: "h", p: "p", q: "q" }, level > 1);
  const foot = altitudeFoot(fig)!;
  {
    // Fußpunkt-Name innen neben dem rechten Winkel (zur Seite von B), außen liegen die Maßketten
    const Bc = cornerOf(fig, 1), Cc = cornerOf(fig, 2);
    const ub = [Bc[0] - foot[0], Bc[1] - foot[1]], uc = [Cc[0] - foot[0], Cc[1] - foot[1]];
    const lb = Math.hypot(ub[0], ub[1]) || 1, lc = Math.hypot(uc[0], uc[1]) || 1;
    fig.items.push({ k: "text", at: rp([foot[0] + (ub[0] / lb) * 0.7 + (uc[0] / lc) * 0.6, foot[1] + (ub[1] / lb) * 0.7 + (uc[1] / lc) * 0.6]), text: footName });
  }
  if (level === 1) {
    const left = shuffle(rng, [`Dreieck A${footName}C`, `Dreieck ${footName}BC`, "Dreieck ABC"]);
    const eqs = ["$b^2 = h^2 + q^2$", "$a^2 = h^2 + p^2$", "$a^2 + b^2 = c^2$"];
    const right = shuffle(rng, [...eqs, "$h^2 = a^2 + p^2$"]);
    const target: Record<string, string> = { [`Dreieck A${footName}C`]: eqs[0], [`Dreieck ${footName}BC`]: eqs[1], "Dreieck ABC": eqs[2] };
    const answer = left.map((l) => right.indexOf(target[l]));
    const iL = left.indexOf(`Dreieck A${footName}C`), iR = left.indexOf(`Dreieck ${footName}BC`);
    return {
      steps: [st(
        "Ordne jedem rechtwinkligen Dreieck die passende Gleichung nach dem Satz des Pythagoras zu.",
        [fig, {
          t: "match", left, right, answer,
          mistakes: [
            { left: iL, right: right.indexOf(eqs[1]), message: `Im Dreieck A${footName}C liegen b, h und q.` },
            { left: iR, right: right.indexOf(eqs[0]), message: `Im Dreieck ${footName}BC liegen a, h und p.` },
            { left: iR, right: right.indexOf("$h^2 = a^2 + p^2$"), message: `Die Hypotenuse von ${footName}BC ist a, nicht h.` },
          ],
        }],
        `Die Teildreiecke haben den rechten Winkel bei ${footName}, das große bei C. Welche Seite liegt jeweils gegenüber?`,
        `A${footName}C: b² = h² + q²; ${footName}BC: a² = h² + p²; ABC: a² + b² = c²`,
        [
          W("Teildreiecke", `A${footName}C und ${footName}BC haben den rechten Winkel bei ${footName}, ABC bei C.`),
          W("Gleichungen", "", [`b² = h² + q²`, `a² = h² + p²`, `a² + b² = c²`]),
        ],
      )],
    };
  }
  const V = ["c", "h", "p", "q"];
  const T = (ans: string, form?: TermGap["form"]) => termGap(ans, V, form ? { form } : {});
  const combos: number[][] = [];
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (let k = j + 1; k < 5; k++) combos.push([i, j, k]);
  if (level === 2) {
    const hoehe = chance(rng, 0.5);
    const cat = (parts: (string | MathSlot)[]) => {
      const strings: string[] = [""];
      const values: MathSlot[] = [];
      for (const part of parts) { if (typeof part === "string") strings[strings.length - 1] += part; else { values.push(part); strings.push(""); } }
      return m(Object.assign([...strings], { raw: [...strings] }) as unknown as TemplateStringsArray, ...values);
    };
    let lines: { l: (string | MathSlot)[]; r: (string | MathSlot)[] }[];
    let intro: string;
    if (hoehe) {
      const g = [T("p^2+2pq+q^2", "expanded"), T("2h^2+p^2+q^2"), T("2pq"), T("2h^2"), T("pq")];
      const pool = pick(rng, combos.filter((cb) => !(cb.includes(0) && cb.includes(1)) && !(cb.includes(2) && cb.includes(3))));
      const G = (i: number, fb: string) => (pool.includes(i) ? g[i] : fb);
      intro = "In den Teildreiecken gilt ¤a^2 = h^2 + p^2¤ und ¤b^2 = h^2 + q^2¤, im ganzen Dreieck ¤a^2 + b^2 = c^2 = (p + q)^2¤.";
      lines = [
        { l: ["(p + q)^2"], r: ["(h^2 + p^2) + (h^2 + q^2)"] },
        { l: [G(0, "p^2 + 2pq + q^2")], r: [G(1, "2h^2 + p^2 + q^2")] },
        { l: [G(2, "2pq")], r: [G(3, "2h^2")] },
        { l: ["h^2"], r: [G(4, "pq")] },
      ];
    } else {
      const useA = chance(rng, 0.5);
      const [K, s1, s2] = useA ? ["a", "p", "q"] : ["b", "q", "p"];
      const g = [T(`h^2+${s1}^2`), T(`pq`), termGap(`${s2}+${s1}`, V, { mistakes: [{ term: "c", message: "Stimmt – aber schreib hier noch p + q. Das c kommt erst in der nächsten Zeile.", remark: true }] }), T("c")];
      const pool = pick(rng, combos.filter((cb) => !cb.includes(4)));
      const G = (i: number, fb: string) => (pool.includes(i) ? g[i] : fb);
      intro = `Im Teildreieck gilt ${K}² = h² + ${s1}², nach dem Höhensatz h² = p · q, außerdem p + q = c.`;
      lines = [
        { l: [`${K}^2`], r: [G(0, `h^2 + ${s1}^2`)] },
        { l: [`${K}^2`], r: [G(1, "pq"), ` + ${s1}^2`] },
        { l: [`${K}^2`], r: [`${s1}(`, G(2, `${s2} + ${s1}`), ")"] },
        { l: [`${K}^2`], r: [`${s1} \\cdot `, G(3, "c")] },
      ];
    }
    return {
      steps: [st(
        hoehe ? "Ergänze die fehlenden Terme in der Begründung des Höhensatzes." : "Ergänze die fehlenden Terme in der Begründung des Kathetensatzes.",
        [fig, text(intro), chainTex(lines.map((ln) => ({ l: cat(ln.l), r: cat(ln.r) })))],
        hoehe
          ? "Im großen Dreieck gilt c² = (p + q)². Wie setzt du a² + b² aus den Teildreiecken ein?"
          : "Im Teildreieck gilt Kathete² = h² + Abschnitt². Was setzt du für h² ein?",
        hoehe ? "(p + q)² = 2h² + p² + q² → p² + 2pq + q² = 2h² + p² + q² → 2pq = 2h² → h² = pq" : "Einsetzen, h² = pq ersetzen, ausklammern, p + q = c.",
        hoehe
          ? [
            W("Einsetzen", "a² + b² durch die Teildreiecke ersetzen.", ["(p + q)² = 2h² + p² + q²"]),
            W("Ausmultiplizieren", "1. binomische Formel.", ["p² + 2pq + q² = 2h² + p² + q²"]),
            W("Vereinfachen", "p² + q² auf beiden Seiten abziehen, durch 2 teilen.", ["2pq = 2h²", "h² = pq"]),
          ]
          : [
            W("Teildreieck und Höhensatz", "h² durch pq ersetzen."),
            W("Ausklammern und c", "Den gemeinsamen Faktor ausklammern, die Summe p + q ist c."),
          ],
      )],
    };
  }
  // Stufe 3: falscher Schritt, danach ordnen
  const hoehe = chance(rng, 0.5);
  const good = hoehe
    ? [
      "In den Teildreiecken gilt $a^2 = h^2 + p^2$ und $b^2 = h^2 + q^2$.",
      "Addieren ergibt $a^2 + b^2 = 2h^2 + p^2 + q^2$.",
      "Im ganzen Dreieck gilt $a^2 + b^2 = c^2 = (p + q)^2 = p^2 + 2pq + q^2$.",
      "Gleichsetzen ergibt $p^2 + 2pq + q^2 = 2h^2 + p^2 + q^2$.",
      "Subtrahieren von $p^2 + q^2$ und Teilen durch 2 ergibt $h^2 = pq$.",
    ]
    : [
      "Im Teildreieck gilt $a^2 = h^2 + p^2$.",
      "Nach dem Höhensatz ist $h^2 = pq$, also $a^2 = pq + p^2$.",
      "Ausklammern ergibt $a^2 = p(q + p)$.",
      "Wegen $p + q = c$ folgt $a^2 = c \\cdot p$.",
    ];
  // der falsche Schritt ersetzt seine richtige Fassung (kein Doppelgänger zum Vergleichen)
  const bad = pick(rng, hoehe
    ? [
      { i: 2, t: "Im ganzen Dreieck gilt $a^2 + b^2 = c^2 = (p + q)^2 = p^2 + q^2$.", why: "(p + q)² ist p² + 2pq + q² – das Glied 2pq fehlt." },
      { i: 0, t: "In den Teildreiecken gilt $h^2 = a^2 + p^2$ und $h^2 = b^2 + q^2$.", why: "In den Teildreiecken sind a und b die Hypotenusen, nicht h." },
      { i: 1, t: "Addieren ergibt $a^2 + b^2 = h^2 + p^2 + q^2$.", why: "Beim Addieren kommt h² zweimal vor: 2h²." },
      { i: 4, t: "Subtrahieren von $p^2 + q^2$ ergibt $h^2 = 2pq$.", why: "Aus 2pq = 2h² folgt nach dem Teilen durch 2: h² = pq." },
    ]
    : [
      { i: 1, t: "Nach dem Höhensatz ist $h^2 = p + q$, also $a^2 = p + q + p^2$.", why: "Der Höhensatz lautet h² = p · q, nicht p + q." },
      { i: 2, t: "Ausklammern ergibt $a^2 = p(q + 1)$.", why: "p ausklammern: pq + p² = p(q + p)." },
      { i: 0, t: "Im Teildreieck gilt $h^2 = a^2 + p^2$.", why: "Im Teildreieck ist a die Hypotenuse, nicht h." },
      { i: 3, t: "Wegen $p + q = c$ folgt $a^2 = c + p$.", why: "p(q + p) ist ein Produkt: a² = c · p." },
    ]);
  const shownAll = shuffle(rng, good.map((g, i) => (i === bad.i ? bad.t : g)));
  const choose = st(
    hoehe ? "In dieser Begründung des Höhensatzes steckt ein falscher Schritt. Welcher?" : "In dieser Begründung des Kathetensatzes steckt ein falscher Schritt. Welcher?",
    [fig, { t: "choice", options: shownAll, answer: [shownAll.indexOf(bad.t)], mistakes: shownAll.map((sv, i) => ({ sv, i })).filter((x) => x.sv !== bad.t).map((x) => ({ option: x.i, message: "Dieser Schritt stimmt. Prüfe die anderen genau." })) }],
    "Prüfe Schritt für Schritt: Welche Seite ist in jedem Teildreieck die Hypotenuse, und ist die binomische Formel richtig?",
    `Falsch: ${textWithMath(bad.t)} Richtig wäre: ${textWithMath(good[bad.i])} ${bad.why}`,
    [W("Fehler", bad.why), W("Richtig", good[bad.i])],
  );
  const order = retry(() => shuffle(rng, good.map((_, i) => i)), (o) => {
    const answer = good.map((_, i) => o.indexOf(i));
    const swap = hoehe ? [answer[1], answer[2]] : [];
    const same = (a: number, b: number) => a === b || (swap.includes(a) && swap.includes(b));
    return !good.every((_, p) => same(p, answer[p]));
  });
  const sortAnswer = good.map((_, i) => order.indexOf(i));
  const sortStep = st(
    "Bringe die richtigen Schritte in die richtige Reihenfolge.",
    [{ t: "sort", items: order.map((i) => good[i]), answer: sortAnswer, direction: "vom Anfang bis zum Ergebnis", ...(hoehe ? { groups: [[sortAnswer[1], sortAnswer[2]]] } : {}) }],
    "Der erste Schritt nennt die Gleichungen in den Teildreiecken. Welcher Schritt folgt daraus unmittelbar?",
    good.map((g) => textWithMath(g)).join(" → "),
    good.map((g, i) => W(`Schritt ${i + 1}`, g)),
  );
  return { steps: [choose, sortStep] };
}

// ===========================================================================

export const k9PythagorasBlocks: BlockDef[] = [
  block("pyth-seiten-benennen", seitenBenennen),
  block("pyth-gleichung-aufstellen", gleichungAufstellen),
  block("pyth-quadrate-flaeche", quadrateFlaeche),
  block("pyth-hypotenuse", hypotenuse),
  block("pyth-kathete", kathete),
  block("pyth-beweis-ordnen", beweisOrdnen),
  block("pyth-abstand-punkte", abstandPunkte),
  block("pyth-teildreieck-finden", teildreieckFinden),
  block("pyth-diagonale", diagonale),
  block("pyth-dreieck-hoehe", dreieckHoehe),
  block("pyth-vierecke", vierecke),
  block("pyth-quader-diagonale", quaderDiagonale),
  block("pyth-sachaufgabe", sachaufgabe),
  block("pyth-umkehr-pruefen", umkehrPruefen),
  block("pyth-tripel", tripel),
  block("pyth-umkehr-koordinaten", umkehrKoordinaten),
  block("pyth-umkehr-anwendung", umkehrAnwendung),
  block("pyth-umkehr-aussage", umkehrAussage),
  block("hoehensatz-bezeichnungen", hoehensatzBezeichnungen),
  block("hoehensatz-berechnen", hoehensatzBerechnen),
  block("kathetensatz-berechnen", kathetensatzBerechnen),
  block("satzgruppe-waehlen", satzgruppeWaehlen),
  block("hoehensatz-flaeche-verwandeln", flaecheVerwandeln),
  block("satzgruppe-begruenden", satzgruppeBegruenden),
  // BLOCKS-END
].map((d) => lintChecked(d));
