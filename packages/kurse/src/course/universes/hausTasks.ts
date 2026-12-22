import type { Task } from "../engine.ts";
import type {
  Aktoren,
  HausRegel,
  HausSetup,
  HausZufall,
  Messwerte,
} from "./haus.ts";
import { worldTasks } from "./worldTasks.ts";

/**
 * Level der Welt „Smarthaus“ (alle Kapitel der Welt, in Kursreihenfolge).
 *
 * Kapitel 1 (Eingabe, Verarbeitung, Ausgabe): einzelne Takte mit festen Werten, jeder Fall ist eine geschriebene Runde.
 * Kapitel 2 (Regeln mit Schwellenwerten): die Steuerschleife über einen ganzen Tag; jede Runde hat einen neuen,
 * zufälligen Verlauf der Messwerte, dazu die geschriebenen Randfälle.
 * Kapitel 3 (Messen, zählen, merken): Variablen über die Takte hinweg, ebenfalls mit Zufallsverläufen.
 */

const py = (...zeilen: string[]) => zeilen.join("\n") + "\n";

/** [Temperatur, Helligkeit, Merkmale]; Merkmale: b Bewegung, t Tür offen, r Regen. */
type Zeile = [temp: number, hell: number, flags?: string];
const messung = (stunde: number, [temp, hell, flags = ""]: Zeile): Messwerte => ({
  stunde,
  temp,
  hell,
  bewegung: flags.includes("b"),
  tuer: flags.includes("t"),
  regen: flags.includes("r"),
});
/** Ein Tag: Takt für Takt eine Zeile, die Uhrzeit zählt ab `start` hoch. */
const tag = (start: number, zeilen: Zeile[]) => zeilen.map((zeile, i) => messung(start + i, zeile));
/** Ein einzelner Takt um 12 Uhr (Kapitel 1). */
const ein = (regel: HausRegel, zeile: Zeile, anfang?: Partial<Aktoren>): HausSetup => ({
  regel,
  takte: [messung(12, zeile)],
  ...(anfang ? { anfang } : {}),
});
/** Eine Runde mit geschriebenen Takten und dem Zufallsverlauf für die weiteren Runden. */
const runde = (
  regel: HausRegel,
  takte: Messwerte[],
  zufall: HausZufall,
  anfang?: Partial<Aktoren>,
): HausSetup => ({ regel, takte, zufall, ...(anfang ? { anfang } : {}) });

/** Die Heizung wirkt auf den nächsten Messwert (siehe `HausSetup.wirkung`). */
const geregelt = (setup: HausSetup): HausSetup => ({ ...setup, wirkung: { heizung: 2 } });

const ZUFALL_TAG: HausZufall = { takte: [6, 9], temp: [10, 28] };
const ZUFALL_KALT: HausZufall = { takte: [6, 9], temp: [4, 22] };
const ZUFALL_NACHT: HausZufall = { takte: [10, 12], temp: [12, 24], start: [0, 12] };

// ------------------------------------------------------------------ Kapitel 1

const eingabeVerarbeitungAusgabe = worldTasks("haus", "welt-haus", [
  {
    id: "haus-lampe-an",
    title: "Licht an",
    subtitle: "Ein Aktor schaltet",
    description:
      "Ein Smarthaus hat Sensoren, die messen (Eingabe), und Aktoren, die etwas tun (Ausgabe). Die Lampe ist ein Aktor: Schalte sie mit lampe_an() ein.",
    concept: "Aktor: ein Befehl schaltet etwas im Haus",
    difficulty: 1,
    setups: [ein({ art: "fest", fest: { lampe: true } }, [18, 50])],
    available: ["lampOn"],
    solution: py("lampe_an()"),
    hint: "Ein einziger Befehl genügt. Die Lampe ist ein Aktor.",
    tips: [
      "Suche im Vorrat den Befehl, der die Lampe betrifft.",
      "Du brauchst keine Bedingung und keine Zahl, nur einen Befehl an die Lampe.",
      "Der Befehl beginnt mit lampe_ und endet mit leeren Klammern. Welches Wort passt zum Einschalten?",
    ],
    check: {
      prompt: "Welcher Teil des Hauses ist ein Aktor?",
      answer: "Die Lampe, denn sie führt einen Befehl aus.",
      distractors: [
        "Der Bewegungsmelder, denn er merkt, wenn jemand kommt.",
        "Das Thermometer, denn es zeigt eine Zahl an.",
      ],
      explanation:
        "Ein Aktor tut etwas im Haus: Er schaltet, öffnet oder zeigt an. Ein Sensor dagegen misst nur und liefert dem Programm einen Wert.",
      misconception: "Alles, was man im Haus sehen kann, ist ein Aktor",
    },
    requirements: { maxBlocks: 1, authoredCases: true },
  },
  {
    id: "haus-lampe-fenster",
    title: "Zwei Aktoren",
    subtitle: "Mehrere Befehle nacheinander",
    description:
      "Jeder Aktor hat seinen eigenen Befehl. Schalte die Lampe an und öffne das Fenster mit fenster_auf(), die Reihenfolge ist egal.",
    concept: "Befehlsfolge: mehrere Aktoren schalten",
    difficulty: 1,
    setups: [ein({ art: "fest", fest: { lampe: true, fenster: true } }, [22, 60])],
    available: ["lampOn", "windowOpen"],
    solution: py("lampe_an()", "fenster_auf()"),
    hint: "Ein Befehl pro Aktor, einer nach dem anderen.",
    tips: [
      "Du brauchst für jeden Aktor einen Befehl.",
      "Den Befehl für die Lampe kennst du schon, der für das Fenster steht im Text.",
      "Schreibe zwei Zeilen untereinander. Welcher Befehl fehlt neben fenster_auf()?",
    ],
    check: {
      prompt: "Das Fenster wird geöffnet. Ist das Eingabe oder Ausgabe?",
      answer: "Ausgabe, denn das Haus tut etwas.",
      distractors: [
        "Eingabe, denn ein Mensch wollte es so.",
        "Verarbeitung, denn das Fenster bewegt sich.",
      ],
      explanation:
        "Alles, was das Haus für die Menschen tut, ist Ausgabe. Eingabe ist dagegen, was die Sensoren dem Programm melden.",
      misconception: "Ausgabe ist nur Text auf einem Bildschirm",
    },
    requirements: { maxBlocks: 2, authoredCases: true },
  },
  {
    id: "haus-anzeige-temperatur",
    title: "Messwert anzeigen",
    subtitle: "Vom Sensor zum Aktor",
    description:
      "Der Sensor temperatur() liefert die Temperatur in Grad Celsius, die Anzeige im Flur zeigt mit zeige(zahl) eine Zahl. Zeige die gemessene Temperatur an, egal wie warm es gerade ist.",
    concept: "Eingabe (Sensor) direkt an die Ausgabe (Aktor) weitergeben",
    difficulty: 1,
    setups: [
      ein({ art: "anzeige-temp" }, [17, 60]),
      ein({ art: "anzeige-temp" }, [23, 60]),
      ein({ art: "anzeige-temp" }, [8, 40]),
    ],
    caseNames: ["17 Grad", "23 Grad", "Kühl: 8 Grad"],
    available: ["showValue", "temperature"],
    solution: py("zeige(temperatur())"),
    hint: "Der Messwert von temperatur() gehört in die Klammern von zeige().",
    tips: [
      "Die Zahl ist nicht immer gleich. Schreibe sie darum nicht selbst hin.",
      "Frage den Sensor und gib sein Ergebnis an die Anzeige weiter.",
      "Das Gerüst ist zeige(…). Was gehört in die Klammern, damit dort immer der aktuelle Messwert steht?",
    ],
    check: {
      prompt:
        "Das Thermometer misst, das Programm gibt den Wert weiter, die Anzeige zeigt ihn. Was ist dabei die Eingabe?",
      answer: "Der Messwert des Thermometers.",
      distractors: ["Die Zahl, die auf der Anzeige steht.", "Der Befehl zeige()."],
      explanation:
        "Eingabe, Verarbeitung, Ausgabe: Der Sensor liefert die Eingabe, das Programm verarbeitet sie, der Aktor gibt das Ergebnis aus. Die Zahl auf der Anzeige ist schon die Ausgabe.",
      misconception: "Eingabe ist alles, was auf einem Bildschirm steht",
    },
    requirements: { authoredCases: true },
  },
  {
    id: "haus-fahrenheit",
    title: "Umrechnen",
    subtitle: "Die Verarbeitung dazwischen",
    description:
      "Ein Gast aus den USA möchte die Temperatur in Fahrenheit sehen. Nimm die Temperatur in Grad Celsius mal 9, teile durch 5, addiere 32 und zeige das Ergebnis an.",
    concept: "Verarbeitung: den Messwert berechnen, bevor er ausgegeben wird",
    difficulty: 2,
    setups: [
      ein({ art: "anzeige-fahrenheit" }, [0, 60]),
      ein({ art: "anzeige-fahrenheit" }, [20, 60]),
      ein({ art: "anzeige-fahrenheit" }, [25, 60]),
    ],
    caseNames: ["0 Grad", "20 Grad", "25 Grad"],
    available: ["showValue", "temperature", "math"],
    solution: py("zeige(temperatur() * 9 / 5 + 32)"),
    hint: "Rechne direkt in den Klammern von zeige(): erst mal 9, dann durch 5, dann plus 32.",
    tips: [
      "Der Messwert wird nicht einfach durchgereicht, sondern erst berechnet.",
      "Die Rechnung steht als Ausdruck in den Klammern von zeige().",
      "Baue in zeige() eine Rechnung aus drei Schritten, die mit dem Sensor beginnt. Welches Rechenzeichen gehört an welche Stelle?",
    ],
    check: {
      prompt: "Wo findet in diesem Haus die Verarbeitung statt?",
      answer: "In der Rechnung, die aus dem Messwert die neue Zahl macht.",
      distractors: [
        "Im Thermometer, das die Temperatur misst.",
        "In der Anzeige, die die Zahl zeigt.",
      ],
      explanation:
        "Der Sensor misst nur, der Aktor gibt nur aus. Die Verarbeitung leistet das Programm dazwischen: Es rechnet, vergleicht oder entscheidet.",
      misconception: "Der Sensor verarbeitet den Messwert schon",
    },
    requirements: { types: ["math"], authoredCases: true },
  },
  {
    id: "haus-heizung-kalt",
    title: "Heizung bei Kälte",
    subtitle: "Vergleichen mit einem Schwellenwert",
    description:
      "Dein Programm kann einen Messwert mit einem Schwellenwert vergleichen. Schalte die Heizung ein, wenn es unter 19 Grad sind, sonst bleibt sie aus.",
    concept: "Verarbeitung: Messwert mit Schwellenwert vergleichen (wenn)",
    difficulty: 2,
    setups: [
      ein({ art: "heizung-kalt", s1: 19 }, [14, 60]),
      ein({ art: "heizung-kalt", s1: 19 }, [25, 60]),
      ein({ art: "heizung-kalt", s1: 19 }, [19, 60]),
      ein({ art: "heizung-kalt", s1: 19 }, [18, 60]),
    ],
    caseNames: ["14 Grad: kalt", "25 Grad: warm", "Genau 19 Grad", "18 Grad: knapp kalt"],
    available: ["heaterOn", "heaterOff", "temperature", "if", "logic"],
    distractors: ["heaterOff"],
    solution: py("if temperatur() < 19:", "    heizung_an()"),
    hint: "Die Heizung geht nur an, wenn der Messwert kleiner als 19 ist.",
    tips: [
      "Ohne Bedingung ginge die Heizung auch an einem warmen Tag an.",
      "Vergleiche temperatur() mit der Schwelle aus dem Auftrag und schalte nur im passenden Fall ein.",
      "Das Gerüst ist „wenn temperatur() … 19“ mit dem Heizungsbefehl darin. Welches Vergleichszeichen passt, wenn genau 19 Grad nicht als kalt zählen?",
    ],
    check: {
      prompt: "Die Regel heißt: Heizung an bei unter 19 Grad. Es sind genau 19 Grad. Geht die Heizung an?",
      answer: "Nein, denn 19 ist nicht kleiner als 19.",
      distractors: ["Ja, denn 19 ist die Schwelle.", "Ja, denn 19 Grad sind noch kühl."],
      explanation:
        "Bei „kleiner als“ gehört der Schwellenwert selbst nicht dazu. Wer den Randfall anders haben will, muss „kleiner oder gleich“ schreiben.",
      misconception: "Am Schwellenwert wird immer geschaltet",
    },
    requirements: { types: ["if"], authoredCases: true },
  },
  {
    id: "haus-licht-wenn-sonst",
    title: "Licht an oder aus",
    subtitle: "Wenn und sonst",
    description:
      "Du weißt nicht, ob die Lampe schon an ist. Sorge dafür, dass sie bei einer Helligkeit unter 30 an ist und sonst aus.",
    concept: "Verarbeitung: Entscheidung mit zwei Fällen (wenn, sonst)",
    difficulty: 2,
    setups: [
      ein({ art: "licht-dunkel", s1: 30 }, [20, 10], { lampe: true }),
      ein({ art: "licht-dunkel", s1: 30 }, [20, 80], { lampe: true }),
      ein({ art: "licht-dunkel", s1: 30 }, [20, 10]),
      ein({ art: "licht-dunkel", s1: 30 }, [20, 50]),
      ein({ art: "licht-dunkel", s1: 30 }, [20, 30], { lampe: true }),
      ein({ art: "licht-dunkel", s1: 30 }, [20, 29]),
    ],
    caseNames: [
      "Dunkel, Lampe schon an",
      "Hell, Lampe an",
      "Dunkel, Lampe aus",
      "Hell, Lampe aus",
      "Helligkeit genau 30, Lampe an",
      "Helligkeit 29, Lampe aus",
    ],
    available: ["lampOn", "lampOff", "brightness", "if", "logic"],
    starter: py("if helligkeit() < 30:", "    lampe_an()"),
    solution: py("if helligkeit() < 30:", "    lampe_an()", "else:", "    lampe_aus()"),
    hint: "Ergänze zu der Bedingung einen zweiten Fall, der die Lampe ausschaltet.",
    tips: [
      "Was passiert, wenn die Lampe an ist und es hell wird?",
      "Eine Lampe, die schon an ist, geht nicht von selbst aus. Du musst sie ausschalten.",
      "Behalte die Bedingung aus dem Start und hänge „sonst“ an. Welcher Befehl gehört in diesen zweiten Fall?",
    ],
    check: {
      prompt: "Warum reicht „wenn dunkel, dann lampe_an()“ allein nicht aus?",
      answer: "Eine Lampe, die schon an ist, ginge bei Helligkeit nie wieder aus.",
      distractors: [
        "Die Lampe wüsste sonst nicht, wie hell es ist.",
        "Ohne „sonst“ meldet der Lichtsensor keinen Wert.",
      ],
      explanation:
        "Aktoren behalten ihren Zustand. Wer einen Zustand ändern will, muss es ausdrücklich befehlen. Darum gehört zu „wenn dunkel, an“ ein „sonst aus“.",
      misconception: "Aktoren schalten sich von selbst zurück",
    },
    requirements: { types: ["if"], authoredCases: true },
  },
  {
    id: "haus-fenster-regen",
    title: "Fenster bei Regen",
    subtitle: "Ein Sensor, der wahr oder falsch meldet",
    description:
      "Das Fenster steht offen, und der Regensensor meldet mit regen() wahr oder falsch. Schließe das Fenster, wenn es regnet. Ist es trocken, bleibt es offen.",
    concept: "Wahrheitswert eines Sensors als Bedingung",
    difficulty: 2,
    setups: [
      ein({ art: "fenster-regen" }, [15, 60, "r"], { fenster: true }),
      ein({ art: "fenster-regen" }, [15, 60], { fenster: true }),
    ],
    caseNames: ["Es regnet", "Es ist trocken"],
    available: ["windowClose", "raining", "if"],
    solution: py("if regen():", "    fenster_zu()"),
    hint: "regen() ist selbst schon wahr oder falsch, du brauchst keinen Vergleich.",
    tips: [
      "Das Fenster bleibt bei Trockenheit, wie es ist.",
      "Du brauchst nur einen Fall, nämlich den mit Regen.",
      "Das Gerüst ist „wenn …“ mit einem Befehl darin. Was steht hinter „wenn“, und welcher Fensterbefehl gehört hinein?",
    ],
    check: {
      prompt: "regen() liefert wahr oder falsch. Was heißt das für die Bedingung?",
      answer: "Man kann regen() direkt hinter „wenn“ schreiben, es ist schon ein Wahrheitswert.",
      distractors: [
        "Man muss erst regen() == 1 schreiben, sonst versteht Python es nicht.",
        "Man muss regen() mit einer Schwelle vergleichen, wie bei der Temperatur.",
      ],
      explanation:
        "Manche Sensoren liefern Zahlen, die man mit einer Schwelle vergleicht. Andere melden nur ja oder nein. Dann steht der Sensor allein hinter „wenn“.",
      misconception: "Jeder Sensorwert muss mit einer Zahl verglichen werden",
    },
    requirements: { types: ["if"], authoredCases: true },
  },
  {
    id: "haus-anzeige-wetter",
    title: "Wetter in einem Wort",
    subtitle: "Text an die Anzeige",
    description:
      "Die Anzeige im Flur soll das Wetter in einem Wort zeigen, bei Regen „Regen“, sonst „trocken“. Einen Text zeigst du mit zeige_text(\"...\").",
    concept: "Ausgabe eines Textes je nach Eingabe",
    difficulty: 2,
    setups: [
      ein({ art: "anzeige-regen" }, [15, 60, "r"]),
      ein({ art: "anzeige-regen" }, [15, 60]),
    ],
    caseNames: ["Es regnet", "Es ist trocken"],
    available: ["displayText", "raining", "if"],
    solution: py("if regen():", "    zeige_text(\"Regen\")", "else:", "    zeige_text(\"trocken\")"),
    hint: "Beide Fälle zeigen etwas an, nur der Text ist verschieden.",
    tips: [
      "Es gibt zwei Möglichkeiten, und in beiden muss die Anzeige etwas zeigen.",
      "Der erste Fall ist Regen, der zweite alles andere, also „sonst“.",
      "Baue „wenn“ und „sonst“ mit je einem zeige_text(). Was steht in der Bedingung, und welches Wort gehört in welchen Zweig?",
    ],
    check: {
      prompt: "Wie viele Sensoren und wie viele Aktoren benutzt dieses Programm?",
      answer: "Einen Sensor (Regensensor) und einen Aktor (Anzeige).",
      distractors: [
        "Zwei Sensoren, denn es gibt die Fälle Regen und trocken.",
        "Keinen Sensor, denn die Wörter schreibt das Programm selbst.",
      ],
      explanation:
        "Die zwei Fälle gehören zur Verarbeitung. Gemessen wird nur einmal, mit dem Regensensor, und ausgegeben wird nur an einer Stelle, auf der Anzeige.",
      misconception: "Jeder Fall einer Entscheidung braucht einen eigenen Sensor",
    },
    requirements: { types: ["if"], authoredCases: true },
  },
  {
    id: "haus-licht-und-heizung",
    title: "Licht und Heizung",
    subtitle: "Zwei Regeln nebeneinander",
    description:
      "Die Lampe soll bei Dunkelheit an sein (Helligkeit unter 30), die Heizung bei Kälte (unter 19 Grad). Schreibe für jede Regel eine eigene Bedingung, denn sie hängen nicht voneinander ab.",
    concept: "Zwei unabhängige Regeln: zwei Sensoren, zwei Aktoren",
    difficulty: 3,
    role: "transfer",
    setups: [
      ein({ art: "kombi-licht-heizung", s1: 30, s2: 19 }, [15, 10]),
      ein({ art: "kombi-licht-heizung", s1: 30, s2: 19 }, [15, 80]),
      ein({ art: "kombi-licht-heizung", s1: 30, s2: 19 }, [24, 10]),
      ein({ art: "kombi-licht-heizung", s1: 30, s2: 19 }, [24, 80]),
      ein({ art: "kombi-licht-heizung", s1: 30, s2: 19 }, [18, 29]),
      ein({ art: "kombi-licht-heizung", s1: 30, s2: 19 }, [19, 30]),
    ],
    caseNames: ["Dunkel und kalt", "Hell und kalt", "Dunkel und warm", "Hell und warm", "18 Grad, Helligkeit 29", "19 Grad, Helligkeit 30"],
    available: ["lampOn", "heaterOn", "heaterOff", "brightness", "temperature", "if", "logic"],
    solution: py(
      "if helligkeit() < 30:",
      "    lampe_an()",
      "if temperatur() < 19:",
      "    heizung_an()",
    ),
    hint: "Zwei Bedingungen hintereinander, jede mit ihrem Sensor und ihrem Aktor.",
    tips: [
      "Prüfe die beiden Regeln getrennt. Keine soll die andere verhindern.",
      "Eine Bedingung für das Licht, eine für die Heizung, nacheinander.",
      "Die beiden Bedingungen stehen untereinander, nicht ineinander. Welcher Sensor und welche Schwelle gehören jeweils dazu?",
    ],
    check: {
      prompt: "Wie viele Sensoren und Aktoren sind an diesen beiden Regeln beteiligt?",
      answer: "Zwei Sensoren (Lichtsensor, Thermometer) und zwei Aktoren (Lampe, Heizung).",
      distractors: [
        "Ein Sensor und zwei Aktoren, denn es gibt nur ein Programm.",
        "Zwei Sensoren und ein Aktor, denn es wird nur einmal geschaltet.",
      ],
      explanation:
        "Jede Regel hat ihre eigene Kette aus Eingabe, Verarbeitung und Ausgabe. Zwei Regeln sind zwei Ketten in einem Programm.",
      misconception: "Ein Programm hat immer genau eine Eingabe und eine Ausgabe",
    },
    requirements: { types: ["if"], authoredCases: true },
  },
  {
    id: "haus-wetter-ampel",
    title: "Kalt, warm, heiß",
    subtitle: "Mehrere Stufen mit verschachteltem sonst",
    description:
      "Die Anzeige soll unter 15 Grad „kalt“ zeigen, ab 25 Grad „heiß“ und dazwischen „warm“. Dafür darf im Zweig „sonst“ eine weitere Entscheidung stehen.",
    concept: "Mehrere Stufen: eine Entscheidung im Zweig sonst",
    difficulty: 3,
    role: "challenge",
    setups: [
      ein({ art: "ampel-temp", s1: 15, s2: 25 }, [8, 50]),
      ein({ art: "ampel-temp", s1: 15, s2: 25 }, [15, 50]),
      ein({ art: "ampel-temp", s1: 15, s2: 25 }, [21, 50]),
      ein({ art: "ampel-temp", s1: 15, s2: 25 }, [24, 50]),
      ein({ art: "ampel-temp", s1: 15, s2: 25 }, [25, 50]),
      ein({ art: "ampel-temp", s1: 15, s2: 25 }, [31, 50]),
      ein({ art: "ampel-temp", s1: 15, s2: 25 }, [14, 50]),
    ],
    caseNames: ["8 Grad", "Genau 15 Grad", "21 Grad", "24 Grad", "Genau 25 Grad", "31 Grad", "14 Grad"],
    available: ["displayText", "temperature", "if", "logic"],
    solution: py(
      "if temperatur() < 15:",
      "    zeige_text(\"kalt\")",
      "else:",
      "    if temperatur() < 25:",
      "        zeige_text(\"warm\")",
      "    else:",
      "        zeige_text(\"heiß\")",
    ),
    hint: "Prüfe von der kältesten Stufe nach oben. Die nächste Stufe steht im Zweig sonst der vorherigen.",
    tips: [
      "Es gibt drei Fälle, also reicht eine einzige Entscheidung nicht.",
      "Prüfe zuerst die kälteste Stufe. Im Zweig „sonst“ folgt eine zweite Entscheidung für die anderen beiden.",
      "Außen steht „wenn temperatur() … 15“, im „sonst“ ein zweites „wenn“ mit „sonst“. Welche Vergleiche passen, wenn 15 schon warm und 25 schon heiß ist?",
    ],
    check: {
      prompt: "Warum reicht für die Stufe warm die Bedingung temperatur() < 25, ohne „mindestens 15“?",
      answer: "Weil der Zweig „sonst“ nur erreicht wird, wenn die erste Bedingung schon falsch war.",
      distractors: [
        "Weil warm immer die Stufe ist, die man zuerst prüft.",
        "Weil Python von selbst merkt, dass 15 und 25 zusammengehören.",
      ],
      explanation:
        "Die innere Entscheidung steht im Zweig „sonst“. Dort ist die erste Bedingung bereits falsch, hier gilt also schon temperatur() >= 15.",
      misconception: "Jede Bedingung in einer Kette muss alles allein beschreiben",
    },
    requirements: { types: ["if"], authoredCases: true },
  },
]);

// ------------------------------------------------------------------ Kapitel 2

const regeln = worldTasks("haus", "welt-haus-regeln", [
  {
    id: "haus-takt-warte",
    title: "Der Tag in Takten",
    subtitle: "Die Steuerschleife",
    description:
      "Im Haus vergeht die Zeit in Takten, und wie viele der Tag hat, weißt du vorher nicht. Schalte die Heizung ein und baue eine Schleife, die mit warte() von Takt zu Takt geht, solange tag_laeuft() wahr ist.",
    concept: "Steuerschleife: solange der Tag läuft, tun und warten",
    difficulty: 2,
    setups: [
      runde({ art: "fest", fest: { heizung: true } }, tag(8, [[18, 50], [18, 50], [18, 50], [18, 50]]), { takte: [4, 8], temp: [14, 22] }),
      runde({ art: "fest", fest: { heizung: true } }, tag(6, [[16, 50], [16, 50], [16, 50], [16, 50], [16, 50], [16, 50], [16, 50]]), { takte: [4, 8], temp: [14, 22] }),
    ],
    caseNames: ["Ein Tag mit 4 Takten", "Ein Tag mit 7 Takten"],
    available: ["heaterOn", "nextTick", "dayRunning", "while"],
    solution: py("heizung_an()", "while tag_laeuft():", "    warte()"),
    hint: "Die Heizung bleibt an, wenn du sie einmal einschaltest. Die Schleife sorgt nur dafür, dass der ganze Tag durchläuft.",
    tips: [
      "Die Heizung bleibt an, wenn du sie einmal einschaltest. Was muss sich trotzdem wiederholen?",
      "Du brauchst eine Schleife „solange“ mit der Abfrage, ob der Tag noch läuft.",
      "Erst der Heizungsbefehl, dann „solange …“ mit einem Befehl darin. Welche Abfrage hält die Schleife am Laufen, und welcher Befehl bringt den nächsten Takt?",
    ],
    check: {
      prompt: "Was passiert, wenn warte() in der Schleife fehlt?",
      answer: "Die Schleife läuft endlos, weil der Tag nie weitergeht.",
      distractors: [
        "Das Programm hört nach dem ersten Takt auf.",
        "Die Heizung geht nie an.",
      ],
      explanation:
        "tag_laeuft() bleibt wahr, solange es noch Takte gibt. Nur warte() bringt das Haus zum nächsten Takt. Ohne warte() ändert sich nichts und die Schleife endet nie.",
      misconception: "Die Schleife endet von selbst, wenn der Tag vorbei ist",
    },
    requirements: { types: ["while"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-anzeige-verlauf",
    title: "Messen in jedem Takt",
    subtitle: "Der Rhythmus der Schleife",
    description:
      "Die Anzeige soll in jedem Takt die aktuelle Temperatur zeigen. Frage den Sensor dafür in jedem Durchlauf neu.",
    concept: "Sensor in jedem Takt neu abfragen",
    difficulty: 2,
    setups: [
      runde({ art: "anzeige-temp" }, tag(8, [[17, 50], [19, 60], [22, 70], [21, 80]]), ZUFALL_TAG),
      runde({ art: "anzeige-temp" }, tag(14, [[5, 40], [3, 30], [0, 20], [-2, 10], [-4, 10]]), ZUFALL_TAG),
    ],
    caseNames: ["Wärmer werdender Tag", "Frost mit Minusgraden"],
    available: ["showValue", "temperature", "nextTick", "dayRunning", "while"],
    starter: py("while tag_laeuft():", "    warte()"),
    solution: py("while tag_laeuft():", "    zeige(temperatur())", "    warte()"),
    hint: "Der Messwert gehört in den Rumpf der Schleife, damit er in jedem Takt neu gelesen wird.",
    tips: [
      "Die Anzeige braucht in jedem Takt einen neuen Wert.",
      "Frage den Sensor innerhalb der Schleife, nicht davor.",
      "Im Rumpf der Schleife stehen zwei Befehle. Muss das Anzeigen vor oder nach warte() kommen?",
    ],
    check: {
      prompt: "Wann liest das Programm den Sensor, wenn temperatur() in der Schleife steht?",
      answer: "In jedem Durchlauf neu, also einmal pro Takt.",
      distractors: [
        "Nur einmal am Anfang, der Wert gilt dann den ganzen Tag.",
        "Nur nach warte(), im ersten Takt nie.",
      ],
      explanation:
        "Ein Sensor liefert immer den Wert des gerade laufenden Taktes. Wer ihn nur einmal vor der Schleife liest, arbeitet den ganzen Tag mit einem alten Wert.",
      misconception: "Ein Sensorwert gilt für den ganzen Tag",
    },
    requirements: { types: ["while"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-licht-schleife",
    title: "Licht den ganzen Tag",
    subtitle: "Wenn und sonst in der Schleife",
    description:
      "Steuere jetzt das Licht über den ganzen Tag. In jedem Takt soll die Lampe bei einer Helligkeit unter 30 an sein, sonst aus.",
    concept: "Steuerschleife mit Bedingung und zwei Fällen",
    difficulty: 2,
    setups: [
      runde({ art: "licht-dunkel", s1: 30 }, tag(8, [[15, 10], [16, 45], [18, 80], [17, 25], [16, 30], [14, 5], [13, 29]]), ZUFALL_TAG),
      runde({ art: "licht-dunkel", s1: 30 }, tag(10, [[20, 90], [21, 95], [22, 60]]), ZUFALL_TAG),
      runde({ art: "licht-dunkel", s1: 30 }, tag(18, [[10, 5], [9, 8], [9, 2]]), ZUFALL_TAG),
    ],
    caseNames: ["Wechselnde Helligkeit", "Den ganzen Tag hell", "Den ganzen Tag dunkel"],
    available: ["lampOn", "lampOff", "brightness", "nextTick", "dayRunning", "while", "if", "logic"],
    starter: py("while tag_laeuft():", "    warte()"),
    solution: py(
      "while tag_laeuft():",
      "    if helligkeit() < 30:",
      "        lampe_an()",
      "    else:",
      "        lampe_aus()",
      "    warte()",
    ),
    hint: "In jedem Durchlauf entscheidet die Helligkeit des Taktes, ob die Lampe an oder aus ist.",
    tips: [
      "Die Entscheidung gehört in die Schleife, damit sie in jedem Takt neu fällt.",
      "Beide Fälle brauchen einen Befehl, sonst bleibt die Lampe nach dem Hellwerden an.",
      "Was muss in dem Takt passieren, in dem es hell wird, und wo steht dieser Befehl?",
    ],
    check: {
      prompt:
        "Die Helligkeit steigt von 20 auf 70. Was muss das Programm im Takt mit 70 tun, wenn die Lampe vorher an war?",
      answer: "lampe_aus() aufrufen, denn die Lampe bleibt sonst an.",
      distractors: [
        "Nichts, denn die Lampe merkt selbst, dass es hell ist.",
        "warte() aufrufen, dann geht die Lampe aus.",
      ],
      explanation:
        "Ein Aktor bleibt in seinem Zustand, bis ein Befehl ihn ändert. Der Zweig „sonst“ ist der Befehl, der die Lampe wieder ausschaltet.",
      misconception: "Aktoren stellen sich von selbst auf den Sensorwert ein",
    },
    requirements: { types: ["while", "if"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-licht-und-heizung-tag",
    title: "Zwei Regeln in einer Schleife",
    subtitle: "Licht und Heizung zugleich",
    description:
      "Eine Steuerschleife kann mehrere Regeln erledigen. Halte die Lampe bei einer Helligkeit unter 30 an und die Heizung bei weniger als 19 Grad, sonst sind beide aus.",
    concept: "Mehrere Regeln in einer Steuerschleife",
    difficulty: 3,
    setups: [
      runde({ art: "kombi-licht-heizung", s1: 30, s2: 19 }, tag(7, [[15, 10], [18, 40], [21, 25], [22, 70], [17, 20], [19, 31], [18, 29], [19, 30]]), ZUFALL_TAG),
      runde({ art: "kombi-licht-heizung", s1: 30, s2: 19 }, tag(12, [[25, 80], [24, 90], [23, 85]]), ZUFALL_TAG),
    ],
    caseNames: ["Dunkel und kalt im Wechsel", "Ein warmer, heller Tag"],
    available: ["lampOn", "lampOff", "heaterOn", "heaterOff", "brightness", "temperature", "nextTick", "dayRunning", "while", "if", "logic"],
    starter: py("while tag_laeuft():", "    warte()"),
    solution: py(
      "while tag_laeuft():",
      "    if helligkeit() < 30:",
      "        lampe_an()",
      "    else:",
      "        lampe_aus()",
      "    if temperatur() < 19:",
      "        heizung_an()",
      "    else:",
      "        heizung_aus()",
      "    warte()",
    ),
    hint: "Beide Entscheidungen stehen untereinander in derselben Schleife, jede mit einem sonst.",
    tips: [
      "Die Regeln sind unabhängig. Du darfst sie nacheinander in der Schleife prüfen.",
      "Jede Regel braucht ihren Sensor, ihre Schwelle und beide Fälle.",
      "Zwei Entscheidungen mit „sonst“ stehen untereinander vor warte(). Welche Schwelle gehört zu welchem Sensor?",
    ],
    check: {
      prompt: "In einem Takt ist es dunkel und warm. Was tut das Programm?",
      answer: "Es schaltet die Lampe an und die Heizung aus.",
      distractors: [
        "Es schaltet die Lampe an und lässt die Heizung unverändert.",
        "Es schaltet beide aus, weil nur eine Regel gelten kann.",
      ],
      explanation:
        "Beide Regeln werden in jedem Takt geprüft und unabhängig voneinander ausgeführt. Bei Dunkelheit ist die Lampe an, bei Wärme die Heizung aus.",
      misconception: "In einer Schleife gilt in jedem Takt nur eine Regel",
    },
    requirements: { types: ["while", "if"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-fenster-regen-kalt",
    title: "Fenster zu bei Regen oder Kälte",
    subtitle: "Bedingungen mit oder verbinden",
    description:
      "Das Fenster soll bei Regen oder unter 10 Grad zu sein, sonst offen. Verbinde beide Gründe in einer Bedingung mit oder (or), sie stimmt, wenn mindestens ein Teil stimmt.",
    concept: "Bedingungen mit or verknüpfen",
    difficulty: 3,
    setups: [
      runde({ art: "fenster-regen-kalt", s1: 10 }, tag(9, [[15, 60], [14, 60, "r"], [8, 60], [12, 60], [9, 60, "r"], [10, 60], [9, 60]]), ZUFALL_KALT),
      runde({ art: "fenster-regen-kalt", s1: 10 }, tag(13, [[20, 50], [22, 50], [21, 50, "r"], [19, 50]]), ZUFALL_KALT),
    ],
    caseNames: ["Regen, Kälte und Randfall 10 Grad", "Warmer Tag mit einem Schauer"],
    available: ["windowOpen", "windowClose", "raining", "temperature", "nextTick", "dayRunning", "while", "if", "logic"],
    starter: py("while tag_laeuft():", "    warte()"),
    solution: py(
      "while tag_laeuft():",
      "    if regen() or temperatur() < 10:",
      "        fenster_zu()",
      "    else:",
      "        fenster_auf()",
      "    warte()",
    ),
    hint: "Schreibe die zwei Gründe fürs Schließen mit or in eine Bedingung. Sonst wird geöffnet.",
    tips: [
      "Es gibt zwei Gründe, das Fenster zu schließen. Einer genügt.",
      "Verbinde „es regnet“ und den Temperaturvergleich mit or. Im anderen Fall ist das Fenster auf.",
      "„wenn … or …“ schließt, „sonst“ öffnet. Wie heißt der zweite Teil, und gehört genau 10 Grad dazu?",
    ],
    check: {
      prompt: "Wann ist „regen() or temperatur() < 10“ falsch?",
      answer: "Nur wenn es nicht regnet und mindestens 10 Grad warm ist.",
      distractors: [
        "Immer wenn es nicht regnet.",
        "Wenn es regnet und gleichzeitig unter 10 Grad kalt ist.",
      ],
      explanation:
        "Eine or-Verbindung ist wahr, sobald ein Teil wahr ist. Falsch ist sie nur, wenn beide Teile falsch sind: kein Regen und mindestens 10 Grad.",
      misconception: "Eine or-Verbindung braucht beide Bedingungen",
    },
    requirements: { types: ["while", "if", "or"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-licht-bewegung",
    title: "Licht nur bei Bewegung im Dunkeln",
    subtitle: "Bedingungen mit und verbinden",
    description:
      "Die Lampe soll nur an sein, wenn sich jemand bewegt und es dunkel ist (Helligkeit unter 40). Verbinde beides in einer Bedingung mit und (and), sie stimmt nur, wenn beide Teile stimmen.",
    concept: "Bedingungen mit and verknüpfen",
    difficulty: 3,
    setups: [
      runde({ art: "licht-bewegung", s1: 40 }, tag(13, [[18, 20, "b"], [18, 20], [18, 70, "b"], [17, 40, "b"], [17, 39, "b"], [17, 50], [16, 30], [16, 10, "b"]]), ZUFALL_TAG),
      runde({ art: "licht-bewegung", s1: 40 }, tag(9, [[20, 10], [20, 15], [21, 20]]), ZUFALL_TAG),
    ],
    caseNames: ["Bewegung und Helligkeit im Wechsel", "Dunkel, aber niemand da"],
    available: ["lampOn", "lampOff", "motion", "brightness", "nextTick", "dayRunning", "while", "if", "logic"],
    starter: py("while tag_laeuft():", "    warte()"),
    solution: py(
      "while tag_laeuft():",
      "    if bewegung() and helligkeit() < 40:",
      "        lampe_an()",
      "    else:",
      "        lampe_aus()",
      "    warte()",
    ),
    hint: "Beide Bedingungen müssen im selben Takt stimmen, verbinde sie mit and.",
    tips: [
      "Das Licht braucht zwei Dinge zugleich, Bewegung und Dunkelheit. Sonst ist es aus.",
      "bewegung() ist schon wahr oder falsch, die Helligkeit musst du vergleichen.",
      "„wenn … and …“ schaltet an, „sonst“ aus. Welcher Vergleich passt, wenn genau 40 schon hell ist?",
    ],
    check: {
      prompt: "Es ist dunkel, aber niemand bewegt sich. Was macht die Lampe bei „bewegung() and helligkeit() < 40“?",
      answer: "Sie ist aus, denn and verlangt, dass beide Teile stimmen.",
      distractors: [
        "Sie geht an, denn die Dunkelheit reicht.",
        "Sie geht an, denn eine Bedingung stimmt schon.",
      ],
      explanation:
        "Eine and-Verbindung ist nur wahr, wenn beide Teile wahr sind. Fehlt die Bewegung, ist die ganze Bedingung falsch und der Zweig „sonst“ schaltet die Lampe aus.",
      misconception: "and ist wahr, sobald ein Teil wahr ist",
    },
    requirements: { types: ["while", "if", "and"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-alarm-nacht",
    title: "Alarm bei offener Tür in der Nacht",
    subtitle: "Klammern bei und sowie oder",
    description:
      "Der Alarm soll nur an sein, wenn nachts die Tür offen ist, und nachts heißt vor 6 Uhr oder ab 22 Uhr. Schreibe das in eine Bedingung mit und (and), oder (or) und Klammern. tuer_offen() und uhrzeit() liefern dir die Werte.",
    concept: "and und or kombinieren, Klammern setzen",
    difficulty: 4,
    setups: [
      runde({ art: "alarm-nacht", s1: 6, s2: 22 }, tag(3, [[10, 5, "t"], [10, 5], [11, 5, "t"], [12, 10, "t"], [13, 20, "t"], [14, 40]]), ZUFALL_NACHT),
      runde({ art: "alarm-nacht", s1: 6, s2: 22 }, tag(19, [[16, 30], [15, 5, "t"], [15, 5, "t"], [14, 5, "t"], [14, 5]]), ZUFALL_NACHT),
    ],
    caseNames: ["Früher Morgen mit Tür", "Abend und Nacht mit Tür"],
    available: ["alarmOn", "alarmOff", "doorOpen", "hour", "nextTick", "dayRunning", "while", "if", "logic"],
    starter: py("while tag_laeuft():", "    warte()"),
    solution: py(
      "while tag_laeuft():",
      "    if tuer_offen() and (uhrzeit() < 6 or uhrzeit() >= 22):",
      "        alarm_an()",
      "    else:",
      "        alarm_aus()",
      "    warte()",
    ),
    hint: "Die Tür muss offen sein und zusätzlich muss es Nacht sein. Die beiden Nachtzeiten gehören in eine Klammer.",
    tips: [
      "Es gibt zwei Zeiten, die als Nacht gelten, aber nur eine Tür.",
      "Fasse die beiden Nachtzeiten mit Klammern zusammen und verbinde das mit der Tür durch and.",
      "„wenn Tür and (früh or spät)“ schaltet an, „sonst“ aus. Mit welchen Vergleichen werden „vor 6“ und „ab 22“ genau?",
    ],
    check: {
      prompt: "Was passiert ohne Klammer bei „tuer_offen() and uhrzeit() < 6 or uhrzeit() >= 22“?",
      answer: "and bindet stärker als or: Ab 22 Uhr schlägt der Alarm auch bei geschlossener Tür an.",
      distractors: [
        "Nichts, die Klammern sind nur zur Zierde.",
        "Der Alarm geht nie an, weil Python den Ausdruck nicht versteht.",
      ],
      explanation:
        "and wird vor or ausgewertet. Ohne Klammer heißt der Ausdruck „(Tür offen und vor 6 Uhr) oder ab 22 Uhr“. Mit Klammern gilt die Tür auch am Abend.",
      misconception: "Klammern ändern bei and und or nichts",
    },
    requirements: { types: ["while", "if", "and", "or"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-nachtruhe",
    title: "Nachtruhe für die Lampe",
    subtitle: "Schwelle und Uhrzeit zusammen",
    description:
      "Ab 21 Uhr ist Nachtruhe, dann bleibt die Lampe auch im Dunkeln aus. Vorher ist sie an, wenn die Helligkeit unter 40 liegt. Prüfe beides in einer Bedingung mit and.",
    concept: "Zwei Sensoren in einer Bedingung (and)",
    difficulty: 3,
    setups: [
      runde({ art: "licht-nachtruhe", s1: 40, s2: 21 }, tag(16, [[18, 60], [17, 40], [15, 39], [14, 30], [13, 15], [13, 10], [12, 5]]), { takte: [7, 8], temp: [12, 22], start: [15, 16] }),
      runde({ art: "licht-nachtruhe", s1: 40, s2: 21 }, tag(15, [[22, 90], [22, 80], [21, 70]]), { takte: [7, 8], temp: [12, 22], start: [15, 16] }),
    ],
    caseNames: ["Dunkel vor und nach 21 Uhr", "Ein heller Nachmittag"],
    available: ["lampOn", "lampOff", "brightness", "hour", "nextTick", "dayRunning", "while", "if", "logic"],
    starter: py("while tag_laeuft():", "    warte()"),
    solution: py(
      "while tag_laeuft():",
      "    if helligkeit() < 40 and uhrzeit() < 21:",
      "        lampe_an()",
      "    else:",
      "        lampe_aus()",
      "    warte()",
    ),
    hint: "Die Lampe braucht Dunkelheit und eine Uhrzeit vor 21 Uhr.",
    tips: [
      "Überlege, wann die Lampe an sein soll. Zwei Dinge müssen zugleich stimmen.",
      "Ein Teil der Bedingung fragt die Helligkeit, der andere die Uhrzeit.",
      "Welche zwei Vergleiche müssen gleichzeitig wahr sein, und zählt 21 Uhr selbst noch zu „vorher“?",
    ],
    check: {
      prompt: "Es ist 22 Uhr und stockdunkel. Was macht die Lampe?",
      answer: "Sie ist aus, denn die Nachtruhe gilt auch bei Dunkelheit.",
      distractors: [
        "Sie ist an, denn bei Dunkelheit muss sie immer leuchten.",
        "Sie ist an, denn nach 21 Uhr schaltet sie sich von selbst ein.",
      ],
      explanation:
        "Die Regel besteht aus zwei Teilen. Um 22 Uhr stimmt der Zeitteil nicht, also ist die and-Verbindung falsch und der Zweig „sonst“ macht die Lampe aus.",
      misconception: "Der Helligkeitssensor entscheidet allein über das Licht",
    },
    requirements: { types: ["while", "if", "and"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-ampel-tag",
    title: "Temperaturanzeige in drei Stufen",
    subtitle: "Stufen in der Steuerschleife",
    description:
      "Die Anzeige soll in jedem Takt „kalt“ (unter 15 Grad), „heiß“ (ab 25 Grad) oder sonst „warm“ zeigen. Baue die Stufen aus dem ersten Kapitel in eine Steuerschleife ein.",
    concept: "Mehrstufige Entscheidung in der Schleife",
    difficulty: 3,
    role: "transfer",
    setups: [
      runde({ art: "ampel-temp", s1: 15, s2: 25 }, tag(6, [[8, 20], [14, 30], [15, 40], [19, 50], [24, 60], [25, 70], [29, 80], [31, 80]]), { takte: [7, 9], temp: [8, 32], tempSchritt: 5 }),
      runde({ art: "ampel-temp", s1: 15, s2: 25 }, tag(10, [[26, 90], [27, 95], [28, 90]]), { takte: [7, 9], temp: [8, 32], tempSchritt: 5 }),
    ],
    caseNames: ["Von kalt bis heiß", "Ein heißer Tag"],
    available: ["displayText", "temperature", "nextTick", "dayRunning", "while", "if", "logic"],
    starter: py("while tag_laeuft():", "    warte()"),
    solution: py(
      "while tag_laeuft():",
      "    if temperatur() < 15:",
      "        zeige_text(\"kalt\")",
      "    else:",
      "        if temperatur() < 25:",
      "            zeige_text(\"warm\")",
      "        else:",
      "            zeige_text(\"heiß\")",
      "    warte()",
    ),
    hint: "Die Stufen aus dem ersten Kapitel kommen in die Schleife, vor warte().",
    tips: [
      "Die verschachtelte Entscheidung steht in jedem Durchlauf.",
      "Die zweite Entscheidung liegt wieder im Zweig „sonst“ der ersten.",
      "In der Schleife kommt erst die verschachtelte Entscheidung, dann warte(). Welche Schwelle steht außen, welche innen?",
    ],
    check: {
      prompt: "Warum steht warte() nach der Entscheidung und nicht davor?",
      answer: "Damit die Anzeige zuerst den Wert dieses Taktes bekommt und erst dann der nächste Takt beginnt.",
      distractors: [
        "Damit der Sensor schon den Wert des nächsten Taktes kennt.",
        "Weil warte() die Anzeige erst einschaltet.",
      ],
      explanation:
        "Ein Durchlauf gehört zu einem Takt: messen, entscheiden, schalten, dann erst warte(). Steht warte() zuerst, arbeitet das Programm mit dem falschen Takt.",
      misconception: "Die Reihenfolge von warte() spielt keine Rolle",
    },
    requirements: { types: ["while", "if"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-heizplan",
    title: "Heizplan mit Nachtabsenkung",
    subtitle: "Entscheidung in der Entscheidung",
    description:
      "Tagsüber, von 6 bis einschließlich 21 Uhr, soll die Heizung unter 19 Grad laufen, nachts erst unter 16 Grad. Entscheide zuerst nach der Uhrzeit und darin nach der Temperatur.",
    concept: "Verschachtelte Bedingung: erst die Zeit, dann der Messwert",
    difficulty: 4,
    role: "challenge",
    setups: [
      runde({ art: "heizung-plan", s1: 19, s2: 16 }, tag(3, [[15, 5], [17, 5], [16, 5], [18, 20], [20, 40], [17, 60], [18, 70]]), ZUFALL_NACHT),
      runde({ art: "heizung-plan", s1: 19, s2: 16 }, tag(19, [[19, 30], [18, 12], [17, 10], [17, 5], [15, 5]]), ZUFALL_NACHT),
    ],
    caseNames: ["Von der Nacht in den Tag", "Vom Abend in die Nacht"],
    available: ["heaterOn", "heaterOff", "temperature", "hour", "nextTick", "dayRunning", "while", "if", "logic"],
    starter: py("while tag_laeuft():", "    warte()"),
    solution: py(
      "while tag_laeuft():",
      "    if uhrzeit() >= 6 and uhrzeit() < 22:",
      "        if temperatur() < 19:",
      "            heizung_an()",
      "        else:",
      "            heizung_aus()",
      "    else:",
      "        if temperatur() < 16:",
      "            heizung_an()",
      "        else:",
      "            heizung_aus()",
      "    warte()",
    ),
    hint: "Die äußere Entscheidung trennt Tag und Nacht, die inneren vergleichen die Temperatur mit der passenden Schwelle.",
    tips: [
      "Es gibt zwei Schwellen. Welche gilt, hängt von der Uhrzeit ab.",
      "Entscheide zuerst, ob es Tag ist. In beiden Zweigen steht eine Temperaturabfrage mit eigener Schwelle.",
      "Die äußere Bedingung braucht zwei Uhrzeitvergleiche. Prüfe genau, ob 6 Uhr und 22 Uhr noch zum Tag gehören.",
    ],
    check: {
      prompt: "Es ist 3 Uhr nachts und 17 Grad. Was macht die Heizung?",
      answer: "Sie ist aus, denn nachts gilt die Schwelle 16 und 17 liegt darüber.",
      distractors: [
        "Sie ist an, denn 17 liegt unter der Tagesschwelle 19.",
        "Sie ist an, denn nachts wird immer geheizt.",
      ],
      explanation:
        "Welche Schwelle gilt, bestimmt die Uhrzeit. Nachts ist es die 16. Weil 17 nicht kleiner als 16 ist, bleibt die Heizung aus.",
      misconception: "Die Schwelle ist unabhängig von der Uhrzeit",
    },
    requirements: { types: ["while", "if"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-ganzes-haus",
    title: "Das ganze Haus",
    subtitle: "Mehrere Aktoren, mehrere Bedingungen",
    description:
      "Steuere das ganze Haus: Die Lampe ist an bei Bewegung und Helligkeit unter 40, das Fenster zu bei Regen oder unter 10 Grad, die Heizung an unter 19 Grad. Sonst sind Lampe und Heizung aus und das Fenster ist auf. Nutze in deinen Bedingungen und (and) sowie oder (or).",
    concept: "Mehrere Regeln, Sensoren und Aktoren in einer Steuerschleife",
    difficulty: 4,
    role: "transfer",
    setups: [
      runde({ art: "kombi-haus", s1: 40, s2: 10, s3: 19 }, tag(8, [[8, 20, "b"], [12, 60, "r"], [15, 30, "b"], [20, 80], [18, 35, "br"], [9, 70], [10, 39, "b"], [19, 40, "b"]]), { takte: [7, 10], temp: [6, 24], tempSchritt: 4 }),
      runde({ art: "kombi-haus", s1: 40, s2: 10, s3: 19 }, tag(11, [[22, 90], [24, 95], [23, 90]]), { takte: [7, 10], temp: [6, 24], tempSchritt: 4 }),
    ],
    caseNames: ["Wechselhafter Tag", "Warmer, heller Tag"],
    available: ["lampOn", "lampOff", "windowOpen", "windowClose", "heaterOn", "heaterOff", "motion", "brightness", "raining", "temperature", "nextTick", "dayRunning", "while", "if", "logic"],
    starter: py("while tag_laeuft():", "    warte()"),
    solution: py(
      "while tag_laeuft():",
      "    if bewegung() and helligkeit() < 40:",
      "        lampe_an()",
      "    else:",
      "        lampe_aus()",
      "    if regen() or temperatur() < 10:",
      "        fenster_zu()",
      "    else:",
      "        fenster_auf()",
      "    if temperatur() < 19:",
      "        heizung_an()",
      "    else:",
      "        heizung_aus()",
      "    warte()",
    ),
    hint: "Drei Regeln, jede mit eigener Bedingung und beiden Fällen, in einer Schleife.",
    tips: [
      "Behandle jeden Aktor für sich: Lampe, Fenster, Heizung.",
      "Jeder Aktor bekommt eine eigene Entscheidung mit „wenn“ und „sonst“.",
      "Drei Entscheidungen stehen untereinander vor warte(). Welche braucht and, welche or, welche nur einen Vergleich?",
    ],
    check: {
      prompt: "In einem Takt sind es 8 Grad, es regnet nicht und niemand bewegt sich. Was meldet das Haus?",
      answer: "Fenster zu, Heizung an, Lampe aus.",
      distractors: [
        "Fenster auf, Heizung an, Lampe aus.",
        "Fenster zu, Heizung aus, Lampe an.",
      ],
      explanation:
        "Unter 10 Grad muss das Fenster auch ohne Regen zu sein. Unter 19 Grad läuft die Heizung. Ohne Bewegung bleibt die Lampe aus.",
      misconception: "Das Fenster reagiert nur auf Regen",
    },
    requirements: { types: ["while", "if", "and", "or"], extraRounds: 4, authoredCases: true },
  },
]);

// ------------------------------------------------------------------ Kapitel 3

const merken = worldTasks("haus", "welt-haus-merken", [
  {
    id: "haus-alarm-merker",
    title: "Der Alarm bleibt",
    subtitle: "Der Aktor merkt sich seinen Zustand",
    description:
      "Stand die Tür einmal offen, soll der Alarm angehen und bis zum Ende des Tages an bleiben, auch wenn sie wieder zu ist. Du brauchst dafür keine Variable: Überlege, was sich der Aktor selbst merkt.",
    concept: "Zustand: Ein Aktor behält seinen Wert bis zum nächsten Befehl",
    difficulty: 3,
    setups: [
      runde({ art: "merker-tuer" }, tag(8, [[15, 50], [15, 50], [15, 50, "t"], [15, 50, "t"], [15, 50], [15, 50]]), { takte: [6, 9], temp: [10, 25], tuer: 0.25 }),
      runde({ art: "merker-tuer" }, tag(14, [[20, 60], [20, 60], [20, 60]]), { takte: [6, 9], temp: [10, 25], tuer: 0.25 }),
    ],
    caseNames: ["Die Tür geht auf und wieder zu", "Die Tür bleibt zu"],
    available: ["alarmOn", "doorOpen", "nextTick", "dayRunning", "while", "if"],
    starter: py("while tag_laeuft():", "    warte()"),
    solution: py(
      "while tag_laeuft():",
      "    if tuer_offen():",
      "        alarm_an()",
      "    warte()",
    ),
    hint: "Du musst den Alarm nur einschalten. Ein sonst-Zweig, der ihn wieder ausschaltet, wäre hier falsch.",
    tips: [
      "Was bleibt von einem eingeschalteten Alarm im nächsten Takt übrig?",
      "Der Alarm bleibt an, bis ihn ein Befehl ausschaltet. Brauchst du diesen Befehl?",
      "Gib nur bei offener Tür einen Befehl an den Alarm. Was passiert in den anderen Takten, wenn du dort nichts schreibst?",
    ],
    check: {
      prompt: "Warum darf hier kein „sonst alarm_aus()“ stehen?",
      answer: "Weil der Alarm bei wieder geschlossener Tür ausginge.",
      distractors: [
        "Weil die Tür den Alarm selbst an hält, bis es Abend ist.",
        "Weil „sonst“ in einer Schleife keinen Befehl geben darf.",
      ],
      explanation:
        "Ein „sonst“ ist ein Befehl für alle Takte ohne offene Tür. Er würde den Alarm genau dann ausschalten, wenn er angeblich bleiben soll.",
      misconception: "Zu jeder Bedingung gehört ein sonst",
    },
    requirements: { types: ["while"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-zaehler-tuer",
    title: "Takte zählen",
    subtitle: "Der erste Zähler",
    description:
      "Den Alarm hat sich der Aktor gemerkt, eine Anzahl muss sich dein Programm selbst in einer Variable merken. Zeige in jedem Takt an, in wie vielen Takten die Tür bisher offen stand, den laufenden mitgezählt.",
    concept: "Zähler: eine Variable, die über die Takte hinweg erhalten bleibt",
    difficulty: 3,
    setups: [
      runde({ art: "zaehler-tuer" }, tag(8, [[15, 50, "t"], [15, 50, "t"], [16, 50], [17, 50, "t"], [17, 50]]), { takte: [6, 9], temp: [10, 25] }),
      runde({ art: "zaehler-tuer" }, tag(10, [[20, 60], [21, 60], [21, 60]]), { takte: [6, 9], temp: [10, 25] }),
    ],
    caseNames: ["Die Tür geht mehrmals auf", "Die Tür bleibt zu"],
    available: ["showValue", "doorOpen", "nextTick", "dayRunning", "while", "if", "set", "change", "math"],
    starter: py("anzahl = 0", "while tag_laeuft():", "    warte()"),
    solution: py(
      "anzahl = 0",
      "while tag_laeuft():",
      "    if tuer_offen():",
      "        anzahl += 1",
      "    zeige(anzahl)",
      "    warte()",
    ),
    hint: "Der Zähler startet vor der Schleife bei 0 und wird in den passenden Takten um 1 größer.",
    tips: [
      "Du brauchst einen Wert, der von Takt zu Takt erhalten bleibt, eine Variable.",
      "Zähle um 1 hoch, wenn die Tür in diesem Takt offen ist. Zeige den Zähler in jedem Takt an.",
      "In der Schleife kommen erst die Prüfung, dann die Anzeige, dann warte(). Was gehört in die Prüfung und was nicht?",
    ],
    check: {
      prompt: "Wo muss „anzahl = 0“ stehen?",
      answer: "Vor der Schleife, sonst wird der Zähler in jedem Takt zurückgesetzt.",
      distractors: [
        "In der Schleife, damit der Zähler in jedem Takt neu beginnt.",
        "Hinter der Schleife, damit er am Ende bei 0 ist.",
      ],
      explanation:
        "Ein Zähler muss einmal anfangen und danach über alle Takte hinweg wachsen. Steht die 0 in der Schleife, setzt jeder Durchlauf ihn zurück und er wird nie größer als 1.",
      misconception: "Ein Zähler gehört in den Rumpf der Schleife",
    },
    requirements: { types: ["while", "set"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-hoechstwert",
    title: "Der Tageshöchstwert",
    subtitle: "Den größten Wert merken",
    description:
      "Die Anzeige soll in jedem Takt die höchste Temperatur zeigen, die bis dahin gemessen wurde. Merke dir den bisherigen Höchstwert und ersetze ihn, sobald ein größerer Wert kommt.",
    concept: "Höchstwert: eine Variable, die nur bei einem größeren Wert wechselt",
    difficulty: 3,
    setups: [
      runde({ art: "hoechst" }, tag(6, [[-6, 10], [-4, 10], [-5, 10], [-3, 10], [-8, 10]]), { takte: [6, 9], temp: [-6, 22], tempSchritt: 4 }),
      runde({ art: "hoechst" }, tag(10, [[12, 50], [15, 50], [14, 50], [18, 50], [17, 50], [20, 50], [19, 50]]), { takte: [6, 9], temp: [-6, 22], tempSchritt: 4 }),
    ],
    caseNames: ["Ein Frosttag unter null", "Ein Tag, der sich erwärmt"],
    available: ["showValue", "temperature", "nextTick", "dayRunning", "while", "if", "set", "logic"],
    starter: py("hoechst = -50", "while tag_laeuft():", "    warte()"),
    solution: py(
      "hoechst = -50",
      "while tag_laeuft():",
      "    if temperatur() > hoechst:",
      "        hoechst = temperatur()",
      "    zeige(hoechst)",
      "    warte()",
    ),
    hint: "Vergleiche jeden Messwert mit dem bisherigen Höchstwert und ersetze ihn nur, wenn der neue größer ist.",
    tips: [
      "Der Höchstwert ist eine Variable. Sie wird nur selten geändert.",
      "Ist der aktuelle Messwert größer als der bisherige Höchstwert, wird er der neue Höchstwert.",
      "In jedem Takt wird verglichen, vielleicht ersetzt, angezeigt und gewartet. Welcher Vergleich entscheidet über das Ersetzen?",
    ],
    check: {
      prompt: "Warum startet der Höchstwert hier bei −50 und nicht bei 0?",
      answer: "Weil jeder Messwert über −50 liegt, auch bei Frost.",
      distractors: [
        "Weil −50 die kleinste Zahl ist, die Python kennt.",
        "Weil die Anzeige erst ab −50 Grad etwas zeigt.",
      ],
      explanation:
        "Der Startwert muss kleiner sein als jeder mögliche Messwert. Bei 0 bliebe an einem Frosttag 0 stehen, obwohl nie 0 Grad gemessen wurde.",
      misconception: "Ein Höchstwert kann immer bei 0 beginnen",
    },
    requirements: { types: ["while", "if", "set"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-mittelwert",
    title: "Der Mittelwert",
    subtitle: "Summe und Anzahl merken",
    description:
      "Die Anzeige soll in jedem Takt den Mittelwert aller bisherigen Temperaturen zeigen, also ihre Summe geteilt durch ihre Anzahl. Merke dir dafür beides in je einer Variable.",
    concept: "Mittelwert: Summe und Anzahl über die Takte mitführen",
    difficulty: 4,
    setups: [
      runde({ art: "mittel" }, tag(8, [[18, 50], [20, 50], [22, 50], [16, 50]]), { takte: [6, 9], temp: [6, 26], tempSchritt: 5 }),
      runde({ art: "mittel" }, tag(12, [[10, 50], [10, 50], [13, 50], [19, 50], [18, 50], [20, 50]]), { takte: [6, 9], temp: [6, 26], tempSchritt: 5 }),
    ],
    caseNames: ["Vier Messwerte", "Sechs Messwerte"],
    available: ["showValue", "temperature", "nextTick", "dayRunning", "while", "set", "math"],
    starter: py("summe = 0", "anzahl = 0", "while tag_laeuft():", "    warte()"),
    solution: py(
      "summe = 0",
      "anzahl = 0",
      "while tag_laeuft():",
      "    summe = summe + temperatur()",
      "    anzahl = anzahl + 1",
      "    zeige(summe / anzahl)",
      "    warte()",
    ),
    hint: "In jedem Takt wächst die Summe um den Messwert und die Anzahl um 1. Angezeigt wird die Summe geteilt durch die Anzahl.",
    tips: [
      "Zwei Variablen laufen mit, Summe und Anzahl. Runden musst du nicht.",
      "In jedem Takt kommen der Messwert zur Summe und 1 zur Anzahl.",
      "Erst beide erhöhen, dann anzeigen, dann warte(). Welche Rechnung gehört in die Anzeige?",
    ],
    check: {
      prompt: "Nach drei Takten mit 18, 20 und 22 Grad ist die Summe 60. Was zeigt die Anzeige?",
      answer: "20, denn 60 geteilt durch 3 ergibt 20.",
      distractors: [
        "60, denn die Summe ist der Mittelwert.",
        "22, denn der letzte Wert zählt am meisten.",
      ],
      explanation:
        "Der Mittelwert teilt die Summe durch die Anzahl der Messwerte. Hier sind es drei Werte, also 60 geteilt durch 3.",
      misconception: "Der Mittelwert ist die Summe oder der letzte Wert",
    },
    requirements: { types: ["while", "set", "math"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-aenderung",
    title: "Der Wert von vorhin",
    subtitle: "Den letzten Takt im Gedächtnis behalten",
    description:
      "Die Anzeige soll zeigen, um wie viel Grad die Temperatur seit dem Takt davor gestiegen oder gefallen ist (Rückgang negativ, im ersten Takt 0). Merke dir dafür den letzten Messwert.",
    concept: "Den Wert des letzten Taktes in einer Variable merken",
    difficulty: 4,
    setups: [
      runde({ art: "aenderung" }, tag(8, [[15, 50], [17, 50], [16, 50], [16, 50], [12, 50]]), { takte: [6, 9], temp: [4, 26], tempSchritt: 5 }),
      runde({ art: "aenderung" }, tag(13, [[-2, 50], [1, 50], [4, 50]]), { takte: [6, 9], temp: [4, 26], tempSchritt: 5 }),
    ],
    caseNames: ["Steigen, Fallen und Gleichbleiben", "Von Frost zu Plusgraden"],
    available: ["showValue", "temperature", "nextTick", "dayRunning", "while", "set", "math"],
    starter: py("letzte = temperatur()", "while tag_laeuft():", "    warte()"),
    solution: py(
      "letzte = temperatur()",
      "while tag_laeuft():",
      "    zeige(temperatur() - letzte)",
      "    letzte = temperatur()",
      "    warte()",
    ),
    hint: "Die Differenz wird gezeigt, bevor der gemerkte Wert durch den neuen ersetzt wird.",
    tips: [
      "Du brauchst eine Variable für den Messwert des Taktes davor.",
      "Angezeigt wird der Unterschied zwischen dem neuen und dem gemerkten Wert.",
      "In jedem Takt wird angezeigt und gemerkt. In welcher Reihenfolge, damit du den neuen Wert nicht mit sich selbst vergleichst?",
    ],
    check: {
      prompt: "Wann muss „letzte“ den neuen Messwert bekommen?",
      answer: "Nach der Anzeige, sonst ist jede Differenz 0.",
      distractors: [
        "Vor der Anzeige, damit sie immer aktuell ist.",
        "Nur im ersten Takt, danach gilt der alte Wert.",
      ],
      explanation:
        "Wer „letzte“ vor der Rechnung neu setzt, vergleicht den Messwert mit sich selbst. Erst nach der Anzeige wird der aktuelle Wert zum Wert „von vorhin“.",
      misconception: "Der gemerkte Wert muss gleich am Anfang des Takts erneuert werden",
    },
    requirements: { types: ["while", "set", "math"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-besucher",
    title: "Der Besucherzähler",
    subtitle: "Neue Bewegung erkennen",
    description:
      "Zähle Besucher nur, wenn eine Bewegung neu beginnt, im Takt davor also keine war; dabei hilft dir nicht (in Python not). Vor dem ersten Takt war niemand da. Zeige in jedem Takt die Zahl der Besucher.",
    concept: "Zähler mit Flanke: nur beim Wechsel von nein auf ja zählen",
    difficulty: 4,
    setups: [
      runde({ art: "zaehler-flanke" }, tag(8, [[15, 50, "b"], [15, 50, "b"], [15, 50], [15, 50, "b"], [15, 50], [15, 50], [15, 50, "b"], [15, 50, "b"]]), { takte: [8, 10], temp: [10, 25], bewegung: 0.4 }),
      runde({ art: "zaehler-flanke" }, tag(14, [[20, 60], [20, 60], [20, 60]]), { takte: [8, 10], temp: [10, 25], bewegung: 0.4 }),
    ],
    caseNames: ["Besucher bleiben mehrere Takte", "Niemand kommt"],
    available: ["showValue", "motion", "nextTick", "dayRunning", "while", "if", "set", "math", "logic"],
    starter: py("besucher = 0", "vorher = False", "while tag_laeuft():", "    warte()"),
    solution: py(
      "besucher = 0",
      "vorher = False",
      "while tag_laeuft():",
      "    if bewegung() and not vorher:",
      "        besucher = besucher + 1",
      "    vorher = bewegung()",
      "    zeige(besucher)",
      "    warte()",
    ),
    hint: "Merke dir die Bewegung des letzten Taktes. Gezählt wird nur, wenn jetzt Bewegung ist und vorher keine war.",
    tips: [
      "Zwei Variablen helfen, der Zähler und die Bewegung im Takt davor.",
      "Zähle, wenn bewegung() wahr ist und vorher falsch war. nicht (in Python not) dreht wahr und falsch um.",
      "Erst prüfen und zählen, dann „vorher“ neu setzen, dann anzeigen. Wie lautet die Bedingung für eine neue Bewegung?",
    ],
    check: {
      prompt: "Die Bewegung ist in vier Takten ja, ja, nein, ja. Wie viele Besucher zählt das Programm?",
      answer: "2, denn die Bewegung beginnt zweimal neu.",
      distractors: [
        "3, denn in drei Takten wurde Bewegung gemeldet.",
        "4, denn es gab vier Takte.",
      ],
      explanation:
        "Gezählt wird nur der Beginn einer Bewegung. Im zweiten Takt dauert sie an und zählt nicht. Im dritten ist sie weg, im vierten beginnt sie neu.",
      misconception: "Jeder Takt mit Bewegung ist ein neuer Besucher",
    },
    requirements: { types: ["while", "if", "set"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-nachlauf",
    title: "Flurlicht mit Nachlauf",
    subtitle: "Zeitsteuerung mit einem Countdown",
    description:
      "Das Flurlicht soll bei Bewegung angehen und nach der letzten Bewegung noch genau 2 Takte an bleiben, dann geht es aus. Zähle in einer Variable herunter, wie viele Takte noch bleiben.",
    concept: "Zeitsteuerung: ein Countdown, der bei Bewegung neu startet",
    difficulty: 4,
    setups: [
      runde({ art: "nachlauf" }, tag(8, [[19, 50, "b"], [19, 50], [19, 50, "b"], [19, 50], [19, 50], [19, 50, "b"], [19, 50], [19, 50], [19, 50], [19, 50]]), { takte: [10, 13], temp: [18, 22], bewegung: 0.4 }),
      runde({ art: "nachlauf" }, tag(14, [[20, 60], [20, 60], [20, 60, "b"], [20, 60], [20, 60], [20, 60]]), { takte: [10, 13], temp: [18, 22], bewegung: 0.4 }),
    ],
    caseNames: ["Bewegungen mit Pausen", "Ein einzelner Besuch"],
    available: ["lampOn", "lampOff", "motion", "nextTick", "dayRunning", "while", "if", "set", "change", "math", "logic"],
    starter: py("rest = 0", "while tag_laeuft():", "    warte()"),
    solution: py(
      "rest = 0",
      "while tag_laeuft():",
      "    if bewegung():",
      "        lampe_an()",
      "        rest = 2",
      "    else:",
      "        if rest > 0:",
      "            rest = rest - 1",
      "        else:",
      "            lampe_aus()",
      "    warte()",
    ),
    hint: "Bei Bewegung wird die Wartezeit neu aufgefüllt, ohne Bewegung läuft sie ab.",
    tips: [
      "Dein Programm muss sich merken, wie viele Takte die Lampe noch an bleiben darf.",
      "Bei Bewegung schaltest du ein und füllst die Variable auf. Ohne Bewegung zählst du herunter, und ist nichts mehr übrig, schaltest du aus.",
      "Außen steht „wenn Bewegung“, im „sonst“ eine zweite Entscheidung über den Rest. Bei welchem Stand schaltest du aus?",
    ],
    check: {
      prompt: "Während das Licht nachläuft, bewegt sich wieder jemand. Was passiert mit dem Countdown?",
      answer: "Er beginnt wieder bei 2, ab jetzt wird neu gezählt.",
      distractors: [
        "Er läuft weiter, das Licht geht wie geplant aus.",
        "Er bekommt 2 dazu, damit beide Besuche zählen.",
      ],
      explanation:
        "Die Wartezeit zählt ab der letzten Bewegung, nicht ab der ersten. Darum setzt jede neue Bewegung den Countdown wieder auf den vollen Wert.",
      misconception: "Die Zeit läuft ab der ersten Bewegung",
    },
    requirements: { types: ["while", "if", "set"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-besucher-alarm",
    title: "Zu viele Gäste",
    subtitle: "Zählerstand löst den Alarm aus",
    description:
      "Zähle die Besucher wie beim Besucherzähler und zeige die Zahl an. Sobald der dritte Besucher gekommen ist, geht der Alarm an und bleibt an.",
    concept: "Zählerstand als Bedingung für einen Aktor",
    difficulty: 4,
    role: "transfer",
    setups: [
      runde({ art: "besucher-alarm", s1: 3 }, tag(8, [[15, 50, "b"], [15, 50], [15, 50, "b"], [15, 50, "b"], [15, 50], [15, 50, "b"], [15, 50], [15, 50]]), { takte: [8, 10], temp: [10, 25], bewegung: 0.4 }),
      runde({ art: "besucher-alarm", s1: 3 }, tag(14, [[20, 60, "b"], [20, 60, "b"], [20, 60], [20, 60, "b"], [20, 60]]), { takte: [8, 10], temp: [10, 25], bewegung: 0.4 }),
    ],
    caseNames: ["Drei Besucher kommen", "Nur zwei Besucher"],
    available: ["showValue", "alarmOn", "motion", "nextTick", "dayRunning", "while", "if", "set", "math", "logic"],
    starter: py("besucher = 0", "vorher = False", "while tag_laeuft():", "    warte()"),
    solution: py(
      "besucher = 0",
      "vorher = False",
      "while tag_laeuft():",
      "    if bewegung() and not vorher:",
      "        besucher = besucher + 1",
      "    vorher = bewegung()",
      "    zeige(besucher)",
      "    if besucher >= 3:",
      "        alarm_an()",
      "    warte()",
    ),
    hint: "Der Zähler aus dem letzten Level wird um eine Bedingung für den Alarm ergänzt.",
    tips: [
      "Die Besucherzählung bleibt, wie sie war.",
      "Nach dem Zählen kommt eine zweite, eigene Entscheidung für den Alarm.",
      "Vergleiche den Zähler nach dem Zählen mit einer Zahl. Welcher Vergleich passt ab dem dritten Besucher, und braucht es ein „sonst“?",
    ],
    check: {
      prompt: "Der Zähler steht auf 3. Im nächsten Takt kommt niemand. Was macht der Alarm?",
      answer: "Er bleibt an, denn kein Befehl schaltet ihn aus.",
      distractors: [
        "Er geht aus, denn es kommt kein Besucher mehr.",
        "Er blinkt, denn der Zähler ändert sich nicht.",
      ],
      explanation:
        "Der Zählerstand sinkt nie. Und weil kein Befehl den Alarm ausschaltet, bleibt er an. Der Aktor selbst ist hier ein Gedächtnis.",
      misconception: "Ein Aktor schaltet sich zurück, wenn nichts Neues passiert",
    },
    requirements: { types: ["while", "if", "set"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-hysterese",
    title: "Heizung mit zwei Schwellen",
    subtitle: "Hysterese: nicht ständig schalten",
    description:
      "Deine Heizung wirkt auf den nächsten Messwert, und du misst nach: Das ist Regeln, ohne Rückmessung wäre es Steuern. Schalte die Heizung unter 19 Grad ein und über 22 Grad aus, dazwischen bleibt sie, wie sie ist.",
    concept: "Regeln mit Rückkopplung: zwei Schwellen, dazwischen bleibt der Zustand (Hysterese)",
    difficulty: 4,
    setups: [
      geregelt(runde({ art: "hysterese", s1: 19, s2: 22 }, tag(6, [[20, 50], [18, 50], [21, 50], [22, 50], [23, 50], [21, 50], [20, 50], [19, 50], [17, 50], [19, 50], [20, 50]]), { takte: [10, 12], temp: [14, 26] })),
      geregelt(runde({ art: "hysterese", s1: 19, s2: 22 }, tag(12, [[24, 50], [23, 50], [21, 50], [20, 50]]), { takte: [10, 12], temp: [14, 26] })),
    ],
    caseNames: ["Auf und ab durch den Zwischenbereich", "Ein warmer Tag"],
    available: ["heaterOn", "heaterOff", "temperature", "nextTick", "dayRunning", "while", "if", "logic"],
    starter: py("while tag_laeuft():", "    warte()"),
    solution: py(
      "while tag_laeuft():",
      "    if temperatur() < 19:",
      "        heizung_an()",
      "    if temperatur() > 22:",
      "        heizung_aus()",
      "    warte()",
    ),
    hint: "Zwei Bedingungen mit je einem Befehl, kein sonst. Im Bereich dazwischen passiert nichts.",
    tips: [
      "Im Bereich zwischen den Schwellen soll die Heizung nichts ändern.",
      "Mit nur einer Schwelle würde die Heizung ständig umschalten. Zwei Schwellen mit Abstand heißen Hysterese.",
      "Zwei getrennte „wenn“ ohne „sonst“. Welcher Vergleich und welche Zahl gehören zu jedem, wenn bei genau 19 und 22 Grad nichts passiert?",
    ],
    check: {
      prompt: "Warum ist diese Heizung eine Regelung und keine Steuerung?",
      answer: "Sie wirkt auf die Temperatur, und die wird wieder gemessen.",
      distractors: [
        "Sie hat zwei Schwellen, eine Steuerung hat immer nur eine.",
        "Sie wird von einem Programm geschaltet und nicht von Hand.",
      ],
      explanation:
        "Beim Regeln wirkt die Ausgabe auf das zurück, was gemessen wird: Heizen ändert die Temperatur, und die entscheidet über das Heizen. Eine Lampe nach Uhrzeit ist dagegen eine Steuerung, denn sie ändert die Uhrzeit nicht.",
      misconception: "Jedes Programm mit Sensor und Schleife regelt",
    },
    requirements: { types: ["while", "if"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-hysterese-zaehler",
    title: "Wie oft schaltet die Heizung?",
    subtitle: "Zustand in einer Variable merken",
    description:
      "Die Heizung regelt wieder mit den Schwellen 19 und 22 Grad, und die Anzeige soll zeigen, wie oft sie seit Tagesbeginn eingeschaltet wurde. Abfragen kannst du die Heizung nicht, merke dir ihren Zustand also in einer Variable.",
    concept: "Zustandsvariable und Zähler gemeinsam",
    difficulty: 5,
    role: "challenge",
    setups: [
      geregelt(runde({ art: "hysterese-zaehler", s1: 19, s2: 22 }, tag(6, [[20, 50], [18, 50], [21, 50], [22, 50], [23, 50], [21, 50], [20, 50], [19, 50], [17, 50], [19, 50], [20, 50]]), { takte: [10, 12], temp: [14, 26] })),
      geregelt(runde({ art: "hysterese-zaehler", s1: 19, s2: 22 }, tag(8, [[25, 50], [24, 50], [23, 50]]), { takte: [10, 12], temp: [14, 26] })),
    ],
    caseNames: ["Zweimal eingeschaltet", "Nie eingeschaltet"],
    available: ["showValue", "heaterOn", "heaterOff", "temperature", "nextTick", "dayRunning", "while", "if", "set", "math", "logic"],
    starter: py("heizt = False", "einschaltungen = 0", "while tag_laeuft():", "    warte()"),
    solution: py(
      "heizt = False",
      "einschaltungen = 0",
      "while tag_laeuft():",
      "    if temperatur() < 19 and not heizt:",
      "        heizung_an()",
      "        heizt = True",
      "        einschaltungen = einschaltungen + 1",
      "    if temperatur() > 22 and heizt:",
      "        heizung_aus()",
      "        heizt = False",
      "    zeige(einschaltungen)",
      "    warte()",
    ),
    hint: "Zähle nur, wenn die Heizung tatsächlich von aus auf an wechselt. Dazu brauchst du die Variable heizt.",
    tips: [
      "Ein Takt unter 19 Grad bedeutet nicht automatisch ein neues Einschalten. Die Heizung kann schon laufen.",
      "Eine Variable merkt, ob die Heizung an ist. Gezählt wird nur beim Wechsel von aus auf an.",
      "Beim Einschalten ändern sich Heizung, Merker und Zähler, beim Ausschalten zwei davon. Welche zusätzliche Bedingung verhindert doppeltes Zählen?",
    ],
    check: {
      prompt: "Warum braucht der Zähler hier die Variable „heizt“?",
      answer: "Damit nur der Wechsel von aus auf an gezählt wird.",
      distractors: [
        "Damit jeder Takt unter 19 Grad mitgezählt wird.",
        "Damit die Heizung zwischen 19 und 22 Grad an bleibt.",
      ],
      explanation:
        "Die Hysterese selbst braucht keine Variable, die Heizung merkt sich ihren Zustand. Das Programm kann diesen Zustand aber nicht abfragen. Wer ihn zählen will, muss ihn in einer Variable mitführen.",
      misconception: "Ein Programm kann den Zustand eines Aktors jederzeit abfragen",
    },
    requirements: { types: ["while", "if", "set"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-tagesspanne",
    title: "Die Tagesspanne",
    subtitle: "Höchst- und Tiefstwert zusammen",
    description:
      "Die Anzeige soll in jedem Takt zeigen, wie weit die Temperaturen bisher auseinanderlagen, also Höchstwert minus Tiefstwert. Merke dir beide Werte und halte sie aktuell.",
    concept: "Zwei Zustandsvariablen und eine Rechnung daraus",
    difficulty: 5,
    role: "challenge",
    setups: [
      runde({ art: "spanne" }, tag(8, [[12, 50], [15, 50], [11, 50], [17, 50], [14, 50]]), { takte: [6, 9], temp: [-4, 26], tempSchritt: 5 }),
      runde({ art: "spanne" }, tag(14, [[5, 50], [4, 50], [6, 50]]), { takte: [6, 9], temp: [-4, 26], tempSchritt: 5 }),
    ],
    caseNames: ["Spanne wächst in Schüben", "Ein ruhiger Tag"],
    available: ["showValue", "temperature", "nextTick", "dayRunning", "while", "if", "set", "math", "logic"],
    starter: py("hoch = temperatur()", "tief = temperatur()", "while tag_laeuft():", "    warte()"),
    solution: py(
      "hoch = temperatur()",
      "tief = temperatur()",
      "while tag_laeuft():",
      "    if temperatur() > hoch:",
      "        hoch = temperatur()",
      "    if temperatur() < tief:",
      "        tief = temperatur()",
      "    zeige(hoch - tief)",
      "    warte()",
    ),
    hint: "Beide Werte starten mit dem ersten Messwert. Dann wird jeder bei Bedarf erneuert, bevor die Differenz angezeigt wird.",
    tips: [
      "Du pflegst zwei Variablen nebeneinander, eine für oben, eine für unten.",
      "Prüfe in jedem Takt beide Richtungen. Zeige danach die Differenz.",
      "Erst zwei getrennte Entscheidungen, dann rechnen und anzeigen, dann warte(). Welche Vergleiche brauchst du für oben und unten?",
    ],
    check: {
      prompt: "Angenommen, hoch und tief starten beide bei 0 und die Messwerte liegen zwischen 11 und 17 Grad. Was zeigt die Anzeige nach dem ersten Takt?",
      answer: "Die Temperatur selbst, denn tief bleibt bei 0.",
      distractors: [
        "0, denn im ersten Takt gibt es noch keine Spanne.",
        "Eine Fehlermeldung, denn tief passt zu keinem Wert.",
      ],
      explanation:
        "hoch wird durch den ersten Messwert ersetzt, tief aber nicht, weil kein Wert unter 0 liegt. Angezeigt wird also die Temperatur minus 0. Startet beides mit dem ersten Messwert, ist die Spanne richtig 0.",
      misconception: "Beliebige Startwerte beeinflussen die Anzeige nicht",
    },
    requirements: { types: ["while", "if", "set", "math"], extraRounds: 4, authoredCases: true },
  },
]);

export const hausTasks: Task[] = [...eingabeVerarbeitungAusgabe, ...regeln, ...merken];

// Kapitel 2 und 3 arbeiten mit Verläufen, die bei jedem Start neu ausfallen: Das Programm muss auf unbekannte Tage reagieren.
for (const task of [...regeln, ...merken]) task.variableWorld = true;
