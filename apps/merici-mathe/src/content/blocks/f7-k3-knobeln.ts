// Klasse 7 · Kapitel 3 · Streifzug „Knobeln und Spielen“ (fakultativ, Förderung): Knobelaufgaben zu rationalen Zahlen.
// Siehe docs/plan-knobeln/KLASSE-7-8.md. Zahlenlücken haben immer die Minus-Taste (sgap). Offene Antworten werden über eine
// Bedingung geprüft (accept, distinct, bei den Aufzugfahrten zusätzlich sum). Begründungen sind hier eine Auswahl
// („Welche Begründung stimmt?“) mit eigener Rückmeldung je falscher Option; freie Begründungstexte kommen später mit der KI-Prüfung.

import type { BlockDef, Content, Inline, Level, Mistake, NumberGap, Rng, Step } from "../types";
import {
  coin, type Draft, fmt, fmtS, mk, NAMES7, par, pick, r3, randInt, retry, sample, sgap, shuffle, step, table, text,
} from "./util-f7-k3a";
import { choiceM } from "./util-f7-k3b";
import { block, choiceBal, gen } from "./util-f7-knobel";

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
  const prod = a * b;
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
    gaps.push(text(`${fmt(prod)} : ${par(-a)} = `, sgap(-b, { width: 3, mistakes: [mk(b, `Probe mit der Umkehrung: Das Ergebnis mal ${par(-a)} muss ${fmt(prod)} ergeben. Welches Vorzeichen braucht es dafür?`)] })));
    gaps.push(text(`${par(-prod)} : ${par(-a)} = `, sgap(b, { width: 3, mistakes: [mk(-b, `Probe mit der Umkehrung: Das Ergebnis mal ${par(-a)} muss ${fmt(-prod)} ergeben.`)] })));
    explain.push(`${fmt(prod)} : ${par(-a)} = ${fmt(-b)}, denn ${par(-b)} · ${par(-a)} = ${fmt(prod)}`);
    explain.push(`${par(-prod)} : ${par(-a)} = ${fmt(b)}, denn ${fmt(b)} · ${par(-a)} = ${fmt(-prod)}`);
  }
  const explainText = explain.length > 1
    ? explain.join("; ")
    : `Beide Faktoren sind negativ, deshalb ist das Ergebnis positiv.; ${explain[0]}.`;

  // Schritt 3: Begründung als Auswahl
  const reasonRight = `Die Ergebnisse werden von Zeile zu Zeile um ${diff} größer, deshalb geht es über die Null hinaus mit positiven Zahlen weiter.`;
  const reason = choiceBal(rng, reasonRight, [
    `Minus und Minus heben sich auf, so wie bei einer doppelten Verneinung, deshalb ist ${par(-a)} · ${par(-b)} positiv.`,
    `Die Ergebnisse werden von Zeile zu Zeile um ${diff} kleiner, deshalb wird das Ergebnis irgendwann positiv.`,
    `Mathematiker haben festgelegt, dass ${par(-a)} · ${par(-b)} positiv ist, weil es so schöner aussieht.`,
    `Minus mal Minus ergibt Plus, das ist eben so.`,
    `Bei einer Multiplikation mit einer negativen Zahl wird das Ergebnis kleiner, deshalb muss es bei zwei negativen Faktoren wieder größer werden und positiv sein.`,
  ], (option) => option.startsWith("Minus und Minus")
    ? "Das ist ein hübsches Bild, aber es erklärt nicht, warum es stimmt. Schau auf das Päckchen: Wie ändern sich die Ergebnisse?"
    : option.startsWith("Minus mal Minus")
      ? "Das ist die Regel, aber noch keine Begründung. Warum gilt sie? Schau auf die Ergebnisse im Päckchen."
      : option.startsWith("Bei einer Multiplikation")
        ? "Schau auf dein Päckchen: Werden die Ergebnisse von Zeile zu Zeile kleiner oder größer?"
        : option.startsWith("Mathematiker")
      ? "Es ist keine Laune. Wenn das Muster weitergelten soll, bleibt gar nichts anderes übrig. Wie ändern sich die Ergebnisse von Zeile zu Zeile?"
      : "Schau noch einmal hin. Die Ergebnisse werden von oben nach unten größer, nicht kleiner.", 4);

  const first = result(factors[0]);
  return {
    intro: [text(`Dieses Päckchen hat ein Muster. Die ersten beiden Zeilen sind schon ausgerechnet.`)],
    steps: [
      { ...step("Setze das Päckchen fort.", [pack],
        `Die ersten Ergebnisse sind ${fmt(result(factors[0]))} und ${fmt(result(factors[1]))}. Wie kommst du von der ersten zur zweiten Zahl?`,
        `Die Ergebnisse beginnen bei ${fmt(first)} und werden von Zeile zu Zeile um ${diff} größer.; Das Päckchen lautet ${factors.map((j) => fmt(result(j))).join(", ")}.`),
        hintRetry: "Um wie viel wird das Ergebnis von Zeile 1 zu Zeile 2 größer? Gilt das auch für Zeile 3?" },
      step(level === 3 ? "Rechne jetzt ohne Päckchen. Die Division ist die Umkehrung der Multiplikation." : "Rechne jetzt ohne Päckchen. Das Muster gilt auch hier.", gaps,
        level === 3
          ? `Bei ${fmt(prod)} : ${par(-a)}: Welches Vorzeichen hat das Ergebnis?`
          : `Beide Zahlen in ${par(-a)} · ${par(-b)} sind negativ. Welches Vorzeichen hat dann das Ergebnis?`,
        explainText),
      step("Welche Begründung stimmt? Warum muss Minus mal Minus positiv sein, wenn das Muster weitergelten soll?", [reason],
        `Die ersten Ergebnisse sind ${fmt(result(factors[0]))} und ${fmt(result(factors[1]))}. Was folgt daraus für die Zeilen mit negativen Faktoren?`,
        `Das Muster geht über die Null hinaus weiter.; Die Ergebnisse werden immer um ${diff} größer, also kommen danach positive Zahlen.`),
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
  const known = values[n - 1].map((v, k) => (k === unknown ? "?" : show(v))).join(" | ");
  const knownList = values[n - 1].map((v, k) => (k === unknown ? "die Lücke" : show(v)));
  const knownHint = `${knownList.slice(0, -1).join(", ")} und ${knownList[knownList.length - 1]}`;
  const rowWords = ["Die unterste Reihe ist", "Die Reihe darüber ist", "Die nächste Reihe ist", "Die Spitze ist"];
  const fromBelow = values.slice().reverse().map((row, i) => `${i === values.length - 1 ? rowWords[3] : rowWords[Math.min(i, 2)]} ${row.map(show).join(", ")}.`).join(" ");
  // Erster Teilschritt: die bekannten Steine der untersten Reihe so addieren, wie sie in der Spitze vorkommen
  const bottomRow = values[n - 1];
  const partial = level === 1
    ? bottomRow[0] + bottomRow[2]
    : bottomRow[0] + 3 * bottomRow[1] + bottomRow[3];
  // Kein Zwischenergebnis nennen, das selbst eine Lücke der Mauer ist
  const isGapValue = values.some((row, r) => row.some((x, k) => r !== 0 && !(r === n - 1 && k !== unknown) && Math.abs(Math.abs(x) - Math.abs(partial)) < 1e-9));
  const partialText = level === 1
    ? `${par(bottomRow[0])} + ${par(bottomRow[2])}`
    : `${par(bottomRow[0])} + 3 · ${par(bottomRow[1])} + ${par(bottomRow[3])}`;
  const knownSum = isGapValue ? partialText : `${partialText} = ${show(partial)}`;
  const retryHint = `Der fehlende Stein wird nach oben ${level === 1 ? "zweimal" : "dreimal"} mitgezählt. Wie oft kommt die Lücke in der Spitze ${show(peak)} vor, und was kommt von den anderen Steinen dazu?`;
  void knownSum;
  return {
    intro: [text("Jeder Stein ist die Summe der zwei Steine darunter. In der untersten Reihe fehlt ein Stein. Oben steht die Spitze.")],
    steps: [{ ...step("Finde den fehlenden Stein und ergänze die ganze Mauer.", [wall(rows)],
      `In der untersten Reihe stehen ${knownHint}, oben steht ${show(peak)}. Probiere eine Zahl für die Lücke und rechne nach oben.`,
      `Unten stehen ${known}. Der fehlende Stein ist ${show(hole)}, damit die Spitze ${show(peak)} entsteht.; Von unten nach oben rechnest du so. ${fromBelow}`),
      hintRetry: retryHint }],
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
  const [leadA, leadB] = pickTwo[0].filter((r, i, all) => all.indexOf(r) === i);
  void leadA; void leadB;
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
    steps: [{ ...step(
      `Fahre genau ${n} Mal und komme wieder im Erdgeschoss an. Finde zwei verschiedene Lösungen. Die Reihenfolge der Fahrten ist egal.`,
      [text("Lösung 1: ", ...gapsOf("a", pickTwo[0])), text("Lösung 2: ", ...gapsOf("b", pickTwo[1]))],
      `Wähle ${n - 1} Fahrten und rechne ihre Summe. Welche weitere Fahrt macht daraus 0?`,
      `Zum Beispiel ${total(pickTwo[0])} = 0 und ${total(pickTwo[1])} = 0.; Es gibt weitere Lösungen, solange die Summe der Fahrten 0 ergibt.`),
      hintRetry: `Mit jeder Fahrt kommst du auf ein neues Stockwerk. Wie viele Fahrten bleiben noch, und welches Stockwerk musst du von dort aus erreichen?` }],
  };
}

// ===========================================================================
// knobel-rat-ungleichung: Ungleichung ohne Namen

function ungleichung(level: Level, rng: Rng): Draft {
  const a = -randInt(rng, 2, 5);
  const b = level === 1 ? 0 : retry(() => { const v = randInt(rng, 1, 9) * (coin(rng) ? -1 : 1); return v; });
  const t = retry(() => { const v = randInt(rng, -8, 6); return v === 0 ? null : v; });
  const flip = coin(rng);
  const gt = flip;
  const c = a * t + b;
  const rel = gt ? ">" : "<";
  // a · x + b > c gilt für alle x < t, a · x + b < c für alle x > t (a ist negativ)
  const below = gt;
  const lhs = b === 0 ? `${par(a)} · x` : `${par(a)} · x ${b > 0 ? "+" : "−"} ${Math.abs(b)}`;
  const accept1 = `(${a})*x ${b === 0 ? "" : `${b > 0 ? "+" : "-"} ${Math.abs(b)} `}${rel} ${c}`.replace(/\s+/g, " ").trim();
  const window = level === 3 ? randInt(rng, 5, 9) : 0;
  const limit = below ? t - window : t + window; // Stufe 3: zweite Grenze
  // Stufe 1 und 2: nur Zahlen nahe der Grenze, sonst reichen sehr große oder sehr kleine Zahlen ohne Rechnen
  const near = 5;
  const accept = window
    ? `${accept1} and x ${below ? ">" : "<"} ${limit}`
    : `${accept1} and x ${below ? ">=" : "<="} ${below ? t - near : t + near}`;
  const inside = (x: number) => Math.abs(x - t) <= (window ? window : near) && (below ? x < t && (!window || x > limit) : x > t && (!window || x < limit));
  const candidates = Array.from({ length: 41 }, (_, i) => i - 20).filter(inside);
  const examples = sample(rng, candidates, 3).sort((p, q) => p - q);
  const tNum = fmt(t);
  const boundary = "Setze diese Zahl ein. Auf beiden Seiten steht dann dasselbe, die Ungleichung gilt aber nur mit dem Zeichen " + rel + ". Suche Zahlen, bei denen sie wirklich gilt.";
  const field = (x: number) => sgap(x, {
    width: 3, decimal: true, accept, distinct: "x",
    acceptMessage: window
      ? "Setze diese Zahl für x ein. Die Ungleichung stimmt dann nicht. Probiere eine Zahl auf der anderen Seite der Grenze."
      : `Setze diese Zahl für x ein. Stimmt die Ungleichung? Liegt die Zahl höchstens ${near} von der Grenze entfernt?`,
    mistakes: [mk(t, boundary)],
  });
  const shown = `${lhs} ${rel} ${fmt(c)}`;
  const extra = window
    ? `Außerdem soll x ${below ? "größer" : "kleiner"} als ${fmt(limit)} sein.`
    : `An der Grenze sind beide Seiten gleich groß. Jede deiner Zahlen soll höchstens ${near} von der Grenze entfernt sein.`;
  const solutionText = window
    ? (below ? `${fmt(limit)} < x < ${tNum}` : `${tNum} < x < ${fmt(limit)}`)
    : (below ? `x < ${tNum}` : `x > ${tNum}`);

  // Schritt 2: Welche Zahlen sind genau die Lösungen?
  const lo = Math.min(t, limit), hi = Math.max(t, limit);
  // Liegen die Grenzen symmetrisch oder beide über 0, wären gespiegelte Bereiche doppelt oder leer
  const onlyFirst = `x ${below ? "<" : ">"} ${tNum}`;
  const mirrored = hi !== -lo ? `${fmt(-hi)} < x < ${fmt(-lo)}` : `x ${below ? ">" : "<"} ${fmt(limit)}`;
  const third = lo < 0 && hi !== -lo ? `${fmt(lo)} < x < ${fmt(-lo)}` : onlyFirst;
  const options = window
    ? [solutionText, mirrored, `x < ${fmt(lo)} oder x > ${fmt(hi)}`, third]
    : [solutionText, below ? `x > ${tNum}` : `x < ${tNum}`, below ? `x < ${fmt(-t)}` : `x > ${fmt(-t)}`, below ? `x > ${fmt(-t)}` : `x < ${fmt(-t)}`];
  const why = (option: string): string => {
    if (window) {
      if (option.startsWith("x ") && !option.includes("oder")) return "Diese Auswahl beachtet nur eine der beiden Grenzen. Zwei Bedingungen müssen gleichzeitig erfüllt sein.";
      if (option === options[1]) return "Die Grenzen haben das falsche Vorzeichen. Rechne die Grenze der ersten Ungleichung noch einmal aus und beachte das Zeichen beim Teilen.";
      if (option === options[2]) return "Probiere eine Zahl aus, die zwischen den beiden Grenzen liegt. Erfüllt sie beide Bedingungen? Dann darf sie nicht ausgeschlossen sein.";
      return "Eine Grenze stimmt nicht. Rechne die Grenze der ersten Ungleichung noch einmal aus: Teile durch die negative Zahl und achte auf das Zeichen.";
    }
    if (option === options[1]) return "Probiere eine Zahl aus, zum Beispiel " + fmt(examples[0]) + ". Sie erfüllt die Ungleichung, deine Auswahl lässt sie aber nicht zu. Beim Rechnen mit einer negativen Zahl dreht sich das Zeichen.";
    return `Rechne die Grenze noch einmal. Teile ${fmt(c - b)} durch ${par(a)}.`;
  };
  const solutionChoice = choiceM(rng, options[0], options.slice(1), why, 4);

  return {
    steps: [
      { ...step(`Nenne drei verschiedene Zahlen für x, die diese Ungleichung erfüllen.${extra ? " " + extra : ""}`,
        [text(shown), text("x = ", field(examples[0]), "   x = ", field(examples[1]), "   x = ", field(examples[2]))],
        window
          ? `Prüfe zuerst: Ist 0 ${below ? "größer" : "kleiner"} als ${fmt(limit)}? Setze dann eine Zahl aus dem erlaubten Bereich in ${lhs} ein.`
          : `Suche zuerst die Grenze: Für welche Zahl ist ${lhs} genau gleich ${fmt(c)}? Probiere dann eine Zahl etwas links und eine etwas rechts davon.`,
        `Die Grenze ist ${tNum}. Weil man mit einer negativen Zahl ${par(a)} rechnet, liegen die Lösungen ${below ? "links" : "rechts"} davon.; Zum Beispiel ${examples.map(fmt).join(", ")}.`),
        hintRetry: b === 0
          ? "Für welche Zahl wird die linke Seite genau gleich der rechten? Setze eine Zahl ein und prüfe dann Zahlen links und rechts davon."
          : `Bringe den Summanden nach rechts: ${fmt(c)} ${b < 0 ? "+" : "−"} ${Math.abs(b)}. Teile danach durch ${par(a)}, und prüfe, ob x größer oder kleiner als die Grenze ist.` },
      step(window ? `Welche Zahlen erfüllen die Ungleichung und die Bedingung x ${below ? "größer" : "kleiner"} als ${fmt(limit)}?` : "Welche Zahlen sind genau die Lösungen?", [solutionChoice],
        window
          ? `Prüfe die Optionen an den Grenzen ${fmt(limit)} und ${tNum}. Welche Bedingungen erfüllen deine Zahlen aus Schritt 1?`
          : `Prüfe die Optionen an der Grenze ${tNum}. Welche Bedingung erfüllen deine Zahlen aus Schritt 1?`,
        `Weil ${par(a)} negativ ist, dreht sich das Zeichen.; Alle Lösungen: ${solutionText}.`),
    ],
  };
}

// ===========================================================================
// knobel-rat-kleinste: Gibt es die kleinste Zahl größer als 0?

function kleinste(level: Level, rng: Rng): Draft {
  const [kid1, kid2] = sample(rng, NAMES7, 2);
  const upper = pick(rng, [1, 2, 3, 4, 5]) / (level === 1 ? 10 : level === 2 ? 100 : 1000);
  const upperText = fmt(upper);
  const lo = 0;
  const hi = upper;
  const between = `zwischen 0 und ${upperText}`;
  const accept = `x > 0 and x < ${upper}`;
  // Beispiel-Zahlen im offenen Bereich
  const examples = [upper / 2, upper / 10];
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
  // Halbieren: aus einer positiven Zahl immer eine noch kleinere positive Zahl
  const start = upper;
  const half = start / 2;
  const quarter = half / 2;
  // Stellenwert für den nächsten Denkschritt beim Halbieren (0,4 = 4 Zehntel)
  const place = level === 1
    ? { count: Math.round(start * 10), name: "Zehntel" }
    : level === 2
      ? { count: Math.round(start * 100), name: "Hundertstel" }
      : { count: Math.round(start * 1000), name: "Tausendstel" };
  const steps: Step[] = [
    { ...step(`Nenne zwei verschiedene Zahlen ${between}.`,
      [text("z = ", field(examples[0]), "   z = ", field(examples[1]))],
      `Wie viele ${place.name} sind ${upperText}? Die gesuchte Zahl ist kleiner. Du darfst eine Nachkommastelle mehr benutzen.`,
      `Zum Beispiel ${fmt(Number(examples[0].toPrecision(6)))} und ${fmt(Number(examples[1].toPrecision(6)))}.; Es gibt noch viele weitere.`),
      hintRetry: `Welche Zahl ${between} bekommst du, wenn du eine Dezimalstelle mehr benutzt?` },
  ];
  const halfMsg = (wrong: number, why: string) => mk(Number(wrong.toPrecision(6)), why);
  const halfGap = (answer: number, from: number) => sgap(Number(answer.toPrecision(6)), {
    width: 8,
    mistakes: [halfMsg(from * 2, "Das ist doppelt so groß. Die Hälfte ist kleiner als die Zahl."), halfMsg(from / 10, "Das ist nur der zehnte Teil. Gesucht ist die Hälfte."), halfMsg(-answer, "Die Hälfte einer positiven Zahl bleibt positiv.")].filter((m) => m.value !== Number(answer.toPrecision(6))),
  });
  if (level === 1) {
    steps.push(step(`Halbiere die kleine Zahl ${fmt(start)}.`, [text(`Die Hälfte von ${fmt(start)} ist `, halfGap(half, start), ".")],
      `Schreibe ${fmt(start)} als ${place.count} ${place.name}. Was ist die Hälfte davon?`,
      `Die Hälfte von ${fmt(start)} ist ${fmt(half)}.; Das ist kleiner und immer noch größer als 0.`));
  } else {
    steps.push(step(`Halbiere ${fmt(start)} und halbiere das Ergebnis gleich noch einmal.`, [
      text(`Die Hälfte von ${fmt(start)} ist `, halfGap(half, start), "."),
      text(`Die Hälfte davon ist `, halfGap(quarter, half), "."),
    ],
      `Schreibe ${fmt(start)} als ${place.count} ${place.name}. Was ist die Hälfte, und was die Hälfte davon?`,
      `Die Hälfte von ${fmt(start)} ist ${fmt(half)}, die Hälfte davon ${fmt(quarter)}.; Das geht immer weiter, ohne bei 0 anzukommen.`));
  }
  // Begründung als Auswahl
  const claim = level === 1 ? "0,1" : level === 2 ? "0,01" : fmt(Number(quarter.toPrecision(6)));
  const claimHalf = fmt(Number((level === 1 ? 0.05 : level === 2 ? 0.005 : quarter / 2).toPrecision(6)));
  const right = "Zu jeder positiven Zahl gibt es eine noch kleinere positive Zahl, zum Beispiel ihre Hälfte.";
  const ask = `${kid1} sagt: Die kleinste Zahl größer als 0 ist ${claim}.`;
  void kid2;
  const choiceStep = choiceBal(rng, right, [
    `Die kleinste Zahl größer als 0 ist ${claim}, denn danach kommt gleich die 0.`,
    "Die kleinste Zahl größer als 0 ist die 0 selbst, denn kleiner geht es nicht.",
    "Mit sehr vielen Stellen hinter dem Komma kommt irgendwann die kleinste Zahl.",
    "Es gibt keine Zahlen zwischen 0 und der kleinsten Zahl.",
    "Beim immer weiteren Halbieren kommt irgendwann 0 heraus.",
    "Hinter dem Komma kann man zwar weitere Stellen anfügen, aber irgendwann ist die Zahl so klein, dass man sie nicht mehr schreiben kann.",
  ], (option) => option.startsWith("Die kleinste Zahl größer als 0 ist " + claim)
    ? `Rechne nach. Die Hälfte von ${claim} ist ${claimHalf}. Das ist kleiner und immer noch größer als 0.`
    : option.includes("die 0 selbst") || option.startsWith("Es gibt keine") || option.startsWith("Beim immer")
      ? option.includes("selbst") ? "Die 0 ist nicht größer als 0. Gesucht ist eine Zahl, die größer als 0 ist." : "Zwischen 0 und jeder positiven Zahl liegen weitere Zahlen. Nenne eine."
      : "Auch hinter sehr vielen Stellen kannst du noch eine weitere Stelle anfügen oder halbieren. Es gibt kein Ende.", 4);
  steps.push(step(`${ask} Welche Aussage stimmt?`, [choiceStep],
    `Prüfe ${gen(kid1)} Aussage: Halbiere ${claim}. Ist die Hälfte noch größer als 0?`,
    "Die Hälfte einer positiven Zahl ist wieder positiv und kleiner.; Deshalb gibt es keine kleinste positive Zahl."));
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
