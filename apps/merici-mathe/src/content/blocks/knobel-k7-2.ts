// Klasse 7 · Kapitel 2 · Abschnitt „Knobeln und Spielen“: Knobelaufgaben zur Prozent- und Zinsrechnung.
// Siehe docs/plan-knobeln/KLASSE-7-8.md. Muster: erst vermuten (Auswahl ohne Wertung), dann prüfen. Begründungen sind eine
// Auswahl mit eigener Rückmeldung je falscher Option.

import {
  ALL, block, choiceBal, choiceM, fmt, type Inline, mk, money, pick, r2, retry, sample, selectM, sgap, shuffle, step, table, text,
  type BlockDef, type Content, type Draft, type Level, type Rng,
} from "./util-f7-knobel";
import type { Step } from "../types";

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
const pc = (v: number) => `${fmt(r2(v))} %`;
const gapP = (v: number, extra: Parameters<typeof sgap>[1] = {}) => sgap(r2(v), { width: 5, decimal: true, unit: "%", ...extra });
const gapE = (v: number, extra: Parameters<typeof sgap>[1] = {}) => sgap(r2(v), { width: 7, decimal: true, unit: "€", ...extra });

/** Vermutung ohne Wertung: jede Wahl zählt, die Lösung zeigt nur die erste Option */
const guess = (question: string, options: string[], content: Content[] = []): Step => ({
  instruction: `Vermute zuerst. ${question}`,
  content: [...content, { t: "choice", options, answer: [0], free: true }],
  hint: "Hier gibt es kein Falsch. Wähle, was du vermutest.",
  explanation: "Eine Vermutung zählt nie als Fehler.; Gleich prüfst du sie.",
});

/** Preisschild: Anhänger mit Loch, darauf Name und Preis */
const priceTag = (name: string, price: string): Content => ({
  t: "figure", width: 14, height: 7, items: [
    { k: "polygon", points: [[0.5, 3.5], [3, 0.5], [13.5, 0.5], [13.5, 6.5], [3, 6.5]], fill: true },
    { k: "circle", center: [2.5, 3.5], r: 0.45 },
    { k: "text", at: [8.3, 2.4], text: name },
    { k: "text", at: [8.3, 4.8], text: price },
  ],
});

/** Zeitungsausschnitt mit Schlagzeile */
const newspaper = (line1: string, line2: string): Content => ({
  t: "figure", width: 22, height: 8, items: [
    { k: "polygon", points: [[0.5, 0.5], [21.5, 0.5], [21.5, 7.5], [0.5, 7.5]], fill: "muted" },
    { k: "text", at: [11, 1.8], text: "TAGESBLATT" },
    { k: "segment", from: [1.5, 2.8], to: [20.5, 2.8] },
    { k: "text", at: [11, 4.3], text: line1 },
    { k: "text", at: [11, 6], text: line2 },
  ],
});

// ===========================================================================
// knobel-proz-falle: Die Rabatt-Falle

function falle(level: Level, rng: Rng): Draft {
  if (level === 3) return zurueck(rng);
  const down = level === 2; // Stufe 2: erst sinken, dann steigen
  const start = pick(rng, level === 1 ? [100, 200, 300, 500] : [80, 120, 200, 240, 400]);
  const p = pick(rng, level === 1 ? [10, 20, 30, 40, 50] : [10, 20, 25, 30, 50]);
  const q = retry(() => { const v = pick(rng, [10, 20, 30, 40, 50]); return v !== p ? v : null; });
  const up = 1 + p / 100, dn = 1 - p / 100;
  const mid = r2(start * (down ? dn : up)), mid2 = r2(start * (down ? up : dn));
  const end = r2(start * up * dn);
  const lost = r2((start * q * q) / 10000);
  const first = down ? "gesenkt" : "erhöht", second = down ? "erhöht" : "gesenkt";
  const wrongDir = "Prüfe die Richtung: Wird bei diesem Schritt dazugezählt oder abgezogen?";
  return {
    intro: [text(`Eine Jacke kostet ${money(start)}. Der Preis wird um ${p} % ${first} und danach um ${p} % ${second}.`), priceTag("Jacke", money(start))],
    steps: [
      guess("Was kostet die Jacke am Ende?", [money(start), money(end), money(r2(start * (1 + (p * p) / 10000)))]),
      { ...step("Rechne beide Änderungen nacheinander.", [
        text(`Preis, nachdem er ${first} wurde: `, gapE(mid, { mistakes: [mk(mid2, wrongDir)] })),
        text("Preis am Ende: ", gapE(end, { mistakes: [mk(start, `Die zweiten ${p} % werden vom neuen Preis berechnet, nicht vom alten.`)] })),
      ], `Wie viel Euro sind ${p} % von ${money(start)}? Und von welchem Preis werden die zweiten ${p} % berechnet?`,
        `${p} % von ${money(start)} sind ${money((start * p) / 100)}, der Preis ist dann ${money(mid)}.; ${p} % von ${money(mid)} sind ${money(r2((mid * p) / 100))}, am Ende steht ${money(end)}.; Der alte Preis kommt nicht zurück.`),
        hintRetry: `Die zweite Rechnung beginnt bei ${money(mid)}.` },
      { ...step(`Vielleicht liegt es an der Reihenfolge. Jetzt andersherum: erst ${down ? "erhöhen" : "senken"}, dann ${down ? "senken" : "erhöhen"}.`, [
        text("Zwischenpreis: ", gapE(mid2, { mistakes: [mk(mid, wrongDir)] })),
        text("Preis am Ende: ", gapE(end, { mistakes: [mk(start, "Rechne die zweite Änderung vom Zwischenpreis aus.")] })),
      ], `Beginne wieder bei ${money(start)}, diesmal mit der anderen Änderung.`,
        `Der Zwischenpreis ist ${money(mid2)}, am Ende sind es wieder ${money(end)}.; Die Reihenfolge ist egal, denn ${money(start)} · ${fmt(up)} · ${fmt(dn)} darf man vertauschen.`),
        hintRetry: `Der Zwischenpreis ist ${money(start)} mit ${p} % in die andere Richtung.` },
      { ...step(`Knifflig: Eine andere Jacke kostet auch ${money(start)}. Sie wird um denselben Prozentsatz erhöht und gesenkt. Am Ende fehlen genau ${money(lost)}. Wie groß war der Prozentsatz?`, [text("Prozentsatz: ", gapP(q, { mistakes: [mk(lost, "Das ist der fehlende Betrag in Euro. Gesucht ist der Prozentsatz der beiden Änderungen.")] }))],
        "Probiere einen Prozentsatz und rechne beide Änderungen. Fehlt zu viel oder zu wenig?",
        `Bei ${q} % sinkt ${money(r2(start * (1 + q / 100)))} um ${money(r2(start * (1 + q / 100) * q / 100))}.; Es bleiben ${money(r2(start - lost))}, also fehlen genau ${money(lost)}.`),
        hintRetry: `Bei ${p} % fehlen ${money(r2(start - end))}. Braucht es hier einen größeren oder kleineren Prozentsatz?` },
    ],
  };
}

function zurueck(rng: Rng): Draft {
  const p = pick(rng, [20, 50, 60, 75, 80, 36]);
  const start = retry(() => { const v = pick(rng, [50, 80, 120, 150, 200, 250, 400]); return Number.isInteger((v * (100 - p)) / 100) ? v : null; });
  const after = (start * (100 - p)) / 100;
  const amount = start - after;
  const need = (amount / after) * 100;
  const why = choiceBal(rng, "Die Erhöhung wird vom kleineren Aktionspreis berechnet.", [
    "Die Erhöhung wird vom alten, größeren Preis berechnet.",
    "Eine Erhöhung muss immer doppelt so groß sein wie die Senkung.",
    "Beim Erhöhen zählt man die Prozente und die Euro zusammen.",
  ], (option) => option.startsWith("Die Erhöhung wird vom alten")
    ? `Der Preis ist jetzt ${money(after)}. Von welchem Preis aus wird er erhöht?`
    : option.startsWith("Eine Erhöhung")
      ? `Prüfe es an einem kleinen Fall: Eine Senkung um 20 % macht aus 100 € genau 80 €. Braucht es dann 40 %?`
      : "Prozente und Euro sind verschiedene Dinge. Welcher Grundwert gehört zur Erhöhung?", 4);
  return {
    intro: [text(`Im Schlussverkauf sinkt der Preis von ${money(start)} um ${p} %. Danach soll er wieder ${money(start)} kosten.`), priceTag("nur heute", `− ${p} %`)],
    steps: [
      guess("Um wie viel Prozent muss der Aktionspreis steigen?", [`genau ${p} %`, `mehr als ${p} %`, `weniger als ${p} %`]),
      { ...step("Was kostet der Artikel in der Aktion?", [text("Aktionspreis: ", gapE(after, { mistakes: [mk(r2(start * (1 + p / 100)), "Der Preis sinkt, er steigt nicht.")] }))],
        `Wie viel Euro sind ${p} % von ${money(start)}?`,
        `${p} % von ${money(start)} sind ${money(amount)}.; Der Aktionspreis ist ${money(start)} − ${money(amount)} = ${money(after)}.`),
        hintRetry: "Der Preis sinkt. Wird der Betrag dazugezählt oder abgezogen?" },
      { ...step("Um wie viel Prozent muss der Aktionspreis steigen, damit er wieder der alte Preis ist?",
        [text("Erhöhung: ", gapP(need, { mistakes: [mk(p, `Rechne nach: ${p} % von ${money(after)} sind nur ${money(r2((after * p) / 100))}.`), mk(r2((amount / start) * 100), `Du hast durch den alten Preis geteilt. Erhöht wird vom Preis ${money(after)}.`)] }))],
        `Wie viel Euro fehlen, und von welchem Preis aus wird erhöht?`,
        `Es fehlen ${money(amount)}.; ${money(amount)} : ${money(after)} = ${fmt(r4(amount / after))}, das sind ${pc(need)}.`),
        hintRetry: `Teile den fehlenden Betrag durch ${money(after)} und schreibe das Ergebnis als Prozentsatz.` },
      step("Warum ist es nicht derselbe Prozentsatz?", [why], "Von welchem Preis aus wird gesenkt, von welchem erhöht?",
        `Die Senkung bezog sich auf ${money(start)}, die Erhöhung bezieht sich auf ${money(after)}.; Der Grundwert ist kleiner, deshalb braucht es mehr Prozent.`),
    ],
  };
}

// ===========================================================================
// knobel-proz-prozentwert: Der Tauschtrick (a % von b = b % von a)

const of = (p: number, b: number) => r2((p * b) / 100);
const vg = (p: number, b: number) => `${fmt(p)} % von ${fmt(b)}`;
const num = (v: number, extra: Parameters<typeof sgap>[1] = {}) => sgap(v, { width: 5, decimal: true, ...extra });

function tauschtrick(level: Level, rng: Rng): Draft {
  const [a, b] = pick(rng, level === 1
    ? [[16, 25], [8, 50], [12, 25], [24, 50], [36, 25], [14, 50]]
    : level === 2
      ? [[18, 50], [44, 25], [32, 75], [48, 25], [64, 75], [35, 20], [45, 20]]
      : [[84, 25], [68, 50], [28, 75], [125, 16], [12, 75], [96, 25]]) as [number, number];
  const result = of(a, b);
  const tricks = sample(rng, level === 1
    ? [[8, 25], [6, 50], [28, 25], [18, 50], [44, 25], [32, 50], [48, 25]]
    : [[36, 25], [88, 25], [26, 50], [48, 75], [15, 20], [72, 25], [84, 50]], 2) as [number, number][];
  const c = pick(rng, [23, 37, 43, 58, 67, 71]), part = pick(rng, [20, 30, 45, 65, 80]);
  const q = pick(rng, [35, 45, 55, 65]), s = pick(rng, [15, 30, 40, 60, 85]);
  const list = (lo: number, hi: number) => Array.from({ length: (hi - lo) / 4 + 1 }, (_, i) => `x = ${lo + 4 * i}`).join(" or ");
  const [e1, e2] = sample(rng, [32, 44, 52, 64, 68, 76, 88], 2);
  const open = (x: number) => sgap(x, { width: 4, unit: "%", distinct: "p", accept: list(12, 100), acceptMessage: "Liegt dein Prozentsatz zwischen 10 % und 100 %, und ist das Ergebnis wirklich eine ganze Zahl?" });
  const why = choiceBal(rng, "Beides ist a · b : 100, und beim Malnehmen darf man die Reihenfolge tauschen.", [
    "Das klappt nur, wenn eine der Zahlen 25 oder 50 ist, weil das einfache Brüche sind.",
    "Prozentsatz und Grundwert bedeuten dasselbe, deshalb darf man immer alles tauschen.",
    "Der kleinere Prozentsatz wird durch den größeren Grundwert nur ungefähr ausgeglichen.",
  ], (option) => option.startsWith("Das klappt nur")
    ? "Probiere zwei krumme Zahlen, zum Beispiel 7 % von 30 und 30 % von 7."
    : option.startsWith("Prozentsatz und")
      ? "Sie bedeuten nicht dasselbe: Der eine ist ein Anteil, der andere das Ganze. Schreibe beide Rechnungen als Malaufgabe auf."
      : "Rechne beide Werte genau aus. Gibt es einen Unterschied?", 4);
  const sumStep: Step = { ...step("Jetzt wird es gemein. Auch diese beiden gehen im Kopf.", [
    text(`${vg(c, part)} + ${vg(c, 100 - part)} = `, num(c, { mistakes: [mk(2 * c, "Die beiden Grundwerte ergeben zusammen 100, nicht 200.")] })),
    text(`${vg(q, s)} + ${vg(s, 100 - q)} = `, num(s, { mistakes: [mk(q, "Tausche zuerst beim ersten Teil. Von welchen beiden Zahlen hast du dann denselben Prozentsatz?")] })),
  ], "Haben beide Teile denselben Prozentsatz, darfst du die Grundwerte zusammenzählen. Tauschen hilft, das zu erreichen.",
    `${vg(c, part)} + ${vg(c, 100 - part)} sind ${c} % von 100, also ${fmt(c)}.; ${vg(q, s)} ist dasselbe wie ${vg(s, q)}.; Dann sind es ${s} % von ${q} und ${100 - q} zusammen, also ${s} % von 100 = ${fmt(s)}.`),
    hintRetry: `Schreibe ${vg(q, s)} getauscht auf. Was haben beide Teile dann gemeinsam?` };
  return {
    intro: [text("Manche Prozentaufgaben sehen schwer aus. Ein Trick macht sie leicht.")],
    steps: [
      guess(`Was ist größer: ${vg(a, b)} oder ${vg(b, a)}?`, shuffle(rng, [vg(a, b), vg(b, a), "beide gleich groß"])),
      { ...step("Rechne beide aus.", [
        text(`${vg(b, a)} = `, num(result, { mistakes: [mk(of(b, a) * 100, "Du hast vergessen, durch 100 zu teilen.")] })),
        text(`${vg(a, b)} = `, num(result)),
      ], `Beginne mit ${vg(b, a)}: Welcher Bruch ist ${b} %?`,
        `${vg(b, a)} sind ${fmt(result)}.; ${vg(a, b)} sind auch ${fmt(result)}.; Beide Rechnungen ergeben dasselbe.`),
        hintRetry: `1 % von ${a} ist ${fmt(a / 100)}. Wie viel sind dann ${b} %?` },
      level === 3 ? sumStep : { ...step("Nutze den Trick und rechne im Kopf.", tricks.map(([x, y]) => text(`${vg(x, y)} = `, num(of(x, y), { mistakes: [mk(r2(x * y), "Du hast vergessen, durch 100 zu teilen.")] }))),
        "Tausche zuerst die beiden Zahlen. Welche Rechnung ist jetzt leichter?",
        tricks.map(([x, y]) => `${vg(x, y)} ist dasselbe wie ${vg(y, x)}, das sind ${fmt(of(x, y))}.`).join("; ")),
        hintRetry: `Aus ${vg(...tricks[0])} wird ${vg(tricks[0][1], tricks[0][0])}. Das ist ein bekannter Bruchteil.` },
      { ...step("Erfinde selbst. Nenne zwei verschiedene Prozentsätze zwischen 10 % und 100 %, bei denen beim Grundwert 25 eine ganze Zahl herauskommt.",
        [text("p = ", open(e1), "   p = ", open(e2))],
        "Tausche: p % von 25 ist dasselbe wie 25 % von p. Wann ist ein Viertel von p eine ganze Zahl?",
        `p % von 25 ist ein Viertel von p.; Ganz ist das bei allen Vielfachen von 4, zum Beispiel ${fmt(e1)} und ${fmt(e2)}.`),
        hintRetry: "Rechne ein Viertel deiner Zahl aus. Bleibt ein Rest?" },
      step("Warum ist a % von b immer dasselbe wie b % von a?", [why], "Schreibe beide Rechnungen als Malaufgabe mit : 100.",
        "a % von b ist a · b : 100.; b % von a ist b · a : 100.; Die Reihenfolge beim Malnehmen ist egal."),
    ],
  };
}

// ===========================================================================
// knobel-proz-spar: Die Zinswette

function zinswette(level: Level, rng: Rng): Draft {
  const k = pick(rng, level === 3 ? [10000, 20000, 30000, 50000] : [1000, 2000, 3000, 4000, 5000, 6000, 8000]);
  const p = pick(rng, level === 1 ? [2, 3, 4, 5, 6] : level === 2 ? [10, 15, 20, 25] : [4, 5, 6, 8]);
  const d = level === 3 ? pick(rng, [1, 2, 3]) : p;
  const a1 = r2(k * (1 + p / 100)), a2 = r2(a1 * (1 + p / 100));
  const b1 = r2(k * (1 + (p + d) / 100)), b2 = r2(b1 * (1 + (p - d) / 100));
  const diff = r2(a2 - b2);
  const z1 = r2(a1 - k);
  const bankTable: Content = table(["", "1. Jahr", "2. Jahr"], [["Bank A", `${p} %`, `${p} %`], ["Bank B", `${p + d} %`, `${p - d} %`]]);
  const calc: Step = { ...step("Rechne beide Banken durch. Zinsen, die schon auf dem Konto sind, bringen selbst wieder Zinsen.", [
    text("Bank A nach dem 1. Jahr: ", gapE(a1)),
    text("Bank A nach dem 2. Jahr: ", gapE(a2, { mistakes: [mk(r2(k * (1 + (2 * p) / 100)), `Im 2. Jahr werden die ${p} % vom neuen Kontostand berechnet.`)] })),
    text("Bank B nach dem 2. Jahr: ", gapE(b2, { mistakes: [mk(r2(k * (1 + (2 * p) / 100)), "Rechne Jahr für Jahr. Der Grundwert im zweiten Jahr ist der neue Kontostand.")] })),
  ], `Rechne für jedes Jahr die Zinsen vom Kontostand am Anfang dieses Jahres.`,
    `Bank A hat erst ${money(a1)}, dann ${money(a2)}.; Bank B hat erst ${money(b1)}, dann ${money(b2)}.; Bank A liegt vorn.`),
    hintRetry: `Bei Bank A sind es im 1. Jahr ${p} % von ${money(k)}. Im 2. Jahr sind es ${p} % vom neuen Stand.` };
  const intro = [text(`Du legst ${money(k)} für zwei Jahre an. Beide Banken werben mit „${fmt(2 * p)} % in zwei Jahren“.`), bankTable];
  const first = guess("Bei welcher Bank hast du nach zwei Jahren mehr Geld?", ["bei beiden gleich viel", "bei Bank A", "bei Bank B"]);
  if (level < 3) {
    const where = (): Step => {
      const why = choiceBal(rng, "Bei Bank A werden auch die Zinsen aus dem 1. Jahr verzinst.", [
        "Bank A zahlt über beide Jahre zusammen mehr Prozent als Bank B.",
        "Bei Bank B gehen die Zinsen aus dem 1. Jahr im 2. Jahr verloren.",
        "Ein Zinssatz im 1. Jahr zählt weniger als einer im 2. Jahr.",
      ], (option) => option.startsWith("Bank A zahlt")
        ? "Zähle die Prozentsätze jeder Bank zusammen. Sind sie wirklich verschieden?"
        : option.startsWith("Bei Bank B")
          ? "Schau auf den Kontostand von Bank B. Sind die Zinsen aus dem 1. Jahr noch da?"
          : "Bank B hat ihren großen Zinssatz im 1. Jahr. Vergleiche, wofür jede Bank im 2. Jahr Zinsen zahlt.", 4);
      return step("Beide Banken werben mit gleich viel Prozent. Warum liegt Bank A trotzdem vorn?", [why],
        "Welches Geld liegt am Anfang des 2. Jahres auf dem Konto, und wofür gibt es dann noch Zinsen?",
        "Bank B zahlt im 2. Jahr nichts.; Bank A zahlt auch auf die Zinsen aus dem 1. Jahr noch Zinsen.");
    };
    if (level === 1) {
      return { intro, steps: [first, calc, where(),
        { ...step("Wie groß ist der Vorsprung?", [
          text("Vorsprung von Bank A: ", gapE(diff)),
          text(`Das sind genau ${p} % von `, gapE(z1, { mistakes: [mk(k, `${p} % von ${money(k)} wären viel mehr als der Vorsprung.`), mk(a1, "Vergleiche mit dem Vorsprung. Welcher Teil des Geldes hat bei Bank B im zweiten Jahr keine Zinsen bekommen?")] }), "."),
        ], `Vergleiche, welches Geld bei Bank A im zweiten Jahr Zinsen bringt und welches bei Bank B.`,
          `Der Vorsprung ist ${money(a2)} − ${money(b2)} = ${money(diff)}.; Das sind ${p} % von ${money(z1)}, den Zinsen aus dem ersten Jahr.; Zinsen auf Zinsen nennt man Zinseszins.`),
          hintRetry: `Bei Bank A bekommen auch die Zinsen aus dem ersten Jahr Zinsen. Wie viel Euro waren das?` }] };
    }
    const need = 2 * p + (p * p) / 100;
    return { intro, steps: [first, calc, where(),
      { ...step("Bank B will mithalten. Im zweiten Jahr bleibt es bei 0 %. Wie hoch muss der Zinssatz im ersten Jahr sein?", [text("Zinssatz: ", gapP(need, { mistakes: [mk(2 * p, "Das ist der Satz aus der Werbung. Damit fehlt noch etwas.")] }))],
        "Welcher Betrag muss am Ende auf dem Konto stehen? Wie viel Prozent vom Anfang sind die Zinsen?",
        `Am Ende müssen ${money(a2)} auf dem Konto sein.; Das sind ${money(r2(a2 - k))} Zinsen.; ${money(r2(a2 - k))} : ${money(k)} = ${fmt(r4((a2 - k) / k))}, also ${pc(need)}.`),
        hintRetry: `Die Zinsen müssen ${money(r2(a2 - k))} betragen. Wie viel Prozent von ${money(k)} ist das?` }] };
  }
  const low = p - d, high = p + d;
  const mid1 = r2(k * (1 + low / 100));
  const share = () => sgap(p, {
    width: 4, decimal: true, unit: "%", accept: `x > ${low} and x < ${high}`,
    acceptMessage: `Damit bekommt Bank B nicht mehr als mit ${high} % und ${low} %. Ändere die Aufteilung und vergleiche die Endbeträge.`,
    sum: { group: "bank", total: 2 * p, family: "zins", message: `Die beiden Zinssätze müssen zusammen ${2 * p} % ergeben.` },
  });
  const whyEqual = choiceBal(rng, "Die Zinsen auf die Zinsen sind bei gleichen Sätzen am größten.", [
    "Der Zinssatz im 1. Jahr zählt mehr als der Zinssatz im 2. Jahr.",
    "Bei verschiedenen Sätzen zahlt die Bank zusammen weniger Prozent.",
    "Der höhere Zinssatz muss nur zuerst kommen, dann bringt er mehr.",
  ], (option) => option.startsWith("Der Zinssatz im")
    ? "Du hast die Reihenfolge getauscht. Hat sich der Endbetrag geändert?"
    : option.startsWith("Bei verschiedenen")
      ? "Zähle die beiden Zinssätze zusammen. Ist die Summe wirklich kleiner?"
      : "Prüfe das an deiner Rechnung mit der getauschten Reihenfolge.", 4);
  return { intro, steps: [first, calc,
    guess(`Bank B tauscht: erst ${low} %, dann ${high} %. Was passiert mit ihrem Endbetrag?`, ["Er wird größer", "Er wird kleiner", "Er bleibt gleich"]),
    { ...step("Prüfe deine Vermutung.", [
      text("Bank B nach dem 1. Jahr, getauscht: ", gapE(mid1, { mistakes: [mk(b1, `Jetzt kommt zuerst der Zinssatz ${low} %.`)] })),
      text("Am Ende hat Bank B ", selectM(["mehr als", "weniger als", "genauso viel wie"], 2, () => `Rechne vom neuen Zwischenstand weiter mit ${high} % und vergleiche.`), " vorher."),
    ], `Rechne das 2. Jahr vom Zwischenstand aus, jetzt mit ${high} %.`,
      `Nach dem 1. Jahr sind es ${money(mid1)}.; Am Ende sind es wieder ${money(b2)}.; ${money(k)} · ${fmt(1 + low / 100)} · ${fmt(1 + high / 100)} hat dieselben Faktoren wie vorher.`),
      hintRetry: `Im ersten Jahr sind es jetzt ${low} % von ${money(k)}.` },
    { ...step(`Bank B darf die ${2 * p} % selbst auf zwei Jahre verteilen. Finde eine Aufteilung, mit der sie mehr bekommt als mit ${high} % und ${low} %.`,
      [text("1. Jahr: ", share(), "   2. Jahr: ", share())],
      "Probiere eine Aufteilung aus und rechne den Endbetrag. Liegen die beiden Sätze näher zusammen oder weiter auseinander besser?",
      `Zum Beispiel ergeben ${p} % und ${p} % zusammen mit Zinseszins ${money(a2)}.; Je näher die beiden Sätze beieinander liegen, desto mehr Geld ist es.; Am meisten gibt es bei zweimal ${p} %.`),
      hintRetry: `Mit ${high} % und ${low} % liegen die Sätze ${2 * d} Prozentpunkte auseinander. Wähle zwei Sätze, die näher zusammen liegen.` },
    step("Warum bringen zwei gleiche Sätze am meisten?", [whyEqual], "Alle Aufteilungen haben dieselbe Summe. Der Unterschied steckt in den Zinsen auf die Zinsen.",
      `Ohne Zinseszins wären alle Aufteilungen gleich viel wert.; Die Zinsen auf die Zinsen sind bei gleichen Sätzen am größten.`)] };
}

// ===========================================================================
// knobel-proz-mehr100: Der Schlagzeilen-Check

interface Claim { text: string; ok: boolean; test: string }

const CLAIMS: Claim[] = [
  { text: "Strompreis um 150 % gestiegen", ok: true, test: "Ein Preis von 100 € steigt um 150 %. Wie hoch ist der Zuwachs? Gibt es das?" },
  { text: "Mieten um 120 % gesunken", ok: false, test: "Eine Miete von 100 € sinkt um 120 %. Was bleibt übrig?" },
  { text: "Neuer Preis ist 130 % des alten", ok: true, test: "Ein alter Preis von 100 € wird um 30 % erhöht. Wie viel Prozent des alten Preises sind das?" },
  { text: "110 % der Klasse waren beim Ausflug", ok: false, test: "Mehr als 100 % wären mehr Kinder, als zur Klasse gehören." },
  { text: "Besucherzahl um 100 % gestiegen", ok: true, test: "Aus 80 Besuchern werden doppelt so viele. Um wie viel Prozent ist die Zahl gestiegen?" },
  { text: "Laden gibt 150 % Rabatt auf alles", ok: false, test: "Eine Jacke kostet 80 €. Wie viel Euro wären 150 % Rabatt?" },
  { text: "30 % tragen Brille, 80 % tragen keine", ok: false, test: "Zähle beide Anteile zusammen. Wie viele Kinder wären das?" },
  { text: "Umsatz um 300 % gewachsen", ok: true, test: "Ein Umsatz von 10 000 € steigt um 300 %. Wie hoch ist der Zuwachs?" },
  { text: "Von den Äpfeln sind 125 % verfault", ok: false, test: "Können von 20 Äpfeln mehr als 20 verfault sein?" },
  { text: "Fluss bei 250 % des Normalstands", ok: true, test: "Der Normalstand ist 2 m. Wie viel Meter sind 250 % davon?" },
];

const FIXES: { line: string; right: string; wrong: string[] }[] = [
  { line: "Alle Preise um 120 % gesunken", right: "„gesunken“ durch „gestiegen“ ersetzen", wrong: ["„um“ durch „auf“ ersetzen", "„Alle“ durch „Einige“ ersetzen", "„120 %“ durch „200 %“ ersetzen"] },
  { line: "140 % aller Kinder mögen Pizza", right: "„140 %“ durch „40 %“ ersetzen", wrong: ["„aller“ durch „mancher“ ersetzen", "„mögen“ durch „essen“ ersetzen", "„140 %“ durch „240 %“ ersetzen"] },
  { line: "Akku um 130 % leerer als gestern", right: "„um 130 %“ durch „um 30 %“ ersetzen", wrong: ["„um 130 %“ durch „auf 130 %“ ersetzen", "„gestern“ durch „letzte Woche“ ersetzen", "„um 130 %“ durch „um 230 %“ ersetzen"] },
];

function schlagzeilen(level: Level, rng: Rng): Draft {
  const count = level === 1 ? 4 : 5;
  const picked = retry(() => {
    const list = sample(rng, CLAIMS, count);
    const ok = list.filter((c) => c.ok).length;
    return ok >= 2 && ok <= count - 2 ? list : null;
  });
  const rows: Inline[][][] = picked.map((c) => [[c.text], [selectM(["möglich", "Unsinn"], c.ok ? 0 : 1, () => `Prüfe es mit Zahlen. ${c.test}`)]]);
  const grid: Content = { t: "table", head: [["Schlagzeile"], ["Das ist …"]], rows };
  const fix = pick(rng, FIXES);
  // Meldung mit verstecktem Widerspruch: Der neue Preis ist q % vom alten, „um q %“ stimmt also nicht
  const { base, q } = retry(() => {
    const b = pick(rng, [20, 40, 60, 80, 120, 200]), v = pick(rng, [120, 150, 160, 180, 250, 300]);
    return Number.isInteger((b * v) / 100) ? { base: b, q: v } : null;
  });
  const next = (base * q) / 100;
  const steps: Step[] = [
    { ...step("Prüfe die Schlagzeilen.", [grid], "Setze eine Zahl ein, zum Beispiel 100. Was bedeutet die Schlagzeile dann?",
      "Ein Anteil kann nicht größer als das Ganze sein und eine Senkung nicht größer als 100 %.; Ein Zuwachs kann beliebig groß sein."),
      hintRetry: "Geht es um einen Teil eines Ganzen, um eine Senkung oder um einen Zuwachs? Nur der Zuwachs hat keine Grenze." },
    step(`Die Schlagzeile „${fix.line}“ ist Unsinn. Welche Änderung macht sie möglich?`, [choiceM(rng, fix.right, fix.wrong, () => "Lies die geänderte Schlagzeile und setze 100 ein. Kann das jetzt passieren?", 4)],
      "Was ist hier die Grenze: ein Ganzes oder die Null?", "Mehr als alles kann nicht wegfallen und mehr als alle Kinder gibt es nicht.; Nach der Änderung bleibt die Zahl innerhalb der Grenze oder es ist ein Zuwachs."),
    { ...step(`Diese Meldung klingt möglich, aber etwas passt nicht: „Preis um ${q} % gestiegen, von ${money(base)} auf ${money(next)}“. Decke den Fehler auf.`, [
      text(`Stimmen die ${q} %, wäre der neue Preis `, gapE(base + next, { mistakes: [mk(next, `Das steht in der Meldung. Rechne aus, was bei ${q} % Zuwachs herauskäme.`), mk(next - base, "Das ist nur der Unterschied der beiden Preise.")] }), "."),
      text("Stimmen die beiden Preise, ist der Preis gestiegen um ", gapP(q - 100, { mistakes: [mk(q, "Das ist der Anteil des neuen Preises am alten. Gefragt ist nur der Zuwachs.")] }), "."),
    ], `Wie viel Euro sind ${q} % von ${money(base)}? Und um wie viel Euro ist der Preis in der Meldung gestiegen?`,
      `Bei ${q} % Zuwachs kämen ${money(next)} dazu, der Preis wäre ${money(base + next)}.; Von ${money(base)} auf ${money(next)} sind es nur ${money(next - base)} mehr.; Das sind ${q - 100} % von ${money(base)}.`),
      hintRetry: `Bei „um“ kommt der Zuwachs zum alten Preis dazu. Vergleiche mit den ${money(next)} aus der Meldung.` },
  ];
  if (level === 2) {
    const how = choiceBal(rng, `Sie hat „auf“ und „um“ verwechselt: Der neue Preis ist ${q} % vom alten.`, [
      "Sie durfte das nicht schreiben, weil Preise nie um mehr als 100 % steigen.",
      "Sie hat den alten Preis durch den neuen Preis geteilt und so gerechnet.",
      `Sie hat den Zuwachs in Euro genommen und einfach ein %-Zeichen dahinter gesetzt.`,
    ], (option) => option.startsWith("Sie durfte")
      ? `Doch, ein Zuwachs hat keine Grenze. Vergleiche die ${q} % mit den beiden Preisen.`
      : option.startsWith("Sie hat den alten")
        ? "Teile den alten Preis durch den neuen. Kommt die Zahl aus der Meldung heraus?"
        : "Rechne den Zuwachs in Euro aus. Ist das die Zahl aus der Meldung?", 4);
    steps.push(step(`Wie ist die Zahl ${q} % wohl in die Meldung geraten?`, [how], `Teile den neuen Preis durch den alten. Was bedeutet das Ergebnis?`,
      `${money(next)} sind ${q} % von ${money(base)}.; Richtig wäre „auf ${q} %“ oder „um ${q - 100} %“.`));
  }
  if (level === 3) {
    const [up, back] = pick(rng, [[100, 50], [150, 60], [300, 75], [400, 80]]) as [number, number];
    steps.push(guess(`Ein Preis steigt um ${up} %. Danach soll er wieder der alte sein. Um wie viel Prozent muss er sinken?`, ["um genau so viel Prozent", "um weniger Prozent", "um mehr Prozent", "das geht gar nicht"]));
    steps.push({ ...step(`Rechne es nach: Um wie viel Prozent muss der Preis nach ${up} % Zuwachs sinken?`, [text("Senkung: ", gapP(back, { mistakes: [mk(up, "So viel Prozent vom neuen Preis wäre mehr, als der alte Preis übrig lässt.")] }))],
      "Nimm als alten Preis 100 €. Wie viel muss vom neuen Preis wieder weg, und wie viel Prozent des neuen Preises sind das?",
      `Aus 100 € werden ${fmt(100 + up)} €.; Wieder weg müssen ${fmt(up)} € von ${fmt(100 + up)} €.; Das sind ${pc(back)}, also weniger als 100 %.`),
      hintRetry: `Teile den Betrag, der weg muss, durch den neuen Preis.` });
  }
  return { intro: [text("Du arbeitest beim Faktencheck. Prozentzahlen über 100 sind nicht immer falsch.")], steps };
}

// ===========================================================================
// knobel-proz-zeitung: Die Zeitungsmeldung (zwei Änderungen hintereinander)

function zeitung(level: Level, rng: Rng): Draft {
  const { a, b } = retry(() => {
    let x = pick(rng, [20, 25, 30, 40, 50]);
    let y = pick(rng, [20, 25, 30, 40, 50]);
    if (level === 2) { x = -x; y = -y; }
    if (level === 3) { if (rng() < 0.5) x = -x; else y = -y; }
    if (level !== 3 && x === y) return null;
    if (Math.abs((1 + x / 100) * (1 + y / 100) - 1) < 1e-9) return null; // sonst wäre die Änderung 0 %
    return { a: x, b: y };
  });
  const start = level === 1 ? pick(rng, [100, 200, 400]) : pick(rng, [200, 400, 600, 800]);
  const claimed = a + b;
  const after1 = r2(start * (1 + a / 100)), after2 = r2(after1 * (1 + b / 100));
  const totalPc = r2(((after2 - start) / start) * 100);
  const sign = (v: number) => (v >= 0 ? `+${v}` : `−${-v}`);
  const claimText = claimed === 0 ? "also gleich geblieben" : `also insgesamt ${sign(claimed)} %`;
  const word = (v: number) => (v >= 0 ? "steigen" : "sinken");
  const course = (a >= 0) === (b >= 0)
    ? `Die Preise ${word(a)} erst um ${Math.abs(a)} % und danach um ${Math.abs(b)} %.`
    : `Die Preise ${word(a)} erst um ${Math.abs(a)} % und ${word(b)} danach um ${Math.abs(b)} %.`;
  const amount = Math.abs(totalPc);
  const truth = totalPc > 0 ? "Zunahme" : "Abnahme";
  // Stufe 1 und 2: zwei Änderungen sollen zusammen genau t ergeben (erste x, gesucht y). Stufe 3: Rückweg und Grundsatzfrage.
  const [z1, z2] = pick(rng, [[25, -20], [-20, 25], [60, -37.5], [-37.5, 60], [150, -60], [-60, 150]].filter(([z]) => z !== a)) as [number, number];
  const [x, t, y] = pick(rng, (level === 2
    ? [[20, 50, 37.5], [20, 60, 50], [25, 40, 20], [20, 40, 25], [40, 70, 50], [50, 70, 40], [25, 70, 60], [20, 52, 40]]
    : [[20, 50, 25], [25, 50, 20], [50, 80, 20], [20, 80, 50], [40, 75, 25], [25, 75, 40], [60, 100, 25], [20, 56, 30]]).filter(([first]) => first !== Math.abs(a))) as [number, number, number];
  const fz = (v: number) => fmt(Math.abs(v));
  const up = level === 1;
  const zusammen = (): Step => ({ ...step(`Jetzt andersherum. Zwei ${up ? "Erhöhungen" : "Senkungen"} sollen zusammen genau ${t} % ergeben. Die erste ist ${x} %. Wie groß muss die zweite sein?`,
    [text("Zweite Änderung: ", gapP(y, { mistakes: [mk(t - x, `Damit zählst du zusammen wie die Zeitung. Prüfe es mit 100 €.`)] }))],
    `Rechne mit 100 €. Wo steht der Preis nach der ersten Änderung, und wo soll er am Ende stehen?`,
    `Aus 100 € werden ${fmt(up ? 100 + x : 100 - x)} €, am Ende sollen es ${fmt(up ? 100 + t : 100 - t)} € sein.; Dazwischen liegen ${fmt(t - x)} €.; ${fmt(t - x)} € von ${fmt(up ? 100 + x : 100 - x)} € sind ${pc(y)}.`),
    hintRetry: `Die zweite Änderung wird vom Preis nach der ersten berechnet, nicht von 100 €.` });
  const zurueckUndRecht = (): Step[] => {
    const ever = choiceBal(rng, "Nur wenn eine der beiden Änderungen 0 % ist. Sonst nie.", [
      "Ja, wenn beide Zahlen gleich groß sind, eine hoch und eine runter.",
      "Ja, wenn zuerst gesenkt und danach erst erhöht wird.",
      "Nein, nicht einmal dann, wenn eine Änderung 0 % ist.",
      "Ja, immer wenn beide Zahlen durch 10 teilbar sind.",
    ], (option) => option.startsWith("Ja, wenn beide")
      ? "Probiere 100 €: erst 20 % hoch, dann 20 % runter. Kommst du wieder bei 100 € an?"
      : option.startsWith("Ja, wenn zuerst")
        ? "Du hast die Reihenfolge schon bei der Rabatt-Rechnung getauscht. Probiere beide Richtungen mit 100 €."
        : option.startsWith("Nein")
          ? "Ändert sich ein Preis um 0 %, was bleibt von der zweiten Rechnung übrig?"
          : "Probiere 10 % und 20 % hintereinander mit 100 €. Was kommt heraus?", 4);
    return [
      { ...step(`Jetzt bist du Redakteurin oder Redakteur. Erfinde eine wahre Meldung mit „am Ende gleich geblieben“: Erst ${z1 > 0 ? "steigen" : "sinken"} die Preise um ${fz(z1)} %. Um wie viel Prozent müssen sie dann ${z2 > 0 ? "steigen" : "sinken"}?`,
        [text("Zweite Änderung: ", gapP(Math.abs(z2), { mistakes: [mk(Math.abs(z1), "Damit kommst du nicht genau zum alten Preis. Die zweite Änderung gilt für einen anderen Grundwert.")] }))],
        `Rechne mit 100 €. Wo steht der Preis nach der ersten Änderung, und wie viele Euro fehlen oder sind zu viel?`,
        `Aus 100 € werden ${fmt(100 + z1)} €.; Zurück zu 100 € sind es ${fmt(Math.abs(z1))} € von ${fmt(100 + z1)} €.; Das sind ${pc(Math.abs(z2))}.`),
        hintRetry: `Teile den Unterschied zu 100 € durch den Preis nach der ersten Änderung.` },
      step("Kann die Zeitung beim Zusammenzählen jemals recht haben?", [ever], "Von welchem Preis wird die zweite Änderung berechnet? Wann ist das noch der alte Preis?",
        "Die zweite Änderung wird vom neuen Preis berechnet.; Nur wenn die erste 0 % ist, ist das der alte Preis. Ist die zweite 0 %, ändert sie nichts.; Sonst rechnet die Zeitung immer falsch."),
    ];
  };
  return {
    intro: [newspaper(`Preise: erst ${sign(a)} %, dann ${sign(b)} %,`, claimText), text(`${course} Die Zeitung rechnet die beiden Zahlen einfach zusammen.`)],
    steps: [
      guess("Hat die Zeitung recht?", ["Ja, das stimmt", "Nein, es ist in Wahrheit mehr", "Nein, es ist in Wahrheit weniger"]),
      { ...step(`Prüfe mit einem Preis von ${money(start)}.`, [
        text("Nach der ersten Änderung: ", gapE(after1, { mistakes: [mk(r2(start * (1 - a / 100)), "Prüfe die Richtung: Steigt oder sinkt der Preis?")] })),
        text("Nach der zweiten Änderung: ", gapE(after2, { mistakes: [mk(r2(start * (1 + claimed / 100)), `Das ist die Rechnung der Zeitung. Die zweiten ${Math.abs(b)} % gehören zum Preis ${money(after1)}.`)] })),
      ], `Wie viel Euro sind ${Math.abs(a)} % von ${money(start)}? Die zweite Änderung wird vom neuen Preis berechnet.`,
        `Nach der ersten Änderung sind es ${money(after1)}.; Nach der zweiten Änderung sind es ${money(after2)}.`),
        hintRetry: `Die zweite Rechnung beginnt bei ${money(after1)}.` },
      { ...step("Wie müsste die richtige Schlagzeile heißen?",
        [text(`${truth} insgesamt: `, gapP(amount, { mistakes: [mk(Math.abs(claimed), "Das ist die Zahl der Zeitung. Vergleiche den Endpreis mit dem Anfangspreis."), mk(r2((after2 / start) * 100), "Das ist der Anteil des Endpreises. Gesucht ist die Veränderung.")] }))],
        `Vergleiche ${money(after2)} mit ${money(start)}. Wie viel Prozent von ${money(start)} ist der Unterschied?`,
        `Der Unterschied ist ${money(r2(Math.abs(after2 - start)))}.; Das sind ${pc(amount)} vom Anfangspreis, nicht ${pc(Math.abs(claimed))}.`),
        hintRetry: "Teile den Unterschied durch den Anfangspreis." },
      ...(level === 3 ? zurueckUndRecht() : [zusammen()]),
    ],
  };
}

// ===========================================================================

export const k7Knobel2Blocks: BlockDef[] = [
  block("knobel-proz-falle", ALL, falle),
  block("knobel-proz-prozentwert", ALL, tauschtrick),
  block("knobel-proz-spar", ALL, zinswette),
  block("knobel-proz-mehr100", ALL, schlagzeilen),
  block("knobel-proz-zeitung", ALL, zeitung),
];
