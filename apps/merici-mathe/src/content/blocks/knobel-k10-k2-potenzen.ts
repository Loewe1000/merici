// Klasse 10 · Kapitel 2 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Potenzen.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Erst vermuten, dann prüfen. Zahlenlücken (auch mit Bedingung accept) und Auswahl mit Rückmeldung.

import type { BlockDef, Content, Level, NumberGap, Rng } from "../types";
import { supText } from "./util-k10-k2";
import { block, coin, type Draft, fmt, guess, line, mr, num, pic, pick, pickOne, randInt, retry, rgap, S, sample, shuffle, text, wl } from "./util-knobel-k10";

const modPow = (b: number, e: number, m: number): number => { let r = 1; for (let i = 0; i < e; i++) r = (r * b) % m; return r; };
const endDigit = (a: number, n: number) => modPow(a, n, 10);
/** Hochzahl als Exponent mit Klammern in TeX */
const pw = (a: number | string, e: number | string) => `$${a}^{${e}}$`;
/** Potenz als Text mit hochgestellter Zahl */
const sp = (a: number, e: number) => `${a}${supText(e)}`;
const dig = (answer: number, mistakes: ReturnType<typeof mr>[] = []): NumberGap => num(answer, { width: 2, signed: false, decimal: false, mistakes });
const whole = (answer: number, mistakes: ReturnType<typeof mr>[] = [], extra: Partial<NumberGap> = {}): NumberGap => num(answer, { width: Math.max(3, String(answer).length + 1), signed: false, decimal: false, mistakes, ...extra });

// ===========================================================================
// knobel-pot-endziffer: Mit welcher Ziffer endet die Riesenzahl?

/** Länge des Endziffern-Takts */
const period = (a: number) => (a === 4 || a === 9 ? 2 : [2, 3, 7, 8].includes(a) ? 4 : 1);
const takt = (a: number) => Array.from({ length: period(a) }, (_, i) => endDigit(a, i + 1)).join(", ");
/** Stelle (1 bis Länge) im Takt für die Hochzahl n */
const place = (n: number, len: number) => (n % len === 0 ? len : n % len);
const restLine = (n: number, len: number) => `${fmt(n)} : ${len} = ${Math.floor(n / len)} Rest ${n % len}`;

function endziffer(level: Level, rng: Rng): Draft {
  if (level === 3) {
    // Potenzturm a^(b^c): Gefragt ist nur der Rest der Hochzahl beim Teilen durch 4
    const a = pick(rng, [2, 3, 7, 8]);
    const { b, c } = retry(() => {
      const b = pick(rng, [3, 7, 9, 11, 13]);
      const c = randInt(rng, 3, 9);
      return b === a ? null : { b, c };
    });
    const eMod = modPow(b, c, 4);
    const answer = endDigit(a, eMod === 0 ? 4 : eMod);
    return {
      steps: [
        S("Mit welcher Ziffer endet diese Turmzahl?",
          [text(`Die Zahl ist ${pw(a, `${b}^{${c}}`)}. Die Hochzahl ist selbst eine Potenz.`), text("Kein Taschenrechner der Welt zeigt diese Zahl an. Ihre letzte Ziffer kannst du trotzdem herausfinden."),
            line("Letzte Ziffer: ", dig(answer, [mr(endDigit(a, c), "Die Hochzahl ist nicht " + c + ", sondern die ganze Potenz darüber.", 1), mr(endDigit(a, b * c), "Ein Turm ist kein Produkt: Die Hochzahl ist die ganze obere Potenz.", 1)]))],
          `Schau dir die letzten Ziffern der Potenzen von ${a} an. Was musst du dann über die riesige Hochzahl wissen?`,
          `Du brauchst nicht die Hochzahl selbst, nur ihren Rest beim Teilen durch die Länge des Takts. Welchen Rest hat ${b} beim Teilen durch 4?`,
          [wl("Takt", `Die Endziffern der Potenzen von ${a} wiederholen sich nach 4 Schritten: ${takt(a)}.`),
            wl("Rest der Hochzahl", `Es zählt nur der Rest von ${sp(b, c)} beim Teilen durch 4. ${b % 4 === 1
              ? `${b} lässt den Rest 1, und beim Mal-Nehmen bleibt es immer Rest 1.`
              : `${b} lässt den Rest 3. 3 · 3 = 9 lässt den Rest 1. Die Reste wechseln also 3, 1, 3, 1: bei gerader Hochzahl Rest 1, bei ungerader Rest 3. Die Hochzahl ${c} ist ${c % 2 === 0 ? "gerade" : "ungerade"}.`}`, undefined, [`${sp(b, c)} hat den Rest ${eMod}`]),
            wl("Ablesen", `Der Rest ${eMod} zeigt auf Position ${place(eMod, 4)} im Takt: Ziffer ${answer}.`)]),
        S("Kann eine Zweierpotenz auf 0 enden?", [pickOne(rng, "Nein, denn in 2 hoch n steckt nie ein Faktor 5.", [
          ["Ja, bei sehr großen Hochzahlen kommt das irgendwann vor.", "Die Endziffern wiederholen sich immer gleich. Neue Ziffern kommen nicht mehr dazu. Und welche Teiler hat 2 hoch n?"],
          ["Nein, denn alle Zweierpotenzen sind gerade Zahlen.", "Gerade Zahlen können sehr wohl auf 0 enden, zum Beispiel 30. Was braucht eine Zahl außerdem, um auf 0 zu enden?"],
          ["Ja, denn 2 hoch n lässt sich immer weiter verdoppeln.", "Beim Verdoppeln kommt nur der Faktor 2 dazu. Welcher Faktor fehlt für die Zehn?"],
        ], 0)], "Eine Zahl mit 0 am Ende ist durch 10 teilbar. Aus welchen Primfaktoren besteht 10?", "Welche Primfaktoren stecken in einer Zweierpotenz?",
          [wl("Primfaktoren", "Eine Zahl endet nur dann auf 0, wenn sie 2 und 5 als Faktor enthält. Eine Zweierpotenz besteht nur aus Zweien.")]),
      ],
    };
  }
  if (level === 2) {
    const [a, b] = sample(rng, [2, 3, 7, 8], 2);
    const n = randInt(rng, 1000, 3000), m = randInt(rng, 1000, 3000);
    const d1 = endDigit(a, n), d2 = endDigit(b, m);
    const answer = (d1 + d2) % 10;
    return {
      steps: [
        S(`Mit welcher Ziffer endet die Summe ${sp(a, n)} + ${sp(b, m)}?`,
          [text("Beide Zahlen haben Hunderte von Stellen. Gesucht ist nur die allerletzte Ziffer der Summe."),
            line("Letzte Ziffer: ", dig(answer, [mr(endDigit(a + b, n), "Du darfst die Basen nicht zusammenzählen: Potenzen addiert man nicht so.", 0), mr((endDigit(a, n + 1) + endDigit(b, m + 1)) % 10, "Prüfe die Reste der Hochzahlen beim Teilen durch 4 noch einmal.", 0)]))],
          "Kümmere dich um jede Potenz einzeln. Wie verhalten sich die letzten Ziffern, wenn du immer weiter malnimmst?",
          `Schreibe für ${a} und für ${b} die Endziffern der ersten Potenzen auf, bis sie sich wiederholen. Welcher Rest zählt dann?`,
          [wl("Erste Potenz", `Endziffern von ${a}: ${takt(a)}, dann von vorn.`, undefined, [restLine(n, 4), `${sp(a, n)} endet auf ${d1}`]),
            wl("Zweite Potenz", `Endziffern von ${b}: ${takt(b)}, dann von vorn.`, undefined, [restLine(m, 4), `${sp(b, m)} endet auf ${d2}`]),
            wl("Summe", "Von der Summe der beiden Endziffern zählt wieder nur die letzte Ziffer.", undefined, [`${d1} + ${d2} = ${d1 + d2}`])]),
      ],
    };
  }
  const a = pick(rng, [2, 3, 7, 8]);
  const n = retry(() => { const v = randInt(rng, 1000, 3000); return v % 4 === 0 ? null : v; });
  const expected = endDigit(a, n);
  return {
    steps: [
      S(`Mit welcher Ziffer endet ${sp(a, n)}?`,
        [text(`Der Taschenrechner gibt auf: Diese Zahl hat Hunderte von Stellen. Du findest die letzte Ziffer trotzdem.`),
          line("Letzte Ziffer: ", dig(expected, [mr(endDigit(a, n % 10), "Die letzte Ziffer der Hochzahl entscheidet nicht. Probiere kleine Potenzen aus und suche das Muster.", 0), mr(endDigit(a, n + 1), "Prüfe den Rest noch einmal: Er sagt, an welcher Stelle im Muster du bist.", 0)]))],
        `Probiere klein: Berechne ${sp(a, 1)}, ${sp(a, 2)}, ${sp(a, 3)}, … und schau nur auf die letzte Ziffer. Fällt dir etwas auf?`,
        "Nach wie vielen Schritten kommt die erste Endziffer wieder? Was bleibt von der Hochzahl übrig, wenn du volle Runden weglässt?",
        [wl("Muster", `Für die nächste Endziffer genügt die letzte Ziffer. Die Endziffern sind ${takt(a)}, dann beginnt es von vorn.`),
          wl("Volle Runden weglassen", "Nur der Rest der Hochzahl beim Teilen durch 4 zählt.", undefined, [restLine(n, 4)]),
          wl("Ablesen", `Der Rest ${n % 4} zeigt auf Position ${place(n, 4)} im Muster: Ziffer ${expected}.`)]),
    ],
  };
}

// ===========================================================================
// knobel-pot-falten: Wie hoch wird gefaltetes Papier?

const GOALS: { name: string; m: number; text: string; ask: string}[][] = [
  [
    { name: "der Eiffelturm", m: 330, text: "ist 330 m hoch", ask: "höher ist als der Eiffelturm" },
    { name: "der Berliner Fernsehturm", m: 368, text: "ist 368 m hoch", ask: "höher ist als der Berliner Fernsehturm" },
    { name: "der Burj Khalifa", m: 828, text: "ist 828 m hoch", ask: "höher ist als der Burj Khalifa" },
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

/** Höhenleiter: jede Stufe ist zehnmal so hoch wie die darunter (nur Bild) */
function ladder(goal: string): Content {
  const marks: [number, string][] = [[0.0001, "Blatt Papier 0,1 mm"], [1.7, "Mensch 1,70 m"], [330, "Eiffelturm 330 m"], [8849, "Mount Everest 8,8 km"], [400000, "Raumstation 400 km"], [384400000, "Mond 384 400 km"], [150000000000, "Sonne 150 Mio. km"]];
  const y = (m: number) => 0.6 + (Math.log10(m) + 4) * 0.78;
  return pic(14, 13.4, [
    { k: "line", from: [2, 0.3], to: [2, 13.2], arrow: true },
    ...marks.flatMap(([m, label]) => [
      { k: "line" as const, from: [1.7, y(m)] as [number, number], to: [2.3, y(m)] as [number, number], thick: true },
      { k: "text" as const, at: [2.6, y(m)] as [number, number], text: label, place: "e" as const, bold: label.split(" ").some((w) => w.length > 3 && goal.includes(w)) },
    ]),
  ], "Höhenleiter vom Blatt Papier bis zur Sonne. Jede Stufe nach oben ist viel höher als die darunter.");
}

function falten(level: Level, rng: Rng): Draft {
  const d0 = pick(rng, [0.05, 0.08, 0.1, 0.12, 0.15, 0.2]); // Dicke in mm
  const goal = pick(rng, GOALS[level - 1]);
  const foldsFor = (target: number, d: number) => { let n = 0; while (d * 2 ** n / 1000 <= target) n++; return n; };
  const n = foldsFor(goal.m, d0);
  const wording = `Ein Blatt Papier ist ${fmt(d0)} mm dick. Du faltest es immer wieder in der Mitte, jede Faltung verdoppelt die Dicke. (Das geht in Wirklichkeit nur etwa siebenmal, hier denken wir es uns.)`;
  const sentence = text(`${goal.name[0].toUpperCase() + goal.name.slice(1)} ${goal.text}.`);
  const bet = guess(`Wie oft musst du falten, bis das Papier ${goal.ask}?`, ["weniger als 100-mal", "etwa 500-mal", "etwa 10 000-mal", "mehr als 1 Million Mal"], [text(wording), sentence, ladder(goal.name)], 1);
  const stepB = S(`Rechne nach: Wie viele Faltungen sind mindestens nötig, bis das Papier ${goal.ask}?`,
    [text(wording), sentence, line("Mindestens ", whole(n, [mr(n - 1, "Mit so vielen Faltungen reicht die Dicke noch nicht. Rechne die Dicke für deine Zahl nach.", 1), mr(n + 1, "Eine Faltung weniger reicht schon.", 1)]), " Faltungen")],
    "In welcher Einheit vergleichst du Dicke und Ziel? Wie dick ist das Papier nach 1, 2, 3 Faltungen?",
    "Mit jeder zehnten Faltung wird das Papier etwa 1 000-mal so dick, denn 2¹⁰ = 1 024.",
    [wl("Verdoppeln", `Nach n Faltungen ist die Dicke ${fmt(d0)} mm · 2ⁿ. Das Ziel in Millimetern ist ${fmt(goal.m * 1000)} mm.`),
      wl("Probieren", "Die Dicke wächst so schnell, dass wenige Versuche reichen.", undefined, [`n = ${n - 1}: ${fmt(d0 * 2 ** (n - 1))} mm, zu wenig`, `n = ${n}: ${fmt(d0 * 2 ** n)} mm, genug`])]);
  if (level === 1) return { steps: [bet, stepB] };
  if (level === 2) {
    const stepC = S(`Dein Papier ist doppelt so dick, also ${fmt(2 * d0)} mm. Wie viele Faltungen braucht man jetzt?`,
      [sentence, line("Mindestens ", whole(n - 1, [mr(n, "Das Papier startet jetzt schon mit der doppelten Dicke. Wie viele Faltungen spart das?", 0)]), " Faltungen")],
      `Wie dick ist das Papier mit ${fmt(d0)} mm nach einer Faltung?`, "Was ändert sich, wenn man mit der doppelten Dicke startet?",
      [wl("Eine Faltung weniger", `Doppelte Dicke ist dasselbe wie eine Faltung mehr. Es genügen ${n - 1} Faltungen.`)]);
    return { steps: [bet, stepB, stepC] };
  }
  const extra = foldsFor(goal.m * 1000, d0) - n;
  const stepD = S("Und wenn das Ziel 1 000-mal so weit weg wäre? Wie viele Faltungen kommen dann noch dazu?",
    [line("Zusätzlich: ", whole(extra, [mr(1000, "Die Dicke wird bei jeder Faltung verdoppelt, nicht um dieselbe Länge größer.", 0), mr(n * 1000, "Die Faltungen werden nicht mit 1 000 malgenommen.", 0)]), " Faltungen")],
    "Wie oft musst du verdoppeln, um etwa das 1 000-Fache zu erreichen?", "Vergleiche 2⁹, 2¹⁰ und 2¹¹ mit 1 000. Denke daran, dass dein Papier schon etwas über dem Ziel liegt.",
    [wl("Nur das Verhältnis zählt", `Für das 1 000-Fache braucht es etwa 10 Verdopplungen, denn 2¹⁰ = 1 024. Genau gerechnet sind es hier ${extra}.`, undefined, [`n = ${n + extra}: ${fmt(Math.round(d0 * 2 ** (n + extra) / 1000))} m`])]);
  return { steps: [bet, stepB, stepD] };
}

// ===========================================================================
// knobel-pot-turm: Die größte Zahl aus drei Ziffern

const tx = (t: string) => `$${t}$`;
/** Schreibweise mit Wert als Zehnerlogarithmus (zum Vergleichen) */
interface Form { t: string; lg: number; x: number; e: number }
const pot = (x: number, e: number, t: string): Form => ({ t, x, e, lg: e * Math.log10(x) });
const perms = (d: number[]) => d.flatMap((x, i) => d.flatMap((y, j) => d.flatMap((z, k) => (i !== j && j !== k && i !== k ? [[x, y, z]] : []))));
const best = (fs: Form[]) => fs.reduce((m, f) => (f.lg > m.lg ? f : m));
const digits = (f: Form) => Math.floor(f.lg) + 1;

/**
 * Drei verschiedene Ziffern, bei denen die größte Schreibweise mehr Stellen hat als die zweitgrößte. In der Hälfte der Fälle
 * ist eine 1 dabei: Dann ist jeder Turm mit drei Stockwerken klein, und eine zweistellige Hochzahl gewinnt. Ohne 1 gewinnt
 * der Turm. So lässt sich die richtige Antwort nicht an der Schreibweise ablesen.
 */
function digitSet(rng: Rng, level: Level) {
  const withOne = coin(rng);
  return retry(() => {
    const d = (withOne ? [1, ...sample(rng, [2, 3, 4, 5, 6, 7, 8, 9], 2)] : sample(rng, [2, 3, 4, 5, 6, 7, 8], 3)).sort((x, y) => x - y);
    const all = perms(d);
    const bySize = (fs: Form[]) => [...fs].sort((p, q) => q.lg - p.lg);
    const towers = bySize(all.map(([x, y, z]) => pot(x, y ** z, `${x}^{${y}^{${z}}}`)));
    const plain = all.map(([x, y, z]) => ({ t: `${x}${y}${z}`, x: 0, e: 0, lg: Math.log10(100 * x + 10 * y + z) }));
    const two = all.map(([x, y, z]) => pot(10 * x + y, z, `${10 * x + y}^{${z}}`));
    const high = bySize(all.map(([x, y, z]) => pot(x, 10 * y + z, `${x}^{${10 * y + z}}`)));
    const list = withOne ? [high[0], high[1], best(two), towers[0]]
      : level === 2 ? [towers[0], high[0], best(two), best(plain)] : [towers[0], towers[1], high[0], best(two)];
    const sorted = bySize(list);
    return digits(sorted[0]) > digits(sorted[1]) ? { d, withOne, list: shuffle(rng, list), win: sorted[0], tower: towers[0] } : null;
  });
}

function turm(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const d = pick(rng, [2, 3, 4]);
    const forms = [`${d}${d}${d}`, `${d}${d}^{${d}}`, `${d}^{${d}${d}}`, `${d}^{${d}^{${d}}}`];
    const values = [d * 111, (11 * d) ** d, d ** (11 * d), d ** (d ** d)];
    const top = values.indexOf(Math.max(...values));
    // Sehr große Werte nicht ausschreiben, sondern als Potenz mit Stellenzahl
    const shown = [`${d * 111}`, `${fmt(values[1])}`,
      d === 2 ? fmt(values[2]) : `eine Zahl mit ${String(BigInt(d) ** BigInt(11 * d)).length} Stellen`,
      d === 2 ? fmt(values[3]) : `${d}^{${d ** d}}`];
    const [a, b, c] = [pick(rng, [2, 3, 4, 5, 6, 7, 8, 9]), ...pick(rng, [[2, 2], [2, 3], [3, 2]])];
    const value = a ** (b ** c);
    const len = String(value).length;
    return {
      steps: [
        S(`Du hast dreimal die Ziffer ${d}. Welche Schreibweise ergibt die größte Zahl?`, [text("Nebeneinander schreiben oder als Hochzahl: Alles ist erlaubt."),
          pickOne(rng, tx(forms[top]), forms.filter((_, i) => i !== top).map((f): [string, string] => [tx(f), "Es gibt eine Schreibweise mit größerem Wert. Schätze die Größe jeder Zahl."]), 0)],
          "Rechne oder schätze jede Schreibweise. Was wird bei einem Turm zuerst gerechnet?", "Ein Turm wird von oben nach unten gelesen. Haben zwei Potenzen dieselbe Basis, entscheidet die Hochzahl.",
          [wl("Vergleichen", "Bei Türmen rechnet man zuerst ganz oben.", undefined, forms.map((f, i) => (d > 2 && i === 3 ? `$${f} = ${shown[i]}$` : d > 2 && i === 2 ? `$${f}$: ${shown[i]}` : `$${f} = ${shown[i]}$`))),
            wl("Ergebnis", d === 4 ? `Hier gewinnt der Turm: Gleiche Basis ${d}, und die Hochzahl ${d ** d} ist viel größer als ${11 * d}.` : `Am größten ist $${forms[top]}$.`)]),
        S(`Ein Turm: ${tx(`${a}^{${b}^{${c}}}`)}. Wie viele Stellen hat diese Zahl?`,
          [line("Anzahl der Stellen: ", whole(len, [mr(String(a ** (b * c)).length, "Du hast von unten gerechnet. Ein Turm wird von oben gelesen.", 0), mr(value, "Das ist der Wert. Gefragt ist, wie viele Stellen er hat.", 1)]))],
            "Fang ganz oben an. Was wird dort zuerst zu einer einzigen Zahl?", "Ersetze die obere Potenz durch ihren Wert. Welche Potenz bleibt übrig?",
            [wl("Von oben nach unten", "Zuerst die obere Potenz.", undefined, [`$${b}^{${c}} = ${b ** c}$`, `$${a}^{${b ** c}} = ${value}$`]), wl("Stellen zählen", `${fmt(value)} hat ${len} Ziffern.`)]),
      ],
    };
  }
  const set = digitSet(rng, level);
  const names = `${set.d[0]}, ${set.d[1]} und ${set.d[2]}`;
  const [y, z] = set.tower.t.replace(/[{}]/g, "").split("^").slice(1).map(Number);
  const towerText = tx(set.tower.t);
  const which = (question: string, content: Content[]) => S(question, [...content, pickOne(rng, tx(set.win.t),
    set.list.filter((f) => f !== set.win).map((f): [string, string] => [tx(f.t), set.withOne && f === set.tower
      ? "Rechne diesen Turm von oben aus. Wie groß wird er wirklich?"
      : "Vergleiche die Größenordnungen: Wie viele Stellen haben die Zahlen ungefähr?"]), 1)],
    "Wie groß ist jede Zahl ungefähr? Vergleiche, wie viele Stellen sie hat.",
    set.withOne ? "Was macht die 1 mit einem Stockwerk? Prüfe auch Zahlen mit zweistelliger Hochzahl." : "Rechne in jedem Turm zuerst oben. Danach vergleichst du die Potenzen.",
    [wl("Stellen vergleichen", "Die Zahl mit den meisten Stellen ist die größte.", undefined, set.list.map((f) => `$${f.t}$: ${fmt(digits(f))} Stellen`)),
      wl("Ergebnis", set.withOne
        ? `Am größten ist ${tx(set.win.t)}. Ein Stockwerk mit der 1 bringt fast nichts. Hier ist eine zweistellige Hochzahl mehr wert als der Turm.`
        : `Am größten ist ${tx(set.win.t)}. Ohne eine 1 wächst der Turm am stärksten.`)]);
  const bet = () => guess(`Du darfst jede der Ziffern ${names} genau einmal benutzen. Welche Zahl ist am größten?`, set.list.map((f) => tx(f.t)), [], 0);
  if (level === 2) {
    const first = set.withOne
      ? (() => {
        const value = set.tower.x ** set.tower.e;
        const wrong = set.tower.x ** (y * z);
        return S(`Der größte Turm aus diesen Ziffern ist ${towerText}. Rechne ihn aus.`,
          [line("Wert: ", whole(value, wrong !== value ? [mr(wrong, "Du hast von unten gerechnet. Ein Turm wird von oben gelesen.", 0)] : []))],
          "Was steht oben im Turm, und was kommt dabei heraus?", "Ersetze die obere Potenz durch ihren Wert. Welche Potenz bleibt übrig?",
          [wl("Oben zuerst", "Die obere Potenz ist die Hochzahl der unteren.", undefined, [`$${y}^{${z}} = ${set.tower.e}$`]),
            wl("Turm ausrechnen", "Jetzt bleibt eine gewöhnliche Potenz.", undefined, [`$${set.tower.x}^{${set.tower.e}} = ${value}$`])]);
      })()
      : S(`Rechne zuerst den Turm um: ${towerText} ist ${set.tower.x} hoch welche Zahl?`,
        [line("Hochzahl: ", whole(set.tower.e, [mr(y * z, "Oben steht eine Potenz, kein Produkt.", 0)]))],
        "Was steht oben im Turm, und wie rechnet man es aus?", "Die Hochzahl ist selbst eine Potenz. Wie oft wird ihre Basis als Faktor genommen?",
        [wl("Oben zuerst", "Die obere Potenz ist die Hochzahl der unteren.", undefined, [`$${y}^{${z}} = ${set.tower.e}$`])]);
    return { steps: [bet(), first, which("Welche Zahl ist wirklich die größte?", [])] };
  }
  // Stellen eines Turms mit 2 unten abschätzen: 2^10 = 1 024 ist fast 10^3 (nur Potenzgesetze)
  const [u, v] = pick(rng, [[3, 4], [4, 3], [5, 3], [2, 6], [6, 2], [7, 2], [10, 2], [11, 2]] as [number, number][]);
  const h = u ** v, tens = Math.floor(h / 10), rest = h % 10;
  const len = String(BigInt(2) ** BigInt(h)).length;
  const tower = `2^{${u}^{${v}}}`;
  return {
    steps: [
      which(`Bilde aus den Ziffern ${names} (jede genau einmal) eine möglichst große Zahl. Welche ist am größten?`, []),
      S(`Wie viele Stellen hat der Turm ${tx(tower)} ungefähr?`,
        [text(`Kein Taschenrechner nötig: ${tx("2^{10} = 1024")} ist fast ${tx("10^{3}")}.`),
          line("Hochzahl: ", whole(h, [mr(u * v, "Oben steht eine Potenz, kein Produkt.", 0)])),
          line("Stellen: etwa ", whole(len, [mr(h, "Das ist die Hochzahl. Eine Zweierpotenz hat viel weniger Stellen als ihre Hochzahl angibt.", 1)], { width: 4, accept: `x >= ${len - 1} and x <= ${len + 1}`, acceptMessage: "Zerlege die Hochzahl in Zehnerpäckchen. Jedes Päckchen bringt etwa 3 Stellen." }))],
        "Wie oft steckt 2 hoch 10 in deiner Potenz?", "Schreibe die Hochzahl als Vielfaches von 10 plus Rest. Jedes Päckchen 2 hoch 10 sind etwa 3 Nullen.",
        [wl("Oben zuerst", "Die obere Potenz ist die Hochzahl.", undefined, [`$${u}^{${v}} = ${h}$`]),
          wl("Zehnerpäckchen", `${h} sind ${tens} Päckchen zu 10 und ${rest} übrig. Jedes Päckchen ist etwa 1 000.`, undefined, [`$2^{${h}} = (2^{10})^{${tens}} \\cdot 2^{${rest}}$`, `$\\approx 10^{${3 * tens}} \\cdot ${2 ** rest}$`]),
          wl("Stellen zählen", `${2 ** rest} hat ${String(2 ** rest).length === 1 ? "1 Stelle" : `${String(2 ** rest).length} Stellen`}, dazu kommen ${3 * tens} Nullen. Das sind etwa ${3 * tens + String(2 ** rest).length} Stellen.`)]),
    ],
  };
}

// ===========================================================================
// knobel-pot-fermi: Riesige Zahlen schätzen

const between = (lo: number, hi: number, answer: number, msg: string, extra: Partial<NumberGap> = {}): NumberGap =>
  num(answer, { width: 7, signed: false, decimal: false, accept: `x >= ${lo} and x <= ${hi}`, acceptMessage: msg, ...extra });

/**
 * Lebenslange Vergleiche: erst vermuten, dann eine eigene Annahme treffen, rückwärts die Grenze berechnen und die Annahme
 * damit vergleichen. `need(years)` ist die Grenze in der Einheit der Annahme; jede erlaubte Annahme liegt auf derselben Seite.
 */
interface Life {
  q: (years: number) => string; fact: string; perName: string; lo: number; hi: number; ex: number; yes: boolean;
  back: string; unit: string; digits: number; need: (years: number, v: number) => number; hint: string; how: string;
  calc: (years: number, v: number) => string[]; wrong: (years: number, v: number) => ReturnType<typeof mr>[];
}
const STEP_M = 0.7;
const steps = (name: string, goal: string, km: number, yes: boolean): Life => ({
  q: (y) => `Reichen alle Schritte aus ${y} Jahren ${goal}?`, fact: `Ein Schritt ist etwa 0,7 m lang. ${name} ${fmt(km)} km.`,
  perName: "Schritte pro Tag", lo: 3000, hi: 12000, ex: 6000, yes, unit: "Schritte pro Tag", digits: 0,
  back: "Wie viele Schritte pro Tag müsstest du gehen, damit es genau reicht?",
  need: (y) => (km * 1000) / STEP_M / (365 * y),
  hint: "Wie viele Schritte braucht die ganze Strecke? Auf wie viele Tage verteilen sie sich?", how: "Teile die Strecke in Metern durch die Schrittlänge und dann durch die Zahl der Tage.",
  calc: (y) => [`${fmt(km * 1000)} : 0,7 ≈ ${fmt(Math.round((km * 1000) / STEP_M))} Schritte`, `${fmt(Math.round((km * 1000) / STEP_M))} : ${fmt(365 * y)} Tage ≈ ${fmt(Math.round((km * 1000) / STEP_M / (365 * y)))}`],
  wrong: (y) => [mr(Math.round((km * 1000) / STEP_M / y), "Das sind Schritte pro Jahr. Gefragt ist ein Tag.", 1)],
});
const LIFE: Life[] = [
  {
    q: (y) => `Passt alles, was du in ${y} Jahren trinkst, in ein Zimmer?`, fact: "", perName: "Liter pro Tag", lo: 1, hi: 3, ex: 2, yes: true, unit: "Liter pro Tag", digits: 1,
    back: "Wie viele Liter pro Tag müsstest du trinken, damit das Zimmer genau voll wird?",
    need: (y, v) => (v * 1000) / (365 * y), hint: "Wie viele Liter passen in das Zimmer? Auf wie viele Tage verteilen sie sich?", how: "In einen Kubikmeter passen 1 000 Liter. Teile die Liter des Zimmers durch die Zahl der Tage.",
    calc: (y, v) => [`${v} m³ = ${fmt(v * 1000)} Liter`, `${fmt(v * 1000)} : ${fmt(365 * y)} Tage ≈ ${fmt(Math.round((v * 10000) / (365 * y)) / 10)} Liter`],
    wrong: (y, v) => [mr(Math.round((v * 10000) / y) / 10, "Das sind Liter pro Jahr. Gefragt ist ein Tag.", 1), mr(Math.round((v * 10) / (365 * y)) / 10, "In einen Kubikmeter passen 1 000 Liter.", 0)],
  },
  {
    q: (y) => `Schlägt dein Herz in ${y} Jahren öfter, als Menschen auf der Erde leben?`, fact: "Auf der Erde leben etwa 8 Milliarden Menschen.", perName: "Herzschläge pro Minute", lo: 50, hi: 100, ex: 70, yes: false, unit: "Schläge pro Minute", digits: 0,
    back: "Wie oft pro Minute müsste dein Herz schlagen, damit es genau 8 Milliarden Schläge werden?",
    need: (y) => 8e9 / (525600 * y), hint: "Wie viele Minuten hat ein Jahr, und wie viele sind es insgesamt?", how: "Ein Jahr hat 60 · 24 · 365 Minuten. Teile die 8 Milliarden durch alle Minuten.",
    calc: (y) => [`60 · 24 · 365 · ${y} = ${fmt(525600 * y)} Minuten`, `8 000 000 000 : ${fmt(525600 * y)} ≈ ${fmt(Math.round(8e9 / (525600 * y)))}`],
    wrong: (y) => [mr(Math.round(8e9 / (8760 * y)), "Das sind Schläge pro Stunde. Gefragt ist eine Minute.", 0)],
  },
  steps("Einmal um die Erde sind es", "einmal um die Erde", 40000, true),
  steps("Der Mond ist", "bis zum Mond", 384400, false),
];

function fermi(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const k = randInt(rng, 1, 25);
    const days = (k * 1e6) / 86400, years = (k * 1e9) / 86400 / 365;
    const million = k === 1 ? "1 Million" : `${k} Millionen`, billion = k === 1 ? "1 Milliarde" : `${k} Milliarden`;
    const est = (raw: number, unit: string, wrong: ReturnType<typeof mr>[]) => rgap(raw, 0, wrong, { unit, width: 5, roundSlack: 1 });
    return {
      steps: [
        guess(`Wie lange dauern ${million} Sekunden?`, ["weniger als einen Tag", "einen Tag bis 2 Monate", "2 Monate bis 1 Jahr", "mehr als 1 Jahr"], [], 0),
        S(`Rechne nach: Wie viele Tage sind ${million} Sekunden? Runde auf ganze Tage.`, [line("Etwa ", est(days, "Tage", [mr((k * 1e6) / 3600, "Das sind Stunden. Teile noch durch 24.", 1)]))],
          "Wie viele Sekunden hat ein Tag?", "Ein Tag hat 24 Stunden zu je 3 600 Sekunden.",
          [wl("Ein Tag", "Stunden, Minuten, Sekunden malnehmen.", undefined, ["24 · 60 · 60 = 86 400"]), wl("Teilen", "So oft passt ein Tag in die Sekundenzahl.", undefined, [`${fmt(k * 1e6)} : 86 400 ≈ ${fmt(Math.round(days))}`])]),
        guess(`Und ${billion} Sekunden?`, ["weniger als 1 Jahr", "1 bis 20 Jahre", "20 bis 200 Jahre", "mehr als 200 Jahre"], [], 0),
        S(`Wie viele Jahre sind ${billion} Sekunden? Runde auf ganze Jahre.`, [line("Etwa ", est(years, "Jahre", [mr(years * 365 / 12, "Das sind Monate zu 30 Tagen, nicht Jahre.", 1), mr(days, "Eine Milliarde ist viel mehr als eine Million. Um welchen Faktor?", 0)]))],
          "Um welchen Faktor ist eine Milliarde größer als eine Million?", "Nimm dein Ergebnis in Tagen mal diesen Faktor und rechne dann in Jahre um.",
          [wl("Tausendmal so viel", "Eine Milliarde ist 1 000 Millionen.", undefined, [`≈ ${fmt(Math.round(days * 1000) / 1000)} · 1 000`, `≈ ${fmt(Math.round(days * 1000))} Tage`]), wl("In Jahre", "Ein Jahr hat 365 Tage.", undefined, [`${fmt(Math.round(days * 1000))} : 365 ≈ ${fmt(Math.round(years))}`])]),
      ],
    };
  }
  if (level === 2) {
    const f = pick(rng, LIFE);
    const years = randInt(rng, 70, 90);
    const room = f.perName === "Liter pro Tag" ? { l: pick(rng, [8, 9]), b: pick(rng, [6, 7]), h: 3 } : null;
    const volume = room ? room.l * room.b * room.h : 0;
    const fact = text(room ? `Das Zimmer ist ${room.l} m lang, ${room.b} m breit und ${room.h} m hoch.` : f.fact);
    const need = f.need(years, volume);
    const factor = 10 ** f.digits;
    const answer = Math.round(need * factor) / factor;
    const limit = `${fmt(answer)} ${f.unit}`;
    const yes = room ? "Ja, alles passt hinein." : "Ja, es reicht.";
    const no = room ? "Nein, das Zimmer läuft über." : "Nein, es reicht nicht.";
    return {
      steps: [
        guess(f.q(years), [yes, no], [fact], 0),
        S("Triff deine Annahme über dich. Jede vernünftige Zahl zählt.", [line(`${f.perName}: `, between(f.lo, f.hi, f.ex, `Das ist für „${f.perName}“ sehr ungewöhnlich. Überlege, was du selbst beobachtest.`, { decimal: true }))],
          "Zähle bei dir selbst oder denke an einen normalen Tag.", "Es muss nicht genau sein. Nur die Größenordnung soll stimmen.",
          [wl("Annahme", `Zum Beispiel ${fmt(f.ex)} ${f.unit}.`)]),
        S(`Rechne rückwärts. ${f.back} Ein Jahr hat 365 Tage.`,
          [fact, line("Etwa ", num(answer, { width: 7, signed: false, decimal: f.digits > 0, accept: `x >= ${Math.floor(need * 0.96 * factor) / factor} and x <= ${Math.ceil(need * 1.04 * factor) / factor}`,
            acceptMessage: "Rechne noch einmal Schritt für Schritt und achte auf die Einheiten.", mistakes: f.wrong(years, volume).filter((m) => Math.abs(m.value - need) > 0.1 * need) }), ` ${f.unit}`)],
          f.hint, f.how,
          [...(room ? [wl("Zimmer", "Länge mal Breite mal Höhe.", undefined, [`${room.l} m · ${room.b} m · ${room.h} m = ${volume} m³`])] : []),
            wl("Grenze berechnen", f.how, undefined, f.calc(years, volume))]),
        S(`Vergleiche deine Annahme mit der Grenze aus deiner Rechnung. ${f.q(years)}`,
          [pickOne(rng, f.yes ? yes : no, [[f.yes ? no : yes, "Liegt deine Annahme über oder unter der Grenze? Was bedeutet das für die Frage?"]], 0, 2)],
          "Ist deine Annahme größer oder kleiner als die Grenze?", "An der Grenze reicht es genau. Was gilt, wenn du darunter oder darüber liegst?",
          [wl("Vergleichen", `Die Grenze sind etwa ${limit}. Vernünftige Annahmen wie ${fmt(f.ex)} liegen ${f.ex < need ? "weit darunter" : "weit darüber"}.`, undefined, [`${fmt(f.ex)} ${f.ex < need ? "<" : ">"} ${fmt(answer)}`]),
            wl("Ergebnis", f.yes ? yes : no)]),
      ],
    };
  }
  // Umgekehrt schätzen: Wie viele Stück braucht ein Stapel bis zum Ziel, und reicht es für alle Menschen?
  const PEOPLE = 8; // Milliarden
  const { item, goal, gift } = retry(() => {
    const item = pick(rng, [
      { name: "1-Cent-Münzen", mm: 1.67 }, { name: "1-Euro-Münzen", mm: 2.33 },
      { name: "2-Euro-Münzen", mm: 2.2 }, { name: "Blättern Papier", mm: 0.1 },
    ]);
    const goal = pick(rng, [{ name: "zum Mond", km: 384400, text: "Der Mond ist 384 400 km entfernt." }, { name: "zur Sonne", km: 150000000, text: "Die Sonne ist 150 Millionen km entfernt." }]);
    const gift = pick(rng, [10, 20, 50, 100, 200, 500, 1000, 5000, 10000, 20000, 50000]);
    const t = (PEOPLE * gift * item.mm * 1000) / goal.km;
    return t >= 0.3 && t <= 12 ? { item, goal, gift } : null;
  });
  const need = goal.km / item.mm / 1000; // in Milliarden Stück
  const per = need / PEOPLE;
  const times = (PEOPLE * gift) / need;
  const story = text(`Du willst einen Stapel aus ${item.name} bauen, der bis ${goal.name} reicht. Jedes Stück ist ${fmt(item.mm)} mm dick. ${goal.text}`);
  return {
    steps: [
      guess(`Jeder Mensch auf der Erde gibt dir ${fmt(gift)} Stück. Reicht das bis ${goal.name}?`, ["Nein, nicht bis dorthin", "Ja, 1- bis 3-mal", "Ja, mehr als 3-mal"], [story], 0),
      S("Wie viele Stück braucht der Stapel? Gib die Anzahl in Milliarden an.", [story, line("Etwa ", rgap(need, 0, [mr(need * 1000, "Prüfe die Einheit: 1 km sind 1 000 000 mm, und eine Milliarde hat neun Nullen.", 0)], { unit: "Milliarden", width: 8, roundSlack: 1 }))],
        "Wie lang ist die Strecke in Millimetern?", "1 km sind 1 000 000 mm. Wie oft passt die Dicke eines Stücks in die Strecke?",
        [wl("Umrechnen", "Strecke in Millimeter umrechnen.", undefined, [`${fmt(goal.km)} km = ${fmt(goal.km / 1000)} Milliarden mm`]), wl("Teilen", "So oft passt ein Stück hinein.", undefined, [`${fmt(goal.km / 1000)} : ${fmt(item.mm)} ≈ ${fmt(Math.round(need))} Milliarden`])]),
      S(`Auf der Erde leben etwa ${PEOPLE} Milliarden Menschen. Wie oft reicht der Stapel bis ${goal.name}, wenn jeder ${fmt(gift)} Stück gibt? Unter 1 heißt: Er reicht nicht.`,
        [line("Etwa ", rgap(times, 1, [mr(per / gift, "Du hast Bedarf und Vorrat vertauscht.", 0)], { width: 6, roundSlack: 1 }), "-mal")],
        "Wie viele Stück kommen zusammen?", "Teile die gesammelte Anzahl durch die Anzahl, die ein Stapel braucht.",
        [wl("Sammeln", "Menschen mal Stück pro Person.", undefined, [`${PEOPLE} · ${fmt(gift)} = ${fmt(PEOPLE * gift)} Milliarden`]), wl("Vergleichen", "Vorrat durch Bedarf.", undefined, [`${fmt(PEOPLE * gift)} : ${fmt(Math.round(need))} ≈ ${fmt(Math.round(times * 10) / 10)}`])]),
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
