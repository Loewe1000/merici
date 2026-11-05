/**
 * Das versteckte Kapitel „Nutria-Werkstatt“: je ein spielbares Beispiellevel für jede neue Mechanik aus
 * docs/NUTRIA_MECHANIKEN.md (Schritt 3 des Umbauplans). Es gehört nicht zum Kurs: kein Eintrag in `chapters`,
 * nicht in `tasks`/`TASKS` (also kein Lernstand, kein Freies Üben, keine Kursreihenfolge). Erreichbar über
 * `/?task=<id>` und für Lehrkräfte über die Aufgabensuche der Ansicht „Ausprobieren“.
 *
 * Die Level sind Dokumente des Levelformats (`docs/LEVELFORMAT.md`), also lesbarer Text mit Karte, und werden
 * hier in Aufgaben umgewandelt. Alle Welten sind fest (kein Zufall). Die Texte folgen docs/AUFGABENTEXTE.md.
 */
import { levelZuTask } from "./levelFormat/convert.ts";
import type { GartenLevel } from "./levelFormat/schema.ts";
import type { Task } from "./engine.ts";

export const NUTRIA_WERKSTATT_KAPITEL = "nutria-werkstatt";
export const NUTRIA_WERKSTATT_TITEL = "Nutria-Werkstatt";

const gemeinsam = { format: 1, welt: "garten", rolle: "kern" } as const;

/**
 * Die Beispiellevel zeigen eine Mechanik, sie fragen nichts ab: Das Startprogramm ist die Musterlösung, also genügt
 * „Start“, um die Mechanik zu sehen. Die Musterlösung bleibt als eigene Angabe erhalten und ist die Grundlage der Prüfungen.
 */
const beispiele: GartenLevel[] = [
  {
    ...gemeinsam,
    id: "nutria-schilfbruecke",
    title: "Die Schilfbrücke",
    description:
      "Nutrotto soll zur Fahne am anderen Ufer. Der Fluss ist nur an einer Stelle zu überbrücken: Dort wächst Schilf am Ufer. „Brücke bauen“ legt eine Brücke auf das Wasserfeld direkt vor Nutrotto, aber nur, wo Schilf wächst. Die Schilfbrücke trägt nur einmal: Sobald Nutrotto sie verlässt, sinkt sie wieder.",
    concept: "Befehlsfolge mit Brücke",
    difficulty: 2,
    blocks: ["move", "left", "right", "build", "repeat"],
    solution:
      "right()\nfor _ in range(2):\n    move()\nleft()\nmove()\nbuild()\nfor _ in range(4):\n    move()",
    hint: "Das Schilf zeigt, wo die Brücke hin darf.",
    tips: [
      "Schau dir das Wasser genau an: Nur ein Wasserfeld hat Schilf.",
      "Nutrotto muss direkt vor dem Wasserfeld mit Schilf stehen und dorthin schauen, bevor {er} baut.",
      "Erst bis zur Zeile mit dem Schilf gehen, dann zum Wasser drehen und bauen. Danach führt die Brücke zur Fahne.",
    ],
    runden: [
      {
        name: "Fluss mit Schilf",
        karte: [
          "~~~~~~~~",
          "~>.~...~",
          "~..~...~",
          "~..=..F~",
          "~..~...~",
          "~~~~~~~~",
        ],
      },
    ],
  },
  {
    ...gemeinsam,
    id: "nutria-jungtiere-nest",
    title: "Jungtiere ins Nest",
    description:
      "Drei Jungtiere sitzen nebeneinander am Weg, links daneben liegt das Nest. „sammeln“ nimmt das Jungtier auf, auf dessen Feld Nutrotto steht, und setzt es auf {sein}en Rücken (höchstens 3). Im Nest setzt „ablegen“ alle ab.",
    concept: "Wiederholung: hin und zurück",
    difficulty: 2,
    blocks: ["move", "left", "collect", "putDown", "repeat"],
    solution:
      "for _ in range(3):\n    move()\n    collect()\nleft()\nleft()\nfor _ in range(4):\n    move()\nput_down()",
    hint: "Das Muster „vorwärts, sammeln“ kommt dreimal vor.",
    tips: [
      "Nutrotto sammelt, was auf {sein}em eigenen Feld sitzt, nicht was vor {ihm} liegt.",
      "Die drei Jungtiere sitzen nebeneinander: Dasselbe Muster dreimal, das spart Blöcke.",
      "Zum Ablegen muss Nutrotto im Nest stehen. {Er} dreht sich um und läuft den ganzen Weg zurück.",
    ],
    runden: [
      {
        name: "Drei Jungtiere",
        karte: ["~~~~~~~~", "~N>123.~", "~~~~~~~~"],
        erwartet: { position: false, babiesInNest: "all" },
      },
    ],
  },
  {
    ...gemeinsam,
    id: "nutria-bau",
    title: "Durch den Bau",
    description:
      "Nutrotto will zur Fahne auf der anderen Insel. Dazwischen ist nur Wasser, aber ein Bau verbindet beide Inseln: Wer in ein Erdloch läuft, kommt am gleichen Erdloch der anderen Insel heraus und schaut dorthin, wohin sich dessen Öffnung richtet. Das hintere Loch öffnet sich nach unten.",
    concept: "Wege planen",
    difficulty: 3,
    blocks: ["move", "right", "repeat"],
    ablenker: ["right"],
    solution: "for _ in range(5):\n    move()",
    hint: "Beim Herauskommen schaut Nutrotto dorthin, wohin sich das Loch öffnet.",
    tips: [
      "Ein Bau hat zwei Eingänge mit gleicher Farbe. Wer den einen betritt, kommt am anderen heraus.",
      "Nach dem Herauskommen schaut Nutrotto dorthin, wohin sich das Erdloch öffnet. Die Rampe zeigt es.",
      "Sieh auf der anderen Insel nach, wo die Fahne liegt. Muss sich Nutrotto überhaupt noch drehen?",
    ],
    runden: [
      {
        name: "Zwei Inseln",
        karte: [
          "~~~~~~~~",
          "~>..A~~~",
          "~~~~~~~~",
          "~~~A~~~~",
          "~~~.~~~~",
          "~~~F~~~~",
          "~~~~~~~~",
        ],
        baue: [{ id: "A", oeffnungen: ["W", "S"] }],
      },
    ],
  },
  {
    ...gemeinsam,
    id: "nutria-riegelruebe",
    title: "Die Riegelrübe",
    description:
      "Ein Steintor versperrt den Weg zur Fahne. Die große Riegelrübe in der Nische hält es fest: Frisst Nutrotto sie mit „sammeln“, reißt die Ranke und das Tor kippt um. Dann ist der Weg frei.",
    concept: "Ursache und Wirkung",
    difficulty: 2,
    blocks: ["move", "left", "right", "collect", "repeat"],
    solution:
      "for _ in range(2):\n    move()\nright()\nmove()\ncollect()\nleft()\nleft()\nmove()\nright()\nfor _ in range(5):\n    move()",
    hint: "Das Tor fällt erst, wenn die Rübe gefressen ist.",
    tips: [
      "Gegen das Steintor läuft Nutrotto nicht an: Es muss erst fallen.",
      "Die Rübe frisst Nutrotto auf {sein}em eigenen Feld. {Er} muss also in die Nische hineingehen.",
      "Nach dem Fressen zurück auf den Weg, in Richtung Fahne drehen und durch das umgekippte Tor gehen.",
    ],
    runden: [
      {
        name: "Tor mit Rübe",
        karte: [
          "~~~~~~~~~~",
          "~>...R..F~",
          "~~~r~~~~~~",
          "~~~~~~~~~~",
        ],
      },
    ],
  },
  {
    ...gemeinsam,
    id: "nutria-eis",
    title: "Rutschpartie",
    description:
      "Auf dem Eis rutscht Nutrotto nach einem „vorwärts“ immer weiter, bis vor {ihm} Fels, Wasser oder das Ende der Eisfläche kommt. Drehen geht auf dem Eis ohne Rutschen. Bringe Nutrotto über die Eisfelder zur Fahne.",
    concept: "Wiederholung eines Musters",
    difficulty: 3,
    blocks: ["move", "left", "right", "repeat"],
    solution:
      "for _ in range(2):\n    move()\n    right()\n    move()\n    left()\nmove()",
    hint: "Ein „vorwärts“ auf dem Eis bringt dich bis zum nächsten Hindernis.",
    tips: [
      "Ein einziges „vorwärts“ auf dem Eis reicht für die ganze Strecke bis zum nächsten Hindernis.",
      "Nutrotto bleibt stehen, wo das Eis aufhört oder ein Hindernis kommt. Dort darf {er} sich drehen.",
      "Der Weg ist eine Treppe: Das gleiche Muster aus Rutschen und Drehen kommt mehrmals vor.",
    ],
    runden: [
      {
        name: "Eistreppe",
        karte: [
          "~~~~~~~~~~",
          "~>ii#~~~~~",
          "~~~i~~~~~~",
          "~~~iii#~~~",
          "~~~#~i~~~~",
          "~~~~~iiiF~",
          "~~~~~#~~~~",
          "~~~~~~~~~~",
        ],
      },
    ],
  },
  {
    ...gemeinsam,
    id: "nutria-rueckenplatz",
    title: "Zwei Fahrten",
    description:
      "Sechs Jungtiere sitzen in einer Reihe hinter dem Nest, Nutrotto steht links vom Nest. Auf {sein}em Rücken ist nur Platz für 3; ist {er} voll, bricht „sammeln“ mit einem Fehler ab. Bringe alle sechs ins Nest, in zwei Fahrten.",
    concept: "Variable verändert sich",
    difficulty: 3,
    blocks: ["move", "left", "collect", "putDown", "repeat", "set", "change", "math"],
    solution:
      "platz = 3\nweg = 1\nmove()\nfor _ in range(2):\n    for _ in range(weg):\n        move()\n    collect()\n    for _ in range(platz - 1):\n        move()\n        collect()\n    left()\n    left()\n    for _ in range(weg + platz - 1):\n        move()\n    put_down()\n    left()\n    left()\n    weg += platz",
    hint: "Die zweite Fahrt beginnt dort, wo die erste endete: Speichere den Weg in einer Variablen.",
    tips: [
      "Nutrotto trägt höchstens 3. Plane zwei Fahrten: hinaus, sammeln, zurück, ablegen.",
      "Bei der zweiten Fahrt ist der Weg bis zum ersten Jungtier länger. Speichere die Länge in einer Variablen und erhöhe sie nach der Fahrt.",
      "Der Rückweg ist so lang wie der Weg bis zum letzten Jungtier dieser Fahrt, gemessen vom Nest aus.",
    ],
    runden: [
      {
        name: "Sechs Jungtiere",
        karte: ["~~~~~~~~~~", "~>N123456~", "~~~~~~~~~~"],
        erwartet: { position: false, babiesInNest: "all" },
      },
    ],
  },
  {
    ...gemeinsam,
    id: "nutria-reihenfolge",
    title: "Der Reihe nach",
    description:
      "Vier Jungtiere sitzen durcheinander hinter dem Nest, Nutrotto steht links vom Nest. Sie sollen in Nummernreihenfolge ins Nest: erst 1, dann 2, 3, 4. Hinter dem Nest sitzen Nummer 1 in 2 Feldern, Nummer 2 in 4, Nummer 3 in 1 und Nummer 4 in 3 Feldern Entfernung.",
    concept: "Liste und Zähler",
    difficulty: 4,
    blocks: ["move", "left", "collect", "putDown", "repeat", "for", "set", "lists", "item"],
    solution:
      "strecken = [2, 4, 1, 3]\nmove()\nfor i in range(4):\n    for _ in range(strecken[i]):\n        move()\n    collect()\n    left()\n    left()\n    for _ in range(strecken[i]):\n        move()\n    put_down()\n    left()\n    left()",
    hint: "Die Entfernungen gehören in eine Liste, in der Reihenfolge der Nummern.",
    tips: [
      "Schreibe die vier Entfernungen in eine Liste, in der Reihenfolge der Nummern 1 bis 4.",
      "Eine Zählschleife holt Jungtier für Jungtier: Der Zähler wählt den Listeneintrag (der erste hat Index 0).",
      "Jede Fahrt: so viele Felder hinaus, wie die Liste sagt, sammeln, umdrehen, genauso weit zurück, ablegen.",
    ],
    runden: [
      {
        name: "Durcheinander",
        karte: ["~~~~~~~~", "~>N3142~", "~~~~~~~~"],
        erwartet: { position: false, babiesInNest: "all", nestOrder: "ascending" },
      },
    ],
  },
  {
    ...gemeinsam,
    id: "nutria-sensoren",
    title: "Der Weg der Jungtiere",
    description:
      "Nutrotto geht den Weg entlang und sammelt jedes Jungtier ein, auf dessen Feld {er} steht. Am Fels biegt {er} nach rechts ab, am Nest am Ende legt {er} alle ab. Dafür prüft {er} mit „hier ist …?“ und „vorne ist …?“, was los ist.",
    concept: "wenn / sonst mit Sensoren",
    difficulty: 4,
    blocks: [
      "move",
      "right",
      "collect",
      "putDown",
      "while",
      "if",
      "senseAhead",
      "senseHere",
    ],
    solution:
      "while not nest_here():\n    if baby_here():\n        collect()\n    if rock_ahead():\n        right()\n    else:\n        move()\nput_down()",
    hint: "Erst prüfen, was hier ist, dann was vorne ist, dann handeln.",
    tips: [
      "Wiederhole, solange Nutrotto noch nicht am Nest ist.",
      "Pro Durchlauf: Ist hier ein Jungtier, wird es gesammelt. Ist vorne Fels, dreht Nutrotto, sonst geht {er} vorwärts.",
      "Das Ablegen kommt erst nach der Wiederholung, wenn Nutrotto am Nest steht.",
    ],
    requirements: { types: ["while", "if"] },
    runden: [
      {
        name: "Weg mit Ecke",
        karte: [
          "~~~~~~~~~~",
          "~>.1.2..#~",
          "~~~~~~~3~~",
          "~~~~~~~.~~",
          "~~~~~~~N~~",
          "~~~~~~~~~~",
        ],
        erwartet: { position: false, babiesInNest: "all" },
      },
    ],
  },
  {
    ...gemeinsam,
    id: "nutria-hoehen",
    title: "Drei Ebenen",
    description:
      "Nutrotto sammelt drei Karotten und geht zur Fahne. Das Land hat drei Ebenen. Hinunter hüpft {er} eine Stufe. Hinauf kommt {er} nur durch einen Bau oder über die Rampe eines umgekippten Steintors. Die Rampe liegt schräg auf dem ganzen Feld: Nutrotto betritt sie nur von vorne, vom Fuß her, nie von der Seite. {Er} startet unten. Die Fahne steht rechts oben auf der untersten Ebene.",
    concept: "Wege planen: Einbahnwege",
    difficulty: 4,
    blocks: ["move", "left", "right", "collect", "repeat"],
    solution:
      "move()\ncollect()\nmove()\nfor _ in range(3):\n    move()\nleft()\nfor _ in range(3):\n    move()\nleft()\nmove()\ncollect()\nleft()\nleft()\nmove()\nleft()\nfor _ in range(2):\n    move()\nleft()\nmove()\nright()\nmove()\nright()\nfor _ in range(2):\n    move()\nright()\ncollect()\nmove()\nmove()\ncollect()\nmove()\nfor _ in range(2):\n    move()",
    hint: "Hinunter hüpft Nutrotto von selbst. Hinauf braucht {er} den Bau oder die Rampe, und die Rampe nur von vorne.",
    tips: [
      "Von unten kommt Nutrotto nur durch den Bau nach oben. Wo kommt {er} heraus und wohin schaut {er}?",
      "Die Riegelrübe in der Nische lässt das Steintor als Rampe an die oberste Ebene kippen. Erst fressen. Die Rampe betritt Nutrotto nur von vorne: Dafür biegt {er} um die Ecke in die kleine Abzweigung und läuft dann geradeaus hinauf. Von der Seite verweigert {er} das Klettern.",
      "Das Eis ganz oben endet an einer Kante. Ein einziger Befehl bringt Nutrotto über das Eis und die Kante hinunter.",
    ],
    check: {
      prompt: "Nutrotto rutscht oben auf dem Eis bis zur Kante der obersten Ebene. Was passiert dort?",
      answer: "{Er} hüpft eine Stufe hinunter.",
      distractors: ["{Er} bleibt vor der Kante stehen.", "Das Programm bricht mit einem Fehler ab."],
      explanation:
        "Hinunter geht es immer mit einem Hüpfer über genau eine Stufe, auch beim Rutschen. Landet {er} nicht auf Eis, bleibt {er} dort stehen.",
      misconception: "Eine Kante hält Nutrotto wie ein Fels auf",
    },
    runden: [
      {
        name: "Drei Ebenen",
        karte: [
          "~~~~~~~~~~~",
          "~.kiii.k.F~",
          "~R......~~~",
          "~..~r~~A~~~",
          "~~~~~~~~~~~",
          "~>.k.A~~~~~",
          "~~~~~~~~~~~",
        ],
        hoehen: [
          "00000000000",
          "02222211000",
          "01111111000",
          "01101001000",
          "00000000000",
          "00000000000",
          "00000000000",
        ],
        baue: [{ id: "A", oeffnungen: ["N", "W"] }],
      },
    ],
  },
  {
    ...gemeinsam,
    id: "nutria-sicht",
    title: "Nur Nutrottos Sicht",
    description:
      "Nutrotto soll zur Fahne. Hier gibt es keine Übersicht: Du siehst nur, was Nutrotto sieht, auch vor dem Start. Der Gang ist bei jedem Start ein anderer. Darum fragt das Programm bei jedem Schritt, ob der Weg vorne frei ist, und dreht sich nach rechts, wenn nicht. Nach dem Erfolg zeigt „Ganze Welt ansehen“ die Übersicht.",
    concept: "Sensor statt Karte",
    difficulty: 2,
    nurSicht: true,
    zufall: { generator: "runden.auswahl" },
    blocks: ["move", "right", "while", "if"],
    solution: "while not at_goal():\n    if front_clear():\n        move()\n    else:\n        right()",
    requirements: { types: ["while", "if"], authoredCases: true },
    hint: "Das Programm kennt den Gang nicht. Es reagiert auf das, was vor Nutrotto liegt.",
    tips: [
      "Das Kamera-Menü ist gesperrt. Nutrotto sieht nur das nahe Gelände vor sich.",
      "Der Gang hat bei jedem Start andere Ecken. Eine feste Zahl von Schritten passt nicht.",
      "Die Schleife endet an der Fahne. Innen entscheidet „Weg vorne frei“ über vorwärts oder rechts drehen.",
    ],
    runden: [
      { name: "Eine Ecke", karte: ["~~~~~~~~", "~>....~~", "~~~~~.~~", "~~~~~F~~", "~~~~~~~~"] },
      { name: "Zwei Ecken", karte: ["~~~~~~~~~", "~>....~~~", "~~~~~.~~~", "~~~~~.~~~", "~F....~~~", "~~~~~~~~~"] },
      { name: "Drei Ecken", karte: ["~~~~~~~~", "~>....~~", "~~~~~.~~", "~~F~~.~~", "~~....~~", "~~~~~~~~"] },
    ],
  },
];

export const nutriaLevel: GartenLevel[] = beispiele.map((doc) => ({
  ...doc,
  starter: doc.solution,
}));

/** Die Beispiellevel als spielbare Aufgaben (feste Welten, eigenes verstecktes Kapitel). */
export const nutriaTasks: Task[] = nutriaLevel.map((doc) => {
  const task = levelZuTask(doc);
  task.chapterId = NUTRIA_WERKSTATT_KAPITEL;
  task.role = "core";
  task.version = 1;
  return task;
});
export const nutriaTaskIds = new Set(nutriaTasks.map((task) => task.id));
