// Klasse 7 · Kapitel 6 Zufall und Wahrscheinlichkeit
// 6.1 Zufallsexperimente und Wahrscheinlichkeit · 6.2 Lange Versuchsreihen · 6.3 Laplace-Wahrscheinlichkeit
// 6.4 Prognosen durch Simulationen. Siehe docs/AUFGABEN-LEITFADEN.md.
//
// Wahrscheinlichkeiten als Zähler/Nenner-Paare (Ergebnis vollständig gekürzt), Dezimalzahlen exakt.
// Versuchsreihen und Simulationen werden mit dem übergebenen rng erzeugt und als Tabelle gezeigt
// (ein interaktives Experimentierfeld gibt es nicht).

import type { BlockDef, Content, Inline, Level, Mistake, PartColor, Rng } from "../types";
import {
  COLOR_NOUN, F, NAMES, complementWrong, joinM, wrongFrac, P, WHEEL_COLORS, binom, choice, dec, dgap, draw, fixedDen, fmt, fr, frChain, fs, gcd, isPrime, joinAnd,
  mistake, multiChoice, multinom, num, pct, percentOf, pfrac, pgap, pick, randInt, range, reduce, sample, shuffle, spread, step,
  twoNames, vulgar, wheel, yesNo, type Draft, type Sector,
} from "./util-f7-k6";
import { keyless } from "@schule/luecken/src/content/helpers";

const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: [1, 2, 3], generate });

/** Step mit zweitem Tipp nach dem ersten Fehler; ergänzt nur das Feld hintRetry */
const retry = (s: ReturnType<typeof step>, hintRetry: string) => ({ ...s, hintRetry });

/** Farbwort im Text → Teilfarbe der Kugeln (Namen wie COLOR_DE im Renderer: coral = rot, cat1 = orange) */
const URN_PC: Record<string, PartColor> = { rot: "coral", blau: "blue", grün: "green", gelb: "yellow", weiß: "white", schwarz: "black", orange: "cat1", grau: "gray" };
/** Bild des Gefäßs mit den Kugeln (Anzahlen stehen im Text; ohne Legende, zählt nicht zum Fingerabdruck) */
const urnPic = (cols: string[], counts: number[], vessel: "urn" | "box", sorted = false): Content =>
  keyless({ t: "chance", devices: [{ k: "urn", vessel, ...(sorted ? { sorted } : {}), balls: cols.map((c, i) => ({ color: URN_PC[c], n: counts[i] })) }] });

/** Wahrscheinlichkeit als Auswahltext: „⅜“ oder „3 von 40“ */
const pText = (n: number, d: number) => vulgar(n, d) ?? `${reduce(n, d)[0]}/${reduce(n, d)[1]}`;

// ===========================================================================
// 6.1 Zufallsexperimente und Wahrscheinlichkeit
// ===========================================================================

// --- zufall-experiment-erkennen -------------------------------------------

const EXP_YES = [
  "Du würfelst mit einem Spielwürfel und notierst die Augenzahl.",
  "Du wirfst eine Münze und schaust, ob Kopf oder Zahl oben liegt.",
  "Du drehst ein Glücksrad mit vier Farben und notierst die Farbe.",
  "Du ziehst blind eine Kugel aus einem Beutel mit roten und blauen Kugeln.",
  "Du ziehst ohne hinzusehen ein Los aus der Lostrommel.",
  "Du ziehst eine Karte aus einem gut gemischten Kartenstapel.",
  "Du wirfst einen Legostein und schaust, auf welcher Seite er liegen bleibt.",
  "Du ziehst blind eine Socke aus einer Schublade mit schwarzen und weißen Socken.",
  "Du wirfst einen Tetraeder-Würfel mit den Zahlen 1 bis 4.",
  "Du ziehst blind einen Namen aus einem Topf mit allen Namen der Klasse.",
  "Du wirfst eine Reißzwecke und schaust, ob sie auf dem Rücken oder auf der Seite landet.",
];
const EXP_NO = [
  "Du lässt eine Kugel los und schaust, ob sie nach unten fällt.",
  "Du legst einen Eiswürfel in die Sonne und schaust, ob er schmilzt.",
  "Du schaust, welcher Wochentag nach einem Montag kommt.",
  "Du rechnest 7 · 8 und notierst das Ergebnis.",
  "Du würfelst mit einem Würfel, auf dem auf jeder Seite eine 5 steht.",
  "Du ziehst eine Kugel aus einem Beutel, in dem nur grüne Kugeln liegen, und notierst die Farbe.",
  "Du wirfst eine Münze, die auf beiden Seiten Kopf zeigt.",
  "Du zählst, wie viele Seiten dein Mathebuch hat.",
  "Du schaust im Kalender nach, wie viele Tage der Februar 2027 hat.",
  "Du stellst ein Glas Wasser ins Gefrierfach und schaust nach einem Tag, ob es gefroren ist.",
];

const ALLTAG_YES = [
  "Aus einem gemischten Kartenspiel wird eine Karte gezogen.",
  "Bei der Lottoziehung wird die erste Kugel gezogen.",
  "Beim Wichteln zieht jedes Kind blind einen Zettel mit einem Namen.",
  "Vor dem Anpfiff wird eine Münze geworfen, wer Anstoß hat.",
  "Beim Spieleabend wird mit zwei Würfeln gewürfelt und die Augensumme notiert.",
  "Am Losstand auf dem Schulfest wird ein Los gezogen.",
  "Die Lehrerin zieht mit geschlossenen Augen ein Namenskärtchen: Wer rechnet vor?",
  "Beim Flaschendrehen wird geschaut, auf wen die Flasche zeigt.",
  "Auf dem Jahrmarkt wird ein Glücksrad gedreht.",
];
const ALLTAG_NO = [
  "Man schaut nach, ob am nächsten Sonntag schulfrei ist.",
  "Man schaut nach, ob Heiligabend in diesem Jahr am 24. Dezember ist.",
  "Man schaut im Kalender nach, wie viele Tage der März hat.",
  "Man rechnet mit dem Taschenrechner 12 : 4.",
  "Man schaut, welche Farbe die Ampel nach Grün zeigt.",
  "Man schaut auf dem Stundenplan nach, welches Fach am Montag in der ersten Stunde ist.",
  "Man misst, bei wie viel Grad Celsius Eis schmilzt.",
  "Man zählt, wie viele Beine eine Spinne hat.",
];

const MERKMAL = [
  "Das Ergebnis steht schon vorher fest.",
  "Man kann die möglichen Ergebnisse nicht vorher angeben.",
  "Nichts fehlt – es ist ein Zufallsexperiment.",
];
const GRENZ: { text: string; answer: number; why: string }[] = [
  { text: "Ein Würfel trägt auf allen sechs Seiten die Zahl 4. Du würfelst und notierst die Zahl.", answer: 0, why: "Es kann nur die 4 fallen – das Ergebnis steht fest." },
  { text: "Eine Münze hat auf beiden Seiten Zahl. Du wirfst sie und notierst die Seite.", answer: 0, why: "Es kann nur Zahl fallen – das Ergebnis steht fest." },
  { text: "In einem Beutel liegen nur gelbe Kugeln. Du ziehst eine und notierst die Farbe.", answer: 0, why: "Es kann nur Gelb gezogen werden – das Ergebnis steht fest." },
  { text: "Ein Glücksrad hat nur blaue Felder. Du drehst es und notierst die Farbe.", answer: 0, why: "Es kann nur Blau kommen – das Ergebnis steht fest." },
  { text: "Du fragst ein zufällig ausgewähltes Kind, was es heute Nacht geträumt hat.", answer: 1, why: "Man kann vorher nicht alle möglichen Träume aufzählen." },
  { text: "Du fragst einen Gast auf dem Schulfest, wie sein Lieblingsessen heißt.", answer: 1, why: "Man kann vorher nicht alle möglichen Antworten aufzählen." },
  { text: "Du fragst eine Person am Bahnhof, wie ihr Haustier heißt.", answer: 1, why: "Man kann vorher nicht alle möglichen Namen aufzählen." },
  { text: "Die Lehrerin ruft in der Reihenfolge der Klassenliste auf. Du schaust, wer nach Anna drankommt.", answer: 0, why: "Mit der Klassenliste weiß man vorher, wer drankommt." },
  { text: "Du schaust nach, welcher Wochentag morgen ist.", answer: 0, why: "Den Wochentag von morgen kennt man vorher." },
  { text: "Du ziehst die oberste Karte von einem Stapel, den du gerade offen sortiert hast.", answer: 0, why: "Du weißt, welche Karte oben liegt." },
  { text: "Du schaust auf dem Stundenplan nach, welches Fach am Dienstag in der dritten Stunde ist.", answer: 0, why: "Das steht vorher fest." },
  { text: "Ein Marmeladenbrot fällt vom Tisch. Du schaust, ob es auf der Marmeladenseite landet.", answer: 2, why: "Zwei mögliche Ergebnisse, vorher bekannt, nicht vorhersagbar – auch wenn sie nicht gleich wahrscheinlich sind." },
  { text: "Eine Reißzwecke wird geworfen. Du schaust, ob sie auf dem Rücken oder auf der Seite landet.", answer: 2, why: "Zwei mögliche Ergebnisse, vorher bekannt, nicht vorhersagbar." },
  { text: "Beim Training schießt Jana einen Elfmeter. Du notierst: Tor oder kein Tor.", answer: 2, why: "Zwei mögliche Ergebnisse, vorher bekannt, nicht sicher vorhersagbar – auch wenn Jana gut schießt." },
  { text: "Der VfL spielt am Samstag. Du notierst: Sieg, Unentschieden oder Niederlage.", answer: 2, why: "Drei mögliche Ergebnisse, vorher bekannt, nicht sicher vorhersagbar – also ein Zufallsexperiment." },
  { text: "Ein Kronkorken wird geworfen. Du schaust, ob die Zacken nach oben oder nach unten zeigen.", answer: 2, why: "Zwei mögliche Ergebnisse, vorher bekannt, nicht vorhersagbar." },
];

const experimentErkennen = block("zufall-experiment-erkennen", (level, rng) => {
  if (level === 1) {
    const nYes = randInt(rng, 1, 3);
    const yes = sample(rng, EXP_YES, nYes);
    const no = sample(rng, EXP_NO, 4 - nYes);
    return {
      steps: [retry(step("Welche Vorgänge sind Zufallsexperimente? Wähle alle aus.", [multiChoice(rng, yes, no)],
        "Bei welchen der vier Vorgänge sind zwei verschiedene Ausgänge möglich und vorher offen?",
        `Zufallsexperiment${yes.length > 1 ? "e" : ""}: ${yes.map((s) => "„" + s + "“").join(" ")} Bei den anderen steht das Ergebnis vorher fest oder es gibt nur ein Ergebnis.`),
      `Ein Vorgang mit festem Ergebnis ist kein Zufallsexperiment. Prüfe die übrigen mit derselben Frage.`)],
    };
  }
  if (level === 2) {
    const nYes = randInt(rng, 1, 3);
    const rows = shuffle(rng, [...sample(rng, ALLTAG_YES, nYes).map((t) => ({ t, y: true })), ...sample(rng, ALLTAG_NO, 4 - nYes).map((t) => ({ t, y: false }))]);
    return {
      steps: [retry(step("Ist das ein Zufallsexperiment? Wähle ja oder nein.", [
        { t: "table", head: [["Vorgang"], ["Zufallsexperiment?"]], rows: rows.map((r) => [[r.t], [yesNo(r.y)]]) },
      ], "Nimm dir die vier Zeilen einzeln vor: Steht das Ergebnis dort schon vorher fest?",
      `Zufallsexperiment: ${rows.filter((r) => r.y).map((r) => "„" + r.t + "“").join(" ")} Bei den anderen steht das Ergebnis vorher fest.`),
      `Bei „${rows[0].t}“ ${rows[0].y ? "sind mehrere Ausgänge offen" : "steht das Ergebnis vorher fest"}. Prüfe die nächste Zeile genauso.`)],
    };
  }
  const [a, b] = draw(() => sample(rng, GRENZ, 2), (x) => x[0].answer !== x[1].answer);
  const opts = (c: typeof a): Content => ({ t: "choice", options: MERKMAL, answer: [c.answer] });
  const firstVerdict = a.answer === 0 ? "Das Ergebnis steht vorher fest" : a.answer === 1 ? "Man kann die möglichen Ergebnisse nicht vorher angeben" : "Es gibt mehrere mögliche Ergebnisse, die vorher offen sind";
  return {
    steps: [retry(step("Was trifft auf den Vorgang zu? Entscheide für beide Vorgänge.", [
      P({ bold: "1) " }, a.text), opts(a), P({ bold: "2) " }, b.text), opts(b),
    ], "Nummer 1: Steht das Ergebnis schon vorher fest, oder sind mehrere Ausgänge offen? Prüfe Nummer 2 genauso.",
    `1) ${a.why} 2) ${b.why}`),
    `Nummer 1: ${firstVerdict}, also ${a.answer === 2 ? "ein Zufallsexperiment" : "kein Zufallsexperiment"}. Prüfe Nummer 2 mit derselben Frage.`)],
  };
});

// --- zufall-ergebnisse -----------------------------------------------------

const COLOR_WORDS = ["rot", "blau", "grün", "gelb", "weiß", "schwarz"];
const COLOR_ADJ: Record<string, string> = { rot: "rote", blau: "blaue", grün: "grüne", gelb: "gelbe", weiß: "weiße", schwarz: "schwarze" };

function ergebnisse1(rng: Rng): Draft {
  const kind = pick(rng, ["wuerfel", "tetra", "okta", "rad", "rad", "urne", "urne"] as const);
  const name = pick(rng, NAMES);
  if (kind === "rad") {
    const nF = randInt(rng, 4, 6);
    const distinct = randInt(rng, 2, Math.min(4, nF - 1));
    const labels = shuffle(rng, range(1, 9)).slice(0, distinct).map(String);
    const fields = shuffle(rng, [...labels, ...Array.from({ length: nF - distinct }, () => pick(rng, labels))]);
    const cols = sample(rng, WHEEL_COLORS, 3);
    const sectors: Sector[] = fields.map((l, i) => ({ color: cols[i % 3], label: l }));
    const wrong = sample(rng, range(1, 9).map(String).filter((x) => !labels.includes(x)), randInt(rng, 1, 2));
    const multiLabel = labels.find((l) => fields.filter((f) => f === l).length > 1);
    return {
      context: "glücksrad",
      intro: [P(`${name} dreht das Glücksrad und notiert die Zahl, auf die der Zeiger zeigt.`), wheel(sectors)],
      steps: [retry(step("Welche Ergebnisse sind möglich? Wähle alle aus und gib ihre Anzahl an.", [
        multiChoice(rng, [...labels].sort(), wrong),
        P("Anzahl der möglichen Ergebnisse: ", num(distinct, { mistakes: [mistake(nF, "Das ist die Anzahl der Felder. Gleiche Zahlen sind dasselbe Ergebnis.")] })),
      ], `Auf dem Rad stehen ${nF} Felder, einige mit derselben Zahl. Zählt jedes Feld oder jede Zahl?`,
      `Mögliche Ergebnisse: ${[...labels].sort().join(", ")} – das sind ${distinct}.`),
      multiLabel
        ? `Die ${multiLabel} steht auf mehr als einem Feld. Zähle sie trotzdem nur einmal und prüfe die anderen Zahlen genauso.`
        : `Mehrere Felder können dieselbe Zahl tragen. Zähle jede Zahl nur einmal und prüfe die anderen Zahlen genauso.`)],
    };
  }
  if (kind === "urne") {
    const k = randInt(rng, 2, 4);
    const cols = sample(rng, COLOR_WORDS, k);
    const counts = cols.map(() => randInt(rng, 1, 6));
    const total = counts.reduce((x, y) => x + y, 0);
    const wrong = sample(rng, COLOR_WORDS.filter((c) => !cols.includes(c)), 2);
    const desc = joinAnd(cols.map((c, i) => `${counts[i]} ${COLOR_ADJ[c]}`));
    return {
      context: "urne",
      intro: [P(`In einem Beutel liegen Kugeln: ${desc}. ${name} zieht blind eine Kugel und notiert ihre Farbe.`)],
      steps: [retry(step("Welche Ergebnisse sind möglich? Wähle alle aus und gib ihre Anzahl an.", [
        multiChoice(rng, cols, wrong),
        P("Anzahl der möglichen Ergebnisse: ", num(k, { mistakes: [mistake(total, "Das ist die Anzahl der Kugeln. Notiert wird nur die Farbe.")] })),
      ], `Im Beutel liegen ${total} Kugeln. Zählt beim Ziehen die Kugel oder ihre Farbe?`,
      `Mögliche Ergebnisse: ${cols.join(", ")} – das sind ${k}.`),
      `${COLOR_ADJ[cols[0]]} Kugeln zählen als ein Ergebnis, auch wenn es mehrere sind. Prüfe die nächste Farbe genauso.`)],
    };
  }
  const n = kind === "wuerfel" ? 6 : kind === "tetra" ? 4 : 8;
  const what = kind === "wuerfel" ? "einen Spielwürfel" : kind === "tetra" ? "einen Tetraeder-Würfel (vier Flächen mit 1 bis 4)" : "einen Oktaeder-Würfel (acht Flächen mit 1 bis 8)";
  const variant = pick(rng, ["zahl", "gerade", "groesser"] as const);
  if (variant === "zahl") {
    const all = range(1, n).map(String);
    const shown = sample(rng, all, Math.min(n, randInt(rng, 3, 5)));
    const wrong = sample(rng, ["0", String(n + 1), String(n + 2), "12"].filter((x) => !all.includes(x)), 2);
    return {
      context: "würfel",
      intro: [P(`${name} wirft ${what} und notiert die Augenzahl.`)],
      steps: [retry(step("Welche dieser Zahlen sind mögliche Ergebnisse? Wähle alle aus und gib die Anzahl aller möglichen Ergebnisse an.", [
        multiChoice(rng, shown.sort((x, y) => +x - +y), wrong),
        P("Anzahl aller möglichen Ergebnisse: ", num(n)),
      ], `Kann die Zahl ${wrong[0]} auf diesem Würfel fallen? Welche Zahlen gehen dann noch?`, `Mögliche Ergebnisse: 1 bis ${n} – das sind ${n}.`),
      `Die ${wrong[0]} steht nicht auf dem Würfel, sie ist also kein mögliches Ergebnis. Prüfe die übrigen Zahlen mit derselben Frage.`)],
    };
  }
  const opts = variant === "gerade" ? ["gerade", "ungerade"] : [`größer als ${n / 2}`, `nicht größer als ${n / 2}`];
  const wrong = variant === "gerade" ? ["größer als " + (n / 2)] : ["gerade"];
  return {
    context: "würfel",
    intro: [P(`${name} wirft ${what} und notiert nur, ob die Augenzahl ${variant === "gerade" ? "gerade oder ungerade ist" : `größer als ${n / 2} ist oder nicht`}.`)],
    steps: [retry(step("Welche Ergebnisse notiert " + name + "? Wähle alle aus und gib ihre Anzahl an.", [
      multiChoice(rng, opts, [...wrong, String(n)]),
      P("Anzahl der möglichen Ergebnisse: ", num(2, { mistakes: [mistake(n, `So viele Augenzahlen gibt es. ${name} notiert aber nur zwei Möglichkeiten.`)] })),
    ], `Der Würfel zeigt ${n} verschiedene Zahlen. Notiert ${name} die Zahl selbst oder nur, ob sie ${variant === "gerade" ? "gerade oder ungerade ist" : `größer als ${n / 2} ist`}?`, `${name} notiert nur „${opts[0]}“ oder „${opts[1]}“ – 2 Ergebnisse.`),
    `Die 1 gehört zu „${opts[1]}“, weil sie ${variant === "gerade" ? "ungerade ist" : "nicht zu den großen Zahlen gehört"}. Prüfe die nächste Zahl genauso.`)],
  };
}

interface Erg2 { ctx: string; intro: string; outcomes: string[]; pool: string[]; count: number; mistakes: Mistake[]; hint: string; explain1: string; explain: string }

function ergebnisse2(rng: Rng): Draft {
  const name = pick(rng, NAMES);
  const cases: (() => Erg2)[] = [
    () => ({ ctx: "zwei Münzen Anzahl", intro: `${name} wirft zwei Münzen und zählt, wie oft Zahl oben liegt.`, outcomes: ["0", "1", "2"], pool: ["3", "4"], count: 3,
      mistakes: [mistake(4, "Du hast KZ und ZK einzeln gezählt. Hier zählt nur, wie oft Zahl fällt.")], hint: `Zählt ${name} die Reihenfolgen oder nur, wie oft Zahl fällt?`, explain1: "Notiert wird nur, wie oft Zahl fällt – auch 0-mal ist ein mögliches Ergebnis.", explain: "Zahl fällt 0-, 1- oder 2-mal: 3 Ergebnisse." }),
    () => ({ ctx: "drei Münzen Anzahl", intro: `${name} wirft drei Münzen und zählt, wie oft Kopf oben liegt.`, outcomes: ["0", "1", "2", "3"], pool: ["4", "6"], count: 4,
      mistakes: [mistake(8, "Du hast die Reihenfolgen gezählt. Hier zählt nur, wie oft Kopf fällt."), mistake(3, "Kopf kann auch gar nicht fallen – denk an die 0.")], hint: `Bei drei Münzen: Zählt ${name} die Reihenfolge oder nur, wie oft Kopf fällt?`, explain1: "Notiert wird nur, wie oft Kopf fällt – auch 0-mal ist möglich, und die Reihenfolge spielt keine Rolle.", explain: "Kopf fällt 0-, 1-, 2- oder 3-mal: 4 Ergebnisse." }),
    () => ({ ctx: "zwei Münzen Reihenfolge", intro: `${name} wirft eine Münze zweimal und notiert die Reihenfolge, z. B. KZ für erst Kopf, dann Zahl.`, outcomes: ["KK", "KZ", "ZK", "ZZ"], pool: ["K", "KKZ", "ZKZ"], count: 4,
      mistakes: [mistake(3, "KZ und ZK sind verschiedene Reihenfolgen.")], hint: `Zählt bei ${name}s zwei Würfen KZ und ZK als dasselbe Ergebnis?`, explain1: "Die Reihenfolge zählt: Erst Kopf, dann Zahl ist ein anderes Ergebnis als erst Zahl, dann Kopf.", explain: "KK, KZ, ZK, ZZ: 4 Ergebnisse." }),
    () => ({ ctx: "augensumme", intro: `${name} würfelt mit zwei Spielwürfeln und notiert die Augensumme.`, outcomes: ["2", "7", "12"], pool: ["1", "13", "0"], count: 11,
      mistakes: [mistake(12, "Die Summe 1 ist nicht möglich – die kleinste Summe ist 1 + 1."), mistake(36, "36 ist die Anzahl der Würfelpaare. Notiert wird nur die Summe.")], hint: `Nimm ${name}s kleinste Augensumme: Welche zwei Zahlen ergeben sie?`, explain1: "Die kleinste Summe ist 1 + 1, die größte 6 + 6. Dazwischen ist jede Summe möglich.", explain: "Summen von 2 bis 12: 11 Ergebnisse." }),
    () => ({ ctx: "differenz", intro: `${name} würfelt mit zwei Spielwürfeln und notiert den Unterschied der Augenzahlen (größere minus kleinere).`, outcomes: ["0", "3", "5"], pool: ["6", "7"], count: 6,
      mistakes: [mistake(5, "Auch der Unterschied 0 ist möglich, wenn beide Würfel gleich zeigen.")], hint: "Bei einem Pasch zeigen beide Würfel dieselbe Zahl. Welcher Unterschied entsteht dann?", explain1: "Auch der Unterschied 0 ist möglich – dann zeigen beide Würfel dieselbe Zahl.", explain: "Unterschiede 0, 1, 2, 3, 4, 5: 6 Ergebnisse." }),
    () => ({ ctx: "tetraeder summe", intro: `${name} wirft zwei Tetraeder-Würfel (Zahlen 1 bis 4) und notiert die Augensumme.`, outcomes: ["2", "5", "8"], pool: ["1", "9", "10"], count: 7,
      mistakes: [mistake(16, "16 ist die Anzahl der Paare. Notiert wird nur die Summe."), mistake(8, "Die Summe 1 ist nicht möglich – die kleinste Summe ist 2.")], hint: "Welche kleinste und größte Summe können zwei Tetraeder mit 1 bis 4 ergeben?", explain1: "Die kleinste Summe ist 1 + 1, die größte 4 + 4. Dazwischen ist jede Summe möglich.", explain: "Summen von 2 bis 8: 7 Ergebnisse." }),
    () => ({ ctx: "münze und würfel", intro: `${name} wirft eine Münze und einen Spielwürfel und notiert beides, z. B. K3.`, outcomes: ["K1", "Z6", "K6"], pool: ["K7", "Z0", "KZ"], count: 12,
      mistakes: [mistake(8, "6 + 2 ist falsch: Zu jeder Münzseite gehören alle 6 Augenzahlen."), mistake(6, "Zu jeder Augenzahl gibt es zwei Münzseiten.")], hint: "Was gehört zu Kopf: nur eine Möglichkeit oder alle sechs Augenzahlen?", explain1: "Zu jeder der beiden Münzseiten gehören alle sechs Augenzahlen.", explain: "2 · 6 = 12 Ergebnisse (K1 … K6, Z1 … Z6)." }),
    () => ({ ctx: "höhere augenzahl", intro: `${name} würfelt mit zwei Spielwürfeln und notiert die größere der beiden Augenzahlen.`, outcomes: ["1", "4", "6"], pool: ["0", "7", "12"], count: 6,
      mistakes: [mistake(5, "Auch 1 ist möglich – wenn beide Würfel eine 1 zeigen.")], hint: "Können beide Würfel eine 1 zeigen? Was wäre dann die größere Augenzahl?", explain1: "Auch 1 ist möglich – wenn beide Würfel eine 1 zeigen.", explain: "Die größere Augenzahl ist 1, 2, 3, 4, 5 oder 6: 6 Ergebnisse." }),
  ];
  const c = pick(rng, cases)();
  const correct = c.outcomes.length > 3 ? sample(rng, c.outcomes, randInt(rng, 2, c.outcomes.length)) : c.outcomes;
  const wrong = sample(rng, c.pool, randInt(rng, 1, Math.min(2, c.pool.length)));
  const countHint = c.ctx === "zwei Münzen Anzahl" ? "Beginne bei 0-mal Zahl: Welche Anzahlen von Zahl sind bei zwei Münzen möglich?"
    : c.ctx === "drei Münzen Anzahl" ? "Beginne bei 0-mal Kopf: Welche Anzahlen von Kopf sind bei drei Münzen möglich?"
    : c.ctx === "zwei Münzen Reihenfolge" ? "Schreibe die Fälle der Reihe nach auf: erst KK und KZ, dann ZK und ZZ. Wie viele sind das?"
    : c.ctx === "augensumme" ? "Von welcher kleinsten bis zu welcher größten Summe reichen zwei Spielwürfel?"
    : c.ctx === "differenz" ? "Welche Unterschiede können zwei Spielwürfel haben: von 0 bis wohin?"
    : c.ctx === "tetraeder summe" ? "Von welcher kleinsten bis zu welcher größten Summe reichen zwei Tetraeder?"
    : c.ctx === "münze und würfel" ? "Zu jeder Münzseite gehören sechs Augenzahlen. Wie viele Ergebnisse sind das für beide Seiten?"
    : "Welche größere Augenzahl ergibt sich, wenn beide Würfel eine 1 zeigen? Und wenn einer eine 6 zeigt?";
  const retryFirst = c.ctx === "zwei Münzen Anzahl" ? "Beginne mit 0-mal Zahl: Das geht, wenn beide Münzen Kopf zeigen. Prüfe dann 1-mal Zahl."
    : c.ctx === "drei Münzen Anzahl" ? "Beginne mit 0-mal Kopf: Das geht, wenn alle drei Münzen Zahl zeigen. Prüfe dann 1-mal Kopf."
    : c.ctx === "zwei Münzen Reihenfolge" ? "Beginne mit KK. Beim zweiten Wurf kommt K oder Z dazu, also KK und KZ."
    : c.ctx === "augensumme" ? "Die kleinste Summe ist 1 + 1 = 2. Prüfe dann jede angebotene Zahl: Lässt sie sich mit zwei Spielwürfeln erreichen?"
    : c.ctx === "tetraeder summe" ? "Die kleinste Summe ist 1 + 1 = 2. Prüfe dann jede angebotene Zahl: Lässt sie sich mit zwei Tetraeder-Würfeln erreichen?"
    : c.ctx === "differenz" ? "Der Unterschied 0 entsteht bei einem Pasch. Prüfe dann den Unterschied 1."
    : c.ctx === "münze und würfel" ? "Zu Kopf gehören alle sechs Augenzahlen, also K1 bis K6. Prüfe dann die Seite Zahl."
    : "Wenn beide Würfel eine 1 zeigen, ist die größere Augenzahl 1. Prüfe dann jede angebotene Zahl: Kann sie als größere Augenzahl vorkommen?";
  const retryCount = c.ctx === "zwei Münzen Anzahl" ? "Beginne bei 0-mal Zahl: Das geht, wenn beide Münzen Kopf zeigen. Prüfe dann 1-mal Zahl und zähle die übrigen Anzahlen selbst."
    : c.ctx === "drei Münzen Anzahl" ? "Beginne bei 0-mal Kopf: Dafür zeigen alle drei Münzen Zahl. Prüfe dann 1-mal Kopf und zähle die übrigen Anzahlen selbst."
    : c.ctx === "zwei Münzen Reihenfolge" ? "Beginne mit KK und KZ. Prüfe dann die Fälle, die mit Z beginnen, und zähle sie selbst."
    : c.ctx === "augensumme" || c.ctx === "tetraeder summe" ? "Die kleinste Summe ist 1 + 1 = 2. Prüfe dann die 3 und zähle bis zur größten Summe weiter."
    : c.ctx === "differenz" ? "Der kleinste Unterschied ist 0, wenn beide Würfel gleich zeigen. Prüfe dann den Unterschied 1."
    : c.ctx === "münze und würfel" ? "Zu Kopf gehören die sechs Ergebnisse K1 bis K6. Prüfe dann die Seite Zahl genauso."
    : "Wenn beide Würfel eine 1 zeigen, ist die größere Augenzahl 1. Zähle dann die möglichen Werte bis zur größten Augenzahl weiter.";
  return {
    context: c.ctx,
    intro: [P(c.intro)],
    steps: [
      retry(step("Welche dieser Ergebnisse sind möglich? Wähle alle aus.", [multiChoice(rng, correct, wrong)], c.hint, c.explain1), retryFirst),
      retry(step("Wie viele mögliche Ergebnisse gibt es insgesamt?", [P("Anzahl: ", num(c.count, { mistakes: c.mistakes }))], countHint, c.explain), retryCount),
    ],
  };
}

/** alle Farbzusammenstellungen (ungeordnet) beim gleichzeitigen Ziehen von k Kugeln aus nCol Farben */
function combos(nCol: number, k: number): number[][] {
  const out: number[][] = [];
  const rec = (i: number, left: number, cur: number[]) => {
    if (i === nCol - 1) { out.push([...cur, left]); return; }
    for (let c = left; c >= 0; c--) { cur.push(c); rec(i + 1, left - c, cur); cur.pop(); }
  };
  rec(0, k, []);
  return out;
}

function ergebnisse3(rng: Rng): Draft {
  const k = pick(rng, [3, 3, 2]);
  const nCol = k === 3 ? 3 : pick(rng, [3, 4]);
  const cols = sample(rng, COLOR_WORDS, nCol);
  const avail = draw(() => cols.map(() => randInt(rng, 1, 4)), (a) => a.reduce((x, y) => x + y, 0) >= k + 2 && a.some((x) => x < k));
  const all = combos(nCol, k);
  const ok = (m: number[]) => m.every((x, i) => x <= avail[i]);
  const feasible = all.filter(ok);
  const label = (m: number[]) => m.flatMap((x, i) => Array.from({ length: x }, () => cols[i])).join(", ");
  const infeasible = all.filter((m) => !ok(m));
  const showOk = sample(rng, feasible, Math.min(feasible.length, randInt(rng, 2, 4)));
  const showBad = sample(rng, infeasible, Math.min(infeasible.length, randInt(rng, 1, 2)));
  const desc = joinAnd(cols.map((c, i) => `${avail[i]} ${COLOR_ADJ[c]}`));
  const ordered = cols.length ** k;
  const name = pick(rng, NAMES);
  const badFirst = showBad[0];
  const bi = badFirst.findIndex((x, i) => x > avail[i]);
  return {
    context: "kugeln gleichzeitig",
    // Kugeln nach Farbe geordnet: zeigt die Anteile, ohne zum Abzählen der Kombinationen zu verleiten
    intro: [P(`In einer Schüssel liegen Kugeln: ${desc}. ${name} zieht blind ${k === 3 ? "drei" : "zwei"} Kugeln gleichzeitig und notiert die Farben.`), urnPic(cols, avail, "box", true)],
    steps: [
      retry(step("Welche Farbzusammenstellungen können vorkommen? Wähle alle aus.", [multiChoice(rng, showOk.map(label), showBad.map(label))],
        `In der Schüssel liegen ${desc}. Reicht das für die gewählte Zusammenstellung?`, `Nicht möglich ist, was mehr Kugeln einer Farbe braucht, als da sind: ${showBad.map(label).map((s) => "„" + s + "“").join(", ")}.`),
      `„${label(badFirst)}“ ist nicht möglich: Dafür bräuchte man ${badFirst[bi]} ${COLOR_ADJ[cols[bi]]} Kugeln, es ${avail[bi] === 1 ? "ist" : "sind"} nur ${avail[bi]}. Prüfe die nächste Zusammenstellung genauso.`),
      retry(step("Wie viele verschiedene Farbzusammenstellungen gibt es insgesamt?", [P("Anzahl: ", num(feasible.length, {
        mistakes: [
          ...(all.length !== feasible.length ? [mistake(all.length, "Nicht jede Zusammenstellung ist möglich – schau, wie viele Kugeln jeder Farbe da sind.")] : []),
          mistake(ordered, "Die Kugeln werden gleichzeitig gezogen – die Reihenfolge spielt keine Rolle."),
        ],
      }))], `${avail[0] === 1 ? "Reicht" : "Reichen"} die ${avail[0]} ${COLOR_ADJ[cols[0]]} ${avail[0] === 1 ? "Kugel" : "Kugeln"} für ${k} gleiche? Prüfe so jede Farbe und zähle dann die möglichen Zusammenstellungen.`,
      `Mögliche Zusammenstellungen: ${feasible.map(label).join(" | ")} – das sind ${feasible.length}.`),
      `${k === 3 ? "Zähle zuerst die Zusammenstellungen aus drei gleichen Farben. Nimm dann die gemischten dazu." : "Zähle zuerst die Zusammenstellungen mit zwei gleichen Kugeln. Nimm dann die gemischten dazu."}`),
    ],
  };
}

const ergebnisseBlock = block("zufall-ergebnisse", (level, rng) => (level === 1 ? ergebnisse1(rng) : level === 2 ? ergebnisse2(rng) : ergebnisse3(rng)));

// --- wkt-gluecksrad --------------------------------------------------------

/** Fehler „nur mit den anderen Feldern verglichen“ bzw. „Felder statt gleich großer Teile gezählt“ als Bruch-Paare */
function wheelMistakes(k: number, n: number, fields?: { k: number; n: number }): { num: Mistake[]; den: Mistake[] } {
  const parts: { num: Mistake[]; den: Mistake[] }[] = [];
  if (fields && fields.k * n !== k * fields.n) parts.push(wrongFrac(fields.k, fields.n, "Die Felder sind unterschiedlich groß. Zähle gleich große Teile, nicht Felder."));
  if (n - k > 0 && n - k !== k) parts.push(wrongFrac(k, n - k, "Teile durch die Anzahl aller Teile des Rads, nicht nur der anderen."));
  return joinM(...parts);
}

/** Kürzel im Feld, damit die Farbe nicht nur am Farbton erkennbar ist */
const COLOR_TAG: Record<PartColor, string> = { green: "Gr", coral: "Or", blue: "Bl", yellow: "Ge", purple: "Li", gray: "", white: "", black: "Sw", cat1: "Or", cat2: "Hb", cat3: "Bl", cat4: "Ge", cat5: "Ro", cat6: "" };
const legend = (cols: PartColor[]) => "Kürzel: " + [...new Set(cols)].map((c) => `${COLOR_TAG[c]} = ${COLOR_NOUN[c]}`).join(", ") + ".";
const tagged = (c: PartColor, weight?: number): Sector => ({ color: c, label: COLOR_TAG[c], ...(weight && weight !== 1 ? { weight } : {}) });

const gluecksrad = block("wkt-gluecksrad", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const n = pick(rng, [2, 3, 3, 4, 4, 4]);
    const nCol = n === 2 ? 2 : randInt(rng, 2, Math.min(3, n));
    const cols = sample(rng, WHEEL_COLORS, nCol);
    const fields = draw(() => Array.from({ length: n }, (_, i) => (i < nCol ? cols[i] : pick(rng, cols))), () => true);
    const sectors = spread(rng, fields, (c) => c).map((c) => tagged(c));
    const target = pick(rng, cols);
    const k = fields.filter((c) => c === target).length;
    const m = wheelMistakes(k, n);
    return {
      context: "glücksrad",
      intro: [P(`${name} dreht das Glücksrad. Alle Felder sind gleich groß. ${legend(cols)}`), wheel(sectors)],
      steps: [retry(step(`Mit welcher Wahrscheinlichkeit bleibt der Zeiger auf ${COLOR_NOUN[target]} stehen?`, [
        P(`P(${COLOR_NOUN[target]}) = `, pfrac(k, n, m)),
      ], `Das Rad hat ${n} gleich große Felder. Wie viele davon sind ${COLOR_NOUN[target].toLowerCase()}?`,
      `${k} von ${n} gleich großen Feldern: P(${COLOR_NOUN[target]}) = ${frChain(k, n)}`),
      `Zähle zuerst die Felder mit „${COLOR_TAG[target]}“ auf dem Rad. Diese Zahl kommt in den Zähler, alle Felder des Rads in den Nenner.`)],
    };
  }
  if (level === 2) {
    const pattern = pick(rng, [[4, 2, 1, 1], [4, 2, 2], [2, 2, 2, 1, 1], [4, 1, 1, 2], [2, 4, 1, 1]]);
    const cols = sample(rng, WHEEL_COLORS, pattern.length);
    const order = shuffle(rng, pattern.map((w, i) => ({ w, c: cols[i] })));
    const sectors: Sector[] = order.map((f) => tagged(f.c, f.w));
    // Felder zählen (1 von m) darf nicht zufällig den richtigen Wert liefern
    const t = draw(() => pick(rng, order), (f) => f.w * pattern.length !== 8);
    const perc = (t.w * 100) / 8;
    const m = wheelMistakes(t.w, 8, { k: 1, n: pattern.length });
    const sizeName = (w: number) => (w === 4 ? "halbes Rad" : w === 2 ? "Viertel" : "Achtel");
    const sizeLegend = "Kürzel: " + order.map((f) => `${COLOR_TAG[f.c]} = ${COLOR_NOUN[f.c]} (${sizeName(f.w)})`).join(", ") + ".";
    return {
      context: "glücksrad",
      intro: [P(`${name} dreht das Glücksrad. Die großen Felder sind doppelt so groß wie die kleinen. ${sizeLegend}`), wheel(sectors)],
      steps: [retry(step(`Mit welcher Wahrscheinlichkeit bleibt der Zeiger auf ${COLOR_NOUN[t.c]} stehen? Gib sie als Bruch und in Prozent an.`, [
        P(`P(${COLOR_NOUN[t.c]}) = `, pfrac(t.w, 8, m), " = ", pgap(perc, { mistakes: [mistake(t.w, "Rechne den Bruch in Prozent um: Das ganze Rad sind 100 %.")] })),
      ], `In das ganze Rad passen 8 kleine Felder. Wie viele davon sind ${COLOR_NOUN[t.c]}?`,
      `Das Feld ist ${fr(t.w, 8)} des Rads: P(${COLOR_NOUN[t.c]}) = ${fr(t.w, 8)} = ${pct(perc)}`),
      `Jedes kleine Feld ist ein Achtel${t.w === 4 ? ", das halbe Rad vier Achtel" : ", ein großes Feld zwei Achtel"}. Zähle die Achtel von ${COLOR_NOUN[t.c]} zusammen.`)],
    };
  }
  // Stufe 3: mehrere Felder derselben Farbe, auch „nicht …“
  const total = pick(rng, [8, 8, 12]);
  const not = rng() < 0.5;
  // Felder zählen statt Teile darf nicht zufällig den richtigen Wert liefern
  const okTarget = (fs2: { w: number; c: PartColor }[], c: PartColor) => {
    const kk = fs2.filter((f) => (f.c === c) !== not).reduce((a, f) => a + f.w, 0);
    const fk = fs2.filter((f) => (f.c === c) !== not).length;
    return fk * total !== kk * fs2.length;
  };
  const { fields, cols, target } = draw(() => {
    const ws: number[] = [];
    let s = 0;
    while (s < total) { const w = Math.min(total - s, pick(rng, [1, 1, 2])); ws.push(w); s += w; }
    const cs = sample(rng, WHEEL_COLORS, 3);
    const fc = ws.map((_, i) => (i < 3 ? cs[i] : pick(rng, cs)));
    const fs2 = ws.map((w, i) => ({ w, c: fc[i] }));
    const multi = cs.filter((c) => fc.filter((f) => f === c).length >= 2);
    const t = pick(rng, multi.length && rng() < 0.7 ? multi : cs);
    return { fields: fs2, cols: cs, target: t };
  }, (x) => x.fields.length >= 5 && x.fields.length <= 8 && x.fields.some((f) => f.w === 2) && x.cols.some((c) => x.fields.filter((f) => f.c === c).length >= 2) && okTarget(x.fields, x.target));
  const arranged = spread(rng, fields, (f) => f.c);
  const sectors: Sector[] = arranged.map((f) => tagged(f.c, f.w));
  const kT = fields.filter((f) => f.c === target).reduce((a, f) => a + f.w, 0);
  const k = not ? total - kT : kT;
  const fieldsK = fields.filter((f) => (f.c === target) !== not).length;
  const m = wheelMistakes(k, total, { k: fieldsK, n: fields.length });
  if (not && kT !== k) { const w = complementWrong(kT, total, `Das ist die Wahrscheinlichkeit für ${COLOR_NOUN[target]}. Gefragt ist: nicht ${COLOR_NOUN[target]}.`); m.num.unshift(...w.num); m.den.unshift(...w.den); }
  const perc = percentOf(k, total);
  const ev = not ? `nicht ${COLOR_NOUN[target]}` : COLOR_NOUN[target];
  const unit = total === 8 ? "Achtel" : "Zwölftel";
  return {
    context: "glücksrad",
    intro: [P(`${name} dreht das Glücksrad. Die großen Felder sind doppelt so groß wie die kleinen. ${legend(cols)}`), wheel(sectors)],
    steps: [retry(step(`Mit welcher Wahrscheinlichkeit bleibt der Zeiger ${not ? "nicht auf " + COLOR_NOUN[target] : "auf " + COLOR_NOUN[target]} stehen?${perc !== null ? " Gib sie als Bruch und in Prozent an." : ""}`, [
      P(`P(${ev}) = `, pfrac(k, total, m), ...(perc !== null ? [" = ", pgap(perc)] : [])),
    ], `Das Rad hat ${total} gleiche Teile, jedes kleine Feld ist ein ${unit}. Wie viele ${unit} gehören zu „${ev}“?`,
    `${ev}: ${k} von ${total} ${unit}n → P(${ev}) = ${frChain(k, total)}${perc !== null ? " = " + pct(perc) : ""}`),
    `Zähle zuerst die ${unit} zu „${ev}“. Diese Zahl kommt in den Zähler, alle ${unit} des Rads in den Nenner.`)],
  };
});

// --- wkt-gluecksrad-faerben -------------------------------------------------

/** Wahrscheinlichkeit k/n in einer zufälligen Schreibweise (Bruch, Dezimalzahl, Prozent) */
function probInline(rng: Rng, k: number, n: number, forms: ("frac" | "dec" | "pct")[] = ["frac", "dec", "pct"]): Inline {
  const [a, b] = reduce(k, n);
  const p = percentOf(k, n);
  const usable = forms.filter((f) => f === "frac" || p !== null);
  const f = pick(rng, usable);
  if (f === "frac" || p === null) return F(a, b);
  return f === "pct" ? pct(p) : dec(p / 100);
}

const faerben = block("wkt-gluecksrad-faerben", (level, rng) => {
  const pal = ["Rot", "Blau", "Grün", "Gelb"];
  const blank = (n: number) => wheel(Array.from({ length: n }, () => ({ color: "white" as PartColor })));
  if (level === 1 || level === 2) {
    const n = level === 1 ? 4 : 8;
    const counts = level === 1
      ? pick(rng, [[2, 1, 1], [3, 1], [1, 2, 1], [1, 3], [1, 1, 2], [2, 2]])
      : draw(() => [randInt(rng, 1, 6), randInt(rng, 1, 6), 0].map((x, i, a) => (i === 2 ? 8 - a[0] - a[1] : x)), (c) => c[2] >= 1 && new Set(c).size >= 2);
    const colors = sample(rng, pal, counts.length);
    const forms: ("frac" | "dec" | "pct")[] = level === 1 ? pick(rng, [["pct"], ["frac"], ["pct", "frac"]] as ("frac" | "dec" | "pct")[][]) : ["frac", "dec", "pct"];
    const given = colors.map((_, i) => probInline(rng, counts[i], n, forms));
    return {
      context: "glücksrad färben",
      intro: [P(`Ein Glücksrad hat ${n} gleich große weiße Felder. Es soll so gefärbt werden, dass die Wahrscheinlichkeiten in der Tabelle gelten.`), blank(n)],
      steps: [retry(step("Wie viele Felder färbst du in jeder Farbe?", [
        { t: "table", head: [["Farbe"], ["Wahrscheinlichkeit"], ["Anzahl Felder"]], rows: colors.map((c, i) => {
          const p = percentOf(counts[i], n)!;
          const [a] = reduce(counts[i], n);
          return [[c], [given[i]], [num(counts[i], { mistakes: [
            mistake(p, `Gesucht ist die Anzahl der Felder, nicht die Prozentzahl. ${pct(p)} von ${n} Feldern sind …?`),
            mistake(a, `Der Zähler allein ist noch nicht die Anzahl. ${fr(counts[i], n)} von ${n} Feldern sind …?`),
            mistake(n, `Das sind alle ${n} Felder. Welcher Anteil davon soll ${c.toLowerCase()} sein?`),
          ] })]];
        }) },
      ], `${colors[0]}: P(${colors[0]}) = ${typeof given[0] === "string" ? given[0] : fr(counts[0], n)}. Wie viele der ${n} Felder sind das, und wie gehst du bei den anderen Farben vor?`,
      colors.map((c, i) => `${c}: ${fr(counts[i], n)} von ${n} = ${counts[i]}`).join(", ")),
      `Nimm die erste Zeile: Rechne die Wahrscheinlichkeit in einen Anteil der ${n} Felder um. So viele Felder färbst du dann in dieser Farbe.`)],
    };
  }
  // Stufe 3: 10 oder 12 Felder, Bedingung über „nicht …“
  const n = pick(rng, [10, 12]);
  const [cA, cB, cC] = sample(rng, pal, 3);
  const { r, b } = draw(() => ({ r: randInt(rng, 1, n - 2), b: randInt(rng, 1, n - 2) }), (x) => x.r + x.b <= n - 1 && x.r !== x.b && (n === 10 || percentOf(n - x.r, n) !== null || gcd(n - x.r, n) > 1) && gcd(x.b, n) > 1);
  const g = n - r - b;
  const notR = n - r;
  const notRText: Inline = n === 10 ? pick(rng, [pct(notR * 10), dec(notR / 10)]) : probInline(rng, notR, n, ["frac", "pct"]);
  const notRShare = typeof notRText === "string" ? notRText : fr(notR, n);
  const gWrong = n - notR - b;
  return {
    context: "glücksrad färben",
    intro: [P(`Ein Glücksrad hat ${n} gleich große weiße Felder. Sie sollen ${cA.toLowerCase()}, ${cB.toLowerCase()} oder ${cC.toLowerCase()} gefärbt werden, sodass die Vorgaben in der Tabelle gelten.`), blank(n)],
    steps: [retry(step("Wie viele Felder färbst du in jeder Farbe?", [
      { t: "table", head: [["Farbe"], ["Vorgabe"], ["Anzahl Felder"]], rows: [
        [[cA], [`P(nicht ${cA}) = `, notRText], [num(r, { mistakes: [mistake(notR, `So viele Felder sind NICHT ${cA.toLowerCase()}. Wie viele bleiben für ${cA}?`)] })]],
        [[cB], [`P(${cB}) = `, probInline(rng, b, n, ["frac", "dec", "pct"])], [num(b)]],
        [[cC], ["der Rest"], [num(g, { mistakes: gWrong >= 0 && gWrong !== g ? [mistake(gWrong, `Hast du für ${cA} die Felder von „nicht ${cA}“ abgezogen? ${cA} hat nur ${n} − ${notR} Felder.`)] : [] })]],
      ] },
    ], `P(nicht ${cA}) = ${notRShare}. Wie viele der ${n} Felder sind das, und wie viele bleiben für ${cA}?`,
    `Nicht ${cA}: ${notR} Felder → ${cA}: ${n} − ${notR} = ${r}. ${cB}: ${b}. ${cC}: ${n} − ${r} − ${b} = ${g}.`),
    `Die erste Zeile nennt P(nicht ${cA}). Rechne den Anteil in Felder um, ziehe ihn von den ${n} Feldern ab und nimm den Rest für ${cA}.`)],
  };
});

// --- wkt-wuerfelnetz ---------------------------------------------------------

/** Würfelnetze (Flächen in Flächen-Einheiten) */
const NETS: [number, number][][] = [
  [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]],
  [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 2]],
  [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [2, 2]],
  [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [3, 2]],
  [[2, 0], [0, 1], [1, 1], [2, 1], [3, 1], [0, 2]],
];
function netFigure(net: [number, number][], marks: string[] | null): Content {
  const s = 2;
  const w = Math.max(...net.map((f) => f[0])) + 1;
  const h = Math.max(...net.map((f) => f[1])) + 1;
  return {
    t: "figure", width: w * s + 2, height: h * s + 2,
    items: [{ k: "net", size: s, faces: net.map(([x, y]) => [1 + x * s, 1 + y * s]), ...(marks ? { marks: marks.map((text, face) => ({ face, text })) } : {}) }],
  };
}

const wuerfelnetz = block("wkt-wuerfelnetz", (level, rng) => {
  const net = pick(rng, NETS);
  const name = pick(rng, NAMES);
  if (level === 1) {
    const labelsSet = pick(rng, [["1", "2", "3"], ["1", "2", "3"], ["A", "B", "C"], ["1", "2"], ["★", "●", "■"]]);
    const counts = draw(() => labelsSet.map(() => randInt(rng, 1, 4)), (c) => c.reduce((a, b) => a + b, 0) === 6);
    const marks = shuffle(rng, labelsSet.flatMap((l, i) => Array.from({ length: counts[i] }, () => l)));
    const ti = randInt(rng, 0, labelsSet.length - 1);
    const t = labelsSet[ti];
    const k = counts[ti];
    return {
      context: "würfelnetz",
      intro: [P(`${name} bastelt aus diesem Netz einen Würfel und würfelt damit.`), netFigure(net, marks)],
      steps: [retry(step(`Mit welcher Wahrscheinlichkeit liegt „${t}“ oben?`, [P(`P(${t}) = `, pfrac(k, 6, { den: [mistake(6 - k, "Teile durch alle 6 Flächen, nicht nur durch die anderen.")] }))],
        `Wie viele der 6 Flächen tragen „${t}“?`, `${k} von 6 Flächen: P(${t}) = ${frChain(k, 6)}`),
      `Zähle zuerst die Flächen mit „${t}“. Diese Zahl kommt in den Zähler, alle Flächen des Würfels in den Nenner.`)],
    };
  }
  if (level === 2) {
    const counts = draw(() => [randInt(rng, 1, 4), randInt(rng, 1, 4), 0].map((x, i, a) => (i === 2 ? 6 - a[0] - a[1] : x)), (c) => c[2] >= 1 && new Set(c).size >= 2);
    const given = shuffle(rng, [0, 1, 2]).slice(0, 2).sort();
    const rest = [0, 1, 2].find((i) => !given.includes(i))!;
    const probs = [0, 1, 2].map((i) => (given.includes(i) ? [`P(${i + 1}) = `, probInline(rng, counts[i], 6, ["frac", "frac", "pct"])] as Inline[] : ["der Rest"] as Inline[]));
    const firstGivenProb = probs[given[0]][1];
    const firstIsPct = typeof firstGivenProb === "string" && firstGivenProb.includes("%");
    return {
      context: "würfelnetz",
      intro: [P(`${name} will die Flächen dieses Netzes mit 1, 2 und 3 beschriften, sodass die Vorgaben in der Tabelle gelten.`), netFigure(net, null)],
      steps: [retry(step("Auf wie viele Flächen schreibt " + name + " jede Zahl?", [
        { t: "table", head: [["Zahl"], ["1"], ["2"], ["3"]], rows: [[["Vorgabe"], ...probs], [["Anzahl Flächen"], ...counts.map((c) => [num(c, { mistakes: [mistake(6, "Das sind alle Flächen des Würfels.")] })] as Inline[])]], rowHeads: true },
      ], `Für die Zahl ${given[0] + 1} ist der Anteil vorgegeben. Wie viele der 6 Flächen sind das?`,
      given.map((i) => `P(${i + 1}) = ${fr(counts[i], 6)} → ${counts[i]} ${counts[i] === 1 ? "Fläche" : "Flächen"}`).join(", ") + `, Rest (${rest + 1}): 6 − ${counts[given[0]]} − ${counts[given[1]]} = ${counts[rest]}`),
      firstIsPct
        ? "Bei Prozent erst durch 100 teilen, dann mit 6 multiplizieren. Rechne so die Flächen der ersten vorgegebenen Zahl aus."
        : "Rechne den Anteil der ersten vorgegebenen Zahl mit 6 Flächen aus: Zähler mal 6 geteilt durch den Nenner.")],
    };
  }
  // Stufe 3: mehrere Bedingungen, auch Wahrscheinlichkeit 0
  const counts = draw(() => [randInt(rng, 0, 5), randInt(rng, 0, 5), 0].map((x, i, a) => (i === 2 ? 6 - a[0] - a[1] : x)), (c) => c[2] >= 0 && c.filter((x) => x > 0).length >= 2);
  const [c1, c2, c3] = counts;
  const tpl = pick(rng, [
    () => ({ conds: [["P(1 oder 3) = ", c1 + c3], ["P(3) = ", c3]] as [string, number][], why: `1 oder 3: ${c1 + c3} Flächen, davon 3: ${c3} → 1: ${c1}, Rest 2: ${c2}` }),
    () => ({ conds: [["P(1 oder 2) = ", c1 + c2], ["P(2 oder 3) = ", c2 + c3]] as [string, number][], why: `1 oder 2: ${c1 + c2} Flächen → 3: ${c3}; 2 oder 3: ${c2 + c3} Flächen → 1: ${c1}; dann 2: ${c2}` }),
    () => ({ conds: [["P(nicht 1) = ", c2 + c3], ["P(2) = ", c2]] as [string, number][], why: `nicht 1: ${c2 + c3} Flächen → 1: ${c1}; 2: ${c2}; Rest 3: ${c3}` }),
    () => ({ conds: [["P(ungerade Zahl) = ", c1 + c3], ["P(1) = ", c1]] as [string, number][], why: `ungerade (1 oder 3): ${c1 + c3} Flächen, davon 1: ${c1} → 3: ${c3}; Rest 2: ${c2}` }),
  ])();
  const probLine = (k: number): Inline => (k === 0 ? "0" : k === 6 ? "1" : probInline(rng, k, 6, ["frac", "frac", "pct"]));
  const firstProb = probLine(tpl.conds[0][1]);
  const firstProbIsPct = typeof firstProb === "string" && firstProb.includes("%");
  const probText = (k: number, inline: Inline): string => (typeof inline === "string" ? inline : fr(k, 6));
  return {
    context: "würfelnetz",
    intro: [P(`${name} beschriftet die Flächen dieses Netzes nur mit den Zahlen 1, 2 und 3. Es soll gelten:`), ...tpl.conds.map(([t, k], i) => P(t, i === 0 ? firstProb : probLine(k))), netFigure(net, null)],
    steps: [retry(step("Auf wie viele Flächen schreibt " + name + " jede Zahl?", [
      { t: "table", head: [["Zahl"], ["1"], ["2"], ["3"]], rows: [[["Anzahl Flächen"], ...counts.map((c) => [num(c)] as Inline[])]], rowHeads: true },
    ], `Zur Vorgabe ${tpl.conds[0][0]}${probText(tpl.conds[0][1], firstProb)}: Wie viele der 6 Flächen sind das?`,
    tpl.why + "."),
    firstProbIsPct
      ? "Bei Prozent erst durch 100 teilen, dann mit 6 multiplizieren. Verteile dann diese Flächen auf die Zahlen der Vorgabe."
      : "Rechne die erste Vorgabe in Flächen um: Anteil mal 6. Verteile dann diese Flächen auf die Zahlen der Vorgabe.")],
  };
});

// --- wkt-urne ----------------------------------------------------------------

interface UrnCtx { key: string; intro: (desc: string, name: string) => string; thing: [string, string]; colors: string[] }
const URN_CTX: UrnCtx[] = [
  { key: "beutel", intro: (d, n) => `In einem Beutel liegen ${d}. ${n} zieht blind eine Kugel.`, thing: ["Kugel", "Kugeln"], colors: ["rot", "blau", "grün", "gelb", "weiß", "schwarz"] },
  { key: "fruchtgummi", intro: (d, n) => `In einer Tüte sind ${d}. ${n} nimmt blind eins heraus.`, thing: ["Fruchtgummi", "Fruchtgummis"], colors: ["rot", "gelb", "grün", "weiß", "orange"] },
  { key: "murmeln", intro: (d, n) => `In ${n}s Murmelsäckchen sind ${d}. ${n} greift blind hinein und nimmt eine heraus.`, thing: ["Murmel", "Murmeln"], colors: ["rot", "blau", "grün", "gelb", "schwarz"] },
  { key: "socken", intro: (d, n) => `In einer Schublade liegen ${d}. ${n} nimmt im Dunkeln eine heraus.`, thing: ["Socke", "Socken"], colors: ["schwarz", "weiß", "grau", "blau"] },
  { key: "stifte", intro: (d, n) => `In einem Becher stehen ${d}. ${n} zieht mit geschlossenen Augen einen heraus.`, thing: ["Buntstift", "Buntstifte"], colors: ["rot", "blau", "grün", "gelb", "schwarz"] },
  { key: "lose", intro: (d, n) => `In der Losbox beim Schulfest liegen ${d}. ${n} zieht blind eins.`, thing: ["Los", "Lose"], colors: ["rot", "blau", "grün", "gelb", "weiß"] },
];
const ADJ: Record<string, [string, string, string]> = {
  // [Nominativ Plural, Adjektiv neutral „rotes“, Stamm]
  rot: ["rote", "rot", "rot"], blau: ["blaue", "blau", "blau"], grün: ["grüne", "grün", "grün"], gelb: ["gelbe", "gelb", "gelb"],
  weiß: ["weiße", "weiß", "weiß"], schwarz: ["schwarze", "schwarz", "schwarz"], orange: ["orange", "orange", "orange"], grau: ["graue", "grau", "grau"],
};
const FEM = new Set(["Kugel", "Murmel", "Socke"]);
const NEUT = new Set(["Fruchtgummi", "Los"]);
/** „eine rote Kugel“ / „ein rotes Los“ / „einen roten Buntstift“ (Akkusativ) */
function aOne(color: string, thing: string, negate = false): string {
  const st = ADJ[color][2];
  const inv = color === "orange";
  if (FEM.has(thing)) return `${negate ? "keine" : "eine"} ${inv ? "orange" : st + "e"} ${thing}`;
  if (NEUT.has(thing)) return `${negate ? "kein" : "ein"} ${inv ? "oranges" : st + "es"} ${thing}`;
  return `${negate ? "keinen" : "einen"} ${inv ? "orangen" : st + "en"} ${thing}`;
}

function urnDesc(cols: string[], counts: number[], thing: [string, string]): string {
  if (counts.every((c) => c > 1)) return joinAnd(cols.map((c, i) => `${counts[i]} ${ADJ[c][0]}`)) + " " + thing[1];
  return joinAnd(cols.map((c, i) => {
    if (counts[i] !== 1) return `${counts[i]} ${ADJ[c][0]} ${thing[1]}`;
    const one = aOne(c, thing[0]).split(" ");
    return `1 ${one.slice(1).join(" ").replace(/en (\S+)$/, "er $1")}`;
  }));
}

const DODEKA: { text: string; test: (x: number) => boolean }[] = [
  { text: "eine Primzahl", test: (x) => isPrime(x) },
  { text: "eine Quadratzahl", test: (x) => [1, 4, 9, 16].includes(x) },
  { text: "ein Teiler von 12", test: (x) => 12 % x === 0 },
  { text: "keine Primzahl", test: (x) => !isPrime(x) },
  { text: "eine zweistellige Zahl", test: (x) => x >= 10 },
  { text: "eine gerade Zahl, die größer als 7 ist", test: (x) => x % 2 === 0 && x > 7 },
  { text: "eine ungerade Zahl, die kleiner als 8 ist", test: (x) => x % 2 === 1 && x < 8 },
];

const urne = block("wkt-urne", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level === 3) {
    const n = 12;
    const kind = randInt(rng, 0, 4);
    let text: string;
    let test: (x: number) => boolean;
    if (kind === 0) { const e = pick(rng, DODEKA); text = e.text; test = e.test; }
    else if (kind === 1) { const a = randInt(rng, 1, 9); const b = randInt(rng, a + 2, Math.min(12, a + 6)); text = `eine Zahl, die größer als ${a} und kleiner als ${b} ist`; test = (x) => x > a && x < b; }
    else if (kind === 2) { const t = pick(rng, [3, 4, 5]); text = `eine durch ${t} teilbare Zahl`; test = (x) => x % t === 0; }
    else if (kind === 3) { const a = randInt(rng, 2, 5); const b = randInt(rng, 8, 11); text = `eine Zahl, die kleiner als ${a} oder größer als ${b} ist`; test = (x) => x < a || x > b; }
    else { const t = pick(rng, [3, 4]); text = `eine Zahl, die nicht durch ${t} teilbar ist`; test = (x) => x % t !== 0; }
    const fav = range(1, n).filter(test);
    const k = fav.length;
    return {
      context: "dodekaeder",
      intro: [P(`${name} wirft einen Zwölferwürfel (Dodekaeder) mit den Zahlen 1 bis 12. Jede Zahl ist gleich wahrscheinlich.`),
        keyless({ t: "solid3d", view: { az: 16, el: 30 }, parts: [{ shape: "poly", kind: "dodecahedron", a: 2, faceLabels: range(1, 12).map(String) }] })],
      steps: [retry(step(`Mit welcher Wahrscheinlichkeit fällt ${text}? Gib den Bruch vollständig gekürzt an.`, [
        P("P = ", pfrac(k, n, { den: [mistake(n - k, "Teile durch alle 12 Zahlen, nicht nur die anderen.")] })),
      ], `Gehe 1 bis 12 durch: Bei welchen Zahlen trifft „${text}“ zu?`,
      `Passend: ${fav.join(", ")} → ${k} von 12: P = ${frChain(k, n)}`),
      `Beginne mit der 1: Sie gehört ${test(1) ? "dazu" : "nicht dazu"}. Prüfe dann die 2 genauso.`)],
    };
  }
  const ctx = pick(rng, URN_CTX);
  const nCol = randInt(rng, 2, 3);
  const cols = sample(rng, ctx.colors, nCol);
  const counts = draw(() => cols.map(() => randInt(rng, 1, 9)), (c) => c.reduce((a, b) => a + b, 0) <= 20 && new Set(c).size === c.length);
  const total = counts.reduce((a, b) => a + b, 0);
  // Ereignis und Gegenereignis dürfen nicht gleich wahrscheinlich sein (sonst fällt die Verwechslung nicht auf)
  const ti = draw(() => randInt(rng, 0, nCol - 1), (i) => 2 * counts[i] !== total, 50);
  const t = cols[ti];
  const kT = counts[ti];
  // Bild nur bei Kugeln, Fruchtgummis und Murmeln (Socken, Stifte und Lose wären als Kugeln irreführend)
  const vessel = ({ beutel: "urn", fruchtgummi: "box", murmeln: "box" } as Record<string, "urn" | "box">)[ctx.key];
  const intro = [P(ctx.intro(urnDesc(cols, counts, ctx.thing), name)), ...(vessel ? [urnPic(cols, counts, vessel)] : [])];
  if (level === 1) {
    return {
      context: ctx.key,
      intro,
      steps: [retry(step(`Mit welcher Wahrscheinlichkeit zieht ${name} ${aOne(t, ctx.thing[0])}? Gib den Bruch vollständig gekürzt an.`, [
        P(`P(${t}) = `, pfrac(kT, total, { den: [mistake(total - kT, `Teile durch die Anzahl ALLER ${ctx.thing[1]} (${total}), nicht nur der anderen.`)] })),
      ], `Zusammen sind es ${total} ${ctx.thing[1]}. Wie viele davon sind ${ADJ[t][2]}?`,
      `${kT} von ${total}: P(${t}) = ${frChain(kT, total)}`),
      `Zähle zuerst, wie viele ${ctx.thing[1]} ${t} sind. Diese Zahl kommt in den Zähler, alle ${ctx.thing[1]} in den Nenner.`)],
    };
  }
  const k = total - kT;
  return {
    context: ctx.key,
    intro,
    steps: [retry(step(`Mit welcher Wahrscheinlichkeit zieht ${name} ${aOne(t, ctx.thing[0], true)}? Gib den Bruch vollständig gekürzt an.`, [
      P(`P(nicht ${t}) = `, pfrac(k, total, complementWrong(kT, total, `Das ist P(${t}). Gefragt ist: ${aOne(t, ctx.thing[0], true)}.`))),
    ], `Insgesamt sind es ${total} ${ctx.thing[1]}, davon ${kT} ${ADJ[t][2]}. Wie viele sind nicht ${ADJ[t][2]}?`,
    `Nicht ${t}: ${total} − ${kT} = ${k} von ${total}: P = ${frChain(k, total)}`),
    `Rechne ${total} − ${kT}: So viele ${ctx.thing[1]} sind nicht ${ADJ[t][2]}. Diese Zahl kommt in den Zähler, ${total} in den Nenner.`)],
  };
});

// --- zufall-rueckschluss ---------------------------------------------------

/** Glücksrad mit gleich großen Feldern: counts je Farbe, gut verteilt */
function eqWheel(rng: Rng, cols: PartColor[], counts: number[]): Content {
  const fields = cols.flatMap((c, i) => Array.from({ length: counts[i] }, () => c));
  return wheel(spread(rng, fields, (c) => c).map((c) => ({ color: c, label: COLOR_TAG[c] })));
}

const rueckschluss = block("zufall-rueckschluss", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level === 1 || level === 2) {
    const nW = level === 1 ? 2 : 3;
    const nF = level === 1 ? pick(rng, [4, 6, 8]) : 8;
    const cols = sample(rng, WHEEL_COLORS, 2);
    // Anzahl Felder der ersten Farbe je Rad
    const ks = draw(() => sample(rng, range(1, nF - 1), nW), (k) => {
      const s = [...k].sort((a, b) => a - b);
      return s.every((x, i) => i === 0 || x - s[i - 1] >= (level === 1 ? Math.ceil(nF / 3) : 1)) && (level === 1 || s[nW - 1] - s[0] <= 4);
    });
    const wi = randInt(rng, 0, nW - 1);
    const n = level === 1 ? pick(rng, [50, 100, 200]) : pick(rng, [400, 500, 1000]);
    const p = ks[wi] / nF;
    const hits = draw(() => binom(rng, n, p), (h) => ks.every((k, i) => i === wi || Math.abs(h / n - k / nF) > Math.abs(h / n - p) + (level === 1 ? 0.12 : 0.04)));
    const letters = ["A", "B", "C"];
    return {
      context: level === 1 ? "zwei glücksräder" : "drei glücksräder",
      intro: [
        P(`${name} hat eines dieser Glücksräder ${fmt(n)}-mal gedreht. Alle Felder eines Rads sind gleich groß. ${legend(cols)}`),
        ...ks.flatMap((k, i) => [P({ bold: `Glücksrad ${letters[i]}` }), eqWheel(rng, cols, [k, nF - k])]),
        { t: "table", head: [["Farbe"], [COLOR_NOUN[cols[0]]], [COLOR_NOUN[cols[1]]]], rows: [[["Anzahl"], [fmt(hits)], [fmt(n - hits)]]], rowHeads: true },
      ],
      steps: [retry(step("Welches Glücksrad hat " + name + " wahrscheinlich benutzt?", [choice(rng, `Glücksrad ${letters[wi]}`, letters.slice(0, nW).filter((_, i) => i !== wi).map((l) => `Glücksrad ${l}`), nW)],
        `Von ${fmt(n)} Drehungen waren ${fmt(hits)} ${COLOR_NOUN[cols[0]].toLowerCase()}. Welchem Anteil der Felder entspricht das?`,
        `${COLOR_NOUN[cols[0]]}: ${fmt(hits)} von ${fmt(n)} ${Number.isInteger((hits * 100) / n) ? "=" : "≈"} ${pct(Math.round((hits / n) * 1000) / 10)}. ` +
        ks.map((k, i) => `${letters[i]}: ${fr(k, nF)} = ${pct(Math.round((k / nF) * 1000) / 10)} (${dec(Math.round((k / nF) * 1000) / 1000)})`).join(", ") + ` – am nächsten liegt Glücksrad ${letters[wi]}.`),
        `Rechne zuerst den Anteil der beobachteten Farbe: ${fmt(hits)} : ${fmt(n)} = ${pct(Math.round((hits / n) * 1000) / 10)}. Vergleiche das Ergebnis dann mit den Anteilen der Räder.`)],
    };
  }
  // Stufe 3: 30 Murmeln im Beutel, Anzahl je Farbe schätzen
  const n = pick(rng, [150, 300, 600]);
  const cols = sample(rng, ["rot", "blau", "grün", "gelb", "weiß"], 3);
  const trueC = draw(() => [randInt(rng, 3, 20), randInt(rng, 3, 20), 0].map((x, i, a) => (i === 2 ? 30 - a[0] - a[1] : x)), (c) => c[2] >= 3 && new Set(c).size === 3);
  const { draws, est } = draw(() => {
    const d = multinom(rng, n, trueC.map((c) => c / 30));
    const e = d.map((x) => Math.round((x * 30) / n));
    return { draws: d, est: e };
  }, (x) => x.est.reduce((a, b) => a + b, 0) === 30 && x.est.every((e, i) => Math.abs(e - trueC[i]) <= 1) && x.draws.every((d) => Math.abs((d * 30) / n - Math.round((d * 30) / n)) !== 0.5));
  const f = n / 30;
  return {
    context: "murmeln schätzen",
    intro: [
      P(`In ${name}s Beutel sind 30 Murmeln in drei Farben. ${name} zieht blind eine Murmel, notiert die Farbe und legt sie zurück – insgesamt ${fmt(n)}-mal.`),
      { t: "table", head: [["Farbe"], ...cols.map((c) => [c] as Inline[])], rows: [[["gezogen (absolute Häufigkeit)"], ...draws.map((d) => [fmt(d)] as Inline[])]], rowHeads: true },
    ],
    steps: [retry(step("Wie viele Murmeln jeder Farbe sind wahrscheinlich im Beutel? Runde auf ganze Murmeln.", [
      { t: "table", head: [["Farbe"], ...cols.map((c) => [c] as Inline[])], rows: [[["Murmeln im Beutel"], ...draws.map((d, i) => [num(est[i], { mistakes: [mistake(d, `Das ist die Anzahl der Züge. Welcher Anteil von 30 Murmeln passt dazu?`), mistake(est[i] + 1, "Die drei Anzahlen müssen zusammen 30 ergeben. Rechne die Anteile noch einmal genau aus."), mistake(est[i] - 1, "Die drei Anzahlen müssen zusammen 30 ergeben. Rechne die Anteile noch einmal genau aus.")] })] as Inline[])]], rowHeads: true },
    ], `${fmt(n)} Züge gehören zu 30 Murmeln. Wie viele Züge kommen also auf eine Murmel?`,
    `${fmt(n)} : 30 = ${f} Züge je Murmel. ` + cols.map((c, i) => `${c}: ${draws[i]} : ${f} ≈ ${est[i]}`).join(", ") + `. Zusammen: ${est.join(" + ")} = 30.`),
    `Teile zuerst ${fmt(n)} durch 30. Mit diesem Wert teilst du dann jede gezogene Anzahl.`)],
  };
});

// --- zufall-schaetzung-beurteilen ------------------------------------------

interface ObjCtx { key: string; est: string; done: (n: string) => string; outcomes: string[] }
const OBJ_CTX: ObjCtx[] = [
  { key: "legostein", est: "wie ein Legostein landet", done: (n) => `Ein Legostein wurde ${n}-mal geworfen:`, outcomes: ["Noppen oben", "Noppen unten", "Seite"] },
  { key: "pappbecher", est: "wie ein Pappbecher landet", done: (n) => `Ein Pappbecher wurde ${n}-mal geworfen:`, outcomes: ["Boden", "Öffnung", "Seite"] },
  { key: "streichholzschachtel", est: "wie eine Streichholzschachtel landet", done: (n) => `Eine Streichholzschachtel wurde ${n}-mal geworfen:`, outcomes: ["große Fläche", "lange Seite", "kurze Seite"] },
  { key: "kronkorken", est: "wie ein Kronkorken landet", done: (n) => `Ein Kronkorken wurde ${n}-mal geworfen:`, outcomes: ["Zacken oben", "Zacken unten"] },
  { key: "reißzwecke", est: "wie eine Reißzwecke landet", done: (n) => `Eine Reißzwecke wurde ${n}-mal geworfen:`, outcomes: ["Rücken", "Seite"] },
  { key: "radiergummi", est: "wie ein quaderförmiger Radiergummi landet", done: (n) => `Ein quaderförmiger Radiergummi wurde ${n}-mal geworfen:`, outcomes: ["große Fläche", "mittlere Fläche", "kleine Fläche"] },
  { key: "glücksrad unbekannt", est: "wie oft der Zeiger eines Glücksrads mit unbekannten Feldgrößen auf Rot, Blau oder Gelb stehen bleibt", done: (n) => `Ein Glücksrad, dessen Feldgrößen man nicht kennt, wurde ${n}-mal gedreht:`, outcomes: ["Rot", "Blau", "Gelb"] },
];

/** zufällige Prozentwerte (Vielfache von step) mit Summe 100 */
function percents(rng: Rng, k: number, step = 5): number[] {
  return draw(() => {
    const cuts = sample(rng, range(1, 100 / step - 1), k - 1).sort((a, b) => a - b).map((c) => c * step);
    return [...cuts, 100].map((c, i, a) => c - (i === 0 ? 0 : a[i - 1]));
  }, (v) => v.every((x) => x >= 5));
}

interface Claim { claim: string; ok: boolean; correct: string; wrong: string[]; why: string; hintRetry: string }
const FALLACY: ((rng: Rng) => Claim)[] = [
  () => ({ ok: false, claim: "Beim Würfeln mit zwei Würfeln gibt es nur Pasch oder keinen Pasch. Also ist P(Pasch) = 50 %.",
    correct: "Stimmt nicht: Nur 6 der 36 Würfelpaare sind ein Pasch, also ⅙.",
    wrong: ["Stimmt: Es gibt genau zwei Ergebnisse, also je 50 %.", "Stimmt nicht: Es gibt 36 Paare, also ist P(Pasch) = 1/36."],
    why: "Die beiden Ergebnisse „Pasch“ und „kein Pasch“ sind nicht gleich wahrscheinlich: 6 von 36 Paaren.",
    hintRetry: "Zähle zuerst alle Würfelpaare: 6 · 6 = 36. Prüfe dann, wie viele davon ein Pasch sind." }),
  () => ({ ok: false, claim: "Beim Würfeln fällt eine Sechs oder keine Sechs. Also ist die Wahrscheinlichkeit für eine Sechs ½.",
    correct: "Stimmt nicht: Zu „keine Sechs“ gehören fünf Augenzahlen, also ⅙.",
    wrong: ["Stimmt: Es gibt genau zwei Möglichkeiten, also je ½.", "Stimmt nicht: Die Sechs ist schwerer zu würfeln als die 1."],
    why: "Die sechs Augenzahlen sind gleich wahrscheinlich, zu „keine Sechs“ gehören fünf davon.",
    hintRetry: "Zähle zuerst, wie viele der 6 Augenzahlen zu „keine Sechs“ gehören. Vergleiche diese Zahl dann mit allen 6." }),
  () => ({ ok: false, claim: "Die Sechs kommt seltener als die anderen Zahlen – beim Mensch-ärgere-dich-nicht wartet man immer so lange auf sie.",
    correct: "Stimmt nicht: Bei einem normalen Würfel ist jede Augenzahl gleich wahrscheinlich.",
    wrong: ["Stimmt: Die Sechs hat die meisten Augen und fällt deshalb seltener.", "Stimmt: Die Sechs kommt im Durchschnitt nur alle 36 Würfe.", "Stimmt nicht: Die Sechs kommt öfter, weil sie die höchste Zahl ist."],
    why: "Man merkt sich das Warten auf die Sechs besonders, weil man sie braucht. Seltener ist sie nicht: P = ⅙.",
    hintRetry: "Vergleiche die 6 Würfelflächen: Sind sie gleich groß?" }),
  () => ({ ok: false, claim: "Bei der Augensumme zweier Würfel gibt es 11 Ergebnisse von 2 bis 12. Also ist P(Summe 7) = 1 von 11.",
    correct: "Stimmt nicht: 6 der 36 gleich wahrscheinlichen Paare ergeben 7, also ⅙.",
    wrong: ["Stimmt: Jede der 11 Summen ist gleich wahrscheinlich.", "Stimmt nicht: Die Summe 7 hat die Wahrscheinlichkeit 7 von 12."],
    why: "Summe 7 entsteht aus 1+6, 2+5, 3+4, 4+3, 5+2, 6+1 – Summe 2 nur aus 1+1.",
    hintRetry: "Zähle zuerst alle gleich wahrscheinlichen Paare: 6 · 6 = 36. Prüfe dann, welche Paare die Summe 7 ergeben." }),
  (rng) => { const n = pick(rng, [5, 8, 10]); return { ok: false, claim: `Das Glücksrad hat ${n} gleich große Felder, eines davon ist grün. Der Zeiger bleibt auf Grün stehen oder nicht – also 50 %.`,
    correct: `Stimmt nicht: Grün ist nur eins von ${n} gleichen Feldern, also ${pText(1, n)}.`,
    wrong: ["Stimmt: Es gibt nur „Grün“ oder „nicht Grün“, also je 50 %.", `Stimmt nicht: Es gibt ${n - 1} andere Felder, also ${pText(1, n - 1)}.`],
    why: `Zu „nicht Grün“ gehören ${n - 1} Felder, zu „Grün“ nur eins.`,
    hintRetry: `Das Rad hat ${n} gleich große Felder, Grün ist nur eines davon. Prüfe dann, wie viele Felder zu „nicht Grün“ gehören.` }; },
  (rng) => { const r = randInt(rng, 2, 4); const b = randInt(rng, 5, 8); return { ok: false, claim: `Im Beutel liegen ${r} rote und ${b} blaue Kugeln. Man zieht Rot oder Blau – also ist P(rot) = ½.`,
    correct: `Stimmt nicht: ${r} von ${r + b} Kugeln sind rot, also ${pText(r, r + b)}.`,
    wrong: ["Stimmt: Es gibt nur zwei Farben, also je ½.", `Stimmt nicht: Es sind ${r} rote und ${b} blaue, also ${pText(r, b)}.`],
    why: `Jede Kugel ist gleich wahrscheinlich – und nur ${r} der ${r + b} Kugeln sind rot.`,
    hintRetry: `Insgesamt liegen ${r + b} Kugeln im Beutel, davon ${r} rote. Vergleiche dann die roten mit allen Kugeln.` }; },
  () => ({ ok: false, claim: "Eine Reißzwecke landet auf dem Rücken oder auf der Seite. Also ist P(Rücken) = 50 %.",
    correct: "Stimmt nicht: Die Lagen müssen nicht gleich wahrscheinlich sein.",
    wrong: ["Stimmt: Es gibt genau zwei Lagen, also je 50 %.", "Stimmt nicht: P(Rücken) ist ⅓, weil sie drei Teile hat."],
    why: "Zwei Ergebnisse heißt nicht „je 50 %“ – nur bei gleich wahrscheinlichen Ergebnissen. Hier hilft nur eine lange Versuchsreihe.",
    hintRetry: "Prüfe, ob die beiden Lagen der Reißzwecke gleich groß und gleich geformt sind." }),
  () => ({ ok: false, claim: "Wirft man zwei Münzen, kommt zweimal Kopf, zweimal Zahl oder einmal von jedem. Also ist P(zweimal Kopf) = ⅓.",
    correct: "Stimmt nicht: KK, KZ, ZK, ZZ sind gleich wahrscheinlich, also ¼.",
    wrong: ["Stimmt: Es gibt drei Ergebnisse, jedes mit ⅓.", "Stimmt nicht: Kopf und Zahl sind gleich häufig, also ½."],
    why: "„Einmal von jedem“ kann auf zwei Arten passieren (KZ und ZK).",
    hintRetry: "Schreibe die 4 Folgen KK, KZ, ZK, ZZ auf. Markiere dann die Folgen mit genau einmal Kopf." }),
  // wahre Aussagen
  () => ({ ok: true, claim: "Beim Würfeln ist eine gerade Zahl genauso wahrscheinlich wie eine ungerade Zahl.",
    correct: "Stimmt: Je 3 der 6 Augenzahlen, also je ½.",
    wrong: ["Stimmt nicht: Ungerade ist wahrscheinlicher, die 1 zählt mit.", "Stimmt nicht: Die 6 ist schwerer, also ist gerade seltener.", "Stimmt: Beide Male ist es ⅓, denn es gibt drei Möglichkeiten."],
    why: "Gerade: 2, 4, 6. Ungerade: 1, 3, 5. Beide Male 3 von 6 gleich wahrscheinlichen Augenzahlen.",
    hintRetry: "Zähle zuerst die geraden Augenzahlen: 2, 4 und 6. Zähle dann die ungeraden genauso." }),
  () => ({ ok: true, claim: "Bei zwei Münzen ist ‚einmal Kopf, einmal Zahl‘ wahrscheinlicher als ‚zweimal Kopf‘.",
    correct: "Stimmt: KZ und ZK sind 2 von 4 Ergebnissen, KK nur 1.",
    wrong: ["Stimmt nicht: Beide Ergebnisse haben die Wahrscheinlichkeit ⅓.", "Stimmt nicht: Es sind zwei Ergebnisse, also je 50 %.", "Stimmt: Nach Kopf kommt beim zweiten Wurf eher Zahl."],
    why: "Von den 4 gleich wahrscheinlichen Ergebnissen KK, KZ, ZK, ZZ gehören zwei zu „einmal Kopf, einmal Zahl“.",
    hintRetry: "Schreibe die 4 Folgen KK, KZ, ZK, ZZ auf. Markiere dann die Folgen, in denen genau einmal Kopf vorkommt." }),
  (rng) => { const r = randInt(rng, 3, 8); return { ok: true, claim: `Im Beutel liegen ${r} rote und ${r} blaue Kugeln. Also ist P(rot) = ½.`,
    correct: `Stimmt: ${r} von ${2 * r} gleich wahrscheinlichen Kugeln sind rot.`,
    wrong: [`Stimmt nicht: Es gibt ${r} rote Kugeln, also ist P(rot) = 1/${r}.`, "Stimmt nicht: Ohne Versuch kann man gar nichts sagen.", "Stimmt: Bei zwei Farben ist es immer ½, egal wie viele Kugeln es sind."],
    why: `Jede Kugel ist gleich wahrscheinlich, ${r} der ${2 * r} Kugeln sind rot: ${r}/${2 * r} = ½.`,
    hintRetry: `Zähle zuerst alle Kugeln: ${r} rote plus ${r} blaue, zusammen ${2 * r}. Vergleiche dann die ${r} roten mit dieser Zahl.` }; },
  () => ({ ok: true, claim: "Bei zwei Würfeln ist die Augensumme 7 wahrscheinlicher als die Augensumme 2.",
    correct: "Stimmt: 6 der 36 Paare ergeben 7, nur ein Paar ergibt 2.",
    wrong: ["Stimmt nicht: Jede Summe von 2 bis 12 ist gleich wahrscheinlich.", "Stimmt nicht: Kleine Summen fallen öfter, also eher die 2.", "Stimmt: Die 7 ist größer als die 2."],
    why: "Summe 7: 1+6, 2+5, 3+4, 4+3, 5+2, 6+1. Summe 2: nur 1+1.",
    hintRetry: "Notiere zuerst die 6 Paare für die Summe 7: 1+6, 2+5, 3+4, 4+3, 5+2, 6+1. Zähle dann die Paare für die Summe 2." }),
];

/** Falsche Optionen so ordnen, dass mindestens eine den gleichen Anfang („Stimmt:“ / „Stimmt nicht:“) wie die richtige hat */
function orderWrong(rng: Rng, correct: string, wrong: string[]): string[] {
  const pre = correct.startsWith("Stimmt nicht") ? "Stimmt nicht" : "Stimmt:";
  const same = shuffle(rng, wrong.filter((w) => w.startsWith(pre)));
  const rest = shuffle(rng, wrong.filter((w) => !w.startsWith(pre)).concat(same.slice(1)));
  return [...same.slice(0, 1), ...rest];
}

const schaetzung = block("zufall-schaetzung-beurteilen", (level, rng) => {
  const kids = sample(rng, NAMES, 4);
  if (level === 1) {
    const ctx = pick(rng, OBJ_CTX);
    const k = ctx.outcomes.length;
    const nKids = pick(rng, [3, 4]);
    const bad = randInt(rng, 0, nKids - 1);
    const rows = Array.from({ length: nKids }, (_, i) => {
      const v = percents(rng, k);
      if (i === bad) {
        const j = randInt(rng, 0, k - 1);
        const delta = pick(rng, [-20, -10, 10, 15, 20]);
        v[j] = Math.min(95, Math.max(5, v[j] + delta));
        if (v.reduce((a, b) => a + b, 0) === 100) v[j] += v[j] + 10 <= 95 ? 10 : -10;
      }
      return v;
    });
    const sumBad = rows[bad].reduce((a, b) => a + b, 0);
    const goodIdx = rows.findIndex((_r, i) => i !== bad);
    const goodSum = rows[goodIdx].reduce((a, b) => a + b, 0);
    const node = choice(rng, kids[bad], kids.slice(0, nKids).filter((_, i) => i !== bad), nKids) as Extract<Content, { t: "choice" }>;
    node.mistakes = node.options.flatMap((option, i) => (i === node.answer[0] ? [] : [{
      option: i,
      message: "Addiere die Wahrscheinlichkeiten dieser Schätzung.",
      why: `Bei ${option} ergibt die Summe 100 % – diese Schätzung ist also möglich.`,
      rule: "Jede Wahrscheinlichkeit liegt zwischen 0 und 1; alle zusammen ergeben genau 100 %.",
      next: "Addiere die Werte jeder Zeile: Genau eine Zeile hat eine Summe ungleich 100 %.",
    }]));
    return {
      context: ctx.key,
      intro: [P(`${kids.slice(0, nKids).join(", ").replace(/, ([^,]*)$/, " und $1")} schätzen, ${ctx.est}.`),
        { t: "table", head: [["Name"], ...ctx.outcomes.map((o) => [o] as Inline[])], rows: rows.map((r, i) => [[kids[i]], ...r.map((v) => [pct(v)] as Inline[])]), rowHeads: true }],
      steps: [retry(step("Welche Schätzung ist nicht möglich?", [node],
        `Prüfe die erste Schätzung von ${kids[0]}: Ergibt die Summe ihrer ${k} Prozentwerte 100 %? Rechne dann die nächste Zeile.`,
        `Bei ${kids[bad]} ergibt die Summe ${sumBad} %. Die Wahrscheinlichkeiten aller Ergebnisse müssen zusammen 100 % ergeben.`),
        `Die Schätzung von ${kids[goodIdx]} ergibt ${goodSum} %, das ist möglich. Addiere die nächste Zeile genauso.`)],
    };
  }
  if (level === 2) {
    const ctx = pick(rng, OBJ_CTX.filter((c) => c.outcomes.length === 3));
    const n = pick(rng, [100, 200, 400, 500]);
    const dist = (v: number[], h: number[]) => v.reduce((a, x, i) => a + Math.abs(x - (h[i] / n) * 100), 0);
    const { hits, candidates } = draw(() => {
      const truth = draw(() => percents(rng, 3), (v) => new Set(v).size === 3 && Math.max(...v) - Math.min(...v) >= 20);
      const h = multinom(rng, n, truth.map((x) => x / 100));
      // passend: auf 5 % gerundete relative Häufigkeiten mit Summe 100
      const good = h.map((x) => Math.round((x / n) * 20) * 5);
      const diff = 100 - good.reduce((a, b) => a + b, 0);
      if (diff) { const j2 = good.indexOf(Math.max(...good)); good[j2] += diff; }
      const swapIdx = sample(rng, [0, 1, 2], 2);
      const swapped = [...good];
      [swapped[swapIdx[0]], swapped[swapIdx[1]]] = [swapped[swapIdx[1]], swapped[swapIdx[0]]];
      // naher Konkurrent: zwei Werte um 10 verschoben
      const [a, b2] = sample(rng, [0, 1, 2], 2);
      const near = [...good]; near[a] += 10; near[b2] -= 10;
      const cands = [good, near, swapped, [34, 33, 33]].filter((v, i, arr) => arr.findIndex((w) => w.join() === v.join()) === i);
      return { hits: h, candidates: cands };
    }, (x) => x.candidates.every((v) => v.every((y) => y >= 5)) && x.candidates.slice(1).every((v) => dist(v, x.hits) >= dist(x.candidates[0], x.hits) + 8));
    const order = shuffle(rng, candidates.map((v, i) => ({ v, i })));
    const names = kids.slice(0, order.length);
    const goodName = names[order.findIndex((o) => o.i === 0)];
    return {
      context: ctx.key,
      intro: [P(ctx.done(fmt(n))),
        { t: "table", head: [["Ergebnis"], ...ctx.outcomes.map((o) => [o] as Inline[])], rows: [[["Anzahl"], ...hits.map((h) => [fmt(h)] as Inline[])]], rowHeads: true },
        P("Dazu gibt es diese Schätzungen:"),
        { t: "table", head: [["Name"], ...ctx.outcomes.map((o) => [o] as Inline[])], rows: order.map((o, i) => [[names[i]], ...o.v.map((v) => [pct(v)] as Inline[])]), rowHeads: true }],
      steps: [retry(step("Welche Schätzung passt am besten zum Versuchsergebnis?", [choice(rng, goodName, names.filter((x) => x !== goodName), names.length)],
        `In der Tabelle stehen ${fmt(n)} Versuche. Welchen Anteil hatte jedes Ergebnis, und wie passt das zu den Schätzungen?`,
        `Relative Häufigkeiten: ${hits.map((h, i) => `${ctx.outcomes[i]} ${pct(Math.round((h / n) * 1000) / 10)}`).join(", ")} – am nächsten liegt ${goodName}.`),
        `Für ${ctx.outcomes[0]} gilt ${fmt(hits[0])} : ${fmt(n)} = ${pct(Math.round((hits[0] / n) * 1000) / 10)}. Vergleiche diesen Anteil mit den Schätzungen.`)],
    };
  }
  const wantTrue = rng() < 0.3;
  const f = draw(() => pick(rng, FALLACY)(rng), (c) => c.ok === wantTrue);
  const who = kids[0];
  return {
    context: "stolperstelle",
    intro: [P(`${who} behauptet: „${f.claim}“`)],
    steps: [retry(step(`Hat ${who} recht?`, [choice(rng, f.correct, orderWrong(rng, f.correct, f.wrong), 3)], `Welche gleich wahrscheinlichen Fälle gibt es, und wie viele davon gehören zu jedem Ergebnis in ${who}s Behauptung?`, f.why + " Frage dich zum Schluss: Welche Ergebnisse sind gleich wahrscheinlich, und wie viele sind es?"), f.hintRetry)],
  };
});

// ===========================================================================
// 6.2 Lange Versuchsreihen
// ===========================================================================

interface SerCtx { key: string; what: string; event: string; p: number }
const SER_CTX: SerCtx[] = [
  { key: "reißzwecke", what: "Eine Reißzwecke wird geworfen", event: "Rücken", p: 0.62 },
  { key: "kronkorken", what: "Ein Kronkorken wird geworfen", event: "Zacken oben", p: 0.38 },
  { key: "legostein", what: "Ein Legostein wird geworfen", event: "Noppen oben", p: 0.3 },
  { key: "münze", what: "Eine Münze wird geworfen", event: "Kopf", p: 0.5 },
  { key: "würfel", what: "Ein Würfel wird geworfen", event: "Sechs", p: 1 / 6 },
  { key: "pappbecher", what: "Ein Pappbecher wird geworfen", event: "Seite", p: 0.7 },
  { key: "glücksrad", what: "Ein Glücksrad wird gedreht", event: "Gelb", p: 0.25 },
  { key: "tetraeder", what: "Ein Tetraeder-Würfel wird geworfen", event: "Vier", p: 0.25 },
];

/** kumulierte Trefferzahlen nach ns Versuchen (eine durchgehende Versuchsreihe) */
function cumulative(rng: Rng, ns: number[], p: number): number[] {
  const out: number[] = [];
  let hits = 0, done = 0;
  for (const n of ns) { hits += binom(rng, n - done, p); done = n; out.push(hits); }
  return out;
}

/** Schätzwert-Auswahl: auf Zehntel gerundete letzte relative Häufigkeit; Ablenker mindestens 0,2 davon entfernt */
function estimateChoice(rng: Rng, rels: number[]): { node: Content; correct: string; lastR: number } {
  const last = rels[rels.length - 1];
  const lastR = Math.round(last * 10) / 10;
  const firstR = Math.round(rels[0] * 10) / 10;
  const opts = new Set<number>([lastR]);
  const okD = (v: number) => v > 0 && v < 1 && Math.abs(v - last) >= 0.2 - 1e-9;
  if (okD(firstR)) opts.add(firstR);
  for (const d of shuffle(rng, [-0.2, 0.2, -0.3, 0.3, -0.4, 0.4, 0.5, -0.5])) { if (opts.size >= 4) break; const v = Math.round((lastR + d) * 10) / 10; if (okD(v)) opts.add(v); }
  const correct = "etwa " + dec(lastR);
  return { node: choice(rng, correct, [...opts].filter((v) => v !== lastR).map((v) => "etwa " + dec(v)), 4), correct, lastR };
}

const stabilisierung = block("zufall-stabilisierung", (level, rng) => {
  const ctx = pick(rng, SER_CTX);
  if (level === 1 || level === 2) {
    const ns = level === 1 ? pick(rng, [[10, 50, 100], [20, 50, 100], [10, 20, 100], [20, 100, 200], [25, 50, 100]]) : pick(rng, [[50, 100, 200, 300, 400, 500], [100, 200, 300, 400, 500, 600], [50, 100, 150, 200, 250, 300]]);
    const hits = draw(() => cumulative(rng, ns, ctx.p), (h) => h[0] > 0 && Math.abs(h[h.length - 1] / ns[ns.length - 1] - ctx.p) < 0.04);
    const round2 = (h: number, n: number) => Math.floor((200 * h + n) / (2 * n)) / 100;
    const rels = hits.map((h, i) => (level === 1 ? h / ns[i] : round2(h, ns[i])));
    const est = estimateChoice(rng, rels);
    // Stufe 2: drei der sechs Werte sind vorgegeben (nicht der letzte)
    const given = new Set<number>(level === 2 ? sample(rng, [0, 1, 2, 3, 4], 3) : []);
    const table: Content = {
      t: "table", rowHeads: true,
      head: [["Anzahl Versuche"], ...ns.map((n) => [fmt(n)] as Inline[])],
      rows: [
        [[`Anzahl „${ctx.event}“`], ...hits.map((h) => [fmt(h)] as Inline[])],
        [["relative Häufigkeit"], ...rels.map((r, i) => (given.has(i) ? [level === 2 ? r.toFixed(2).replace(".", ",") : dec(r)] : [level === 2
          ? dgap(hits[i] / ns[i], { round: 2, mistakes: [mistake(hits[i], "Teile die Anzahl durch die Anzahl der Versuche.")] })
          : dgap(r, { mistakes: [mistake(hits[i], "Teile die Anzahl durch die Anzahl der Versuche.")] })]) as Inline[])],
      ],
    };
    return {
      context: ctx.key,
      intro: [P(`${ctx.what}. Die Tabelle zeigt, wie oft „${ctx.event}“ nach wie vielen Versuchen vorkam.`)],
      steps: [
        retry(step(`Berechne die fehlenden relativen Häufigkeiten als Dezimalzahl${level === 2 ? " und runde auf Hundertstel" : ""}.`, [table],
          `Beginne mit der letzten Spalte: ${hits[hits.length - 1]} Treffer bei ${fmt(ns[ns.length - 1])} Versuchen. Welchen Anteil ergibt das, und wie gehst du in den anderen Spalten vor?`,
          ns.map((n, i) => (given.has(i) ? null : `${hits[i]} : ${n} ${level === 2 && Math.abs(hits[i] / n - rels[i]) > 1e-9 ? "≈" : "="} ${dec(rels[i])}`)).filter(Boolean).join(", ")),
          `Teile zuerst ${fmt(hits[hits.length - 1])} durch ${fmt(ns[ns.length - 1])}${level === 2 ? " und runde auf Hundertstel" : ""}. Danach machst du es mit den anderen leeren Feldern genauso.`),
        retry(step(`Welcher Wert ist ein guter Schätzwert für die Wahrscheinlichkeit von „${ctx.event}“?`, [est.node],
          `Vergleiche ${fmt(ns[0])} und ${fmt(ns[ns.length - 1])} Versuche. Welcher Anteil liegt am Ende?`,
          `Die längste Reihe (${fmt(ns[ns.length - 1])} Versuche) liefert ${dec(rels[rels.length - 1])} – also etwa ${dec(est.lastR)}.`),
          `Der letzte Punkt enthält ${fmt(hits[hits.length - 1])} Treffer bei ${fmt(ns[ns.length - 1])} Versuchen. Für den Anteil teilst du die Treffer durch die Versuche.`),
        ...(level === 2 ? [retry(step("Warum wird die relative Häufigkeit bei mehr Versuchen verlässlicher?", [choice(rng, "Weil jeder einzelne Versuch mit wachsender Anzahl weniger ins Gewicht fällt.", ["Weil der Zufall mit der Zeit nachlässt.", "Weil sich das Gerät die letzten Ergebnisse merkt.", "Weil die Wahrscheinlichkeit mit der Anzahl der Versuche steigt."], 4)],
          `Bei ${fmt(ns[ns.length - 1])} statt ${ns[0]} Versuchen: Was passiert mit dem Einfluss eines einzelnen Versuchs?`,
          "Bei vielen Versuchen wirkt sich ein einzelnes Ergebnis kaum noch auf den Anteil aus – er nähert sich der Wahrscheinlichkeit an."),
          `Ein einzelner Treffer ändert den Anteil bei ${fmt(ns[0])} Versuchen um etwa ${pct(Math.round((1 / ns[0]) * 1000) / 10)}. Rechne das für ${fmt(ns[ns.length - 1])} Versuche genauso.`)] : []),
      ],
    };
  }
  // Stufe 3: Diagramm der relativen Häufigkeiten deuten
  const POOL: { text: string; p: number }[] = [
    { text: "Münze: Kopf", p: 1 / 2 }, { text: "Würfel: Sechs", p: 1 / 6 }, { text: "Würfel: 1 oder 2", p: 1 / 3 },
    { text: "Würfel: mehr als 2", p: 2 / 3 }, { text: "Tetraeder: Vier", p: 1 / 4 }, { text: "Würfel: keine Sechs", p: 5 / 6 },
    { text: "Glücksrad mit 10 gleichen Feldern: das eine rote Feld", p: 1 / 10 }, { text: "Zwei Münzen: mindestens einmal Kopf", p: 3 / 4 },
    { text: "Glücksrad mit 5 gleichen Feldern: eines der 2 blauen Felder", p: 2 / 5 },
  ];
  const opts = draw(() => sample(rng, POOL, 4), (o) => o.every((a, i) => o.every((b, j) => i === j || Math.abs(a.p - b.p) >= 0.12)));
  const t = pick(rng, opts);
  const ns = range(1, 20).map((i) => i * 50);
  const hits = draw(() => cumulative(rng, ns, t.p), (h) => Math.abs(h[19] / 1000 - t.p) < 0.025);
  const pts: [number, number][] = ns.map((n, i) => [n, Math.round((hits[i] / n) * 1000) / 1000]);
  const name = pick(rng, NAMES);
  return {
    context: "diagramm",
    intro: [
      P(`${name} hat einen Zufallsversuch 1 000-mal durchgeführt und nach je 50 Versuchen die relative Häufigkeit eines Ergebnisses eingetragen.`),
      { t: "coord", xMax: 1000, xStep: 50, xLabelEvery: 200, yMax: 1, yStep: 0.05, yLabelEvery: 0.2, xLabel: "Anzahl Versuche", yLabel: "relative Häufigkeit", lines: [{ points: pts, dots: true }] },
    ],
    steps: [retry(step("Zu welchem Versuch passt das Diagramm am besten?", [choice(rng, t.text, opts.filter((o) => o !== t).map((o) => o.text), 4)],
      `${name} hat 1 000-mal durchgeführt. Um welchen Wert pendelt die Linie am Ende ein?`,
      `Am Ende liegt die relative Häufigkeit bei etwa ${dec(Math.round((hits[19] / 1000) * 100) / 100)}. ${t.text} hat die Wahrscheinlichkeit ${pText(Math.round(t.p * 60), 60)}.`),
      `Lies den letzten Punkt im Diagramm ab: ${dec(Math.round((hits[19] / 1000) * 100) / 100)}. Vergleiche diesen Wert mit den Wahrscheinlichkeiten der Versuche.`)],
  };
});

// --- zufall-erwartung --------------------------------------------------------

interface ErwCtx { key: string; text: (p: string, name: string) => string; q: (n: string, name: string) => string; unit: string; ps: number[]; ns?: number[] }
const ERW_CTX: ErwCtx[] = [
  { key: "würfel gerade", text: (p) => `Beim Würfeln ist die Wahrscheinlichkeit für eine gerade Zahl ${p}.`, q: (n, nm) => `${nm} würfelt ${n}-mal. Wie oft ist eine gerade Zahl zu erwarten?`, unit: "-mal", ps: [0.5] },
  { key: "zwei münzen", text: (p) => `Wirft man zwei Münzen, ist die Wahrscheinlichkeit für „zweimal Zahl“ ${p}.`, q: (n, nm) => `${nm} wirft die beiden Münzen ${n}-mal. Wie oft ist „zweimal Zahl“ zu erwarten?`, unit: "-mal", ps: [0.25] },
  { key: "quiz raten", text: (p, nm) => `Bei einer Quizfrage mit vier Antworten rät ${nm}. Die Wahrscheinlichkeit, richtig zu raten, ist ${p}.`, q: (n, nm) => `Das Quiz hat ${n} solche Fragen und ${nm} rät bei allen. Wie viele richtige Antworten sind zu erwarten?`, unit: "richtige Antworten", ps: [0.25], ns: [20, 40, 60, 80] },
  { key: "münze", text: (p) => `Beim Münzwurf ist die Wahrscheinlichkeit für Kopf ${p}.`, q: (n, nm) => `${nm} wirft die Münze ${n}-mal. Wie oft ist Kopf zu erwarten?`, unit: "-mal", ps: [0.5] },
  { key: "tetraeder", text: (p) => `Beim Tetraeder-Würfel ist die Wahrscheinlichkeit für eine Vier ${p}.`, q: (n, nm) => `${nm} würfelt ${n}-mal. Wie oft ist eine Vier zu erwarten?`, unit: "-mal", ps: [0.25] },
  { key: "glücksrad", text: (p) => `Beim Glücksrad auf dem Schulfest gewinnt man mit der Wahrscheinlichkeit ${p}.`, q: (n) => `Das Rad wird an einem Tag ${n}-mal gedreht. Mit wie vielen Gewinnen ist zu rechnen?`, unit: "Gewinne", ps: [0.25, 0.4, 0.15, 0.35, 0.45] },
  { key: "reißzwecke", text: (p) => `Eine Reißzwecke landet mit der Wahrscheinlichkeit ${p} auf dem Rücken.`, q: (n, nm) => `${nm} wirft sie ${n}-mal. Wie oft ist „Rücken“ zu erwarten?`, unit: "-mal", ps: [0.6, 0.64, 0.56, 0.62] },
  { key: "elfmeter", text: (p, nm) => `${nm} verwandelt einen Elfmeter mit der Wahrscheinlichkeit ${p}.`, q: (n, nm) => `In einer Saison schießt ${nm} ${n} Elfmeter. Wie viele Tore sind zu erwarten?`, unit: "Tore", ps: [0.75, 0.8, 0.72, 0.84] },
  { key: "freiwurf", text: (p, nm) => `${nm} trifft beim Basketball einen Freiwurf mit der Wahrscheinlichkeit ${p}.`, q: (n, nm) => `${nm} wirft im Training ${n} Freiwürfe. Mit wie vielen Treffern ist zu rechnen?`, unit: "Treffer", ps: [0.5, 0.6, 0.65, 0.48, 0.55] },
  { key: "samen", text: (p) => `Ein Sonnenblumenkern keimt mit der Wahrscheinlichkeit ${p}.`, q: (n, nm) => `${nm} sät ${n} Kerne. Wie viele Pflanzen sind zu erwarten?`, unit: "Pflanzen", ps: [0.8, 0.85, 0.9, 0.75] },
  { key: "legostein", text: (p) => `Ein Legostein landet mit der Wahrscheinlichkeit ${p} mit den Noppen nach oben.`, q: (n, nm) => `${nm} wirft ihn ${n}-mal. Wie oft ist „Noppen oben“ zu erwarten?`, unit: "-mal", ps: [0.25, 0.3, 0.28, 0.32] },
  { key: "kronkorken", text: (p) => `Ein Kronkorken landet mit der Wahrscheinlichkeit ${p} mit den Zacken nach oben.`, q: (n, nm) => `${nm} wirft ihn ${n}-mal. Wie oft ist „Zacken oben“ zu erwarten?`, unit: "-mal", ps: [0.4, 0.36, 0.44, 0.35] },
];

interface YearCtx { key: string; year: (n: string) => string; share: (p: string) => string; q: string; unit: string; week: [number, number]; ps: number[] }
const YEAR_CTX: YearCtx[] = [
  { key: "pannendienst", year: (n) => `Ein Pannendienst in Niedersachsen rechnet für das nächste Jahr mit etwa ${n} Pannen.`, share: (p) => `Erfahrungsgemäß ist bei ${p} der Pannen die Batterie leer.`, q: "Batterie-Pannen", unit: "Pannen", week: [1500, 5000], ps: [25, 30, 35, 40, 45] },
  { key: "fundbüro", year: (n) => `Das Fundbüro einer Großstadt rechnet im nächsten Jahr mit etwa ${n} Fundsachen.`, share: (p) => `Erfahrungsgemäß sind ${p} davon Regenschirme.`, q: "Regenschirme", unit: "Regenschirme", week: [200, 600], ps: [5, 10, 12, 15, 20] },
  { key: "bibliothek", year: (n) => `Die Stadtbibliothek plant für das nächste Jahr mit etwa ${n} Ausleihen.`, share: (p) => `Erfahrungsgemäß sind ${p} davon Comics.`, q: "Comic-Ausleihen", unit: "Ausleihen", week: [2000, 8000], ps: [8, 10, 12, 15, 20] },
  { key: "hallenbad", year: (n) => `Ein Hallenbad erwartet im nächsten Jahr etwa ${n} Besuche.`, share: (p) => `Erfahrungsgemäß sind ${p} der Besuche von Kindern.`, q: "Kinderbesuche", unit: "Besuche", week: [1000, 3000], ps: [30, 35, 40, 45] },
  { key: "bäckerei", year: (n) => `Eine Bäckerei plant, im nächsten Jahr etwa ${n} Brötchen zu verkaufen.`, share: (p) => `Erfahrungsgemäß sind ${p} davon Körnerbrötchen.`, q: "verkaufte Körnerbrötchen", unit: "Brötchen", week: [2000, 6000], ps: [15, 20, 25, 30] },
  { key: "tierheim", year: (n) => `Ein Tierheim rechnet im nächsten Jahr mit etwa ${n} Anrufen.`, share: (p) => `Erfahrungsgemäß geht es bei ${p} der Anrufe um entlaufene Katzen.`, q: "Anrufe wegen entlaufener Katzen", unit: "Anrufe", week: [60, 200], ps: [10, 15, 20, 25] },
];

const erwartung = block("zufall-erwartung", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level === 3) {
    const ctx = pick(rng, YEAR_CTX);
    const p = pick(rng, ctx.ps);
    const g = 100 / gcd(p, 100);
    const unitW = (g * 10) / gcd(g, 10); // Wochenzahl: Vielfaches von g und 10 (gut im Kopf teilbar)
    const week = unitW * randInt(rng, Math.ceil(ctx.week[0] / unitW), Math.floor(ctx.week[1] / unitW));
    const year = week * 52;
    const perYear = (year * p) / 100;
    const perWeek = (week * p) / 100;
    return {
      context: ctx.key,
      intro: [P(ctx.year(fmt(year)) + " " + ctx.share(`${p} %`)), P("Ein Jahr hat 52 Wochen.")],
      steps: [retry(step(`Wie viele ${ctx.q} sind im Jahr und in einer Woche zu erwarten?`, [
        P("im Jahr: ", num(perYear, { width: 6, mistakes: [mistake(year - perYear, `Das ist der Rest. Gesucht ist nur der Anteil von ${p} %.`)] }), ` ${ctx.unit}`),
        P("in einer Woche: ", num(perWeek, { width: 5, mistakes: [mistake(week, "Das sind alle Fälle einer Woche. Nimm davon noch " + p + " %.")] }), ` ${ctx.unit}`),
      ], `Rechne zuerst den Jahresanteil: Wie viele von ${fmt(year)} Fällen sind ${p} %?`,
      `${p} % von ${fmt(year)} = ${fmt(perYear)}; ${fmt(perYear)} : 52 = ${fmt(perWeek)}`),
      `Rechne zuerst den Jahresanteil: ${fmt(year)} · ${p} : 100. Danach teilst du durch 52.`)],
    };
  }
  const ctx = pick(rng, ERW_CTX.filter((c) => (level === 1 ? c.ps.some((p) => p === 0.5 || p === 0.25) : c.ps.some((p) => p !== 0.5 && p !== 0.25))));
  const p = pick(rng, ctx.ps.filter((x) => (level === 1 ? x === 0.5 || x === 0.25 : x !== 0.5 && x !== 0.25)));
  const ns = level === 1 ? [20, 40, 60, 80, 100, 200, 400, 1000, 2000] : [50, 100, 150, 200, 250, 300, 400, 500, 1000, 1200];
  const n = pick(rng, (ctx.ns ?? ns).filter((x) => Number.isInteger(Math.round(x * p * 1e6) / 1e6)));
  const e = Math.round(n * p);
  const pForm = level === 1 ? pick(rng, [dec(p), pct(p * 100), vulgar(Math.round(p * 100), 100) ?? dec(p)]) : rng() < 0.3 ? pct(p * 100) : dec(p);
  return {
    context: ctx.key,
    intro: [P(ctx.text(pForm, name))],
    steps: [
      retry(step(ctx.q(fmt(n), name), [P("Zu erwarten: ", num(e, { width: 4, mistakes: [mistake(n - e, "Das ist die Anzahl für das Gegenteil."), mistake(Math.round(n / p), "Multipliziere die Anzahl der Versuche mit der Wahrscheinlichkeit.")] }), ctx.unit === "-mal" ? "-mal" : " " + ctx.unit)],
        `Es gibt ${fmt(n)} Versuche und die Wahrscheinlichkeit ${pForm}. Welche Rechnung ergibt die erwartete Anzahl?`,
        `${fmt(n)} · ${dec(p)} = ${fmt(e)}`),
        `Schreibe zuerst die Zahl der Versuche auf: ${fmt(n)}. Dann multiplizierst du sie mit der Wahrscheinlichkeit ${dec(p)}.`),
      ...(level === 2 ? [retry(step("Ein normaler Würfel: Wie viele Würfe sind nötig, damit etwa 30 Sechsen zu erwarten sind?", [P("Anzahl der Würfe: ", num(180, { width: 4, mistakes: [mistake(5, "Teile die 30 Sechsen nicht durch 6, sondern überlege, wie viele Würfe zu einer Sechs gehören."), mistake(36, "Multipliziere die 30 Sechsen mit 6.")] }))],
        "Etwa jeder sechste Wurf zeigt eine Sechs. Wie viele Würfe brauchst du für 30 Sechsen?",
        "30 Sechsen sind zu erwarten, wenn man 30 · 6 = 180-mal würfelt."),
        "Für 1 Sechs brauchst du etwa 6 Würfe, für 2 Sechsen etwa 12. Setze das bis 30 Sechsen fort.")] : []),
    ],
  };
});

// --- zufall-experimentieren (Versuchsprotokoll statt Experimentierfeld) ------

const experimentieren = block("zufall-experimentieren", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const rows = draw(() => Array.from({ length: 5 }, () => Array.from({ length: 10 }, () => (rng() < 0.5 ? "K" : "Z"))), (r) => { const k = r.flat().filter((x) => x === "K").length; return k >= 18 && k <= 32; });
    const k = rows.flat().filter((x) => x === "K").length;
    return {
      context: "münze protokoll",
      intro: [P(`${name} hat eine Münze 50-mal geworfen und notiert: K = Kopf, Z = Zahl.`),
        { t: "table", head: [["Würfe"], ["Ergebnisse"]], rows: rows.map((r, i) => [[`${i * 10 + 1}–${i * 10 + 10}`], [r.join(" ")]]), rowHeads: true }],
      steps: [
        retry(step("Wie oft lag Kopf oben?", [P("Kopf: ", num(k, { mistakes: [mistake(50 - k, "Das ist die Anzahl von Zahl.")] }), "-mal")], `Zähle bei ${name} die K Zeile für Zeile: Wie viele stehen in der ersten Zeile, wie viele in der zweiten, wie viele in der letzten?`, `Kopf fiel ${k}-mal.`),
          `Zähle zuerst die K in der ersten Zeile: ${rows[0].filter((x) => x === "K").length}. Zähle dann Zeile für Zeile weiter.`),
        retry(step("Gib die relative Häufigkeit von Kopf als Schätzwert für P(Kopf) an.", [P("P(Kopf) ≈ ", dgap(k / 50, { mistakes: [mistake(k, "Teile durch 50 Würfe.")] }))],
          `Wie viele K der 50 Würfe zählst du? Welchen Anteil haben sie?`, `${k} : 50 = ${dec(k / 50)}`),
          `Teile die gezählten ${k} K durch die 50 Würfe.`)],
    };
  }
  if (level === 2) {
    const face = randInt(rng, 1, 6);
    const probs = range(1, 6).map((x) => (x === face ? 0.3 : 0.14));
    const n = 200;
    const counts = draw(() => multinom(rng, n, probs), (c) => Math.abs(c[face - 1] / n - 0.3) < 0.04);
    const target = pick(rng, [face, face, randInt(rng, 1, 6)]);
    const k = counts[target - 1];
    const r = Math.floor((200 * k + n) / (2 * n)) / 100;
    return {
      context: "gezinkter würfel",
      intro: [P(`${name} vermutet, dass ein Würfel gezinkt ist, und würfelt 200-mal:`),
        { t: "table", head: [["Augenzahl"], ...range(1, 6).map((x) => [String(x)] as Inline[])], rows: [[["Anzahl"], ...counts.map((c) => [fmt(c)] as Inline[])]], rowHeads: true }],
      steps: [
        retry(step(`Schätze mit den Daten die Wahrscheinlichkeit, eine ${target} zu würfeln. Runde auf Hundertstel.`, [P(`P(${target}) ≈ `, dgap(k / 200, { round: 2, mistakes: [
          mistake(k, "Teile durch die Anzahl aller Würfe (200)."),
          ...(Math.abs(0.17 - k / 200) > 0.0051 ? [mistake(0.17, "Das wäre ein fairer Würfel. Schätze mit den Daten.")] : []),
        ] }))],
          `In der Tabelle steht die Anzahl für die ${target}. Wie groß ist ihr Anteil an den ${n} Würfen?`, `${k} : 200 = ${dec(k / 200)}${Math.abs(k / 200 - r) > 1e-9 ? " ≈ " + dec(r) : ""}`),
          `In der Tabelle steht für die ${target} die Anzahl ${fmt(k)}. Teile sie durch die 200 Würfe.`),
        step("Was sagt der Schätzwert, was sagt er nicht?", [choice(rng, "Er ist ein Schätzwert aus 200 Würfen und kann vom echten Wert abweichen.", ["Er ist der genaue Wert für die Wahrscheinlichkeit dieses Würfels.", "Er sagt sicher, dass der Würfel gezinkt ist.", "Er ist immer größer als die echte Wahrscheinlichkeit."], 4)],
          `Der Wert stammt aus ${n} Würfen. Was kann er über den echten Würfel verraten und was nicht?`,
          "200 Würfe liefern nur einen Schätzwert – der echte Wert kann etwas davon abweichen."),
      ],
    };
  }
  const obj = pick(rng, [["eine Reißzwecke", "Rücken", 55, 68], ["einen Kronkorken", "Zacken oben", 35, 45], ["einen Legostein", "Noppen oben", 25, 35], ["einen Pappbecher", "Seite", 65, 75]] as [string, string, number, number][]);
  const p = randInt(rng, obj[2], obj[3]) / 100;
  const series = draw(() => Array.from({ length: 5 }, () => binom(rng, 100, p)), (s) => Math.abs(s.reduce((a, b) => a + b, 0) / 500 - p) <= 0.02);
  const total = series.reduce((a, b) => a + b, 0);
  return {
    context: "versuchsreihe " + obj[1],
    intro: [P(`${name} wirft ${obj[0]} 500-mal in fünf Serien zu je 100 Würfen und zählt „${obj[1]}“.`),
      { t: "table", head: [["Serie"], ...range(1, 5).map((i) => [String(i)] as Inline[])], rows: [[[`„${obj[1]}“`], ...series.map((s) => [String(s)] as Inline[])]], rowHeads: true }],
    steps: [
      retry(step(`Wie oft kam „${obj[1]}“ insgesamt vor?`, [P("insgesamt: ", num(total, { mistakes: [mistake(Math.round(total / 5), "Addiere alle fünf Serien.")] }), "-mal")], `${name} hat fünf Serien zu je 100 Würfen. Addiere die fünf Trefferzahlen.`, `${series.join(" + ")} = ${total}`),
        `Addiere zuerst die ersten beiden Serien: ${series[0]} + ${series[1]} = ${series[0] + series[1]}. Nimm dann die nächste dazu.`),
      retry(step(`Gib einen Schätzwert für die Wahrscheinlichkeit von „${obj[1]}“ an (auf Hundertstel).`, [P(`P(${obj[1]}) ≈ `, dgap(total / 500, { round: 2, roundSlack: 2, mistakes: [mistake(total, "Teile durch alle 500 Würfe.")] }))],
        `Auf wie viele der 500 Würfe von ${name} beziehst du die Treffer aus Schritt 1?`, `${total} : 500 = ${dec(total / 500)}; auf Hundertstel gerundet: ${dec(Math.round((total / 500) * 100) / 100)}.`),
        `Teile die Treffer aus Schritt 1, ${total}, durch die 500 Würfe.`)],
  };
});

// --- zufall-grosse-zahlen ------------------------------------------------------

/** Wahrscheinlichkeit für mindestens k Sechsen bei n Würfen (fairer Würfel) */
function tail6(n: number, k: number): number {
  let sum = 0;
  for (let j = k; j <= n; j++) {
    let c = 1;
    for (let i = 0; i < j; i++) c = (c * (n - i)) / (i + 1);
    sum += c * (1 / 6) ** j * (5 / 6) ** (n - j);
  }
  return sum;
}

const GZ_OPTS = [
  "Ja, der Würfel ist wahrscheinlich gezinkt.",
  "Nein, die Anzahl passt noch gut zu einem normalen Würfel.",
  "Das kann man nach so wenigen Würfen noch nicht sagen.",
];

const STAB: { s: string; ok: boolean; why: string }[] = [
  { s: "Bei vielen Würfen liegt der Anteil der Sechsen meistens nahe bei ⅙.", ok: true, why: "Bei langen Reihen stabilisiert sich die relative Häufigkeit." },
  { s: "Bei kurzen Versuchsreihen schwanken die relativen Häufigkeiten stärker als bei langen.", ok: true, why: "Bei wenigen Versuchen wirkt jeder einzelne Wurf stark auf den Anteil." },
  { s: "Auch nach 1 000 Münzwürfen muss Kopf nicht genau 500-mal gefallen sein.", ok: true, why: "Nur der Anteil liegt nahe bei 50 %, die genaue Anzahl schwankt." },
  { s: "Je länger die Versuchsreihe, desto besser eignet sich die relative Häufigkeit als Schätzwert.", ok: true, why: "Lange Reihen schwanken weniger." },
  { s: "Nach 10 000 Münzwürfen liegt der Anteil von Kopf sehr wahrscheinlich nahe bei 50 %.", ok: true, why: "Bei so vielen Würfen stabilisiert sich der Anteil." },
  { s: "Nach 600 Würfen hat man genau 100 Sechsen.", ok: false, why: "Etwa 100 sind zu erwarten, genau 100 sind aber nicht sicher." },
  { s: "Wenn fünfmal hintereinander Kopf fiel, kommt beim nächsten Wurf eher Zahl.", ok: false, why: "Die Münze hat kein Gedächtnis: Kopf und Zahl bleiben gleich wahrscheinlich." },
  { s: "Bei 10 Münzwürfen fällt immer genau 5-mal Kopf.", ok: false, why: "Bei 10 Würfen schwankt die Anzahl stark, z. B. 3- oder 7-mal Kopf." },
  { s: "Wer 20-mal keine Sechs hatte, bekommt jetzt bestimmt bald eine – die Sechs ist ‚dran‘.", ok: false, why: "Der Würfel hat kein Gedächtnis: Die Sechs hat bei jedem Wurf die Wahrscheinlichkeit ⅙." },
  { s: "Bei 12 Würfen kommt jede Augenzahl genau zweimal.", ok: false, why: "Bei so wenigen Würfen sind die Anzahlen sehr unterschiedlich." },
  { s: "Die relative Häufigkeit nach 10 Würfen ist genauso verlässlich wie nach 1 000 Würfen.", ok: false, why: "Kurze Reihen schwanken viel stärker." },
];

const grosseZahlen = block("zufall-grosse-zahlen", (level, rng) => {
  const [a, b] = twoNames(rng);
  if (level === 1) {
    const kind = pick(rng, ["kurz", "kurz", "lang-ok", "lang-gezinkt"] as const);
    let n: number, k: number, ans: number, why: string;
    if (kind === "kurz") {
      // etwas mehr Sechsen als erwartet, aber bei einem fairen Würfel noch gut möglich (P(mindestens k) ≥ 10 %)
      const pair = draw(() => { const nn = pick(rng, [12, 18, 20, 24, 30]); return { nn, kk: randInt(rng, Math.floor(nn / 6) + 1, Math.floor(nn / 6) + 3) }; }, (x) => tail6(x.nn, x.kk) >= 0.1);
      n = pair.nn; k = pair.kk; ans = 2;
      why = `Zu erwarten wären etwa ${fmt(n / 6)} Sechsen. ${k} Sechsen bei nur ${n} Würfen kommen auch bei einem normalen Würfel oft vor – die Anzahl schwankt bei so wenigen Würfen stark.`;
    }
    else if (kind === "lang-ok") { n = pick(rng, [600, 1200, 1800, 3000]); k = n / 6 + randInt(rng, -n / 120, n / 120); ans = 1; why = `Zu erwarten sind etwa ${fmt(n / 6)} Sechsen (⅙ von ${fmt(n)}). ${fmt(k)} liegt nahe daran.`; }
    else { n = pick(rng, [600, 1200, 1800, 3000]); k = Math.round(n * pick(rng, [0.3, 0.33, 0.28])); ans = 0; why = `Zu erwarten wären etwa ${fmt(n / 6)} Sechsen. ${fmt(k)} sind bei so vielen Würfen viel zu viele.`; }
    return {
      context: "würfel gezinkt",
      intro: [P(`${a} würfelt ${fmt(n)}-mal und bekommt ${fmt(k)}-mal eine Sechs. ${a} fragt sich, ob der Würfel gezinkt ist.`)],
      steps: [retry(step("Was kann man sagen?", [{ t: "choice", options: GZ_OPTS, answer: [ans] }], `Bei ${fmt(n)} Würfen und ${fmt(k)} Sechsen: Wie viele Sechsen wären bei einem normalen Würfel etwa zu erwarten?`, why),
        `Bei ${fmt(n)} Würfen wären etwa ${fmt(n / 6)} Sechsen zu erwarten. Vergleiche das mit den ${fmt(k)} Sechsen von ${a}.`)],
    };
  }
  if (level === 2) {
    const dev = pick(rng, [
      { what: "eine Münze", ev: "Kopf", p: [1, 2] as [number, number], share: "der Anteil von Kopf" },
      { what: "ein Glücksrad mit einem roten und einem blauen Feld, beide gleich groß", ev: "Rot", p: [1, 2] as [number, number], share: "der Anteil von Rot" },
      { what: "einen Würfel", ev: "eine gerade Zahl", p: [1, 2] as [number, number], share: "der Anteil der geraden Zahlen" },
      { what: "einen Würfel", ev: "eine Sechs", p: [1, 6] as [number, number], share: "" },
      { what: "einen Tetraeder-Würfel", ev: "eine Vier", p: [1, 4] as [number, number], share: "" },
    ]);
    const n = pick(rng, [10, 20]);
    const mult = pick(rng, [10, 50, 100]);
    const unitW = dev.what.includes("Glücksrad") ? "Drehungen" : "Würfen";
    const unitA = dev.what.includes("Glücksrad") ? "Drehungen" : "Würfe";
    const opts = [`bei ${n} ${unitW}`, `bei ${fmt(n * mult)} ${unitW}`, "Beides ist gleich wahrscheinlich."];
    const intro = [P(`${a} ${dev.what.includes("Glücksrad") ? "dreht" : "wirft"} ${dev.what}.`)];
    if (dev.p[1] === 2 && rng() < 0.45) {
      return {
        context: "nah am erwartungswert " + dev.ev,
        intro,
        steps: [retry(step(`Wann ist es wahrscheinlicher, dass ${dev.share} zwischen 40 % und 60 % liegt: ${opts[0]} oder ${opts[1]}?`, [{ t: "choice", options: opts, answer: [1] }],
          `Wie stark schwankt der Anteil bei ${n} ${unitW} im Vergleich zu ${fmt(n * mult)} ${unitW}?`,
          `Bei ${fmt(n * mult)} ${unitW} stabilisiert sich die relative Häufigkeit nahe 50 % – ein Anteil zwischen 40 % und 60 % ist dann fast sicher. Bei ${n} ${unitW} sind größere Abweichungen häufig.`),
          `Die längere Reihe hat ${mult}-mal so viele ${unitA} wie die kürzere. Prüfe dann, in welcher Reihe der Anteil stärker um die Hälfte schwankt.`)],
      };
    }
    const expect = (n * dev.p[0]) / dev.p[1];
    const k = draw(() => randInt(rng, 1, n - 1), (x) => Math.abs(x - expect) >= Math.max(2, n * 0.2));
    return {
      context: "kurz gegen lang " + dev.ev,
      intro,
      steps: [retry(step(`Was ist wahrscheinlicher: genau ${k}-mal „${dev.ev}“ ${opts[0]} oder genau ${fmt(k * mult)}-mal „${dev.ev}“ ${opts[1]}?`, [{ t: "choice", options: opts, answer: [0] }],
        `Zu erwarten wäre ein Anteil von etwa ${pText(dev.p[0], dev.p[1])}. Wo sind große Abweichungen davon eher möglich?`,
        `Der Anteil ist in beiden Fällen ${pText(k, n)} und weicht stark von ${pText(dev.p[0], dev.p[1])} ab. Bei ${fmt(n * mult)} ${unitW} stabilisiert sich die relative Häufigkeit – so eine Abweichung ist dann sehr unwahrscheinlich, bei ${n} ${unitW} dagegen gut möglich.`),
        `Der Anteil ${pText(k, n)} ist bei beiden Reihen gleich. Prüfe dann, in welcher Reihe eine so große Abweichung eher vorkommt.`)],
    };
  }
  const ta = rng() < 0.5, tb = rng() < 0.5;
  const sa = pick(rng, STAB.filter((x) => x.ok === ta));
  const sb = pick(rng, STAB.filter((x) => x.ok === tb && x !== sa));
  const opts = [`Nur ${a} hat recht.`, `Nur ${b} hat recht.`, "Beide haben recht.", "Keiner von beiden hat recht."];
  const ans = ta && tb ? 2 : ta ? 0 : tb ? 1 : 3;
  const judge = (x: typeof sa, who: string) => `${who}: ${x.ok ? "stimmt" : "stimmt nicht"}. ${x.why}`;
  const node = { t: "choice", options: opts, answer: [ans] } as Extract<Content, { t: "choice" }>;
  node.mistakes = opts.flatMap((_option, i) => (i === ans ? [] : [{
    option: i,
    message: "Prüfe jede der beiden Aussagen einzeln.",
    why: "Bei langen Reihen stabilisiert sich nur der Anteil, nie die genaue Anzahl. Und das Gerät hat kein Gedächtnis: Frühere Ergebnisse ändern die nächste Wahrscheinlichkeit nicht.",
    rule: "Der Anteil nähert sich mit vielen Versuchen der Wahrscheinlichkeit; ein Würfel oder eine Münze merkt sich nichts.",
    next: `Lies die Aussagen von ${a} und ${b} noch einmal und prüfe jede für sich.`,
    short: "Nur der Anteil stabilisiert sich, die genaue Anzahl nicht.",
  }]));
  return {
    context: "aussagen",
    intro: [P(`${a} sagt: „${sa.s}“`), P(`${b} sagt: „${sb.s}“`)],
    steps: [retry(step("Wer hat recht?", [node], "Prüfe jede Aussage einzeln: Gilt sie für den Anteil, für die genaue Anzahl oder für beides?",
      `${judge(sa, a)} ${judge(sb, b)}`),
      `Nimm zuerst die Aussage von ${a}: Geht es um den Anteil oder um die genaue Anzahl? Prüfe dann die Aussage von ${b} genauso.`)],
  };
});

// ===========================================================================
// 6.3 Laplace-Wahrscheinlichkeit
// ===========================================================================

// --- laplace-erkennen ----------------------------------------------------------

const LAP_YES = [
  "Eine Münze wird geworfen: Kopf oder Zahl.",
  "Ein Spielwürfel wird geworfen: die Augenzahl.",
  "Ein Tetraeder-Würfel wird geworfen: die Zahl 1, 2, 3 oder 4.",
  "Ein Glücksrad mit 8 gleich großen Feldern (Nummern 1 bis 8) wird gedreht: die Nummer.",
  "Aus einer Lostrommel mit 50 nummerierten Losen wird eines gezogen: die Losnummer.",
  "Aus einem gemischten Skatspiel wird eine Karte gezogen: welche Karte es ist.",
  "Aus einem Beutel mit einer roten, einer blauen und einer grünen Kugel wird eine gezogen: die Farbe.",
];
const LAP_NO = [
  "Ein Elfmeter wird geschossen: Tor oder kein Tor.",
  "Eine Reißzwecke wird geworfen: Rücken oder Seite.",
  "Ein Marmeladenbrot fällt vom Tisch: Marmeladenseite oben oder unten.",
  "Ein Basketballer wirft einen Freiwurf: Treffer oder kein Treffer.",
  "Eine Streichholzschachtel wird geworfen: auf welcher Seite sie landet.",
  "Ein Legostein wird geworfen: auf welcher Seite er landet.",
  "Zwei Würfel werden geworfen: die Augensumme.",
];

const LAP_EQ_OPTS = [
  "Ja, alle Felder sind gleich groß.",
  "Nein, weil jedes Feld eine andere Zahl trägt.",
  "Nein, weil die Felder unterschiedlich groß sind.",
  "Nein, weil man vorher nicht sagen kann, wo der Zeiger stehen bleibt.",
];
const LAP_UNEQ_OPTS = [
  "Nein, die Felder sind unterschiedlich groß.",
  "Ja, weil jede Zahl nur einmal vorkommt.",
  "Ja, weil man das Ergebnis nicht vorhersagen kann.",
  "Ja, weil das Rad symmetrisch aussieht.",
];

interface LapPart { ergebnis: string; yes: boolean }
const laplaceErkennen = block("laplace-erkennen", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const nYes = randInt(rng, 1, 3);
    const yes = sample(rng, LAP_YES, nYes);
    const no = sample(rng, LAP_NO, 4 - nYes);
    return {
      steps: [retry(step("Bei welchen Zufallsexperimenten sind alle Ergebnisse gleich wahrscheinlich (Laplace-Experiment)? Wähle alle aus.", [multiChoice(rng, yes, no)],
        "Nimm dir jeden Vorgang einzeln: Ist dort jedes Ergebnis gleich wahrscheinlich oder wird eines bevorzugt?",
        `Laplace: ${yes.map((s) => "„" + s + "“").join(" ")} Bei den anderen sind die Ergebnisse nicht gleich wahrscheinlich.`),
        `Bei „${no[0]}“ sind die Ergebnisse nicht gleich wahrscheinlich. Prüfe den nächsten Vorgang mit derselben Frage.`)],
    };
  }
  if (level === 2) {
    const kind = pick(rng, ["eq", "eq", "uneq", "uneq", "obj"] as const);
    if (kind === "obj") {
      const o = pick(rng, [
        { t: "Eine Streichholzschachtel wird geworfen. Ergebnis: die Fläche, auf der sie liegt.", why: "Die Seitenflächen sind unterschiedlich groß." },
        { t: "Ein quaderförmiger Radiergummi wird geworfen. Ergebnis: die Fläche, auf der er liegt.", why: "Die Flächen sind unterschiedlich groß." },
        { t: "Ein Spielwürfel, an dem eine Ecke abgeschliffen ist, wird geworfen. Ergebnis: die Augenzahl.", why: "Der Würfel ist nicht mehr symmetrisch." },
        { t: "Ein Legostein wird geworfen. Ergebnis: die Seite, auf der er landet.", why: "Die Seiten sind unterschiedlich geformt und groß." },
      ]);
      const right = `Nein, ${o.why.charAt(0).toLowerCase()}${o.why.slice(1)}`;
      const opts = shuffle(rng, [right, "Ja, weil es mehrere mögliche Ergebnisse gibt.", "Ja, weil man das Ergebnis nicht vorhersagen kann.", "Ja, jedes Zufallsexperiment ist ein Laplace-Experiment."]);
      return {
        context: "gegenstand",
        intro: [P(o.t)],
        steps: [step("Ist das ein Laplace-Experiment?", [{ t: "choice", options: opts, answer: [opts.indexOf(right)] }], "Achte auf die Form des Gegenstands: Ist er überall gleich aufgebaut oder an einer Stelle anders?", `Kein Laplace-Experiment: ${o.why}`)],
      };
    }
    const nF = randInt(rng, 3, 6);
    const weights = kind === "eq" ? Array.from({ length: nF }, () => 1) : draw(() => Array.from({ length: nF }, () => pick(rng, [1, 1, 2, 3])), (w) => new Set(w).size > 1);
    const cols = sample(rng, WHEEL_COLORS, Math.min(nF, 5));
    const sectors: Sector[] = weights.map((w, i) => ({ color: cols[i % cols.length], label: String(i + 1), ...(w !== 1 ? { weight: w } : {}) }));
    const eq = kind === "eq";
    const opts = shuffle(rng, eq ? LAP_EQ_OPTS : LAP_UNEQ_OPTS);
    return {
      context: "glücksrad",
      intro: [P(`${name} dreht das Glücksrad. Ergebnis ist die Zahl, auf der der Zeiger stehen bleibt.`), wheel(shuffle(rng, sectors))],
      steps: [step("Ist das ein Laplace-Experiment?", [{ t: "choice", options: opts, answer: [opts.indexOf(eq ? LAP_EQ_OPTS[0] : LAP_UNEQ_OPTS[0])] }],
        `Das Rad hat ${nF} Felder. Sind alle gleich groß oder gibt es größere und kleinere?`, kind === "eq" ? `Alle ${nF} Felder sind gleich groß, also ist jede Zahl gleich wahrscheinlich.` : "Größere Felder werden öfter getroffen. Die Zahlen sind nicht gleich wahrscheinlich.")],
    };
  }
  // Stufe 3: Hängt davon ab, was man als Ergebnis notiert
  const kind = randInt(rng, 0, 3);
  let intro: string;
  let parts: LapPart[];
  let explain: string;
  if (kind === 0) {
    const cols = sample(rng, ["rote", "gelbe", "grüne", "weiße", "orange"], 3);
    const eq = rng() < 0.3;
    const counts = eq ? Array.from({ length: 3 }, () => randInt(rng, 2, 5)).map((_, __, a) => a[0]) : draw(() => cols.map(() => randInt(rng, 1, 6)), (c) => new Set(c).size > 1);
    intro = `In einer Tüte sind ${joinAnd(cols.map((c, i) => `${counts[i]} ${c}`))} Fruchtgummis. ${name} nimmt blind eins heraus.`;
    parts = [{ ergebnis: "welches Stück (jedes Fruchtgummi einzeln)", yes: true }, { ergebnis: "die Farbe des Fruchtgummis", yes: eq }];
    explain = `Jedes einzelne Stück ist gleich wahrscheinlich. Die Farben sind ${eq ? "auch gleich wahrscheinlich, weil es von jeder Farbe gleich viele gibt" : "nicht gleich wahrscheinlich, weil es unterschiedlich viele von jeder Farbe gibt"}.`;
  } else if (kind === 1) {
    const n = pick(rng, [6, 8]);
    const cols = sample(rng, ["Rot", "Blau", "Gelb"], pick(rng, [2, 3]));
    const eq = n % cols.length === 0 && rng() < 0.4;
    const counts = eq ? cols.map(() => n / cols.length) : draw(() => cols.map(() => randInt(rng, 1, n)), (c) => c.reduce((a, b) => a + b, 0) === n && new Set(c).size > 1);
    intro = `Ein Glücksrad hat ${n} gleich große Felder mit den Nummern 1 bis ${n}: ${joinAnd(cols.map((c, i) => `${counts[i]} ${counts[i] === 1 ? "Feld ist" : "Felder sind"} ${c.toLowerCase()}`)).replace(/ (ist|sind) (\w+), /g, " $1 $2, ")}.`;
    parts = [{ ergebnis: "die Nummer des Feldes", yes: true }, { ergebnis: "die Farbe des Feldes", yes: eq }];
    explain = `Alle Felder sind gleich groß, also ist jede Nummer gleich wahrscheinlich. Die Farben sind ${eq ? "gleich wahrscheinlich, weil jede Farbe gleich viele Felder hat" : "nicht gleich wahrscheinlich, weil sie unterschiedlich viele Felder haben"}.`;
  } else if (kind === 2) {
    intro = `${name} wirft zwei Spielwürfel, einen roten und einen blauen.`;
    const opts = shuffle(rng, [
      { ergebnis: "das Zahlenpaar (rot, blau), z. B. (2, 5)", yes: true },
      { ergebnis: "die Augensumme", yes: false },
      { ergebnis: "Pasch oder kein Pasch", yes: false },
      { ergebnis: "die Augenzahl des roten Würfels", yes: true },
    ]).slice(0, 3);
    parts = opts;
    const why2: Record<string, string> = {
      "das Zahlenpaar (rot, blau), z. B. (2, 5)": "Die 36 Zahlenpaare sind gleich wahrscheinlich.",
      "die Augensumme": "Die Augensummen entstehen aus unterschiedlich vielen Paaren (7 aus 6 Paaren, 2 nur aus einem).",
      "Pasch oder kein Pasch": "Pasch sind 6 der 36 Paare, kein Pasch 30 – nicht gleich wahrscheinlich.",
      "die Augenzahl des roten Würfels": "Jede Augenzahl des roten Würfels ist gleich wahrscheinlich.",
    };
    explain = parts.map((x) => why2[x.ergebnis]).join(" ");
  } else {
    intro = `${name} zieht eine Karte aus einem gemischten Skatspiel (32 Karten: je 8 Karten Kreuz, Pik, Herz, Karo; in jeder Farbe 7, 8, 9, 10, Bube, Dame, König, Ass).`;
    parts = shuffle(rng, [
      { ergebnis: "welche Karte es ist", yes: true },
      { ergebnis: "die Farbe: Kreuz, Pik, Herz oder Karo", yes: true },
      { ergebnis: "Bild (Bube, Dame, König) oder kein Bild", yes: false },
      { ergebnis: "Ass oder kein Ass", yes: false },
    ]).slice(0, 3);
    const why3: Record<string, string> = {
      "welche Karte es ist": "Jede der 32 Karten ist gleich wahrscheinlich.",
      "die Farbe: Kreuz, Pik, Herz oder Karo": "Jede Farbe hat 8 Karten, also sind die Farben gleich wahrscheinlich.",
      "Bild (Bube, Dame, König) oder kein Bild": "Bild (12 Karten) und kein Bild (20 Karten) sind nicht gleich wahrscheinlich.",
      "Ass oder kein Ass": "Ass (4 Karten) und kein Ass (28 Karten) sind nicht gleich wahrscheinlich.",
    };
    explain = parts.map((x) => why3[x.ergebnis]).join(" ");
  }
  return {
    context: ["fruchtgummi", "glücksrad farben", "zwei würfel", "skat"][kind],
    intro: [P(intro)],
    steps: [retry(step("Ist es ein Laplace-Experiment, wenn man so das Ergebnis festlegt?", [
      { t: "table", head: [["Ergebnis ist …"], ["Laplace?"]], rows: parts.map((pt) => [[pt.ergebnis], [yesNo(pt.yes)]]) },
    ], "Nimm die erste Zeile: Sind alle Ergebnisse, die dort als Ergebnis zählen, gleich wahrscheinlich?", explain),
      `Vergleiche bei „${parts[0].ergebnis}“, ob es von jedem Ergebnis gleich viele gibt. Erst dann entscheiden.`)],
  };
});

// --- laplace-berechnen ---------------------------------------------------------

interface Ev { text: string; test: (x: number) => boolean }
const DIE_EVENTS = (n: number): Ev[] => [
  { text: "eine gerade Zahl", test: (x) => x % 2 === 0 },
  { text: "eine ungerade Zahl", test: (x) => x % 2 === 1 },
  { text: "eine Primzahl", test: isPrime },
  ...range(2, n - 1).map((a) => ({ text: `eine Zahl größer als ${a}`, test: (x: number) => x > a })),
  ...range(2, n - 1).map((a) => ({ text: `eine Zahl, die höchstens ${a} ist`, test: (x: number) => x <= a })),
  ...range(2, n - 1).map((a) => ({ text: `eine Zahl, die mindestens ${a} ist`, test: (x: number) => x >= a })),
  ...range(1, n).map((a) => ({ text: `keine ${a}`, test: (x: number) => x !== a })),
  { text: `ein Teiler von ${n}`, test: (x) => n % x === 0 },
];

interface CardEv { text: string; k: number }
const SKAT: CardEv[] = [
  { text: "eine Dame", k: 4 }, { text: "ein Ass", k: 4 }, { text: "eine Kreuz-Karte", k: 8 }, { text: "eine Herz-Karte", k: 8 },
  { text: "eine schwarze Karte (Kreuz oder Pik)", k: 16 }, { text: "eine rote Karte (Herz oder Karo)", k: 16 },
  { text: "ein Bild (Bube, Dame oder König)", k: 12 }, { text: "eine rote Dame", k: 2 }, { text: "der Herz-König", k: 1 },
  { text: "eine Zahlenkarte (7, 8, 9 oder 10)", k: 16 }, { text: "ein schwarzer Bube", k: 2 }, { text: "keine Pik-Karte", k: 24 },
  { text: "kein Ass", k: 28 }, { text: "eine Karo-Karte mit Bild", k: 3 },
];

const WORDS = ["MATHEMATIK", "WAHRSCHEINLICHKEIT", "BANANE", "ANANAS", "HANNOVER", "BRAUNSCHWEIG", "WOLFSBURG", "CUXHAVEN", "NORDSEE", "HEIDSCHNUCKE", "WATTENMEER", "LEUCHTTURM", "ABRAKADABRA", "SALAMANDER", "KAKADU", "PAPAGEI", "SCHOKOLADE", "ERDBEERE", "KAROTTE", "ZUFALL", "MARMELADE", "OSTERHASE"];
const VOWELS = new Set(["A", "E", "I", "O", "U"]);

const laplaceBerechnen = block("laplace-berechnen", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const dev = pick(rng, [{ n: 6, t: "einen Spielwürfel" }, { n: 6, t: "einen Spielwürfel" }, { n: 4, t: "einen Tetraeder-Würfel (1 bis 4)" }, { n: 8, t: "einen Oktaeder-Würfel (1 bis 8)" }]);
    const ev = draw(() => pick(rng, DIE_EVENTS(dev.n)), (e) => { const k = range(1, dev.n).filter(e.test).length; return k > 0 && k < dev.n; });
    const fav = range(1, dev.n).filter(ev.test);
    const k = fav.length;
    const [redN, redD] = reduce(k, dev.n);
    const unbedenklich = (x: number) => x !== redN && x !== redD;
    const bruchTipp = unbedenklich(k) && unbedenklich(dev.n)
      ? `Im Zähler steht die günstige Anzahl, im Nenner ${dev.n}. Welcher gemeinsame Teiler steckt in ${k} und ${dev.n}?`
      : unbedenklich(dev.n)
      ? `Im Nenner steht ${dev.n}. Welcher gemeinsame Teiler steckt in Zähler und Nenner?`
      : undefined;
    const bruchSchritt = step("Gib die Wahrscheinlichkeit als vollständig gekürzten Bruch an.", [P(`P(${ev.text}) = `, pfrac(k, dev.n))],
      "Setze günstige : mögliche ein. Welcher gemeinsame Teiler steckt in beiden Zahlen?", `P = ${frChain(k, dev.n)}`);
    return {
      context: "würfel",
      intro: [P(`${name} wirft ${dev.t}. Gesucht ist die Wahrscheinlichkeit für ${ev.text}.`)],
      steps: [
        retry(step("Wie viele Ergebnisse sind günstig, wie viele möglich?", [
          P("günstige Ergebnisse: ", num(k, { mistakes: [mistake(dev.n - k, "Das sind die ungünstigen Ergebnisse.")] })),
          P("mögliche Ergebnisse: ", num(dev.n)),
        ], `Schreibe die Zahlen 1 bis ${dev.n} auf und markiere die passenden.`, `Günstig: ${fav.join(", ")} (${k}), möglich: ${dev.n}`),
          `Beginne mit der Eins: Sie gehört ${ev.test(1) ? "dazu" : "nicht dazu"}. Prüfe dann die Zwei genauso.`),
        bruchTipp ? retry(bruchSchritt, bruchTipp) : bruchSchritt,
      ],
    };
  }
  if (level === 2) {
    const kind = pick(rng, ["skat", "skat", "los", "klasse"] as const);
    let intro: string, q: string, k: number, n: number, why: string, firstRetry: string;
    if (kind === "skat") {
      const ev = pick(rng, SKAT);
      n = 32; k = ev.k;
      intro = `${name} zieht eine Karte aus einem gemischten Skatspiel. Es hat 32 Karten: Kreuz, Pik (schwarz), Herz, Karo (rot), jeweils 7, 8, 9, 10, Bube, Dame, König, Ass. Ein Bild ist Bube, Dame oder König.`;
      q = ev.text; why = `${k} von 32 Karten`;
      firstRetry = `Die günstige Anzahl kommt in den Zähler, ${n} mögliche Ergebnisse in den Nenner. Welchen Bruch erhältst du?`;
    } else if (kind === "los") {
      n = pick(rng, [20, 40, 50, 100]);
      const t = pick(rng, [2, 4, 5, 10, 20].filter((x) => x < n && n % x === 0));
      const tt = pick(rng, ["teilbar", "einstellig"] as const);
      k = tt === "teilbar" ? n / t : 9;
      intro = `In einer Lostrommel liegen ${n} Lose mit den Nummern 1 bis ${n}. ${name} zieht eines.`;
      q = tt === "teilbar" ? `eine durch ${t} teilbare Nummer` : "eine einstellige Nummer";
      why = tt === "teilbar" ? `${t}, ${2 * t}, …, ${n}: ${k} von ${n} Losen` : `1 bis 9: 9 von ${n} Losen`;
      firstRetry = `Die günstige Anzahl kommt in den Zähler, ${n} mögliche Ergebnisse in den Nenner. Welchen Bruch erhältst du?`;
    } else {
      const g = randInt(rng, 10, 16), b = randInt(rng, 10, 16);
      n = g + b; k = pick(rng, [g, b]);
      intro = `In der Klasse 7c sind ${g} Mädchen und ${b} Jungen. Für die Klassenfahrt wird ein Kind ausgelost, das die Kasse verwaltet.`;
      q = k === g && g !== b ? "ein Mädchen" : k === b && g !== b ? "ein Junge" : "ein Mädchen";
      why = `${k} von ${n} Kindern`;
      firstRetry = `Die günstige Anzahl kommt in den Zähler, der Nenner ist die Anzahl aller Kinder: ${g} + ${b}. Welchen Bruch erhältst du?`;
    }
    const perc = percentOf(k, n);
    return {
      context: kind,
      intro: [P(intro)],
      steps: [
        retry(step(`Mit welcher Wahrscheinlichkeit ${kind === "klasse" ? "wird es" : "ist es"} ${q}? Gib den gekürzten Bruch${perc !== null ? " und die Prozentzahl" : ""} an.`, [
          P("P = ", pfrac(k, n, { den: [mistake(n - k, "Teile durch alle möglichen Ergebnisse.")] }), ...(perc !== null ? [" = ", pgap(perc)] : [])),
        ], `Zähle, wie viele Ergebnisse zu „${q}“ passen. Wie viele Ergebnisse gibt es insgesamt?`, `${why}: P = ${frChain(k, n)}${perc !== null ? " = " + pct(perc) : ""}`),
          firstRetry),
        step("Welche der Zahlen kann keine Wahrscheinlichkeit sein?", [choice(rng, "1,2", ["0,8", "1", "0"], 4)],
          "Vergleiche jede Zahl mit den Grenzen 0 und 1: Welche liegt außerhalb?",
          "1,2 ist größer als 1 – das kann keine Wahrscheinlichkeit sein. 0 und 1 sind möglich, dazwischen liegt jeder Wert."),
      ],
    };
  }
  // Ereignisse, bei denen Buchstaben statt Kärtchen zu zählen zufällig dasselbe liefert, werden ausgeschlossen
  const choose = () => {
    const word = pick(rng, WORDS);
    const letters = [...word];
    const n = letters.length;
    const kind = randInt(rng, 0, 3);
    let q: string, test: (c: string) => boolean;
    const counts = new Map<string, number>();
    for (const c of letters) counts.set(c, (counts.get(c) ?? 0) + 1);
    const multi = [...counts.entries()].filter(([, v]) => v >= 2).map(([c]) => c);
    let label: string;
    if (kind === 0) { q = "einen Vokal (A, E, I, O, U)"; label = "Vokal"; test = (c) => VOWELS.has(c); }
    else if (kind === 1) { q = "einen Konsonanten (keinen Vokal)"; label = "Konsonant"; test = (c) => !VOWELS.has(c); }
    else if (kind === 2 && multi.length) { const c0 = pick(rng, multi); q = `kein ${c0}`; label = `kein ${c0}`; test = (c) => c !== c0; }
    else { const c0 = pick(rng, multi.length ? multi : letters); q = `ein ${c0}`; label = c0; test = (c) => c === c0; }
    const k = letters.filter(test).length;
    const kd = [...counts.keys()].filter(test).length;
    return { word, letters, n, q, label, test, counts, k, kd };
  };
  const { word, n, q, label, counts, k, kd } = draw(choose, (x) => x.kd * x.n !== x.k * x.counts.size);
  const distinct = counts.size;
  return {
    context: "wort " + word,
    intro: [P(`${name} schreibt jeden Buchstaben des Wortes ${word} auf ein eigenes Kärtchen, mischt die Kärtchen verdeckt und zieht eins.`)],
    steps: [retry(step(`Mit welcher Wahrscheinlichkeit zieht ${name} ${q}? Gib den gekürzten Bruch an.`, [
      P(`P(${label}) = `, pfrac(k, n, joinM(wrongFrac(kd, distinct, "Jedes Kärtchen zählt – auch doppelte Buchstaben. Wie viele Kärtchen sind es?"), { den: [mistake(n - k, "Teile durch die Anzahl aller Kärtchen.")] }))),
    ], `Bei ${word} zählt jedes Kärtchen, auch doppelte Buchstaben. Wie viele Kärtchen sind es?`,
    `${word} hat ${n} Kärtchen, ${k} davon passen: P = ${frChain(k, n)}`),
    `Nimm das erste Kärtchen und prüfe, ob es zu „${q}“ passt. Zähle dann alle passenden Kärtchen.`)],
  };
});

// --- laplace-summenregel -------------------------------------------------------

const DEVICES: { n: number; t: string }[] = [
  { n: 6, t: "einen Spielwürfel" }, { n: 6, t: "einen Spielwürfel" }, { n: 4, t: "einen Tetraeder-Würfel (1 bis 4)" },
  { n: 8, t: "einen Oktaeder-Würfel (1 bis 8)" }, { n: 12, t: "einen Zwölferwürfel (1 bis 12)" }, { n: 10, t: "ein Glücksrad mit 10 gleich großen Feldern (1 bis 10)" },
];

/** Mehrfachauswahl von Zahlen, aufsteigend sortiert */
function numChoice(correct: number[], all: number[]): Content {
  const options = [...all].sort((a, b) => a - b);
  return { t: "choice", options: options.map(String), answer: correct.map((c) => options.indexOf(c)), multiple: true };
}

function sumLine(label: string, parts: Inline[][], total: [number, number]): Content {
  const out: Inline[] = [`P(${label}) = `];
  parts.forEach((p, i) => { if (i) out.push(" + "); out.push(...p); });
  const sumDen = total[1] * parts.length;
  out.push(" = ", pfrac(total[0], total[1], wrongFrac(total[0], sumDen, "Beim Addieren bleibt der Nenner gleich – nur die Zähler werden addiert.")));
  return P(...out);
}

const summenregel = block("laplace-summenregel", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const dev = pick(rng, DEVICES);
    const [a, b] = sample(rng, range(1, dev.n), 2).sort((x, y) => x - y);
    return {
      context: "summenregel zwei",
      intro: [P(`${name} ${dev.t.includes("Glücksrad") ? "dreht" : "wirft"} ${dev.t}.`)],
      steps: [retry(step(`Berechne die Wahrscheinlichkeit für „${a} oder ${b}“ mit der Summenregel.`, [
        sumLine(`${a} oder ${b}`, [
          [`P(${a}) + P(${b}) = `, fixedDen(1, dev.n)],
          [fixedDen(1, dev.n)],
        ], [2, dev.n]),
      ], `Was steht bei P(${a}) und bei P(${b}) im Zähler, was im Nenner?`,
      `P(${a} oder ${b}) = ${fs(1, dev.n)} + ${fs(1, dev.n)} = ${frChain(2, dev.n)}`),
      `Die Wahrscheinlichkeiten von ${a} und ${b} haben denselben Nenner. Addiere dann nur die beiden Zähler.`)],
    };
  }
  if (level === 2) {
    const dev = pick(rng, DEVICES.filter((d) => d.n >= 6));
    const ev = draw(() => pick(rng, [
      { text: "eine Primzahl", test: isPrime },
      { text: "eine ungerade Zahl", test: (x: number) => x % 2 === 1 },
      { text: "eine gerade Zahl", test: (x: number) => x % 2 === 0 },
      { text: "eine durch 3 teilbare Zahl", test: (x: number) => x % 3 === 0 },
      { text: "eine Quadratzahl", test: (x: number) => [1, 4, 9].includes(x) },
      { text: `ein Teiler von ${dev.n}`, test: (x: number) => dev.n % x === 0 },
      ...range(2, dev.n - 3).map((a) => ({ text: `eine Zahl größer als ${dev.n - a}`, test: (x: number) => x > dev.n - a })),
    ]), (e) => { const k = range(1, dev.n).filter(e.test).length; return k >= 3 && k <= 4; });
    const fav = range(1, dev.n).filter(ev.test);
    const k = fav.length;
    return {
      context: "summenregel mehrere",
      intro: [P(`${name} ${dev.t.includes("Glücksrad") ? "dreht" : "wirft"} ${dev.t}.`)],
      steps: [
        retry(step(`Welche Ergebnisse gehören zum Ereignis „${ev.text}“? Wähle alle aus.`, [numChoice(fav, range(1, dev.n))],
          `Gehe die Zahlen 1 bis ${dev.n} durch: Welche erfüllen „${ev.text}“?`, `${ev.text}: ${fav.join(", ")}`),
          `Die ${fav[0]} erfüllt „${ev.text}“. Prüfe die nächste Zahl genauso.`),
        retry(step("Berechne die Wahrscheinlichkeit mit der Summenregel.", [
          sumLine(ev.text, fav.map((_, i) => (i === 0 ? [fav.map((y) => `P(${y})`).join(" + ") + " = ", fixedDen(1, dev.n)] : [fixedDen(1, dev.n)])), [k, dev.n]),
        ], `Wie wahrscheinlich ist ein einzelnes Ergebnis bei ${dev.n} gleich wahrscheinlichen Ergebnissen?`, `${fav.map(() => fs(1, dev.n)).join(" + ")} = ${frChain(k, dev.n)}`),
          "Schreibe für jedes passende Ergebnis einen Bruch mit dem gleichen Nenner. Addiere dann nur die Zähler."),
      ],
    };
  }
  // Stufe 3: Glücksrad mit unterschiedlich großen Feldern, Zahlen und Farben
  const total = pick(rng, [8, 12]);
  const { ws } = draw(() => {
    const w: number[] = [];
    let s = 0;
    while (s < total) { const x = Math.min(total - s, pick(rng, [1, 1, 2, 2, 3])); w.push(x); s += x; }
    return { ws: w };
  }, (x) => x.ws.length >= 5 && x.ws.length <= 7 && new Set(x.ws).size > 1 && x.ws.includes(1));
  const cols = sample(rng, WHEEL_COLORS.slice(0, 4), 3);
  const fields = ws.map((w, i) => ({ w, label: i + 1, c: i < 3 ? cols[i] : pick(rng, cols) }));
  const arranged = spread(rng, fields, (f) => f.c);
  const sectors: Sector[] = arranged.map((f) => ({ color: f.c, label: String(f.label), ...(f.w !== 1 ? { weight: f.w } : {}) }));
  const unit = total === 8 ? "Achtel" : "Zwölftel";
  const sizeText = `Die kleinsten Felder sind je ein ${unit} des Rads, die anderen doppelt oder dreimal so groß.`;
  let intro: Content[] = [P(`${name} dreht das Glücksrad. ${sizeText}`), wheel(sectors)];
  if (rng() < 0.5) {
    const [c1, c2] = sample(rng, cols, 2);
    // Feldnummer und Farbkürzel (zweizeilig): Schritt 1 fragt nach den Nummern der Felder
    const tagSectors: Sector[] = arranged.map((f) => ({ color: f.c, label: `${f.label}\n${COLOR_TAG[f.c]}`, ...(f.w !== 1 ? { weight: f.w } : {}) }));
    intro = [P(`${name} dreht das Glücksrad. ${sizeText} ${legend(cols)}`), wheel(tagSectors)];
    const k1 = fields.filter((f) => f.c === c1).reduce((a, f) => a + f.w, 0);
    const k2 = fields.filter((f) => f.c === c2).reduce((a, f) => a + f.w, 0);
    const n1 = fields.filter((f) => f.c === c1).length, n2 = fields.filter((f) => f.c === c2).length;
    return {
      context: "glücksrad farben",
      intro,
      steps: [
        retry(step(`Welche Felder gehören zu ${COLOR_NOUN[c1]} oder ${COLOR_NOUN[c2]}? Wähle alle aus.`, [numChoice(fields.filter((f) => f.c === c1 || f.c === c2).map((f) => f.label), fields.map((f) => f.label))],
          `Jedes Feld trägt eine Zahl und ein Farbkürzel. Welche Zahlen stehen bei ${COLOR_NOUN[c1]} und ${COLOR_NOUN[c2]}?`,
          `${COLOR_NOUN[c1]}: ${fields.filter((f) => f.c === c1).map((f) => f.label).join(", ")}; ${COLOR_NOUN[c2]}: ${fields.filter((f) => f.c === c2).map((f) => f.label).join(", ")}`),
          `Die Felder von ${COLOR_NOUN[c1]} erfüllen die erste Bedingung: ${fields.filter((f) => f.c === c1).map((f) => f.label).join(", ")}. Prüfe dann die Felder von ${COLOR_NOUN[c2]}.`),
        retry(step(`Berechne P(${COLOR_NOUN[c1]} oder ${COLOR_NOUN[c2]}) mit der Summenregel.`, [
        P(`P(${COLOR_NOUN[c1]} oder ${COLOR_NOUN[c2]}) = P(${COLOR_NOUN[c1]}) + P(${COLOR_NOUN[c2]}) = `,
          fixedDen(k1, total, n1 !== k1 ? [mistake(n1, "Die Felder sind unterschiedlich groß. Zähle " + unit + ", nicht Felder.")] : []), " + ",
          fixedDen(k2, total, n2 !== k2 ? [mistake(n2, "Die Felder sind unterschiedlich groß. Zähle " + unit + ", nicht Felder.")] : []), " = ", pfrac(k1 + k2, total, wrongFrac(k1 + k2, 2 * total, "Beim Addieren bleibt der Nenner gleich – nur die Zähler werden addiert."))),
      ], `Wie viele ${unit} des Rads sind ${COLOR_NOUN[c1].toLowerCase()}, wie viele ${COLOR_NOUN[c2].toLowerCase()}?`,
      `${fs(k1, total)} + ${fs(k2, total)} = ${frChain(k1 + k2, total)}`),
          `Die Felder sind unterschiedlich groß. Zähle die ${unit} von ${COLOR_NOUN[c1]} und von ${COLOR_NOUN[c2]}, dann addiere nur die Zähler.`)],
    };
  }
  const ev = draw(() => pick(rng, [
    { text: "eine durch 3 teilbare Zahl", test: (x: number) => x % 3 === 0 },
    { text: "eine gerade Zahl", test: (x: number) => x % 2 === 0 },
    { text: "eine ungerade Zahl", test: (x: number) => x % 2 === 1 },
    { text: "eine Primzahl", test: isPrime },
    { text: "eine Zahl größer als 3", test: (x: number) => x > 3 },
    { text: "eine Zahl kleiner als 4", test: (x: number) => x < 4 },
  ]), (e) => { const f = fields.filter((x) => e.test(x.label)); return f.length >= 2 && f.length <= 3; });
  const fav = fields.filter((f) => ev.test(f.label));
  const k = fav.reduce((a, f) => a + f.w, 0);
  return {
    context: "glücksrad zahlen",
    intro,
    steps: [
      retry(step(`Welche Felder gehören zu „${ev.text}“? Wähle alle aus.`, [numChoice(fav.map((f) => f.label), fields.map((f) => f.label))],
        `Gehe die Zahlen auf dem Rad durch: Welche erfüllen „${ev.text}“?`, `${ev.text}: ${fav.map((f) => f.label).join(", ")}`),
        `Das Feld ${fav[0].label} erfüllt „${ev.text}“. Prüfe die übrigen Zahlen genauso.`),
      retry(step("Berechne die Wahrscheinlichkeit mit der Summenregel.", [
        P(`P(${ev.text}) = ${fav.map((f) => `P(${f.label})`).join(" + ")} = `,
          ...fav.flatMap((f, i) => [...(i ? [" + "] : []), fixedDen(f.w, total, f.w !== 1 ? [mistake(1, `Feld ${f.label} ist größer als ein ${unit}.`)] : [])]),
          " = ", pfrac(k, total, wrongFrac(k, total * fav.length, "Beim Addieren bleibt der Nenner gleich – nur die Zähler werden addiert."))),
      ], `Wie viele ${unit} ist jedes dieser Felder groß? Zähle sie dann zusammen.`, `${fav.map((f) => fs(f.w, total)).join(" + ")} = ${frChain(k, total)}`),
        `Jedes Feld zählt so viele ${unit}, wie es groß ist. Schreibe für jedes passende Feld einen Bruch und addiere die Zähler.`)],
  };
});

// --- laplace-urne-befuellen ------------------------------------------------------

/** „3 rote und 4 schwarze Kugeln“ bzw. „4 rote Kugeln und 1 schwarze Kugel“ */
const pair = (r: number, cr: string, s: number, cs: string) => (s === 1 ? `${r} ${cr} Kugel${r === 1 ? "" : "n"} und 1 ${cs} Kugel` : `${r} ${cr} und ${s} ${cs} Kugeln`);

const Cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const URN_PAIRS: [string, string][] = [["rote", "schwarze"], ["rote", "schwarze"], ["weiße", "blaue"], ["gelbe", "grüne"]];

const urneBefuellen = block("laplace-urne-befuellen", (level, rng) => {
  const name = pick(rng, NAMES);
  const [cr, cs] = pick(rng, URN_PAIRS);
  const cR = cr.replace(/e$/, ""), cS = cs.replace(/e$/, "");
  if (level === 1 || level === 2) {
    const [pn, pd] = level === 1 ? [1, 2] : pick(rng, [[1, 5], [1, 3], [1, 4], [2, 5], [2, 3], [3, 4], [3, 5]] as [number, number][]);
    const pForm: Inline = level === 1 ? pick(rng, [F(1, 2), "0,5", "50 %"]) : (percentOf(pn, pd) !== null && rng() < 0.5 ? pick(rng, [dec(pn / pd), pct(percentOf(pn, pd)!)]) : F(pn, pd));
    if (rng() < 0.5) {
      // Anzahl der anderen Farbe gegeben
      const m = randInt(rng, 1, level === 1 ? 15 : 6);
      const s = (pd - pn) * m, r = pn * m;
      return {
        context: "urne gegeben " + cS,
        intro: [P(`In einer Urne ${s === 1 ? `liegt 1 ${cs} Kugel` : `liegen ${s} ${cs} Kugeln`}. ${name} legt ${cr} Kugeln dazu.`), P(`Danach soll gelten: P(${cR}) = `, pForm)],
        steps: [retry(step(`Wie viele ${cr} Kugeln muss ${name} hineinlegen?`, [P(`${cr.charAt(0).toUpperCase() + cr.slice(1)} Kugeln: `, num(r, { mistakes: [
          ...(pd * m !== r ? [mistake(pd * m, "So viele Kugeln sind es dann insgesamt. Wie viele davon sind " + cR + "?")] : []),
          ...(s % pd === 0 && (s * pn) / pd !== r ? [mistake((s * pn) / pd, `P(${cR}) bezieht sich auf ALLE Kugeln, nicht nur auf die ${cs}n.`)] : []),
        ] }))], `Wenn ${fr(pn, pd)} aller Kugeln ${cR} sind, welcher Anteil ist dann ${cS}?`,
        pn * 2 === pd
          ? `P(${cR}) = ½ heißt: gleich viele ${cr} wie ${cs} Kugeln. Also ${r} ${cr}. Probe: ${r} von ${r + s} = ½`
          : pd - pn === 1
          ? `${Cap(cs)} Kugeln sind ${fs(1, pd)} aller Kugeln: ${s}. ${Cap(cr)} Kugeln sind ${fs(pn, pd)}, also ${pn === 1 ? "" : pn + " · "}${s} = ${r}. Probe: ${r} von ${r + s} = ${fr(r, r + s)}`
          : `${Cap(cs)} Kugeln sind ${fs(pd - pn, pd)} aller Kugeln: ${s}. Also ist ${fs(1, pd)} aller Kugeln ${s} : ${pd - pn} = ${m}. ${Cap(cr)} Kugeln: ${pn} · ${m} = ${r}. Probe: ${r} von ${r + s} = ${fr(r, r + s)}`),
          `P(${cR}) = ${fr(pn, pd)} heißt: ${pn} ${cr} ${pn === 1 ? "Kugel kommt" : "Kugeln kommen"} auf ${pd - pn} ${cs} ${pd - pn === 1 ? "Kugel" : "Kugeln"}. Rechne das mit den ${s} ${cs}n hoch.`)],
      };
    }
    const m = randInt(rng, 2, level === 1 ? 12 : 6);
    const total = pd * m;
    const r = pn * m;
    return {
      context: "urne gesamt " + cS,
      intro: [P(`${name} soll ${total} Kugeln in eine Urne legen, nur ${cr} und ${cs}. Dabei soll gelten: P(${cR}) = `, pForm)],
      steps: [retry(step("Wie viele Kugeln jeder Farbe legt " + name + " hinein?", [
        P(`${cr.charAt(0).toUpperCase() + cr.slice(1)} Kugeln: `, num(r, { mistakes: [mistake(total - r, `Vertauscht? Das ist die Anzahl der ${cs}n.`)] })),
        P(`${cs.charAt(0).toUpperCase() + cs.slice(1)} Kugeln: `, num(total - r, { mistakes: [mistake(r, `Vertauscht? Das ist die Anzahl der ${cr}n.`)] })),
      ], `Wie viel sind ${fr(pn, pd)} von ${total}?`, `${fr(pn, pd)} von ${total} = ${r} ${cr}, ${total} − ${r} = ${total - r} ${cs}.`),
        `Teile die ${total} Kugeln durch ${pd}; das ist der Wert eines Teils. Nimm davon ${pn} Teile.`)],
    };
  }
  const kind = randInt(rng, 0, 3);
  if (kind === 0) {
    const [p, pTxt] = pick(rng, [[100, "0,01"], [50, "0,02"], [20, "0,05"], [100, "1 %"], [25, "4 %"], [10, "0,1"]] as [number, string][]);
    const r = pick(rng, [1, 1, 2, 3]);
    const s = r * (p - 1);
    return {
      context: "urne kleine wkt",
      intro: [P(`In einer Urne ${r === 1 ? "liegt 1 " + cr + " Kugel" : "liegen " + r + " " + cr + " Kugeln"}. ${name} legt ${cs} Kugeln dazu, bis P(${cR}) = ${pTxt} ist.`)],
      steps: [retry(step(`Wie viele ${cs} Kugeln braucht ${name}?`, [P(`${cs.charAt(0).toUpperCase() + cs.slice(1)} Kugeln: `, num(s, { width: 4, mistakes: [mistake(r * p, `Mit ${r * p} ${cs}n wären es ${r * p + r} Kugeln insgesamt – dann stimmt P(${cR}) nicht ganz.`)] }))],
        `Von je ${p} Kugeln ist 1 ${cR}. Wie viele Kugeln sind es dann insgesamt?`,
        `P(${cR}) = ${pTxt} = ${fs(1, p)} → insgesamt ${r * p} Kugeln → ${cs}: ${r * p} − ${r} = ${s}`),
        `P(${cR}) = ${pTxt} = ${fs(1, p)} heißt: Auf ${p} Kugeln kommt 1 ${cr} Kugel. Rechne diesen Anteil mit der Anzahl der ${cR}en Kugeln hoch.`)],
    };
  }
  if (kind === 1) {
    const zero = rng() < 0.5;
    const other = randInt(rng, 3, 12);
    return {
      context: zero ? "urne null" : "urne eins",
      intro: [P(zero ? `In einer Urne liegen ${other} ${cs} Kugeln. P(${cR}) soll 0 sein.` : `In einer Urne liegen ${other} ${cr} Kugeln. P(${cR}) soll 1 sein.`)],
      steps: [step(zero ? `Wie viele ${cr} Kugeln darf die Urne enthalten?` : `Wie viele ${cs} Kugeln darf die Urne enthalten?`, [P("Anzahl: ", num(0, { mistakes: [mistake(1, "Schon mit einer Kugel wäre die Wahrscheinlichkeit nicht mehr " + (zero ? "0" : "1") + ".")] }))],
        zero ? `Was bedeutet P = 0 für die Möglichkeit, ${cR} zu ziehen?` : `Was bedeutet P = 1 für die Möglichkeit, ${cR} zu ziehen?`,
        zero ? `P(${cR}) = 0: ${cR} darf gar nicht gezogen werden können – also 0 ${cr} Kugeln.` : `P(${cR}) = 1: Jede Kugel muss ${cR} sein – also 0 ${cs} Kugeln.`)],
    };
  }
  const r = randInt(rng, 1, 6), s = draw(() => randInt(rng, 1, 9), (x) => x !== r);
  if (kind === 2) {
    return {
      context: "urne verdoppeln",
      intro: [P(`In einer Urne liegen ${pair(r, cr, s, cs)}. ${name} verdoppelt die Anzahl aller Kugeln: ${2 * r} ${cr} und ${2 * s} ${cs}.`)],
      steps: [retry(step(`Wie ändert sich P(${cR})?`, [choice(rng, `P(${cR}) bleibt gleich.`, [`P(${cR}) verdoppelt sich.`, `P(${cR}) halbiert sich.`, `P(${cR}) wird größer, aber verdoppelt sich nicht.`], 4)],
        `Berechne P(${cR}) vorher und nachher.`, `Vorher ${fs(r, r + s)}, nachher ${fs(2 * r, 2 * (r + s))} = ${fr(r, r + s)} – gleich, weil Zähler und Nenner verdoppelt werden.`),
        `Rechne zuerst P(${cR}) vorher: ${fs(r, r + s)}. Nach dem Verdoppeln steht oben ${2 * r} und unten ${2 * (r + s)}.`)],
    };
  }
  const bigger = r < s;
  return {
    context: "urne je eine dazu",
    intro: [P(`In einer Urne liegen ${pair(r, cr, s, cs)}. ${name} legt von jeder Farbe eine Kugel dazu.`)],
    steps: [retry(step(`Wie ändert sich P(${cR})?`, [choice(rng, bigger ? `P(${cR}) wird größer.` : `P(${cR}) wird kleiner.`, [bigger ? `P(${cR}) wird kleiner.` : `P(${cR}) wird größer.`, `P(${cR}) bleibt gleich.`], 3)],
      `Berechne P(${cR}) vorher und nachher und vergleiche.`, `Vorher ${fs(r, r + s)}, nachher ${fs(r + 1, r + s + 2)}. ${bigger ? "Der Anteil wird größer" : "Der Anteil wird kleiner"}, denn ${bigger ? `${cR} war seltener als ${cS}` : `${cR} war häufiger als ${cS}`}.`),
      `Vorher sind ${r} von ${r + s} Kugeln ${cR}. Nachher kommt von jeder Farbe eine Kugel dazu, also ${r + 1} von ${r + s + 2}.`)],
  };
});

// --- laplace-zaehlen ---------------------------------------------------------------

const TWO_COIN_CTX = [
  (n: string) => `${n} wirft eine 1-€-Münze und eine 2-€-Münze.`,
  (n: string) => `${n} wirft eine Münze zweimal hintereinander.`,
  (n: string) => `${n} und ein Freund werfen je eine Münze.`,
  (n: string) => `${n} wirft zwei 50-Cent-Münzen gleichzeitig, eine liegt links, eine rechts.`,
];
const TWO_COIN_EV: { text: string; k: number; list: string }[] = [
  { text: "zweimal Kopf", k: 1, list: "KK" },
  { text: "genau einmal Kopf", k: 2, list: "KZ, ZK" },
  { text: "mindestens einmal Zahl", k: 3, list: "KZ, ZK, ZZ" },
  { text: "zweimal das Gleiche", k: 2, list: "KK, ZZ" },
  { text: "keinmal Kopf", k: 1, list: "ZZ" },
  { text: "höchstens einmal Kopf", k: 3, list: "KZ, ZK, ZZ" },
];
const THREE_COIN_EV: { text: string; k: number }[] = [
  { text: "dreimal Kopf", k: 1 }, { text: "genau zweimal Kopf", k: 3 }, { text: "mindestens einmal Zahl", k: 7 },
  { text: "genau einmal Zahl", k: 3 }, { text: "dreimal das Gleiche", k: 2 }, { text: "höchstens einmal Kopf", k: 4 },
];

function perms<T>(items: T[]): T[][] {
  if (items.length <= 1) return [items];
  return items.flatMap((x, i) => perms([...items.slice(0, i), ...items.slice(i + 1)]).map((p) => [x, ...p]));
}

const zaehlen = block("laplace-zaehlen", (level, rng) => {
  const name = pick(rng, NAMES);
  const countStep = (n: number, mistakes: { value: number; message: string }[], hint: string, explain: string, hintRetry?: string) => {
    const s = step("Wie viele gleich wahrscheinliche Ergebnisse gibt es?", [P("Anzahl der Ergebnisse: ", num(n, { mistakes }))], hint, explain);
    return hintRetry ? retry(s, hintRetry) : s;
  };
  if (level === 1) {
    const ev = pick(rng, TWO_COIN_EV);
    return {
      context: "zwei münzen",
      intro: [P(pick(rng, TWO_COIN_CTX)(name))],
      steps: [
        countStep(4, [mistake(3, "KZ und ZK sind verschiedene Ergebnisse."), mistake(2, "Schreibe alle Möglichkeiten für beide Würfe auf.")], "Schreibe alle Möglichkeiten auf: KK, …", "KK, KZ, ZK, ZZ: 4 Ergebnisse",
          "Der erste Wurf hat 2 Möglichkeiten: K oder Z. Schreibe dann für jede die Möglichkeiten des zweiten Wurfs auf."),
        retry(step(`Mit welcher Wahrscheinlichkeit kommt „${ev.text}“?`, [P(`P(${ev.text}) = `, pfrac(ev.k, 4, { den: [mistake(3, "Es gibt 4 Ergebnisse, nicht 3: KZ und ZK zählen einzeln.")] }))],
          "Welche der vier Ergebnisse passen?", `${ev.list}: ${ev.k} von 4 → P = ${frChain(ev.k, 4)}`),
          `Prüfe zuerst das Ergebnis KK: Passt es zu „${ev.text}“? Gehe dann die übrigen drei durch.`),
      ],
    };
  }
  if (level === 2) {
    if (rng() < 0.45) {
      const ev = pick(rng, THREE_COIN_EV);
      return {
        context: "drei münzen",
        intro: [P(`${name} wirft drei Münzen nacheinander und notiert die Reihenfolge, z. B. KZK.`)],
        steps: [
          countStep(8, [mistake(6, "Zu jedem der 4 Ergebnisse von zwei Münzen gibt es 2 Möglichkeiten für die dritte."), mistake(4, "Das sind nur die Ergebnisse von zwei Münzen.")], "Zeichne ein Baumdiagramm oder schreibe systematisch: KKK, KKZ, …", "KKK, KKZ, KZK, KZZ, ZKK, ZKZ, ZZK, ZZZ: 8 Ergebnisse",
            "Der erste Wurf hat 2 Möglichkeiten, die ersten beiden zusammen 4. Nimm dann den dritten Wurf dazu."),
          retry(step(`Mit welcher Wahrscheinlichkeit kommt „${ev.text}“?`, [P(`P(${ev.text}) = `, pfrac(ev.k, 8))], "Welche der acht Ergebnisse passen?", `${ev.k} von 8 → P = ${frChain(ev.k, 8)}`),
            `Prüfe zuerst KKK: Passt es zu „${ev.text}“? Gehe dann die übrigen sieben durch.`),
        ],
      };
    }
    const digits = sample(rng, range(1, 9), 3).sort((a, b) => a - b);
    const nums = perms(digits).map((p) => Number(p.join("")));
    const sortedNums = [...nums].sort((a, b) => a - b);
    const thr = pick(rng, sortedNums.slice(0, 5));
    const evs = [
      { text: "eine gerade Zahl", test: (x: number) => x % 2 === 0 },
      { text: `eine Zahl größer als ${thr}`, test: (x: number) => x > thr },
      { text: `eine Zahl kleiner als ${sortedNums[5 - sortedNums.indexOf(thr)]}`, test: (x: number) => x < sortedNums[5 - sortedNums.indexOf(thr)] },
      { text: `eine Zahl, die mit ${digits[0]} beginnt`, test: (x: number) => String(x)[0] === String(digits[0]) },
      { text: `eine Zahl, die mit ${digits[2]} endet`, test: (x: number) => x % 10 === digits[2] },
      { text: `eine Zahl kleiner als ${digits[2]}00`, test: (x: number) => x < digits[2] * 100 },
      { text: "eine ungerade Zahl", test: (x: number) => x % 2 === 1 },
    ].filter((e) => { const k = nums.filter(e.test).length; return k > 0 && k < 6; });
    const ev = pick(rng, evs);
    const fav = nums.filter(ev.test);
    return {
      context: "ziffernkarten drei",
      intro: [P(`${name} hat drei Ziffernkarten ${digits.join(", ")}. ${name} mischt sie verdeckt und legt sie zu einer dreistelligen Zahl nebeneinander.`)],
      steps: [
        countStep(6, [mistake(9, "Jede Ziffer kommt nur einmal vor – die Karten werden nicht zurückgelegt."), mistake(27, "Jede Karte gibt es nur einmal."), mistake(3, "Für die erste Stelle gibt es 3 Karten, für die zweite noch 2, für die dritte noch 1.")],
          "Für die erste Stelle gibt es 3 Möglichkeiten. Wie viele bleiben für die zweite?", `3 · 2 · 1 = 6: ${nums.sort((a, b) => a - b).join(", ")}`,
          `Nach der ersten Karte bleiben ${digits.length - 1} Karten für die zweite Stelle. Wie viele Möglichkeiten bleiben dann für die dritte?`),
        retry(step(`Mit welcher Wahrscheinlichkeit entsteht ${ev.text}?`, [P("P = ", pfrac(fav.length, 6))], "Welche der sechs Zahlen passen?", `${fav.sort((a, b) => a - b).join(", ")}: ${fav.length} von 6 → P = ${frChain(fav.length, 6)}`),
          `Vergleiche zuerst die kleinste der sechs Zahlen mit „${ev.text}“. Prüfe danach die nächste genauso.`),
      ],
    };
  }
  const kind = randInt(rng, 0, 2);
  if (kind === 0) {
    const digits = sample(rng, range(1, 9), 4).sort((a, b) => a - b);
    const nums = perms(digits).map((p) => Number(p.join("")));
    const [d0, d1] = sample(rng, digits, 2);
    const evs = [
      { text: `die Zahl endet mit ${d0}`, test: (x: number) => x % 10 === d0 },
      { text: `die Zahl beginnt mit ${d0}${d1}`, test: (x: number) => String(x).startsWith(`${d0}${d1}`) },
      { text: "die Zahl ist gerade", test: (x: number) => x % 2 === 0 },
      { text: `die Zahl ist größer als ${digits[2]}000`, test: (x: number) => x > digits[2] * 1000 },
      { text: `die Zahl beginnt mit ${d0} und endet mit ${d1}`, test: (x: number) => String(x)[0] === String(d0) && x % 10 === d1 },
    ].filter((e) => { const k = nums.filter(e.test).length; return k > 0 && k < 24; });
    const ev = pick(rng, evs);
    const k = nums.filter(ev.test).length;
    return {
      context: "ziffernkarten vier",
      intro: [P(`${name} legt die vier Ziffernkarten ${digits.join(", ")} verdeckt gemischt zu einer vierstelligen Zahl.`)],
      steps: [
        countStep(24, [mistake(16, "Jede Karte kann nur einmal liegen: 4 · 3 · 2 · 1."), mistake(256, "Jede Karte gibt es nur einmal: 4 · 3 · 2 · 1."), mistake(10, "Multipliziere: 4 · 3 · 2 · 1.")],
          "Für die erste Stelle gibt es 4 Karten, für die zweite noch 3 …", "4 · 3 · 2 · 1 = 24",
          "Für die ersten beiden Stellen gibt es 4 · 3 = 12 Möglichkeiten. Nimm dann die dritte Stelle dazu."),
        retry(step(`Mit welcher Wahrscheinlichkeit gilt: ${ev.text}?`, [P("P = ", pfrac(k, 24))], "Halte die vorgegebenen Stellen fest und zähle, wie viele Anordnungen für die übrigen Karten bleiben.",
          `${k} von 24 Zahlen → P = ${frChain(k, 24)}`),
          `Prüfe zuerst die kleinste Zahl: Passt sie zur Bedingung? Gehe dann die nächste durch.`),
      ],
    };
  }
  if (kind === 1) {
    const kids = sample(rng, NAMES, 4);
    const [x, y] = kids;
    const evs = [
      { text: `${x} läuft zuerst`, k: 6 },
      { text: `${x} läuft zuletzt`, k: 6 },
      { text: `${x} läuft direkt vor ${y}`, k: 6 },
      { text: `${x} läuft irgendwann vor ${y}`, k: 12 },
      { text: `${x} läuft zuerst und ${y} direkt danach`, k: 2 },
    ];
    const ev = pick(rng, evs);
    return {
      context: "staffel",
      intro: [P(`${kids.slice(0, 3).join(", ")} und ${kids[3]} laufen eine Staffel. Die Reihenfolge wird ausgelost.`)],
      steps: [
        countStep(24, [mistake(16, "Wer schon gelaufen ist, kann nicht nochmal laufen: 4 · 3 · 2 · 1."), mistake(4, "Es geht um die ganze Reihenfolge, nicht nur um den ersten Platz."), mistake(12, "Multipliziere alle Stufen: 4 · 3 · 2 · 1.")],
          "Für den ersten Platz gibt es 4 Kinder, für den zweiten noch 3 …", "4 · 3 · 2 · 1 = 24 Reihenfolgen",
          "Für die ersten beiden Plätze gibt es 4 · 3 = 12 Reihenfolgen. Nimm dann den dritten Platz dazu."),
        retry(step(`Mit welcher Wahrscheinlichkeit gilt: ${ev.text}?`, [P("P = ", pfrac(ev.k, 24))], "Zähle die passenden Reihenfolgen oder halte einen Platz fest und ordne den Rest.",
          `${ev.k} von 24 Reihenfolgen → P = ${frChain(ev.k, 24)}`),
          `Gehe die Reihenfolgen eine nach der anderen durch. Markiere jede, bei der „${ev.text}“ zutrifft.`),
      ],
    };
  }
  const n = pick(rng, [5, 6]);
  const kids = sample(rng, NAMES, n);
  const total = n * (n - 1);
  const x = kids[0], y = kids[1];
  const evs = [
    { text: `${x} bekommt die Leitung`, k: n - 1 },
    { text: `${x} bekommt eines der beiden Ämter`, k: 2 * (n - 1) },
    { text: `${x} bekommt die Leitung und ${y} die Stellvertretung`, k: 1 },
    { text: `${x} und ${y} bekommen die beiden Ämter`, k: 2 },
  ];
  const ev = pick(rng, evs);
  return {
    context: "ag ämter",
    intro: [P(`In der AG „Schulgarten“ sind ${n} Kinder: ${joinAnd(kids)}. Ausgelost werden die Leitung und danach aus den übrigen Kindern die Stellvertretung.`)],
    steps: [
      countStep(total, [mistake(n * n, "Ein Kind kann nicht beide Ämter bekommen."), mistake(2 * n - 1, "Multipliziere: " + n + " · " + (n - 1) + "."), mistake(n * (n - 1) / 2, "Leitung und Stellvertretung sind verschiedene Ämter – die Reihenfolge zählt.")],
        `Für die Leitung gibt es ${n} Kinder. Wie viele bleiben für die Stellvertretung?`, `${n} · ${n - 1} = ${total}`,
        `Für die Stellvertretung bleiben ${n - 1} der ${n} Kinder übrig. Wie viele Paare (Leitung, Stellvertretung) ergeben sich daraus?`),
      retry(step(`Mit welcher Wahrscheinlichkeit gilt: ${ev.text}?`, [P("P = ", pfrac(ev.k, total))], "Zähle die passenden Paare (Leitung, Stellvertretung).",
        `${ev.k} von ${total} → P = ${frChain(ev.k, total)}`),
        `Gehe die Möglichkeiten der Leitung eine nach der anderen durch. Prüfe für jede die Stellvertretung und zähle die passenden Paare.`),
    ],
  };
});

// --- laplace-wuerfel-duell ------------------------------------------------------------

const DUEL_SEL = ["A", "B", "="];
const winner = (a: number, b: number) => (a > b ? 0 : a < b ? 1 : 2);

/** drehbare Würfel A und B mit den Zahlen auf den Flächen (A: 4, 6 oder 8 Flächen; B: Würfel) */
function duelDice(a: number[], b: number[]): Content {
  const A = a.map(String), B = b.map(String);
  const partA = a.length === 4 ? { shape: "poly" as const, kind: "tetrahedron" as const, a: 3 } : a.length === 8 ? { shape: "poly" as const, kind: "octahedron" as const, a: 2.6 } : { shape: "cube" as const, a: 2.4 };
  // Würfel sind undurchsichtig: ohne verdeckte (gestrichelte) Kanten – sonst liegen die Flächenzahlen auf diesen Kanten
  return keyless({ t: "solid3d", spread: 2.6, view: { az: 20, el: 26 }, parts: [{ ...partA, faceLabels: A, name: "A", hiddenEdges: false }, { shape: "cube", a: 2.4, faceLabels: B, name: "B", hiddenEdges: false }] });
}

/** Augenzahlen als „die 3“, „die 3 oder die 4“, „die 3, die 4 oder die 5“ */
const dieOder = (xs: number[]): string => { const d = xs.map((x) => `die ${x}`); return d.length < 2 ? d.join("") : `${d.slice(0, -1).join(", ")} oder ${d[d.length - 1]}`; };

const wuerfelDuell = block("laplace-wuerfel-duell", (level, rng) => {
  const [na, nb] = twoNames(rng);
  const who = (q: "A" | "B") => (q === "A" ? na : nb);
  if (level === 1) {
    const q = pick(rng, ["A", "B"] as const);
    const variant = pick(rng, ["konstant", "konstant", "klein", "zwei"] as const);
    if (variant === "zwei") {
      const a = randInt(rng, 2, 4), b = randInt(rng, a + 1, 5);
      const winA = (v: number) => range(1, 6).filter((x) => (q === "A" ? x > v : x < v));
      const fa = winA(a), fb = winA(b);
      const k = fa.length + fb.length;
      return {
        context: "duell zwei zahlen",
        intro: [P(`${na} würfelt mit einem normalen Würfel A, ${nb} mit Würfel B. Auf B steht dreimal die ${a} und dreimal die ${b}. Wer die höhere Zahl hat, gewinnt. Bei gleichen Zahlen gewinnt niemand.`), duelDice(range(1, 6), [a, a, a, b, b, b])],
        steps: [
          retry(step(`Bei welchen Augenzahlen von Würfel A gewinnt ${who(q)}, wenn B eine ${a} zeigt? Wähle alle aus.`, [numChoice(fa, range(1, 6))],
            `Vergleiche jede Augenzahl von A mit ${a}.`, `${who(q)} gewinnt gegen die ${a}, wenn A ${dieOder(fa)} zeigt.`),
            `Beginne bei der Eins auf A: Vergleiche sie mit der ${a}. Prüfe dann die Zwei genauso.`),
          retry(step(`Bei welchen Augenzahlen von Würfel A gewinnt ${who(q)}, wenn B eine ${b} zeigt? Wähle alle aus.`, [numChoice(fb, range(1, 6))],
            `Vergleiche jede Augenzahl von A mit ${b}.`, `${who(q)} gewinnt gegen die ${b}, wenn A ${dieOder(fb)} zeigt.`),
            `Beginne bei der Eins auf A: Vergleiche sie mit der ${b}. Prüfe dann die Zwei genauso.`),
          retry(step(`Mit welcher Wahrscheinlichkeit gewinnt ${who(q)}? Auf B kommt jede der beiden Zahlen gleich oft vor.`, [
            P(`P(${who(q)} gewinnt) = `, pfrac(k, 12, joinM(wrongFrac(k, 6, `B zeigt die ${a} und die ${b} je in der Hälfte der Fälle – rechne mit 12 gleich wahrscheinlichen Paaren (2 · 6).`), wrongFrac(k, 36, "Auf B gibt es nur 2 verschiedene Zahlen, also 2 · 6 = 12 Paare.")))),
          ], `B zeigt zwei verschiedene Zahlen, A sechs. Wie viele gleich wahrscheinliche Paare sind das zusammen?`, `${fa.length} + ${fb.length} = ${k} von 12 gleich wahrscheinlichen Paaren → P = ${frChain(k, 12)}`),
            `Zähle zuerst die Gewinnzahlen gegen die ${a}. Addiere dann die Gewinnzahlen gegen die ${b}.`),
        ],
      };
    }
    const dev = variant === "klein" ? pick(rng, [{ n: 4, t: "einem Tetraeder-Würfel (1 bis 4)" }, { n: 8, t: "einem Oktaeder-Würfel (1 bis 8)" }]) : { n: 6, t: "einem normalen Würfel" };
    const N = dev.n;
    const c = randInt(rng, 2, N - 1);
    const favA = range(1, N).filter((x) => (q === "A" ? x > c : x < c));
    const k = favA.length;
    return {
      context: "duell konstant",
      intro: [P(`${na} würfelt mit ${dev.t === "einem normalen Würfel" ? "einem normalen Würfel A" : dev.t.replace(" (", " A (")}, ${nb} mit Würfel B, auf dem auf allen Seiten eine ${c} steht. Wer die höhere Zahl hat, gewinnt. Bei gleichen Zahlen gewinnt niemand.`), duelDice(range(1, N), [c, c, c, c, c, c])],
      steps: [
        retry(step(`Bei welchen Augenzahlen von Würfel A gewinnt ${who(q)}? Wähle alle aus.`, [numChoice(favA, range(1, N))],
          `B zeigt immer ${c}. Vergleiche jede Augenzahl von A mit ${c}.`, `${who(q)} gewinnt, wenn A ${dieOder(favA)} zeigt.`),
          `Beginne bei der Eins auf A: Gewinnt sie gegen die ${c}? Prüfe dann die Zwei genauso.`),
        step("Gegen welche Zahl von B gewinnt niemand?", [numChoice([c], range(1, N))],
          "Prüfe für jede Zahl von A: Gewinnt A gegen die Zahl auf B, oder endet der Vergleich unentschieden?",
          `Bei ${c} gewinnt niemand: Dann zeigen beide Würfel die ${c}.`),
        retry(step(`Mit welcher Wahrscheinlichkeit gewinnt ${who(q)}?`, [
          P(`P(${who(q)} gewinnt) = `, pfrac(k, N, joinM(wrongFrac(k, N * N, "B zeigt immer dieselbe Zahl – es kommt nur auf die " + N + " Augenzahlen von A an."), wrongFrac(k, N - 1, "Auch das Unentschieden gehört zu den " + N + " möglichen Ergebnissen.")))),
        ], `Wie viele der ${N} gleich wahrscheinlichen Augenzahlen von A hast du gefunden?`, `${k} von ${N} → P = ${frChain(k, N)}`),
          `Die Gewinnzahlen stehen schon in deiner Liste. Zähle sie und schreibe die Anzahl über die Zahl aller Augenzahlen von A.`),
      ],
    };
  }
  // Würfel mit Zahlen 0–9 (Wiederholungen erlaubt)
  const mk = () => Array.from({ length: 6 }, () => randInt(rng, 0, 9)).sort((x, y) => x - y);
  const winsOf = (A: number[], B: number[]) => A.reduce((s, a) => s + B.filter((b) => a > b).length, 0);
  const grid = (A: number[], B: number[], hide: Set<number>): Content => ({
    t: "table", head: [[""], ...B.map((b) => [String(b)] as Inline[])], rowHeads: true,
    rows: A.map((a, i) => [[String(a)], ...B.map((b) => [hide.has(i) ? "" : DUEL_SEL[winner(a, b)]] as Inline[])]),
  });
  const gridNote = P("Zeilen: Zahl von Würfel A · Spalten: Zahl von Würfel B · Eintrag: Gewinner, „=“ heißt: niemand gewinnt.");
  if (level === 2) {
    const { A, B } = draw(() => ({ A: mk(), B: mk() }), (d) => { const wa = winsOf(d.A, d.B), wb = winsOf(d.B, d.A); return wa !== wb && Math.abs(wa - wb) >= 3 && 36 - wa - wb <= 8 && new Set(d.A).size >= 4; });
    const hideRows = new Set(sample(rng, range(0, 5), 2));
    const q = pick(rng, ["A", "B"] as const);
    const rowWins = A.map((a) => B.filter((b) => (q === "A" ? a > b : a < b)).length);
    const k = rowWins.reduce((x, y) => x + y, 0);
    return {
      context: "duell tabelle",
      intro: [P(`Würfel A trägt die Zahlen ${A.join(", ")}. Würfel B trägt die Zahlen ${B.join(", ")}. ${na} nimmt A, ${nb} nimmt B. Die höhere Zahl gewinnt.`)],
      steps: [
        retry(step(`In zwei Zeilen fehlen die Einträge. Wie oft gewinnt ${who(q)} in jeder Zeile?`, [
          gridNote,
          { t: "table", head: [[""], ...B.map((b) => [String(b)] as Inline[]), [`Siege ${q}`]], rowHeads: true,
            rows: A.map((a, i) => [[String(a)], ...B.map((b) => [hideRows.has(i) ? "" : DUEL_SEL[winner(a, b)]] as Inline[]), [hideRows.has(i) ? num(rowWins[i], { mistakes: [mistake(6 - rowWins[i] - B.filter((b) => b === a).length, `Das sind die Siege des anderen Würfels.`)] }) : String(rowWins[i])]]) },
        ], `Vergleiche die Zahl von A in der Zeile mit jeder Zahl von B.`, A.map((a, i) => (hideRows.has(i) ? `Zeile ${a}: ${rowWins[i]}` : null)).filter(Boolean).join(", ")),
          `Nimm die erste fehlende Zeile. Zähle dort die Felder mit „${q}“.`),
        retry(step(`Mit welcher Wahrscheinlichkeit gewinnt ${who(q)}?`, [
          grid(A, B, new Set()),
          P(`P(${who(q)} gewinnt) = `, pfrac(k, 36)),
        ], `Zähle alle Felder mit „${q}“. Auf wie viele Felder kommst du insgesamt?`, `${rowWins.join(" + ")} = ${k} von 36 Feldern → P = ${frChain(k, 36)}`),
          `Addiere zuerst die Siege aus den Zeilen der Tabelle. Diese Summe kommt in den Zähler.`),
      ],
    };
  }
  // Stufe 3: gleiche Augensumme, trotzdem gewinnt einer öfter
  const { A, B } = draw(() => {
    const vals = shuffle(rng, range(0, 9));
    const sa = vals.slice(0, randInt(rng, 2, 3));
    const sb = vals.slice(3, 3 + randInt(rng, 2, 3));
    const fill = (set: number[]) => draw(() => Array.from({ length: 6 }, () => pick(rng, set)), (d) => set.every((v) => d.includes(v))).sort((x, y) => x - y);
    return { A: fill(sa), B: fill(sb) };
  }, (d) => {
    const sa = d.A.reduce((x, y) => x + y, 0), sb = d.B.reduce((x, y) => x + y, 0);
    const wa = winsOf(d.A, d.B), wb = winsOf(d.B, d.A);
    return sa === sb && Math.abs(wa - wb) >= 6;
  }, 20000);
  const S = A.reduce((x, y) => x + y, 0);
  const wa = winsOf(A, B), wb = winsOf(B, A);
  const better = wa > wb ? "A" : "B";
  const worse = better === "A" ? "B" : "A";
  const perA = A.map((a) => B.filter((b) => a > b).length);
  return {
    context: "duell augensumme",
    intro: [P(`Würfel A trägt die Zahlen ${A.join(", ")}, Würfel B die Zahlen ${B.join(", ")}. Beide haben die Augensumme ${S}. ${na} und ${nb} würfeln gegeneinander, die höhere Zahl gewinnt.`), duelDice(A, B)],
    steps: [
      retry(step("Gegen wie viele Zahlen von B gewinnt jede Zahl von A?", [
        { t: "table", head: [["A zeigt"], ...A.map((a) => [String(a)] as Inline[])], rows: [[["gewinnt gegen … Zahlen von B"], ...perA.map((c) => [num(c)] as Inline[])]], rowHeads: true },
      ], "Zähle für jede Zahl von A, wie viele Zahlen auf B kleiner sind.", `${perA.join(" + ")} = ${wa} Gewinnpaare für A`),
        `Nimm die erste Zahl von A und vergleiche sie mit jeder Zahl von B. Trage die Anzahl der kleineren Zahlen ein.`),
      retry(step("Mit welcher Wahrscheinlichkeit gewinnt A?", [P("P(A gewinnt) = ", pfrac(wa, 36, { num: [mistake(perA.filter((c) => c > 0).length, "Addiere alle Gewinnpaare aus der Tabelle.")] }))],
        "Zähle die Gewinnpaare aus der Tabelle. Auf wie viele mögliche Paare beziehst du sie?", `P(A gewinnt) = ${frChain(wa, 36)}; B gewinnt in ${wb} Paaren.`),
        `Addiere zuerst die Anzahlen aus der Tabelle. Diese Summe kommt in den Zähler.`),
      retry(step("Welchen Würfel sollte man wählen?", [choice(rng,
        `Würfel ${better}, denn er gewinnt in ${better === "A" ? wa : wb} von 36 Fällen.`,
        [`Würfel ${worse}, denn er gewinnt in ${better === "A" ? wb : wa} von 36 Fällen.`, `Egal, denn beide Würfel haben die Augensumme ${S}.`, `Würfel ${worse}, denn seine größte Zahl ist ${Math.max(...(worse === "A" ? A : B))}.`], 4)],
        "Vergleiche, wie oft jeder Würfel gewinnt, nicht die Augensumme.", `A gewinnt ${wa}-mal, B ${wb}-mal: Würfel ${better} ist besser, obwohl die Augensummen gleich sind. Prüfe zum Schluss: Warum sagt die Augensumme nichts über die Gewinnchancen?`),
        `Zähle zuerst, in wie vielen Paaren B gewinnt, und vergleiche mit den Gewinnpaaren von A.`),
    ],
  };
});

// ===========================================================================
// 6.4 Prognosen durch Simulationen
// ===========================================================================

/** Wahrscheinlichkeit als kurzer Text in wechselnder Schreibweise */
function pForms(rng: Rng, n: number, d: number): string {
  const p = percentOf(n, d);
  const v = vulgar(n, d);
  const forms: string[] = [];
  if (v) forms.push(v);
  if (p !== null && Number.isInteger(p)) forms.push(pct(p), dec(p / 100));
  else if (p !== null) forms.push(pct(p));
  if (!forms.length) forms.push(`${reduce(n, d)[0]}/${reduce(n, d)[1]}`);
  return pick(rng, forms);
}

interface Dev { p: [number, number]; text: string }

// --- simul-geraet-waehlen -------------------------------------------------------

const DEV1: Dev[] = [
  { p: [1, 2], text: "Münze: Kopf" }, { p: [3, 6], text: "Würfel: gerade Zahl" }, { p: [3, 6], text: "Würfel: Zahl größer als 3" },
  { p: [1, 6], text: "Würfel: Sechs" }, { p: [1, 6], text: "Würfel: Eins" },
  { p: [2, 6], text: "Würfel: 1 oder 2" }, { p: [2, 6], text: "Würfel: Zahl größer als 4" },
  { p: [4, 6], text: "Würfel: höchstens 4" }, { p: [4, 6], text: "Würfel: Zahl größer als 2" },
  { p: [5, 6], text: "Würfel: keine Sechs" }, { p: [1, 4], text: "zwei Münzen: zweimal Zahl" }, { p: [3, 4], text: "zwei Münzen: mindestens einmal Kopf" },
];

function devicePool(level: Level, rng: Rng): Dev[] {
  if (level === 1) return DEV1;
  if (level === 2) {
    const out: Dev[] = [];
    for (let k = 1; k <= 9; k++) out.push({ p: [k, 10], text: `Glücksrad mit 10 gleich großen Feldern, ${k} davon rot: Rot` });
    for (const a of [3, 7, 9, 11, 13, 17]) { const m = pick(rng, [1, 1, 2]); out.push({ p: [a, 20], text: `Urne mit ${a * m} roten und ${(20 - a) * m} blauen Kugeln: rote Kugel` }); }
    for (const [a, b] of [[1, 4], [2, 3], [3, 2], [4, 1], [1, 3], [3, 1]]) out.push({ p: [a, a + b], text: `Urne mit ${a} roten und ${b} blauen Kugeln: rote Kugel` });
    return out;
  }
  const out: Dev[] = [];
  for (const k of [3, 7, 9, 11, 13, 17]) out.push({ p: [k, 20], text: `Zufallszahl von 1 bis 20: Zahl höchstens ${k}` });
  for (const k of [3, 5, 7]) out.push({ p: [k, 8], text: `Oktaeder (1 bis 8): Zahl höchstens ${k}` });
  for (const k of [2, 4, 6, 8]) out.push({ p: [k, 20], text: `Ikosaeder (1 bis 20): Zahl größer als ${20 - k}` });
  for (const k of [15, 45, 65, 85]) out.push({ p: [k, 100], text: `Zufallszahl von 1 bis 100: Zahl höchstens ${k}` });
  return out;
}

const REPLACE = [
  { big: "einen Oktaeder (Zahlen 1 bis 8)", n: 8, right: "Tetraeder und Münze: bei Zahl kommt 4 zur Tetraederzahl dazu", wrong: ["zwei Tetraeder: die Summe der beiden Tetraederzahlen zählt", "ein Tetraeder: die Tetraederzahl wird immer verdoppelt", "zwei Münzen: die Anzahl von Kopf plus 1 zählt"], why: "Tetraeder und Münze ergeben 4 · 2 = 8 gleich wahrscheinliche Paare, jedes gehört zu genau einer Zahl von 1 bis 8. Die Augensumme zweier Tetraeder (2 bis 8) ist nicht gleich verteilt, Verdoppeln liefert nur gerade Zahlen." },
  { big: "einen Zwölferwürfel (Zahlen 1 bis 12)", n: 12, right: "Spielwürfel und Münze: bei Zahl kommt 6 zur Augenzahl dazu", wrong: ["zwei Spielwürfel: die Summe der beiden Augenzahlen zählt", "ein Spielwürfel: die Augenzahl wird immer verdoppelt", "ein Glücksrad mit 12 Feldern, die Hälfte davon doppelt so groß"], why: "Würfel und Münze ergeben 6 · 2 = 12 gleich wahrscheinliche Paare. Die Augensumme zweier Würfel (2 bis 12) ist nicht gleich verteilt, Verdoppeln liefert nur gerade Zahlen." },
  { big: "einen Ikosaeder (Zahlen 1 bis 20)", n: 20, right: "Zehnerwürfel und Münze: bei Zahl kommt 10 zur Würfelzahl dazu", wrong: ["zwei Zehnerwürfel: die Summe der beiden Würfelzahlen zählt", "ein Zehnerwürfel: die Würfelzahl wird immer verdoppelt", "Spielwürfel und Zwölferwürfel: die Summe der Zahlen zählt"], why: "Zehnerwürfel und Münze ergeben 10 · 2 = 20 gleich wahrscheinliche Paare. Augensummen sind nicht gleich verteilt, Verdoppeln liefert nur gerade Zahlen." },
  { big: "einen Tetraeder (Zahlen 1 bis 4)", n: 4, right: "zwei Münzen: KK = 1, KZ = 2, ZK = 3, ZZ = 4", wrong: ["zwei Münzen: die Anzahl von Kopf plus 1 zählt", "ein Spielwürfel: bei 5 und 6 gilt die Zahl 4", "Glücksrad mit 4 Feldern, eines davon halb so groß"], why: "Zwei Münzen haben 4 gleich wahrscheinliche Ergebnisse. „Anzahl Kopf“ ist nicht gleich verteilt, und beim Würfel käme die 4 zu oft." },
];

const geraetWaehlen = block("simul-geraet-waehlen", (level, rng) => {
  if (level === 3 && rng() < 0.4) {
    const r = pick(rng, REPLACE);
    const name = pick(rng, NAMES);
    return {
      context: "gerät ersetzen",
      intro: [P(`${name} braucht für ein Spiel ${r.big}, hat aber keinen.`)],
      steps: [
        retry(step("Womit kann " + name + " ihn richtig ersetzen?", [choice(rng, r.right, r.wrong, 4)], "Welcher Vorschlag liefert jede Zahl mit derselben Wahrscheinlichkeit?", r.why),
          `Prüfe zuerst, wie viele gleich wahrscheinliche Fälle der Vorschlag hat. Vergleiche mit den ${r.n} Zahlen des gesuchten Geräts.`),
        retry(step("Mit welcher Wahrscheinlichkeit liefert der Ersatz eine bestimmte Zahl, zum Beispiel die 1?", [P("P = ", pfrac(1, r.n, { den: [mistake(1, "Jede Zahl ist eines von mehreren gleich wahrscheinlichen Ergebnissen.")] }))],
          "Ein Gerät oder zwei Geräte: Wie viele gleich wahrscheinliche Fälle entstehen?",
          `Jede der ${r.n} gleich wahrscheinlichen Zahlen hat die Wahrscheinlichkeit ${fr(1, r.n)}.`),
          `Zähle zuerst die gleich wahrscheinlichen Fälle des Ersatzes. Genau einer davon liefert die 1.`),
      ],
    };
  }
  const pool = devicePool(level, rng);
  const key = (d: Dev) => fr(d.p[0], d.p[1]);
  const byP = new Map<string, Dev[]>();
  for (const d of pool) byP.set(key(d), [...(byP.get(key(d)) ?? []), d]);
  const ps = sample(rng, [...byP.keys()], 4);
  const chosen = ps.slice(0, 3).map((k) => pick(rng, byP.get(k)!));
  const extra = pick(rng, byP.get(ps[3])!);
  const right = shuffle(rng, [...chosen, extra]);
  const left = chosen.map((d) => pForms(rng, d.p[0], d.p[1]));
  return {
    context: "zuordnen " + level,
    steps: [
      retry(step("Ordne jeder Wahrscheinlichkeit ein Zufallsgerät mit passendem Ereignis zu.", [
        { t: "match", left, right: right.map((d) => d.text), answer: chosen.map((d) => right.indexOf(d)) },
      ], "Berechne für jedes Gerät die Wahrscheinlichkeit des Ereignisses: günstige : mögliche Ergebnisse.",
      chosen.map((d, i) => `${left[i]}: ${d.text} (${d.p[0]} von ${d.p[1]}${reduce(d.p[0], d.p[1])[0] !== d.p[0] ? " = " + pText(d.p[0], d.p[1]) : ""})`).join("; ")),
        `Nimm zuerst die erste Wahrscheinlichkeit links. Prüfe, welches Gerät genau diesen Anteil liefert.`),
      retry(step(`Wie lautet die Zählregel für ${chosen[0].text}?`, [choice(rng, `günstig: ${chosen[0].p[0]} von ${chosen[0].p[1]} möglichen Ergebnissen`, [`günstig: ${chosen[0].p[1] - chosen[0].p[0]} von ${chosen[0].p[1]} möglichen Ergebnissen`, `günstig: ${chosen[0].p[0]} von ${chosen[0].p[1] - chosen[0].p[0]} möglichen Ergebnissen`, `günstig: ${chosen[0].p[1]} von ${chosen[0].p[0]} möglichen Ergebnissen`], 4)],
        "Welche Ergebnisse zählen als günstig, wie viele Ergebnisse sind insgesamt möglich?",
        `Günstig sind ${chosen[0].p[0]} von ${chosen[0].p[1]} möglichen Ergebnissen: ${chosen[0].text}.`),
        `Der Zähler nennt die günstigen Ergebnisse, der Nenner alle möglichen. Beides steht im Namen des Geräts.`),
    ],
  };
});

// --- simul-eignung-pruefen ------------------------------------------------------------

interface Target { range: [number, number]; text: (pf: string, name: string) => string; hit: (name: string) => string }
const TARGETS: Target[] = [
  { range: [0.4, 0.9], text: (pf, n) => `${n} trifft beim Basketball-Freiwurf mit der Wahrscheinlichkeit ${pf}.`, hit: () => "Treffer" },
  { range: [0.6, 0.9], text: (pf) => `Ein Elfmeterschütze trifft mit der Wahrscheinlichkeit ${pf}.`, hit: () => "Tor" },
  { range: [0.6, 0.95], text: (pf) => `Der Schulbus ist mit der Wahrscheinlichkeit ${pf} pünktlich.`, hit: () => "Bus pünktlich" },
  { range: [0.7, 0.95], text: (pf) => `Ein Samenkorn keimt mit der Wahrscheinlichkeit ${pf}.`, hit: () => "Korn keimt" },
  { range: [0.1, 0.9], text: (pf, n) => `${n} gewinnt beim Tischtennis gegen die große Schwester mit der Wahrscheinlichkeit ${pf}.`, hit: (n) => `${n} gewinnt` },
  { range: [0.1, 0.35], text: (pf) => `Eine Torhüterin hält einen Elfmeter mit der Wahrscheinlichkeit ${pf}.`, hit: () => "gehalten" },
  { range: [0.1, 0.5], text: (pf) => `Ein Los an der Losbude gewinnt mit der Wahrscheinlichkeit ${pf}.`, hit: () => "Gewinnlos" },
  { range: [0.1, 0.5], text: (pf) => `In einer Müslipackung steckt mit der Wahrscheinlichkeit ${pf} ein Sammelbild.`, hit: () => "Sammelbild" },
];

interface Prop { text: string; short: string; k: number; m: number; ok: boolean }

function proposals(rng: Rng, n: number, d: number, level: Level): Prop[] {
  const out: Prop[] = [];
  const add = (text: string, short: string, k: number, m: number) => out.push({ text, short, k, m, ok: k * d === n * m });
  for (let k = 1; k <= 5; k++) add(`Würfel: ${k === 1 ? "eine 1" : `1 bis ${k}`} bedeutet Treffer`, `Würfel ${k === 1 ? "1" : "1 bis " + k}`, k, 6);
  if (n * 2 === d) add("Münze: Kopf bedeutet Treffer", "Münze", 1, 2);
  for (const m of [4, 5, 8, 10]) for (let k = 1; k < m; k++) {
    if (k * d === n * m || (level > 1 && Math.abs(k / m - n / d) <= 0.15 && rng() < 0.3)) add(`Glücksrad mit ${m} gleich großen Feldern, ${k} davon rot: Rot bedeutet Treffer`, `Glücksrad ${k} von ${m}`, k, m);
  }
  const [a, b] = reduce(n, d - n);
  const f = pick(rng, [1, 2, 3]);
  add(`Urne mit ${a * f} roten und ${b * f} blauen Kugeln: Rot bedeutet Treffer`, `Urne ${a * f} rot, ${b * f} blau`, a * f, (a + b) * f);
  add(`Urne mit ${n} roten und ${d} blauen Kugeln: Rot bedeutet Treffer`, `Urne ${n} rot, ${d} blau`, n, n + d);
  if (level === 1) {
    add("Urne mit nur roten Kugeln: Rot bedeutet Treffer", "nur rote Kugeln", 1, 1);
    add("Würfel: eine 7 bedeutet Treffer", "Würfel 7", 0, 6);
  }
  if (level === 3) {
    for (const [lo, hi] of [[1, 10], [0, 9], [0, 10], [1, 20], [1, 100]]) {
      const size = hi - lo + 1;
      for (const t of range(lo, hi)) {
        const le = t - lo + 1, lt = t - lo;
        const fLe = `=ZUFALLSBEREICH(${lo};${hi}), Treffer bei einer Zahl ≤ ${t}`;
        const fLt = `=ZUFALLSBEREICH(${lo};${hi}), Treffer bei einer Zahl < ${t}`;
        const sh = `ZUFALLSBEREICH(${lo};${hi})`;
        if (le * d === n * size) { add(fLe, `${sh} ≤ ${t}`, le, size); add(fLt, `${sh} < ${t}`, lt, size); }
        if (lt * d === n * size) { add(fLt, `${sh} < ${t}`, lt, size); add(fLe, `${sh} ≤ ${t}`, le, size); }
        // naive Übersetzung ohne auf die Anzahl der Zahlen zu achten (z. B. 0 bis 10 sind 11 Zahlen)
        if (t * d === n * (hi - (lo === 0 ? 0 : lo - 1)) && size === 11) add(fLe, `${sh} ≤ ${t}`, le, size);
      }
    }
  }
  return out.filter((x, i2, arr) => arr.findIndex((y) => y.text === x.text) === i2);
}

const eignung = block("simul-eignung-pruefen", (level, rng) => {
  const ps: [number, number][] = level === 1 ? [[1, 2], [1, 6], [1, 3], [1, 2]] : level === 2 ? [[4, 5], [3, 4], [3, 5], [2, 5], [2, 3], [3, 10], [7, 10], [1, 4]] : [[7, 10], [3, 10], [7, 20], [13, 20], [9, 20], [4, 5], [9, 10], [3, 20]];
  const [n, d] = pick(rng, ps);
  const tgt = pick(rng, TARGETS.filter((t) => n / d >= t.range[0] - 1e-9 && n / d <= t.range[1] + 1e-9));
  const name = pick(rng, NAMES);
  const all = proposals(rng, n, d, level);
  const pref = level === 3 ? all.filter((x) => x.text.startsWith("=")) : all;
  const oks = shuffle(rng, pref.filter((x) => x.ok));
  const bads = shuffle(rng, pref.filter((x) => !x.ok));
  const nOk = Math.min(oks.length, randInt(rng, 1, 2));
  const hit = tgt.hit(name);
  const rows = shuffle(rng, [...oks.slice(0, nOk), ...bads.slice(0, 4 - nOk)])
    .map((r) => ({ ...r, text: r.text.replace("bedeutet Treffer", `bedeutet: ${hit}`).replace("Treffer bei einer Zahl", `${hit} bei einer Zahl`) }));
  const pf = pForms(rng, n, d);
  return {
    context: "eignung " + TARGETS.indexOf(tgt),
    intro: [P(tgt.text(pf, name) + " Der Vorgang soll mit einem Zufallsversuch simuliert werden." + (level === 3 ? " =ZUFALLSBEREICH(a;b) liefert eine zufällige ganze Zahl von a bis b." : ""))],
    steps: [retry(step("Welche Vorschläge sind geeignet? Entscheide für jeden.", [
      { t: "table", head: [["Vorschlag"], ["geeignet?"]], rows: rows.map((r) => [[r.text], [yesNo(r.ok)]]) },
    ], level === 3 ? `Wie viele Zahlen liefert die Formel (a und b mitgezählt), und wie viele davon sind Treffer? Vergleiche mit ${pf}.` : `Berechne für jeden Vorschlag die Trefferwahrscheinlichkeit und vergleiche mit ${pf}.`,
    rows.map((r) => `${r.short}: ${r.k === r.m ? "1" : r.k === 0 ? "0" : frChain(r.k, r.m)}${r.ok ? " – passt" : " – passt nicht"}`).join("; ") + (level === 3 ? " Prüfe am Ende: Wie viele Zahlen liefert die Formel, und wie viele davon sind Treffer?" : "")),
      `Prüfe zuerst „${rows[0].short}“: ${rows[0].k} von ${rows[0].m} Fällen treffen. Vergleiche ${fr(rows[0].k, rows[0].m)} mit der angegebenen Wahrscheinlichkeit.`)],
  };
});

// --- simul-durchfuehren (Serien als Tabelle) ------------------------------------------

/** 20 Serien in zwei Spaltenpaaren (Nr. | Serie | Nr. | Serie) */
function seriesTable(series: string[]): Content {
  const half = series.length / 2;
  return {
    t: "table",
    head: [["Nr."], ["Serie"], ["Nr."], ["Serie"]],
    rows: range(0, half - 1).map((i) => [[String(i + 1)], [series[i]], [String(i + half + 1)], [series[i + half]]]),
  };
}

const durchfuehren = block("simul-durchfuehren", (level, rng) => {
  const name = pick(rng, NAMES);
  const N = 20;
  let intro: Content[], event: string, hits: boolean[], series: string[], hint: string, ctx: string;
  let theo = "";
  if (level === 1) {
    const ev = pick(rng, [
      { t: "genau einmal Zahl", f: (s: string[]) => s.filter((x) => x === "Z").length === 1, p: "½" },
      { t: "zweimal dasselbe", f: (s: string[]) => s[0] === s[1], p: "½" },
      { t: "mindestens einmal Kopf", f: (s: string[]) => s.includes("K"), p: "¾" },
    ]);
    theo = ev.p;
    const raw = Array.from({ length: N }, () => [rng() < 0.5 ? "K" : "Z", rng() < 0.5 ? "K" : "Z"]);
    series = raw.map((s) => s.join(" "));
    hits = raw.map(ev.f);
    event = ev.t;
    ctx = "zwei münzen";
    hint = `Gehe die 20 Serien einzeln durch: Zeigt die Serie „${ev.t}“?`;
    intro = [P(`${name} simuliert 20-mal den Wurf von zwei Münzen (K = Kopf, Z = Zahl) und will P(${ev.t}) schätzen.`), seriesTable(series)];
  } else if (level === 2) {
    const len = pick(rng, [8, 10]);
    const raw = Array.from({ length: N }, () => Array.from({ length: len }, () => randInt(rng, 1, 6)));
    series = raw.map((s) => s.join(" "));
    hits = raw.map((s) => s.join("").includes("66"));
    event = "zwei Sechsen direkt hintereinander";
    ctx = "zwei sechsen";
    hint = "Suche in jeder der 20 Serien zwei Sechsen direkt nebeneinander.";
    intro = [P(`Beim Spiel „Doppelsechs“ gewinnt man, wenn bei ${len} Würfen irgendwann zwei Sechsen direkt hintereinander fallen. ${name} hat 20 Spiele mit Zufallszahlen von 1 bis 6 simuliert.`), seriesTable(series)];
  } else if (rng() < 0.5) {
    const raw = Array.from({ length: N }, () => Array.from({ length: 5 }, () => randInt(rng, 0, 9)));
    series = raw.map((s) => s.join(" "));
    hits = raw.map((s) => s.every((x) => x <= 7));
    event = "fünf Treffer in Folge";
    ctx = "elfmeter serie";
    hint = "Prüfe jede Serie auf die Ziffern 8 und 9: Ist eine davon dabei?";
    intro = [P(`${name} trifft beim Elfmeter mit der Wahrscheinlichkeit 0,8. Simuliert wird mit Zufallsziffern 0 bis 9: Die Ziffern 0 bis 7 bedeuten Treffer, 8 und 9 bedeuten daneben. Jede Serie steht für fünf Elfmeter.`), seriesTable(series)];
  } else {
    const raw = Array.from({ length: N }, () => Array.from({ length: 6 }, () => randInt(rng, 1, 12)));
    series = raw.map((s) => s.join(" "));
    hits = raw.map((s) => new Set(s).size < 6);
    event = "mindestens zwei Kinder im selben Monat";
    ctx = "geburtstagsmonate";
    hint = "Kommen unter den sechs Zahlen einer Serie zwei gleiche vor?";
    intro = [P(`In einer Tischgruppe sitzen sechs Kinder. Haben mindestens zwei im selben Monat Geburtstag? ${name} simuliert das mit je sechs Zufallszahlen von 1 bis 12 (Monate).`), seriesTable(series)];
  }
  const k = hits.filter(Boolean).length;
  const list = hits.map((h, i) => (h ? i + 1 : 0)).filter(Boolean);
  return {
    context: ctx,
    intro,
    steps: [
      retry(step(`In wie vielen der 20 Serien tritt „${event}“ ein?`, [P("Anzahl: ", num(k, { mistakes: [mistake(N - k, "Das sind die Serien, in denen das Ereignis NICHT eintritt.")] }))], hint,
        `Treffer in den Serien ${list.length ? list.join(", ") : "–"}: ${k}`),
        `Serie 1 ${hits[0] ? "zählt dazu" : "zählt nicht dazu"}. Prüfe dann die nächste Serie genauso.`),
      retry(step(`Gib einen Schätzwert für P(${event}) als Dezimalzahl an.`, [P("P ≈ ", dgap(k / N, { mistakes: [mistake(k, "Teile durch die Anzahl der Serien (20).")] }))],
        "Du hast in Schritt 1 die Treffer gezählt. Durch welche Zahl teilst du sie, damit der Anteil herauskommt?",
        `${k} : 20 = ${dec(k / N)}. ${theo ? `Berechnet ergibt sich ${theo} – ` : ""}20 Serien geben nur einen groben Schätzwert, mit mehr Serien wird er verlässlicher.`),
        `Schreibe die Trefferzahl aus Schritt 1 auf. Teile sie dann durch die Anzahl der Serien.`),
    ],
  };
});

// --- simul-tabellenkalkulation -------------------------------------------------------

const SIM_DEV = [
  { t: "einen Würfelwurf", n: 6 }, { t: "einen Münzwurf (1 = Kopf, 2 = Zahl)", n: 2 }, { t: "einen Tetraeder-Wurf", n: 4 },
  { t: "einen Oktaeder-Wurf", n: 8 }, { t: "einen Wurf mit dem Zwölferwürfel", n: 12 }, { t: "ein Glücksrad mit 5 gleich großen Feldern (1 bis 5)", n: 5 },
  { t: "das Ziehen eines Loses mit den Nummern 1 bis 50", n: 50 }, { t: "einen Ikosaeder-Wurf (1 bis 20)", n: 20 },
];

const capNom = (t: string) => { const u = t.replace(/^den /, "der "); return u.charAt(0).toUpperCase() + u.slice(1); };

const tabellenkalkulation = block("simul-tabellenkalkulation", (level, rng) => {
  if (level === 1) {
    if (rng() < 0.5) {
      const d = pick(rng, SIM_DEV);
      const wrongF = sample(rng, [`=ZUFALLSBEREICH(0;${d.n})`, `=ZUFALLSBEREICH(1;${d.n + 1})`, `=ZUFALLSBEREICH(2;${d.n + 1})`, ...(d.n > 2 ? [`=ZUFALLSBEREICH(0;${d.n - 1})`] : [])], 3);
      if (!wrongF.includes(`=ZUFALLSBEREICH(0;${d.n})`) && !wrongF.includes(`=ZUFALLSBEREICH(1;${d.n + 1})`)) wrongF[0] = `=ZUFALLSBEREICH(0;${d.n})`;
      return {
        context: "formel gerät",
        intro: [P("In einer Tabellenkalkulation liefert =ZUFALLSBEREICH(a;b) eine zufällige ganze Zahl von a bis b.")],
        steps: [retry(step(`Welche Formel simuliert ${d.t}?`, [choice(rng, `=ZUFALLSBEREICH(1;${d.n})`, wrongF, 4)],
          `Welche Zahlen kann das Gerät zeigen? Die Formel muss genau diese liefern.`, `Gebraucht werden die Zahlen ${d.n === 2 ? "1 und 2" : "1 bis " + d.n}: =ZUFALLSBEREICH(1;${d.n}).${wrongF.includes(`=ZUFALLSBEREICH(0;${d.n})`) ? ` Mit (0;${d.n}) käme auch die 0 vor.` : ` Mit (1;${d.n + 1}) käme auch die ${d.n + 1} vor.`}`),
          `Die erste Zahl in der Formel nennt die kleinste Zahl des Geräts, die zweite die größte. Prüfe dann, welche Zahlen das Gerät zeigt.`)],
      };
    }
    const ds = sample(rng, SIM_DEV, 3);
    const extra = draw(() => randInt(rng, 3, 30), (x) => !ds.some((d) => d.n === x));
    const right = shuffle(rng, [...ds.map((d) => `=ZUFALLSBEREICH(1;${d.n})`), `=ZUFALLSBEREICH(1;${extra})`]);
    return {
      context: "formel zuordnen",
      intro: [P("In einer Tabellenkalkulation liefert =ZUFALLSBEREICH(a;b) eine zufällige ganze Zahl von a bis b.")],
      steps: [retry(step("Ordne jedem Zufallsgerät die passende Formel zu.", [{ t: "match", left: ds.map((d) => { const t = d.t.replace(/^(einen|ein|das) /, ""); return t.charAt(0).toUpperCase() + t.slice(1); }), right, answer: ds.map((d) => right.indexOf(`=ZUFALLSBEREICH(1;${d.n})`)) }],
        "Wie viele verschiedene Zahlen zeigt jedes Gerät?", ds.map((d) => `${d.t}: 1 bis ${d.n}`).join("; ")),
        `Nimm zuerst das erste Gerät links. Zähle seine möglichen Zahlen und suche die Formel mit genau diesen Grenzen.`)],
    };
  }
  if (level === 2) {
    const CASES = [
      { t: "die Augensumme zweier Würfel", right: "=ZUFALLSBEREICH(1;6)+ZUFALLSBEREICH(1;6)", wrong: ["=ZUFALLSBEREICH(2;12)", "=ZUFALLSBEREICH(1;6)+ZUFALLSBEREICH(0;6)", "=ZUFALLSBEREICH(1;6)*ZUFALLSBEREICH(1;2)"], why: "Zwei Würfel: zwei Zufallszahlen von 1 bis 6 addieren. ZUFALLSBEREICH(2;12) macht alle Summen gleich wahrscheinlich – die 7 ist aber viel häufiger als die 2. (0;6) liefert eine 0, die ein Würfel nicht hat." },
      { t: "die Augensumme zweier Tetraeder", right: "=ZUFALLSBEREICH(1;4)+ZUFALLSBEREICH(1;4)", wrong: ["=ZUFALLSBEREICH(2;8)", "=ZUFALLSBEREICH(1;4)+ZUFALLSBEREICH(0;4)", "=ZUFALLSBEREICH(1;4)*ZUFALLSBEREICH(1;2)"], why: "Zwei Tetraeder: zwei Zufallszahlen von 1 bis 4 addieren. ZUFALLSBEREICH(2;8) macht alle Summen gleich wahrscheinlich. (0;4) liefert eine 0, die ein Tetraeder nicht hat." },
      { t: "die Augensumme aus Würfel und Tetraeder", right: "=ZUFALLSBEREICH(1;6)+ZUFALLSBEREICH(1;4)", wrong: ["=ZUFALLSBEREICH(2;10)", "=ZUFALLSBEREICH(1;6)+ZUFALLSBEREICH(0;4)", "=ZUFALLSBEREICH(1;6)*ZUFALLSBEREICH(1;4)"], why: "Je eine Zufallszahl für jedes Gerät, dann addieren. ZUFALLSBEREICH(2;10) macht alle Summen gleich wahrscheinlich, und * multipliziert statt zu addieren." },
      { t: "die Anzahl „Kopf“ bei drei Münzwürfen (0 = Zahl, 1 = Kopf)", right: "=ZUFALLSBEREICH(0;1)+ZUFALLSBEREICH(0;1)+ZUFALLSBEREICH(0;1)", wrong: ["=ZUFALLSBEREICH(0;3)", "=ZUFALLSBEREICH(0;1)+ZUFALLSBEREICH(0;2)", "=ZUFALLSBEREICH(1;2)+ZUFALLSBEREICH(1;2)+ZUFALLSBEREICH(1;2)"], why: "Drei Münzen: drei Zufallszahlen 0 oder 1 addieren. ZUFALLSBEREICH(0;3) macht 0, 1, 2, 3 gleich wahrscheinlich – 1 und 2 sind aber häufiger. Mit (1;2) käme 3 bis 6 heraus." },
      { t: "den Unterschied zweier Würfel (erster minus zweiter)", right: "=ZUFALLSBEREICH(1;6)−ZUFALLSBEREICH(1;6)", wrong: ["=ZUFALLSBEREICH(−5;5)", "=ZUFALLSBEREICH(1;6)−ZUFALLSBEREICH(0;6)", "=ZUFALLSBEREICH(1;6)+ZUFALLSBEREICH(1;6)"], why: "Zwei Würfel: zwei Zufallszahlen subtrahieren. ZUFALLSBEREICH(−5;5) macht alle Unterschiede gleich wahrscheinlich – 0 ist aber häufiger als 5." },
    ];
    const c = pick(rng, CASES);
    if (rng() < 0.3) {
      const others = sample(rng, CASES.filter((x) => x !== c), 3).map((x) => x.t.replace(/ \(.*\)$/, ""));
      const right = c.t.replace(/ \(.*\)$/, "");
      return {
        context: "formel deuten",
        intro: [P("=ZUFALLSBEREICH(a;b) liefert eine zufällige ganze Zahl von a bis b.")],
        steps: [retry(step(`Was simuliert die Formel ${c.right}?`, [choice(rng, capNom(right), others.map(capNom), 4)],
          "Für welches Gerät steht jede Zufallszahl? Wird addiert oder subtrahiert?", c.why),
          `Zerlege die Formel in ihre Teile. Jeder Teil mit ZUFALLSBEREICH gehört zu einem Gerät.`)],
      };
    }
    if (rng() < 0.3) {
      const canZero = !c.t.includes("Kopf");
      const mode = pick(rng, canZero ? ["gleich", "gleich", "nullen", "nullen", "richtig"] : ["gleich", "richtig"]) as "gleich" | "nullen" | "richtig";
      const w = mode === "richtig" ? c.right : mode === "gleich" ? c.wrong[0] : c.wrong[1];
      const OPT_YES = "Ja, denn sie bildet genau die möglichen Ergebnisse mit ihren Wahrscheinlichkeiten nach.";
      const OPT_EQ = "Nein, denn damit wären alle Ergebnisse gleich wahrscheinlich – das stimmt hier nicht.";
      const OPT_ZERO = "Nein, denn die Formel liefert Zahlen, die gar nicht vorkommen können.";
      const right = mode === "richtig" ? OPT_YES : mode === "gleich" ? OPT_EQ : OPT_ZERO;
      return {
        context: "summe umgekehrt",
        intro: [P(`Um ${c.t} zu simulieren, schlägt ${pick(rng, NAMES)} die Formel ${w} vor.`)],
        steps: [retry(step("Ist die Formel geeignet?", [choice(rng, right, [OPT_YES, OPT_EQ, OPT_ZERO].filter((o) => o !== right), 3)],
          "Kann jede Zahl, die herauskommt, wirklich vorkommen? Sind die Ergebnisse so wahrscheinlich wie beim Gerät?",
          mode === "richtig" ? "Die Formel ist richtig: " + c.why : mode === "gleich" ? c.why : "Ein Gerät zeigt keine 0. Mit einer Zufallszahl ab 0 kommen Ergebnisse heraus, die es beim Gerät gar nicht gibt."),
          `Lies aus ${w} ab, welche Zahlen entstehen können. Vergleiche sie mit den Zahlen des Geräts.`)],
      };
    }
    return {
      context: "summe " + c.t,
      intro: [P("=ZUFALLSBEREICH(a;b) liefert eine zufällige ganze Zahl von a bis b.")],
      steps: [retry(step(`Welche Formel simuliert ${c.t} richtig?`, [choice(rng, c.right, c.wrong, 4)], "Ein Gerät = eine Zufallszahl. Sind alle Summen gleich wahrscheinlich?", c.why),
        `Zerlege die Formel nach den Geräten: Für jedes Gerät braucht es eine eigene Zufallszahl. Prüfe dann, ob die Formel mehrere Zufallszahlen richtig verrechnet oder nur eine einzige über einen großen Bereich zieht.`)],
    };
  }
  const col = pick(rng, ["A", "B", "C", "D"]);
  const n = pick(rng, [100, 200, 250, 500, 1000]);
  const dev = pick(rng, [{ t: "Würfelwürfe", max: 6 }, { t: "Tetraeder-Würfe", max: 4 }, { t: "Oktaeder-Würfe", max: 8 }]);
  const v = randInt(rng, 1, dev.max);
  const range_ = `${col}1:${col}${n}`;
  const kind = randInt(rng, 0, 2);
  if (kind === 0) {
    return {
      context: "zählenwenn deuten",
      intro: [P(`In den Zellen ${range_} stehen ${fmt(n)} simulierte ${dev.t}.`)],
      steps: [retry(step(`Was berechnet =ZÄHLENWENN(${range_};${v})/${n}?`, [choice(rng, `die relative Häufigkeit der ${v} in den ${fmt(n)} Würfen`, [`die Anzahl der ${v}en in den ${fmt(n)} Würfen`.replace(`${v}en`, `Würfe mit ${v}`), `den Mittelwert aller Würfe`, `die genaue Wahrscheinlichkeit, eine ${v} zu würfeln`], 4)],
        "ZÄHLENWENN zählt die Zellen mit der Zahl. Was macht das Teilen danach?", `ZÄHLENWENN zählt die Zellen mit ${v}, geteilt durch ${fmt(n)} ergibt die relative Häufigkeit. Sie ist nur ein Schätzwert für die Wahrscheinlichkeit.`),
        `Der Zähler der Formel liefert eine Anzahl. Der Nenner ist die Zahl aller Würfe.`)],
    };
  }
  if (kind === 1) {
    return {
      context: "zählenwenn formel",
      intro: [P(`In den Zellen ${range_} stehen ${fmt(n)} simulierte ${dev.t}.`)],
      steps: [retry(step(`Mit welcher Formel berechnest du die relative Häufigkeit der ${v}?`, [choice(rng, `=ZÄHLENWENN(${range_};${v})/${n}`, [`=ZÄHLENWENN(${range_};${v})`, `=ZÄHLENWENN(${range_};${n})/${v}`, `=ZÄHLENWENN(${col}1:${col}${v};${n})`], 4)],
        `Was gehört in den Zähler: die Anzahl der ${v} oder die ${fmt(n)} Würfe? Und was in den Nenner?`, `=ZÄHLENWENN(${range_};${v})/${n}: Anzahl der ${v} geteilt durch ${fmt(n)}.`),
        `Die Formel braucht einen Zählbereich und die gesuchte Zahl. Danach wird durch die Gesamtzahl geteilt.`)],
    };
  }
  const k = randInt(rng, Math.round((n / dev.max) * 0.8), Math.round((n / dev.max) * 1.2));
  const r = k / n;
  return {
    context: "zählenwenn rückwärts",
    intro: [P(`In den Zellen ${range_} stehen ${fmt(n)} simulierte ${dev.t}. Die Formel =ZÄHLENWENN(${range_};${v})/${n} liefert ${dec(r)}.`)],
    steps: [retry(step(`Wie oft kam die ${v} vor?`, [P(`Die ${v} kam `, num(k, { width: 4, mistakes: [mistake(Math.round(r * 100), `Die Formel hat durch ${n} geteilt, nicht durch 100.`)] }), "-mal vor.")],
      `Die Formel hat die Anzahl durch ${n} geteilt. Wie kommst du zurück?`, `${dec(r)} · ${fmt(n)} = ${k}`),
      `Die Formel liefert einen Anteil. Multipliziere ihn mit der Anzahl aller Würfe.`)],
  };
});

// --- simul-serien-beurteilen -------------------------------------------------------------

const coinSeq = (rng: Rng, len: number) => Array.from({ length: len }, () => (rng() < 0.5 ? "K" : "Z")).join("");

const serien = block("simul-serien-beurteilen", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const s1 = coinSeq(rng, 3);
    const specific = rng() < 0.5;
    if (specific) {
      const s2 = draw(() => coinSeq(rng, 3), (x) => x !== s1);
      return {
        context: "zwei serien",
        intro: [P(`${name} wirft eine Münze dreimal hintereinander.`)],
        steps: [
          retry(step(`Was ist wahrscheinlicher: die Folge ${s1} oder die Folge ${s2}?`, [choice(rng, "Beide Folgen sind gleich wahrscheinlich.", [`Die Folge ${s1} ist wahrscheinlicher.`, `Die Folge ${s2} ist wahrscheinlicher.`], 3)],
            "Wie viele verschiedene Folgen aus drei Würfen gibt es? Ist eine davon bevorzugt?", "Es gibt 8 gleich wahrscheinliche Folgen (KKK, KKZ, …, ZZZ). Jede bestimmte Folge hat die Wahrscheinlichkeit 1/8."),
            `Der erste Wurf hat 2 Möglichkeiten. Für jede davon kommen beim zweiten Wurf wieder 2 dazu.`),
          retry(step(`Wie groß ist die Wahrscheinlichkeit für die Folge ${s1}?`, [P(`P(${s1}) = `, pfrac(1, 8, { den: [mistake(6, "Es gibt 2 · 2 · 2 = 8 Folgen."), mistake(3, "Es gibt nicht 3, sondern 2 · 2 · 2 = 8 Folgen.")] }))],
            "Zähle alle möglichen Folgen aus drei Würfen.", "1 von 8 Folgen: P = 1/8"),
            `Die ersten beiden Würfe ergeben 4 Folgen. Nimm dann den dritten Wurf dazu.`),
        ],
      };
    }
    const k = randInt(rng, 1, 2);
    const ev = `genau ${k === 1 ? "einmal" : "zweimal"} Kopf`;
    const seq = draw(() => coinSeq(rng, 3), (x) => [...x].filter((c) => c === "K").length !== k);
    return {
      context: "serie gegen ereignis",
      intro: [P(`${name} wirft eine Münze dreimal hintereinander.`)],
      steps: [
        retry(step(`Was ist wahrscheinlicher: die Folge ${seq} oder „${ev}“ (in beliebiger Reihenfolge)?`, [choice(rng, `„${ev.charAt(0).toUpperCase() + ev.slice(1)}“ ist wahrscheinlicher.`, [`Die Folge ${seq} ist wahrscheinlicher.`, "Beide sind gleich wahrscheinlich."], 3)],
          `Wie viele der möglichen Folgen aus drei Würfen passen zu „${ev}“?`, `„${ev}“ passt zu 3 der 8 gleich wahrscheinlichen Folgen (3/8). ${seq} ist nur eine der 8 Folgen (1/8).`),
          `Die Folge ${seq} ist genau eine der möglichen Folgen. Zähle dann die Folgen zu „${ev}“.`),
        retry(step(`Wie groß ist die Wahrscheinlichkeit für „${ev}“?`, [P("P = ", pfrac(3, 8, { den: [mistake(3, "Es gibt 2 · 2 · 2 = 8 Folgen.")] }))],
          "Schreibe alle 8 Folgen auf und zähle die passenden.", `3 von 8 Folgen → P = 3/8`),
          `Schreibe zuerst alle Folgen mit genau ${k === 1 ? "einem" : "zwei"} Kopf auf. Zähle sie dann.`),
      ],
    };
  }
  if (level === 2) {
    const len = pick(rng, [5, 6]);
    const r = rng();
    if (r < 0.35) {
      const plain = pick(rng, ["K".repeat(len), "Z".repeat(len), "KZ".repeat(len).slice(0, len), "KKKZZZ".slice(0, len)]);
      const messy = draw(() => coinSeq(rng, len), (x) => x !== plain && /KK|ZZ/.test(x) && /K/.test(x) && /Z/.test(x));
      const says = rng() < 0.45;
      const opts = says
        ? ["Ja, beide Folgen sind gleich wahrscheinlich.", "Nein, die gemischte Folge ist wahrscheinlicher.", "Nein, die einfache Folge ist wahrscheinlicher."]
        : ["Nein, beide Folgen sind gleich wahrscheinlich.", "Ja, die gemischte Folge ist wahrscheinlicher.", "Nein, die einfache Folge ist wahrscheinlicher."];
      return {
        context: "sieht zufälliger aus",
        intro: [P(says ? `${name} sagt: „Die Folgen ${messy} und ${plain} sind gleich wahrscheinlich, auch wenn ${messy} zufälliger aussieht.“` : `${name} sagt: „Die Folge ${messy} ist wahrscheinlicher als ${plain}, weil sie zufälliger aussieht.“`)],
        steps: [retry(step(`Hat ${name} recht?`, [choice(rng, opts[0], opts.slice(1), 3)],
          "Jede bestimmte Folge von Würfen: Wie wahrscheinlich ist sie?", `Jede bestimmte Folge aus ${len} Würfen hat dieselbe Wahrscheinlichkeit. „Sieht zufällig aus“ ist kein Maß für die Wahrscheinlichkeit.`),
          `Zerlege die Folge in ihre einzelnen Würfe. Jeder Wurf hat dieselben zwei Möglichkeiten.`)],
      };
    }
    if (r < 0.7) {
      const c = pick(rng, ["K", "Z"]);
      const word = (x: string) => (x === "K" ? "Kopf" : "Zahl");
      const all = c.repeat(len);
      const variant = pick(rng, ["fast", "gleich"] as const);
      const ev = variant === "fast" ? `genau ${len - 1}-mal ${word(c)}` : "lauter gleiche Seiten (nur Kopf oder nur Zahl)";
      const cnt = variant === "fast" ? len : 2;
      const seq = variant === "fast" ? all : draw(() => coinSeq(rng, len), (x) => /K/.test(x) && /Z/.test(x));
      const total = 2 ** len;
      return {
        context: "folge gegen ereignis",
        intro: [P(`${name} wirft eine Münze ${len}-mal hintereinander.`)],
        steps: [retry(step(`Was ist wahrscheinlicher: die Folge ${seq} oder „${ev}“ (in beliebiger Reihenfolge)?`, [choice(rng, `„${ev.charAt(0).toUpperCase() + ev.slice(1)}“ ist wahrscheinlicher.`, [`Die Folge ${seq} ist wahrscheinlicher.`, "Beide sind gleich wahrscheinlich."], 3)],
          `Wie viele Folgen gehören zu „${ev}“?`, `Zu „${ev}“ gehören ${cnt} der ${total} gleich wahrscheinlichen Folgen, ${seq} ist nur eine Folge.`),
          `Die Folge ${seq} ist genau eine der möglichen Folgen. Zähle dann die Folgen zu „${ev}“.`)],
      };
    }
    const c = pick(rng, ["K", "Z"]);
    const o = c === "K" ? "Z" : "K";
    const word = (x: string) => (x === "K" ? "Kopf" : "Zahl");
    const run = c.repeat(len - 1);
    const hot = rng() < 0.5;
    return {
      context: hot ? "heiße hand" : "spielerfehlschluss",
      intro: [P(`${name} hat ${len - 1}-mal hintereinander ${word(c)} geworfen: ${run}. ${hot ? `„Die Münze läuft gerade – beim nächsten Wurf kommt bestimmt wieder ${word(c)}.“` : `„Jetzt muss endlich ${word(o)} kommen!“`}`)],
      steps: [retry(step("Was stimmt für den nächsten Wurf?", [choice(rng, `${word(c)} und ${word(o)} sind weiterhin gleich wahrscheinlich.`, [`${word(o)} ist wahrscheinlicher, weil es jetzt „dran“ ist.`, `${word(c)} ist wahrscheinlicher, weil es gerade so oft kam.`], 3)],
        "Weiß die Münze, was vorher gefallen ist?", `Die Münze hat kein Gedächtnis. Auch nach ${run} gilt: P(${word(c)}) = P(${word(o)}) = ½.`),
        `Zähle zuerst, wie viele Möglichkeiten der nächste Wurf hat. Prüfe dann, ob ein früherer Wurf diese Anzahl ändert.`)],
    };
  }
  const L = ["A", "B", "C"];
  const svenSeq = shuffle(rng, ["KKKKKKKKKK", "KZKZKZKZKZ", draw(() => coinSeq(rng, 10), (x) => /KK/.test(x) && /ZZ/.test(x))]);
  const iAll = svenSeq.indexOf("KKKKKKKKKK"), iAlt = svenSeq.indexOf("KZKZKZKZKZ"), iMix = 3 - iAll - iAlt;
  const TRUE = [
    `Folge ${L[iAll]} ist genauso wahrscheinlich wie Folge ${L[iMix]}.`,
    "‚Genau fünfmal Kopf‘ (egal in welcher Reihenfolge) ist wahrscheinlicher als ‚zehnmal Kopf‘.",
    "Die Münze hat kein Gedächtnis: Jeder Wurf ist Kopf oder Zahl mit je ½.",
    `Folge ${L[iAlt]} ist genauso wahrscheinlich wie Folge ${L[iAll]}.`,
  ];
  const FALSE = [
    `Folge ${L[iMix]} ist wahrscheinlicher als Folge ${L[iAll]}, weil sie zufälliger aussieht.`,
    "Nach neunmal Kopf ist beim zehnten Wurf Zahl wahrscheinlicher.",
    `Folge ${L[iAll]} ist wahrscheinlicher als Folge ${L[iMix]}, weil sie einem Muster folgt.`,
    `Folge ${L[iAlt]} ist wahrscheinlicher als Folge ${L[iAll]}, weil Kopf und Zahl gleich oft vorkommen.`,
    "Nach neunmal Kopf ist beim zehnten Wurf Kopf wahrscheinlicher, weil die Münze gerade ‚läuft‘.",
  ];
  const nTrue = randInt(rng, 1, 2);
  const tr = sample(rng, TRUE, nTrue);
  const fa = sample(rng, FALSE, 4 - nTrue);
  return {
    context: "sven",
    intro: [P("Sven hat drei Folgen aus zehn Münzwürfen aufgeschrieben:"), ...svenSeq.map((s, i) => P({ bold: `${L[i]}: ` }, s))],
    steps: [retry(step("Welche Aussagen stimmen? Wähle alle aus.", [multiChoice(rng, tr, fa)],
      "Wie wahrscheinlich ist eine ganz bestimmte Folge aus zehn Würfen? Und hat die Münze ein Gedächtnis?",
      `Richtig: ${tr.map((t) => "„" + t + "“").join(" ")} Alle drei Folgen von Sven sind gleich wahrscheinlich; ein Ereignis wie „genau 5-mal Kopf“ umfasst aber viele Folgen.`),
      `Nimm zuerst eine Aussage über eine einzelne Folge. Prüfe dann die Aussagen, die von mehreren Folgen sprechen.`)],
  };
});

// ===========================================================================

export const f7ZufallBlocks: BlockDef[] = [
  experimentErkennen, ergebnisseBlock, gluecksrad, faerben, wuerfelnetz, urne, rueckschluss, schaetzung,
  stabilisierung, erwartung, experimentieren, grosseZahlen,
  laplaceErkennen, laplaceBerechnen, summenregel, urneBefuellen, zaehlen, wuerfelDuell,
  geraetWaehlen, eignung, durchfuehren, tabellenkalkulation, serien,
];
