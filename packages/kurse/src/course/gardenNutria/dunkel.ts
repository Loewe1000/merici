/**
 * Vertiefen „Im Dunkeln“: Level, in denen die Kinder nur Nutrottos Sicht sehen (`nurSicht`, `Task.eyeOnly`).
 * Es gibt keine Übersicht und keine Karte als Text. Das Programm muss deshalb mit Sensoren, Schleifen und Bedingungen
 * so geplant sein, dass es in jeder Welt ans Ziel kommt: Jedes Level hat mehrere Runden (anderer Gang, andere Ecken,
 * andere Lage der Karotten), bei jedem Start erscheint eine davon, und die Prüfung läuft in allen Runden.
 * Passt zu „variabel nur, wo das Reagieren auf Unbekanntes das Lernziel ist“ (Task.variableWorld).
 *
 * Die Blöcke wachsen innerhalb des Themas nie (toolboxFocus.ts, Welt „garten:vertiefen“). Texte nach docs/AUFGABENTEXTE.md.
 */
import type { GartenLevel } from "../levelFormat/schema.ts";

export const DUNKEL_KAPITEL = "welt-garten-dunkel";
export const DUNKEL_THEMA = "dunkel";

export interface DunkelLevel {
  /** Knobelaufgabe: freiwillig, nie Voraussetzung (`Task.knobel`) */
  knobel?: boolean;
  doc: GartenLevel;
}

const gemeinsam = {
  format: 1,
  welt: "garten",
  nurSicht: true,
  zufall: { generator: "runden.auswahl" },
} as const;

export const dunkelLevel: DunkelLevel[] = [
  {
    doc: {
      ...gemeinsam,
      id: "dunkel-gang",
      title: "Der Gang im Dunkeln",
      description:
        "Es ist dunkel: Nutrotto sieht nur das Feld vor sich. Bring {ihn} durch den Gang zur Fahne. Der Gang ist jedes Mal anders lang und hat 1 bis 3 Ecken, alle nach rechts. Gehe, solange {er} nicht an der Fahne steht: Ist der Weg vorne frei, geh vorwärts, sonst dreh dich nach rechts.",
      concept: "Sensor entscheidet über den Weg",
      difficulty: 2,
      blocks: ["move", "right", "while", "if"],
      solution: "while not at_goal():\n    if front_clear():\n        move()\n    else:\n        right()",
      requirements: { types: ["while", "if"], authoredCases: true },
      hint: "Dein Programm kennt den Gang nicht. Es muss in jedem Gang funktionieren.",
      tips: [
        "Wie viele Felder der Gang lang ist und wo die Ecken liegen, ändert sich. Passt eine feste Zahl von Schritten?",
        "Die Schleife endet an der Fahne. Innen entscheidet der Block „Weg vorne frei“, ob Nutrotto geht oder sich dreht.",
        "Vor jedem Durchlauf wird geprüft, ob Nutrotto an der Fahne steht. Dann kommt die Entscheidung: vorne frei, vorwärts, sonst nach rechts drehen.",
      ],
      check: {
        prompt: "Warum reicht es nicht, die Schritte eines einzelnen Gangs nachzubauen?",
        answer: "Die anderen Gänge sind anders lang und haben andere Ecken.",
        distractors: [
          "Nutrotto geht im Dunkeln langsamer, dann stimmen die Schritte nicht.",
          "Ein Programm darf nur für einen einzigen Gang geschrieben werden.",
        ],
        explanation:
          "Das Programm wird in allen Gängen geprüft. Es muss auf das reagieren, was Nutrotto vor sich findet, statt eine bestimmte Karte auswendig zu kennen.",
        misconception: "Ein Programm darf die Welt auswendig kennen",
      },
      runden: [
        {
          name: "Eine Ecke",
          karte: ["~~~~~~~~", "~>....~~", "~~~~~.~~", "~~~~~F~~", "~~~~~~~~"],
        },
        {
          name: "Zwei Ecken",
          karte: ["~~~~~~~~~", "~>....~~~", "~~~~~.~~~", "~~~~~.~~~", "~F....~~~", "~~~~~~~~~"],
        },
        {
          name: "Drei Ecken",
          karte: ["~~~~~~~~", "~>....~~", "~~~~~.~~", "~~F~~.~~", "~~....~~", "~~~~~~~~"],
        },
        {
          name: "Start nach Süden",
          karte: ["~~~~~~~~", "~~~~v~~~", "~~~~.~~~", "~~~~.~~~", "~F...~~~", "~~~~~~~~"],
        },
      ],
    },
  },
  {
    doc: {
      ...gemeinsam,
      id: "dunkel-karotten",
      title: "Karotten im Dunkeln",
      description:
        "Sammle im dunklen Gang alle Karotten und geh zur Fahne. Nutrotto sieht nur {sein} Feld und das Feld vor sich. Der Gang ist jedes Mal anders, die Karotten liegen jedes Mal woanders. Prüfe vor jedem Schritt mit „vorne ist Karotte?“.",
      concept: "Sensor „vorne“ mit Schleife",
      difficulty: 3,
      blocks: ["move", "right", "collect", "while", "if", "senseAhead"],
      solution:
        "while not at_goal():\n    if carrot_ahead():\n        collect()\n    if front_clear():\n        move()\n    else:\n        right()",
      requirements: { types: ["while", "if"], authoredCases: true },
      hint: "Vor jedem Schritt wird geschaut, ob vorne eine Karotte liegt.",
      tips: [
        "Die Karotten liegen vor Nutrotto, nie auf {sein}em eigenen Feld. Wann muss {er} sammeln: vor oder nach dem Schritt?",
        "Der Gang aus dem letzten Level bleibt: Die Schleife endet an der Fahne, vorne frei bedeutet vorwärts, sonst nach rechts.",
        "Setze am Anfang jeder Wiederholung einen Wenn-Block: Wenn vorne eine Karotte liegt, dann sammeln. Danach kommt der Weg.",
      ],
      check: {
        prompt: "Warum schaut das Programm auf jedem Feld nach, statt zu sammeln, wo in einem Gang eine Karotte lag?",
        answer: "In den anderen Gängen liegen die Karotten woanders.",
        distractors: [
          "Sammeln funktioniert nur, wenn vorher geschaut wurde, wie weit der Gang ist.",
          "Nutrotto sieht im Dunkeln nur Karotten, aber keinen Weg.",
        ],
        explanation:
          "Wo die Karotten liegen, weiß das Programm vorher nicht. Mit „vorne ist Karotte?“ entscheidet Nutrotto vor jedem Schritt neu.",
        misconception: "Die Lage der Karotten ist in jeder Welt gleich",
      },
      runden: [
        {
          name: "Zwei Karotten am Weg",
          karte: ["~~~~~~~~", "~>.k..~~", "~~~~~k~~", "~~~~~F~~", "~~~~~~~~"],
        },
        {
          name: "Drei Karotten am Weg",
          karte: ["~~~~~~~~~", "~>....~~~", "~~~~~.~~~", "~~~~~.~~~", "~F....~~~", "~~~~~~~~~"],
          karotten: [
            { x: 4, z: 1 },
            { x: 5, z: 3 },
            { x: 3, z: 4 },
          ],
        },
        {
          name: "Drei Ecken, drei Karotten",
          karte: ["~~~~~~~~", "~>k...~~", "~~~~~k~~", "~~F~~.~~", "~~.k..~~", "~~~~~~~~"],
        },
        {
          name: "Eine Karotte",
          karte: ["~~~~~~~~", "~~~~v~~~", "~~~~.~~~", "~~~~k~~~", "~F...~~~", "~~~~~~~~"],
        },
      ],
    },
  },
  {
    doc: {
      ...gemeinsam,
      id: "dunkel-eis",
      title: "Rutschen im Dunkeln",
      description:
        "Bring Nutrotto über das Eis zur Fahne. Auf Eis rutscht {er} nach „vorwärts“ weiter, bis vor {ihm} etwas im Weg ist. Danach weiß {er} nicht, wo es weitergeht: Die Ecken gehen mal nach rechts, mal nach links. Drehe nach rechts. Ist der Weg dann nicht frei, dreh dich zur anderen Seite.",
      concept: "Abbiegen ausprobieren",
      difficulty: 3,
      blocks: ["move", "left", "right", "collect", "while", "if", "senseHere"],
      solution:
        "while not at_goal():\n    if front_clear():\n        move()\n    else:\n        right()\n        if front_clear():\n            move()\n        else:\n            left()\n            left()",
      requirements: { types: ["while", "if"], authoredCases: true },
      hint: "Nach dem Rutschen steht Nutrotto vor einem Hindernis. Probiere erst eine Seite aus.",
      tips: [
        "Im Dunkeln weiß Nutrotto nicht, ob die nächste Ecke nach rechts oder links geht. {Er} kann nachsehen, indem {er} sich dreht.",
        "Dreh dich nach rechts und frage „Weg vorne frei“. Geht es dort weiter, geh vorwärts.",
        "Geht es nach rechts nicht weiter, hilft zweimal „links drehen“: So schaut Nutrotto zur anderen Seite.",
      ],
      check: {
        prompt: "Nutrotto dreht sich nach rechts und vorne ist nicht frei. Wie schaut {er} danach zur anderen Seite?",
        answer: "{Er} dreht sich zweimal nach links.",
        distractors: ["{Er} dreht sich einmal nach links.", "{Er} geht einen Schritt zurück."],
        explanation:
          "Rechts und links liegen sich gegenüber. Nach der Drehung nach rechts braucht es zwei Drehungen nach links, um zur linken Seite des ursprünglichen Wegs zu schauen.",
        misconception: "Eine einzige Drehung zurück führt zur anderen Seite",
      },
      runden: [
        {
          name: "Rechts, dann rechts",
          karte: ["~~~~~~~~~~", "~>iiii#~~~", "~~~~~i~~~~", "~~~~~iiiF~", "~~~~~~~~~~"],
        },
        {
          name: "Links ausprobieren",
          karte: ["~~~~~~~~~", "~~~~~F~~~", "~~~~~i~~~", "~>iiii#~~", "~~~~~~~~~"],
        },
        {
          name: "Dreimal abbiegen",
          karte: ["~~~~~~~~~~", "~>iii#~~~~", "~~~~i~~~~~", "~Fiii~~~~~", "~~~~~~~~~~"],
        },
      ],
    },
  },
  {
    doc: {
      ...gemeinsam,
      id: "dunkel-schilf",
      title: "Brücken im Dunkeln",
      description:
        "Bring Nutrotto durch den Felsengang zur Fahne. Manchmal fließt ein Bach quer durch den Gang, dort wächst Schilf am Ufer. Wo vorne Wasser ist, baut Nutrotto eine Brücke und geht darüber. Es gibt 0 bis 2 Bäche, und der Gang hat bis zu 1 Ecke nach rechts.",
      concept: "Bedingung vor jeder Aktion",
      difficulty: 3,
      blocks: ["move", "right", "build", "while", "if"],
      solution:
        "while not at_goal():\n    if water_ahead():\n        build()\n        move()\n    else:\n        if front_clear():\n            move()\n        else:\n            right()",
      requirements: { types: ["while", "if"], authoredCases: true },
      hint: "Gebaut wird nur, wenn vorne wirklich Wasser ist.",
      tips: [
        "Wie viele Bäche es gibt und wo sie liegen, weiß Nutrotto vorher nicht. {Er} muss vor jedem Schritt nachsehen.",
        "Frage „Wasser vorne?“. Dann bauen und über die Brücke gehen. Sonst verläuft der Gang wie bisher.",
        "Baue nur im Dann-Teil von „wenn Wasser vorne“. Gehe danach vorwärts, denn die Schilfbrücke trägt nur einen Schritt.",
      ],
      check: {
        prompt: "Was passiert, wenn Nutrotto „Brücke bauen“ ausführt, obwohl vorne kein Wasser ist?",
        answer: "Das geht nicht: Es gibt nichts zu überbrücken.",
        distractors: [
          "Es entsteht eine Brücke aus Schilf auf dem Weg.",
          "Nichts: Nutrotto geht einfach weiter.",
        ],
        explanation:
          "„Brücke bauen“ legt eine Brücke auf ein Wasserfeld mit Schilf. Wo keines liegt, kann Nutrotto nicht bauen. Darum steht der Befehl hinter dem Sensor.",
        misconception: "Ein Befehl darf überall stehen",
      },
      runden: [
        {
          name: "Zwei Bäche",
          karte: ["##########", "#>.=..=.F#", "##########"],
        },
        {
          name: "Bach und Ecke",
          karte: ["#########", "#>.=..###", "#####.###", "#####=###", "#####.###", "#####F###", "#########"],
        },
        {
          name: "Breiter Bach",
          karte: ["##########", "#>==...###", "######.###", "######=###", "######F###", "##########"],
        },
        {
          name: "Kein Bach",
          karte: ["#########", "#>....F##", "#########"],
        },
      ],
    },
  },
  {
    doc: {
      ...gemeinsam,
      id: "dunkel-jungtiere",
      title: "Jungtiere im Dunkeln",
      description:
        "Nutrotto sucht im dunklen Gang die Jungtiere. {Er} nimmt jedes auf den Rücken und legt alle im Nest am Ende des Gangs ab. Es sind 1 bis 3 Jungtiere, der Gang hat Ecken nach rechts. Gehe, solange Nutrotto nicht im Nest ist, und frage auf jedem Feld: Ist hier ein Jungtier?",
      concept: "Mehrere Sensoren in einer Schleife",
      difficulty: 4,
      blocks: ["move", "right", "collect", "putDown", "while", "if", "senseHere"],
      solution:
        "while not nest_here():\n    if baby_here():\n        collect()\n    if front_clear():\n        move()\n    else:\n        right()\nput_down()",
      requirements: { types: ["while", "if"], authoredCases: true },
      hint: "Das Ablegen kommt erst nach der Schleife, wenn Nutrotto im Nest steht.",
      tips: [
        "Wo die Jungtiere sitzen und wie viele es sind, ändert sich. Frage auf jedem Feld.",
        "Die Schleife endet im Nest. Innen: Jungtier hier? Sammeln. Weg vorne frei? Vorwärts, sonst nach rechts.",
        "„ablegen“ steht hinter der Schleife, nicht in ihr: Erst im Nest setzt es alle Jungtiere vom Rücken ab.",
      ],
      check: {
        prompt: "Warum steht „ablegen“ hinter der Schleife und nicht in der Schleife?",
        answer: "Nutrotto soll erst im Nest ablegen, wenn die Schleife zu Ende ist.",
        distractors: [
          "Jedes Jungtier muss sofort nach dem Aufnehmen abgelegt werden.",
          "Befehle in der Schleife laufen nur einmal.",
        ],
        explanation:
          "Die Schleife läuft, bis Nutrotto im Nest steht. Erst dann sind alle Jungtiere aufgenommen und „ablegen“ bringt sie ins Nest.",
        misconception: "Alles Wichtige gehört in die Schleife",
      },
      runden: [
        {
          name: "Zwei Jungtiere, eine Ecke",
          karte: ["~~~~~~~~~", "~>.1.2.~~", "~~~~~~.~~", "~~~~~~N~~", "~~~~~~~~~"],
          erwartet: { position: false, babiesInNest: "all" },
        },
        {
          name: "Drei Jungtiere, zwei Ecken",
          karte: ["~~~~~~~~~", "~>1...~~~", "~~~~~2~~~", "~~~~~.~~~", "~N3...~~~", "~~~~~~~~~"],
          erwartet: { position: false, babiesInNest: "all" },
        },
        {
          name: "Ein Jungtier",
          karte: ["~~~~~~~~", "~>...~~~", "~~~~.~~~", "~~~~1~~~", "~~~~N~~~", "~~~~~~~~"],
          erwartet: { position: false, babiesInNest: "all" },
        },
      ],
    },
  },
  {
    knobel: true,
    doc: {
      ...gemeinsam,
      id: "dunkel-labyrinth",
      title: "Das Labyrinth im Dunkeln",
      description:
        "Finde im dunklen Labyrinth den Weg zur Fahne. Nutrotto kennt keine Karte, und das Labyrinth ist jedes Mal ein anderes. Die Felsen hängen alle am Rand zusammen. Wer immer die rechte Hand an der Wand lässt, kommt irgendwann heraus.",
      concept: "Rechte-Hand-Regel",
      difficulty: 5,
      rolle: "herausforderung",
      blocks: ["move", "left", "right", "while", "if"],
      schrittgrenze: 4000,
      solution:
        "while not at_goal():\n    right()\n    while not front_clear():\n        left()\n    move()",
      requirements: { types: ["while"], authoredCases: true },
      hint: "Erst nach rechts schauen. Ist dort frei, geh dorthin. Sonst weiter nach links drehen, bis es frei ist.",
      tips: [
        "Wo die Wand steht, weiß Nutrotto nicht. {Er} hält die rechte Hand an der Wand und geht an ihr entlang.",
        "Vor jedem Schritt zuerst nach rechts drehen. Dann so lange nach links drehen, bis der Weg vorne frei ist.",
        "Eine Schleife in der Schleife: außen bis zur Fahne, innen „solange Weg vorne nicht frei, links drehen“. Danach ein Schritt vorwärts.",
      ],
      check: {
        prompt: "Warum dreht Nutrotto vor jedem Schritt zuerst nach rechts?",
        answer: "So bleibt die rechte Seite an der Wand, auch um Ecken und Sackgassen.",
        distractors: [
          "Rechts ist im Labyrinth immer der kürzeste Weg.",
          "Nach rechts geht Nutrotto schneller als nach links.",
        ],
        explanation:
          "Die Rechte-Hand-Regel führt an der Wand entlang. Nutrotto probiert erst rechts, dann geradeaus, dann links, dann zurück: So findet {er} die Fahne, auch wenn der Weg Umwege hat.",
        misconception: "Der kürzeste Weg ist immer der richtige",
      },
      runden: [
        {
          name: "Kleines Labyrinth",
          karte: ["#########", "#>#.....#", "#.###.#.#", "#...#F#.#", "###.###.#", "#.......#", "#########"],
        },
        {
          name: "Breites Labyrinth",
          karte: [
            "###########",
            "#>....#F..#",
            "#####.###.#",
            "#...#.#...#",
            "#.###.#.#.#",
            "#.......#.#",
            "###########",
          ],
        },
        {
          name: "Hohes Labyrinth",
          karte: [
            "#########",
            "#>#.....#",
            "#.###.#.#",
            "#...#F#.#",
            "###.###.#",
            "#.#...#.#",
            "#.###.#.#",
            "#.......#",
            "#########",
          ],
        },
      ],
    },
  },
];
