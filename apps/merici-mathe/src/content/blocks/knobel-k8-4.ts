// Klasse 8 · Kapitel 4 · Lineare Funktionen: Knobelaufgaben aus docs/plan-knobeln/KLASSE-7-8.md.
// Offene Antworten (zum Beispiel „Nenne eine Steigung …“) prüft die App über eine Bedingung (accept, distinct),
// Vermutungen sind Auswahlfragen ohne Wertung (free).

import type { BlockDef, Content, NumberGap, Step, TermGap } from "../types";
import {
  ALL, block, type Draft, fmt, mk, pick, randInt, retry, sample, selectM, sgap, shuffle, st, table, text, ugap, dot,
} from "./util-knobel-k8";

type Lvl = 1 | 2 | 3;

const pa = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));
const clean = (v: number) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9;
const r2 = (v: number) => Math.round(v * 100) / 100;
/** Funktionsterm für die Anzeige: „−2x − 3“, „x + 1“, „0,5x“ */
const fxText = (m: number, b: number) => `${m === 1 ? "" : m === -1 ? "−" : fmt(m)}x${b === 0 ? "" : b > 0 ? ` + ${fmt(b)}` : ` − ${fmt(-b)}`}`;
/** höchstens zwei Nachkommastellen, echt zwischen lo und hi, möglichst nah an lo + part · (hi − lo) */
const between = (lo: number, hi: number, part: number, not?: number) => {
  const want = (lo + part * (hi - lo)) * 100;
  const all: number[] = [];
  for (let k = Math.floor(lo * 100) + 1; k / 100 < hi - 1e-9; k++) if (k / 100 > lo + 1e-9 && (not === undefined || Math.abs(k / 100 - not) > 1e-9)) all.push(k);
  return all.sort((u, v) => Math.abs(u - want) - Math.abs(v - want))[0] / 100;
};
/** Vermutung ohne Wertung: jede Wahl zählt */
const guess = (question: string, options: string[], right: number, before: Content[] = []): Step => st(
  question,
  [...before, { t: "choice", options, answer: [right], free: true }],
  "Hier gibt es kein Falsch. Schätze aus dem Bauch.",
  "Wähle das, was dir am wahrscheinlichsten vorkommt.",
  "Ob deine Vermutung stimmt, zeigt der nächste Schritt.",
);
/** zwei verschiedene Steigungen im offenen Intervall (lo; hi) */
const twoSlopes = (lo: number, hi: number, outside: string, post: string): NumberGap[] => {
  const e1 = between(lo, hi, 0.5);
  const e2 = between(lo, hi, 0.25, e1);
  return [e1, e2].map((e) => sgap(e, {
    width: 6, decimal: true, accept: `x > ${dot(lo)} and x < ${dot(hi)}`, distinct: "m", acceptMessage: outside,
    mistakes: [mk(lo, post), mk(hi, post)],
  }));
};

// ===========================================================================
// knobel-lin-bedingung: Torschuss mit Geraden

function tor(rng: () => number, level: 1 | 2): Draft {
  const cfg = retry(() => {
    if (level === 1) {
      const [b, p, q] = pick(rng, [[12, 2, 3], [12, 2, 4], [12, 2, 6], [12, 3, 4], [12, 3, 6], [12, 4, 6], [6, 1, 2], [6, 1, 3], [6, 2, 3], [8, 2, 4], [8, 1, 2], [10, 2, 5], [12, 1, 2], [12, 1, 3]]);
      return { b, p, q, side: rng() < 0.5 ? -1 : 1 };
    }
    const b = randInt(rng, 4, 12), p = randInt(rng, 1, 5), q = randInt(rng, p + 1, 6);
    if (![b / p, b / q, b / (2 * p), b / (2 * q)].every(clean)) return null;
    if (Number.isInteger(b / p) && Number.isInteger(b / q)) return null;
    return { b, p, q, side: rng() < 0.5 ? -1 : 1 };
  });
  const { b, p, q, side } = cfg;
  const near = side * p, far = side * q;
  const left = Math.min(near, far), right = Math.max(near, far);
  const slope = (x: number) => -b / x;
  const [mLo, mHi] = [slope(near), slope(far)].sort((u, v) => u - v);
  const field = (reach: number, second = false): Content => ({
    t: "coord",
    xMin: side > 0 ? -1 : -(reach + 1), xMax: side > 0 ? reach + 1 : 1, yMin: -1, yMax: b + 1,
    points: [{ at: [0, b], label: "P", place: side > 0 ? "ne" : "nw" }],
    dots: second ? [[near, 0], [far, 0], [2 * near, 0], [2 * far, 0]] : [[near, 0], [far, 0]],
    lines: [
      { points: [[left, 0], [right, 0]], color: "coral", label: "Tor", dots: true },
      ...(second ? [{ points: [[2 * left, 0.25], [2 * right, 0.25]] as [number, number][], color: "accent" as const, label: "neu", dots: true }] : []),
    ],
  });
  const intro = [
    text(`Du liegst mit dem Ball bei P(0 | ${b}) und schießt schnurgerade. Die Bahn ist die Gerade y = m · x + ${b}. Das Tor liegt auf der x-Achse zwischen den Pfosten bei x = ${fmt(left)} und x = ${fmt(right)}.`),
  ];
  const [ex1, ex2] = twoSlopes(mLo, mHi, "", "").map((g) => g.answer);
  const probe = (m: number) => `m = ${fmt(m)}:\n${fmt(-b)} : ${pa(m)} ${clean(-b / m) ? "=" : "≈"} ${fmt(r2(-b / m))}`;
  const step1 = st(
    "Triff das Tor! Nenne zwei verschiedene Steigungen m, mit denen der Ball zwischen den Pfosten ankommt. Pfosten zählt nicht.",
    [field(q), text("m = ", ...(() => { const [g1, g2] = twoSlopes(mLo, mHi, "Daneben! Überlege, bei welchem x dein Ball die x-Achse trifft.", "Pfosten! Der Ball soll zwischen die Pfosten."); return [g1, "   oder   m = ", g2]; })())],
    "Läuft der Ball nach rechts oben oder nach rechts unten? Probiere eine Steigung und rechne aus, wo er auf der x-Achse landet.",
    `Wähle einen Punkt im Tor. Wie weit geht es von P dorthin zur Seite, und wie weit nach unten?`,
    `Probe: Wo trifft der Ball die x-Achse?;\n${probe(ex1)};\n${probe(ex2)};\nBeide Stellen liegen zwischen den Pfosten. Es gibt noch viel mehr passende Steigungen.`,
  );
  const post = (x: number) => sgap(slope(x), { width: 6, decimal: true, mistakes: [mk(-slope(x), "Prüfe das Vorzeichen: Läuft die Bahn nach rechts hinauf oder hinab?"), mk(-x / b, "Steigung ist Änderung nach oben durch Änderung nach rechts, nicht umgekehrt.")] });
  const step2 = st(
    "Jetzt genau an die Pfosten: Mit welcher Steigung trifft der Ball den linken Pfosten, mit welcher den rechten?",
    [field(q), text("Linker Pfosten: m = ", post(left)), text("Rechter Pfosten: m = ", post(right))],
    "Zeichne in Gedanken ein Steigungsdreieck von P zum Pfosten.",
    "Wie viele Kästchen geht es zur Seite, wie viele nach unten? Teile die Änderung in y durch die Änderung in x.",
    `Steigung = Änderung in y : Änderung in x.;\nLinker Pfosten:\n${fmt(-b)} : ${pa(left)} = ${fmt(slope(left))}.;\nRechter Pfosten:\n${fmt(-b)} : ${pa(right)} = ${fmt(slope(right))}.`,
  );
  const newTor = `von x = ${fmt(2 * left)} bis x = ${fmt(2 * right)}`;
  const step3 = guess(
    `Ein neues Tor ist doppelt so breit und steht doppelt so weit weg (${newTor}). Vermute: Was passiert mit den beiden Pfosten-Steigungen?`,
    ["Sie werden doppelt so groß.", "Sie bleiben gleich.", "Sie werden halb so groß."], 2,
  );
  const newPost = (x: number) => sgap(slope(2 * x), { width: 6, decimal: true, mistakes: [mk(slope(x), "Das ist die Steigung zum alten Pfosten. Der neue Pfosten steht doppelt so weit weg.")] });
  const step4 = st(
    "Prüfe deine Vermutung: Mit welchen Steigungen triffst du genau die Pfosten des neuen Tors?",
    [field(2 * q, true), text("Linker Pfosten: m = ", newPost(left)), text("Rechter Pfosten: m = ", newPost(right))],
    "Zeichne wieder ein Steigungsdreieck von P zum neuen Pfosten.",
    "Wie weit geht es jetzt zur Seite, wie weit nach unten? Vergleiche mit dem alten Tor.",
    `Linker Pfosten:\n${fmt(-b)} : ${pa(2 * left)} = ${fmt(slope(2 * left))}.;\nRechter Pfosten:\n${fmt(-b)} : ${pa(2 * right)} = ${fmt(slope(2 * right))}.;\nZur Seite ist es doppelt so weit, nach unten gleich weit. Jede Steigung ist halb so groß.`,
  );
  const step5 = st(
    "Du willst das neue Tor mit denselben Steigungen treffen wie das alte. Dafür darfst du den Ball höher oder tiefer auf die y-Achse legen. Wohin?",
    [field(2 * q, true), text("P(0 | ", sgap(2 * b, { width: 4, decimal: true, mistakes: [mk(b, "Von hier aus sind die Steigungen zum neuen Tor nur halb so groß."), mk(b / 2, "Dann werden die Steigungen noch kleiner. Vergleiche die Steigungsdreiecke.")] }), ")")],
    "Vergleiche die Steigungsdreiecke: Der Weg zur Seite ist beim neuen Tor doppelt so lang.",
    "Die Steigung soll gleich bleiben. Wie muss sich dann der Weg nach unten ändern?",
    `Zur Seite doppelt so weit, gleiche Steigung: Dann muss es auch doppelt so weit nach unten gehen.;\nDer Ball liegt bei P(0 | ${2 * b}). Alles ist eine Vergrößerung mit dem Faktor 2.`,
  );
  return { intro, steps: [step1, step2, step3, step4, step5] };
}

function mauer(rng: () => number): Draft {
  const c = retry(() => {
    const b = pick(rng, [8, 10, 12]), w = pick(rng, [1, 2, 4]);
    const p = randInt(rng, w + 1, 8), q = randInt(rng, p + 1, 12);
    const g1 = randInt(rng, 1, b - 2), g2 = randInt(rng, g1 + 1, b - 1);
    const gl = -b / p, gh = -b / q, wl = (g1 - b) / w, wh = (g2 - b) / w;
    if (![gl, gh, w * gl, w * gh].every(clean)) return null;
    const lowerWall = wl < gl && gl < wh && wh < gh;
    const upperWall = gl < wl && wl < gh && gh < wh;
    if (!lowerWall && !upperWall) return null;
    const lo = Math.max(gl, wl), hi = Math.min(gh, wh);
    return hi - lo >= 0.25 ? { b, w, p, q, g1, g2, gl, gh, wl, wh, lo, hi } : null;
  });
  const { b, w, p, q, g1, g2, gl, gh, lo, hi } = c;
  const field: Content = {
    t: "coord", xMin: -1, xMax: q + 1, yMin: -1, yMax: b + 1,
    points: [{ at: [0, b], label: "P", place: "ne" }],
    lines: [
      { points: [[p, 0], [q, 0]], color: "coral", label: "Tor", dots: true },
      { points: [[w, 0], [w, g1]], color: "accent" },
      { points: [[w, g2], [w, b + 1]], color: "accent", label: "Mauer" },
    ],
  };
  const intro = [
    text(`Du schießt von P(0 | ${b}) schnurgerade, die Bahn ist y = m · x + ${b}. Bei x = ${w} steht eine Mauer mit einem Loch von y = ${g1} bis y = ${g2}. Dahinter liegt das Tor zwischen x = ${p} und x = ${q}.`),
    field,
  ];
  const [a1, a2] = twoSlopes(lo, hi, "So klappt es nicht. Prüfe zwei Dinge: Wie hoch ist der Ball an der Mauer, und wo landet er?", "Damit streift der Ball eine Kante. Er soll frei hindurch.");
  const probe = (m: number) => `m = ${fmt(m)}:\nHöhe an der Mauer:\n${pa(m)} · ${w} + ${b} = ${fmt(r2(m * w + b))}\nLandung bei x:\n${fmt(-b)} : ${pa(m)} ${clean(-b / m) ? "=" : "≈"} ${fmt(r2(-b / m))}`;
  const step1 = st(
    "Nenne zwei verschiedene Steigungen, bei denen der Ball durch das Loch fliegt und im Tor landet.",
    [text("m = ", a1, "   oder   m = ", a2)],
    "Jedes Hindernis erlaubt nur einen Bereich von Steigungen. Untersuche Mauer und Tor einzeln.",
    `Wie hoch ist der Ball bei x = ${w}? Setze in y = m · x + ${b} ein und vergleiche mit dem Loch.`,
    `Ein Beispiel wird zweimal geprüft, an der Mauer und am Tor.;\n${probe(a1.answer)};\nDie Höhe liegt im Loch und die Landung im Tor. Es gibt noch mehr passende Steigungen.`,
  );
  // Die beiden Grenzen dürfen in beliebiger Reihenfolge stehen („zwischen −4 und −5“ ist auch richtig).
  const bound = (v: number) => sgap(v, {
    width: 6, decimal: true, accept: `x = ${dot(lo)} or x = ${dot(hi)}`, distinct: "g", acceptMessage: "Das ist keine der beiden Grenzen. Vergleiche den Bereich der Mauer mit dem des Tors.",
    mistakes: [Math.min(gl, c.wl), Math.max(gh, c.wh)].map((x) => mk(x, "An dieser Grenze klappt nur eines von beiden. Beide Hindernisse müssen passen.")),
  });
  const step2 = st(
    "Wo liegen die Grenzen? Gib den ganzen Bereich der erlaubten Steigungen an.",
    [text("m liegt zwischen ", bound(lo), " und ", bound(hi))],
    "Schreibe den Bereich für die Mauer und den Bereich für das Tor untereinander.",
    "Markiere beide Bereiche auf einem Zahlenstrahl. Welches Stück gehört zu beiden?",
    `Die Mauer erlaubt ${fmt(c.wl)} bis ${fmt(c.wh)}.;\nDas Tor erlaubt ${fmt(gl)} bis ${fmt(gh)}.;\nBeides zugleich geht von ${fmt(lo)} bis ${fmt(hi)}.`,
  );
  const y1 = r2(b + w * gl), y2 = r2(b + w * gh);
  const step3 = st(
    "Die Mauer wird umgebaut. Wie muss das Loch reichen, damit jeder Schuss, der ins Tor ginge, auch durch die Mauer kommt, und nicht mehr?",
    [text("Das Loch reicht von y = ", sgap(y1, { width: 5, decimal: true }), " bis y = ", sgap(y2, { width: 5, decimal: true }), ".")],
    "Welche beiden Schüsse sind die äußersten, die noch ins Tor gehen? Wo kreuzen sie die Mauer?",
    `Nimm die beiden Pfosten-Schüsse und berechne ihre Höhe bei x = ${w}.`,
    `Die äußersten Torschüsse haben die Steigungen ${fmt(gl)} und ${fmt(gh)}.;\nBei x = ${w}:\n${pa(gl)} · ${w} + ${b} = ${fmt(y1)} und ${pa(gh)} · ${w} + ${b} = ${fmt(y2)}.;\nDas Loch ist der „Schatten“ des Tors auf der Mauer.`,
  );
  return { intro, steps: [step1, step2, step3] };
}

const bedingung = (level: Lvl, rng: () => number): Draft => (level === 3 ? mauer(rng) : tor(rng, level));

// ===========================================================================
// knobel-lin-ausreisser: Welcher Punkt gehört nicht dazu?

function ausreisser(level: Lvl, rng: () => number): Draft {
  const n = level === 2 ? 6 : 5;
  const letters = ["A", "B", "C", "D", "E", "F"].slice(0, n);
  const c = retry(() => {
    const m = level === 1 ? pick(rng, [2, 3, -1, -2, -3]) : pick(rng, [-3, -2, -0.5, 0.5, 1.5, 2, 3, -1.5]);
    const b = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
    const valid = Array.from({ length: 17 }, (_, i) => i - 8).filter((x) => x !== 0 && Number.isInteger(m * x + b) && Math.abs(m * x + b) <= 20);
    if (valid.length < n + 2) return null;
    const xs = sample(rng, valid, n);
    if (xs.every((x, i) => i === 0 || x > xs[i - 1])) return null;
    const idx = randInt(rng, 0, n - 1);
    const right = m * xs[idx] + b;
    if (level === 3) {
      const other = pick(rng, valid.filter((x) => !xs.includes(x) && Math.abs(x - xs[idx]) <= 4));
      if (other === undefined) return null;
      return { m, b, xs, idx, right, rightX: other, bad: m * other + b };
    }
    const bad = right + pick(rng, [-3, -2, -1, 1, 2, 3]);
    return { m, b, xs, idx, right, rightX: xs[idx], bad };
  });
  const { m, b, xs, idx, right, rightX, bad } = c;
  const ys = xs.map((x, i) => (i === idx ? bad : m * x + b));
  const rows = xs.map((x, i) => [letters[i], fmt(x), fmt(ys[i])]);
  const intro = [
    text(`Ein Messgerät notiert Punkte, die alle auf einer Geraden liegen sollen. Bei genau einem Punkt hat es sich verlesen${level === 3 ? ": Ein Wert ist falsch, x oder y" : " und einen falschen y-Wert notiert"}.`),
    table(["Punkt", "x", "y"], rows),
  ];
  const good = xs.map((_, i) => i).filter((i) => i !== idx);
  const [g1, g2] = good;
  const who = selectM(letters, idx, (o) => `Vergleiche die Steigungen von ${o} zu zwei anderen Punkten. Passen sie zum Rest?`);
  const step1 = st(
    level === 3
      ? "Finde den verlesenen Punkt. Es gibt zwei Reparaturen: nur y ändern oder nur x ändern. Gib beide an."
      : "Finde den verlesenen Punkt und gib an, welcher y-Wert richtig gewesen wäre.",
    level === 3
      ? [text("Falsch ist der Punkt ", who, "."), text("Stimmt x, dann wäre y = ", sgap(right, { width: 4, mistakes: [mk(bad, "Das ist der verlesene Wert.")] }), "."), text("Stimmt y, dann wäre x = ", sgap(rightX, { width: 4, mistakes: [mk(xs[idx], "Das ist der alte x-Wert. Bei welchem x passt das y auf die Gerade?")] }), ".")]
      : [text("Falsch ist der Punkt ", who, "."), text("Richtig wäre y = ", sgap(right, { width: 4, mistakes: [mk(bad, "Das ist der verlesene Wert.")] }), ".")],
    "Auf einer Geraden ist die Steigung zwischen je zwei Punkten gleich. Vergleiche mehrere Paare.",
    "Welche Steigung kommt immer wieder vor? Welcher Punkt ist an allen anderen Ergebnissen beteiligt?",
    `Zwischen den richtigen Punkten ist die Steigung immer ${fmt(m)}. Alle Paare mit ${letters[idx]} weichen ab.;\nBei x = ${fmt(xs[idx])} gehört y = ${fmt(right)} dazu${level === 3 ? `, und y = ${fmt(bad)} gehört zu x = ${fmt(rightX)}` : ""}.`,
  );
  const eq: TermGap = {
    gap: "term", answer: `${dot(m)}x${b > 0 ? `+${b}` : `${b}`}`, vars: ["x"], fraction: true, width: 12,
    mistakes: [{ term: `${dot(m)}x`, message: "Der y-Achsenabschnitt fehlt. Setze einen richtigen Punkt ein." }, { term: `${dot(m)}x${-b > 0 ? "+" : ""}${-b}`, message: "Prüfe das Vorzeichen von b: Setze einen richtigen Punkt ein." }],
  };
  const step2 = st(
    "Wie heißt die Gerade, auf der die richtigen Punkte liegen?",
    [text("f(x) = ", eq)],
    "Die Gleichung hat die Form f(x) = m · x + b. Die Steigung hast du schon verglichen.",
    `Setze den Punkt ${letters[g1]} in f(x) = m · x + b ein und löse nach b.`,
    `m = ${fmt(m)} aus ${letters[g1]} und ${letters[g2]}.;\nMit ${letters[g1]} folgt b = ${fmt(b)}, also f(x) = ${fxText(m, b)}.`,
  );
  const steps = [step1, step2];
  steps.push(st(
    "Ein anderes Mal verliest sich das Gerät höchstens einmal. Wie viele Punkte braucht man mindestens, um sicher zu wissen, welcher falsch ist?",
    [text("Man braucht mindestens ", ugap(4, { width: 2, mistakes: [mk(2, "Durch zwei Punkte geht immer eine Gerade. Du merkst gar nichts."), mk(3, "Bei drei Punkten merkst du, dass etwas nicht passt. Aber welcher ist es? Jedes Paar bildet seine eigene Gerade."), mk(5, "Es geht mit weniger Punkten."), mk(n, "Es geht mit weniger Punkten.")] }), " Punkte.")],
    "Probiere klein: Was weißt du bei zwei Punkten, was bei drei Punkten?",
    "Bei welcher Anzahl bleibt nur eine Gerade übrig, durch die alle Punkte bis auf einen gehen?",
    "Bei 2 Punkten fällt nichts auf.;\nBei 3 Punkten passt etwas nicht, aber jedes der drei Paare könnte das richtige sein.;\nAb 4 Punkten gibt es nur eine Gerade durch drei davon. Also 4.",
  ));
  if (level === 3) {
    steps.push(st(
      "Jetzt können sich sogar zwei Werte verlesen. Wie viele Punkte braucht man mindestens, um die richtige Gerade sicher zu finden?",
      [text("Man braucht mindestens ", ugap(6, { width: 2, mistakes: [mk(4, "Bei 4 Punkten und 2 Fehlern bleiben nur 2 richtige. Durch je zwei Punkte geht eine Gerade."), mk(5, "Fast. Bei 5 Punkten kann es zwei Geraden mit je drei Punkten geben, die sich in einem Punkt treffen.")] }), " Punkte.")],
      "Kann es zwei verschiedene Geraden geben, die beide zu allen Punkten bis auf zwei passen?",
      "Zwei Geraden haben höchstens einen Punkt gemeinsam. Zeichne ein X mit Punkten darauf.",
      "Bei 5 Punkten passt ein X: zwei Geraden mit je 3 Punkten und einem gemeinsamen. Dann weiß man nicht, welche stimmt.;\nBei 6 Punkten müssten zwei Geraden je 4 Punkte haben und sich 2 teilen. Das geht nicht. Also 6.",
    ));
  }
  return { intro, steps };
}

// ===========================================================================
// knobel-lin-tarife: Die Karte, die keiner nehmen sollte

function tarife(level: Lvl, rng: () => number): Draft {
  const t = retry(() => {
    const a = randInt(rng, 8, 12), b = randInt(rng, 2, 4), c = randInt(rng, b + 2, a - 2);
    const xs = level === 1 ? randInt(rng, 4, 8) : randInt(rng, 5, 10);
    const gB = (a - b) * xs, low = (a - c) * xs, gC = randInt(rng, low + 2, gB - 3);
    if (gC < low + 2 || gC > gB - 3 || gB - gC <= c - b) return null;
    if (level === 3 && !clean(gC / xs)) return null;
    const x1 = Math.floor((gB - gC - 1) / (c - b));
    const x3 = Math.floor(gC / (a - c)) + 2;
    if (x1 < 2 || x1 >= xs || x3 <= xs || x3 > 25) return null;
    return { a, b, c, xs, gB, gC, low, x1, x3 };
  });
  const { a, b, c, xs, gB, gC, low, x1, x3 } = t;
  const [nA, nC, nB] = shuffle(rng, ["Blau", "Gelb", "Rot"]);
  const cards = [
    { name: nA, g: 0, p: a },
    { name: nB, g: gB, p: b },
    { name: nC, g: gC, p: c },
  ].sort((u, v) => ["Blau", "Gelb", "Rot"].indexOf(u.name) - ["Blau", "Gelb", "Rot"].indexOf(v.name));
  const cost = (g: number, p: number, x: number) => g + p * x;
  const desc = cards.map((k) => (k.g === 0 ? `Karte ${k.name}: ${k.p} € je Besuch, kein Jahresbeitrag.` : `Karte ${k.name}: ${k.g} € Jahresbeitrag und ${k.p} € je Besuch.`));
  const intro = [text("Die Kletterhalle verkauft drei Karten."), ...desc.map((d) => text(d))];
  const xMax = x3 + 2;
  const top = a * xMax, yStep = top <= 150 ? 10 : 20;
  const graph: Content = {
    t: "coord", xMax, yMax: Math.ceil(top / yStep) * yStep, yStep, yLabelEvery: yStep * 2, xLabelEvery: 2, xLabel: "Besuche", yLabel: "€",
    graphs: cards.map((k, i) => ({ fn: `${k.g}+${k.p}*x`, label: k.name, color: (["accent", "coral", "muted"] as const)[i] })),
  };
  const options = [...cards.map((k) => `Karte ${k.name}`), "Jede ist irgendwann die billigste."];
  const step1 = guess(
    "Vermute: Welche Karte ist bei keiner Zahl von Besuchen die billigste?",
    options, cards.findIndex((k) => k.name === nC),
  );
  const row = (k: { name: string; g: number; p: number }) => [`Karte ${k.name}`, [sgap(cost(k.g, k.p, x1), { width: 4, signed: false })], [sgap(cost(k.g, k.p, x3), { width: 4, signed: false })]];
  const step2 = st(
    "Prüfe zwei Fälle: Was kostet jede Karte im Jahr bei wenigen und bei vielen Besuchen (in Euro)?",
    [table(["Karte", `${x1} ${x1 === 1 ? "Besuch" : "Besuche"}`, `${x3} Besuche`], cards.map(row))],
    "Zum Jahresbeitrag kommen die Kosten für alle Besuche dazu.",
    "Multipliziere den Preis je Besuch mit der Zahl der Besuche und addiere den Jahresbeitrag.",
    cards.map((k) => `Karte ${k.name}:\n${k.g} + ${k.p} · ${x1} = ${cost(k.g, k.p, x1)} und ${k.g} + ${k.p} · ${x3} = ${cost(k.g, k.p, x3)}`).join(";\n") + `;\nKarte ${nC} liegt beide Male in der Mitte: Sie schlägt mal die eine, mal die andere Karte.`,
  );
  const step3 = st(
    `Bei wie vielen Besuchen kosten Karte ${nA} und Karte ${nB} gleich viel? Und was kostet Karte ${nC} genau dann?`,
    [graph, text("Gleich teuer bei ", sgap(xs, { width: 3, signed: false }), " Besuchen. Karte " + nC + " kostet dann ", sgap(cost(gC, c, xs), { width: 4, signed: false, unit: "€", mistakes: [mk(a * xs, `Das ist der Preis von ${nA} und ${nB}. Gesucht ist Karte ${nC}.`)] }), ".")],
    "Am Graphen siehst du, wo sich zwei Geraden kreuzen. Prüfe den Wert mit der Rechnung.",
    `Setze die Kosten gleich.\n${a}x = ${gB} + ${b}x`,
    `${a}x = ${gB} + ${b}x, also ${a - b}x = ${gB} und x = ${xs}.;\nDort kosten beide ${a * xs} €, Karte ${nC} aber ${cost(gC, c, xs)} €.;\nAn dieser Stelle ist die billigste Karte am teuersten, und selbst da liegt ${nC} darüber. Also lohnt sich ${nC} nie.`,
  );
  let step4: Step;
  if (level === 1) {
    step4 = st(
      `Die Halle senkt den Jahresbeitrag von Karte ${nC}. Bei welchem Beitrag kosten alle drei Karten bei ${xs} Besuchen gleich viel?`,
      [text("Beitrag: ", sgap(low, { width: 4, signed: false, unit: "€", mistakes: [mk(gC, "Das ist der alte Beitrag. Damit ist Karte " + nC + " dort noch zu teuer."), mk(a * xs, "Das sind die ganzen Kosten. Davon musst du die Besuche abziehen.")] }), ".")],
      `Was müsste Karte ${nC} bei ${xs} Besuchen insgesamt kosten?`,
      "Ziehe von den Gesamtkosten die Kosten für die Besuche ab.",
      `Gesamt ${a * xs} €, davon ${xs} Besuche zu je ${c} €:\n${a * xs} − ${c} · ${xs} = ${low}.;\nUnter ${low} € wäre Karte ${nC} manchmal die billigste.`,
    );
  } else if (level === 2) {
    const mkFee = (e: number) => sgap(e, { width: 5, signed: false, decimal: true, unit: "€", accept: `x > 0 and x < ${low}`, distinct: "g", acceptMessage: `Mit diesem Beitrag ist Karte ${nC} nie allein die billigste. Prüfe die Kosten bei ${xs} Besuchen.`, mistakes: [mk(low, `Dann kosten bei ${xs} Besuchen alle drei gleich viel. Karte ${nC} soll allein die billigste sein.`)] });
    step4 = st(
      `Rette Karte ${nC}! Ändere nur ihren Jahresbeitrag. Nenne zwei verschiedene Beiträge (nicht 0 €), bei denen sie manchmal allein die billigste ist.`,
      [text("Zum Beispiel ", mkFee(low - 1), " oder ", mkFee(low - 2), ".")],
      "An welcher Stelle hat Karte " + nC + " die beste Chance? Schau auf den Knick der billigsten Kosten.",
      `Bei ${xs} Besuchen sind die anderen am teuersten. Was muss Karte ${nC} dort kosten?`,
      `Bei ${xs} Besuchen kosten die anderen ${a * xs} €.;\nKarte ${nC} braucht dort weniger:\nBeitrag + ${c} · ${xs} < ${a * xs}, also Beitrag < ${low} €.`,
    );
  } else {
    const lim = r2(a - gC / xs);
    const mkPrice = (e: number) => sgap(e, { width: 5, signed: false, decimal: true, unit: "€", accept: `x >= 0 and x < ${dot(lim)}`, distinct: "p", acceptMessage: `Mit diesem Preis ist Karte ${nC} nie allein die billigste. Prüfe die Kosten bei ${xs} Besuchen.`, mistakes: [mk(lim, `Dann kosten bei ${xs} Besuchen alle drei gleich viel. Karte ${nC} soll allein die billigste sein.`)] });
    const ex = between(0, lim, 0.5);
    step4 = st(
      `Rette Karte ${nC}! Der Jahresbeitrag bleibt, ändere nur den Preis je Besuch. Nenne zwei verschiedene Preise, bei denen sie manchmal allein die billigste ist.`,
      [text("Zum Beispiel ", mkPrice(ex), " oder ", mkPrice(between(0, lim, 0.25, ex)), " je Besuch.")],
      "An welcher Stelle hat Karte " + nC + " die beste Chance? Schau auf den Knick der billigsten Kosten.",
      `Bei ${xs} Besuchen sind die anderen am teuersten. Was darf Karte ${nC} dort je Besuch kosten?`,
      `Bei ${xs} Besuchen kosten die anderen ${a * xs} €.;\nKarte ${nC} braucht dort weniger:\n${gC} + Preis · ${xs} < ${a * xs}, also Preis < ${fmt(lim)} €.`,
    );
  }
  return { intro, steps: [step1, step2, step3, step4] };
}

export const k8Knobel4Blocks: BlockDef[] = [
  block("knobel-lin-bedingung", ALL, bedingung),
  block("knobel-lin-ausreisser", ALL, ausreisser),
  block("knobel-lin-tarife", ALL, tarife),
];
