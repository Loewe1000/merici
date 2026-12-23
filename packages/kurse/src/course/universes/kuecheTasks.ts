import type { Task } from "../engine.ts";
import { fertigstellen, type KuecheSchritt, type KuecheSetup, type KuecheZufall } from "./kueche.ts";
import { worldTasks, type WorldTaskSpec } from "./worldTasks.ts";

/** Nutrottos Küche: drei Kapitel zum Planen von Abläufen. */

const py = (...zeilen: string[]) => zeilen.join("\n");

const schritt = (art: KuecheSchritt["art"]) => (dauer: number, ...braucht: string[]): KuecheSchritt => ({
  art,
  dauer,
  ...(braucht.length ? { braucht } : {}),
});
const hand = schritt("hand");
const herd = schritt("herd");
const ofen = schritt("ofen");
const frisch = (s: KuecheSchritt, k: number): KuecheSchritt => ({ ...s, frisch: k });

/** Ein Gericht je Schritt, mit demselben Namen. */
const gleicheNamen = (...namen: string[]) => Object.fromEntries(namen.map((n) => [n, [n]]));

/** Eine Runde, deren Zielminute aus Dauern und Bestellung folgt. */
const runde = (setup: KuecheSetup): KuecheSetup => fertigstellen(setup);

const TAGE = "Dein Programm wird an mehreren Tagen mit anderen Zahlen geprüft.";
const ZETTEL = "Dein Programm wird mit anderen Zetteln geprüft.";

const TOAST_DEF = py(
  "def toast(belag):",
  '    starte("rösten")',
  '    warte_auf("rösten")',
  "    mache(belag)",
  "    serviere(belag)",
);
const TOAST_SCHRITTE: Record<string, KuecheSchritt> = {
  "rösten": herd(3),
  "käse": hand(1, "rösten"),
  "ei": hand(3, "rösten"),
  "tomate": hand(2, "rösten"),
};
const TOAST_GERICHTE = gleicheNamen("käse", "ei", "tomate");
const BELAEGE = ["käse", "ei", "tomate"];

/** Feste Zettel-Runden; `zufall` würfelt weitere. */
const zettelRunden = (
  basis: Omit<KuecheSetup, "bestellung">,
  listen: string[][],
  liste: NonNullable<KuecheZufall["liste"]>,
): KuecheSetup[] =>
  listen.map((bestellung) =>
    runde({
      ...structuredClone(basis),
      bestellung,
      inputs: liste.schluss ? [...bestellung, "schluss"] : [bestellung],
      zufall: { liste },
    }),
  );

const dauerRunden = (
  basis: (werte: number[]) => Omit<KuecheSetup, "bestellung" | "zufall">,
  bestellung: string[],
  werte: number[][],
  bereiche: Record<string, [number, number]>,
): KuecheSetup[] => werte.map((w) => runde({ ...basis(w), bestellung, zufall: { dauer: bereiche } }));

const toolbox = (...namen: string[]) => namen;

// ------------------------------------------------------------------ Kapitel 1: Ein Rezept, ein Plan

const rezept: WorldTaskSpec[] = [
  {
    id: "kueche-brot",
    title: "Das erste Brot",
    subtitle: "Schritte nacheinander",
    description:
      "Nutrotto macht ein Käsebrot: mache(\"…\") erledigt einen Schritt, serviere(\"brot\") bringt das Brot an den Tisch. Die Pfeile auf der Rezeptkarte zeigen, was zuerst fertig sein muss. Fertig bis Minute 4.",
    concept: "Schritte nacheinander ausführen und servieren",
    difficulty: 1,
    setups: [
      {
        schritte: { belegen: hand(1, "buttern"), schneiden: hand(2), buttern: hand(1, "schneiden") },
        gerichte: { brot: ["belegen"] },
        platten: 0,
        bestellung: ["brot"],
        ziel: 4,
      },
    ],
    available: toolbox("cook", "serve"),
    solution: py('mache("schneiden")', 'mache("buttern")', 'mache("belegen")', 'serviere("brot")'),
    hint: "Folge den Pfeilen auf der Rezeptkarte.",
    tips: [
      "Such die Karte, auf die kein Pfeil zeigt. Damit fängst du an.",
      "Folge den Pfeilen und schreibe für jede Karte ein mache(\"…\"). Am Ende servierst du.",
      "Die erste Zeile ist mache(\"schneiden\"). Welche Karte folgt dem Pfeil?",
    ],
    check: {
      prompt: "Auf der Karte zeigt ein Pfeil von „schneiden“ zu „buttern“. Was bedeutet er?",
      answer: "Buttern geht erst, wenn das Brot geschnitten ist.",
      distractors: ["Buttern dauert länger als Schneiden.", "Nutrotto darf sich die Reihenfolge aussuchen."],
      explanation: "Ein Pfeil sagt: Der linke Schritt muss fertig sein, bevor der rechte anfangen kann.",
      misconception: "Pfeile zeigen nur eine mögliche Reihenfolge",
    },
  },
  {
    id: "kueche-obstsalat",
    title: "Obstsalat",
    subtitle: "Zwei Voraussetzungen",
    description:
      "Der Obstsalat hat vier Schritte, und „mischen“ braucht gleich zwei Dinge. Serviere den „obstsalat“ bis Minute 8.",
    concept: "Ein Schritt braucht zwei Voraussetzungen",
    difficulty: 1,
    setups: [
      {
        schritte: {
          bestreuen: hand(1, "mischen"),
          mischen: hand(1, "schnippeln", "anrühren"),
          "anrühren": hand(2),
          schnippeln: hand(4),
        },
        gerichte: { obstsalat: ["bestreuen"] },
        platten: 0,
        bestellung: ["obstsalat"],
        ziel: 8,
      },
    ],
    available: toolbox("cook", "serve"),
    solution: py('mache("schnippeln")', 'mache("anrühren")', 'mache("mischen")', 'mache("bestreuen")', 'serviere("obstsalat")'),
    hint: "Vor dem Mischen müssen beide Teile fertig sein.",
    tips: [
      "Welche Karten brauchen nichts? Die kannst du sofort machen.",
      "„mischen“ kommt erst, wenn schnippeln und anrühren erledigt sind. Bestreuen kommt zuletzt.",
      "Die ersten beiden Zeilen sind mache(\"schnippeln\") und mache(\"anrühren\"). Was geht erst, wenn beides fertig ist?",
    ],
    check: {
      prompt: "In welcher Reihenfolge müssen „schnippeln“ und „anrühren“ passieren?",
      answer: "Egal, Hauptsache beide sind vor „mischen“ fertig.",
      distractors: ["Immer zuerst das Schnippeln.", "Beide erst nach dem Mischen."],
      explanation: "Die beiden Schritte hängen nicht voneinander ab, nur „mischen“ braucht beide.",
      misconception: "Ein Plan hat immer genau eine richtige Reihenfolge",
    },
  },
  {
    id: "kueche-eier",
    title: "Die Eier kochen allein",
    subtitle: "Handarbeit und Gerät",
    description:
      "starte(\"kochen\") stellt den Topf mit den Eiern an: Das kostet Nutrotto keine Zeit, der Herd kocht allein. Lass mit warte(…) die Minuten vergehen, richte an und serviere „eier“ bis Minute 8. Mit serviere nennst du das Gericht, nicht den Schritt.",
    concept: "Geräteschritt von Handarbeit unterscheiden",
    difficulty: 1,
    setups: [
      {
        schritte: { anrichten: hand(1, "kochen"), kochen: herd(7) },
        gerichte: { eier: ["anrichten"] },
        platten: 1,
        bestellung: ["eier"],
        ziel: 8,
      },
    ],
    available: toolbox("cook", "turnOn", "waitMinutes", "serve"),
    solution: py('starte("kochen")', "warte(7)", 'mache("anrichten")', 'serviere("eier")'),
    hint: "Den Topf stellt Nutrotto nur an, den Rest macht {er} selbst.",
    tips: [
      "Der Herd arbeitet allein. Nutrotto muss nur anstellen und später weitermachen.",
      "Erst starte(\"kochen\"), dann so lange warten, wie die Karte sagt.",
      "Die erste Zeile ist starte(\"kochen\"). Wie viele Minuten stehen auf dieser Karte?",
    ],
    check: {
      prompt: "Du startest den Topf. Wie viel Zeit ist danach auf der Uhr vergangen?",
      answer: "Keine, der Herd arbeitet von allein weiter.",
      distractors: ["7 Minuten, so lange kochen die Eier.", "1 Minute für das Anstellen."],
      explanation: "Starten kostet nichts. Die Uhr läuft erst, wenn Nutrotto etwas tut oder wartet.",
      misconception: "Beim Starten vergeht schon die ganze Kochzeit",
    },
  },
  {
    id: "kueche-nudeln",
    title: "So lange, wie sie brauchen",
    subtitle: "Auf ein Ereignis warten",
    description: `Wasser und Nudeln brauchen jeden Tag verschieden lange, und „warte bis … fertig“ (in Python warte_auf) wartet genau, bis ein Schritt fertig ist. Serviere „pasta“ spätestens bis zur Ziel-Linie im Plan. ${TAGE}`,
    concept: "Auf ein Ereignis warten statt Minuten raten",
    difficulty: 2,
    setups: dauerRunden(
      ([w, n]) => ({
        schritte: { wasser: herd(w), nudeln: herd(n, "wasser"), untermischen: hand(2, "nudeln") },
        gerichte: { pasta: ["untermischen"] },
        platten: 1,
        zielArt: "summe",
      }),
      ["pasta"],
      [[5, 9], [7, 11], [4, 8]],
      { wasser: [4, 8], nudeln: [7, 12] },
    ),
    available: toolbox("cook", "turnOn", "waitUntil", "serve"),
    solution: py(
      'starte("wasser")',
      'warte_auf("wasser")',
      'starte("nudeln")',
      'warte_auf("nudeln")',
      'mache("untermischen")',
      'serviere("pasta")',
    ),
    hint: "Warte nicht auf eine Zahl, sondern auf den Schritt.",
    tips: [
      "Du weißt nicht, wie lange es dauert. Du weißt aber, worauf du wartest.",
      "Nach jedem starte(…) kommt warte_auf(…) mit demselben Namen.",
      "Die ersten zwei Zeilen sind starte(\"wasser\") und warte_auf(\"wasser\"). Mache es mit den Nudeln genauso und schau dann auf die letzte Karte.",
    ],
    check: {
      prompt: "Warum ist warte_auf(\"wasser\") hier besser als warte(5)?",
      answer: "Es passt auch, wenn das Wasser heute anders lange braucht.",
      distractors: ["Es macht das Wasser schneller heiß.", "warte(5) kostet Nutrotto mehr Kraft."],
      explanation: "warte_auf richtet sich nach dem Gerät. Eine feste Zahl passt nur an einem Tag.",
      misconception: "Eine feste Wartezeit reicht, wenn sie heute passt",
    },
    requirements: { extraRounds: 3, authoredCases: true },
  },
  {
    id: "kueche-fehler",
    title: "Der Plan hat Fehler",
    subtitle: "Fehler finden",
    description:
      "Jemand hat den Plan für das Curry aufgeschrieben, aber er klappt nicht. Starte ihn und lies die Meldung. Du darfst höchstens 5 Blöcke ändern, verschieben oder neu einfügen, damit das Curry bis Minute 20 serviert ist.",
    concept: "Fehler in einem Ablaufplan finden und beheben",
    difficulty: 2,
    setups: [
      {
        schritte: { "gemüse": hand(4), "soße": herd(6, "gemüse"), reis: herd(9), anrichten: hand(1, "soße", "reis") },
        gerichte: { curry: ["anrichten"] },
        platten: 1,
        bestellung: ["curry"],
        ziel: 20,
      },
    ],
    available: toolbox("cook", "turnOn", "waitUntil", "waitMinutes", "serve"),
    starter: py('mache("soße")', 'mache("gemüse")', 'warte_auf("soße")', 'starte("reis")', 'mache("anrichten")', 'serviere("curry")'),
    solution: py(
      'mache("gemüse")',
      'starte("soße")',
      'warte_auf("soße")',
      'starte("reis")',
      'warte_auf("reis")',
      'mache("anrichten")',
      'serviere("curry")',
    ),
    hint: "Lies die Meldung: Sie zeigt die erste kaputte Zeile.",
    tips: [
      "Starte den Plan so wie er ist. Die erste Meldung zeigt die erste kaputte Zeile.",
      "Prüfe bei jeder Zeile: Ist das Herd oder Hand, und ist alles fertig, was gebraucht wird?",
      "Die erste Zeile ist mache(\"gemüse\"). Wie stellt man danach einen Topf an, und worauf muss „anrichten“ noch warten?",
    ],
    check: {
      prompt: "Die Meldung sagt: „reis“ läuft noch. Was fehlt im Plan?",
      answer: "Ein warte_auf(\"reis\") vor dem Anrichten.",
      distractors: ["Ein zweites starte(\"reis\").", "Ein mache(\"reis\") am Anfang."],
      explanation: "Der Reis ist schon gestartet. Der Plan muss nur warten, bis er fertig ist.",
      misconception: "Ein laufender Schritt muss noch einmal gestartet werden",
    },
    requirements: { editLimit: 5 },
  },
  {
    id: "kueche-pfannkuchen",
    title: "Drei Pfannkuchen",
    subtitle: "Feste Wiederholung",
    description:
      "Ein Teig reicht für drei Pfannkuchen. Backe sie nacheinander und serviere jeden sofort als „pfannkuchen“. Nutze eine Wiederholung und schaffe es bis Minute 9.",
    concept: "Gleiche Arbeitsgänge wiederholen",
    difficulty: 2,
    setups: [
      {
        schritte: { backen: herd(2, "teig"), teig: { ...hand(3), ergibt: 3 } },
        gerichte: { pfannkuchen: ["backen"] },
        platten: 1,
        bestellung: ["pfannkuchen", "pfannkuchen", "pfannkuchen"],
        ziel: 9,
      },
    ],
    available: toolbox("cook", "turnOn", "waitUntil", "serve", "repeat"),
    solution: py('mache("teig")', "for _ in range(3):", '    starte("backen")', '    warte_auf("backen")', '    serviere("pfannkuchen")'),
    hint: "Was passiert dreimal, was nur einmal?",
    tips: [
      "Was passiert dreimal, was nur einmal?",
      "Einmal Teig, dann dreimal: backen starten, abwarten, servieren.",
      "Vor der Wiederholung steht mache(\"teig\"). Welche drei Zeilen gehören hinein?",
    ],
    check: {
      prompt: "Warum steht mache(\"teig\") vor der Wiederholung und nicht darin?",
      answer: "Der Teig wird nur einmal angerührt und reicht für drei.",
      distractors: ["Handarbeit darf nie in einer Schleife stehen.", "Der Herd kann erst nach der Schleife Teig bekommen."],
      explanation: "In die Wiederholung gehört nur, was jedes Mal neu passiert.",
      misconception: "Alles gehört in die Wiederholung",
    },
    requirements: { types: ["repeat"], maxBlocks: 6 },
  },
  {
    id: "kueche-ansage",
    title: "Wann gibt es Kuchen?",
    subtitle: "Die Dauer vorhersagen",
    description: `Die Gäste wollen wissen, wann der Kuchen kommt, und „Dauer von“ (dauer) liest die Minuten von der Karte. Ergänze die „Ansage: fertig in Minute“ (sage_dauer) ganz am Anfang zur ganzen Dauer und backe dann den „kuchen“. ${TAGE}`,
    concept: "Die Gesamtdauer eines Plans vorhersagen",
    difficulty: 3,
    setups: dauerRunden(
      ([a, b, c]) => ({
        schritte: { teig: hand(a), backen: ofen(b, "teig"), glasieren: hand(c, "backen") },
        gerichte: { kuchen: ["glasieren"] },
        platten: 0,
        ofen: true,
        ansage: true,
        zielArt: "summe",
      }),
      ["kuchen"],
      [[4, 20, 3], [6, 25, 2], [3, 18, 5]],
      { teig: [3, 8], backen: [15, 30], glasieren: [2, 5] },
    ),
    available: toolbox("sayMinute", "durationOf", "math", "cook", "turnOn", "waitUntil", "serve"),
    starter: py('sage_dauer(dauer("teig"))'),
    solution: py(
      'sage_dauer(dauer("teig") + dauer("backen") + dauer("glasieren"))',
      'mache("teig")',
      'starte("backen")',
      'warte_auf("backen")',
      'mache("glasieren")',
      'serviere("kuchen")',
    ),
    hint: "Die Schritte bauen aufeinander auf.",
    tips: [
      "Jeder Schritt braucht den davor. Keiner kann gleichzeitig laufen.",
      "Zähle die drei Dauern mit + zusammen und gib das Ergebnis an sage_dauer.",
      "Der Anfang ist sage_dauer(dauer(\"teig\") + …). Welche zwei Dauern gehören noch dazu?",
    ],
    check: {
      prompt: "Drei Schritte dauern 4, 20 und 3 Minuten und bauen aufeinander auf. Wann ist alles fertig?",
      answer: "Nach 27 Minuten, die Zeiten werden zusammengezählt.",
      distractors: ["Nach 20 Minuten, der längste Schritt zählt.", "Nach 23 Minuten, denn die Glasur läuft nebenbei."],
      explanation: "Wenn jeder Schritt auf den davor wartet, addieren sich die Dauern.",
      misconception: "Immer zählt nur der längste Schritt",
    },
    requirements: { extraRounds: 3, authoredCases: true },
  },
  {
    id: "kueche-kekse",
    title: "Zwei Bleche je Teig",
    subtitle: "Schleife in der Schleife",
    description:
      "Ein Teig reicht für zwei Bleche Kekse, bestellt sind sechs. Lege eine Wiederholung in eine Wiederholung und serviere jedes Blech als „kekse“. Fertig bis Minute 33, höchstens 7 Blöcke.",
    concept: "Wiederholung in der Wiederholung",
    difficulty: 3,
    role: "challenge",
    setups: [
      {
        schritte: { teig: { ...hand(3), ergibt: 2 }, backen: ofen(4, "teig") },
        gerichte: { kekse: ["backen"] },
        platten: 0,
        ofen: true,
        bestellung: Array(6).fill("kekse"),
        ziel: 33,
      },
    ],
    available: toolbox("cook", "turnOn", "waitUntil", "serve", "repeat"),
    solution: py(
      "for _ in range(3):",
      '    mache("teig")',
      "    for _ in range(2):",
      '        starte("backen")',
      '        warte_auf("backen")',
      '        serviere("kekse")',
    ),
    hint: "Ein Teig, zwei Bleche. Das Ganze dreimal.",
    tips: [
      "Ein Teig, zwei Bleche. Das Ganze dreimal.",
      "Außen: Teig machen und innen zweimal backen.",
      "Die äußere Wiederholung läuft dreimal und beginnt mit mache(\"teig\"). Was kommt in die innere?",
    ],
    check: {
      prompt: "Außen 3 Durchläufe, innen 2: Wie oft läuft starte(\"backen\")?",
      answer: "6-mal",
      distractors: ["5-mal", "3-mal"],
      explanation: "Die innere Wiederholung läuft in jedem äußeren Durchlauf neu: 3 mal 2 ist 6.",
      misconception: "Die Durchläufe werden addiert",
    },
    requirements: { types: ["repeat"], nested: true, maxBlocks: 7 },
  },
  {
    id: "kueche-teig-leer",
    title: "Bis der Teig alle ist",
    subtitle: "Solange Vorrat da ist",
    description:
      "Heute weiß niemand, für wie viele Pfannkuchen der Teig reicht. Der Sensor „liegt bereit“ (in Python fertig(\"teig\")) ist wahr, solange noch Teig da ist: Backe und serviere alle „pfannkuchen“. Dein Programm wird an mehreren Tagen mit anderen Mengen geprüft.",
    concept: "Wiederholen, solange noch Vorrat da ist",
    difficulty: 3,
    role: "challenge",
    setups: [3, 5, 2].map((n) => ({
      schritte: { teig: { ...hand(2), ergibt: n }, backen: herd(2, "teig") },
      gerichte: { pfannkuchen: ["backen"] },
      platten: 1,
      bestellung: Array<string>(n).fill("pfannkuchen"),
      ziel: 2 + 2 * n,
      mengeUnbekannt: true,
      zufall: { portionen: [2, 6] as [number, number] },
    })),
    available: toolbox("cook", "turnOn", "waitUntil", "serve", "isReady", "while"),
    solution: py('mache("teig")', 'while fertig("teig"):', '    starte("backen")', '    warte_auf("backen")', '    serviere("pfannkuchen")'),
    hint: "Du kannst nicht zählen, aber nachsehen.",
    tips: [
      "Du kannst nicht zählen, weil du die Zahl nicht kennst. Du kannst aber nachsehen.",
      "Nimm eine Solange-Schleife und prüfe mit fertig, ob noch Teig da ist.",
      "Nach mache(\"teig\") kommt „solange“ mit der Frage fertig(\"teig\"). Welche drei Zeilen backen einen Pfannkuchen?",
    ],
    check: {
      prompt: "Wann hört die Wiederholung auf?",
      answer: "Wenn beim nächsten Prüfen kein Teig mehr da ist.",
      distractors: ["Nach genau drei Durchläufen.", "Sobald der erste Pfannkuchen serviert ist."],
      explanation: "„solange“ (while) prüft vor jedem Durchlauf neu, ob die Bedingung noch wahr ist.",
      misconception: "„solange“ (while) läuft eine feste Anzahl oft",
    },
    requirements: { types: ["while"], extraRounds: 3, authoredCases: true },
  },
];

// ------------------------------------------------------------------ Kapitel 2: Warten ist geschenkte Zeit

const parallel: WorldTaskSpec[] = [
  {
    id: "kueche-nebenbei",
    title: "Nebenbei",
    subtitle: "Während der Topf kocht",
    description:
      "Die Nudeln kochen 10 Minuten, das Pesto macht Nutrotto in 6. Nacheinander wären das 16 Minuten. Serviere „pasta“ schon in Minute 10.",
    concept: "Handarbeit erledigen, während ein Gerät läuft",
    difficulty: 2,
    setups: [
      {
        schritte: { nudeln: herd(10), pesto: hand(6) },
        gerichte: { pasta: ["nudeln", "pesto"] },
        platten: 1,
        bestellung: ["pasta"],
        ziel: 10,
      },
    ],
    available: toolbox("cook", "turnOn", "waitUntil", "serve"),
    solution: py('starte("nudeln")', 'mache("pesto")', 'warte_auf("nudeln")', 'serviere("pasta")'),
    hint: "Wer arbeitet, während der Topf kocht?",
    tips: [
      "Wer arbeitet, während der Topf kocht?",
      "Stelle zuerst den Topf an, mache dann die Handarbeit und warte zum Schluss.",
      "Die erste Zeile ist starte(\"nudeln\"). Was schafft Nutrotto, während sie kochen?",
    ],
    check: {
      prompt: "Die Nudeln kochen 10 Minuten und Nutrotto rührt 6 Minuten Pesto. Wie lange muss {er} danach noch warten?",
      answer: "4 Minuten",
      distractors: ["10 Minuten", "6 Minuten"],
      explanation: "Während Nutrotto rührt, kochen die Nudeln schon 6 von 10 Minuten.",
      misconception: "Handarbeit und Kochen laufen nacheinander",
    },
  },
  {
    id: "kueche-zwei-pausen",
    title: "Zwei Pausen",
    subtitle: "Arbeit in die Lücken legen",
    description:
      "Erst muss das Wasser kochen, dann die Nudeln, und dazu kommt ein Salat, den du waschen und anmachen musst. Nutze beide Wartezeiten, damit der „teller“ in Minute 13 auf den Tisch kommt.",
    concept: "Mehrere Wartezeiten passend füllen",
    difficulty: 3,
    setups: [
      {
        schritte: { wasser: herd(5), nudeln: herd(8, "wasser"), anmachen: hand(6, "waschen"), waschen: hand(4) },
        gerichte: { teller: ["nudeln", "anmachen"] },
        platten: 1,
        bestellung: ["teller"],
        ziel: 13,
      },
    ],
    available: toolbox("cook", "turnOn", "waitUntil", "serve"),
    solution: py(
      'starte("wasser")',
      'mache("waschen")',
      'warte_auf("wasser")',
      'starte("nudeln")',
      'mache("anmachen")',
      'warte_auf("nudeln")',
      'serviere("teller")',
    ),
    hint: "Welche Handarbeit passt in welche Pause?",
    tips: [
      "Schau, wie lang jede Pause ist und welche Arbeit hineinpasst.",
      "Die erste Pause ist so lang wie das Wasser, die zweite so lang wie die Nudeln. Lies beide Längen auf der Karte ab.",
      "Der kurze Schritt waschen gehört in die Pause beim Wasser, anmachen in die Pause bei den Nudeln.",
    ],
    check: {
      prompt: "Die erste Pause dauert 5 Minuten. Welche Handarbeit passt hinein?",
      answer: "Das Waschen mit 4 Minuten.",
      distractors: ["Das Anmachen mit 6 Minuten.", "Beides zusammen."],
      explanation: "In die 5 Minuten passt nur die Arbeit mit höchstens 5 Minuten.",
      misconception: "Jede Arbeit passt in jede Pause",
    },
  },
  {
    id: "kueche-zwei-platten",
    title: "Zwei Platten",
    subtitle: "Zwei Geräte zugleich",
    description:
      "Jetzt hat der Herd zwei Platten. Reis, Curry und Salat gehören auf den „teller“, fertig bis Minute 15.",
    concept: "Zwei Geräte gleichzeitig laufen lassen",
    difficulty: 2,
    setups: [
      {
        schritte: { reis: herd(15), curry: herd(10), salat: hand(5) },
        gerichte: { teller: ["reis", "curry", "salat"] },
        platten: 2,
        bestellung: ["teller"],
        ziel: 15,
      },
    ],
    available: toolbox("cook", "turnOn", "waitUntil", "serve"),
    solution: py('starte("reis")', 'starte("curry")', 'mache("salat")', 'warte_auf("reis")', 'serviere("teller")'),
    hint: "Zwei Platten heißt: zwei Töpfe zur selben Zeit.",
    tips: [
      "Zwei Platten heißt: zwei Töpfe zur selben Zeit.",
      "Ein Topf, der schon läuft, hält Nutrotto nicht auf.",
      "Die ersten Zeilen sind die beiden starte(…). Welcher Schritt bleibt für Nutrotto, und auf welchen Topf wartest du?",
    ],
    check: {
      prompt: "Reis (15 Minuten) und Curry (10 Minuten) starten gleichzeitig. Wann sind beide fertig?",
      answer: "Nach 15 Minuten.",
      distractors: ["Nach 25 Minuten.", "Nach 10 Minuten."],
      explanation: "Laufen zwei Dinge zugleich, zählt das längere.",
      misconception: "Gleichzeitige Zeiten werden addiert",
    },
  },
  {
    id: "kueche-drei-toepfe",
    title: "Drei Töpfe, zwei Platten",
    subtitle: "Arbeit verteilen",
    description:
      "Drei Töpfe, aber nur zwei Platten: starte() nimmt immer die freie Platte. Überlege, welche zwei Töpfe zuerst starten, damit das „menü“ in Minute 10 fertig ist.",
    concept: "Arbeit auf zwei Geräte verteilen",
    difficulty: 3,
    setups: [
      {
        schritte: { pudding: herd(4), reis: herd(6), suppe: herd(10) },
        gerichte: { "menü": ["pudding", "reis", "suppe"] },
        platten: 2,
        bestellung: ["menü"],
        ziel: 10,
      },
    ],
    available: toolbox("turnOn", "waitUntil", "serve"),
    solution: py(
      'starte("suppe")',
      'starte("reis")',
      'warte_auf("reis")',
      'starte("pudding")',
      'warte_auf("suppe")',
      'serviere("menü")',
    ),
    hint: "Der längste Topf darf nicht warten.",
    tips: [
      "Die Suppe dauert am längsten. Sie darf nicht warten.",
      "Zwei Töpfe auf derselben Platte sollen zusammen nicht länger brauchen als die Suppe.",
      "Starte zuerst die Suppe und den Reis. Auf welchen Topf wartest du, damit eine Platte frei wird?",
    ],
    check: {
      prompt: "Warum gehören Reis und Pudding auf dieselbe Platte?",
      answer: "Zusammen dauern sie 10 Minuten, so lange wie die Suppe.",
      distractors: ["Weil beide süß sind.", "Weil die Suppe zwei Platten braucht."],
      explanation: "6 und 4 Minuten nacheinander sind genauso lang wie die Suppe. So sind beide Platten gleich voll.",
      misconception: "Die Töpfe müssen in der Reihenfolge der Karten kochen",
    },
  },
  {
    id: "kueche-frisch",
    title: "Alles zugleich heiß",
    subtitle: "Rückwärts rechnen",
    description:
      "Braten, Kartoffeln und Gemüse sollen zusammen heiß auf den „teller“. Fertiges darf höchstens 3 Minuten stehen. Serviere in Minute 20.",
    concept: "Rückwärts rechnen: Startzeiten, damit alles zugleich fertig ist",
    difficulty: 3,
    setups: [
      {
        schritte: { braten: frisch(ofen(20), 3), kartoffeln: frisch(herd(12), 3), "gemüse": frisch(herd(7), 3) },
        gerichte: { teller: ["braten", "kartoffeln", "gemüse"] },
        platten: 2,
        ofen: true,
        bestellung: ["teller"],
        ziel: 20,
      },
    ],
    available: toolbox("turnOn", "waitMinutes", "waitUntil", "serve"),
    solution: py(
      'starte("braten")',
      "warte(8)",
      'starte("kartoffeln")',
      "warte(5)",
      'starte("gemüse")',
      'warte_auf("braten")',
      'serviere("teller")',
    ),
    hint: "Denke vom Ende her.",
    tips: [
      "Denke vom Ende her: Wann muss jedes Gericht anfangen?",
      "Start = 20 minus Dauer. Dazwischen wartest du den Unterschied.",
      "Braten sofort, Kartoffeln nach 20 minus 12 Minuten. Rechne das Gemüse genauso.",
    ],
    check: {
      prompt: "Alles soll in Minute 20 fertig sein. Wann startest du die Kartoffeln (12 Minuten)?",
      answer: "In Minute 8.",
      distractors: ["In Minute 12.", "In Minute 0."],
      explanation: "Start ist Ziel minus Dauer: 20 minus 12 ist 8.",
      misconception: "Alles startet man am besten sofort",
    },
  },
  {
    id: "kueche-startzeit",
    title: "Wann geht das Gemüse an?",
    subtitle: "Die Pause ausrechnen",
    description: `Auflauf und Gemüse dauern jeden Tag anders und dürfen höchstens 1 Minute stehen. Rechne aus, wie viele Minuten nach dem Auflauf das Gemüse starten muss, merke dir die Zahl in der Variable pause und serviere den „teller“. ${TAGE}`,
    concept: "Den Startzeitpunkt berechnen und in einer Variable merken",
    difficulty: 3,
    setups: dauerRunden(
      ([a, g]) => ({
        schritte: { auflauf: frisch(ofen(a), 1), "gemüse": frisch(herd(g), 1) },
        gerichte: { teller: ["auflauf", "gemüse"] },
        platten: 1,
        ofen: true,
        zielArt: "max",
      }),
      ["teller"],
      [[25, 8], [32, 5], [21, 12]],
      { auflauf: [20, 35], "gemüse": [5, 12] },
    ),
    available: toolbox("turnOn", "waitMinutes", "waitUntil", "serve", "durationOf", "math", "set"),
    solution: py(
      'starte("auflauf")',
      'pause = dauer("auflauf") - dauer("gemüse")',
      "warte(pause)",
      'starte("gemüse")',
      'warte_auf("auflauf")',
      'serviere("teller")',
    ),
    hint: "Der Unterschied der beiden Dauern ist die Pause.",
    tips: [
      "Der Auflauf geht zuerst an. Wie viel später muss das Gemüse folgen?",
      "Der Unterschied der beiden Dauern ist die Wartezeit.",
      "Die Rechnung beginnt mit pause = dauer(\"auflauf\") - …. Was ziehst du ab, und was machst du danach mit pause?",
    ],
    check: {
      prompt: "Der Auflauf braucht 25, das Gemüse 8 Minuten. Welcher Wert steht in pause?",
      answer: "17",
      distractors: ["33", "8"],
      explanation: "Das Gemüse startet 25 minus 8, also 17 Minuten nach dem Auflauf.",
      misconception: "Die Dauern werden addiert",
    },
    requirements: { types: ["set"], tragend: ["variable"], extraRounds: 3, authoredCases: true },
  },
  {
    id: "kueche-kette",
    title: "Schneller geht es nicht",
    subtitle: "Die längste Kette",
    description: `Knödel brauchen erst kochendes Wasser, der Braten läuft für sich im Ofen, und das Kochen steht schon da. Sage mit „Ansage: fertig in Minute“ (sage_dauer) ganz am Anfang, in welcher Minute das „sonntagsessen“ frühestens fertig ist. ${TAGE}`,
    concept: "Die längste Kette begrenzt die Gesamtzeit",
    difficulty: 4,
    setups: dauerRunden(
      ([w, k, b]) => ({
        schritte: { wasser: herd(w), "knödel": herd(k, "wasser"), braten: ofen(b) },
        gerichte: { sonntagsessen: ["knödel", "braten"] },
        platten: 1,
        ofen: true,
        ansage: true,
        zielArt: "kette",
      }),
      ["sonntagsessen"],
      [[5, 10, 22], [6, 12, 15], [3, 9, 14]],
      { wasser: [3, 8], "knödel": [8, 14], braten: [14, 24] },
    ),
    available: toolbox("sayMinute", "durationOf", "math", "set", "if", "logic", "turnOn", "waitUntil", "serve"),
    starter: py(
      'starte("braten")',
      'starte("wasser")',
      'warte_auf("wasser")',
      'starte("knödel")',
      'warte_auf("knödel")',
      'warte_auf("braten")',
      'serviere("sonntagsessen")',
    ),
    solution: py(
      'minuten = dauer("wasser") + dauer("knödel")',
      'if dauer("braten") > minuten:',
      '    minuten = dauer("braten")',
      "sage_dauer(minuten)",
      'starte("braten")',
      'starte("wasser")',
      'warte_auf("wasser")',
      'starte("knödel")',
      'warte_auf("knödel")',
      'warte_auf("braten")',
      'serviere("sonntagsessen")',
    ),
    hint: "Es gibt zwei Ketten. Die längere entscheidet.",
    tips: [
      "Es gibt zwei Ketten: Wasser dann Knödel, und der Braten allein. Die längere entscheidet.",
      "Rechne die erste Kette aus und ersetze sie durch die Bratendauer, wenn diese größer ist.",
      "Beginne mit minuten = dauer(\"wasser\") + dauer(\"knödel\"). Wann muss ein „wenn“ (if) diese Zahl ersetzen?",
    ],
    check: {
      prompt: "Wasser 5, Knödel 10, Braten 22 Minuten. Was macht das Essen schneller fertig?",
      answer: "Nur ein Braten, der schneller gart.",
      distractors: ["Schnelleres Wasser.", "Eine dritte Herdplatte."],
      explanation: "Wasser und Knödel sind schon nach 15 Minuten fertig. Die Zeit bestimmt allein der Braten.",
      misconception: "Jede Beschleunigung macht das Ganze schneller",
    },
    requirements: { extraRounds: 3, authoredCases: true },
  },
  {
    id: "kueche-wer-laenger",
    title: "Wer braucht länger?",
    subtitle: "Die Reihenfolge entscheiden",
    description: `Mal dauert der Reis länger, mal die Linsen. Beide sollen zugleich fertig sein und dürfen höchstens 1 Minute stehen, serviere dann den „teller“. ${TAGE}`,
    concept: "Die Startreihenfolge selbst entscheiden",
    difficulty: 4,
    role: "challenge",
    setups: dauerRunden(
      ([r, l]) => ({
        schritte: { reis: frisch(herd(r), 1), linsen: frisch(herd(l), 1) },
        gerichte: { teller: ["reis", "linsen"] },
        platten: 2,
        zielArt: "max",
      }),
      ["teller"],
      [[14, 9], [8, 15], [11, 11]],
      { reis: [8, 16], linsen: [8, 16] },
    ),
    available: toolbox("turnOn", "waitMinutes", "waitUntil", "serve", "durationOf", "math", "set", "if", "logic"),
    solution: py(
      'reiszeit = dauer("reis")',
      'linsenzeit = dauer("linsen")',
      "if reiszeit > linsenzeit:",
      '    starte("reis")',
      "    warte(reiszeit - linsenzeit)",
      '    starte("linsen")',
      "else:",
      '    starte("linsen")',
      "    warte(linsenzeit - reiszeit)",
      '    starte("reis")',
      'warte_auf("reis")',
      'warte_auf("linsen")',
      'serviere("teller")',
    ),
    hint: "Der langsamere Topf muss zuerst an.",
    tips: [
      "Der langsamere Topf muss zuerst an.",
      "Frage mit „wenn“ (if), welche Dauer größer ist, und schreibe beide Fälle.",
      "Ist der Reis länger, startest du ihn zuerst. Wie lange wartest du dann, und was gilt im Zweig „sonst“ (else)?",
    ],
    check: {
      prompt: "Du rechnest dauer(\"reis\") - dauer(\"linsen\"). Was passiert, wenn die Linsen länger brauchen?",
      answer: "Die Zahl ist negativ, so lange kann man nicht warten.",
      distractors: ["Nutrotto wartet trotzdem die richtige Zeit.", "Die Uhr läuft rückwärts."],
      explanation: "Dann muss man andersherum rechnen und die Linsen zuerst starten.",
      misconception: "Die Reihenfolge beim Abziehen ist egal",
    },
    requirements: { extraRounds: 3, authoredCases: true },
  },
  {
    id: "kueche-passt-noch",
    title: "Passt das noch?",
    subtitle: "Die Restzeit prüfen",
    description: `Der Braten muss genau dann raus, wenn er fertig ist, und „Restminuten von“ (restzeit) sagt, wie lange er noch braucht. Schmiere ein „brötchen“ nach dem anderen, solange noch eins ganz hineinpasst, und serviere dann den „teller“. ${TAGE}`,
    concept: "Prüfen, ob eine Arbeit noch in die Wartezeit passt",
    difficulty: 4,
    role: "challenge",
    setups: [14, 20, 12].map((b) => ({
      schritte: { braten: frisch(ofen(b), 0), schmieren: hand(3) },
      gerichte: { teller: ["braten"], "brötchen": ["schmieren"] },
      platten: 0,
      ofen: true,
      bestellung: [...Array<string>(Math.floor(b / 3)).fill("brötchen"), "teller"],
      ziel: b,
      zufall: { braten: [10, 24] as [number, number] },
    })),
    available: toolbox("turnOn", "cook", "waitUntil", "serve", "minutesLeft", "durationOf", "logic", "while"),
    solution: py(
      'starte("braten")',
      'while restzeit("braten") >= dauer("schmieren"):',
      '    mache("schmieren")',
      '    serviere("brötchen")',
      'warte_auf("braten")',
      'serviere("teller")',
    ),
    hint: "Vor jedem Brötchen nachsehen, ob die Zeit reicht.",
    tips: [
      "Vor jedem Brötchen musst du nachsehen, ob die Zeit reicht.",
      "Vergleiche restzeit(\"braten\") mit dauer(\"schmieren\") in einer Schleife mit „solange“ (while).",
      "Die Schleife läuft, „solange“ restzeit(\"braten\") >= … gilt. Womit vergleichst du, und was passiert nach der Schleife?",
    ],
    check: {
      prompt: "Der Braten braucht noch 2 Minuten, ein Brötchen dauert 3. Was macht Nutrotto?",
      answer: "{Er} wartet auf den Braten.",
      distractors: ["{Er} schmiert noch ein Brötchen.", "{Er} nimmt den Braten früher heraus."],
      explanation: "Das Brötchen würde erst nach dem Braten fertig, dann stünde der Braten.",
      misconception: "Eine angefangene Pause füllt man immer",
    },
    requirements: { types: ["while"], extraRounds: 3, authoredCases: true },
  },
  {
    id: "kueche-bleche",
    title: "Drei Bleche",
    subtitle: "Der Ofen ist der Engpass",
    description:
      "Drei Bleche Brötchen sind bestellt, es gibt aber nur einen Ofen. Mache den nächsten Teig, während ein Blech backt, und serviere jedes als „blech“. Nutze eine Wiederholung, höchstens 10 Blöcke, fertig bis Minute 42.",
    concept: "Ein Engpass-Gerät nie leer stehen lassen",
    difficulty: 4,
    role: "challenge",
    setups: [
      {
        schritte: { teig: hand(6), backen: ofen(12, "teig") },
        gerichte: { blech: ["backen"] },
        platten: 0,
        ofen: true,
        bestellung: ["blech", "blech", "blech"],
        ziel: 42,
      },
    ],
    available: toolbox("cook", "turnOn", "waitUntil", "serve", "repeat"),
    solution: py(
      'mache("teig")',
      "for _ in range(2):",
      '    starte("backen")',
      '    mache("teig")',
      '    warte_auf("backen")',
      '    serviere("blech")',
      'starte("backen")',
      'warte_auf("backen")',
      'serviere("blech")',
    ),
    hint: "Der Ofen soll nie leer warten.",
    tips: [
      "Der Ofen soll nie leer warten.",
      "Mache den nächsten Teig, während das Blech im Ofen ist.",
      "Vor der Wiederholung steht mache(\"teig\"). Was macht Nutrotto in jedem Durchlauf zwischen starte(\"backen\") und warte_auf(\"backen\")?",
    ],
    check: {
      prompt: "Warum wird es nicht schneller als 42 Minuten?",
      answer: "Erst 6 Minuten Teig, dann muss der eine Ofen dreimal 12 Minuten backen.",
      distractors: ["Weil Nutrotto während des Backens nichts tun kann.", "Weil nur drei Bleche bestellt sind."],
      explanation: "Vor dem ersten Blech gibt es nichts zu backen, danach ist der Ofen ohne Pause voll: 6 plus 36.",
      misconception: "Mehr Fleiß bei der Handarbeit macht alles schneller",
    },
    requirements: { types: ["repeat"], maxBlocks: 10 },
  },
];

// ------------------------------------------------------------------ Kapitel 3: Viele Bestellungen

const KURZ: Omit<KuecheSetup, "bestellung"> = {
  schritte: { "müsli": hand(2), brot: hand(3), obstteller: hand(5), omelett: hand(8) },
  gerichte: gleicheNamen("müsli", "brot", "obstteller", "omelett"),
  platten: 0,
  zielArt: "kurz",
};
const KURZ_LISTEN = [
  ["omelett", "müsli", "obstteller", "brot"],
  ["obstteller", "omelett", "brot", "müsli", "müsli"],
  ["omelett", "omelett", "müsli", "brot"],
];
const KURZ_ZUFALL = { aus: ["müsli", "brot", "obstteller", "omelett"], anzahl: [4, 6] as [number, number] };

const SORTIERT = py(
  "for m in range(1, 9):",
  "    for i in range(laenge_von(zettel)):",
  "        if dauer(zettel[i]) == m:",
  "            mache(zettel[i])",
  "            serviere(zettel[i])",
);
const TOAST_BASIS: Omit<KuecheSetup, "bestellung"> = {
  schritte: TOAST_SCHRITTE,
  gerichte: TOAST_GERICHTE,
  platten: 1,
  zielArt: "toast",
};
const LESEN = "zettel = naechste_eingabe()";
const zettelStart = py(TOAST_DEF, LESEN);
const LISTEN_BLOECKE = ["turnOn", "waitUntil", "cook", "serve", "define", "call", "read", "set", "lists", "item"];

const bestellungen: WorldTaskSpec[] = [
  {
    id: "kueche-funktion",
    title: "Ein Rezept, ein Name",
    subtitle: "Eigene Funktion",
    description:
      "Bestellt sind nacheinander „waffel“, „saft“ und wieder „waffel“. Eine Funktion ist ein Rezept mit Namen: Schreibe das Waffelrezept einmal als waffel() und führe es mit waffel() zweimal aus. Höchstens 10 Blöcke, fertig bis Minute 14.",
    concept: "Ein Rezept als eigene Funktion festhalten",
    difficulty: 3,
    setups: [
      {
        schritte: { teig: hand(2), backen: herd(3, "teig"), verzieren: hand(1, "backen"), pressen: hand(2) },
        gerichte: { waffel: ["verzieren"], saft: ["pressen"] },
        platten: 1,
        bestellung: ["waffel", "saft", "waffel"],
        reihenfolge: true,
        ziel: 14,
      },
    ],
    available: toolbox("cook", "turnOn", "waitUntil", "serve", "define", "call"),
    solution: py(
      "def waffel():",
      '    mache("teig")',
      '    starte("backen")',
      '    warte_auf("backen")',
      '    mache("verzieren")',
      '    serviere("waffel")',
      "waffel()",
      'mache("pressen")',
      'serviere("saft")',
      "waffel()",
    ),
    hint: "Welche Zeilen kommen zweimal vor?",
    tips: [
      "Welche fünf Zeilen kommen zweimal vor?",
      "Schreibe sie unter def waffel(): und rufe waffel() vor und nach dem Saft auf.",
      "Die Funktion beginnt mit def waffel(): und mache(\"teig\"). Welche vier Zeilen folgen, und wo rufst du sie auf?",
    ],
    check: {
      prompt: "Was passiert beim Schreiben von def waffel():, ohne sie aufzurufen?",
      answer: "Nichts, das Rezept ist nur gemerkt.",
      distractors: ["Eine Waffel wird gebacken.", "Zwei Waffeln werden gebacken."],
      explanation: "def merkt sich die Schritte nur. Ausgeführt werden sie erst beim Aufruf waffel().",
      misconception: "Eine Funktion läuft, sobald man sie schreibt",
    },
    requirements: { types: ["define"], maxBlocks: 10 },
  },
  {
    id: "kueche-parameter",
    title: "Ein Toast, viele Beläge",
    subtitle: "Funktion mit Platzhalter",
    description:
      "Vier Toasts sind bestellt: „käse“, „ei“, „tomate“ und noch ein „ei“, und Schritt und Gericht heißen hier gleich. Schreibe toast(belag), wobei belag ein Platzhalter ist, und nutze ihn bei mache und serviere. Höchstens 10 Blöcke, fertig bis Minute 21.",
    concept: "Funktion mit Parameter",
    difficulty: 3,
    setups: [
      {
        schritte: TOAST_SCHRITTE,
        gerichte: TOAST_GERICHTE,
        platten: 1,
        bestellung: ["käse", "ei", "tomate", "ei"],
        ziel: 21,
      },
    ],
    available: toolbox("cook", "turnOn", "waitUntil", "serve", "define", "call", "set"),
    solution: py(TOAST_DEF, 'toast("käse")', 'toast("ei")', 'toast("tomate")', 'toast("ei")'),
    hint: "Die vier Abläufe unterscheiden sich nur in einem Wort.",
    tips: [
      "Die vier Abläufe unterscheiden sich nur in einem Wort.",
      "Schreibe das Wort als Platzhalter belag und gib es beim Aufruf mit.",
      "Die Funktion beginnt mit def toast(belag): und starte(\"rösten\"). Wo setzt du belag ein?",
    ],
    check: {
      prompt: "Was steht in belag, während toast(\"ei\") läuft?",
      answer: "Der Text „ei“.",
      distractors: ["Immer „käse“, der erste Aufruf.", "Das Wort „belag“."],
      explanation: "Beim Aufruf bekommt der Platzhalter belag den Wert in den Klammern.",
      misconception: "Der Platzhalter hat immer denselben Wert",
    },
    requirements: { types: ["define"], parameter: true, maxBlocks: 10 },
  },
  {
    id: "kueche-liste",
    title: "Drei Bestellungen",
    subtitle: "Ein Eintrag der Liste",
    description: `Heute liegt ein Zettel da. Der Zettel ist eine Liste: zettel[0] ist die erste Bestellung, zettel[1] die zweite und so weiter. Mache alle drei Toasts. ${ZETTEL}`,
    concept: "Auf die Einträge einer Liste zugreifen",
    difficulty: 3,
    setups: zettelRunden(TOAST_BASIS, [["käse", "ei", "tomate"], ["ei", "ei", "käse"], ["tomate", "käse", "ei"]], {
      aus: BELAEGE,
      anzahl: [3, 3],
    }),
    available: toolbox(...LISTEN_BLOECKE),
    starter: zettelStart,
    solution: py(zettelStart, "toast(zettel[0])", "toast(zettel[1])", "toast(zettel[2])"),
    hint: "Die Zählung beginnt bei 0.",
    tips: [
      "Die Funktion toast steht schon da. Du musst ihr nur sagen, welchen Belag sie machen soll.",
      "Der erste Eintrag ist zettel[0]. Rufe toast damit auf.",
      "toast(zettel[0]) ist die erste. Wie heißen die anderen beiden?",
    ],
    check: {
      prompt: "Auf dem Zettel steht [\"ei\", \"käse\", \"tomate\"]. Was ist zettel[1]?",
      answer: "„käse“",
      distractors: ["„ei“", "„tomate“"],
      explanation: "Gezählt wird ab 0: zettel[0] ist „ei“, zettel[1] ist „käse“.",
      misconception: "Die Zählung beginnt bei 1",
    },
    requirements: { extraRounds: 3, authoredCases: true },
  },
  {
    id: "kueche-zettel",
    title: "Der Bestellzettel",
    subtitle: "Die ganze Liste",
    description: `Jetzt ist der Zettel jedes Mal anders lang, und „Länge von“ (laenge_von) sagt, wie viele Bestellungen darauf stehen. Mache jeden Toast, egal wie viele es sind, mit höchstens 12 Blöcken. ${ZETTEL}`,
    concept: "Eine Liste von Bestellungen abarbeiten",
    difficulty: 3,
    setups: zettelRunden(TOAST_BASIS, [["käse", "ei", "tomate"], ["ei", "ei", "käse", "tomate", "käse"], ["tomate", "käse", "käse", "ei"]], {
      aus: BELAEGE,
      anzahl: [3, 6],
    }),
    available: toolbox(...LISTEN_BLOECKE, "for", "length"),
    starter: zettelStart,
    solution: py(zettelStart, "for i in range(laenge_von(zettel)):", "    toast(zettel[i])"),
    hint: "Eine Schleife zählt i hoch.",
    tips: [
      "Du weißt nicht, wie viele Bestellungen es sind. Die Länge der Liste weiß es.",
      "Gehe mit „für i von 0 bis vor Länge von zettel“ (for i in range(laenge_von(zettel))) durch die Liste.",
      "Die Zählvariable i nimmt nacheinander alle Plätze der Liste an. Welchen Eintrag gibst du toast in jedem Durchlauf?",
    ],
    check: {
      prompt: "Der Zettel hat 4 Einträge. Welche Werte nimmt i an?",
      answer: "0, 1, 2, 3",
      distractors: ["1, 2, 3, 4", "0, 1, 2, 3, 4"],
      explanation: "range(4) zählt vier Zahlen ab 0, also 0 bis 3.",
      misconception: "range zählt bis einschließlich zur Länge",
    },
    requirements: { maxBlocks: 12, extraRounds: 3, authoredCases: true },
  },
  {
    id: "kueche-freie-platte",
    title: "Ist eine Platte frei?",
    subtitle: "Warten, bis Platz ist",
    description: `Auf dem Zettel stehen die Töpfe, aber es gibt nur zwei Platten, und „eine Platte ist frei“ (herd_frei) sagt, ob Platz ist. Stelle in der Reihenfolge des Zettels jeden Topf an, sobald Platz ist, und serviere danach alle. ${ZETTEL}`,
    concept: "Warten, bis ein Gerät frei wird",
    difficulty: 4,
    setups: zettelRunden(
      {
        schritte: { reis: herd(9), suppe: herd(6), ragout: herd(12) },
        gerichte: gleicheNamen("reis", "suppe", "ragout"),
        platten: 2,
        zielArt: "platten",
      },
      [
        ["reis", "ragout", "suppe", "suppe"],
        ["ragout", "suppe", "suppe", "reis", "reis"],
        ["suppe", "ragout", "reis", "suppe", "ragout", "suppe"],
      ],
      { aus: ["reis", "suppe", "ragout"], anzahl: [4, 6] },
    ),
    available: toolbox("turnOn", "waitUntil", "waitMinutes", "serve", "read", "set", "lists", "item", "for", "length", "hobFree", "while", "logic"),
    starter: LESEN,
    solution: py(
      LESEN,
      "for i in range(laenge_von(zettel)):",
      "    while not herd_frei():",
      "        warte(1)",
      "    starte(zettel[i])",
      "for i in range(laenge_von(zettel)):",
      "    warte_auf(zettel[i])",
      "    serviere(zettel[i])",
    ),
    hint: "Solange keine Platte frei ist, lässt du die Uhr laufen.",
    tips: [
      "Du weißt nicht, welche Platte zuerst fertig wird. Schau nach.",
      "Solange keine Platte frei ist, warte eine Minute. Dann starte den nächsten Topf.",
      "Vor jedem starte(zettel[i]) steht eine Schleife mit „solange“ (while) und herd_frei(). Was muss in ihr passieren, und wann servierst du?",
    ],
    check: {
      prompt: "Wozu steht warte(1) in der Schleife mit „solange“ (while)?",
      answer: "Damit die Uhr läuft, bis eine Platte frei wird.",
      distractors: ["Damit der Topf schneller kocht.", "Damit die Bestellung gelöscht wird."],
      explanation: "Ohne warte(1) vergeht keine Zeit und die Platte wird nie frei.",
      misconception: "Die Zeit vergeht auch, wenn das Programm nichts tut",
    },
    requirements: { types: ["while"], extraRounds: 3, authoredCases: true },
  },
  {
    id: "kueche-schlange",
    title: "Die Warteschlange",
    subtitle: "Hinten anstellen",
    description: `Der Zettel heißt hier schlange, und nach jedem „ei“ kommt ein „saft“ ganz hinten dazu, mit „hänge … an“ (schlange.append("saft")). Arbeite die Liste von vorn bis hinten ab; einen Saft machst du mit mache und serviere. ${ZETTEL}`,
    concept: "Neue Aufträge hinten anstellen und der Reihe nach abarbeiten",
    difficulty: 4,
    setups: zettelRunden(
      {
        schritte: { ...TOAST_SCHRITTE, saft: hand(1) },
        gerichte: gleicheNamen("käse", "ei", "tomate", "saft"),
        platten: 1,
        reihenfolge: true,
        schlange: true,
        nachschlag: { ei: "saft" },
        zielArt: "schlange",
      },
      [["ei", "käse", "tomate"], ["käse", "ei", "ei", "tomate"], ["ei", "tomate", "käse", "ei", "käse"]],
      { aus: BELAEGE, anzahl: [3, 5], mindestens: "ei" },
    ),
    available: toolbox(...LISTEN_BLOECKE, "length", "while", "math", "if", "logic", "append"),
    starter: py(TOAST_DEF, "schlange = naechste_eingabe()", "i = 0", "while i < laenge_von(schlange):", "    toast(schlange[i])", "    i = i + 1"),
    solution: py(
      TOAST_DEF,
      "schlange = naechste_eingabe()",
      "i = 0",
      "while i < laenge_von(schlange):",
      '    if schlange[i] == "saft":',
      '        mache("saft")',
      '        serviere("saft")',
      "    else:",
      "        toast(schlange[i])",
      '        if schlange[i] == "ei":',
      '            schlange.append("saft")',
      "    i = i + 1",
    ),
    hint: "Wer neu kommt, steht hinten.",
    tips: [
      "In der Schleife gibt es zwei Fälle: Saft oder Toast.",
      "Bei „ei“ hängst du nach dem Toast „saft“ an die Liste.",
      "In der Schleife fragt „wenn“, ob schlange[i] == \"saft\" ist. Was gehört in diesen Zweig, und was kommt im Zweig „sonst“ (else) bei „ei“ dazu?",
    ],
    check: {
      prompt: "Warum steht hier „solange“ (while) statt „für“ (for) mit fester Anzahl?",
      answer: "Die Schlange wird beim Abarbeiten länger.",
      distractors: ["„solange“ ist schneller als „für“.", "Listen gehen nur mit „solange“."],
      explanation: "„solange“ (while) prüft die Länge vor jedem Durchlauf neu, auch wenn gerade etwas angehängt wurde.",
      misconception: "Die Länge der Liste steht beim Start fest",
    },
    requirements: { types: ["append"], extraRounds: 3, authoredCases: true },
  },
  {
    id: "kueche-kurz",
    title: "Die Kurzen zuerst",
    subtitle: "Die Reihenfolge wählen",
    description: `Alle haben gleichzeitig bestellt. Koche und serviere so, dass die Gäste im Durchschnitt möglichst kurz warten, also die kurzen Gerichte zuerst. ${ZETTEL}`,
    concept: "Die Reihenfolge so wählen, dass weniger gewartet wird",
    difficulty: 4,
    setups: zettelRunden(KURZ, KURZ_LISTEN, KURZ_ZUFALL),
    available: toolbox("cook", "serve", "read", "set", "lists", "item", "for", "length", "durationOf", "if", "logic"),
    starter: LESEN,
    solution: py(LESEN, SORTIERT),
    hint: "Erst alle kurzen Gerichte, dann die längeren.",
    tips: [
      "Erst alle Gerichte mit kleiner Dauer, dann die längeren.",
      "Du kannst auch nach Namen gehen: den Zettel erst für „müsli“ durchgehen, dann „brot“, „obstteller“, „omelett“.",
      "Außen zählt m von 1 bis 8, innen gehst du den Zettel durch. Wann darf zettel[i] in diesem Durchgang gekocht werden?",
    ],
    check: {
      prompt: "Zwei Gäste, Gerichte mit 8 und 2 Minuten. Welches kochst du zuerst, damit sie kürzer warten?",
      answer: "Das mit 2 Minuten: Sie warten 2 und 10.",
      distractors: ["Das mit 8 Minuten: Es wurde zuerst bestellt.", "Egal, die letzte Minute ist gleich."],
      explanation: "Zuerst 8, dann 2 bedeutet 8 und 10 Minuten. Zuerst 2 bedeutet 2 und 10 Minuten.",
      misconception: "Die Reihenfolge ändert nichts an den Wartezeiten",
    },
    requirements: { extraRounds: 3, authoredCases: true },
  },
  {
    id: "kueche-mittel",
    title: "Wie viel bringt das?",
    subtitle: "Zwei Durchschnitte",
    description: `Die Wartezeit eines Gastes ist die Minute, in der sein Essen kommt. Gib mit „gib … aus“ (ausgeben) nur zwei Zahlen aus, erst die durchschnittliche Wartezeit in der Zettelreihenfolge und dann die mit den Kurzen zuerst, und ergänze dafür das Aufsummieren. ${ZETTEL}`,
    concept: "Mittlere Wartezeit berechnen und Reihenfolgen vergleichen",
    difficulty: 5,
    setups: zettelRunden({ ...KURZ, ausgaben: "beide" }, KURZ_LISTEN, KURZ_ZUFALL),
    available: toolbox("cook", "serve", "read", "lists", "item", "for", "length", "durationOf", "if", "logic", "set", "math", "write", "clockMinute"),
    starter: py(
      LESEN,
      "zeit = 0",
      "summe = 0",
      "for i in range(laenge_von(zettel)):",
      "    zeit = zeit + dauer(zettel[i])",
      "summe = 0",
      SORTIERT,
    ),
    solution: py(
      LESEN,
      "zeit = 0",
      "summe = 0",
      "for i in range(laenge_von(zettel)):",
      "    zeit = zeit + dauer(zettel[i])",
      "    summe = summe + zeit",
      "ausgeben(summe / laenge_von(zettel))",
      "summe = 0",
      SORTIERT,
      "            summe = summe + uhr()",
      "ausgeben(summe / laenge_von(zettel))",
    ),
    hint: "Jeder Gast wartet auch auf alle, die vor ihm dran sind.",
    tips: [
      "Jeder Gast wartet auch auf alle, die vor ihm gekocht werden.",
      "In zeit zählen die Minuten hoch. Addiere nach jedem Gericht zeit zur summe und teile am Ende durch die Anzahl.",
      "Die erste Schleife braucht summe = summe + zeit und danach eine Ausgabe. Was addierst du in der zweiten nach serviere?",
    ],
    check: {
      prompt: "Zwei Gerichte mit 8 und 2 Minuten in dieser Reihenfolge. Wie groß ist die durchschnittliche Wartezeit?",
      answer: "9 Minuten, denn (8 + 10) / 2.",
      distractors: ["5 Minuten, denn (8 + 2) / 2.", "10 Minuten, denn so lange dauert alles."],
      explanation: "Der zweite Gast wartet auch auf das erste Gericht, also 10 Minuten.",
      misconception: "Die Wartezeit ist die Kochdauer des eigenen Gerichts",
    },
    requirements: { types: ["write"], extraRounds: 3, authoredCases: true },
  },
  {
    id: "kueche-extra",
    title: "Nicht alles ist Toast",
    subtitle: "Je Bestellung entscheiden",
    description: `Auf dem Zettel steht jetzt auch „salat“. Er wird nur von Hand gemacht, ohne Rösten: Entscheide bei jeder Bestellung, was zu tun ist. ${ZETTEL}`,
    concept: "Je Bestellung mit einer Bedingung entscheiden",
    difficulty: 4,
    role: "challenge",
    setups: zettelRunden(
      { ...TOAST_BASIS, schritte: { ...TOAST_SCHRITTE, salat: hand(4) }, gerichte: { ...TOAST_GERICHTE, salat: ["salat"] } },
      [["käse", "salat", "ei"], ["salat", "salat", "käse", "ei", "salat"], ["ei", "käse", "salat", "käse"]],
      { aus: ["käse", "ei", "salat"], anzahl: [3, 6], mindestens: "salat" },
    ),
    available: toolbox(...LISTEN_BLOECKE, "for", "length", "if", "logic"),
    starter: zettelStart,
    solution: py(
      zettelStart,
      "for i in range(laenge_von(zettel)):",
      '    if zettel[i] == "salat":',
      '        mache("salat")',
      '        serviere("salat")',
      "    else:",
      "        toast(zettel[i])",
    ),
    hint: "Zwei Sorten Bestellungen, zwei Wege.",
    tips: [
      "Zwei Sorten Bestellungen, zwei Wege.",
      "Frage mit „wenn“ (if), ob der Eintrag \"salat\" ist, und schreibe den Toast in den Zweig „sonst“ (else).",
      "Die Frage lautet zettel[i] == \"salat\". Was steht im Zweig „dann“, und was im Zweig „sonst“?",
    ],
    check: {
      prompt: "zettel[i] ist „ei“. Welcher Zweig läuft?",
      answer: "Der Zweig „sonst“ (else) mit toast(…).",
      distractors: ["Der Zweig „dann“ mit dem Salat.", "Beide Zweige."],
      explanation: "Die Bedingung ist falsch, also läuft nur der Zweig „sonst“ (else).",
      misconception: "Bei „wenn“ und „sonst“ laufen beide Zweige",
    },
    requirements: { types: ["if"], extraRounds: 3, authoredCases: true },
  },
  {
    id: "kueche-schluss",
    title: "Bis zum Feierabend",
    subtitle: "Lesen bis zum Stoppwort",
    description: `Die Bestellungen kommen jetzt einzeln: „nächste Eingabe“ (naechste_eingabe) liefert jeweils eine, und das Wort „schluss“ heißt Feierabend. Mache bis dahin zu jeder Bestellung den Toast. ${ZETTEL}`,
    concept: "Aufträge einzeln lesen, bis ein Stoppzeichen kommt",
    difficulty: 4,
    role: "challenge",
    setups: zettelRunden(TOAST_BASIS, [["käse", "ei"], ["tomate", "tomate", "ei", "käse"], ["ei", "käse", "tomate"]], {
      aus: BELAEGE,
      anzahl: [2, 6],
      schluss: true,
    }),
    available: toolbox("turnOn", "waitUntil", "cook", "serve", "define", "call", "read", "while", "set", "logic"),
    starter: TOAST_DEF,
    solution: py(
      TOAST_DEF,
      "bestellung = naechste_eingabe()",
      'while bestellung != "schluss":',
      "    toast(bestellung)",
      "    bestellung = naechste_eingabe()",
    ),
    hint: "Lies eine Bestellung, bevor du prüfst.",
    tips: [
      "Lies eine Bestellung, bevor du prüfst.",
      "Solange sie nicht „schluss“ ist: Toast machen, nächste lesen.",
      "Vor der Schleife steht bestellung = naechste_eingabe(). Wie lautet die Bedingung, und welche zwei Zeilen kommen hinein?",
    ],
    check: {
      prompt: "Warum wird in der Schleife noch einmal naechste_eingabe() aufgerufen?",
      answer: "Sonst bleibt die erste Bestellung stehen und die Schleife endet nie.",
      distractors: ["Damit zwei Toasts gleichzeitig rösten.", "Damit die erste Bestellung gelöscht wird."],
      explanation: "Nur eine neue Bestellung kann das Wort „schluss“ sein.",
      misconception: "naechste_eingabe() aktualisiert sich von selbst",
    },
    requirements: { types: ["while"], extraRounds: 3, authoredCases: true },
  },
];

// Innerhalb der Welt werden Blöcke nie weniger.
const bisher = new Set<string>();
for (const spec of [...rezept, ...parallel, ...bestellungen]) {
  for (const block of spec.available) bisher.add(block);
  spec.available = [...bisher];
}

const kapitel = (id: string, specs: WorldTaskSpec[]): Task[] => worldTasks("kueche", id, specs);

export const kuecheTasks: Task[] = [
  ...kapitel("welt-kueche", rezept),
  ...kapitel("welt-kueche-parallel", parallel),
  ...kapitel("welt-kueche-bestellungen", bestellungen),
];
for (const task of kuecheTasks)
  if (task.cases!.some((c) => (c.universeSetup as KuecheSetup).zufall)) task.variableWorld = true;
