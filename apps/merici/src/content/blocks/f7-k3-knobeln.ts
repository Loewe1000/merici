// Klasse 7 · Kapitel 3 · Streifzug „Knobeln und Spielen“ (fakultativ, Förderung): Knobelaufgaben zu rationalen Zahlen.
// Siehe docs/plan-knobeln/KLASSE-7-8.md. Zahlenlücken haben immer die Minus-Taste (sgap). Offene Antworten werden über eine
// Bedingung geprüft (accept, distinct, bei den Aufzugfahrten zusätzlich sum). Begründungen sind hier eine Auswahl
// („Welche Begründung stimmt?“) mit eigener Rückmeldung je falscher Option; freie Begründungstexte kommen später mit der KI-Prüfung.

import type { BlockDef, Content, Inline, Level, Mistake, NumberGap, Rng } from "../types";
import {
  coin, type Draft, fmt, fmtS, mk, NAMES7, par, pick, r3, randInt, retry, sample, sgap, shuffle, step, table, text,
} from "./util-f7-k3a";
import { choiceM } from "./util-f7-k3b";

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });
const ALL: Level[] = [1, 2, 3];

/** Zeile eines Päckchens: Rechnung, Gleichheitszeichen, Ergebnis (Zahl oder Lücke) */
const packRow = (left: string, right: Inline): Inline[][] => [[left], ["="], [right]];

// ===========================================================================
// knobel-rat-muster: Das Multiplikations-Päckchen

function muster(level: Level, rng: Rng): Draft {
  const k = randInt(rng, 2, 5);
  const stepBy = level === 3 ? 2 : 1;
  const count = level === 3 ? 5 : 7;
  // gleichbleibender Faktor −k; der andere Faktor läuft von oben nach unten (Stufe 2: Faktor links, sonst rechts)
  const factors = Array.from({ length: count }, (_, i) => (level === 3 ? 5 : 3) - i * stepBy);
  const fixedLeft = level !== 2;
  const line = (j: number) => (fixedLeft ? `${par(-k)} · ${par(j)}` : `${par(j)} · ${par(-k)}`);
  const result = (j: number) => -k * j;
  const diff = k * stepBy;
  const wrongWay = `Schau auf die Ergebnisse darüber: Sie werden von Zeile zu Zeile immer um ${diff} größer.`;

  const pack: Content = table(["Rechnung", "", "Ergebnis"], factors.map((j, i) => {
    if (i < 2) return packRow(line(j), fmt(result(j)));
    const v = result(j);
    return packRow(line(j), sgap(v, { width: 3, mistakes: v === 0 ? [] : [mk(-v, wrongWay), mk(result(factors[i - 1]) - diff, wrongWay)] }));
  }));

  // Schritt 2: ohne Päckchen weiterrechnen
  const a = randInt(rng, 2, 6);
  const b = retry(() => { const v = randInt(rng, 2, 7); return v === a ? null : v; });
  const afterZero = "Im Päckchen geht es hinter der 0 mit positiven Zahlen weiter. Das Muster gilt auch hier.";
  const gaps: Content[] = [];
  const explain: string[] = [];
  const times = (x: number, y: number) => {
    gaps.push(text(`${par(-x)} · ${par(-y)} = `, sgap(x * y, { width: 3, mistakes: [mk(-x * y, afterZero)] })));
    explain.push(`${par(-x)} · ${par(-y)} = ${fmt(x * y)}`);
  };
  times(a, b);
  if (level === 2) times(retry(() => { const v = randInt(rng, 2, 6); return v === a || v === b ? null : v; }), a);
  if (level === 3) {
    // Umkehrung: aus (−a) · (−b) = a · b folgen zwei Divisionen
    const prod = a * b;
    gaps.push(text(`${fmt(prod)} : ${par(-a)} = `, sgap(-b, { width: 3, mistakes: [mk(b, `Probe mit der Umkehrung: Das Ergebnis mal ${par(-a)} muss ${fmt(prod)} ergeben. Welches Vorzeichen braucht es dafür?`)] })));
    gaps.push(text(`${par(-prod)} : ${par(-a)} = `, sgap(b, { width: 3, mistakes: [mk(-b, `Probe mit der Umkehrung: Das Ergebnis mal ${par(-a)} muss ${fmt(-prod)} ergeben.`)] })));
    explain.push(`${fmt(prod)} : ${par(-a)} = ${fmt(-b)}, denn ${par(-b)} · ${par(-a)} = ${fmt(prod)}`);
    explain.push(`${par(-prod)} : ${par(-a)} = ${fmt(b)}, denn ${fmt(b)} · ${par(-a)} = ${fmt(-prod)}`);
  }

  // Schritt 3: Begründung als Auswahl
  const reasonRight = `Die Ergebnisse werden von Zeile zu Zeile immer um ${diff} größer. Hinter der 0 geht es deshalb mit positiven Zahlen weiter.`;
  const reason = choiceM(rng, reasonRight, [
    "Minus und Minus heben sich auf, so wie bei einer doppelten Verneinung.",
    "Das haben sich die Mathematiker einfach ausgedacht, damit es schön aussieht.",
    `Die Ergebnisse in der Tabelle werden immer kleiner, deshalb muss es irgendwann positiv werden.`,
  ], (option) => option.startsWith("Minus und Minus")
    ? "Das ist ein hübsches Bild, aber es erklärt nicht, warum es stimmt. Schau auf das Päckchen: Wie ändern sich die Ergebnisse?"
    : option.startsWith("Das haben sich")
      ? "Es ist keine Laune. Wenn das Muster weitergelten soll, bleibt gar nichts anderes übrig. Wie ändern sich die Ergebnisse von Zeile zu Zeile?"
      : "Schau noch einmal hin. Die Ergebnisse werden von oben nach unten größer, nicht kleiner.", 4);

  const first = result(factors[0]);
  return {
    intro: [text(`Dieses Päckchen hat ein Muster. Die ersten beiden Zeilen sind schon ausgerechnet.`)],
    steps: [
      step("Setze das Päckchen fort.", [pack],
        "Wie ändern sich die Ergebnisse von einer Zeile zur nächsten? Mach genauso weiter.",
        `Die Ergebnisse beginnen bei ${fmt(first)} und werden von Zeile zu Zeile um ${diff} größer. Das Päckchen lautet ${factors.map((j) => fmt(result(j))).join(", ")}.`),
      step(level === 3 ? "Rechne jetzt ohne Päckchen. Die Division ist die Umkehrung der Multiplikation." : "Rechne jetzt ohne Päckchen. Das Muster gilt auch hier.", gaps,
        level === 3 ? "Denk an das Päckchen: Was kommt hinter der 0? Bei der Division hilft die Probe: Welche Zahl mal den Teiler ergibt die erste Zahl?" : "Denk an das Päckchen: Was kommt hinter der 0? Welches Vorzeichen haben die Ergebnisse dort?",
        explain.join(". ") + "."),
      step("Welche Begründung stimmt? Warum muss Minus mal Minus positiv sein, wenn das Muster weitergelten soll?", [reason],
        "Schau noch einmal auf das Päckchen. Was passiert mit den Ergebnissen, wenn der Faktor kleiner wird?",
        `Das Muster geht über die 0 hinaus weiter. Die Ergebnisse werden immer um ${diff} größer, also kommen hinter der 0 positive Zahlen.`),
    ],
  };
}

// ===========================================================================
// knobel-rat-mauer: Die Zahlenmauer

/** Mauer als Tabelle: rows[0] = Spitze (1 Stein) bis rows[n−1] = unterste Reihe (n Steine) */
function wall(rows: Inline[][]): Content {
  const n = rows.length;
  const cols = 2 * n - 1;
  return {
    t: "table",
    wall: true,
    rows: rows.map((bricks, r) => {
      const line: Inline[][] = Array.from({ length: cols }, () => [""]);
      bricks.forEach((brick, k) => { line[n - 1 - r + 2 * k] = [brick]; });
      return line;
    }),
  };
}

function mauer(level: Level, rng: Rng): Draft {
  const scale = level === 3 ? 10 : 1; // Stufe 3: Zehntel
  const nz = (lo: number, hi: number) => retry(() => { const v = randInt(rng, lo, hi); return v === 0 ? null : v; });
  const stones = level === 1 ? 3 : 4;
  const lim = level === 3 ? 49 : 6;
  // Unbekannt ist ein Stein der untersten Reihe, nicht am Rand (Stufe 1: die Mitte, sonst Platz 3 von 4).
  const unknown = level === 1 ? 1 : 2;
  const bottom = retry(() => {
    const b = Array.from({ length: stones }, () => nz(-lim, lim));
    const rows = wallRows(b);
    const peak = rows[0][0];
    if (Math.abs(peak) > (level === 3 ? 120 : 30) || peak === 0) return null;
    if (!b.some((v) => v < 0) || !b.some((v) => v > 0)) return null;
    return b;
  });
  const values = wallRows(bottom).map((row) => row.map((v) => v / scale));
  const show = (v: number) => fmt(r3(v));
  const gap = (v: number): NumberGap => sgap(r3(v), { width: level === 3 ? 5 : 3, mistakes: [mk(r3(-v), "Prüfe das Vorzeichen. Zähle auf der Zahlengeraden nach.")] });
  const n = stones;
  const rows: Inline[][] = values.map((row, r) => row.map((v, k) => (r === 0 ? show(v) : r === n - 1 && k !== unknown ? show(v) : gap(v))));
  const peak = values[0][0];
  const hole = values[n - 1][unknown];
  const known = values[n - 1].map((v, k) => (k === unknown ? "?" : show(v))).join(", ");
  const fromBelow = values.slice().reverse().map((row) => row.map(show).join(", ")).join("; ");
  return {
    intro: [text("Jeder Stein ist die Summe der zwei Steine darunter. In der untersten Reihe fehlt ein Stein. Oben steht die Spitze.")],
    steps: [step("Finde den fehlenden Stein und ergänze die ganze Mauer.", [wall(rows)],
      "Rechne rückwärts. Welche Steine kennst du schon? Probiere für den fehlenden Stein eine Zahl und prüfe, ob oben die Spitze stimmt.",
      `Unten stehen ${known}. Der fehlende Stein ist ${show(hole)}, damit die Spitze ${show(peak)} entsteht. Von unten nach oben lauten die Reihen ${fromBelow}.`)],
  };
}

/** alle Reihen aus der untersten Reihe, Spitze zuerst */
function wallRows(bottom: number[]): number[][] {
  const rows: number[][] = [bottom];
  while (rows[0].length > 1) rows.unshift(rows[0].slice(1).map((x, i) => rows[0][i] + x));
  return rows;
}

// ===========================================================================
// knobel-rat-aufzug: Der Aufzug (Summe 0, Reihenfolge egal, verschiedene Lösungen)

/** alle Mengen aus n Fahrten (Wiederholung erlaubt, Reihenfolge egal) mit Summe 0 */
function liftSolutions(rides: number[], n: number): number[][] {
  const out: number[][] = [];
  const rec = (from: number, picked: number[]) => {
    if (picked.length === n) { if (picked.reduce((p, q) => p + q, 0) === 0) out.push([...picked]); return; }
    for (let i = from; i < rides.length; i++) rec(i, [...picked, rides[i]]);
  };
  rec(0, []);
  return out;
}

function aufzug(level: Level, rng: Rng): Draft {
  const n = level === 1 ? 3 : level === 2 ? 4 : 5;
  const high = level === 3 ? 9 : 7;
  const { rides, solutions } = retry(() => {
    const pos = coin(rng) ? 2 : 3;
    const ups = sample(rng, Array.from({ length: high - 1 }, (_, i) => i + 2), pos);
    const downs = sample(rng, Array.from({ length: high - 1 }, (_, i) => -(i + 2)), 5 - pos);
    const set = [...ups, ...downs].sort((p, q) => q - p);
    const found = liftSolutions(set, n);
    // keine Fahrt nur als Beiwerk: jede Fahrt kommt in mindestens einer Lösung vor, und es gibt genug Auswahl
    return found.length >= 3 && set.every((r) => found.some((s) => s.includes(r))) ? { rides: set, solutions: found } : null;
  });
  const pickTwo = sample(rng, solutions, 2);
  const member = rides.map((r) => `x = ${r}`).join(" or ");
  const order = (s: number[]) => shuffle(rng, s);
  const total = (s: number[]) => s.map((r) => (r < 0 ? `(${fmt(r)})` : fmt(r))).join(" + ");
  const gapsOf = (name: string, s: number[]): Inline[] => {
    const out: Inline[] = [];
    order(s).forEach((r, i) => {
      if (i) out.push(", ");
      out.push(sgap(r, {
        width: 3,
        accept: member,
        acceptMessage: "Diese Fahrt gibt es nicht. Wähle eine der Fahrten oben.",
        sum: { group: name, total: 0, family: "aufzug", message: "So kommt der Aufzug nicht wieder im Erdgeschoss an. Rechne die Fahrten zusammen." },
      }));
    });
    return out;
  };
  const ridesText = rides.map(fmtS).join(", ");
  return {
    intro: [text(`Ein Aufzug startet im Erdgeschoss, das ist Stockwerk 0. Er kann diese Fahrten machen: ${ridesText}. Dabei bedeutet ${fmtS(rides[0])}, dass er ${rides[0]} Stockwerke nach oben fährt, und ${fmtS(rides[rides.length - 1])}, dass er ${-rides[rides.length - 1]} Stockwerke nach unten fährt. Jede Fahrt darf mehrmals vorkommen.`)],
    steps: [step(
      `Fahre genau ${n} Mal und komme wieder im Erdgeschoss an. Finde zwei verschiedene Lösungen. Die Reihenfolge der Fahrten ist egal.`,
      [text("Lösung 1: ", ...gapsOf("a", pickTwo[0])), text("Lösung 2: ", ...gapsOf("b", pickTwo[1]))],
      "Wenn der Aufzug zum Schluss wieder unten ankommen soll, müssen die Fahrten nach oben und nach unten zusammen 0 ergeben. Rechne die Fahrten zusammen.",
      `Zum Beispiel ${total(pickTwo[0])} = 0 und ${total(pickTwo[1])} = 0. Es gibt weitere Lösungen, solange die Summe der Fahrten 0 ergibt.`,
    )],
  };
}

// ===========================================================================
// knobel-rat-ungleichung: Ungleichung ohne Namen

function ungleichung(level: Level, rng: Rng): Draft {
  const a = -randInt(rng, 2, 5);
  const b = level === 1 ? 0 : retry(() => { const v = randInt(rng, 1, 9) * (coin(rng) ? -1 : 1); return v; });
  const t = retry(() => { const v = randInt(rng, -8, 6); return v === 0 ? null : v; });
  const gt = coin(rng);
  const c = a * t + b;
  const rel = gt ? ">" : "<";
  // a · x + b > c gilt für alle x < t, a · x + b < c für alle x > t (a ist negativ)
  const below = gt;
  const lhs = b === 0 ? `${par(a)} · x` : `${par(a)} · x ${b > 0 ? "+" : "−"} ${Math.abs(b)}`;
  const accept1 = `(${a})*x ${b === 0 ? "" : `${b > 0 ? "+" : "-"} ${Math.abs(b)} `}${rel} ${c}`.replace(/\s+/g, " ").trim();
  const window = level === 3 ? randInt(rng, 5, 9) : 0;
  const limit = below ? t - window : t + window; // Stufe 3: zweite Grenze
  const accept = window ? `${accept1} and x ${below ? ">" : "<"} ${limit}` : accept1;
  const inside = (x: number) => (below ? x < t && (!window || x > limit) : x > t && (!window || x < limit));
  const candidates = Array.from({ length: 41 }, (_, i) => i - 20).filter(inside);
  const examples = sample(rng, candidates, 3).sort((p, q) => p - q);
  const tNum = fmt(t);
  const boundary = "Setze diese Zahl ein. Auf beiden Seiten steht dann dasselbe, die Ungleichung gilt aber nur mit dem Zeichen " + rel + ". Suche Zahlen, bei denen sie wirklich gilt.";
  const field = (x: number) => sgap(x, {
    width: 3, decimal: true, accept, distinct: "x",
    acceptMessage: "Setze diese Zahl für x ein. Die Ungleichung stimmt dann nicht. Probiere eine Zahl auf der anderen Seite der Grenze.",
    mistakes: [mk(t, boundary)],
  });
  const shown = `${lhs} ${rel} ${fmt(c)}`;
  const extra = window ? `Außerdem soll x ${below ? "größer" : "kleiner"} als ${fmt(limit)} sein.` : "";
  const solutionText = window
    ? (below ? `${fmt(limit)} < x < ${tNum}` : `${tNum} < x < ${fmt(limit)}`)
    : (below ? `x < ${tNum}` : `x > ${tNum}`);

  // Schritt 2: Welche Zahlen sind genau die Lösungen?
  const options = window
    ? [solutionText, `x ${below ? ">" : "<"} ${fmt(limit)}`, `x ${below ? "<" : ">"} ${tNum}`, below ? `x > ${tNum} und x < ${fmt(limit)}` : `x > ${fmt(limit)} und x < ${tNum}`]
    : [solutionText, below ? `x > ${tNum}` : `x < ${tNum}`, below ? `x < ${fmt(-t)}` : `x > ${fmt(-t)}`, below ? `x > ${fmt(-t)}` : `x < ${fmt(-t)}`];
  const why = (option: string): string => {
    if (window) {
      if (option === options[1]) return "Das ist nur die zweite Bedingung. Die erste Ungleichung verlangt außerdem eine Grenze von der anderen Seite.";
      if (option === options[2]) return "Das ist nur die erste Ungleichung. Die zweite Bedingung gehört auch dazu.";
      return "Diese beiden Bedingungen passen nicht zusammen: Keine Zahl ist zugleich größer als die obere und kleiner als die untere Grenze. Ordne die Grenzen.";
    }
    if (option === options[1]) return "Probiere eine Zahl aus, zum Beispiel " + fmt(examples[0]) + ". Sie erfüllt die Ungleichung, deine Auswahl lässt sie aber nicht zu. Beim Rechnen mit einer negativen Zahl dreht sich das Zeichen.";
    return `Rechne die Grenze noch einmal. Teile ${fmt(c - b)} durch ${par(a)}.`;
  };
  const solutionChoice = choiceM(rng, options[0], options.slice(1), why, 4);

  return {
    steps: [
      step(`Nenne drei verschiedene Zahlen für x, die diese Ungleichung erfüllen.${extra ? " " + extra : ""}`,
        [text(shown), text("x = ", field(examples[0]), "   x = ", field(examples[1]), "   x = ", field(examples[2]))],
        "Probiere eine Zahl aus und setze sie für x ein. Stimmt die Ungleichung? Auf welcher Seite der Grenze liegen die Lösungen?",
        `Die Grenze ist ${tNum}. Weil man mit einer negativen Zahl ${par(a)} rechnet, liegen die Lösungen ${below ? "links" : "rechts"} davon. Zum Beispiel ${examples.map(fmt).join(", ")}.`),
      step("Welche Zahlen sind genau die Lösungen?", [solutionChoice],
        "Setze eine Zahl aus der Auswahl ein und prüfe, ob die Ungleichung stimmt.",
        `Alle Lösungen: ${solutionText}.`),
    ],
  };
}

// ===========================================================================
// knobel-rat-kleinste: Gibt es die kleinste Zahl größer als 0?

function kleinste(level: Level, rng: Rng): Draft {
  const [kid1, kid2] = sample(rng, NAMES7, 2);
  const upper = pick(rng, [1, 2, 3, 4, 5]) / (level === 1 ? 10 : level === 2 ? 100 : 1000);
  const upperText = fmt(upper);
  const negative = level === 3;
  const lo = negative ? -upper : 0;
  const hi = negative ? 0 : upper;
  const between = negative ? `zwischen ${fmt(-upper)} und 0` : `zwischen 0 und ${upperText}`;
  const accept = negative ? `x > ${-upper} and x < 0` : `x > 0 and x < ${upper}`;
  // Beispiel-Zahlen im offenen Bereich
  const examples = negative ? [-upper / 2, -upper / 10] : [upper / 2, upper / 10];
  const width = 6;
  const edge = (v: number, msg: string): Mistake => mk(r3(v), msg);
  const field = (x: number) => sgap(Number(x.toPrecision(6)), {
    width, decimal: true, accept, distinct: "z",
    acceptMessage: `Diese Zahl liegt nicht ${between}. Vergleiche sie mit den beiden Grenzen.`,
    mistakes: [
      edge(lo, `${fmt(lo)} ist die Grenze selbst. Gesucht ist eine Zahl ${between}, die Grenzen zählen nicht mit.`),
      edge(hi, `${fmt(hi)} ist die Grenze selbst. Gesucht ist eine Zahl ${between}, die Grenzen zählen nicht mit.`),
    ],
  });
  const steps = [
    step(`Nenne zwei verschiedene Zahlen ${between}.`,
      [text("z = ", field(examples[0]), "   z = ", field(examples[1]))],
      "Die Zahl darf nicht die Grenze selbst sein. Probiere es mit weiteren Nullen hinter dem Komma.",
      `Zum Beispiel ${fmt(Number(examples[0].toPrecision(6)))} und ${fmt(Number(examples[1].toPrecision(6)))}. Es gibt noch viele weitere.`),
  ];
  // Halbieren: aus einer positiven Zahl immer eine noch kleinere positive Zahl
  const start = upper;
  const half = start / 2;
  const quarter = half / 2;
  const halfMsg = (wrong: number, why: string) => mk(Number(wrong.toPrecision(6)), why);
  const halfGap = (answer: number, from: number) => sgap(Number(answer.toPrecision(6)), {
    width: 8,
    mistakes: [halfMsg(from * 2, "Das ist doppelt so groß. Die Hälfte ist kleiner als die Zahl."), halfMsg(from / 10, "Das ist nur der zehnte Teil. Gesucht ist die Hälfte."), halfMsg(-answer, "Die Hälfte einer positiven Zahl bleibt positiv.")].filter((m) => m.value !== Number(answer.toPrecision(6))),
  });
  if (level === 1) {
    steps.push(step(`Halbiere die kleine Zahl ${fmt(start)}.`, [text(`Die Hälfte von ${fmt(start)} ist `, halfGap(half, start), ".")],
      "Teile durch 2. Das Ergebnis ist größer als 0, aber kleiner als die Zahl.",
      `Die Hälfte von ${fmt(start)} ist ${fmt(half)}. Das ist kleiner und immer noch größer als 0.`));
  } else {
    steps.push(step(`Halbiere ${fmt(start)} und halbiere das Ergebnis gleich noch einmal.`, [
      text(`Die Hälfte von ${fmt(start)} ist `, halfGap(half, start), "."),
      text(`Die Hälfte davon ist `, halfGap(quarter, half), "."),
    ],
      "Teile jeweils durch 2. Jedes Ergebnis ist größer als 0, aber kleiner als die Zahl davor.",
      `Die Hälfte von ${fmt(start)} ist ${fmt(half)}, die Hälfte davon ${fmt(quarter)}. Das geht immer weiter, ohne bei 0 anzukommen.`));
  }
  // Begründung als Auswahl
  const right = "Nein. Zu jeder positiven Zahl gibt es eine noch kleinere positive Zahl, zum Beispiel ihre Hälfte.";
  const ask = level === 1 ? `${kid1} sagt: Die kleinste Zahl größer als 0 ist 0,1.` : `${kid1} sagt: Die kleinste Zahl größer als 0 ist 0,1. ${kid2} sagt: Nein, es ist 0,01.`;
  const choiceStep = choiceM(rng, right, [
    `Ja. ${level === 1 ? "Es ist 0,1" : "Es ist 0,01"}, danach kommt gleich die 0.`,
    "Ja, es ist die 0, denn kleiner geht es nicht.",
    "Ja. Mit sehr vielen Stellen hinter dem Komma kommt irgendwann die kleinste Zahl.",
  ], (option) => option.startsWith("Ja. Es ist")
    ? `Nein, rechne nach. Die Hälfte von ${level === 1 ? "0,1 ist 0,05" : "0,01 ist 0,005"}. Das ist kleiner und immer noch größer als 0.`
    : option.startsWith("Ja, es ist die 0")
      ? "Die 0 ist nicht größer als 0. Gesucht ist eine Zahl, die größer als 0 ist."
      : "Auch hinter sehr vielen Stellen kannst du noch eine weitere Stelle anfügen oder halbieren. Es gibt kein Ende.", 4);
  steps.push(step(`${ask} Welche Aussage stimmt?`, [choiceStep],
    "Du hast gerade halbiert. Kannst du das mit jeder positiven Zahl machen?",
    "Die Hälfte einer positiven Zahl ist wieder positiv und kleiner. Deshalb gibt es keine kleinste positive Zahl."));
  return { steps };
}

// ===========================================================================

export const f7KnobelnBlocks: BlockDef[] = [
  block("knobel-rat-muster", ALL, muster),
  block("knobel-rat-mauer", ALL, mauer),
  block("knobel-rat-aufzug", ALL, aufzug),
  block("knobel-rat-ungleichung", ALL, ungleichung),
  block("knobel-rat-kleinste", ALL, kleinste),
];
