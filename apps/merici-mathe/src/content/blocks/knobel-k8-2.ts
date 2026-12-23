// Klasse 8 · Kapitel 2 · Flächen und Volumen: Knobelaufgaben aus docs/plan-knobeln/KLASSE-7-8.md.
// Muster: erst vermuten (Auswahl ohne Wertung), dann probieren oder rechnen, dann die Überraschung begründen.
// Offene Aufgaben (Spitzen setzen) prüft die App über die Lage der Punkte.

import type { BlockDef, Content, GridPointGap, Pt, Step, TermGap } from "../types";
import {
  ALL, block, choose, type Draft, fmt, gcd, mk, pick, randInt, retry, sample, sgap, st, table, text, ugap,
} from "./util-knobel-k8";

type Lvl = 1 | 2 | 3;

const guess = (instruction: string, options: string[], answer: number, content: Content[] = []): Step => st(
  instruction,
  [...content, { t: "choice", options, answer: [answer], free: true }],
  "Hier gibt es noch kein Richtig oder Falsch. Entscheide dich nach Gefühl.",
  "Wähle eine Möglichkeit. Danach prüfst du sie.",
  "Eine Vermutung zählt nie als Fehler.; Im nächsten Schritt prüfst du sie.",
);

// ===========================================================================
// knobel-fl-spitze: Gleiche Fläche, andere Gestalt (Spitze wandert)

const WIN = { xMax: 10, yMax: 9 };

/** Flächen der drei Dreiecke zwischen Dreieck und umschließendem Rechteck, sonst null (z. B. Ecke im Inneren) */
function cutOff(pts: Pt[]): { w: number; h: number; outer: number[] } | null {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const corner = (p: Pt) => (p[0] === x0 || p[0] === x1) && (p[1] === y0 || p[1] === y1);
  const [k, ...more] = pts.filter(corner);
  if (!k || more.length) return null;
  const fx = x0 + x1 - k[0], fy = y0 + y1 - k[1]; // gegenüberliegende Seiten
  const rest = pts.filter((p) => p !== k);
  const a = rest.find((p) => p[0] === fx), b = rest.find((p) => p[1] === fy);
  if (!a || !b || a === b) return null;
  return {
    w: x1 - x0, h: y1 - y0,
    outer: [(x1 - x0) * Math.abs(a[1] - k[1]), (y1 - y0) * Math.abs(b[0] - k[0]), Math.abs(a[0] - b[0]) * Math.abs(b[1] - a[1])].map((v) => v / 2),
  };
}

function spitze(level: Lvl, rng: () => number): Draft {
  let A: Pt, B: Pt, C0: Pt;
  const parts = level === 2 ? 4 : 3; // in so viele gleiche Abschnitte zerfällt die Grundseite
  if (level === 1) {
    const b = pick(rng, [3, 6]);
    const h = retry(() => { const v = randInt(rng, 2, 6); return (b * v) % 2 === 0 ? v : null; });
    const x0 = randInt(rng, 1, 9 - b);
    const y0 = randInt(rng, 1, 3);
    A = [x0, y0]; B = [x0 + b, y0];
    C0 = [randInt(rng, 0, 10), y0 + h];
  } else if (level === 2) {
    const h = randInt(rng, 2, 8);
    const x0 = randInt(rng, 1, 2);
    const y0 = randInt(rng, 1, 5);
    A = [x0, y0]; B = [x0, y0 + 4];
    C0 = [x0 + h, randInt(rng, 0, 9)];
  } else {
    const [u, v] = pick(rng, [[2, 1], [1, 1], [1, 2]] as Pt[]);
    const found = retry(() => {
      const x0 = randInt(rng, 0, 3), y0 = randInt(rng, 0, 3);
      if (x0 + 3 * u > WIN.xMax || y0 + 3 * v > WIN.yMax) return null;
      const c: Pt = [randInt(rng, 0, 10), randInt(rng, 1, 9)];
      const cross = Math.abs(3 * u * (c[1] - y0) - 3 * v * (c[0] - x0));
      if (cross < 9 || cross > 36) return null;
      // genau eine Ecke ist Ecke des umschließenden Rechtecks, die beiden anderen liegen auf den Seiten gegenüber:
      // dann bleiben außen genau drei rechtwinklige Dreiecke
      if (!cutOff([[x0, y0], [x0 + 3 * u, y0 + 3 * v], c])) return null;
      // es braucht genug weitere Gitterpunkte mit derselben Höhe
      let free = 0;
      for (let x = 0; x <= WIN.xMax; x++) for (let y = 0; y <= WIN.yMax; y++) if (Math.abs(3 * u * (y - y0) - 3 * v * (x - x0)) === cross && !(x === c[0] && y === c[1])) free++;
      return free >= 5 ? { x0, y0, c } : null;
    });
    A = [found.x0, found.y0]; B = [found.x0 + 3 * u, found.y0 + 3 * v];
    C0 = found.c;
  }
  const crossOf = (p: Pt) => (B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0]);
  const area2 = Math.abs(crossOf(C0));
  const F = area2 / 2;
  const all: Pt[] = [];
  for (let x = 0; x <= WIN.xMax; x++) for (let y = 0; y <= WIN.yMax; y++) if (Math.abs(crossOf([x, y])) === area2) all.push([x, y]);
  const fresh = all.filter((p) => !(p[0] === C0[0] && p[1] === C0[1]));
  const labels = level === 3 ? ["D", "E", "F"] : ["C", "D", "E"];
  const chosen = sample(rng, level === 3 ? fresh : all, 3);
  const win = { t: "coord" as const, xMax: WIN.xMax, yMax: WIN.yMax };
  const base = { points: [{ at: A, label: "A" }, { at: B, label: "B" }], lines: [{ points: [A, B] as Pt[] }] };
  const shown = { polygons: [{ points: [A, B, C0] as Pt[] }], points: [...base.points, { at: C0, label: "C" }] };
  const place: GridPointGap[] = labels.map((label, i) => ({
    gap: "gridpoint", label, answer: chosen[i], accept: all, ...(i ? { distinctFrom: Array.from({ length: i }, (_, k) => k) } : {}),
    ...(level === 3 ? { awayFrom: [C0] } : {}),
  }));
  const steps: Step[] = [];
  if (level === 3) {
    const { w, h: hh, outer } = cutOff([A, B, C0])!;
    steps.push(st(
      "Wie viele Kästchen groß ist das Dreieck ABC?",
      [{ ...win, ...base, ...shown }, text("Fläche: ", sgap(F, { width: 4, signed: false, decimal: true, mistakes: [mk(2 * F, "Das ist das Doppelte. Hast du am Ende durch 2 geteilt?"), mk(w * hh, "Das ist das Rechteck um das Dreieck. Ein Teil davon gehört nicht dazu.")].filter((m) => m.value !== F) }), " Kästchen")],
      "Zeichne in Gedanken ein Rechteck um das Dreieck. Welche Teile gehören nicht dazu?",
      `Das Rechteck hat ${w} mal ${hh} Kästchen. Außen bleiben drei rechtwinklige Dreiecke. Berechne jedes einzeln.`,
      `Das Rechteck hat ${w} · ${hh} = ${w * hh} Kästchen.; Die drei Dreiecke außen haben ${outer.map((v) => fmt(v)).join(" und ")} Kästchen.; ${w * hh} − ${outer.map((v) => fmt(v)).join(" − ")} = ${fmt(F)} Kästchen.`,
    ));
  }
  steps.push(st(
    level === 3
      ? `Gesucht sind drei neue Spitzen D, E und F. Jedes Dreieck mit AB soll genau so groß sein wie ABC, also ${fmt(F)} Kästchen.`
      : `Die Strecke AB ist eine Seite. Setze drei verschiedene Spitzen. Jedes Dreieck mit AB soll genau ${fmt(F)} Kästchen groß sein. Finde auch ungewöhnliche Dreiecke!`,
    [{ ...win, ...base, ...(level === 3 ? shown : {}), place }],
    "Probiere zuerst eine Spitze genau über oder neben A. Was ändert sich, wenn du die Spitze verschiebst?",
    level === 3
      ? "Verschiebe die Spitze C so, dass sie nicht näher an die Seite AB heran und nicht weiter weg rückt."
      : "Rechne aus, wie weit die Spitze von der Seite AB entfernt sein muss. Dann probiere verschiedene Stellen mit diesem Abstand.",
    `Alle Spitzen mit dem richtigen Abstand zu AB passen.; Sie liegen auf zwei Geraden parallel zu AB.`,
  ));
  steps.push(st(
    "Stell dir vor, du setzt alle möglichen Spitzen, auch zwischen den Gitterpunkten und außerhalb des Blatts. Welche Form entsteht?",
    [choose(rng, "Zwei Geraden parallel zu AB, eine auf jeder Seite", [
      "Eine einzige Gerade parallel zu AB, auf der Seite von C",
      "Ein großer Kreis um die Mitte der Strecke AB",
      "Zwei Geraden senkrecht zu AB, durch A und durch B",
    ], [
      "Du kannst die Spitze auch auf die andere Seite von AB klappen. Ändert sich dabei die Fläche?",
      "Auf einem Kreis hat jeder Punkt denselben Abstand zur Mitte, aber nicht zur Seite AB. Was bestimmt die Fläche?",
      "Wandert die Spitze senkrecht zu AB weg, wird die Höhe größer. Was passiert dann mit der Fläche?",
    ])],
    "Die Fläche hängt von AB und von der Höhe ab. Welche Punkte haben dieselbe Höhe?",
    "Sieh dir deine drei Spitzen an. Wie weit ist jede von der Geraden durch A und B entfernt?",
    "Alle Spitzen haben denselben Abstand von AB.; Das sind zwei Geraden parallel zu AB.",
  ));
  // Aha-Anwendung: Teilen durch die Ecke C
  const at = (k: number): Pt => [A[0] + ((B[0] - A[0]) * k) / parts, A[1] + ((B[1] - A[1]) * k) / parts];
  const tri = { ...win, ...shown, lines: base.lines };
  if (level === 2) {
    steps.push(st(
      "Jetzt teilst du das Dreieck ABC mit einem Schnitt durch C. Das Stück bei A soll dreimal so groß sein wie das Stück bei B. Setze den Punkt P auf AB.",
      [{ ...tri, place: [{ gap: "gridpoint", label: "P", answer: at(3), mistakes: [{ at: at(1), message: "Welches der beiden Stücke soll das große sein? Es liegt bei A." }, { at: at(2), message: "Dann wären beide Stücke gleich groß." }] }] }],
      "Beide Stücke haben die Spitze C. Was ist bei ihnen gleich, was ist verschieden?",
      "Die Höhe ist für beide Stücke gleich. Wie müssen dann ihre Grundseiten zueinander stehen?",
      "Beide Stücke haben dieselbe Höhe von C aus.; Die Fläche wächst mit der Grundseite, also muss AP dreimal so lang sein wie PB.",
    ));
  } else {
    const t1 = at(1), t2 = at(2);
    steps.push(st(
      "Eine Bäckerin will die Teigecke ABC mit zwei Schnitten durch C in drei gleich große Stücke teilen. Setze die Punkte P und Q auf AB.",
      [{ ...tri, place: [
        { gap: "gridpoint", label: "P", answer: t1, accept: [t1, t2] },
        { gap: "gridpoint", label: "Q", answer: t2, accept: [t1, t2], distinctFrom: [0] },
      ] }],
      "Alle drei Stücke haben die Spitze C. Was ist bei ihnen gleich?",
      "Die Höhe ist gleich. Was muss dann für die drei Grundseiten gelten?",
      "Alle drei Stücke haben dieselbe Höhe von C aus.; Also genügt es, AB in drei gleich lange Strecken zu teilen.",
    ));
  }
  return { intro: [text("Auf dem Kästchenpapier liegt die Strecke AB. Sie ist eine Seite eines Dreiecks.")], steps };
}

// ===========================================================================
// knobel-fl-wuerfel: Doppelt so groß, wie schwer? (Würfel aus Schokolade)

const cubeCells = (n: number): [number, number, number][] => {
  const out: [number, number, number][] = [];
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) out.push([x, y, z]);
  return out;
};
const cubeFigure = (edges: number[]): Content => ({ t: "solid3d", parts: edges.map((n) => ({ shape: "cubes" as const, cells: cubeCells(n) })), rotatable: false });

function wuerfelSchokolade(level: 1 | 2, rng: () => number): Draft {
  const k = level === 1 ? 2 : 3;
  const e = level === 1 ? pick(rng, [2, 3]) : 2;
  const m = pick(rng, [8, 10, 12, 15, 16, 18, 20, 24, 25, 30, 32, 40]);
  const big = k * e;
  const K = level === 1 ? pick(rng, [3, 4]) : pick(rng, [4, 5]); // für die Rückfrage
  const kWord = k === 2 ? "doppelt" : "dreimal";
  const intro = [text(`In der Schokoladenfabrik gibt es Würfel aus lauter kleinen Stücken. Der kleine Würfel hat die Kante ${e} cm und wiegt ${m} g.`), cubeFigure([e])];
  const stepGuess = guess(
    `Vermute zuerst: Ein Würfel mit ${kWord} so langer Kante wird gebaut. Wie viele Male so schwer ist er?`,
    [`${k}-mal so schwer`, `${k * k}-mal so schwer`, `${k ** 3}-mal so schwer`, `${k === 2 ? 6 : 12}-mal so schwer`],
    2,
  );
  const stepCount = st(
    `Hier stehen beide Würfel nebeneinander. Wie schwer ist der große Würfel mit der Kante ${big} cm?`,
    [cubeFigure([e, big]), text("Er wiegt ", sgap(m * k ** 3, { width: 5, signed: false, unit: "g", mistakes: [mk(m * k, "Die Kante ist länger, aber der Würfel wächst in drei Richtungen: Länge, Breite und Höhe."), mk(m * k * k, "Du hast nur eine Fläche betrachtet. Wie viele Schichten hat der große Würfel?")] }))],
    "Wie oft passt der kleine Würfel in den großen? Zähle entlang der Länge, der Breite und der Höhe.",
    `Der kleine Würfel passt ${k}-mal in die Länge, ${k}-mal in die Breite und ${k}-mal in die Höhe.`,
    `${k} · ${k} · ${k} = ${k ** 3} kleine Würfel füllen den großen.; ${k ** 3} · ${m} g = ${m * k ** 3} g.`,
  );
  const stepBack = st(
    `Ein anderer Schokowürfel wiegt ${m * K ** 3} g. Wie lang ist seine Kante?`,
    [text("Die Kante ist ", sgap(e * K, { width: 4, signed: false, unit: "cm", mistakes: [mk(e * K ** 3, "Die Masse ist so oft größer, aber die Kante wächst viel langsamer als die Masse.")] }), " lang.")],
    `Wie viele kleine Würfel mit ${m} g stecken darin?`,
    `Teile ${m * K ** 3} g durch ${m} g. Welche Zahl mal sich selbst und noch einmal mal sich selbst ergibt das?`,
    `${m * K ** 3} : ${m} = ${K ** 3} = ${K} · ${K} · ${K}.; Die Kante ist ${K}-mal so lang: ${K} · ${e} cm = ${e * K} cm.`,
  );
  const stepSurface = st(
    `Zerbrich den großen Würfel in ${k ** 3} kleine Würfel mit der Kante ${e} cm. Du willst jeden einzeln in Folie packen. Wie viel mal so viel Folie brauchst du wie für den großen Würfel?`,
    [cubeFigure([big]), text(ugap(k, { width: 3, mistakes: [mk(1, "Beim Zerbrechen entstehen neue Flächen, die vorher im Inneren waren."), mk(k ** 3, `So viele Würfel sind es, aber jeder hat eine viel kleinere Oberfläche.`)] }), "-mal so viel")],
    "Vergleiche die ganze Oberfläche aller kleinen Würfel mit der Oberfläche des großen.",
    `Ein kleiner Würfel hat 6 Quadrate mit ${e} cm Seite. Der große hat 6 Quadrate mit ${big} cm Seite.`,
    `Alle kleinen: ${k ** 3} · 6 · ${e * e} = ${k ** 3 * 6 * e * e} cm².; Der große: 6 · ${big * big} = ${6 * big * big} cm². Also ${k}-mal so viel.`,
  );
  return { intro, steps: [stepGuess, stepCount, stepBack, stepSurface] };
}

function wuerfelFigur(rng: () => number): Draft {
  const thing = pick(rng, ["Der Schokohase", "Der Schokonikolaus", "Der Schokobär", "Die Schokofigur"]);
  const h = pick(rng, [8, 10, 12, 15, 16, 20]);
  const m = pick(rng, [50, 80, 100, 120, 150, 200]);
  const exact = h * Math.cbrt(2);
  const lo = Math.round((exact - 0.3) * 10) / 10, hi = Math.round((exact + 0.3) * 10) / 10;
  const sample5 = Math.round(exact * 2) / 2;
  const intro = [text(`${thing} ist ${h} cm hoch und wiegt ${m} g. Die Fabrik gießt eine zweite, genau gleich geformte Figur, die doppelt so schwer ist.`)];
  const stepGuess = guess("Vermute zuerst: Wie hoch ist die schwere Figur ungefähr?", [
    `etwa ${fmt(Math.round(h * 1.1 * 10) / 10)} cm`, `etwa ${fmt(Math.round(h * 1.26 * 10) / 10)} cm`, `etwa ${fmt(h * 1.5)} cm`, `etwa ${2 * h} cm`,
  ], 1);
  const stepDouble = st(
    `Probiere zuerst das Naheliegende: Wie schwer wäre eine ${2 * h} cm hohe Figur gleicher Form?`,
    [text("Sie wöge ", sgap(8 * m, { width: 5, signed: false, unit: "g", mistakes: [mk(2 * m, "Die Figur wird nicht nur höher, sondern auch breiter und tiefer."), mk(4 * m, "Hier fehlt eine Richtung. Die Figur wächst in Höhe, Breite und Tiefe.")] }))],
    "Alle drei Ausdehnungen wachsen mit. Denk an einen Würfel, dessen Kante doppelt so lang wird.",
    "Wie viele kleine Würfel passen in einen Würfel mit doppelt so langer Kante?",
    `Höhe, Breite und Tiefe werden je doppelt so groß.; 2 · 2 · 2 = 8, also 8 · ${m} g = ${8 * m} g.`,
  );
  const stepFind = st(
    `Das ist viel zu schwer. Wie hoch muss die Figur sein, damit sie etwa ${2 * m} g wiegt? Probiere mit dem Taschenrechner. Eine Stelle hinter dem Komma genügt.`,
    [text("Höhe: ", sgap(sample5, {
      width: 5, decimal: true, signed: false, unit: "cm", accept: `x >= ${lo} and x <= ${hi}`,
      acceptMessage: "Rechne nach: Wie viel mal so hoch ist deine Figur? Diesen Faktor nimmst du dreimal mit sich selbst. Liegst du bei 2?",
      mistakes: [mk(2 * h, "Die Figur wäre dann 8-mal so schwer.")],
    }))],
    "Die Masse wächst mit dem Faktor dreimal mit sich selbst. Welcher Faktor, dreimal mit sich selbst, ergibt ungefähr 2?",
    "Probiere Faktoren zwischen 1 und 1,5: Rechne jeweils Faktor · Faktor · Faktor.",
    `1,26 · 1,26 · 1,26 ist ungefähr 2.; Die Höhe ist etwa 1,26 · ${h} cm = ${fmt(Math.round(exact * 10) / 10)} cm.`,
  );
  const stepWhy = st(
    "Warum ist die doppelt so schwere Figur nur ein Stück höher?",
    [choose(rng, "Weil auch Breite und Tiefe wachsen, verteilt sich das Doppelte auf drei Richtungen.", [
      "Weil schwere Schokolade dichter gepresst wird und so weniger Platz braucht.",
      "Weil die Oberfläche doppelt so groß wird und dafür die Höhe kaum wächst.",
      "Weil nur die Höhe wächst und dabei die Figur unten breiter werden muss.",
    ], [
      "Die Schokolade ist bei beiden dieselbe. Was wächst, wenn die Figur gleich geformt bleibt?",
      "Die Masse hängt vom Volumen ab. Welche Maße bestimmen das Volumen?",
      "Die Figur ist gleich geformt: Alle Maße ändern sich im gleichen Verhältnis. Welche sind das?",
    ])],
    "Die Figur behält ihre Form. Welche Maße ändern sich dann alle?",
    "Schau auf den Würfel: In wie viele Richtungen wächst das Volumen?",
    "Höhe, Breite und Tiefe wachsen gemeinsam.; Deshalb braucht es für das Doppelte nur etwa 26 % mehr Höhe.",
  );
  return { intro, steps: [stepGuess, stepDouble, stepFind, stepWhy] };
}

function wuerfel(level: Lvl, rng: () => number): Draft {
  return level === 3 ? wuerfelFigur(rng) : wuerfelSchokolade(level, rng);
}

// ===========================================================================
// knobel-fl-pick: Die Formel von Pick (Gitterpunkt-Vielecke)

const polyArea2 = (pts: Pt[]) => Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0));
const polyBoundary = (pts: Pt[]) => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + gcd(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])); }, 0);
const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function hull(points: Pt[]): Pt[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const lower: Pt[] = [];
  for (const q of p) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop(); lower.push(q); }
  const upper: Pt[] = [];
  for (const q of [...p].reverse()) { while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop(); upper.push(q); }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}
/** Innenpunkte nach Pick (A = I + R/2 − 1) */
const innerOf = (pts: Pt[]) => (polyArea2(pts) - polyBoundary(pts) + 2) / 2;

/** kleine Vielecke (Ecken in 0…4 × 0…3), nach „Randpunkte|Innenpunkte“ geordnet, einmal aufgebaut */
let poolCache: Map<string, Pt[][]> | null = null;
function smallPool(): Map<string, Pt[][]> {
  if (poolCache) return poolCache;
  const pts: Pt[] = [];
  for (let x = 0; x <= 4; x++) for (let y = 0; y <= 3; y++) pts.push([x, y]);
  const map = new Map<string, Pt[][]>();
  const seen = new Set<string>();
  const len = (p: Pt[]) => p.reduce((s, q, i) => s + Math.hypot(q[0] - p[(i + 1) % p.length][0], q[1] - p[(i + 1) % p.length][1]), 0);
  const add = (raw: Pt[]) => {
    const h = hull(raw);
    if (h.length !== raw.length) return;
    const mx = Math.min(...h.map((p) => p[0])), my = Math.min(...h.map((p) => p[1]));
    const norm = h.map((p) => [p[0] - mx, p[1] - my] as Pt);
    const sig = norm.map((p) => p.join(",")).sort().join(";");
    if (seen.has(sig)) return;
    seen.add(sig);
    const key = `${polyBoundary(norm)}|${innerOf(norm)}`;
    const list = map.get(key) ?? [];
    list.push(norm);
    map.set(key, list);
  };
  const n = pts.length;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) {
    add([pts[a], pts[b], pts[c]]);
    for (let d = c + 1; d < n; d++) add([pts[a], pts[b], pts[c], pts[d]]);
  }
  // nur die gedrungensten Figuren behalten: keine langen, spitzen Splitter
  for (const [key, list] of map) map.set(key, list.sort((p, q) => len(p) - len(q)).slice(0, 8));
  return (poolCache = map);
}

/** drei Figuren nebeneinander in einem Gitter */
const figures = (polys: Pt[][], caption: string): Content => {
  let off = 1;
  const placed = polys.map((p) => {
    const shifted = p.map(([x, y]) => [x + off, y + 1] as Pt);
    off += Math.max(...p.map((q) => q[0])) + 2;
    return { points: shifted };
  });
  return { t: "grid", cols: off, rows: Math.max(...polys.flat().map((p) => p[1])) + 2, polygons: placed, caption };
};

/** Vieleck auf Gitterpunkten für das Zählen: Stufe 1 L-Form, sonst Dreieck bzw. Viereck mit schrägen Seiten */
function pickPolygon(level: Lvl, rng: () => number): Pt[] {
  if (level === 1) {
    const w = randInt(rng, 4, 7), h = randInt(rng, 3, 5);
    const cw = randInt(rng, 1, w - 2), ch = randInt(rng, 1, h - 2);
    const x0 = randInt(rng, 1, 9 - w), y0 = randInt(rng, 1, 7 - h);
    return [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h - ch], [x0 + w - cw, y0 + h - ch], [x0 + w - cw, y0 + h], [x0, y0 + h]] as Pt[];
  }
  return retry(() => {
    const n = level === 2 ? 3 : 4;
    const raw: Pt[] = Array.from({ length: n + 1 }, () => [randInt(rng, 1, 9), randInt(rng, 1, 7)] as Pt);
    const hl = hull(raw);
    if (hl.length !== n) return null;
    const a2 = polyArea2(hl), r = polyBoundary(hl), inner = innerOf(hl);
    return a2 < 16 || a2 > 50 || r < 6 || r > 16 || inner < 3 || inner > 18 ? null : hl;
  });
}

function pickFormel(level: Lvl, rng: () => number): Draft {
  const pool = smallPool();
  const take = (r: number, i: number) => pick(rng, pool.get(`${r}|${i}`) ?? [[[0, 0], [1, 0], [0, 1]] as Pt[]]);
  const area = (r: number, i: number) => i + r / 2 - 1;
  const has = (r: number, i: number) => (pool.get(`${r}|${i}`)?.length ?? 0) > 0;
  // 1. Reihe: keine Innenpunkte
  const rs = pick(rng, [[3, 5, 7], [4, 6, 8], [3, 6, 8], [4, 5, 7], [3, 4, 7], [5, 6, 9]].filter((set) => set.every((r) => has(r, 0))));
  const row1 = rs.map((r) => take(r, 0));
  const rowA = ["A", "B", "C"];
  const step1 = st(
    "Keine der Figuren hat Punkte im Innern. Zähle jeweils die Gitterpunkte auf dem Rand (auch die Ecken). Ergänze die Fläche von C.",
    [figures(row1, "Von links nach rechts: A, B, C. Ein Kästchen ist 1 groß."), table(["Figur", "Randpunkte r", "Fläche"], rs.map((r, k) => [
      rowA[k], [ugap(r, { width: 2, mistakes: [mk(row1[k].length, "Das sind nur die Ecken. Auch auf den Seiten können Gitterpunkte liegen.")].filter((m) => m.value !== r) })],
      k === 2 ? [sgap(area(r, 0), { width: 4, signed: false, decimal: true, mistakes: [mk(r / 2, "Vergleiche mit A und B: Was fehlt zu r : 2?")] })] : [fmt(area(r, 0))],
    ]) as never)],
    "Zähle zuerst die Ecken, dann jede Seite einzeln. Vergleiche dann r und die Fläche bei A und B.",
    "Wie viel größer wird die Fläche, wenn r um 2 wächst? Rechne von A oder B zu C.",
    `r = ${rs.join(", ")}.; Bei jeder Figur gilt: Fläche = r : 2 − 1. Für C sind das ${fmt(area(rs[2], 0))}.`,
  );
  // 2. Reihe: gleicher Rand, mehr Innenpunkte
  const rFix = pick(rng, [3, 4, 5, 6].filter((r) => [1, 2, 3].every((i) => has(r, i))));
  const row2 = [1, 2, 3].map((i) => take(rFix, i));
  const step2 = st(
    `Jetzt haben alle drei Figuren ${rFix} Randpunkte. Zähle die Punkte im Innern. Ergänze die Fläche von F.`,
    [figures(row2, "Von links nach rechts: D, E, F."), table(["Figur", "Innenpunkte i", "Fläche"], [1, 2, 3].map((i, k) => [
      ["D", "E", "F"][k], [ugap(i, { width: 2 })], k === 2 ? [sgap(area(rFix, i), { width: 4, signed: false, decimal: true, mistakes: [mk(i, "Auch die Randpunkte zählen. Vergleiche mit D und E.")].filter((m) => m.value !== area(rFix, i)) })] : [fmt(area(rFix, i))],
    ]) as never)],
    "Wie ändert sich die Fläche von D nach E, wenn ein Innenpunkt dazukommt?",
    "Vergleiche die Innenpunkte und die Flächen. Setze das Muster fort.",
    `Jeder Innenpunkt bringt 1 dazu.; F hat 3 Innenpunkte, die Fläche ist ${fmt(area(rFix, 3))}.`,
  );
  const formula: TermGap = { gap: "term", answer: "i + r/2 - 1", vars: ["i", "r"], fraction: true, width: 10, mistakes: [
    { term: "i + r/2", message: "Die erste Reihe zeigt: Ohne Innenpunkte ist die Fläche r : 2 − 1. Fehlt noch etwas?" },
    { term: "i + r - 1", message: "Wenn r um 2 wächst, wächst die Fläche nur um 1." },
    { term: "i + r/2 + 1", message: "Setze Figur A in deinen Term ein. Stimmt das Ergebnis?" },
  ] };
  const step3 = st(
    "Du hast es entdeckt! Schreibe die Fläche A als Term mit r und i.",
    [text("A = ", formula)],
    "Die erste Reihe zeigt, was r allein macht. Die zweite zeigt, was i dazutut.",
    "Aus der ersten Reihe: A = r : 2 − 1 ohne Innenpunkte. Jetzt kommen i Innenpunkte dazu.",
    "A = i + r/2 − 1.; Das ist die Formel von Pick.",
  );
  const poly = pickPolygon(level, rng);
  const R = polyBoundary(poly), I = innerOf(poly), A = polyArea2(poly) / 2;
  const step4 = st(
    "Prüfe deine Formel an einem großen Vieleck: Zähle r und i und berechne die Fläche.",
    [{ t: "grid", cols: 10, rows: 8, polygons: [{ points: poly }], caption: "Alle Ecken liegen auf Gitterpunkten." },
      text("r = ", ugap(R, { width: 2, mistakes: [mk(poly.length, "Das sind nur die Ecken. Auch die Gitterpunkte auf den Seiten gehören zum Rand.")].filter((m) => m.value !== R) }), "   i = ", ugap(I, { width: 2 }), "   A = ", sgap(A, { width: 4, signed: false, decimal: true, mistakes: [mk(I + R / 2, "Am Ende fehlt noch − 1.")] }))],
    "Zähle zuerst alle Randpunkte, dann die Punkte ganz im Innern. Dann setze in die Formel ein.",
    level === 1 ? "Bei waagerechten und senkrechten Seiten liegt auf jedem Kästchenpunkt ein Randpunkt." : "Bei schrägen Seiten kann zwischen den Ecken ein weiterer Gitterpunkt liegen.",
    `r = ${R}, i = ${I}.; A = ${I} + ${R}/2 − 1 = ${fmt(A)}.`,
  );
  // Geobrett: die dritte Ecke so setzen, dass Fläche und Innenpunkte passen
  const COLS = 9, ROWS = 7;
  const geo = retry(() => {
    const w = randInt(rng, 2, 4);
    const x0 = randInt(rng, 1, 3);
    const a: Pt = [x0, ROWS - 1];
    const b: Pt = level === 3 ? [x0 + w, ROWS - 1 - randInt(rng, 1, 2)] : [x0 + w, ROWS - 1];
    const byKey = new Map<string, Pt[]>();
    for (let x = 0; x <= COLS; x++) for (let y = 0; y <= ROWS; y++) {
      const tri: Pt[] = [a, b, [x, y]];
      if (polyArea2(tri) === 0) continue;
      const key = `${polyArea2(tri) / 2}|${innerOf(tri)}`;
      byKey.set(key, [...(byKey.get(key) ?? []), [x, y]]);
    }
    const options = [...byKey].filter(([k, pts]) => { const [F, i] = k.split("|").map(Number); return F >= 4 && F <= 10 && i >= (level === 1 ? 1 : 2) && pts.length >= 2 && pts.length <= 8; });
    if (!options.length) return null;
    const [key, pts] = pick(rng, options);
    const [F, i] = key.split("|").map(Number);
    return { a, b, F, i, pts };
  });
  const step5 = st(
    `Geobrett: Setze die dritte Ecke C. Das Dreieck ABC soll die Fläche ${fmt(geo.F)} haben und genau ${geo.i} ${geo.i === 1 ? "Punkt" : "Punkte"} im Innern.`,
    [{ t: "grid", cols: COLS, rows: ROWS, lines: [{ from: geo.a, to: geo.b }], points: [{ at: geo.a, label: "A" }, { at: geo.b, label: "B" }], place: [{ gap: "gridpoint", label: "C", answer: geo.pts[0], accept: geo.pts }], connect: "closed", caption: "Ein Kästchen ist 1 groß." }],
    "Die Formel verrät dir, wie viele Randpunkte das Dreieck braucht.",
    `Aus A = i + r/2 − 1 folgt r. Wähle dann C so, dass es passt, und zähle nach.`,
    `${fmt(geo.F)} = ${geo.i} + r/2 − 1, also r = ${2 * (geo.F - geo.i + 1)}.; Es gibt mehrere passende Ecken, zum Beispiel C(${geo.pts[0].join(" | ")}) von links oben aus gezählt.`,
  );
  return {
    intro: [text("Auf dem Gitterpapier liegen Vielecke, deren Ecken auf Gitterpunkten sitzen. Georg Pick fand heraus: Zum Messen ihrer Fläche genügt Zählen. Finde seine Formel.")],
    steps: [step1, step2, step3, step4, step5],
  };
}

export const k8Knobel2Blocks: BlockDef[] = [
  block("knobel-fl-spitze", ALL, spitze),
  block("knobel-fl-wuerfel", ALL, wuerfel),
  block("knobel-fl-pick", ALL, pickFormel),
];
