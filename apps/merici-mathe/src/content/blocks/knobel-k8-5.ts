// Klasse 8 · Kapitel 5 · Lineare Gleichungssysteme: Knobelaufgaben aus docs/plan-knobeln/KLASSE-7-8.md.
// Erst knobeln, dann mit Gleichungen erklären. Offene Antworten prüft die App über Bedingungen (accept, distinct),
// Vermutungen sind Auswahlfragen ohne Wertung (free), Begründungen Auswahlfragen mit Rückmeldung je falscher Option.

import type { BlockDef, Content, EquationGap, GridPointGap, MathContent, NumberGap, Pt, SketchContent, SketchItem, Step } from "../types";
import {
  ALL, block, choose, type Draft, fmt, mk, pick, randInt, retry, selectM, sgap, st, table, text, ugap,
} from "./util-knobel-k8";

type Lvl = 1 | 2 | 3;

const eqGap = (answer: string, mistakes: { equation: string; message: string }[] = []): EquationGap => ({
  gap: "equation", answer, vars: ["x", "y"], form: "model", width: 14, ...(mistakes.length ? { mistakes } : {}),
});
const mathLine = (tex: string, slots: NumberGap[] = []): MathContent => ({ t: "math", tex, ...(slots.length ? { slots } : {}) });
/** Term a·x + b·y als TeX mit Vorzeichen: „2x+4y“, „x-3y“ */
const lhs = (p: number, q: number) => {
  const part = (c: number, v: string, first: boolean) => `${c < 0 ? "-" : first ? "" : "+"}${Math.abs(c) === 1 ? "" : Math.abs(c)}${v}`;
  return `${part(p, "x", true)}${q === 0 ? "" : part(q, "y", false)}`;
};
const guess = (question: string, options: string[], right: number, before: Content[] = []): Step => st(
  question,
  [...before, { t: "choice", options, answer: [right], free: true }],
  "Hier gibt es kein Falsch. Schätze aus dem Bauch.",
  "Wähle das, was dir am wahrscheinlichsten vorkommt.",
  "Ob deine Vermutung stimmt, zeigt der nächste Schritt.",
);

// ===========================================================================
// knobel-lgs-zahlen: Zahlendreieck

/** Vieleck mit Ecken (Kreise mit Namen) und Summen auf den Seiten */
function ring(corners: Pt[], names: string[], sides: string[]): SketchContent {
  const items: SketchItem[] = [];
  const cx = corners.reduce((s, c) => s + c[0], 0) / corners.length, cy = corners.reduce((s, c) => s + c[1], 0) / corners.length;
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % corners.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u: Pt = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    items.push({ k: "line", from: [a[0] + u[0] * 0.8, a[1] + u[1] * 0.8], to: [b[0] - u[0] * 0.8, b[1] - u[1] * 0.8] });
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const d = Math.hypot(mx - cx, my - cy);
    items.push({ k: "text", at: [mx + (mx - cx) / d * 0.75, my + (my - cy) / d * 0.6], text: sides[i], bold: true });
  });
  corners.forEach((c, i) => {
    items.push({ k: "circle", center: c, r: 0.75, fill: true });
    items.push({ k: "text", at: c, text: names[i], bold: true });
  });
  return { t: "sketch", width: 10, height: 8, items };
}
const triangle = (s: number[]) => ring([[1.5, 1.2], [5, 6.8], [8.5, 1.2]], ["a", "b", "c"], [String(s[0]), String(s[1]), String(s[2])]);
const square = (s: string[]) => ring([[2, 6.5], [8, 6.5], [8, 1.5], [2, 1.5]], ["a", "b", "c", "d"], s);

function triCorners(rng: () => number, lo: number, hi: number) {
  return retry(() => {
    const a = randInt(rng, lo, hi), b = randInt(rng, lo, hi), c = randInt(rng, lo, hi);
    return new Set([a, b, c]).size === 3 ? [a, b, c] : null;
  });
}

function triangleStep(rng: () => number, lo: number, hi: number, trial: boolean) {
  const [a, b, c] = triCorners(rng, lo, hi);
  const s = [a + b, b + c, c + a];
  const field = (v: number, other: number[]) => sgap(v, { width: 3, signed: false, mistakes: other.map((o) => mk(o, "Diese Zahl gehört in eine andere Ecke. Prüfe die beiden Seiten an dieser Ecke.")) });
  const total = a + b + c;
  const t = a - 1;
  const way = trial
    ? `Probiere a = ${t}:\nb = ${s[0]} − ${t} = ${s[0] - t}, c = ${s[2]} − ${t} = ${s[2] - t}\nb + c = ${s[0] - t + s[2] - t}, gebraucht werden ${s[1]}.;\nDie Summe ist um 2 zu groß, also muss a um 1 größer sein.;\nMit a = ${a} passt es:\nb = ${b}, c = ${c} und b + c = ${s[1]}.`
    : `Alle Seiten zusammen:\n${s[0]} + ${s[1]} + ${s[2]} = ${2 * total}\nDarin steckt jede Ecke zweimal, also a + b + c = ${total}.;\nc = ${total} − ${s[0]} = ${c}, a = ${total} − ${s[1]} = ${a}, b = ${total} − ${s[2]} = ${b}.`;
  const step = st(
    "In jeder Ecke steht eine Zahl. Auf jeder Seite steht die Summe ihrer beiden Ecken. Welche Zahlen sind verdeckt?",
    [triangle(s), text("a = ", field(a, [b, c]), "   b = ", field(b, [a, c]), "   c = ", field(c, [a, b]))],
    "Probiere eine Zahl für a. Was folgt dann für b und c? Passt die dritte Seite?",
    trial ? "Mache a um 1 größer. Was passiert dann mit b, mit c und mit ihrer Summe?" : "Gibt es eine Rechnung, in der alle drei Seiten vorkommen? Wie oft zählt dann jede Ecke?",
    way,
  );
  return { step, s };
}

function zahlen(level: Lvl, rng: () => number): Draft {
  if (level === 1) {
    const { step } = triangleStep(rng, 3, 20, true);
    const [A, B, C] = triCorners(rng, 90, 160);
    const P = A + B, Q = B + C, R = C + A, T = A + B + C;
    const step2 = st(
      `Neues Dreieck: Auf den Seiten stehen ${P}, ${Q} und ${R}. Wie groß ist die Summe aller drei Ecken? Die einzelnen Ecken brauchst du nicht.`,
      [triangle([P, Q, R]), text("a + b + c = ", sgap(T, { width: 4, signed: false, mistakes: [mk(2 * T, "Das ist die Summe der Seiten. Wie oft steckt jede Ecke darin?")] }))],
      "Addiere alle Seiten. Welche Ecken stecken in dieser Summe, und wie oft?",
      "Vergleiche beim ersten Dreieck die Summe der drei Seiten mit der Summe deiner drei Ecken.",
      `Summe der Seiten:\n${P} + ${Q} + ${R} = ${2 * T}\nBeim ersten Dreieck ist die Eckensumme genau die Hälfte davon.;\nHier also:\na + b + c = ${2 * T} : 2 = ${T}`,
    );
    const step3 = st(
      "Warum klappt der Trick mit der Hälfte? Welche Begründung stimmt?",
      [choose(rng, "Jede Ecke liegt an genau zwei Seiten und wird deshalb doppelt gezählt.", [
        "Ein Dreieck hat drei Seiten, also teilt man durch die Zahl der Seiten.",
        "Auf jeder Seite stehen zwei Ecken, deshalb ist jede Seite doppelt so groß wie eine Ecke.",
        "Die Summe der Seiten ist immer gerade, und gerade Zahlen kann man ohne Rest halbieren.",
      ], [
        "Geteilt wird durch 2, nicht durch 3. Zähle, an wie vielen Seiten eine Ecke liegt.",
        "Die Ecken sind verschieden groß. Zähle, wie oft eine Ecke in der Summe aller Seiten vorkommt.",
        "Das stimmt hier, erklärt aber nicht, warum dabei die Eckensumme herauskommt.",
      ])],
      "Schreibe die drei Seiten als Summen mit a, b und c untereinander.",
      "Zähle in deinen drei Summen, wie oft der Buchstabe a vorkommt.",
      "(a + b) + (b + c) + (c + a) = 2 · (a + b + c).",
    );
    return { intro: [text("Ein Zahlendreieck: In den Kreisen stehen verdeckte Zahlen.")], steps: [step, step2, step3] };
  }
  if (level === 2) {
    const { step } = triangleStep(rng, 8, 45, false);
    const v = retry(() => {
      const a = randInt(rng, 2, 6), b = randInt(rng, 8, 20), c = randInt(rng, 8, 20), d = randInt(rng, 8, 20);
      const s = [a + b, b + c, c + d, d + a];
      const a2 = a + randInt(rng, 2, 5);
      return a2 < s[0] && s[1] - (s[0] - a2) > 0 && s[3] - a2 > 0 ? { a, a2, s } : null;
    });
    const { a, a2, s } = v;
    const sol = (x: number) => [s[0] - x, s[1] - s[0] + x, s[3] - x];
    const row = (x: number) => [`${x}`, ...sol(x).map((y) => [sgap(y, { width: 3 })])];
    const step2 = st(
      "Jetzt ein Viereck. Finde zwei verschiedene Lösungen: einmal mit a in der ersten Zeile, einmal mit a in der zweiten.",
      [square(s.map(String)), table(["a", "b", "c", "d"], [row(a), row(a2)])],
      "Geh reihum: Aus a folgt b, aus b folgt c, aus c folgt d.",
      "Ziehe an jeder Seite die schon bekannte Ecke ab. Prüfe am Ende die vierte Seite.",
      `Geh reihum.\nb = ${s[0]} − a, c = ${s[1]} − b, d = ${s[2]} − c.;\nDie vierte Seite d + a = ${s[3]} passt jedes Mal von selbst.`,
    );
    const step3 = st(
      "Beim Dreieck gab es genau eine Lösung, beim Viereck viele. Warum?",
      [choose(rng, "Gegenüberliegende Seiten haben dieselbe Summe, die vierte Seite sagt nichts Neues.", [
        "Das Viereck hat mehr Ecken als Seiten, deshalb bleibt eine Ecke ohne jede Gleichung.",
        "Beim Viereck sind die Zahlen auf den Seiten größer, deshalb gibt es mehr Möglichkeiten.",
        "Bei vier Gleichungen kann man das Einsetzungsverfahren grundsätzlich nicht verwenden.",
      ], [
        "Das Viereck hat vier Ecken und vier Seiten. Vergleiche die Summen gegenüberliegender Seiten.",
        "An der Größe liegt es nicht. Vergleiche die Summen gegenüberliegender Seiten.",
        "Einsetzen geht hier gut, du hast es reihum getan. Vergleiche gegenüberliegende Seiten.",
      ])],
      "Addiere oben und unten, dann links und rechts. Was fällt auf?",
      "Vergleiche die beiden Summen gegenüberliegender Seiten. Welche Ecken stecken darin?",
      `${s[0]} + ${s[2]} = ${s[0] + s[2]} und ${s[1]} + ${s[3]} = ${s[1] + s[3]}.;\nBeide Male ist es a + b + c + d. Eine der vier Gleichungen folgt aus den anderen drei.`,
    );
    return { intro: [text("Zahlenrätsel mit verdeckten Ecken.")], steps: [step, step2, step3] };
  }
  const c = retry(() => {
    const s1 = randInt(rng, 9, 24), s2 = randInt(rng, 9, 24), s3 = randInt(rng, 9, 24);
    const s4 = s1 + s3 - s2;
    const min = Math.max(1, s1 - s2 + 1), max = Math.min(s1, s4) - 1;
    const count = max - min + 1;
    return s4 >= 8 && s4 !== s2 && count >= 3 && count <= 20 && count !== s1 - 1 ? { s1, s2, s3, s4, min, max, count } : null;
  });
  const { s1, s2, s3, s4, min, max, count } = c;
  const intro = [text("Ein Viereck mit verdeckten Zahlen in den Ecken. Auf jeder Seite steht die Summe ihrer beiden Ecken. Eine Seite ist noch leer."), square([`${s1}`, `${s2}`, `${s3}`, "?"])];
  const step0 = guess("Vermute: Welche Zahlen kann man auf die leere Seite schreiben?", ["jede beliebige Zahl", "nur eine einzige Zahl", "nur gerade Zahlen"], 1);
  const step1 = st(
    "Welche Zahl muss auf die leere Seite, damit es überhaupt passende Ecken gibt?",
    [text("Auf die Seite gehört ", sgap(s4, { width: 3, signed: false, mistakes: [mk(s2, "Probiere es aus: Wähle a und rechne reihum."), mk(s1 + s2 - s3, "Prüfe, welche Seiten sich gegenüberliegen.")] }), ".")],
    "Wähle selbst eine Zahl für a und rechne reihum b, c und d aus. Was ergibt d + a? Probiere ein zweites a.",
    "Vergleiche oben und unten mit links und rechts. Welche Ecken stecken jeweils darin?",
    `Oben und unten zusammen sind a + b + c + d, links und rechts auch.;\n${s1} + ${s3} = ${s2} + Seite, also Seite = ${s1} + ${s3} − ${s2} = ${s4}.`,
  );
  const step2 = st(
    `Jetzt steht ${s4} auf der Seite. Wie viele Lösungen gibt es, wenn in jeder Ecke eine ganze Zahl ab 1 steht?`,
    [square([`${s1}`, `${s2}`, `${s3}`, `${s4}`]), text("Es gibt ", ugap(count, { width: 3, mistakes: [mk(s1 - 1, "Prüfe auch c und d: Bleiben sie für jedes a mindestens 1?"), mk(count - 1, "Zähle die kleinste und die größte mögliche Zahl für a mit."), mk(max, "Kann a wirklich so klein wie 1 sein? Prüfe c.")] }), " Lösungen.")],
    "Ist a gewählt, stehen alle anderen Ecken fest. Welche a sind erlaubt?",
    "Schreibe b, c und d mit a. Wann ist jede Ecke mindestens 1?",
    `b = ${s1} − a, c = ${s2} − b, d = ${s4} − a.;\nAlle mindestens 1 heißt: a von ${min} bis ${max}.;\nDas sind ${count} Lösungen.`,
  );
  const step3 = st(
    "Warum müssen sich gegenüberliegende Seiten zur gleichen Zahl ergänzen?",
    [choose(rng, "Beide Paare gegenüberliegender Seiten enthalten jede Ecke genau einmal.", [
      "Gegenüberliegende Seiten eines Vierecks sind immer gleich lang und deshalb gleich viel wert.",
      "Jede Ecke gehört zu zwei Seiten, deshalb steht auf allen vier Seiten dieselbe Summe.",
      "Sonst wäre die Summe aller vier Seiten ungerade, und man könnte sie nicht halbieren.",
    ], [
      "Die Länge im Bild hat mit den Zahlen nichts zu tun. Schreibe die Seiten als Summen mit a, b, c, d.",
      "Die vier Zahlen auf den Seiten sind hier verschieden. Schaue auf oben plus unten.",
      "Auch eine gerade Gesamtsumme reicht nicht. Schreibe oben plus unten mit Buchstaben auf.",
    ])],
    "Schreibe oben plus unten mit a, b, c und d auf.",
    "Welche Buchstaben stehen in oben plus unten, welche in links plus rechts?",
    "(a + b) + (c + d) = (b + c) + (d + a).",
  );
  return { intro, steps: [step0, step1, step2, step3] };
}

// ===========================================================================
// knobel-lgs-huehner: Hühner und Kaninchen (ohne und mit x und y)

/** n Köpfe mit je zwei Beinen bzw. Rädern, als Denkbild */
function heads(n: number, wheels: boolean): SketchContent {
  const cols = 7, rows = Math.ceil(n / cols);
  const items: SketchItem[] = [];
  for (let i = 0; i < n; i++) {
    const x = 0.8 + (i % cols) * 1.4, y = (rows - 1 - Math.floor(i / cols)) * 1.9 + 0.4;
    if (wheels) items.push({ k: "line", from: [x - 0.35, y + 0.25], to: [x + 0.35, y + 0.25] }, { k: "circle", center: [x - 0.35, y + 0.25], r: 0.28 }, { k: "circle", center: [x + 0.35, y + 0.25], r: 0.28 });
    else items.push({ k: "circle", center: [x, y + 0.95], r: 0.45, fill: true }, { k: "line", from: [x - 0.15, y + 0.5], to: [x - 0.3, y] }, { k: "line", from: [x + 0.15, y + 0.5], to: [x + 0.3, y] });
  }
  return { t: "sketch", width: 10, height: rows * 1.9 + 0.2, items, alt: `${n} ${wheels ? "Fahrzeuge mit je 2 Rädern" : "Tiere mit je 2 Beinen"}` };
}

function huehner(level: Lvl, rng: () => number): Draft {
  if (level === 3) {
    const s = randInt(rng, 2, 5), k = randInt(rng, 3, 9), h = 3 * s;
    const n = h + k + s, B = 2 * h + 4 * k + 8 * s;
    const field = (v: number) => sgap(v, { width: 3, signed: false });
    const step1 = st(
      "Wie viele Hühner, Kaninchen und Spinnen sind es?",
      [text(field(h), " Hühner, ", field(k), " Kaninchen und ", field(s), " Spinnen.")],
      "Fasse 3 Hühner und 1 Spinne zu einer Gruppe zusammen. Wie viele Köpfe und Beine hat sie?",
      `Die Gruppe hat 4 Köpfe und 14 Beine. Was bleibt für die ${n} Köpfe übrig, wenn alle zuerst 4 Beine bekämen?`,
      `Eine Gruppe aus 3 Hühnern und 1 Spinne hat 4 Köpfe und 14 Beine, das sind 2 Beine weniger als bei 4 Kaninchen.;\nBei ${n} Kaninchen wären es ${4 * n} Beine, es sind ${B}. Es fehlen ${4 * n - B}, also ${s} Gruppen.;\n${s} Spinnen, ${h} Hühner, ${k} Kaninchen.`,
    );
    const L = 2 * randInt(rng, 11, 30);
    const herds = Math.floor((L - 2) / 4);
    const step2 = st(
      `Auf einem anderen Hof gibt es nur Hühner und Kaninchen, von jeder Sorte mindestens eines. Zusammen haben sie ${L} Beine. Wie viele verschiedene Herden sind möglich?`,
      [text("Es gibt ", ugap(herds, { width: 3, mistakes: [mk(Math.floor(L / 4), "Prüfe die Randfälle: Gibt es dann noch mindestens ein Huhn?"), mk(herds + 1, "Von jeder Sorte muss mindestens ein Tier da sein.")] }), " Herden.")],
      "Beginne mit einem Kaninchen. Was passiert, wenn du ein weiteres dazunimmst?",
      "Jedes Kaninchen mehr ersetzt 2 Hühner. Wie weit kannst du das treiben?",
      `Mit k Kaninchen bleiben ${L} − 4k Beine für die Hühner, das ist immer gerade.;\nEs muss mindestens 2 sein, also k von 1 bis ${herds}. Das sind ${herds} Herden.`,
    );
    const minHeads = herds + (L - 4 * herds) / 2, maxHeads = 1 + (L - 4) / 2;
    const step3 = st(
      "Wie viele Tiere hat die kleinste dieser Herden, wie viele die größte?",
      [text("Kleinste Herde: ", sgap(minHeads, { width: 3, signed: false }), " Tiere. Größte Herde: ", sgap(maxHeads, { width: 3, signed: false }), " Tiere.")],
      "Welche Tiere brauchen für dieselben Beine weniger Köpfe?",
      "Bei der kleinsten Herde gibt es möglichst viele Kaninchen, bei der größten möglichst viele Hühner.",
      `Kleinste: ${herds} Kaninchen und ${(L - 4 * herds) / 2} ${(L - 4 * herds) / 2 === 1 ? "Huhn" : "Hühner"}.;\nGrößte: 1 Kaninchen und ${(L - 4) / 2} Hühner.`,
    );
    return { intro: [text(`Im Zoo-Haus leben Hühner, Kaninchen (4 Beine) und Spinnen (8 Beine): zusammen ${n} Köpfe und ${B} Beine. Es gibt 3-mal so viele Hühner wie Spinnen.`)], steps: [step1, step2, step3] };
  }
  const bikes = level === 2;
  const set = bikes
    ? { a: "Fahrräder", b: "Dreiräder", s: "Fahrzeuge", w: "Räder", lb: 3, extra: 1 }
    : { ...pick(rng, [{ a: "Hühner", b: "Kaninchen" }, { a: "Gänse", b: "Ziegen" }, { a: "Tauben", b: "Schafe" }]), s: "Tiere", w: "Beine", lb: 4, extra: 2 };
  const { a, b, s, w, lb, extra } = set;
  // Nicht x = (1 + extra) · y: Sonst wäre der Unterschied x − y genau der Rest und der Ablenker in Schritt 3 zahlenrichtig.
  const [x, y] = retry(() => {
    const u = randInt(rng, 4, 12), v = randInt(rng, 3, 10);
    return u === (1 + extra) * v ? null : [u, v];
  });
  const n = x + y, B = 2 * x + lb * y;
  const intro = [text(`Auf dem Hof ${bikes ? "stehen" : "leben"} ${a} und ${b}: zusammen ${n} ${s} mit ${B} ${w}n.`)];
  const step1 = st(
    "Wie viele sind es jeweils? Knoble ohne x und y. Du darfst jeden Trick benutzen.",
    [text("Es sind ", sgap(x, { width: 3, signed: false, mistakes: x === y ? [] : [mk(y, "Die Zahlen sind vertauscht. Zähle die " + w + " nach.")] }), ` ${a} und `, sgap(y, { width: 3, signed: false }), ` ${b}.`)],
    `Stell dir vor, jedes ${bikes ? "Fahrzeug" : "Tier"} hätte nur 2 ${w}. Wie viele ${w} wären das?`,
    `Verteile die übrigen ${w}. Wie viele bekommt jedes der ${b} zusätzlich?`,
    `Bei nur 2 ${w}n für alle ${n} ${s} wären es ${2 * n}.;\nEs bleiben ${B} − ${2 * n} = ${B - 2 * n}. Jedes der ${b} braucht noch ${extra}, also ${y} ${b} und ${x} ${a}.`,
  );
  step1.hintShow = [heads(n, bikes)];
  const step2 = st(
    `Schreibe dasselbe Rätsel als zwei Gleichungen. x zählt die ${a}, y zählt die ${b}. Erst die ${s}, dann die ${w}.`,
    [text(eqGap(`x+y=${n}`, [{ equation: `2x+${lb}y=${n}`, message: `Hier steht die Zahl der ${s}, nicht die der ${w}.` }])),
      text(eqGap(`2x+${lb}y=${B}`, [{ equation: `x+y=${B}`, message: `${a} und ${b} haben verschieden viele ${w}.` }, { equation: `${lb}x+2y=${B}`, message: "Prüfe, welche Zahl zu welchem Buchstaben gehört." }]))],
    `Wie viele ${w} haben x ${a} zusammen?`,
    `Die erste Gleichung zählt jedes ${bikes ? "Fahrzeug" : "Tier"} einmal, die zweite zählt ${w}.`,
    `x + y = ${n}.;\n2x + ${lb}y = ${B}.`,
  );
  const yTerm = extra === 1 ? "y" : "2y";
  const step3 = st(
    `Ziehe von der zweiten Gleichung zweimal die erste ab. Dann steht da ${yTerm} = ${B - 2 * n}. Was zählt die ${B - 2 * n} auf dem Hof?`,
    [choose(rng, `Die ${w}, die übrig bleiben, wenn jedes ${bikes ? "Fahrzeug" : "Tier"} erst 2 bekommt.`, [
      `Die ${w}, die alle ${b} zusammen haben, wenn man die ${a} wegschickt.`,
      `Die ${s}, die übrig bleiben, wenn man von allen ${w}n die Köpfe abzieht.`,
      `Den Unterschied zwischen der Zahl der ${a} und der Zahl der ${b} auf dem Hof.`,
    ], [
      `Alle ${b} zusammen haben ${lb * y} ${w}. Vergleiche mit ${B - 2 * n}.`,
      `Von ${w}n werden ${w} abgezogen, nämlich 2 je ${bikes ? "Fahrzeug" : "Tier"}.`,
      "Rechne den Unterschied nach und vergleiche.",
    ])],
    `Was bedeutet 2 · ${n}, wenn man an ${w} denkt?`,
    "Vergleiche mit deinem Trick aus dem ersten Schritt.",
    `2 · (x + y) = ${2 * n} zählt je 2 ${w}.;\nDer Rest ${B - 2 * n} sind die zusätzlichen ${w} der ${b}.;\nDas Rechnen mit Gleichungen ist genau der Trick.`,
  );
  // Wendung: nicht noch einmal derselbe Trick, sondern alle Ergebnisse, die überhaupt vorkommen können.
  const N = randInt(rng, 20, 60);
  const step4 = st(
    `Auf einem anderen Hof ${bikes ? "stehen" : "leben"} ${N} ${s}. Es sind nur ${a} und ${b}, eine Sorte darf auch fehlen. Welche Zahlen von ${w}n sind überhaupt möglich?`,
    [
      text("Mindestens ", sgap(2 * N, { width: 4, signed: false }), " und höchstens ", sgap(lb * N, { width: 4, signed: false }), ` ${w}.`),
      text("Es gibt ", ugap(N + 1, { width: 4, mistakes: [
        ...(extra === 2 ? [mk(2 * N + 1, `Kommt wirklich jede Zahl dazwischen vor? Tausche ein Tier aus und zähle die ${w}.`)] : []),
        mk(N, "Zähle beide Ränder mit."),
        mk(N - 1, "Auch die Höfe mit nur einer Sorte zählen mit."),
      ] }), ` verschiedene mögliche Zahlen von ${w}n.`),
    ],
    `Fang mit lauter ${a} an. Was ändert sich, wenn du eines davon gegen eines der ${b} tauschst?`,
    `Von lauter ${a} bis lauter ${b}: Wie oft kannst du tauschen, und wie viele ${w} kommen jedes Mal dazu?`,
    `Lauter ${a}:\n2 · ${N} = ${2 * N};\nLauter ${b}:\n${lb} · ${N} = ${lb * N};\nJeder Tausch bringt ${extra === 1 ? "1 Rad" : "2 Beine"} dazu, man kann ${N}-mal tauschen.;\nMit dem Start sind das ${N + 1} Zahlen.${extra === 2 ? " Ungerade Zahlen kommen nie vor." : ""}`,
  );
  return { intro, steps: [step1, step2, step3, step4] };
}

// ===========================================================================
// knobel-lgs-sonderfall: Keine, eine oder unendlich viele Lösungen

function sonderfall(level: Lvl, rng: () => number): Draft {
  const c = retry(() => {
    const p = pick(rng, [1, 2, 3]);
    const q = pick(rng, level === 1 ? [1, 2] : [1, 2, 3, -1, -2]);
    if (p === Math.abs(q) && p !== 1) return null;
    const x0 = pick(rng, [-3, -2, -1, 1, 2, 3]), y0 = pick(rng, [-3, -2, -1, 1, 2, 3]);
    const r = p * x0 + q * y0;
    if (r === 0) return null;
    const k = level === 1 ? 2 : pick(rng, [2, 3, 4]);
    const d = pick(rng, [-5, -4, -3, -2, 2, 3, 4, 5]);
    if (r + d === 0 || (k * d) % y0 !== 0) return null;
    // neue Zahl vor y, mit der sich die Geraden in S(x0 | y0) treffen
    const b = k * q + (k * d) / y0;
    if (b === 0 || Math.abs(b) > 20) return null;
    const pts: Pt[] = [];
    for (let x = -8; x <= 8; x++) { const y = (r + d - p * x) / q; if (Number.isInteger(y) && Math.abs(y) <= 8) pts.push([x, y]); }
    return pts.length >= 2 ? { p, q, r, k, d, x0, y0, b, pts } : null;
  });
  const { p, q, r, k, x0, y0, b, d, pts } = c;
  const kp = k * p, kq = k * q, kr = k * r, c1 = k * (r + d);
  const line = { fn: `(${r}-${p}*x)/(${q})`, label: "I" };
  const coord = (extra: Partial<Extract<Content, { t: "coord" }>> = {}): Content => ({ t: "coord", xMin: -8, xMax: 8, yMin: -8, yMax: 8, xLabelEvery: 2, yLabelEvery: 2, graphs: [line], ...extra });
  const eq1 = mathLine(`\\mathrm{I}\\quad ${lhs(p, q)}=${r}`);
  const eq2 = mathLine(`\\mathrm{II}\\quad ${lhs(kp, kq)}=${c1}`);
  const intro = [
    text("Dieses Gleichungssystem hat keine Lösung. Du sollst es umbauen: Ändere immer nur eine einzige Zahl in Gleichung II."),
    eq1, eq2,
  ];
  const [P1, P2] = [pts[0], pts[pts.length - 1]];
  const place: GridPointGap[] = [
    { gap: "gridpoint", label: "Q", answer: P1, onLine: [P1, P2] },
    { gap: "gridpoint", label: "R", answer: P2, onLine: [P1, P2], distinctFrom: [0] },
  ];
  const step1 = st(
    "Schau dir zuerst an, warum nichts passt: Setze zwei Punkte Q und R, die Gleichung II erfüllen. Die Gerade I ist schon gezeichnet.",
    [eq2, coord({ place, connect: "open" })],
    "Wähle eine Zahl für x, setze sie in II ein und rechne y aus.",
    "Wähle x so, dass y eine ganze Zahl wird. Bleibe zwischen −8 und 8.",
    `Zum Beispiel Q(${fmt(P1[0])} | ${fmt(P1[1])}) und R(${fmt(P2[0])} | ${fmt(P2[1])}).;\nGerade II läuft parallel zu I: keine gemeinsame Lösung.`,
  );
  const why = st(
    "Die Geraden sind parallel. Woran sieht man das an den Gleichungen, und warum gibt es dann keine Lösung?",
    [eq1, eq2, choose(rng, `Links steht in II das ${k}-fache von I, rechts aber nicht.`, [
      "Die rechten Seiten sind verschieden, und dann gibt es bei keinem System eine Lösung.",
      "Die Zahlen in II sind größer als in I, deshalb liegt die Lösung weit außerhalb des Bildes.",
      "In beiden Gleichungen kommen x und y vor, deshalb heben sie sich gegenseitig auf.",
    ], [
      "Fast jedes System hat verschiedene rechte Seiten und trotzdem eine Lösung. Vergleiche die linken Seiten.",
      "Parallele Geraden treffen sich auch außerhalb des Bildes nicht.",
      "x und y kommen in fast jedem System in beiden Gleichungen vor. Vergleiche die Zahlen davor.",
    ])],
    "Vergleiche die Zahlen vor x in beiden Gleichungen und dann die Zahlen vor y.",
    "Was müsste dieselbe linke Seite gleichzeitig ergeben?",
    `II geteilt durch ${k} hat dieselbe linke Seite wie I, aber rechts etwas anderes.;\nEin Term kann nicht zwei Werte zugleich haben.`,
  );
  const which = ["die Zahl vor x", "die Zahl vor y", "die Zahl rechts"];
  const stepAll = st(
    "Erster Umbau: Ändere nur eine Zahl in II, sodass es unendlich viele Lösungen gibt.",
    [eq1, eq2, text("Ich ändere ", selectM(which, 2, () => "Mit dieser Zahl allein wird aus II nie dieselbe Gerade wie I. Vergleiche, welche Teile schon zusammenpassen."), " in ",
      sgap(kr, { width: 4, mistakes: [mk(r, `Links steht das ${k}-fache von I. Rechts muss dasselbe geschehen.`), mk(c1, "Das ist die alte Zahl.")].filter((m) => m.value !== kr) }), ".")],
    "Unendlich viele Lösungen heißt: Beide Gleichungen beschreiben dieselbe Gerade.",
    "Welche Teile von II sind schon ein Vielfaches von I? Welcher Teil stört noch?",
    `Links ist II schon das ${k}-fache von I.;\nRechts muss dort also stehen:\n${k} · ${r < 0 ? `(${fmt(r)})` : r} = ${fmt(kr)}`,
  );
  const par = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));
  const stepOne = st(
    `Zweiter Umbau: Zurück zum alten System. Ändere nur die Zahl vor y, sodass sich beide Geraden im Punkt S(${fmt(x0)} | ${fmt(y0)}) treffen.`,
    [coord({ points: [{ at: [x0, y0], label: "S" }] }), mathLine(`\\mathrm{II}\\quad ${lhs(kp, 0)}+\\slot{0}y=${c1}`, [sgap(b, { width: 3, mistakes: [mk(kq, "Das ist die alte Zahl. Damit bleibt II parallel zu I.")] })])],
    "S muss beide Gleichungen erfüllen. Was muss dann für x und y in II gelten?",
    "Setze die Koordinaten von S in II ein. Dann bleibt nur eine Unbekannte.",
    `S in II einsetzen:\n${kp} · ${par(x0)} + ▢ · ${par(y0)} = ${fmt(c1)}\nVor y gehört die Zahl ${fmt(b)}.`,
  );
  const extra = level === 3 ? [st(
    "Dritter Umbau: Zurück zum alten System. Jetzt darfst du nur die Zahl vor x ändern. Bei genau einer Zahl gibt es nicht genau eine Lösung. Welche ist es?",
    [eq1, eq2, text("Die Zahl ", sgap(kp, { width: 3, mistakes: [mk(p, "Vergleiche auch die Zahlen vor y. Wie viel mal so groß sind sie?"), mk(-kp, "Prüfe das Vorzeichen: II soll dieselbe Richtung haben wie I.")].filter((m) => m.value !== kp) }), ". Dann gibt es ", selectM(["keine Lösung", "unendlich viele Lösungen"], 0, () => "Prüfe die rechte Seite: Passt sie auch zum Vielfachen von I?"), ".")],
    "Wann haben zwei Geraden nicht genau einen Schnittpunkt?",
    "Die Geraden brauchen dieselbe Richtung. Wie verhält sich die Zahl vor y in II zu der in I?",
    `Vor y steht in II das ${k}-fache, also muss das auch vor x gelten: ${fmt(kp)}.;\nDas ist genau das alte System. Es hat keine Lösung.`,
  )] : [];
  const last = st(
    "Was geht nicht? Du darfst wieder nur eine Zahl in II ändern.",
    [eq1, eq2,
      text("Ändert man nur die Zahl rechts, bekommt man nie ", selectM(["keine Lösung", "genau eine Lösung", "unendlich viele Lösungen"], 1, () => "Das hast du schon gesehen: Diesen Fall gibt es. Wie bewegt sich die Gerade, wenn sich nur die rechte Seite ändert?"), "."),
      text("Ändert man nur die Zahl vor y, bekommt man nie unendlich viele Lösungen. Warum?"),
      choose(rng, `Dann ist links das ${k}-fache von I nur mit ${fmt(kq)} vor y möglich, und rechts passt es nicht.`, [
        "Weil man durch die Zahl vor y die Gerade nur nach oben und unten verschieben kann.",
        "Weil eine Gerade durch die Änderung der Zahl vor y immer durch den Ursprung geht.",
        "Weil es unendlich viele Lösungen nur gibt, wenn beide Gleichungen ganz ohne y sind.",
      ], [
        "Du hast gesehen: Mit einer anderen Zahl vor y dreht sich die Gerade so, dass sie durch S geht.",
        "Setze x = 0 und y = 0 in II ein. Stimmt die Gleichung dann?",
        "I enthält y und hat trotzdem unendlich viele Punkte, die eine zweite Gleichung teilen kann.",
      ])],
    "Für dieselbe Gerade muss II in allen drei Zahlen ein Vielfaches von I sein.",
    "Welche zwei Zahlen lässt du stehen? Welches Vielfache von I legen sie fest?",
    `Ändert man nur die rechte Seite, wird die Gerade verschoben und ihre Richtung bleibt. Genau eine Lösung ist unmöglich.;\nÄndert man nur die Zahl vor y, legt die Zahl vor x das ${k}-fache fest. Rechts müsste dann ${fmt(kr)} stehen, dort steht aber ${fmt(c1)}.`,
  );
  return { intro, steps: [step1, why, stepAll, stepOne, ...extra, last] };
}

// ===========================================================================
// knobel-lgs-mischung: Die Goldwaage

/** Balken von p bis q, Drehpunkt bei z */
function beam(p: number, q: number, z: number, left: string, right: string): SketchContent {
  const u = 1.5 + 9 * (z - p) / (q - p);
  return {
    t: "sketch", width: 12, height: 4.6,
    items: [
      { k: "line", from: [1.5, 2], to: [10.5, 2], thick: true },
      { k: "poly", points: [[u, 2], [u - 0.6, 0.9], [u + 0.6, 0.9]], fill: "muted" },
      { k: "rect", at: [0.6, 2.1], w: 1.8, h: 1.2, fill: "coral", label: left },
      { k: "rect", at: [9.6, 2.1], w: 1.8, h: 1.2, fill: "accent", label: right },
      { k: "text", at: [1.5, 4], text: `${p} %`, bold: true },
      { k: "text", at: [10.5, 4], text: `${q} %`, bold: true },
      { k: "text", at: [u, 0.4], text: `${z} %`, bold: true },
    ],
  };
}

function mischCfg(rng: () => number, level: Lvl) {
  const step = level === 1 ? 10 : 5;
  return retry(() => {
    const p = step * randInt(rng, 2, Math.floor(60 / step)), q = step * randInt(rng, p / step + 2, Math.floor(95 / step));
    const M = level === 1 ? 100 : pick(rng, [100, 200, 300]);
    const x = 10 * randInt(rng, 2, M / 10 - 2), y = M - x;
    if (x === y) return null;
    const z = (p * x + q * y) / M;
    return Number.isInteger(z) ? { p, q, M, x, y, z } : null;
  });
}

function mischung(level: Lvl, rng: () => number): Draft {
  const { p, q, M, x, y, z } = mischCfg(rng, level);
  const pic = beam(p, q, z, "?", "?");
  const intro = [text(`Eine Goldschmiedin hat zwei Legierungen mit ${p} % und ${q} % Gold. Daraus schmilzt sie einen Ring-Rohling von ${M} g mit genau ${z} % Gold.`), pic];
  const lower = z - p < q - z;
  const step0 = guess("Vermute: Von welcher Legierung braucht sie mehr?", [`mehr von der mit ${p} %`, "von beiden gleich viel", `mehr von der mit ${q} %`], lower ? 0 : 2);
  const step1 = st(
    "Rechne nach: Wie viel Gramm nimmt sie von jeder Legierung?",
    [text(sgap(x, { width: 4, signed: false, unit: "g", mistakes: [mk(y, `Die Mengen sind vertauscht. ${z} % liegt wo im Vergleich zu ${p} % und ${q} %?`)] }), ` von der mit ${p} % und `, sgap(y, { width: 4, signed: false, unit: "g" }), ` von der mit ${q} %.`)],
    "Wie viel Gramm reines Gold müssen im Rohling stecken?",
    "Stelle zwei Gleichungen auf, eine für die Masse, eine für das reine Gold.",
    `x + y = ${M} und ${fmt(p / 100)}x + ${fmt(q / 100)}y = ${fmt(z * M / 100)}.;\nx = ${x} und y = ${y}.`,
  );
  const d1 = z - p, d2 = q - z;
  const dist = (v: number, other: number) => sgap(v, { width: 3, signed: false, mistakes: [mk(other, "Das ist der Abstand auf der anderen Seite.")].filter((m) => m.value !== v) });
  const step2 = st(
    "Die Waage hängt am Punkt der Mischung und ist im Gleichgewicht. Miss beide Abstände zum Drehpunkt und vergleiche sie mit den Gramm. Was entdeckst du?",
    [beam(p, q, z, `${x} g`, `${y} g`),
      text("Abstand links: ", dist(d1, d2), " Prozentpunkte, Abstand rechts: ", dist(d2, d1), " Prozentpunkte."),
      choose(rng, "Die Abstände stehen im umgekehrten Verhältnis wie die Gramm.", [
        "Die Abstände stehen im gleichen Verhältnis wie die Gramm auf ihrer Seite.",
        "Abstand und Gramm ergeben auf beiden Seiten zusammen dieselbe Summe.",
        "Der Abstand hängt nur von den Prozenten ab, die Gramm spielen keine Rolle.",
      ], [
        "Welche Seite hat mehr Gramm? Ist ihr Abstand auch der größere?",
        "Addiere auf jeder Seite Abstand und Gramm. Kommt wirklich dasselbe heraus?",
        "Bei anderen Mengen würde die Mischung einen anderen Goldanteil haben, und der Drehpunkt läge woanders.",
      ])],
    "Ein Abstand reicht von einer Legierung bis zum Drehpunkt.",
    "Teile den größeren Abstand durch den kleineren. Mache dasselbe mit den Gramm. Zu welcher Seite gehört jeweils die größere Zahl?",
    `Links:\n${z} − ${p} = ${d1}\nRechts:\n${q} − ${z} = ${d2};\nAuf der Seite mit dem kleineren Abstand liegen mehr Gramm. Die Abstände ${d1} und ${d2} verhalten sich wie ${y} g und ${x} g, also umgekehrt.`,
  );
  const n = retry(() => {
    const c = mischCfg(rng, level);
    return c.x !== x && c.z !== z ? c : null;
  });
  const e1 = n.z - n.p, e2 = n.q - n.z;
  const step3 = st(
    `Nutze deine Entdeckung für eine neue Mischung: ${n.p} % und ${n.q} % Gold, Ziel ${n.z} %. Von der Legierung mit ${n.p} % nimmt sie ${n.x} g. Wie viel von der anderen?`,
    [beam(n.p, n.q, n.z, `${n.x} g`, "?"), text(sgap(n.y, { width: 4, signed: false, unit: "g", mistakes: [mk(Math.round(e2 * n.x / e1), "Der größere Abstand gehört zur kleineren Menge. Prüfe die Seiten.")] }))],
    "Wie hingen bei der ersten Waage Abstände und Gramm zusammen?",
    "Berechne beide Abstände. Wie viel mal so groß ist der eine? Die Gramm verhalten sich genau umgekehrt.",
    `Abstände:\nlinks ${e1}, rechts ${e2}\nDie Gramm verhalten sich umgekehrt:\n${e1} · ${n.x} = ${e2} · y\ny = ${n.y}`,
  );
  const steps = [step0, step1, step2, step3];
  if (level === 3) {
    const m = retry(() => {
      const c = mischCfg(rng, level);
      return c.z !== z && c.z !== n.z ? c : null;
    });
    steps.push(st(
      `Umgekehrt: Sie schmilzt ${m.x} g mit ${m.p} % und ${m.y} g mit ${m.q} % zusammen. Wie viel Prozent Gold hat die Mischung?`,
      [text(sgap(m.z, { width: 4, signed: false, unit: "%", mistakes: [mk((m.p + m.q) / 2, "Die Mitte gilt nur bei gleichen Mengen.")] }))],
      "Wo muss die Waage hängen, damit sie im Gleichgewicht ist?",
      "Berechne das reine Gold aus beiden Stücken und vergleiche es mit der Gesamtmasse.",
      `Reines Gold:\n${fmt(m.p * m.x / 100)} g + ${fmt(m.q * m.y / 100)} g = ${fmt((m.p * m.x + m.q * m.y) / 100)} g.;\nBei ${m.M} g sind das ${m.z} %.`,
    ));
  }
  return { intro, steps };
}

export const k8Knobel5Blocks: BlockDef[] = [
  block("knobel-lgs-zahlen", ALL, zahlen),
  block("knobel-lgs-huehner", ALL, huehner),
  block("knobel-lgs-sonderfall", ALL, sonderfall),
  block("knobel-lgs-mischung", ALL, mischung),
];
