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
      "Ein Smarthaus hat Sensoren und Aktoren. Ein Sensor misst etwas und liefert die Eingabe. Ein Aktor tut etwas und ist die Ausgabe, zum Beispiel die Lampe. Schalte die Lampe mit lampe_an() ein.",
    concept: "Aktor: ein Befehl schaltet etwas im Haus",
    difficulty: 1,
    setups: [ein({ art: "fest", fest: { lampe: true } }, [18, 50])],
    available: ["lampOn"],
    solution: py("lampe_an()"),
    hint: "Ein einziger Befehl genügt. Die Lampe ist ein Aktor.",
    tips: [
      "Suche im Vorrat den Befehl, der die Lampe betrifft.",
      "Der Befehl heißt lampe_an(). Er braucht keine Zahl in den Klammern.",
      "Schreibe nur diese eine Zeile. Das Haus führt sie aus und die Lampe leuchtet.",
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
      "Das Haus hat mehrere Aktoren, jeder hat seinen eigenen Befehl. Schalte die Lampe an und öffne das Fenster mit fenster_auf(). Die Reihenfolge ist egal.",
    concept: "Befehlsfolge: mehrere Aktoren schalten",
    difficulty: 1,
    setups: [ein({ art: "fest", fest: { lampe: true, fenster: true } }, [22, 60])],
    available: ["lampOn", "windowOpen"],
    solution: py("lampe_an()", "fenster_auf()"),
    hint: "Ein Befehl pro Aktor, einer nach dem anderen.",
    tips: [
      "Du brauchst zwei Befehle, für jeden Aktor einen.",
      "Der eine heißt lampe_an(), der andere fenster_auf().",
      "Schreibe beide untereinander. Das Programm führt sie von oben nach unten aus.",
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
      "Das Thermometer ist ein Sensor. temperatur() liefert den Messwert in Grad Celsius. Die Anzeige im Flur ist ein Aktor, zeige(zahl) lässt sie eine Zahl zeigen. Zeige die gemessene Temperatur an, egal wie warm es gerade ist.",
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
      "Frage den Sensor mit temperatur() und gib das Ergebnis an die Anzeige weiter.",
      "Eine Zeile reicht. Der Sensor steht innerhalb der Klammern von zeige().",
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
      "Ein Gast aus den USA möchte die Temperatur in Fahrenheit sehen. Multipliziere die Temperatur in Grad Celsius mit 9, teile durch 5 und addiere 32. Zeige das Ergebnis an. Die Rechnung ist die Verarbeitung zwischen Sensor und Anzeige.",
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
      "Nimm temperatur() mal 9, teile das durch 5 und addiere 32.",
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
      "Die Heizung soll angehen, wenn es kalt ist, also unter 19 Grad. Dein Programm vergleicht den Messwert mit dieser Schwelle. Nur wenn die Bedingung stimmt, führt es heizung_an() aus.",
    concept: "Verarbeitung: Messwert mit Schwellenwert vergleichen (wenn)",
    difficulty: 2,
    setups: [
      ein({ art: "heizung-kalt", s1: 19 }, [14, 60]),
      ein({ art: "heizung-kalt", s1: 19 }, [25, 60]),
      ein({ art: "heizung-kalt", s1: 19 }, [19, 60]),
    ],
    caseNames: ["14 Grad: kalt", "25 Grad: warm", "Genau 19 Grad"],
    available: ["heaterOn", "temperature", "if", "logic"],
    solution: py("if temperatur() < 19:", "    heizung_an()"),
    hint: "Die Heizung geht nur an, wenn der Messwert kleiner als 19 ist.",
    tips: [
      "Ohne Bedingung ginge die Heizung auch an einem warmen Tag an.",
      "Vergleiche temperatur() mit 19. Die Heizung soll bei weniger als 19 Grad laufen.",
      "Benutze „wenn temperatur() < 19“ und setze heizung_an() hinein.",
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
      "Das Licht soll an sein, wenn es dunkel ist, also bei einer Helligkeit unter 30, sonst aus. Die Lampe kann schon an oder aus sein, du weißt es nicht. Darum braucht dein Programm beide Fälle, lampe_an() und lampe_aus().",
    concept: "Verarbeitung: Entscheidung mit zwei Fällen (wenn, sonst)",
    difficulty: 2,
    setups: [
      ein({ art: "licht-dunkel", s1: 30 }, [20, 10], { lampe: true }),
      ein({ art: "licht-dunkel", s1: 30 }, [20, 80], { lampe: true }),
      ein({ art: "licht-dunkel", s1: 30 }, [20, 10]),
      ein({ art: "licht-dunkel", s1: 30 }, [20, 50]),
      ein({ art: "licht-dunkel", s1: 30 }, [20, 30], { lampe: true }),
    ],
    caseNames: [
      "Dunkel, Lampe schon an",
      "Hell, Lampe an",
      "Dunkel, Lampe aus",
      "Hell, Lampe aus",
      "Helligkeit genau 30, Lampe an",
    ],
    available: ["lampOn", "lampOff", "brightness", "if", "logic"],
    starter: py("if helligkeit() < 30:", "    lampe_an()"),
    solution: py("if helligkeit() < 30:", "    lampe_an()", "else:", "    lampe_aus()"),
    hint: "Ergänze zu der Bedingung einen zweiten Fall, der die Lampe ausschaltet.",
    tips: [
      "Was passiert, wenn die Lampe an ist und es hell wird?",
      "Eine Lampe, die schon an ist, geht nicht von selbst aus. Du musst sie ausschalten.",
      "Hänge an die Bedingung ein „sonst“ an und rufe dort lampe_aus() auf.",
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
      "Das Fenster steht offen. Der Regensensor meldet mit regen() wahr oder falsch. Wenn es regnet, muss das Fenster zu. Ist es trocken, bleibt es offen.",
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
      "Du brauchst nur einen Fall: Es regnet, dann Fenster zu.",
      "Schreibe regen() direkt hinter „wenn“. Dann kommt fenster_zu().",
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
      "Die Anzeige im Flur soll das Wetter in einem Wort zeigen. Bei Regen steht dort Regen, sonst trocken. Einen Text zeigst du mit zeige_text(\"...\"), er steht in Anführungszeichen.",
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
      "Schreibe die Wörter genau so in Anführungszeichen, wie sie in der Aufgabe stehen.",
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
      "Das Haus hat mehrere Regeln zugleich. Die Lampe soll bei Dunkelheit an sein (Helligkeit unter 30), die Heizung bei Kälte (Temperatur unter 19). Beide Regeln hängen nicht voneinander ab. Schreibe für jede eine eigene Bedingung.",
    concept: "Zwei unabhängige Regeln: zwei Sensoren, zwei Aktoren",
    difficulty: 3,
    role: "transfer",
    setups: [
      ein({ art: "kombi-licht-heizung", s1: 30, s2: 19 }, [15, 10]),
      ein({ art: "kombi-licht-heizung", s1: 30, s2: 19 }, [15, 80]),
      ein({ art: "kombi-licht-heizung", s1: 30, s2: 19 }, [24, 10]),
      ein({ art: "kombi-licht-heizung", s1: 30, s2: 19 }, [24, 80]),
    ],
    caseNames: ["Dunkel und kalt", "Hell und kalt", "Dunkel und warm", "Hell und warm"],
    available: ["lampOn", "heaterOn", "brightness", "temperature", "if", "logic"],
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
      "Die erste Bedingung vergleicht helligkeit() mit 30, die zweite temperatur() mit 19.",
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
      "Die Anzeige soll die Temperatur in drei Stufen beschreiben. Unter 15 Grad steht kalt, ab 25 Grad steht heiß, dazwischen steht warm. Im Zweig „sonst“ darf eine weitere Entscheidung stehen. Sie wird nur geprüft, wenn die erste Bedingung nicht gestimmt hat.",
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
    ],
    caseNames: ["8 Grad", "Genau 15 Grad", "21 Grad", "24 Grad", "Genau 25 Grad", "31 Grad"],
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
      "Beginne mit „unter 15“. Im Zweig „sonst“ folgt eine zweite Entscheidung mit „unter 25“.",
      "Erst temperatur() < 15 prüfen. Im Zweig sonst folgt die zweite Entscheidung, die entweder warm oder heiß zeigt. Die Texte stehen jeweils in Anführungszeichen, zum Beispiel zeige_text(\"kalt\").",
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
      "Im Haus läuft die Zeit in Takten, zum Beispiel stündlich. Mit warte() geht das Haus zum nächsten Takt. Eine Steuerschleife wiederholt die Arbeit, solange tag_laeuft() wahr ist. Die Heizung soll den ganzen Tag an sein. Wie viele Takte der Tag hat, weißt du vorher nicht.",
    concept: "Steuerschleife: solange der Tag läuft, tun und warten",
    difficulty: 2,
    setups: [
      runde({ art: "fest", fest: { heizung: true } }, tag(8, [[18, 50], [18, 50], [18, 50], [18, 50]]), { takte: [4, 8], temp: [14, 22] }),
      runde({ art: "fest", fest: { heizung: true } }, tag(6, [[16, 50], [16, 50], [16, 50], [16, 50], [16, 50], [16, 50], [16, 50]]), { takte: [4, 8], temp: [14, 22] }),
    ],
    caseNames: ["Ein Tag mit 4 Takten", "Ein Tag mit 7 Takten"],
    available: ["heaterOn", "nextTick", "dayRunning", "while"],
    starter: py("while tag_laeuft():", "    warte()"),
    solution: py("heizung_an()", "while tag_laeuft():", "    warte()"),
    hint: "Die Heizung bleibt an, wenn du sie einmal einschaltest. Die Schleife sorgt nur dafür, dass der ganze Tag durchläuft.",
    tips: [
      "Die Schleife steht schon da. Was fehlt noch, damit die Heizung läuft?",
      "Schalte die Heizung ein, bevor oder während der Tag läuft.",
      "Setze heizung_an() vor die Schleife. Der Aktor behält seinen Zustand, auch wenn warte() zum nächsten Takt geht.",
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
      "Die Anzeige soll in jedem Takt die aktuelle Temperatur zeigen. Messen, anzeigen, warten, das ist der Rhythmus einer Steuerschleife. Der Sensor muss in jedem Durchlauf neu gefragt werden.",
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
      "Zuerst zeige(temperatur()), danach warte(). Beides gehört in die Schleife.",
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
      "Jetzt steuert dein Programm das Licht über den ganzen Tag. In jedem Takt prüft es die Helligkeit. Unter 30 soll die Lampe an sein, sonst aus. Der Rahmen mit tag_laeuft() und warte() ist schon da.",
    concept: "Steuerschleife mit Bedingung und zwei Fällen",
    difficulty: 2,
    setups: [
      runde({ art: "licht-dunkel", s1: 30 }, tag(8, [[15, 10], [16, 45], [18, 80], [17, 25], [16, 30], [14, 5]]), ZUFALL_TAG),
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
      "Eine Steuerschleife kann mehrere Regeln gleichzeitig erledigen. Die Lampe soll bei Helligkeit unter 30 an sein, die Heizung bei einer Temperatur unter 19. Alles andere ist aus. Beide Regeln stehen in derselben Schleife.",
    concept: "Mehrere Regeln in einer Steuerschleife",
    difficulty: 3,
    setups: [
      runde({ art: "kombi-licht-heizung", s1: 30, s2: 19 }, tag(7, [[15, 10], [18, 40], [21, 25], [22, 70], [17, 20], [19, 31]]), ZUFALL_TAG),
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
      "Zuerst die Lampe mit wenn und sonst, dann die Heizung mit wenn und sonst, am Ende warte().",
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
      "Das Fenster soll nur offen sein, wenn es nicht regnet (regen()) und nicht kalt ist. Es muss also zu sein bei Regen oder bei einer Temperatur unter 10 Grad. Mit or verbindest du zwei Bedingungen. Die Verbindung stimmt, wenn mindestens eine Bedingung stimmt.",
    concept: "Bedingungen mit or verknüpfen",
    difficulty: 3,
    setups: [
      runde({ art: "fenster-regen-kalt", s1: 10 }, tag(9, [[15, 60], [14, 60, "r"], [8, 60], [12, 60], [9, 60, "r"], [10, 60]]), ZUFALL_KALT),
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
      "Verbinde „es regnet“ und „unter 10 Grad“ mit or. Im anderen Fall ist das Fenster auf.",
      "Eine Bedingung mit or, ein Zweig zum Schließen und ein Zweig zum Öffnen. Achte auf den Randfall genau 10 Grad.",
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
    requirements: { types: ["while", "if", "logic"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-licht-bewegung",
    title: "Licht nur bei Bewegung im Dunkeln",
    subtitle: "Bedingungen mit und verbinden",
    description:
      "Das Licht im Flur soll nur angehen, wenn sich jemand bewegt und es dunkel ist, also bei Helligkeit unter 40. Mit and verbindest du zwei Bedingungen. Die Verbindung stimmt nur, wenn beide Bedingungen stimmen. Sonst ist die Lampe aus.",
    concept: "Bedingungen mit and verknüpfen",
    difficulty: 3,
    setups: [
      runde({ art: "licht-bewegung", s1: 40 }, tag(17, [[18, 20, "b"], [18, 20], [18, 70, "b"], [17, 35, "b"], [17, 50], [16, 30], [16, 40, "b"]]), ZUFALL_TAG),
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
      "Das Licht braucht zwei Dinge zugleich: Bewegung und Dunkelheit.",
      "bewegung() ist schon wahr oder falsch, die Helligkeit vergleichst du mit 40.",
      "Beide Teile der Bedingung stehen mit and verbunden in einer einzigen Entscheidung. Der Fall sonst schaltet aus.",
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
    requirements: { types: ["while", "if", "logic"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-alarm-nacht",
    title: "Alarm bei offener Tür in der Nacht",
    subtitle: "Klammern bei und sowie oder",
    description:
      "Der Alarm soll angehen, wenn nachts die Tür (tuer_offen()) offen steht. Nachts heißt vor 6 Uhr oder ab 22 Uhr. Du brauchst and und or in einer Bedingung. Die Klammern zeigen, was zusammengehört. uhrzeit() liefert die volle Stunde.",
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
      "Fasse „vor 6 Uhr oder ab 22 Uhr“ mit Klammern zusammen und verbinde das mit der Tür durch and.",
      "Die Nacht ist eine Klammer mit zwei Zeitvergleichen, dazu kommt die Tür mit and. Beide Fälle, Alarm an und Alarm aus, brauchen einen Zweig.",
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
    requirements: { types: ["while", "if", "logic"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-nachtruhe",
    title: "Nachtruhe für die Lampe",
    subtitle: "Schwelle und Uhrzeit zusammen",
    description:
      "Ab 21 Uhr ist Nachtruhe, dann soll die Lampe aus sein, auch wenn es dunkel ist. Vorher gilt die alte Regel: Die Lampe ist an, wenn die Helligkeit unter 40 liegt. Hier arbeiten ein Sensorwert und die Uhrzeit zusammen.",
    concept: "Zwei Sensoren in einer Bedingung (and)",
    difficulty: 3,
    setups: [
      runde({ art: "licht-nachtruhe", s1: 40, s2: 21 }, tag(18, [[15, 60], [14, 30], [13, 20], [13, 10], [12, 10], [11, 5]]), { takte: [7, 8], temp: [12, 22], start: [15, 16] }),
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
      "Verbinde „Helligkeit unter 40“ und „Uhrzeit vor 21“ mit and.",
      "Welche zwei Dinge müssen gleichzeitig stimmen, damit die Lampe an sein darf? Verbinde sie in einer Bedingung.",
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
    requirements: { types: ["while", "if", "logic"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-ampel-tag",
    title: "Temperaturanzeige in drei Stufen",
    subtitle: "Stufen in der Steuerschleife",
    description:
      "Die Anzeige zeigt in jedem Takt ein Wort. Unter 15 Grad steht kalt, ab 25 Grad steht heiß, dazwischen steht warm. Baue die Stufen aus dem ersten Kapitel in eine Steuerschleife ein.",
    concept: "Mehrstufige Entscheidung in der Schleife",
    difficulty: 3,
    role: "transfer",
    setups: [
      runde({ art: "ampel-temp", s1: 15, s2: 25 }, tag(6, [[8, 20], [12, 30], [15, 40], [19, 50], [24, 60], [25, 70], [29, 80], [31, 80]]), { takte: [7, 9], temp: [8, 32], tempSchritt: 5 }),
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
      "kalt unter 15, im Zweig sonst warm unter 25, dort im Zweig sonst heiß.",
      "Die Entscheidungen stehen in der Schleife, dahinter folgt warte().",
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
      "Tagsüber, also von 6 Uhr bis einschließlich 21 Uhr (die Stunde 21 gehört noch zum Tag), soll die Heizung bei einer Temperatur unter 19 Grad laufen. Nachts reicht es, wenn sie unter 16 Grad anspringt. Zuerst entscheidet die Uhrzeit, welche Schwelle gilt. Danach entscheidet der Messwert.",
    concept: "Verschachtelte Bedingung: erst die Zeit, dann der Messwert",
    difficulty: 4,
    role: "challenge",
    setups: [
      runde({ art: "heizung-plan", s1: 19, s2: 16 }, tag(3, [[15, 5], [17, 5], [16, 5], [18, 20], [20, 40], [17, 60], [18, 70]]), ZUFALL_NACHT),
      runde({ art: "heizung-plan", s1: 19, s2: 16 }, tag(19, [[18, 30], [17, 20], [20, 10], [15, 5], [16, 5]]), ZUFALL_NACHT),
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
      "Entscheide zuerst, ob es Tag ist. In jedem der beiden Zweige steht dann eine Temperaturabfrage mit eigener Schwelle.",
      "Die äußere Bedingung fragt nach dem Tag, die inneren vergleichen die Temperatur mit der jeweiligen Schwelle. Achte auf die Grenze bei 21 und 22 Uhr.",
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
      "Jetzt steuerst du das ganze Haus in einer Schleife. Die Lampe geht an, wenn sich jemand im Dunkeln (unter 40) bewegt. Das Fenster ist zu bei Regen oder unter 10 Grad. Die Heizung läuft unter 19 Grad. Lampe und Heizung sind sonst aus, das Fenster ist sonst auf.",
    concept: "Mehrere Regeln, Sensoren und Aktoren in einer Steuerschleife",
    difficulty: 4,
    role: "transfer",
    setups: [
      runde({ art: "kombi-haus", s1: 40, s2: 10, s3: 19 }, tag(8, [[8, 20, "b"], [12, 60, "r"], [15, 30, "b"], [20, 80], [18, 35, "br"], [9, 70]]), { takte: [7, 10], temp: [6, 24], tempSchritt: 4 }),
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
      "Jeder Aktor bekommt eine Entscheidung mit wenn und sonst.",
      "Jeder Aktor braucht seine eigene Entscheidung mit wenn und sonst. Alle drei stehen untereinander in der Schleife, am Ende kommt warte().",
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
    requirements: { types: ["while", "if", "logic"], extraRounds: 4, authoredCases: true },
  },
]);

// ------------------------------------------------------------------ Kapitel 3

const merken = worldTasks("haus", "welt-haus-merken", [
  {
    id: "haus-zaehler-tuer",
    title: "Takte zählen",
    subtitle: "Der erste Zähler",
    description:
      "Bisher hat dein Programm in jedem Takt neu entschieden. Manchmal muss es sich aber etwas merken, zum Beispiel wie oft etwas vorgekommen ist. Dafür gibt es eine Variable, einen Zähler. Zeige in jedem Takt an, in wie vielen Takten die Tür bisher offen stand. Zeige den Stand, nachdem du den Takt geprüft hast.",
    concept: "Zähler: eine Variable, die über die Takte hinweg erhalten bleibt",
    difficulty: 3,
    setups: [
      runde({ art: "zaehler-tuer" }, tag(8, [[15, 50, "t"], [15, 50, "t"], [16, 50], [17, 50, "t"], [17, 50]]), { takte: [6, 9], temp: [10, 25] }),
      runde({ art: "zaehler-tuer" }, tag(10, [[20, 60], [21, 60], [21, 60]]), { takte: [6, 9], temp: [10, 25] }),
    ],
    caseNames: ["Die Tür geht mehrmals auf", "Die Tür bleibt zu"],
    available: ["showValue", "doorOpen", "nextTick", "dayRunning", "while", "if", "set", "math"],
    starter: py("anzahl = 0", "while tag_laeuft():", "    warte()"),
    solution: py(
      "anzahl = 0",
      "while tag_laeuft():",
      "    if tuer_offen():",
      "        anzahl = anzahl + 1",
      "    zeige(anzahl)",
      "    warte()",
    ),
    hint: "Der Zähler startet vor der Schleife bei 0 und wird in den passenden Takten um 1 größer.",
    tips: [
      "Du brauchst einen Wert, der von Takt zu Takt erhalten bleibt, eine Variable.",
      "Zähle um 1 hoch, wenn die Tür in diesem Takt offen ist. Zeige den Zähler in jedem Takt an.",
      "Das Hochzählen steht in der Bedingung zur Tür. Die Anzeige kommt danach, in jedem Takt, aber noch vor warte().",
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
      "Die Anzeige soll in jedem Takt die höchste Temperatur zeigen, die bis dahin gemessen wurde. Dazu merkt sich dein Programm den bisherigen Höchstwert und ersetzt ihn, sobald ein größerer Wert kommt. Der Startwert steht schon im Starter. Überlege, welcher Wert tiefer liegt als jede Messung.",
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
      "Wenn der aktuelle Messwert größer ist als der bisherige Höchstwert, wird er der neue Höchstwert.",
      "if temperatur() > hoechst, dann hoechst = temperatur(). Danach zeige(hoechst) und warte().",
    ],
    check: {
      prompt: "Warum startet der Höchstwert hier bei −50 und nicht bei 0?",
      answer: "Damit auch ein Tag unter 0 Grad stimmt, denn jeder echte Messwert ist größer als −50.",
      distractors: [
        "Weil −50 die kleinste Zahl ist, die Python kennt.",
        "Weil die Heizung sonst nie anginge.",
      ],
      explanation:
        "Der Startwert muss kleiner sein als jeder mögliche Messwert. Bei 0 bliebe an einem Frosttag 0 stehen, obwohl nie 0 Grad gemessen wurde.",
      misconception: "Ein Höchstwert kann immer bei 0 beginnen",
    },
    requirements: { types: ["while", "if", "set"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-tiefstwert",
    title: "Der Tiefstwert",
    subtitle: "Mit dem ersten Messwert beginnen",
    description:
      "Jetzt soll die Anzeige in jedem Takt die tiefste Temperatur zeigen, die bis dahin gemessen wurde. Einen Startwert zu erfinden ist riskant. Überlege, welcher Wert sicher zu den Messwerten passt, und lege ihn fest, bevor die Schleife läuft.",
    concept: "Tiefstwert: Startwert aus der ersten Messung",
    difficulty: 3,
    setups: [
      runde({ art: "tiefst" }, tag(10, [[12, 50], [9, 50], [11, 50], [7, 50], [8, 50]]), { takte: [6, 9], temp: [-4, 28], tempSchritt: 4 }),
      runde({ art: "tiefst" }, tag(12, [[22, 50], [24, 50], [27, 50], [25, 50]]), { takte: [6, 9], temp: [-4, 28], tempSchritt: 4 }),
    ],
    caseNames: ["Ein Tag, der abkühlt", "Ein Tag, der wärmer wird"],
    available: ["showValue", "temperature", "nextTick", "dayRunning", "while", "if", "set", "logic"],
    starter: py("while tag_laeuft():", "    warte()"),
    solution: py(
      "tief = temperatur()",
      "while tag_laeuft():",
      "    if temperatur() < tief:",
      "        tief = temperatur()",
      "    zeige(tief)",
      "    warte()",
    ),
    hint: "Welcher Messwert ist sicher ein echter Wert, und wann kannst du ihn lesen?",
    tips: [
      "Ein erfundener Startwert kann falsch sein. Welcher Wert ist sicher ein echter Messwert?",
      "Der Startwert gehört vor die Schleife und muss gemessen sein.",
      "In der Schleife ersetzt du den gemerkten Wert nur, wenn der neue Messwert kleiner ist. Danach zeigst du ihn an.",
    ],
    check: {
      prompt: "Der Tiefstwert startet bei 0. Was geht an einem Tag mit 12 bis 27 Grad schief?",
      answer: "Die Anzeige zeigt immer 0, obwohl nie 0 Grad gemessen wurde.",
      distractors: [
        "Die Anzeige zeigt immer 27, den höchsten Wert.",
        "Das Programm bricht mit einer Fehlermeldung ab.",
      ],
      explanation:
        "Ein Startwert, der kleiner ist als alle Messwerte, wird nie ersetzt. Beim Tiefstwert muss der Start größer als alle Messwerte sein, oder man nimmt den ersten Messwert selbst.",
      misconception: "Der Startwert eines Tiefstwerts darf beliebig gewählt werden",
    },
    requirements: { types: ["while", "if", "set"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-mittelwert",
    title: "Der Mittelwert",
    subtitle: "Summe und Anzahl merken",
    description:
      "Die Anzeige soll in jedem Takt den Mittelwert aller bisherigen Temperaturen zeigen. Der Mittelwert ist die Summe der Messwerte geteilt durch ihre Anzahl. Dein Programm muss sich also zwei Dinge merken, die Summe und die Anzahl. Du musst nicht runden. Die Anzeige zeigt auch Kommazahlen, höchstens zwei Nachkommastellen.",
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
      "Zwei Variablen laufen mit: Summe und Anzahl.",
      "In jedem Takt zählst du den Messwert zur Summe und 1 zur Anzahl.",
      "Zeige summe / anzahl an, nachdem beide erhöht wurden.",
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
      "Die Anzeige soll in jedem Takt zeigen, um wie viel die Temperatur seit dem Takt davor gestiegen oder gefallen ist. Ein Rückgang ergibt eine negative Zahl. Im ersten Takt gibt es noch keinen Takt davor, dort zeigt die Anzeige 0.",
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
      "Zeige zuerst den Unterschied zwischen dem neuen und dem gemerkten Wert. Dann erneuere die Variable.",
      "Die Reihenfolge im Takt: erst die Änderung anzeigen, dann den Wert für den nächsten Takt merken.",
    ],
    check: {
      prompt: "Wann muss „letzte“ aktualisiert werden?",
      answer: "Nachdem die Differenz angezeigt wurde, sonst ergibt jede Differenz 0.",
      distractors: [
        "Vor der Anzeige, damit „letzte“ immer aktuell ist.",
        "Nur im ersten Takt, danach bleibt der Wert gleich.",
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
      "Der Bewegungsmelder meldet in jedem Takt, ob jemand da ist. Eine Person, die drei Takte im Flur steht, soll nur einmal zählen. Zähle also nur, wenn die Bewegung neu beginnt, wenn sie im Takt davor also nicht da war. Dafür gibt es not: „not vorher“ ist wahr, wenn vorher falsch war. Vor dem ersten Takt war niemand da. Zeige die Zahl der Besucher in jedem Takt an.",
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
      "Zwei Variablen helfen: der Zähler und die Bewegung im Takt davor.",
      "Zähle, wenn bewegung() wahr ist und vorher falsch war. Mit not drehst du wahr und falsch um. Am Ende des Takts merkst du dir den neuen Wert.",
      "Zwei Dinge in jedem Takt: Erst prüfen, ob die Bewegung neu ist und dann zählen. Danach den aktuellen Wert für „vorher“ merken, bevor du anzeigst.",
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
    id: "haus-besucher-alarm",
    title: "Zu viele Gäste",
    subtitle: "Zählerstand löst den Alarm aus",
    description:
      "Das Haus soll mit der Zahl der Besucher arbeiten. Zähle die Besucher wie im Level davor und zeige die Zahl an. Sobald der dritte Besucher gekommen ist, geht der Alarm an und bleibt an.",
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
      "Prüfe nach dem Zählen, ob der Zähler schon 3 erreicht hat.",
      "Der Alarm geht an, sobald der Zählerstand 3 erreicht ist. Wieder ausschalten musst du ihn nicht.",
    ],
    check: {
      prompt: "Der Zähler steht auf 3. Im nächsten Takt kommt niemand. Was macht der Alarm?",
      answer: "Er bleibt an, denn ein Aktor behält seinen Zustand, bis ein Befehl ihn ändert.",
      distractors: [
        "Er geht aus, denn es ist kein dritter Besucher mehr da.",
        "Er blinkt, denn der Zähler hat sich nicht geändert.",
      ],
      explanation:
        "Der Zählerstand sinkt nie. Und weil kein Befehl den Alarm ausschaltet, bleibt er an. Der Aktor selbst ist hier ein Gedächtnis.",
      misconception: "Ein Aktor schaltet sich zurück, wenn nichts Neues passiert",
    },
    requirements: { types: ["while", "if", "set"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-alarm-merker",
    title: "Der Alarm bleibt",
    subtitle: "Der Aktor merkt sich seinen Zustand",
    description:
      "Wenn die Tür einmal offen stand, soll der Alarm angehen und an bleiben, bis der Tag endet. Auch dann, wenn die Tür wieder zu ist. Du brauchst dafür keine Variable. Überlege, was der Aktor selbst schon merkt.",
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
      "Überlege: Was passiert im Takt mit geschlossener Tür, wenn du dort gar nichts schreibst?",
    ],
    check: {
      prompt: "Warum darf hier kein „sonst alarm_aus()“ stehen?",
      answer: "Weil der Alarm sonst im nächsten Takt mit geschlossener Tür wieder ausginge.",
      distractors: [
        "Weil „sonst“ in einer Schleife nicht erlaubt ist.",
        "Weil der Alarm nur mit einem sonst-Zweig angeht.",
      ],
      explanation:
        "Ein „sonst“ ist ein Befehl für alle Takte ohne offene Tür. Er würde den Alarm genau dann ausschalten, wenn er angeblich bleiben soll.",
      misconception: "Zu jeder Bedingung gehört ein sonst",
    },
    requirements: { types: ["while", "if"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-hysterese",
    title: "Heizung mit zwei Schwellen",
    subtitle: "Hysterese: nicht ständig schalten",
    description:
      "Eine Heizung, die bei 19 Grad an- und bei 19 Grad ausgeht, würde ständig schalten. Besser sind zwei Schwellen. Unter 19 Grad geht sie an, über 22 Grad geht sie aus. Dazwischen bleibt sie, wie sie ist. Das heißt Hysterese.",
    concept: "Hysterese: zwei Schwellen, dazwischen bleibt der Zustand",
    difficulty: 4,
    setups: [
      runde({ art: "hysterese", s1: 19, s2: 22 }, tag(6, [[20, 50], [18, 50], [20, 50], [21, 50], [23, 50], [22, 50], [21, 50], [18, 50], [19, 50], [20, 50]]), { takte: [10, 12], temp: [14, 26], tempSchritt: 3 }),
      runde({ art: "hysterese", s1: 19, s2: 22 }, tag(12, [[24, 50], [23, 50], [21, 50], [20, 50]]), { takte: [10, 12], temp: [14, 26], tempSchritt: 3 }),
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
      "Schalte unter der unteren Schwelle ein und über der oberen aus, dazwischen keinen Befehl.",
      "Zwei getrennte Bedingungen ohne sonst: Eine schaltet unter der unteren Schwelle ein, die andere über der oberen aus.",
    ],
    check: {
      prompt: "Es sind 20 Grad, die Heizung war an. Was tut die Regel mit zwei Schwellen?",
      answer: "Die Heizung bleibt an, denn 20 liegt zwischen den Schwellen.",
      distractors: [
        "Die Heizung geht aus, denn es ist über 19 Grad.",
        "Die Heizung geht aus und wieder an, um die Temperatur zu halten.",
      ],
      explanation:
        "Zwischen den Schwellen schaltet die Regel nicht. Dadurch heizt sie weiter bis 22 Grad und springt nicht jedes Mal an und aus, wenn die Temperatur um 19 Grad schwankt.",
      misconception: "Eine Heizung muss genau bei der Schwelle umschalten",
    },
    requirements: { types: ["while", "if"], extraRounds: 4, authoredCases: true },
  },
  {
    id: "haus-hysterese-zaehler",
    title: "Wie oft schaltet die Heizung?",
    subtitle: "Zustand in einer Variable merken",
    description:
      "Die Anzeige soll zeigen, wie oft die Heizung seit Tagesbeginn eingeschaltet wurde. Die Heizung arbeitet mit der Hysterese von 19 und 22 Grad. Weil du zählen willst, musst du selbst wissen, ob sie gerade an ist. Merke dir den Zustand in einer Variable.",
    concept: "Zustandsvariable und Zähler gemeinsam",
    difficulty: 5,
    role: "challenge",
    setups: [
      runde({ art: "hysterese-zaehler", s1: 19, s2: 22 }, tag(6, [[20, 50], [18, 50], [20, 50], [21, 50], [23, 50], [22, 50], [21, 50], [18, 50], [19, 50], [20, 50]]), { takte: [10, 12], temp: [14, 26], tempSchritt: 3 }),
      runde({ art: "hysterese-zaehler", s1: 19, s2: 22 }, tag(8, [[25, 50], [24, 50], [23, 50]]), { takte: [10, 12], temp: [14, 26], tempSchritt: 3 }),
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
      "Beim Einschalten brauchst du drei Dinge: Heizung an, Zustand merken, Zähler erhöhen. Beim Ausschalten entsprechend zwei.",
    ],
    check: {
      prompt: "Warum braucht der Zähler hier die Variable „heizt“?",
      answer: "Damit nur gezählt wird, wenn die Heizung wirklich von aus auf an wechselt.",
      distractors: [
        "Damit der Zähler in jedem Takt unter 19 Grad um 1 steigt.",
        "Damit die Hysterese überhaupt funktioniert.",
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
      "Die Anzeige soll in jedem Takt zeigen, wie weit die Temperaturen bisher auseinanderlagen, also den Höchstwert minus den Tiefstwert. Dein Programm merkt sich beide Werte und aktualisiert sie in jedem Takt.",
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
      "Zwei getrennte Entscheidungen, eine für oben und eine für unten. Erst danach rechnest du und zeigst an, dann warte().",
    ],
    check: {
      prompt: "Warum startet hier „hoch“ mit dem ersten Messwert statt mit −50?",
      answer: "Damit die Spanne im ersten Takt 0 ist und nicht durch einen erfundenen Startwert verfälscht wird.",
      distractors: [
        "Weil −50 für den Höchstwert zu klein wäre und Python einen Fehler meldet.",
        "Weil man den Höchstwert nicht ohne den Tiefstwert berechnen kann.",
      ],
      explanation:
        "Mit 100 als Höchstwert und −50 als Tiefstwert ergäbe der erste Takt 150 statt 0. Der erste Messwert ist zugleich Höchst- und Tiefstwert, die Spanne ist 0.",
      misconception: "Beliebige Startwerte beeinflussen die Anzeige nicht",
    },
    requirements: { types: ["while", "if", "set", "math"], extraRounds: 4, authoredCases: true },
  },
]);

export const hausTasks: Task[] = [...eingabeVerarbeitungAusgabe, ...regeln, ...merken];

// Kapitel 2 und 3 arbeiten mit Verläufen, die bei jedem Start neu ausfallen: Das Programm muss auf unbekannte Tage reagieren.
for (const task of [...regeln, ...merken]) task.variableWorld = true;
