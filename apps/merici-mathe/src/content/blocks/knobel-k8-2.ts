// Klasse 8 · Kapitel 2 · Flächen und Volumen: Knobelaufgaben aus docs/plan-knobeln/KLASSE-7-8.md.
// Offene Aufgaben (Spitzen setzen) prüft die App über die Lage der Punkte (Linie gleicher Höhe), Begründungen sind Auswahlfragen.

import type { BlockDef, Content, GridPointGap, Pt, TermGap } from "../types";
import {
  ALL, block, choose, selectMix, type Draft, fmt, gcd, mk, pick, randInt, retry, sample, sgap, st, table, text, ugap,
} from "./util-knobel-k8";

type Lvl = 1 | 2 | 3;

// ===========================================================================
// knobel-fl-spitze: Gleiche Fläche, andere Gestalt (Spitze wandert)

const WIN = { xMax: 10, yMax: 9 };

function spitze(level: Lvl, rng: () => number): Draft {
  // Grundseite AB und die Linie, auf der die Spitze C liegen darf
  let A: Pt, B: Pt, C0: Pt, F: number, b: number, h: number;
  let linePts: [Pt, Pt];
  let candidates: Pt[];
  if (level === 1) {
    b = randInt(rng, 3, 6);
    h = retry(() => { const v = randInt(rng, 2, 5); return (b * v) % 2 === 0 && v !== b ? v : null; });
    const x0 = randInt(rng, 1, 9 - b);
    const y0 = randInt(rng, 1, 3);
    A = [x0, y0]; B = [x0 + b, y0];
    F = (b * h) / 2;
    linePts = [[0, y0 + h], [1, y0 + h]];
    C0 = [x0, y0 + h];
    candidates = Array.from({ length: 11 }, (_, i) => [i, y0 + h] as Pt);
  } else if (level === 2) {
    b = randInt(rng, 3, 6);
    h = retry(() => { const v = randInt(rng, 2, 7); return (b * v) % 2 === 0 && v !== b ? v : null; });
    const x0 = 1;
    const y0 = randInt(rng, 1, 8 - b);
    A = [x0, y0]; B = [x0, y0 + b];
    F = (b * h) / 2;
    linePts = [[x0 + h, 0], [x0 + h, 1]];
    C0 = [x0 + h, y0];
    candidates = Array.from({ length: 10 }, (_, i) => [x0 + h, i] as Pt);
  } else {
    const dir = pick(rng, [[2, 1], [1, 1], [3, 1], [1, 2], [1, 3], [2, 3]] as Pt[]);
    const [u, v] = dir;
    const found = retry(() => {
      const x0 = randInt(rng, 1, 3);
      const y0 = randInt(rng, 1, 3);
      const cx = randInt(rng, 0, 6);
      const cy = randInt(rng, 2, 6);
      const cross = u * cy - v * cx;
      if (cross < 4 || cross > 12) return null;
      const c0: Pt = [x0 + cx, y0 + cy];
      if (c0[0] > 10 || c0[1] > 9) return null;
      const pts: Pt[] = [];
      for (let k = -8; k <= 8; k++) {
        const p: Pt = [c0[0] + k * u, c0[1] + k * v];
        if (k !== 0 && p[0] >= 0 && p[0] <= 10 && p[1] >= 0 && p[1] <= 9) pts.push(p);
      }
      if (pts.length < 3) return null;
      return { x0, y0, c0, pts, cross };
    });
    A = [found.x0, found.y0]; B = [found.x0 + u, found.y0 + v];
    C0 = found.c0;
    F = found.cross / 2;
    b = 0; h = 0;
    linePts = [C0, [C0[0] + u, C0[1] + v]];
    candidates = found.pts;
  }
  const win = { t: "coord" as const, xMax: WIN.xMax, yMax: WIN.yMax };
  const free = candidates.filter((p) => !(p[0] === C0[0] && p[1] === C0[1]));
  const [p1, p2] = sample(rng, level === 3 ? free : candidates, 2);
  // auch Punkte auf der anderen Seite von AB (gleicher Abstand) ergeben dieselbe Fläche
  void linePts;
  const area2 = Math.round(2 * F);
  const other: Pt[] = [];
  for (let x = 0; x <= WIN.xMax; x++) for (let y = 0; y <= WIN.yMax; y++) {
    if (Math.abs((B[0] - A[0]) * (y - A[1]) - (B[1] - A[1]) * (x - A[0])) === area2) other.push([x, y]);
  }
  const mkPlace = (labels: [string, string]): GridPointGap[] => [
    { gap: "gridpoint", label: labels[0], answer: p1, accept: other, ...(level === 3 ? { awayFrom: [C0] } : {}) },
    { gap: "gridpoint", label: labels[1], answer: p2, accept: other, distinctFrom: [0], ...(level === 3 ? { awayFrom: [C0] } : {}) },
  ];
  const base = { points: [{ at: A, label: "A" }, { at: B, label: "B" }], lines: [{ points: [A, B] as Pt[] }] };
  const steps = [];
  if (level < 3) {
    const baseText = level === 1 ? `Die Grundseite AB ist ${b} Kästchen lang und liegt waagerecht.` : `Die Grundseite AB ist ${b} Kästchen lang und liegt senkrecht.`;
    steps.push(st(
      `Das Dreieck ABC soll genau ${fmt(F)} Kästchen groß sein. ${level === 1 ? "Wie hoch muss die Spitze C über der Grundseite liegen?" : "Wie weit muss die Spitze C von der Grundseite AB entfernt liegen?"}`,
      [{ ...win, ...base }, text(level === 1 ? "Die Spitze liegt " : "Die Spitze liegt ", ugap(h, { width: 2, mistakes: [mk(F, "Das ist die Fläche, gesucht ist die Höhe. Stelle die Flächenformel um.")] }), level === 1 ? " Kästchen über der Grundseite." : " Kästchen von der Grundseite entfernt.")],
      `Die Fläche eines Dreiecks ist Grundseite mal Höhe geteilt durch 2. Welche Größe kennst du, welche suchst du?`,
      `${baseText} Aus ${fmt(F)} = ${b} · Höhe : 2 folgt: Mit welcher Zahl musst du ${b} multiplizieren, um das Doppelte von ${fmt(F)} zu bekommen?`,
      `Fläche = Grundseite · Höhe : 2.; ${fmt(F)} · 2 = ${b} · Höhe, also ${fmt(2 * F)} : ${b} = ${h}.`,
    ));
  } else {
    const tri: Pt[] = [A, B, C0];
    const dx = B[0] - A[0], dy = B[1] - A[1];
    const w = Math.max(A[0], B[0], C0[0]) - Math.min(A[0], B[0], C0[0]);
    const hh = Math.max(A[1], B[1], C0[1]) - Math.min(A[1], B[1], C0[1]);
    steps.push(st(
      "Wie viele Kästchen groß ist das Dreieck ABC?",
      [{ ...win, ...base, polygons: [{ points: tri }], points: [...base.points, { at: C0, label: "C" }] }, text("Das Dreieck hat ", sgap(F, { width: 4, signed: false, decimal: true, mistakes: [mk(2 * F, "Das ist das Doppelte. Hast du am Ende durch 2 geteilt?"), mk(w * hh, "Das ist das umgebende Rechteck. Wie viel davon gehört nicht zum Dreieck?")] }), " Kästchen.")],
      "Setze das Dreieck in ein Rechteck. Welche Teile liegen außerhalb des Dreiecks, und wie groß sind sie?",
      `Das umgebende Rechteck hat ${w} mal ${hh} Kästchen. Wie viele Kästchen davon liegen außerhalb des Dreiecks? Zerlege sie in Dreiecke.`,
      `Umgebendes Rechteck: ${w} · ${hh} = ${w * hh} Kästchen.; Außerhalb des Dreiecks liegen ${fmt(w * hh - F)} Kästchen. ${w * hh} − ${fmt(w * hh - F)} = ${fmt(F)} Kästchen.`,
    ));
    void dx; void dy;
  }
  const exInfo = level === 3
    ? "Die Spitze darf auf jeder Gitterpunkt-Stelle der Linie liegen, die parallel zur Grundseite durch C verläuft."
    : "";
  void exInfo;
  steps.push(st(
    level === 3
      ? `Setze zwei neue Spitzen D und E, die nicht mit C zusammenfallen. Die Dreiecke ABD und ABE sollen auch ${fmt(F)} Kästchen groß sein.`
      : `Setze zwei verschiedene Spitzen C und D. Beide Dreiecke ABC und ABD sollen ${fmt(F)} Kästchen groß sein.`,
    [{ ...win, ...base, ...(level === 3 ? { polygons: [{ points: [A, B, C0] as Pt[] }], points: [...base.points, { at: C0, label: "C" }] } : {}), place: mkPlace(level === 3 ? ["D", "E"] : ["C", "D"]) }],
    level === 3
      ? "Die Fläche bleibt gleich, wenn Grundseite und Höhe gleich bleiben. Wohin kannst du die Spitze schieben, ohne die Höhe zu ändern?"
      : "Die Fläche bleibt gleich, wenn die Höhe gleich bleibt. Auf welcher Linie liegen alle Spitzen mit dieser Höhe?",
    level === 3
      ? "Der Abstand der Spitze von der Grundseite bleibt gleich, wenn du parallel zur Grundseite verschiebst. Gehe von C aus so, wie die Grundseite von A nach B geht."
      : level === 1
        ? `Alle Spitzen in der Höhe ${h} über AB liegen auf einer waagerechten Linie. In welcher Zeile liegt sie?`
        : `Alle Spitzen im Abstand ${h} von AB liegen auf einer senkrechten Linie. Bei welchem x-Wert liegt sie?`,
    level === 3
      ? "Die Spitze wandert parallel zur Grundseite AB.; Dabei bleibt der Abstand zur Grundseite gleich, also bleibt die Fläche gleich."
      : "Die Spitze wandert parallel zur Grundseite.; Dabei bleibt die Höhe gleich, also bleibt die Fläche gleich.",
  ));
  steps.push(st(
    "Du schiebst die Spitze entlang der Linie. Was bleibt dabei gleich? Welche Aussage stimmt?",
    [choose(rng, "Die Grundseite und die Höhe bleiben gleich, deshalb bleibt auch die Fläche des Dreiecks gleich.", [
      "Die Seiten AC und BC bleiben gleich lang, deshalb bleibt auch die Fläche des Dreiecks gleich.",
      "Der Umfang des Dreiecks bleibt gleich, deshalb bleibt auch die Fläche des Dreiecks gleich.",
      "Die Form des Dreiecks bleibt gleich, es ändert sich nur seine Lage, deshalb bleibt die Fläche gleich.",
    ], [
      "Miss nach: Wenn die Spitze wandert, werden die Seiten AC und BC länger oder kürzer. Welche Größen halten die Fläche fest?",
      "Der Umfang ändert sich, sobald die Spitze weiter weg wandert, denn die Seiten werden länger. Was hält die Fläche fest?",
      "Die Form ändert sich deutlich: Das Dreieck wird spitzer oder schiefer. Was bleibt wirklich gleich?",
    ])],
    "Die Flächenformel hat zwei Größen. Ändert sich eine davon, wenn die Spitze auf der Linie wandert?",
    "Vergleiche zwei deiner Dreiecke: Welche Strecke ist bei beiden gleich lang, und wie weit ist die Spitze jeweils von dieser Strecke entfernt?",
    "Die Fläche hängt nur von der Grundseite und der Höhe ab.; Beide bleiben gleich, solange die Spitze auf der parallelen Linie wandert.",
  ));
  return { intro: [text("Auf dem Kästchenpapier liegt die Strecke AB. Sie ist die Grundseite eines Dreiecks.")], steps };
}

// ===========================================================================
// knobel-fl-wuerfel: Würfel und Quader wachsen

const geo = (n: number) => String(n);

/** Knobelkern: erst vermuten (Volumen verdoppeln oder halbieren), dann rückwärts vom Volumenfaktor auf die Kante schließen */
function kernSteps(rng: () => number, K: number, what: string, base: number, word: string, factor = 2): ReturnType<typeof st>[] {
  const double = rng() < 0.5;
  const box = word === "Höhe";
  const size = box ? "groß" : "lang";
  const options = double ? [`doppelt so ${size}`, `weniger als doppelt so ${size}`, `mehr als doppelt so ${size}`] : [`halb so ${size}`, `mehr als halb so ${size}`, `weniger als halb so ${size}`];
  const grow = box ? `alle Kanten ${factor === 2 ? "verdoppelst" : "verdreifachst"}` : `die Kante ${factor === 2 ? "verdoppelst" : "verdreifachst"}`;
  const guess = st(
    box
      ? `Ein zweiter Quader hat ${double ? "doppelt" : "halb"} so viel Volumen wie ${what}. Alle seine Kanten sind im selben Verhältnis ${double ? "länger" : "kürzer"}. Was vermutest du für seine Höhe, bevor du rechnest?`
      : `Ein Würfel soll ${double ? "doppelt" : "halb"} so viel Volumen haben wie ${what}. Was vermutest du für seine Kante, bevor du rechnest?`,
    [{ t: "text", parts: [box ? "Seine Höhe ist " : "Seine Kante ist ", selectMix(rng, options, 1, () => `Probiere es mit der Tabelle: Wenn du ${grow}, wächst das Volumen viel stärker als die Kanten. Was heißt das umgekehrt?`), box ? " wie vorher." : "."] }],
    `Was passiert mit dem Volumen, wenn du ${grow}? Wie ist es umgekehrt?`,
    `Wie verändert sich das Volumen in deiner Tabelle, wenn du ${grow}?`,
    double ? "Das Doppelte des Volumens braucht weniger als die doppelte Kante, denn die Kante wirkt dreimal.; Umgekehrt braucht das halbe Volumen mehr als die halbe Kante." : "Das halbe Volumen braucht mehr als die halbe Kante, denn die Kante wirkt dreimal.; Umgekehrt braucht das doppelte Volumen weniger als die doppelte Kante.",
  );
  const num = st(
    `Ein anderer Körper hat ${K ** 3}-mal so viel Volumen wie ${what}, alle Kanten sind im selben Verhältnis größer. Wie lang ist die ${word} des neuen Körpers?`,
    [text(`Die ${word} ist `, sgap(K * base, { width: 3, signed: false, unit: "cm", mistakes: [mk(K ** 3 * base, "Das ist das Volumenverhältnis mal die Länge. Die Kanten wachsen langsamer als das Volumen.")] }), " lang.")],
    "Alle Kanten wachsen mit demselben Faktor. Aus welchem Kantenfaktor entsteht der Volumenfaktor?",
    `Welche Zahl mal sich selbst und noch einmal mit sich selbst ergibt ${K ** 3}?`,
    `Volumenfaktor ${K ** 3} = ${K} · ${K} · ${K}, also ist jede Kante ${K}-mal so lang.; ${K} · ${base} cm = ${K * base} cm.`,
  );
  return [guess, num];
}

function wuerfel(level: Lvl, rng: () => number): Draft {
  if (level < 3) {
    const k = level === 1 ? 2 : 3;
    // Kanten der Tabelle: ein Paar (a, k·a) für den Vergleich plus zwei weitere Kanten, aufsteigend
    const base = pick(rng, level === 1 ? [1, 2, 3, 4, 5] : [1, 2, 3]);
    const others = retry(() => {
      const c = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12], 2);
      return c.some((v) => v === base || v === k * base) ? null : c;
    });
    const edges = [base, k * base, ...others].sort((u, v) => u - v);
    const rows = edges.map((a, i) => {
      if (i === 0) return [`${a}`, `${6 * a * a}`, `${a * a * a}`];
      return [`${a}`, [sgap(6 * a * a, { width: 4, signed: false })], [sgap(a * a * a, { width: 3, signed: false })]];
    });
    const tab = table(["Kante in cm", "Oberfläche in cm²", "Volumen in cm³"], rows as (string | ReturnType<typeof sgap>[])[][]);
    const aFrom = base;
    const aTo = aFrom * k;
    const oFrom = 6 * aFrom * aFrom, oTo = 6 * aTo * aTo;
    const vFrom = aFrom ** 3, vTo = aTo ** 3;
    const kids = pick(rng, ["Das Volumen wird 6-mal so groß", "Die Oberfläche wird 3-mal so groß"]);
    void kids;
    const stepTable = st(
      "Ergänze die Tabelle für Würfel mit verschiedenen Kantenlängen. Die erste Zeile ist schon ausgefüllt.",
      [tab],
      "Ein Würfel hat 6 gleich große Quadrate als Oberfläche. Wie groß ist ein Quadrat bei der Kante der ersten leeren Zeile?",
      "Das Volumen eines Würfels ist Kante · Kante · Kante. Rechne zuerst die erste leere Zeile der Tabelle aus.",
      "Oberfläche = 6 · Kante · Kante.; Volumen = Kante · Kante · Kante.",
    );
    const stepFactor = st(
      `Die Kante eines Würfels wird ${k === 2 ? "verdoppelt" : "verdreifacht"}, zum Beispiel von ${aFrom} cm auf ${aTo} cm. Das Ergebnis vergleichst du mit der Tabelle.`,
      [text(`Die Oberfläche wird das `, ugap(k * k, { width: 2, mistakes: [mk(k, `Das gilt nur für die Kante. Die Oberfläche besteht aus Quadraten: Wie viel mal so groß wird ein Quadrat, wenn die Seite ${k === 2 ? "doppelt" : "dreimal"} so lang ist?`)] }), `-fache. Das Volumen wird das `, ugap(k ** 3, { width: 3, mistakes: [mk(k * k, "Das ist der Faktor der Oberfläche. Das Volumen hat eine Richtung mehr: Rechne Länge · Breite · Höhe."), mk(k, "Das gilt nur für die Kante. Rechne in der Tabelle nach.")] }), "-fache.")],
      `Teile die Oberfläche bei ${aTo} cm durch die Oberfläche bei ${aFrom} cm. Mache dasselbe mit dem Volumen.`,
      `${oTo} : ${oFrom} ist der Faktor der Oberfläche. Wie groß ist ${vTo} : ${vFrom}?`,
      `Oberfläche: ${oTo} : ${oFrom} = ${k * k}.; Volumen: ${vTo} : ${vFrom} = ${k ** 3}.`,
    );
    const stepWhy = st(
      `Warum wächst das Volumen stärker als die Kante, wenn die Kante ${k === 2 ? "doppelt" : "dreimal"} so lang wird? Welche Begründung stimmt?`,
      [choose(rng,
        `Länge, Breite und Höhe wachsen alle: ${k} · ${k} · ${k} = ${k ** 3}-mal so viel Volumen.`,
        [
          `Das Volumen wächst um ${3 * k}, denn ${k} + ${k} + ${k}.`,
          `Jede Fläche wird ${k * k}-mal so groß, also wird auch das Volumen ${k * k}-mal so groß.`,
          `Die Kante wird ${k}-mal so lang, und das Volumen ist ein Würfel mit dieser Kante, deshalb wächst es genauso, nämlich ${k}-mal, wie die Kante selbst.`,
        ],
        [
          "Beim Volumen wird nicht addiert, sondern multipliziert: Länge mal Breite mal Höhe.",
          "Das gilt für die Oberfläche. Das Volumen hat noch eine Richtung mehr: die Höhe.",
          `Das Volumen ist Länge mal Breite mal Höhe. Wie oft kommt der Faktor ${k} darin vor?`,
        ])],
      "Schreibe das Volumen eines Würfels mit der Kante a als Produkt. Was passiert mit jedem Faktor?",
      `Das Volumen ist a · a · a. Ersetze jedes a durch ${k} · a und rechne den Faktor zusammen.`,
      `Jede der drei Längen wird ${k}-mal so groß.; ${k} · ${k} · ${k} = ${k ** 3}.`,
    );
    const stepsBack = kernSteps(rng, level === 1 ? pick(rng, [4, 5]) : pick(rng, [4, 5, 6]), `der Würfel mit der Kante ${base} cm`, base, "Kante", k);
    return { intro: [text("Würfel wachsen. Du untersuchst, was dabei mit Oberfläche und Volumen passiert.")], steps: [stepTable, stepFactor, stepWhy, ...stepsBack] };
  }
  // Stufe 3: Quader mit quadratischer Grundfläche, zwei Arten zu vergrößern
  const kk = pick(rng, [2, 3]);
  const kWord = kk === 2 ? "verdoppelst" : "verdreifachst";
  const { a, c } = retry(() => {
    const a = randInt(rng, 2, 6);
    const c = randInt(rng, 1, 8);
    const ratio = (a + 2 * kk * c) / (a + 2 * c);
    return Math.abs(ratio * 100 - Math.round(ratio * 100)) < 1e-9 && c !== a ? { a, c } : null;
  });
  const oQ = (x: number, y: number) => 2 * x * x + 4 * x * y;
  const vQ = (x: number, y: number) => x * x * y;
  const o1 = oQ(a, c), v1 = vQ(a, c);
  const o2 = oQ(kk * a, kk * c), v2 = vQ(kk * a, kk * c);
  const o3 = oQ(a, kk * c), v3 = vQ(a, kk * c);
  const nameK = kk === 2 ? "verdoppelt" : "verdreifacht";
  const rows = [
    [`${a} cm · ${a} cm · ${c} cm`, `${o1}`, `${v1}`],
    [`${kk * a} cm · ${kk * a} cm · ${kk * c} cm`, [sgap(o2, { width: 5, signed: false })], [sgap(v2, { width: 5, signed: false })]],
    [`${a} cm · ${a} cm · ${kk * c} cm`, [sgap(o3, { width: 4, signed: false })], [sgap(v3, { width: 4, signed: false })]],
  ];
  const stepTable = st(
    `Ein Quader hat die Maße ${a} cm mal ${a} cm mal ${c} cm. Du ${kWord} ihn auf zwei Arten: alle drei Kanten, oder nur die Höhe. Ergänze die Tabelle.`,
    [table(["Maße", "Oberfläche in cm²", "Volumen in cm³"], rows as (string | ReturnType<typeof sgap>[])[][])],
    "Die Oberfläche besteht aus zwei Quadraten (oben und unten) und vier gleich großen Rechtecken. Rechne zuerst die zweite Zeile der Tabelle aus.",
    `Bei ${kk * a} mal ${kk * a} mal ${kk * c} sind es zwei Quadrate mit ${kk * a} cm Seite und vier Rechtecke mit ${kk * a} cm mal ${kk * c} cm. Wie groß ist die Oberfläche zusammen?`,
    `Oberfläche = 2 · Grundfläche + 4 · Seitenfläche, Volumen = Grundfläche · Höhe.; Erste Zeile: Oberfläche ${o1} cm², Volumen ${v1} cm³.`,
  );
  const fo = o2 / o1, fv = v2 / v1;
  const stepAll = st(
    `Um welchen Faktor werden Oberfläche und Volumen größer, wenn alle drei Kanten ${nameK} werden? Vergleiche die ersten beiden Zeilen.`,
    [text("Die Oberfläche wird das ", ugap(fo, { width: 2, mistakes: [mk(kk, `Wird jede Kante ${kk}-mal so lang, wird jede Fläche mehr als ${kk}-mal so groß. Teile die Oberflächen durch einander.`)] }), "-fache, das Volumen das ", ugap(fv, { width: 3, mistakes: [mk(fo, "Das ist der Faktor der Oberfläche. Teile die Volumina durch einander.")] }), "-fache.")],
    `Teile die Zahlen in der Tabelle: ${o2} durch ${o1} und ${v2} durch ${v1}.`,
    `Länge, Breite und Höhe werden jeweils ${kk}-mal so groß. Wie oft kommt der Faktor ${kk} im Volumen vor, wie oft in einer Fläche?`,
    `Oberfläche: ${o2} : ${o1} = ${fo}.; Volumen: ${v2} : ${v1} = ${fv}.`,
  );
  const ho = o3 / o1;
  const stepHeight = st(
    `Und wenn nur die Höhe ${nameK} wird? Vergleiche den ersten Quader mit dem dritten Quader der Tabelle.`,
    [text("Das Volumen wird das ", ugap(kk, { width: 2 }), "-fache, die Oberfläche das ", sgap(ho, { width: 4, signed: false, decimal: true, mistakes: [mk(kk, "Die Oberfläche besteht aus mehr als der Seitenfläche. Zwei Flächen (oben und unten) bleiben gleich groß. Teile die Oberflächen durch einander.")] }), "-fache.")],
    `Teile ${v3} durch ${v1} und ${o3} durch ${o1}.`,
    "Das Volumen hängt von allen drei Maßen ab, die Oberfläche hat Teile, die sich nicht ändern: die Grundfläche oben und unten.",
    `Volumen: ${v3} : ${v1} = ${kk}.; Oberfläche: ${o3} : ${o1} = ${fmt(ho)}. Die Oberfläche wird weniger als ${kk}-mal so groß.`,
  );
  const stepWhy = st(
    `Warum wird die Oberfläche weniger als ${kk}-mal so groß, obwohl die Höhe ${kk}-mal so groß ist? Welche Begründung stimmt?`,
    [choose(rng,
      "Nur die vier Seitenflächen wachsen, oben und unten bleiben gleich.",
      [
        "Alle sechs Flächen wachsen, aber weniger stark.",
        "Die Oberfläche wächst immer langsamer als das Volumen.",
        "Die Höhe geht in die Oberfläche nur einmal ein, deshalb wirkt eine Vergrößerung der Höhe nur halb so stark wie bei Länge und Breite.",
      ],
      [
        "Das passt nicht zur Tabelle: Oben und unten haben sich nicht geändert. Welche Flächen ändern sich wirklich?",
        `Das gilt nicht allgemein. Bei allen drei Kanten wurde die Oberfläche ${fo}-mal so groß, das Volumen ${fv}-mal. Welche Teile ändern sich hier?`,
        `Die Höhe geht in vier Seitenflächen ein, nicht halb. Schau, welche Flächen sich ändern, wenn die Höhe ${nameK} wird.`,
      ])],
    "Welche Flächen des Quaders ändern sich, wenn nur die Höhe wächst? Welche nicht?",
    `Oben und unten liegen die Quadrate. Ändern sie sich, wenn die Höhe ${nameK} wird?`,
    `Die vier Seitenflächen werden ${kk}-mal so groß.; Die Flächen oben und unten bleiben gleich, deshalb wird die Oberfläche weniger als ${kk}-mal so groß.`,
  );
  return {
    intro: [text("Ein Quader hat eine quadratische Grundfläche. Du vergleichst zwei Arten, ihn größer zu machen.")],
    steps: [stepTable, stepAll, stepHeight, stepWhy, ...kernSteps(rng, pick(rng, [4, 5]), `der Quader mit ${a} cm mal ${a} cm mal ${c} cm`, c, "Höhe", kk)],
  };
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

/** Vieleck auf Gitterpunkten: Stufe 1 Rechteck oder L-Form mit waagerechten und senkrechten Seiten, sonst Dreieck oder Viereck mit schrägen Seiten */
function pickPolygon(level: Lvl, rng: () => number): Pt[] {
  if (level === 1) {
    return retry(() => {
      const w = randInt(rng, 3, 7), h = randInt(rng, 2, 5);
      const x0 = randInt(rng, 1, 9 - w), y0 = randInt(rng, 1, 7 - h);
      if (coinish(rng)) return [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]] as Pt[];
      const cw = randInt(rng, 1, w - 2), ch = randInt(rng, 1, h - 1);
      if (cw < 1 || ch < 1) return null;
      return [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h - ch], [x0 + w - cw, y0 + h - ch], [x0 + w - cw, y0 + h], [x0, y0 + h]] as Pt[];
    });
  }
  return retry(() => {
    const n = level === 2 ? 3 : 4;
    const raw: Pt[] = Array.from({ length: n + 1 }, () => [randInt(rng, 1, 9), randInt(rng, 1, 7)] as Pt);
    const hl = hull(raw);
    if (hl.length !== n) return null;
    const a2 = polyArea2(hl), r = polyBoundary(hl);
    const inner = (a2 - r + 2) / 2;
    if (a2 < 12 || a2 > (level === 2 ? 36 : 50) || r < 6 || r > 16 || inner < 2 || inner > 18) return null;
    // keine zu langen, flachen Figuren
    return hl;
  });
}
const coinish = (rng: () => number) => rng() < 0.5;

function pickFormel(level: Lvl, rng: () => number): Draft {
  // Reihe 1: keine Innenpunkte, Randpunkte r wachsen (A = r/2 − 1)
  const r0 = randInt(rng, 3, 6);
  const row1 = Array.from({ length: 4 }, (_, i) => r0 + 2 * i); // r = 3|4, 5|6, …
  const gapIdx = 3;
  const t1 = table(["Randpunkte r", "Innenpunkte i", "Fläche in Kästchen"], row1.map((r, k) => [
    `${r}`, "0", k === gapIdx ? [sgap(r / 2 - 1, { width: 3, signed: false, decimal: true, mistakes: [mk(r / 2, "Das ist r : 2 ohne den letzten Schritt. Vergleiche mit den Zeilen darüber, wie viel kleiner die Fläche ist."), mk(r - 1, "Schau, wie sich die Fläche von Zeile zu Zeile ändert, wenn r um 2 wächst.")] })] : [fmt(r / 2 - 1)],
  ]));
  const step1 = st(
    "Alle Vielecke der Tabelle haben Eckpunkte auf Gitterpunkten und keinen Punkt im Innern. Welche Fläche gehört zur letzten Zeile? Suche das Muster.",
    [t1],
    "Wie ändert sich die Fläche, wenn r um 2 größer wird? Setze das Muster fort.",
    `Um wie viel wächst die Fläche von Zeile zu Zeile? In der letzten Zeile ist r = ${row1[gapIdx]}.`,
    `Die Fläche ist immer r : 2 − 1.; Für r = ${row1[gapIdx]}: ${row1[gapIdx]} : 2 − 1 = ${fmt(row1[gapIdx] / 2 - 1)}.`,
  );
  // Reihe 2: r = 4 (oder 6), Innenpunkte wachsen (A = i + r/2 − 1)
  const rFix = pick(rng, level === 1 ? [4, 6] : [4, 6, 8]);
  const iRows = [0, 1, 2, 5];
  const t2 = table(["Randpunkte r", "Innenpunkte i", "Fläche in Kästchen"], iRows.map((i, k) => [
    `${rFix}`, `${i}`, k === 3 ? [sgap(i + rFix / 2 - 1, { width: 3, signed: false, mistakes: [mk(i, "Auch die Randpunkte tragen etwas zur Fläche bei. Schau in die erste Zeile: Dort ist i = 0 und die Fläche nicht 0.")] })] : [fmt(i + rFix / 2 - 1)],
  ]));
  const step2 = st(
    `Jetzt ist r immer ${rFix}. Die Zahl der Innenpunkte i ändert sich. Welche Fläche gehört zur letzten Zeile?`,
    [t2],
    "Wie ändert sich die Fläche, wenn ein Innenpunkt dazukommt?",
    `Um wie viel wächst die Fläche von Zeile zu Zeile? In der ersten Zeile ist sie ${fmt(rFix / 2 - 1)}.`,
    `Mit jedem Innenpunkt wächst die Fläche um 1.; Für i = 5: ${fmt(rFix / 2 - 1)} + 5 = ${fmt(5 + rFix / 2 - 1)}.`,
  );
  // Formel
  const formula: TermGap = { gap: "term", answer: "i + r/2 - 1", vars: ["i", "r"], fraction: true, width: 10, mistakes: [
    { term: "i + r/2", message: "Die erste Tabelle zeigt: Ohne Innenpunkte ist die Fläche r : 2 − 1. Fehlt dir noch etwas?" },
    { term: "i + r - 1", message: "Wenn r um 2 wächst, wächst die Fläche nur um 1. Wie kommst du von r zu dem, was dazukommt?" },
    { term: "i + r/2 + 1", message: "Setze eine Zeile der ersten Tabelle in deinen Term ein. Stimmt das Ergebnis?" },
  ] };
  const step3 = st(
    "Schreibe die Fläche A als Term mit den Zahlen r und i, so wie es beide Tabellen zeigen.",
    [text("A = ", formula)],
    "Die erste Tabelle zeigt, was r allein macht (i = 0), die zweite, was i dazutut. Setze beides zusammen.",
    "Aus der ersten Tabelle: A = r : 2 − 1. Wie ändert sich das, wenn i Innenpunkte dazukommen?",
    "Die Fläche ist A = i + r/2 − 1.; Das ist die Formel von Pick.",
  );
  // Figur: zählen und rechnen
  const poly = pickPolygon(level, rng);
  const R = polyBoundary(poly), I = innerOf(poly), A = (polyArea2(poly)) / 2;
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  const grid: Content = { t: "grid", cols: 10, rows: 8, polygons: [{ points: poly, label: "" }], caption: "Alle Ecken liegen auf Gitterpunkten." };
  const step4 = st(
    "Zähle bei dem Vieleck die Randpunkte r (alle Gitterpunkte auf der Umrandung, auch die Ecken) und die Innenpunkte i.",
    [grid, text("r = ", ugap(R, { width: 2, mistakes: [mk(poly.length, "Das sind nur die Ecken. Auch die Gitterpunkte auf den Seiten gehören zum Rand.")] }), "   i = ", ugap(I, { width: 2 }))],
    "Zähle zuerst die Gitterpunkte auf dem Rand, auch die zwischen den Ecken. Dann die Gitterpunkte, die ganz im Innern liegen.",
    level === 1
      ? "Bei Seiten, die waagerecht oder senkrecht laufen, liegt auf jedem Kästchenpunkt der Seite ein Randpunkt."
      : "Bei schrägen Seiten kann es zwischen den Ecken weitere Gitterpunkte geben. Prüfe jede Seite einzeln.",
    `Randpunkte: ${R}.; Innenpunkte: ${I}.`,
  );
  const step5 = st(
    "Berechne mit der Formel die Fläche des Vielecks.",
    [grid, text("Das Vieleck hat ", sgap(A, { width: 4, signed: false, decimal: true, mistakes: [mk(I + R / 2, "Du musst am Ende noch 1 abziehen.")] }), " Kästchen.")],
    "Setze die gezählten Zahlen in deine Formel ein.",
    `Setze r = ${R} und i = ${I} ein.`,
    `A = ${I} + ${R}/2 − 1 = ${fmt(A)}.; Die Formel von Pick spart das Zerlegen in Dreiecke und Rechtecke.`,
  );
  const steps = [step1, step2, step3, step4, step5];
  // Knobelkern: mehrere Lösungen (Paare aus Randpunkten und Innenpunkten zu einer Fläche)
  {
    const target = randInt(rng, 6, 14);
    const oldCond = level === 1 ? `x/2 + y - 1 = ${target} and x >= 3 and y >= 0` : level === 2 ? `x/2 + y - 1 = ${target} and x >= 3 and y >= 1` : `x/2 + y - 1 = ${target} and x >= 4 and y >= 0 and x <= 20`;
    // r gerade (sonst wäre i keine ganze Zahl): sin(pi · r/2) = 0
    const cond = `x/2 + y - 1 = ${target} and x >= 3 and y >= ${level === 2 ? 1 : 0} and sin(pi*x/2) = 0`;
    const ex: Pt[] = [];
    for (let r = (level === 3 ? 4 : 3); r <= 20 && ex.length < 2; r += 1) {
      const i = target + 1 - r / 2;
      if (Number.isInteger(i) && i >= (level === 2 ? 1 : 0)) ex.push([r, i]);
    }
    steps.push(st(
      `Ein Gitterpunkt-Vieleck soll die Fläche ${target} Kästchen haben. Nenne zwei verschiedene Möglichkeiten für die Zahl der Randpunkte r und der Innenpunkte i${level === 2 ? " (mindestens ein Innenpunkt)" : ""}.`,
      // keyAs: sichtbar ist die Aufgabe unverändert, nur die Prüfung ist genauer
      [{ t: "solset", answer: ex, pairs: true, fields: 2, accept: cond, noEmpty: true, allLabel: false, lead: "(r | i) ∈", signed: false, keyAs: [{ t: "solset", answer: ex, pairs: true, fields: 2, accept: oldCond, noEmpty: true, allLabel: false, lead: "(r | i) ∈", signed: false }] }],
      "Welche Paare (r | i) ergeben die Fläche? Wie hängen r und i bei dieser Fläche zusammen?",
      `Setze deine Formel mit A = ${target} an. Wähle eine Zahl für r und überlege, welche Zahl für i dann passt.`,
      `i = ${target + 1} − r/2. Zum Beispiel r = ${ex[0][0]}, i = ${ex[0][1]} und r = ${ex[1][0]}, i = ${ex[1][1]}.; Es gibt mehrere Möglichkeiten, denn r und i hängen nur über die Fläche zusammen.`,
    ));
  }
  if (level === 3) {
    // Umkehrung: Innenpunkte aus Fläche und Rand
    const [r3, a3] = retry(() => {
      const r = randInt(rng, 6, 14);
      const a = randInt(rng, 8, 30);
      const i = a - r / 2 + 1;
      return Number.isInteger(i) && i >= 1 && r % 2 === 0 ? ([r, a] as [number, number]) : null;
    });
    const i3 = a3 - r3 / 2 + 1;
    steps.push(st(
      `Ein anderes Vieleck mit Ecken auf Gitterpunkten hat r = ${r3} Randpunkte und eine Fläche von ${a3} Kästchen. Wie viele Innenpunkte hat es?`,
      [text("Es hat ", ugap(i3, { width: 3, mistakes: [mk(a3 - r3 / 2, "Rechne auch den Summanden −1 der Formel mit. Stelle A = i + r/2 − 1 nach i um.")] }), " Innenpunkte.")],
      "Setze die bekannten Zahlen in die Formel ein und löse nach i auf.",
      `A = i + r/2 − 1 mit A = ${a3} und r = ${r3}. Bringe alles außer i auf die andere Seite.`,
      `${a3} = i + ${r3}/2 − 1, also i = ${a3} − ${r3 / 2} + 1 = ${i3}.`,
    ));
  }
  void xs; void ys;
  return { intro: [text("Auf dem Gitterpapier liegen Vielecke, deren Ecken auf Gitterpunkten sitzen. Georg Pick fand eine Formel für ihre Fläche. Du findest sie selbst.")], steps };
}

export const k8Knobel2Blocks: BlockDef[] = [
  block("knobel-fl-spitze", ALL, spitze),
  block("knobel-fl-wuerfel", ALL, wuerfel),
  block("knobel-fl-pick", ALL, pickFormel),
];

void geo; void polyArea2;
