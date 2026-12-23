// Klasse 10 · Kapitel 2 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Potenzen.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Zahlenlücken (auch mit Bedingung accept für Schätzungen) und Auswahl mit Rückmeldung.

import type { BlockDef, Level, NumberGap, Rng } from "../types";
import { supText } from "./util-k10-k2";
import { block, type Draft, fmt, line, mr, num, pick, pickOne, randInt, retry, rgap, S, sample, text, tab, was, wl } from "./util-knobel-k10";
import { NAMES } from "./util-k10-k3";

const modPow = (b: number, e: number, m: number): number => { let r = 1; for (let i = 0; i < e; i++) r = (r * b) % m; return r; };
const endDigit = (a: number, n: number) => modPow(a, n, 10);
/** Hochzahl als Exponent mit Klammern in TeX */
const pw = (a: number | string, e: number | string) => `$${a}^{${e}}$`;
/** Potenz als Text mit hochgestellter Zahl */
const sp = (a: number, e: number) => `${a}${supText(e)}`;
const dig = (answer: number, mistakes: ReturnType<typeof mr>[] = []): NumberGap => num(answer, { width: 2, signed: false, decimal: false, mistakes });

// ===========================================================================
// knobel-pot-endziffer: Mit welcher Ziffer endet die Riesenzahl?

function endziffer(level: Level, rng: Rng): Draft {
  if (level === 3) {
    // 2^k mit k = Vielfaches von 10: Stellenzahl über 2^10 ≈ 10^3 und Endziffer
    const k = pick(rng, Array.from({ length: 29 }, (_, i) => 20 + 10 * i));
    const m = (3 * k) / 10;
    return {
      steps: [
        S(`Es gilt 2¹⁰ = 1 024, das ist ungefähr 1 000. Mit welcher Zehnerpotenz kannst du ${sp(2, k)} abschätzen?`,
          [text(`Schätze mit 2¹⁰ = 1 024 ≈ 1 000.`), line(`${sp(2, k)} ist ungefähr 10 hoch `, num(m, { width: 3, signed: false, decimal: false, mistakes: [mr(k / 10, "Das ist nur die Zahl der Zehnerblöcke. Jeder Block 2¹⁰ ist etwa 10³.", 0)] }))],
          `Wie viele Faktoren 2¹⁰ stecken in ${sp(2, k)}?`, "Wie viele Faktoren 10 stecken in einem Block 2¹⁰?",
          [wl("Blöcke zählen", `${sp(2, k)} besteht aus ${k / 10} Blöcken 2¹⁰, jeder ist etwa 10³. Nach dem Potenzgesetz ergibt das 10 hoch ${k / 10} · 3 = 10 hoch ${m}.`, undefined, [`${k / 10} · 3 = ${m}`])]),
        S(`Wie viele Stellen hat ${sp(2, k)}?`, [text(`Du weißt jetzt: ${sp(2, k)} ist ungefähr 10 hoch ${m}.`),
          line("Anzahl der Stellen: ", num(m + 1, { width: 3, signed: false, decimal: false, mistakes: [mr(m, `Die Zehnerpotenz 10 hoch ${m} hat eine Stelle mehr als der Exponent: die führende 1.`, 0)] }))],
          "Wie viele Stellen hat 10 hoch 2, 10 hoch 3, 10 hoch 4? Welche Regel erkennst du?", "Die Zahl 100 hat drei Stellen, die 1 000 hat vier. Wie viele Stellen hat dann 10 hoch m?",
          [wl("Stellenzahl", `10 hoch ${m} ist eine 1 mit ${m} Nullen, also ${m + 1} Stellen. Weil 2¹⁰ nur wenig größer als 1 000 ist, bleibt die Zahl trotzdem unter 10 hoch ${m + 1}.`)]),
        S(`Mit welcher Ziffer endet ${sp(2, k)}?`, [was(text("Die Endziffern der Potenzen von 2 wiederholen sich in einem festen Takt. Schreibe dir die ersten Potenzen auf."), text("Die Endziffern der Potenzen von 2 wiederholen sich: 2, 4, 8, 6, 2, 4, 8, 6, …")),
          line(`Endziffer von ${sp(2, k)}: `, dig(endDigit(2, k), [mr(endDigit(2, k + 1), "Zähle die Position im Vierertakt noch einmal: Der Rest von k geteilt durch 4 zeigt sie.", 0)]))],
          "Wie hängt die Endziffer von 2 hoch k vom Rest von k beim Teilen durch 4 ab?", "Zur wievielten Ziffer im Takt gehört dein Rest?",
          [wl("Vierertakt", `Der Takt ist 2, 4, 8, 6. ${k} : 4 hat den Rest ${k % 4}. Rest 0 zeigt auf die letzte Ziffer 6, Rest 2 auf die zweite Ziffer 4.`, undefined, [`${k} : 4 = ${Math.floor(k / 4)} Rest ${k % 4}`])]),
      ],
    };
  }
  const bases = level === 1 ? [2, 3, 7, 8] : [2, 3, 4, 7, 8, 9];
  const a = pick(rng, bases);
  const cycle: number[] = [];
  for (let i = 1; i <= 4; i++) cycle.push(endDigit(a, i));
  const len = a === 4 || a === 9 ? 2 : 4;
  const n = retry(() => { const v = randInt(rng, 30, 2100); return level === 1 && v % 4 === 0 ? null : v; });
  const rest = n % len;
  const pos = rest === 0 ? len : rest;
  const expected = endDigit(a, n);
  const takt = (cnt: number) => Array.from({ length: cnt }, (_, i) => endDigit(a, i + 1)).join(", ");
  const rows = Array.from({ length: level === 1 ? 4 : 5 }, (_, i) => [pw(a, i + 1), [dig(endDigit(a, i + 1))]] as [string, [NumberGap]]);
  const tableStep = S(`Schreibe die Endziffern der ersten Potenzen von ${a} auf.`,
    [tab(["Potenz", "Endziffer"], rows.map(([p, g]) => [p, g]))],
    "Wie bekommst du die nächste Potenz aus der vorigen? Welche Ziffer brauchst du dafür?", "Was genügt, um die Endziffer der nächsten Potenz zu bestimmen?",
    [wl("Endziffern", "Von einer Potenz zur nächsten ändert sich die Endziffer nur durch Mal-Nehmen der letzten Ziffer.", undefined, [`Endziffern: ${takt(rows.length)}`])]);
  const final = S(`Mit welcher Ziffer endet ${sp(a, n)}?`,
    [was(text("Die Endziffern wiederholen sich in einem festen Takt. Nutze deine Ergebnisse aus den Schritten davor."), text(`Die Endziffern wiederholen sich in einem festen Takt. Bei den Potenzen von ${a} sind es: ${takt(len)}, dann beginnt der Takt von vorn.`)),
      line(`Endziffer von ${sp(a, n)}: `, dig(expected, [mr(endDigit(a, n + 1), "Prüfe den Rest von " + fmt(n) + " geteilt durch " + len + ": Er sagt, die wievielte Ziffer im Takt gemeint ist.", level === 1 ? 0 : 1), mr(endDigit(a, n - 1), "Prüfe den Rest von " + fmt(n) + " geteilt durch " + len + ".", level === 1 ? 0 : 1)]))],
    "Welche Zahl entscheidet über die Stelle im Takt, wenn die Hochzahl riesig ist?", "Zu welcher Stelle im Takt gehört dein Rest?",
    [wl("Rest bestimmen", `Der Takt hat die Länge ${len}. ${fmt(n)} : ${len} hat den Rest ${rest}.`, undefined, [`${fmt(n)} : ${len} = ${Math.floor(n / len)} Rest ${rest}`]),
      wl("Ziffer ablesen", `Der Rest ${rest} zeigt auf Position ${pos} im Takt. Das ist die Ziffer ${expected}.`)]);
  if (level === 1) return { steps: [tableStep, final] };
  const cycleStep = S(`Nach wie vielen Potenzen wiederholen sich die Endziffern von ${a}?`,
    [was(text("Schau auf die Endziffern in deiner Tabelle."), text(`Die Endziffern von ${pw(a, 1)}, ${pw(a, 2)}, ${pw(a, 3)}, … sind ${takt(5)}, …`)), line("Die Folge wiederholt sich alle ", num(len, { width: 2, signed: false, decimal: false, mistakes: [mr(len === 4 ? 2 : 4, "Zähle, bis die erste Ziffer wieder auftaucht und ab dort alles gleich bleibt.", 0)] }), " Potenzen")],
    "Suche, wann zum ersten Mal wieder die Endziffer der ersten Potenz auftritt.", "Schreibe die Endziffern nebeneinander. Wo beginnt dasselbe Muster von neuem?",
    [wl("Takt erkennen", `Die Endziffern ${takt(5)} zeigen: nach ${len} Potenzen beginnt es von vorn.`)]);
  return { steps: [tableStep, cycleStep, final] };
}

// ===========================================================================
// knobel-pot-falten: Papier bis zum Mond

const GOALS: { name: string; m: number; text: string; ask: string; old?: { name: string; ask: string } }[][] = [
  [
    { name: "der Eiffelturm", m: 330, text: "ist 330 m hoch", ask: "höher ist als der Eiffelturm" },
    { name: "der Berliner Fernsehturm", m: 368, text: "ist 368 m hoch", ask: "höher ist als der Berliner Fernsehturm" },
    { name: "der Burj Khalifa", m: 828, text: "ist 828 m hoch", ask: "höher ist als der Burj Khalifa", old: { name: "das Burj Khalifa", ask: "höher ist als das Burj Khalifa" } },
    { name: "die Zugspitze", m: 2962, text: "ist 2 962 m hoch", ask: "höher ist als die Zugspitze" },
  ],
  [
    { name: "der Mont Blanc", m: 4806, text: "ist 4 806 m hoch", ask: "höher ist als der Mont Blanc" },
    { name: "der Mount Everest", m: 8849, text: "ist 8 849 m hoch", ask: "höher ist als der Mount Everest" },
    { name: "ein Flugzeug auf Reiseflughöhe", m: 11000, text: "fliegt in 11 000 m Höhe", ask: "höher ist als ein Flugzeug auf Reiseflughöhe" },
    { name: "der Weg von Berlin nach München", m: 585000, text: "ist 585 km lang", ask: "so lang ist wie der Weg von Berlin nach München" },
  ],
  [
    { name: "der Mond", m: 384400000, text: "ist 384 400 km entfernt", ask: "bis zum Mond reicht" },
    { name: "die Internationale Raumstation", m: 400000, text: "fliegt 400 km hoch", ask: "bis zur Raumstation reicht" },
    { name: "der Erdumfang", m: 40000000, text: "ist 40 000 km lang", ask: "so lang ist wie der Erdumfang" },
    { name: "die Sonne", m: 150000000000, text: "ist 150 Millionen km entfernt", ask: "bis zur Sonne reicht" },
  ],
];

function falten(level: Level, rng: Rng): Draft {
  const d0 = pick(rng, [0.05, 0.08, 0.1, 0.12, 0.15, 0.2]); // Dicke in mm
  const goal = pick(rng, GOALS[level - 1]);
  const foldsFor = (target: number, d: number) => { let n = 0; while (d * 2 ** n / 1000 <= target) n++; return n; };
  const n = foldsFor(goal.m, d0);
  const wording = `Ein Blatt Papier ist ${fmt(d0)} mm dick. Du faltest es immer wieder in der Mitte, jede Faltung verdoppelt die Dicke. (Das geht in Wirklichkeit nur etwa siebenmal, hier denken wir es uns.)`;
  const stepA = level < 3
    ? S("Berechne die Dicke nach 10 und nach 20 Faltungen.", [text(wording), tab(["Faltungen", "Dicke"], [
      ["10", [num(d0 * 1024, { unit: "mm", width: 5, mistakes: [mr(d0 * 10, "So viel kommt bei zehn gleichen Schritten von " + fmt(d0) + " mm heraus. Hier verdoppelt sich die Dicke bei jeder Faltung.", 0), mr(d0 * 20, "Die Dicke wird bei jeder Faltung verdoppelt, nicht um " + fmt(d0) + " mm größer.", 0)] })]],
      ["20", [rgap(d0 * 2 ** 20 / 1000, 1, [mr(d0 * 2 ** 20, "Rechne das Ergebnis von Millimetern in Meter um.", 1)], { unit: "m" })]],
    ])],
      "Wie verändert sich die Dicke bei jeder Faltung? Was bedeutet das nach zehn Faltungen?", "Wie hängt 2²⁰ mit 2¹⁰ zusammen? Rechne danach von Millimetern in Meter um.",
      [wl("Verdoppeln", `Nach n Faltungen ist die Dicke ${fmt(d0)} mm · 2ⁿ.`, undefined, [`${fmt(d0)} mm · 1 024 = ${fmt(d0 * 1024)} mm`]),
        wl("Meter", "1 m sind 1 000 mm.", undefined, [`${fmt(d0)} mm · 1 048 576 : 1 000 ≈ ${fmt(Math.round(d0 * 2 ** 20 / 100) / 10)} m`])])
    : S("Berechne die Dicke nach 30 Faltungen in Kilometern.", [text(wording), line("Dicke nach 30 Faltungen: ", rgap(d0 * 2 ** 30 / 1e6, 1, [mr(d0 * 2 ** 30 / 1000, "Das ist in Metern. Rechne in Kilometer um.", 0)], { unit: "km" }))],
      "Wie hängt 2³⁰ mit 2¹⁰ zusammen, und welche Größenordnung hat das?", "In welcher Einheit ist das Ergebnis gefragt, und wie rechnest du dorthin um?",
      [wl("Rechnen", `2³⁰ = 1 073 741 824. Dicke = ${fmt(d0)} mm · 1 073 741 824 : 1 000 000 in km.`, undefined, [`≈ ${fmt(Math.round(d0 * 2 ** 30 / 1e5) / 10)} km`])]);
  const sentence = (name: string) => text(`${name[0].toUpperCase() + name.slice(1)} ${goal.text}.`);
  const goalText = goal.old ? was(sentence(goal.name), sentence(goal.old.name)) : sentence(goal.name);
  const stepB = S(`Wie viele Faltungen sind mindestens nötig, bis das Papier ${goal.ask}?`,
    [text(wording), goalText, line("Mindestens ", num(n, { width: 2, signed: false, decimal: false, mistakes: [mr(n - 1, "Mit so vielen Faltungen reicht die Dicke noch nicht. Rechne die Dicke für deine Zahl nach.", 0), mr(n + 1, "Eine Faltung weniger reicht schon.", 0)] }), " Faltungen")],
    "In welcher Einheit vergleichst du Dicke und Ziel? Wann wird die Dicke größer als das Ziel?",
    "Mit jeder zehnten Faltung wird das Papier etwa 1 000-mal so dick, denn 2¹⁰ = 1 024.",
    [wl("Probieren", `Die Dicke ist ${fmt(d0)} mm · 2ⁿ. Das Ziel in Millimeter ist ${fmt(goal.m * 1000)} mm.`, undefined, [`n = ${n - 1}: ${fmt(d0 * 2 ** (n - 1))} mm, zu wenig`, `n = ${n}: ${fmt(d0 * 2 ** n)} mm, genug`])]);
  const stepC = S(`Das Papier ist doppelt so dick, also ${fmt(2 * d0)} mm. Wie viele Faltungen braucht man jetzt?`,
    [goalText, line("Mindestens ", num(n - 1, { width: 2, signed: false, decimal: false, mistakes: [mr(n, "Das Papier startet jetzt schon mit der doppelten Dicke. Wie viele Faltungen spart das?", 0)] }), " Faltungen")],
    `Wie dick ist das Papier mit ${fmt(d0)} mm nach einer Faltung?`, "Was ändert sich, wenn man mit der doppelten Dicke startet?",
    [wl("Eine Faltung weniger", `Doppelte Dicke ist dasselbe wie eine Faltung mehr. Es genügen ${n - 1} Faltungen.`)]);
  const askB = goal.old ? { ...stepB, keyInstruction: `Wie viele Faltungen sind mindestens nötig, bis das Papier ${goal.old.ask}?` } : stepB;
  return { steps: level === 1 ? [stepA, askB] : [stepA, askB, stepC] };
}

// ===========================================================================
// knobel-pot-turm: Potenzturm

function turm(level: Level, rng: Rng): Draft {
  const limit = level === 1 ? 1e8 : 2.2e9;
  const [a, b, c] = retry(() => {
    const a = pick(rng, [2, 3, 4, 5]);
    const b = pick(rng, [2, 3, 4, 5]);
    const c = pick(rng, level === 1 ? [2, 3] : [2, 3, 4]);
    if (b ** c === b * c || b ** c > 36) return null;
    const t = a ** (b ** c);
    if (t > limit || t < 200) return null;
    if (level === 1 && b ** c > 25) return null;
    return [a, b, c] as [number, number, number];
  });
  const [kidA, kidB] = sample(rng, NAMES, 2);
  const top = b ** c, prod = b * c;
  const tower = a ** top, flat = (a ** b) ** c;
  const towerTex = `${a}^{${b}^{${c}}}`, flatTex = `(${a}^{${b}})^{${c}}`;
  const topGap = num(top, { width: 3, signed: false, decimal: false, mistakes: [mr(prod, `Ohne Klammer ist die ganze obere Potenz die Hochzahl von ${a}. $${b}^{${c}}$ heißt: ${b} wird ${c}-mal als Faktor genommen, nicht ${b} mal ${c}.`, 0)] });
  const prodGap = num(prod, { width: 3, signed: false, decimal: false, mistakes: [mr(top, `Hier steht eine Klammer, nicht ein Turm. Wie viele Faktoren ${a} stehen insgesamt in der ausgeschriebenen Klammer?`, 0), mr(b + c, "Schreibe die Klammer aus: Wie viele Faktoren der Basis stehen insgesamt da?", 0)] });
  const exps = S("Berechne die beiden Exponenten.", [
    was(text(`${kidA} schreibt $${towerTex}$ und ${kidB} schreibt $${flatTex}$.`), text(`${kidA} schreibt $${towerTex}$ und ${kidB} schreibt $${flatTex}$. Beim ersten Turm rechnest du zuerst oben, beim zweiten zuerst in der Klammer.`)),
    was(line(`Den ersten Turm $${towerTex}$ kannst du als eine einzige Potenz von ${a} schreiben: ${a} hoch `, topGap), line(`Beim ersten Turm steht oben als Exponent `, topGap, `, nämlich $${b}^{${c}}$.`)),
    was(line(`Auch den zweiten Turm $${flatTex}$ kannst du als eine einzige Potenz von ${a} schreiben: ${a} hoch `, prodGap), line(`Den zweiten Turm $${flatTex}$ kannst du als eine einzige Potenz von ${a} schreiben: ${a} hoch `, prodGap))],
    `Was ist beim ersten Turm die ganze Hochzahl von ${a}? Wie viele Faktoren ${a} stehen insgesamt in der Klammer des zweiten Turms?`, "Wie oft kommt die Basis in jeder Klammer vor, und wie oft wird die Klammer als Faktor geschrieben?",
    [wl("Erster Turm", `Von oben nach unten: ${sp(b, c)} = ${top}. Der Turm ist also ${a} hoch ${top}.`), wl("Zweiter Turm", `Die Klammer wird zuerst ausgewertet, das Potenzgesetz macht daraus ${a} hoch ${b} · ${c} = ${a} hoch ${prod}.`)]);
  const vals = S("Berechne beide Werte.", [text(`Du hast: $${towerTex} = ${a}^{${top}}$ und $${flatTex} = ${a}^{${prod}}$.`),
    line(`$${a}^{${top}} = $`, num(tower, { width: 11, signed: false, decimal: false, mistakes: [mr(flat, "Das ist der Wert der anderen Potenz.", 0)] })),
    line(`$${a}^{${prod}} = $`, num(flat, { width: 5, signed: false, decimal: false, mistakes: [mr(tower, "Das ist der Wert der anderen Potenz.", 0)] }))],
    "Wie berechnest du eine Potenz mit großer Hochzahl? Ein Taschenrechner darf helfen.", "Wie oft kommt die Basis als Faktor vor?",
    [wl("Ausrechnen", `${sp(a, top)} = ${fmt(tower)} und ${sp(a, prod)} = ${fmt(flat)}.`)]);
  const bigger = tower > flat ? "turm" : "flat";
  const compare = S("Welcher Wert ist größer?", [pickOne(rng, bigger === "turm" ? "Der Turm ohne Klammer ist größer." : "Die Version mit Klammer ist größer.", [
    [bigger === "turm" ? "Die Version mit Klammer ist größer." : "Der Turm ohne Klammer ist größer.", "Vergleiche die beiden Hochzahlen und die beiden Werte aus dem letzten Schritt."],
    ["Beide sind gleich groß.", "Die Werte sind nicht gleich. Schau noch einmal auf die Ergebnisse."],
    ["Das lässt sich ohne Rechner nicht entscheiden.", "Es geht auch ohne Rechner: Bei gleicher Basis entscheidet die größere Hochzahl."],
  ], 1)], "Beide haben dieselbe Basis. Welche Hochzahl ist größer?", "Bei gleicher Basis ist die Potenz mit der größeren Hochzahl größer.",
  [wl("Vergleichen", `Bei Basis ${a} entscheidet die Hochzahl: ${top} und ${prod}.`)]);
  const factor = S("Um welchen Faktor ist der Turm ohne Klammer größer als die Version mit Klammer?", [text(`$${towerTex}$ geteilt durch $${flatTex}$.`),
    line("Faktor ", num(a ** (top - prod), { width: 8, signed: false, decimal: false, mistakes: [mr(top - prod, "Das ist der Unterschied der Hochzahlen, noch nicht der Faktor.", 0)] }))],
    "Welches Potenzgesetz gilt für das Teilen von Potenzen mit gleicher Basis?", "Was passiert mit den beiden Hochzahlen, wenn du Potenzen mit gleicher Basis teilst?",
    [wl("Potenzgesetz", `${sp(a, top)} : ${sp(a, prod)} = ${sp(a, top - prod)}.`, undefined, [`${sp(a, top - prod)} = ${fmt(a ** (top - prod))}`])]);
  const rule = S("Wie liest man einen Potenzturm ohne Klammern?", [text(`Beispiel: $${towerTex}$.`), pickOne(rng, "Von oben nach unten: zuerst den oberen Exponenten ausrechnen.", [
    ["Von unten nach oben: zuerst die beiden unteren Zahlen potenzieren.", "Das wäre die Version mit Klammer. Ein Potenzturm wird von oben nach unten gelesen."],
    ["Als Produkt: Die Basis hoch dem Produkt der Exponenten.", "Beim Beispiel waren die beiden Werte verschieden. Dann kann es nicht dasselbe sein."],
    ["Beide Lesarten sind gleich, es gibt keinen Unterschied.", "Du hast gerade zwei verschiedene Werte ausgerechnet."],
  ], 0)], "Welche der beiden Schreibweisen aus deiner Rechnung hat keine Klammer? Welchen Wert hat sie ergeben?", "Wo hast du in der Rechnung mit dem Exponenten angefangen, bei dem Turm ohne Klammer?",
  [wl("Regel", "Ein Potenzturm wird von oben nach unten ausgewertet. Mit Klammern kann man die Reihenfolge ändern.")]);
  void compare;
  return { steps: level === 1 ? [exps, vals, factor] : level === 2 ? [exps, vals, rule] : [exps, vals, factor, rule] };
}

// ===========================================================================
// knobel-pot-fermi: Wie viele Sekunden bist du alt?

function between(lo: number, hi: number, answer: number, wrongMsg: string): NumberGap {
  return num(Math.round(answer), { width: 10, signed: false, decimal: false, accept: `x >= ${Math.ceil(lo)} and x <= ${Math.floor(hi)}`, acceptMessage: wrongMsg });
}

function fermi(level: Level, rng: Rng): Draft {
  const whoAll: [string, string, string, number, number][] = [["Du bist", "du", "bist", 10, 16], ["Deine Oma ist", "deine Oma", "ist", 60, 85], ["Dein Onkel ist", "dein Onkel", "ist", 25, 60], ["Deine Lehrerin ist", "deine Lehrerin", "ist", 25, 62]];
  const drawn = level === 1 ? pick(rng, whoAll) : whoAll[0];
  const years = randInt(rng, drawn[3], drawn[4]);
  // Die Altersangabe passt nicht sicher zum Kind vor dem Gerät: statt „Du“ ein Kind mit Namen
  const child = (age: number) => NAMES[age % NAMES.length];
  const who = drawn[0] === "Du bist" ? [`${child(years)} ist`, child(years), "ist"] as const : drawn;
  const day = 24 * 3600;
  if (level === 1) {
    const year = 365 * day;
    const age = years * 365.25 * day;
    return {
      steps: [
        S("Wie viele Sekunden hat ein Tag?", [text("Ein Tag hat 24 Stunden, jede Stunde 60 Minuten, jede Minute 60 Sekunden."), line("Ein Tag: ", num(day, { width: 6, signed: false, decimal: false, unit: "s", mistakes: [mr(24 * 60, "Das sind die Minuten eines Tages. Rechne weiter bis zu den Sekunden.", 0), mr(60 * 60, "Das sind die Sekunden einer Stunde. Ein Tag hat 24 Stunden.", 0)] }))],
          "Wie viele Stunden hat ein Tag, wie viele Minuten eine Stunde, wie viele Sekunden eine Minute?", "Wie viele Minuten hat ein Tag, und wie viele Sekunden hat jede Minute?", [wl("Sekunden pro Tag", "Hintereinander rechnen: Stunden, Minuten, Sekunden.", undefined, ["24 · 60 · 60 = 86 400"])]),
        S("Schätze: Wie viele Sekunden hat ein Jahr? Eine Abweichung bis etwa 10 % ist in Ordnung.", [text("Ein Jahr hat 365 Tage."), line("Ein Jahr: ", between(0.9 * year, 1.1 * year, year, "Das passt nicht zu 365 Tagen. Rechne Tage mal Sekunden pro Tag. Eine Abweichung bis etwa 10 % ist in Ordnung."))],
          "Wie viele Tage hat ein Jahr, wie viele Sekunden ein Tag? Du darfst beide Zahlen grob runden.", "Welche Größenordnung hat das Produkt, wenn du Tage und Sekunden pro Tag auf glatte Zahlen rundest?",
          [wl("Sekunden pro Jahr", "365 Tage mal 86 400 Sekunden. Ein Jahr hat ungefähr 3 · 10⁷ Sekunden.", undefined, ["365 · 86 400 = 31 536 000"])]),
        { ...S(`${who[0]} ${years} Jahre alt. Wie viele Sekunden ${who[2]} ${who[1]} alt? Eine Abweichung bis etwa 10 % ist in Ordnung.`, [text(`Ein Jahr hat etwa 31 500 000 Sekunden.`), line("Alter in Sekunden: ", between(0.9 * age, 1.1 * age, age, `Das passt nicht zu ${years} Jahren. Rechne Jahre mal Sekunden pro Jahr. Eine Abweichung bis etwa 10 % ist in Ordnung.`))],
          "Wie viele Jahre alt, und wie viele Sekunden hat jedes Jahr ungefähr?", "Welche Größenordnung hat das Produkt aus Alter und Sekunden pro Jahr?",
          [wl("Alter in Sekunden", `${years} Jahre mal etwa 31 500 000 Sekunden.`, undefined, [`${years} · 31 500 000 ≈ ${fmt(Math.round(years * 31.5) * 1e6)}`])]),
          keyInstruction: `${drawn[0]} ${years} Jahre alt. Wie viele Sekunden ${drawn[2]} ${drawn[1]} alt? Eine Abweichung bis etwa 10 % ist in Ordnung.` },
      ],
    };
  }
  if (level === 2) {
    const g = pick(rng, [5e8, 1e9, 2e9, 3e9, 5e9]);
    const ageL2 = randInt(rng, 8, Math.min(16, Math.floor(g / day / 365) - 2));
    const gName = g === 5e8 ? "eine halbe Milliarde" : g === 1e9 ? "eine Milliarde" : `${fmt(g / 1e9)} Milliarden`;
    return {
      steps: [
        S(`Wie viele Tage sind ${gName} Sekunden? Runde auf ganze Tage.`, [g > 1e9 ? was(text(`${gName} sind ${fmt(g)}. Ein Tag hat 86 400 Sekunden.`), text(`${gName} ist ${fmt(g)}. Ein Tag hat 86 400 Sekunden.`)) : text(`${gName[0].toUpperCase() + gName.slice(1)} ist ${fmt(g)}. Ein Tag hat 86 400 Sekunden.`), line(`${gName[0].toUpperCase() + gName.slice(1)} Sekunden: `, rgap(g / day, 0, [mr(g / 3600, "Das sind Stunden. Teile noch durch 24.", 0)], { unit: "Tage" }))],
          "Wie viele Sekunden hat ein Tag? Wie oft passt das in die genannte Zahl?", "Was musst du mit der Sekundenzahl und den Sekunden eines Tages tun, um Tage zu bekommen? Runde erst am Ende.",
          [wl("Tage", `${fmt(g)} Sekunden geteilt durch die Sekunden pro Tag.`, undefined, [`${fmt(g)} : 86 400 ≈ ${fmt(Math.round(g / day))}`])]),
        S("Wie viele Jahre sind das ungefähr? Runde auf Zehntel.", [text("Ein Jahr hat 365 Tage."), line("Das sind etwa ", rgap(g / day / 365, 1, [mr(g / day / 12, "Das sind Monate zu 30 Tagen, nicht Jahre.", 0)], { unit: "Jahre" }))],
          "Wie hängen Tage und Jahre zusammen?", "Wie viele Jahre passen in die Tage aus dem letzten Schritt?",
          [wl("Jahre", "Tage geteilt durch 365.", undefined, [`${fmt(Math.round(g / day))} : 365 ≈ ${fmt(Math.round(g / day / 36.5) / 10)}`])]),
        { ...S(`${child(ageL2)} ist ${ageL2} Jahre alt. Wie viele Jahre fehlen noch bis ${gName} Sekunden? Runde auf ganze Jahre.`, [line("Fehlende Jahre: ", rgap(g / day / 365 - ageL2, 0, [mr(ageL2, "Das sind die Jahre bisher. Gefragt ist der Rest bis zur genannten Zahl.", 0)], { unit: "Jahre" }))],
          `Wie alt ist ${child(ageL2)} beim Erreichen der genannten Zahl an Sekunden, und wie alt jetzt?`, "Was ist der Unterschied zwischen beiden Altersangaben?",
          [wl("Differenz", "Alter beim Erreichen dieser Sekundenzahl minus heutiges Alter.", undefined, [`${fmt(Math.round(g / day / 36.5) / 10)} − ${ageL2} ≈ ${fmt(Math.round(g / day / 365 - ageL2))}`])]),
          keyInstruction: `Du bist ${ageL2} Jahre alt. Wie viele Jahre fehlen noch bis ${gName} Sekunden? Runde auf ganze Jahre.` },
      ],
    };
  }
  // Stufe 3: Herzschläge
  const pulse = pick(rng, [60, 65, 70, 75, 80, 90]);
  const perYear = pulse * 60 * 24 * 365.25;
  const total = perYear * years;
  return {
    steps: [
      { ...S(`Das Herz von ${child(years)} schlägt etwa ${pulse}-mal pro Minute. Wie oft schlägt es an einem Tag?`, [line("An einem Tag: ", num(pulse * 1440, { width: 7, signed: false, decimal: false, unit: "Schläge", mistakes: [mr(pulse * 60, "Das sind die Schläge in einer Stunde. Ein Tag hat 24 Stunden.", 0)] }))],
        "Wie viele Minuten hat ein Tag?", "Wie viele Schläge sind es in einer Minute, wie viele Minuten hat ein Tag?",
        [wl("Schläge pro Tag", "Minuten pro Tag mal Schläge pro Minute.", undefined, [`24 · 60 = 1 440 Minuten`, `${pulse} · 1 440 = ${fmt(pulse * 1440)}`])]),
        keyInstruction: `Dein Herz schlägt etwa ${pulse}-mal pro Minute. Wie oft schlägt es an einem Tag?` },
      S("Wie oft schlägt es in einem Jahr? Eine Abweichung bis etwa 10 % ist in Ordnung.", [text("Ein Jahr hat etwa 365 Tage."), line("In einem Jahr: ", between(0.9 * perYear, 1.1 * perYear, perYear, "Das passt nicht zu 365 Tagen mit den Schlägen eines Tages. Eine Abweichung bis etwa 10 % ist in Ordnung."))],
        "Wie viele Tage hat ein Jahr, und wie viele Schläge macht das Herz an einem Tag?", "Welche Größenordnung hat das Produkt, wenn du die Tage auf eine glatte Zahl rundest?",
        [wl("Schläge pro Jahr", "365 Tage mal Schläge pro Tag.", undefined, [`365 · ${fmt(pulse * 1440)} = ${fmt(365 * pulse * 1440)}`])]),
      { ...S(`${child(years)} ist ${years} Jahre alt. Wie oft hat das Herz von ${child(years)} bisher geschlagen? Eine Abweichung bis etwa 10 % ist in Ordnung.`, [line("Bisher: ", between(0.9 * total, 1.1 * total, total, `Das passt nicht zu ${years} Jahren und ${pulse} Schlägen pro Minute. Eine Abweichung bis etwa 10 % ist in Ordnung.`))],
        "Wie viele Jahre alt, und wie viele Schläge hat das Herz in einem Jahr?", "Welche Größenordnung hat das Produkt aus Jahren und Schlägen pro Jahr?",
        [wl("Gesamtzahl", `${years} Jahre mal Schläge pro Jahr.`, undefined, [`${years} · ${fmt(Math.round(perYear))} ≈ ${fmt(Math.round(total / 1e6))} Millionen`])]),
        keyInstruction: `Du bist ${years} Jahre alt. Wie oft hat dein Herz bisher geschlagen? Eine Abweichung bis etwa 10 % ist in Ordnung.` },
    ],
  };
}

// ===========================================================================

export const knobelK10PotenzenBlocks: BlockDef[] = [
  block("knobel-pot-endziffer", endziffer),
  block("knobel-pot-falten", falten),
  block("knobel-pot-turm", turm),
  block("knobel-pot-fermi", fermi),
];
