// Klasse 7 · Kapitel 3 · Streifzug „Knobeln und Spielen“ (fakultativ, Förderung): Knobelaufgaben zu rationalen Zahlen.
// Siehe docs/plan-knobeln/KLASSE-7-8.md. Zahlenlücken haben immer die Minus-Taste (sgap). Offene Antworten werden über eine
// Bedingung geprüft (accept, distinct, bei den Aufzugfahrten zusätzlich sum). Begründungen sind hier eine Auswahl
// („Welche Begründung stimmt?“) mit eigener Rückmeldung je falscher Option; freie Begründungstexte kommen später mit der KI-Prüfung.

import type { BlockDef, Content, Inline, Level, NumberGap, Rng, Step } from "../types";
import {
  coin, type Draft, fmt, fmtS, mk, par, pick, r3, randInt, retry, sample, sgap, shuffle, step, table, text,
} from "./util-f7-k3a";
import { block, choiceBal, choiceM } from "./util-f7-knobel";

const ALL: Level[] = [1, 2, 3];

/** Vermutung ohne Wertung: jede Wahl zählt, die Lösung zeigt nur die erste Option */
const guess = (question: string, options: string[], content: Content[] = []): Step => ({
  instruction: `Vermute zuerst. ${question}`,
  content: [...content, { t: "choice", options, answer: [0], free: true }],
  hint: "Hier gibt es kein Falsch. Wähle, was du vermutest.",
  explanation: "Eine Vermutung zählt nie als Fehler.; Gleich prüfst du sie.",
});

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

  // Schritt 3: Bens Zahl ins Päckchen eintragen und den Bruch im Muster selbst ausrechnen
  const m = level === 3 ? 5 : 4; // eine Zeile unter dem Päckchen
  const before = result(level === 3 ? -(m - stepBy) : -(m - 1));
  const jump = before + k * m;
  const ben = { ...step(`Ben behauptet: ${fixedLeft ? `${par(-k)} · ${par(-m)}` : `${par(-m)} · ${par(-k)}`} = ${fmt(-k * m)}. Er schreibt das als nächste Zeile unter das Päckchen. Prüfe, ob das zum Muster passt.`, [
    text("Die Zeile darüber hat das Ergebnis ", sgap(before, { width: 3, mistakes: [mk(-before, wrongWay)] }), "."),
    text("Bis zu Bens Zahl geht es von dort nach unten um ", sgap(jump, { width: 3, mistakes: [mk(k * m - before, "Von deiner Zahl geht es erst bis zur 0 und dann noch weiter nach unten.")] }), "."),
    text("Nach dem Muster muss in Bens Zeile stehen: ", sgap(k * m, { width: 3, mistakes: [mk(-k * m, `Das ist Bens Zahl. Im Päckchen werden die Ergebnisse immer um ${diff} größer.`)] })),
  ], "Lies die letzte Zeile des Päckchens. In welche Richtung gehen die Ergebnisse, und wohin geht Bens Zahl?",
    `In der Zeile darüber steht ${fmt(before)}.; Bis ${fmt(-k * m)} geht es um ${jump} nach unten.; Das Muster geht aber immer um ${diff} nach oben, also gehört ${fmt(k * m)} hin.`),
    hintRetry: "Stell dir die Zahlengerade vor. Wie weit ist es von der letzten Zahl im Päckchen bis zu Bens Zahl?" };

  // Schritt 4: Begründung als Auswahl
  const reasonRight = `Die Ergebnisse werden von Zeile zu Zeile um ${diff} größer, deshalb geht es über die Null hinaus mit positiven Zahlen weiter.`;
  const reason = choiceBal(rng, reasonRight, [
    `Minus und Minus heben sich auf, so wie bei einer doppelten Verneinung, deshalb ist ${par(-a)} · ${par(-b)} positiv.`,
    `Die Ergebnisse werden von Zeile zu Zeile um ${diff} kleiner, deshalb wird das Ergebnis irgendwann positiv.`,
    `Der Faktor ${par(-k)} steht in jeder Zeile gleich da, deshalb wechselt das Vorzeichen der Ergebnisse erst bei ${par(-a)}.`,
    `Minus mal Minus ergibt Plus, das ist eben so.`,
    `Bei einer Multiplikation mit einer negativen Zahl wird das Ergebnis kleiner, deshalb muss es bei zwei negativen Faktoren wieder größer werden und positiv sein.`,
  ], (option) => option.startsWith("Minus und Minus")
    ? "Das ist ein hübsches Bild, aber es erklärt nicht, warum es stimmt. Schau auf das Päckchen: Wie ändern sich die Ergebnisse?"
    : option.startsWith("Minus mal Minus")
      ? "Das ist die Regel, aber noch keine Begründung. Warum gilt sie? Schau auf die Ergebnisse im Päckchen."
      : option.startsWith("Bei einer Multiplikation")
        ? "Schau auf dein Päckchen: Werden die Ergebnisse von Zeile zu Zeile kleiner oder größer?"
        : option.startsWith("Der Faktor")
      ? "Schau in dein Päckchen: Wo wechselt das Vorzeichen der Ergebnisse wirklich? Wie ändern sie sich von Zeile zu Zeile?"
      : "Schau noch einmal hin. Die Ergebnisse werden von oben nach unten größer, nicht kleiner.", 4);

  const first = result(factors[0]);
  return {
    intro: [text(`Dieses Päckchen hat ein Muster. Die ersten beiden Zeilen sind schon ausgerechnet.`)],
    steps: [
      guess(`Was kommt wohl bei ${par(-a)} · ${par(-b)} heraus?`, shuffle(rng, [fmt(prod), fmt(-prod), "0"])),
      { ...step("Setze das Päckchen fort.", [pack],
        `Die ersten Ergebnisse sind ${fmt(result(factors[0]))} und ${fmt(result(factors[1]))}. Wie kommst du von der ersten zur zweiten Zahl?`,
        `Die Ergebnisse beginnen bei ${fmt(first)} und werden von Zeile zu Zeile um ${diff} größer.; Das Päckchen lautet ${factors.map((j) => fmt(result(j))).join(", ")}.`),
        hintRetry: "Um wie viel wird das Ergebnis von Zeile 1 zu Zeile 2 größer? Gilt das auch für Zeile 3?" },
      step(level === 3 ? "Rechne jetzt ohne Päckchen. Die Division ist die Umkehrung der Multiplikation." : "Rechne jetzt ohne Päckchen. Das Muster gilt auch hier.", gaps,
        level === 3
          ? `Bei ${fmt(prod)} : ${par(-a)}: Welches Vorzeichen hat das Ergebnis?`
          : `Beide Zahlen in ${par(-a)} · ${par(-b)} sind negativ. Welches Vorzeichen hat dann das Ergebnis?`,
        explainText),
      ben,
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
  const retryHint = `Wie oft wird der fehlende Stein nach oben mitgezählt, und was kommt von den anderen Steinen zur Spitze ${show(peak)} dazu?`;
  const times = level === 1 ? 2 : 3;
  return {
    intro: [text("Jeder Stein ist die Summe der zwei Steine darunter. In der untersten Reihe fehlt ein Stein. Oben steht die Spitze.")],
    steps: [{ ...step("Finde den fehlenden Stein und ergänze die ganze Mauer.", [wall(rows)],
      `In der untersten Reihe stehen ${knownHint}, oben steht ${show(peak)}. Probiere eine Zahl für die Lücke und rechne nach oben.`,
      `Unten stehen ${known}. Der fehlende Stein ist ${show(hole)}, damit die Spitze ${show(peak)} entsteht.; Von unten nach oben rechnest du so. ${fromBelow}`),
      hintRetry: retryHint },
    { ...step("Geheimnis der Mauer: Du machst den gesuchten Stein um 1 größer. Alle anderen Steine unten bleiben. Um wie viel wird die Spitze größer?",
      [text("Die Spitze wird größer um ", sgap(times, { width: 2, mistakes: [mk(1, "Der Stein zählt nicht nur einmal. Verfolge ihn in deiner Mauer nach oben.")] }), ".")],
      "Ändere den Stein in Gedanken um 1. Welche Steine darüber ändern sich, und um wie viel?",
      `Der Stein steckt ${level === 1 ? "in beiden Steinen der mittleren Reihe" : "in zwei Steinen direkt darüber. In der Spitze zählt er über drei Wege"}.; Deshalb wächst die Spitze um ${times}.`),
      hintRetry: "Rechne die Mauer mit dem um 1 größeren Stein neu und vergleiche die Spitzen." }],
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
  const high = 9;
  // verstecktes Muster: alle Fahrten sind Vielfache von m, also hält der Aufzug nur bei Vielfachen von m
  const { m, rides, solutions } = retry(() => {
    const mm = pick(rng, [2, 3]);
    const pool = Array.from({ length: Math.floor(high / mm) }, (_, i) => mm * (i + 1));
    const set = sample(rng, [...pool, ...pool.map((v) => -v)], mm === 2 ? 5 : 4).sort((p, q) => q - p);
    // beide Richtungen und ein ungerades Vielfaches von m (sonst wäre m zu klein), dann ist jedes Vielfache von m erreichbar
    if (!set.some((r) => r > 0) || !set.some((r) => r < 0) || !set.some((r) => Math.abs(r / mm) % 2 === 1)) return null;
    const found = liftSolutions(set, n);
    // keine Fahrt nur als Beiwerk: jede Fahrt kommt in mindestens einer Lösung vor, und es gibt genug Auswahl
    return found.length >= 2 && set.every((r) => found.some((s) => s.includes(r))) ? { m: mm, rides: set, solutions: found } : null;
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
  // Aufzugschacht von unten nach oben, der Aufzug steht im Erdgeschoss
  const top = high, floorY = (f: number) => 0.5 + (top - f);
  const shaft: Content = {
    t: "figure", width: 10, height: 2 * top + 2,
    items: [
      { k: "polygon", points: [[3, 0.5], [7, 0.5], [7, 2 * top + 1.5], [3, 2 * top + 1.5]], fill: "muted" },
      { k: "polygon", points: [[3.4, floorY(0) + 0.1], [6.6, floorY(0) + 0.1], [6.6, floorY(0) + 0.9], [3.4, floorY(0) + 0.9]], fill: true },
      ...Array.from({ length: 2 * top + 1 }, (_, i) => top - i).flatMap((f) => [
        { k: "segment" as const, from: [3, floorY(f) + 1] as [number, number], to: [7, floorY(f) + 1] as [number, number] },
        { k: "text" as const, at: [1.7, floorY(f) + 0.5] as [number, number], text: fmt(f) },
      ]),
    ],
  };
  const floors = Array.from({ length: 2 * high + 1 }, (_, i) => i - high).filter((f) => f !== 0 && !rides.includes(f));
  const never = pick(rng, floors.filter((f) => f % m !== 0 && Math.abs(f) > 1));
  const reach = sample(rng, floors.filter((f) => f % m === 0), 3);
  const floorName = (f: number) => `Stockwerk ${fmt(f)}`;
  const target = choiceM(rng, floorName(never), reach.map(floorName), (option) =>
    `Zu ${option} kommt der Aufzug. Probiere mehrere Fahrten hintereinander, auch hoch und runter.`, 4);
  const reasonRight = `Alle Fahrten sind durch ${m} teilbar. Darum hält er nur bei Zahlen, die durch ${m} teilbar sind.`;
  const reason = choiceBal(rng, reasonRight, [
    "Dieses Stockwerk steht auf keinem Knopf, deshalb kann der Aufzug dort nicht halten.",
    "Dafür bräuchte man mehr Fahrten, als ein Aufzug nacheinander machen kann.",
    "Nach oben und nach unten fährt der Aufzug nicht genau gleich weit.",
    "Der Aufzug muss nach jeder Fahrt zuerst wieder ins Erdgeschoss zurück.",
  ], (option) => option.startsWith("Dieses")
    ? "Die anderen Stockwerke stehen auch auf keinem Knopf. Kommt der Aufzug trotzdem hin?"
    : option.startsWith("Dafür")
      ? "Du darfst so oft fahren, wie du willst. Würden 100 Fahrten helfen?"
      : option.startsWith("Nach oben")
        ? "Denke an die Stockwerke, bei denen er hält. Was haben alle Fahrten gemeinsam?"
        : "Die Fahrten werden hintereinander gemacht. Schau dir die Zahlen auf den Knöpfen genau an.", 4);
  return {
    intro: [text(`Ein Aufzug startet im Erdgeschoss, das ist Stockwerk 0. Er kann diese Fahrten machen: ${ridesText}. Dabei bedeutet ${fmtS(rides[0])}, dass er ${rides[0]} Stockwerke nach oben fährt, und ${fmtS(rides[rides.length - 1])}, dass er ${-rides[rides.length - 1]} Stockwerke nach unten fährt. Jede Fahrt darf mehrmals vorkommen.`), shaft],
    steps: [{ ...step(
      `Fahre genau ${n} Mal und komme wieder im Erdgeschoss an. Finde zwei verschiedene Lösungen. Die Reihenfolge der Fahrten ist egal.`,
      [text("Lösung 1: ", ...gapsOf("a", pickTwo[0])), text("Lösung 2: ", ...gapsOf("b", pickTwo[1]))],
      `Wähle ${n - 1} Fahrten und rechne ihre Summe. Welche weitere Fahrt macht daraus 0?`,
      `Zum Beispiel ${total(pickTwo[0])} = 0 und ${total(pickTwo[1])} = 0.; Es gibt weitere Lösungen, solange die Summe der Fahrten 0 ergibt.`),
      hintRetry: `Mit jeder Fahrt kommst du auf ein neues Stockwerk. Wie viele Fahrten bleiben noch, und welches Stockwerk musst du von dort aus erreichen?` },
    step("Der Aufzug darf jetzt so oft fahren, wie du willst. Eines dieser Stockwerke erreicht er trotzdem nie. Welches?", [target],
      "Schreibe auf, bei welchen Stockwerken du nach einer und nach zwei Fahrten landest. Fällt dir etwas auf?",
      `Nach jeder Fahrt ändert sich das Stockwerk um ein Vielfaches von ${m}.; Vom Erdgeschoss aus landet man deshalb nie bei ${floorName(never)}.`),
    step("Warum kann er dort nie halten?", [reason], "Sieh dir alle Fahrten an. Welche Eigenschaft haben sie gemeinsam?",
      `Jede Fahrt ist ein Vielfaches von ${m}.; Auch jede Summe solcher Fahrten ist ein Vielfaches von ${m}.`)],
  };
}

// ===========================================================================
// knobel-rat-ungleichung: Die geheime Grenze (aus Testergebnissen auf die Ungleichung schließen)

/** Zahlenstrahl mit den Testergebnissen: grün mit Haken = wahr, rot mit Kreuz = falsch */
function testLine(tests: { x: number; ok: boolean }[]): Content {
  const xs = tests.map((t) => t.x);
  return {
    t: "numberline", line: { start: Math.min(...xs) - 1, end: Math.max(...xs) + 1, step: 1, labelEvery: 1 },
    dots: tests.map((t) => ({ value: t.x, label: t.ok ? "✓" : "✗", color: t.ok ? "accent" as const : "coral" as const })),
  };
}

function ungleichung(level: Level, rng: Rng): Draft {
  // Grenze liegt zwischen g (noch falsch) und g + 1 (schon wahr); beim Faktor a < 0 stimmt die Ungleichung rechts davon.
  const k = pick(rng, [2, 4, 5]);
  const g = level === 3 ? pick(rng, [2, 3, 4]) : retry(() => { const v = randInt(rng, -6, 4); return v === 0 ? null : v; });
  const testXs = [g - 3, g, g + 1, g + 3];
  const tests = testXs.map((x) => ({ x, ok: x > g }));
  const picture = testLine(tests);
  const legend = `✓ heißt: Die Ungleichung stimmt für diese Zahl. ✗ heißt: Sie stimmt nicht.`;
  const signGuess = guess("Die Ungleichung hat ein „<“. Trotzdem stimmt sie nur für die großen Zahlen. Kann das sein?", ["Nein, da hat sich jemand vertan", "Ja, das kann sein"]);
  const why = choiceBal(rng, "Vor x steht eine negative Zahl. Je größer x ist, desto kleiner wird das Produkt.", [
    "Das „<“ bedeutet bei allen Ungleichungen, dass die größeren Zahlen die Lösungen sind.",
    "Vor x steht eine negative Zahl. Deshalb dürfen für x nur negative Zahlen eingesetzt werden.",
    "Je größer x ist, desto größer wird das Produkt. Deshalb bleibt es unter der rechten Seite.",
  ], (option) => option.startsWith("Das „<“")
    ? "Denke an x < 5. Stimmt das für große oder für kleine Zahlen?"
    : option.startsWith("Vor x")
      ? "Für x darf man jede Zahl einsetzen. Schau, wo deine Haken liegen."
      : "Setze zwei verschieden große Zahlen in die linke Seite ein und vergleiche die Ergebnisse.", 4);

  if (level === 3) {
    // a · x < C mit unbekanntem negativem a: a liegt in [C/g, C/(g+1))
    const C = -pick(rng, [2, 3, 4].map((m) => m * g * (g + 1)));
    const lo = C / g, hi = C / (g + 1); // lo <= a < hi
    const all = Array.from({ length: 80 }, (_, i) => -80 + i).filter((v) => v >= lo - 1e-9 && v < hi - 1e-9);
    const [e1, e2] = sample(rng, all, 2);
    // möglichst ein a, bei dem die Grenze mit zwei Nachkommastellen aufgeht; sonst wird gerundet
    const inner = all.filter((v) => Math.abs(v - lo) > 1e-9);
    const clean = (v: number) => Math.abs((C / v) * 100 - Math.round((C / v) * 100)) < 1e-9;
    const shown = pick(rng, inner.some(clean) ? inner.filter(clean) : inner);
    const exact = clean(shown);
    const limit = Math.round((C / shown) * 100) / 100;
    const eq = exact ? "=" : "≈";
    const field = (x: number) => sgap(x, { width: 4, decimal: true, distinct: "a", accept: `x >= ${r3(lo)} and x < ${r3(hi)}`,
      acceptMessage: `Setze deine Zahl für a ein und prüfe bei x = ${g} und bei x = ${g + 1}. Passt beides zum Strahl?` });
    return {
      intro: [text(`Die geheime Ungleichung heißt a · x < ${fmt(C)}. Die Zahl a ist verdeckt. Jemand hat vier Zahlen für x getestet.`), picture, text(legend)],
      steps: [
        signGuess,
        { ...step("Welche Zahlen kann a sein? Nenne zwei verschiedene.", [text("a = ", field(e1), "   a = ", field(e2))],
          `Bei x = ${g + 1} stimmt die Ungleichung, bei x = ${g} nicht. Probiere eine Zahl für a und prüfe beides.`,
          `Bei x = ${g} muss a · ${g} mindestens ${fmt(C)} sein, bei x = ${g + 1} muss a · ${g + 1} kleiner als ${fmt(C)} sein.; Zum Beispiel passt a = ${fmt(e1)}.; Alle Zahlen ab ${fmt(r3(lo))} und unter ${fmt(r3(hi))} passen.`),
          hintRetry: `Teste a = ${fmt(-1)} bei x = ${g + 1}. Stimmt die Ungleichung dann so, wie es der Strahl zeigt? Wie musst du a verändern?` },
        { ...step(`Jetzt wird a aufgedeckt: a = ${fmt(shown)}. Wo genau liegt die Grenze?${exact ? "" : " Runde auf zwei Stellen nach dem Komma."}`, [text(`Grenze: x ${eq} `, sgap(limit, { width: 5, decimal: true, tolerance: 0.005 }))],
          "An der Grenze sind beide Seiten gleich groß.",
          `An der Grenze ist ${par(shown)} · x = ${fmt(C)}.; x = ${fmt(C)} : ${par(shown)} ${eq} ${fmt(limit)}.`),
          hintRetry: `Löse ${par(shown)} · x = ${fmt(C)} nach x auf.` },
        step("Warum stimmt die Ungleichung gerade bei den großen Zahlen?", [why], "Was passiert mit a · x, wenn x größer wird?",
          "Ein negativer Faktor dreht die Reihenfolge um.; Je größer x, desto kleiner a · x, also wird die Ungleichung irgendwann wahr."),
      ],
    };
  }

  // Stufe 1: (−k) · x < c, Stufe 2: (−k) · x + b < c; c liegt in (b − k(g+1), b − kg]
  const b = level === 1 ? 0 : randInt(rng, 2, 9) * (coin(rng) ? -1 : 1);
  const lo = b - k * (g + 1), hi = b - k * g;
  const lhs = b === 0 ? `${par(-k)} · x` : `${par(-k)} · x ${b > 0 ? "+" : "−"} ${Math.abs(b)}`;
  const all = Array.from({ length: k }, (_, i) => hi - i);
  const [e1, e2] = sample(rng, all, 2);
  const c = pick(rng, all.filter((v) => v !== hi));
  const boundary = (b - c) / k;
  const field = (x: number) => sgap(x, { width: 4, decimal: true, distinct: "c", accept: `x > ${lo} and x <= ${hi}`,
    acceptMessage: `Setze deine Zahl für c ein und prüfe bei x = ${fmt(g)} und bei x = ${fmt(g + 1)}. Passt beides zum Strahl?` });
  return {
    intro: [text(`Die geheime Ungleichung heißt ${lhs} < c. Die Zahl c ist verdeckt. Jemand hat vier Zahlen für x getestet.`), picture, text(legend)],
    steps: [
      signGuess,
      { ...step("Welche Zahlen kann c sein? Nenne zwei verschiedene.", [text("c = ", field(e1), "   c = ", field(e2))],
        `Rechne die linke Seite für x = ${fmt(g)} und für x = ${fmt(g + 1)} aus. Wo muss c liegen?`,
        `Bei x = ${fmt(g)} ist die linke Seite ${fmt(hi)}, dort darf sie nicht kleiner als c sein.; Bei x = ${fmt(g + 1)} ist sie ${fmt(lo)}, dort muss sie kleiner als c sein.; Also passt jedes c über ${fmt(lo)} bis ${fmt(hi)}, zum Beispiel ${fmt(e1)}.`),
        hintRetry: `Die linke Seite ist bei x = ${fmt(g + 1)} genau ${fmt(lo)}. c muss größer sein. Wie groß darf c höchstens sein?` },
      { ...step(`Jetzt wird c aufgedeckt: c = ${fmt(c)}. Wo genau liegt die Grenze?`, [text("Grenze: x = ", sgap(boundary, { width: 5, decimal: true, mistakes: [mk(-boundary, "Prüfe das Vorzeichen. Du teilst durch eine negative Zahl.")] }))],
        "An der Grenze sind beide Seiten gleich groß.",
        `An der Grenze ist ${lhs} = ${fmt(c)}.; ${b === 0 ? `x = ${fmt(c)} : ${par(-k)} = ${fmt(boundary)}` : `${par(-k)} · x = ${fmt(c - b)}, also x = ${fmt(boundary)}`}.`),
        hintRetry: b === 0 ? `Löse ${lhs} = ${fmt(c)} nach x auf.` : `Bringe zuerst ${fmt(Math.abs(b))} auf die andere Seite, teile dann durch ${par(-k)}.` },
      step("Warum stimmt die Ungleichung gerade bei den großen Zahlen?", [why], "Was passiert mit der linken Seite, wenn x größer wird?",
        "Ein negativer Faktor dreht die Reihenfolge um.; Je größer x, desto kleiner die linke Seite, also wird die Ungleichung irgendwann wahr."),
    ],
  };
}

// ===========================================================================
// knobel-rat-kleinste: Duell um die kleinste Zahl (Stufe 1 zwei Runden, ab Stufe 2 eine Runde „dazwischen“, Stufe 3 Strategie mit z)

function kleinste(level: Level, rng: Rng): Draft {
  // Angebote des Computers, jedes kleiner als das vorige
  const rounds = pick(rng, level === 1
    ? [[0.1, 0.01], [0.2, 0.03], [0.5, 0.02]]
    : level === 2
      ? [[0.01], [0.03], [0.02], [0.005]]
      : [[0.001], [0.0004], [0.0002], [0.0001]]);
  const says = ["Meine Zahl ist die kleinste über 0.", "Na gut. Aber diese hier ist wirklich die kleinste."];
  const clean = (v: number) => Number(v.toPrecision(6));
  const round = (i: number): Step => {
    const c = rounds[i];
    const answer = clean(c / 2);
    const gap = sgap(answer, {
      width: 8, decimal: true, accept: `x > 0 and x < ${c}`,
      acceptMessage: `Gesucht ist eine Zahl, die größer als 0 und kleiner als ${fmt(c)} ist.`,
      mistakes: [mk(0, "0 ist nicht größer als 0. Der Computer lässt das nicht gelten."), mk(c, "Das ist seine eigene Zahl. Deine muss kleiner sein.")],
    });
    const line: Content = { t: "numberline", line: { start: 0, end: clean(c * 2), step: clean(c / 5), labelEvery: c }, marks: [{ value: c, label: "Computer" }] };
    return { ...step(`Runde ${i + 1}. Der Computer sagt: „${says[i]}“ Seine Zahl ist ${fmt(c)}. Unterbiete ihn.`,
      [...(i === 0 ? [line] : []), text("Deine Zahl: ", gap)],
      "Zwischen 0 und seiner Zahl ist noch Platz. Eine weitere Stelle hinter dem Komma hilft.",
      `Zum Beispiel ${fmt(answer)}, die Hälfte von ${fmt(c)}.; Sie ist kleiner als seine Zahl und immer noch größer als 0.`),
      hintRetry: `Halbiere ${fmt(c)}. Ist das Ergebnis noch größer als 0?` };
  };
  // Neue Wendung ab Stufe 2: eine Zahl zwischen zwei dicht beieinander liegenden Zahlen
  const between = (): Step => {
    const [a, width] = level === 2 ? [pick(rng, [0.3, 0.7, 0.49, 0.99]), 0.01] : [pick(rng, [0.25, 0.409, 0.999, 0.6]), 0.001];
    const b = clean(a + width), middle = clean(a + width / 2);
    return { ...step(`Neue Wendung. Der Computer sagt: „Zwischen ${fmt(a)} und ${fmt(b)} passt keine Zahl mehr.“ Beweise das Gegenteil.`,
      [text("Deine Zahl: ", sgap(middle, {
        width: 8, decimal: true, accept: `x > ${a} and x < ${b}`,
        acceptMessage: `Gesucht ist eine Zahl, die größer als ${fmt(a)} und kleiner als ${fmt(b)} ist.`,
        mistakes: [mk(a, "Das ist die untere Zahl selbst. Deine muss größer sein."), mk(b, "Das ist die obere Zahl selbst. Deine muss kleiner sein.")],
      }))],
      "Schreibe beide Zahlen mit einer Nachkommastelle mehr.",
      `Zum Beispiel ${fmt(middle)}.; Sie liegt zwischen ${fmt(a)} und ${fmt(b)}.; So findet man zwischen zwei Zahlen immer noch eine.`),
      hintRetry: `Hänge an ${fmt(a)} eine weitere Ziffer an. Bleibt die Zahl unter ${fmt(b)}?` };
  };

  const choose = (right: string[], wrong: Record<string, string>): Content => {
    const good = sample(rng, right, 2);
    const options = shuffle(rng, [...good, ...sample(rng, Object.keys(wrong), 3)]);
    return {
      t: "choice", options, multiple: true, answer: good.map((r) => options.indexOf(r)).sort((p, q) => p - q),
      mistakes: options.map((option, index) => ({ option: index, message: wrong[option] ?? "Diese Strategie gewinnt auch. Prüfe sie mit einer winzigen Zahl." })),
    };
  };
  const strategy = level < 3
    ? step("Welche Strategien gewinnen immer, egal welche Zahl er nennt? Wähle alle aus.", [choose(
      ["seine Zahl halbieren", "seine Zahl durch 10 teilen", "seine Zahl durch 3 teilen", "die Hälfte von seiner Hälfte nehmen"], {
        "von seiner Zahl 0,001 abziehen": "Was passiert, wenn seine Zahl schon kleiner als 0,001 ist?",
        "hinten an seine Zahl eine 1 anhängen": "Probiere es mit 0,1. Ist 0,11 kleiner oder größer?",
        "immer 0,000001 nennen": "Was, wenn der Computer selbst eine noch kleinere Zahl nennt?",
        "seine Zahl mal (−1) nehmen": "Ist das Ergebnis noch größer als 0?",
      })],
      "Eine gute Strategie muss auch bei einer winzigen Zahl wie 0,0000001 klappen.",
      "Teilen durch eine Zahl größer als 1 gibt immer eine kleinere Zahl, die noch positiv ist.; Deshalb gibt es keine kleinste Zahl größer als 0.")
    : step("Seine Zahl heißt z. Du weißt nur: z ist größer als 0. Welche Antworten schlagen ihn immer? Wähle alle aus.", [choose(
      ["z : 2", "z : 10", "z · 0,9", "z : 1000"], {
        "z − 0,001": "Was passiert, wenn z selbst 0,0005 ist?",
        "z · z": "Probiere z = 2. Ist 2 · 2 kleiner als 2?",
        "z · 1,1": "Probiere z = 10. Ist das Ergebnis kleiner als z?",
        "z : 0,5": "Probiere z = 1. Wie groß ist 1 : 0,5?",
        "z · (−1)": "Ist das Ergebnis noch größer als 0?",
      })],
      "Setze für z eine sehr kleine und eine große Zahl ein. Ist das Ergebnis beide Male kleiner als z und größer als 0?",
      "Geteilt durch eine Zahl größer als 1 oder mal eine Zahl zwischen 0 und 1 wird z kleiner und bleibt positiv.; Deshalb gibt es keine kleinste Zahl größer als 0.");

  return {
    intro: [text("Duell gegen den Computer. Er nennt eine Zahl größer als 0 und behauptet, es sei die kleinste. Du gewinnst, wenn du eine kleinere Zahl findest, die noch größer als 0 ist.")],
    steps: [
      guess("Wer gewinnt am Ende, wenn ihr immer weiterspielt?", ["der Computer, irgendwann geht nichts Kleineres mehr", "ich, wenn ich es richtig anstelle"]),
      round(0), level === 1 ? round(1) : between(),
      strategy,
    ],
  };
}

// ===========================================================================

export const f7KnobelnBlocks: BlockDef[] = [
  block("knobel-rat-muster", ALL, muster),
  block("knobel-rat-mauer", ALL, mauer),
  block("knobel-rat-aufzug", ALL, aufzug),
  block("knobel-rat-ungleichung", ALL, ungleichung),
  block("knobel-rat-kleinste", ALL, kleinste),
];
