/**
 * Frühere Nutria-Level, die der neue Garten-Kurs nicht mehr enthält.
 * Sie bleiben als Archiv erhalten, damit alter Fortschritt und Verlauf ihre Aufgaben behalten.
 * Karotten werden von vorne geerntet; wer ein Karottenfeld betritt, tritt sie platt.
 */
import type { KursLevel } from "./typen.ts";

export const archivLevel: KursLevel[] = [
  {
    "kapitel": 2,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "zwei-schilfstellen",
      "title": "Zwei Brücken, eine Ecke",
      "description": "Bringe Nutrotto zur Fahne. {Er} muss zwei Wasserfelder mit Schilf überbrücken, dazwischen liegt eine Ecke nach rechts. Gebaut wird immer das Wasserfeld direkt vor {ihm}.",
      "concept": "Zwei Teilaufgaben planen",
      "difficulty": 1,
      "blocks": [
        "move",
        "right",
        "build"
      ],
      "solution": "build()\nmove()\nmove()\nright()\nbuild()\nmove()\nmove()",
      "tips": [
        "Wie viele Wasserfelder mit Schilf siehst du, und in welcher Richtung liegt jedes?",
        "Baue erst, wenn Nutrotto in Richtung des Wassers schaut.",
        "Die zweite Brücke liegt nach der Ecke. Nutrotto muss sich erst drehen."
      ],
      "check": {
        "prompt": "Die erste Brücke steht. Muss Nutrotto vor dem zweiten Wasserfeld noch einmal bauen?",
        "answer": "Ja, jedes Wasserfeld mit Schilf braucht seine Brücke.",
        "distractors": [
          "Nein, eine einzige Brücke genügt für den ganzen Bach.",
          "Nein, die erste Brücke wächst von allein weiter."
        ],
        "explanation": "Eine Brücke deckt genau ein Wasserfeld. Für jedes weitere kommt ein eigener Bau-Block.",
        "misconception": "Eine Brücke gilt für alle Wasserfelder"
      },
      "runden": [
        {
          "name": "Zwei Wasserfelder",
          "karte": [
            "~~~~~",
            "~>=.~",
            "~~~=~",
            "~~~F~",
            "~~~~~"
          ]
        }
      ]
    }
  },
  {
    "kapitel": 4,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "jungtiere-mit-luecken",
      "title": "Jungtiere mit Lücken",
      "description": "Bringe die drei Jungtiere ins Nest. Zwischen den Jungtieren liegt jeweils ein leeres Feld. Das Nest steht am Weg hinter dem letzten Jungtier. Wiederhole eine Gruppe und nutze höchstens sieben Blöcke.",
      "concept": "Leerfelder in die Gruppe aufnehmen",
      "difficulty": 1,
      "blocks": [
        "move",
        "collect",
        "putDown",
        "repeat"
      ],
      "solution": "for _ in range(3):\n    move()\n    move()\n    collect()\nmove()\nmove()\nput_down()",
      "requirements": {
        "types": [
          "repeat"
        ],
        "maxBlocks": 7
      },
      "tips": [
        "Wie viele Felder liegen zwischen zwei Jungtieren, einschließlich des Jungtiers selbst?",
        "Eine Gruppe führt Nutrotto von einem Jungtier zum nächsten.",
        "Nach dem dritten Jungtier fehlen noch zwei Felder bis zum Nest."
      ],
      "check": {
        "prompt": "Wie viele Felder geht Nutrotto in einer Gruppe, wenn zwischen den Jungtieren ein leeres Feld liegt?",
        "answer": "Zwei: das leere Feld und das mit dem Jungtier.",
        "distractors": [
          "Eins: Das leere Feld wird übersprungen.",
          "Drei: {Er} geht auch wieder zurück."
        ],
        "explanation": "Die Gruppe enthält alle Felder bis zum nächsten Jungtier, auch das leere.",
        "misconception": "Leerfelder gehören nicht in die Wiederholung"
      },
      "runden": [
        {
          "name": "Lücken",
          "karte": [
            "~~~~~~~~~~~",
            "~>.1.2.3.N~",
            "~~~~~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": "all"
          }
        }
      ]
    }
  },
  {
    "kapitel": 5,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "reihen-mit-luecken",
      "title": "Karotten mit Lücken",
      "description": "Ernte zwei Reihen mit je drei Karotten und erreiche die Fahne. In jeder Reihe liegt vor jeder Karotte ein leeres Feld. Am Ende der ersten Reihe bringt ein Bau Nutrotto zur zweiten. Nutze zwei verschachtelte Wiederholungen.",
      "concept": "Lücken in der inneren Wiederholung",
      "difficulty": 2,
      "blocks": [
        "move",
        "collect",
        "repeat"
      ],
      "solution": "for _ in range(2):\n    for _ in range(3):\n        vorwaerts()\n        sammeln()\n        vorwaerts()\n    vorwaerts()",
      "requirements": {
        "nested": true,
        "types": [
          "repeat"
        ]
      },
      "tips": [
        "Wie viele Felder geht Nutrotto von einer Karotte zur nächsten?",
        "Die innere Gruppe enthält alle Schritte bis zur nächsten Karotte.",
        "Hinter der letzten Karotte liegt noch ein Feld bis zum Bau."
      ],
      "check": {
        "prompt": "Auf dem ersten Feld jeder Reihe liegt keine Karotte. Gehört es in die innere Wiederholung?",
        "answer": "Ja: Die Gruppe besteht aus zwei Schritten und Sammeln.",
        "distractors": [
          "Nein, leere Felder werden einfach übersprungen.",
          "Nein, nur Felder mit Karotten gehören hinein."
        ],
        "explanation": "Nutrotto muss jedes Feld einzeln betreten. Die Lücke gehört deshalb zur Gruppe.",
        "misconception": "Leere Felder muss man nicht betreten"
      },
      "runden": [
        {
          "name": "Zwei Reihen mit Lücken",
          "karte": [
            "~~~~~~~~~~",
            "~>.k.k.kA~",
            "~~~~~~~~~~",
            "~A.k.k.kF~",
            "~~~~~~~~~~"
          ],
          "baue": [
            {
              "id": "A",
              "oeffnungen": [
                "W",
                "O"
              ]
            }
          ]
        }
      ]
    }
  },
  {
    "kapitel": 6,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "tor-oder-fels",
      "title": "Tor oder Fels",
      "description": "Laufe vier Wegstücke bis zur Fahne. Ist vorne ein Tor zu, hole die Rübe aus der Nische rechts davon. Sonst liegt dort ein Fels und Nutrotto muss nach links drehen. Gehe danach jeweils ein Feld.",
      "concept": "Alternative Aktionen",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "repeat",
        "if",
        "senseAhead"
      ],
      "solution": "for _ in range(4):\n    if gate_closed_ahead():\n        right()\n        move()\n        collect()\n        left()\n        left()\n        move()\n        right()\n    else:\n        left()\n    move()",
      "requirements": {
        "types": [
          "if"
        ]
      },
      "tips": [
        "Was liegt vor Nutrotto, wenn kein Tor zu ist?",
        "Der „sonst“-Teil übernimmt die Ecke am Fels.",
        "Viermal: Tor zu, dann Rübenrunde; sonst nach links drehen. Danach immer ein Feld vorwärts."
      ],
      "check": {
        "prompt": "Warum steht „vorwärts“ nach der Entscheidung und nicht in einem der beiden Teile?",
        "answer": "Der Schritt passiert in beiden Fällen: bei Tor und bei Fels.",
        "distractors": [
          "Nach einem Fels darf Nutrotto nicht geradeaus gehen.",
          "In einem Teil steht „vorwärts“ schon, danach ist es doppelt."
        ],
        "explanation": "Was in beiden Fällen geschieht, steht hinter dem Block „wenn … sonst“, damit es nicht doppelt geschrieben wird.",
        "misconception": "Jeder Fall braucht eigene Schritte"
      },
      "runden": [
        {
          "name": "Tor, Fels, Tor, Fels",
          "karte": [
            "~~#~~",
            "~FS~~",
            "~~.s~",
            "~>R#~",
            "~r~~~",
            "~~~~~"
          ]
        }
      ]
    }
  },
  {
    "kapitel": 6,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "schilf-oder-tor",
      "title": "Brücke oder Tor?",
      "description": "Erreiche die Fahne auf dem sieben Felder langen Weg. Vor Nutrotto liegt entweder ein Wasserfeld mit Schilf, ein Steintor oder ein freies Feld. Baue die Brücke, hole die Rübe oder tu nichts. Setze dazu in den „sonst“-Teil eine zweite Prüfung.",
      "concept": "Sonst-wenn-Kette",
      "difficulty": 3,
      "rolle": "herausforderung",
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "build",
        "repeat",
        "if",
        "senseAhead"
      ],
      "solution": "for _ in range(7):\n    if water_ahead():\n        build()\n    else:\n        if gate_closed_ahead():\n            right()\n            move()\n            collect()\n            left()\n            left()\n            move()\n            right()\n    move()",
      "requirements": {
        "types": [
          "if",
          "build"
        ]
      },
      "zufall": {
        "generator": "runden.auswahl"
      },
      "tips": [
        "Vor Nutrotto trifft höchstens einer der drei Fälle zu.",
        "Hänge die zweite Prüfung in den „sonst“-Teil der ersten.",
        "Der Schritt nach vorn passiert in jedem Durchlauf, egal was vor Nutrotto lag."
      ],
      "check": {
        "prompt": "Wann wird die zweite Prüfung („Tor zu?“) ausgeführt?",
        "answer": "Nur wenn vorne kein Wasserfeld mit Schilf liegt.",
        "distractors": [
          "Jedes Mal, unabhängig von der ersten Prüfung.",
          "Nur wenn die Brücke schon gebaut ist."
        ],
        "explanation": "Eine Prüfung im „sonst“-Teil läuft nur, wenn die erste Bedingung falsch war.",
        "misconception": "Alle Prüfungen laufen immer"
      },
      "runden": [
        {
          "name": "Brücken und ein Tor",
          "karte": [
            "~~~~~~~~~~",
            "~>.=.R.=F~",
            "~~~~r~~~~~",
            "~~~~~~~~~~"
          ]
        }
      ]
    }
  },
  {
    "kapitel": 6,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "ruebe-ueber-wasser",
      "title": "Das Steintor im Wasser",
      "description": "Sammle alle Karotten und erreiche die Fahne auf dem acht Felder langen Weg. Wasserfelder mit Schilf überbrückst du. Ein Steintor über dem Wasser kippt als Brücke um, wenn Nutrotto die Rübe in der Nische rechts davor frisst.",
      "concept": "Regeln für mehrere Hindernisse",
      "difficulty": 3,
      "rolle": "herausforderung",
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "build",
        "repeat",
        "if",
        "senseAhead"
      ],
      "solution": "for _ in range(8):\n    if wasser_vorne():\n        bauen()\n    else:\n        if tor_zu_vorne():\n            rechts()\n            vorwaerts()\n            sammeln()\n            links()\n            links()\n            vorwaerts()\n            rechts()\n    if karotte_vorne():\n        sammeln()\n    vorwaerts()",
      "requirements": {
        "types": [
          "if",
          "build",
          "collect"
        ]
      },
      "zufall": {
        "generator": "runden.auswahl"
      },
      "tips": [
        "Wie unterscheidet Nutrotto ein Wasserfeld mit Schilf von einem Steintor im Wasser?",
        "Die Sensoren „Wasser“ und „Tor zu“ melden nie beide „wahr“ für dasselbe Feld.",
        "Erst die Brücke prüfen, dann das Tor, dann der Schritt, dann die Karotte auf dem neuen Feld."
      ],
      "check": {
        "prompt": "Vor Nutrotto steht ein Steintor über Wasser. Meldet „vorne ist Wasser?“ wahr?",
        "answer": "Nein, das Feld gilt als Tor, solange es steht.",
        "distractors": [
          "Ja, darunter liegt ja ein ganzes Wasserfeld.",
          "Ja, aber nur wenn am Rand Schilf wächst."
        ],
        "explanation": "Ein stehendes Steintor versperrt das Feld. Erst wenn es kippt, ist dort eine Brücke.",
        "misconception": "Wasser und Tor melden dasselbe"
      },
      "runden": [
        {
          "name": "Tor im Wasser",
          "karte": [
            "~~~~~~~~~~~",
            "~>k.Xk=..F~",
            "~~~r~~~~~~~",
            "~~~~~~~~~~~"
          ]
        }
      ]
    }
  },
  {
    "kapitel": 8,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "debug-falscher-zaehler",
      "title": "Ein Jungtier zu viel gezählt",
      "description": "Das Startprogramm zählt ein Jungtier zu viel. Repariere mit genau einer Änderung den Anfangswert und gib die tatsächliche Zahl aus. Nimmt die drei Jungtiere am Weg auf und bringt sie ins Nest.",
      "concept": "Anfangswert reparieren",
      "difficulty": 2,
      "rolle": "herausforderung",
      "blocks": [
        "move",
        "collect",
        "putDown",
        "repeat",
        "set",
        "change",
        "write"
      ],
      "starter": "anzahl = 1\nfor _ in range(3):\n    move()\n    collect()\n    anzahl += 1\nmove()\nput_down()\nausgeben(anzahl)",
      "solution": "anzahl = 0\nfor _ in range(3):\n    move()\n    collect()\n    anzahl += 1\nmove()\nput_down()\nausgeben(anzahl)",
      "requirements": {
        "types": [
          "set",
          "change"
        ],
        "editLimit": 1
      },
      "tips": [
        "Wie viele Jungtiere sind aufgenommen, bevor das Programm das erste sammelt?",
        "Die Schleife erhöht den Zähler bereits einmal je Jungtier.",
        "Ändere den Anfangswert von anzahl von 1 auf 0."
      ],
      "check": {
        "prompt": "Welchen Wert muss ein Zähler haben, bevor das erste Ereignis gezählt wird?",
        "answer": "Null: Bisher ist noch nichts gezählt worden.",
        "distractors": [
          "Eins: Das erste Ereignis kommt ja gleich.",
          "Das spielt keine Rolle, am Ende gleicht es sich aus."
        ],
        "explanation": "Der Anfangswert zählt mit. Er muss zum Zustand vor dem ersten Ereignis passen.",
        "misconception": "Der Anfangswert eines Zählers ist egal"
      },
      "runden": [
        {
          "name": "Drei Jungtiere",
          "karte": [
            "~~~~~~~",
            "~>123N~",
            "~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": "all",
            "output": [
              3
            ],
            "variables": {
              "anzahl": 3
            }
          }
        }
      ]
    }
  },
  {
    "kapitel": 10,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "expedition-wechselweg",
      "title": "Expedition: Nutrottos Werkzeugkasten",
      "description": "Erfinde weiter: Dein Befehl baut eine Brücke, wo Schilf wächst, holt die Rübe vor einem Steintor, geht ein Feld und sammelt eine Karotte, die dort liegt. Nutze ihn, bis Nutrotto an der Fahne steht. Alle Karotten sollen im Korb liegen.",
      "concept": "Ein eigener Befehl reagiert auf die Welt",
      "difficulty": 3,
      "rolle": "herausforderung",
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "build",
        "while",
        "if",
        "define",
        "call",
        "senseAhead",
        "senseHere"
      ],
      "solution": "def weiter():\n    if wasser_vorne():\n        bauen()\n    if tor_zu_vorne():\n        rechts()\n        vorwaerts()\n        sammeln()\n        links()\n        links()\n        vorwaerts()\n        rechts()\n    if karotte_vorne():\n        sammeln()\n    vorwaerts()\nwhile not (am_ziel()):\n    weiter()",
      "requirements": {
        "minFunctions": 1,
        "types": [
          "define",
          "call",
          "while",
          "build"
        ]
      },
      "zufall": {
        "generator": "runden.auswahl"
      },
      "tips": [
        "Welche Hindernisse und Dinge kann es auf einem Feld geben?",
        "Die Rübe und die Karotte holt Nutrotto vor dem Schritt.",
        "In „weiter“ stehen drei Wenn-Blöcke, dazwischen der Schritt. Der Hauptplan ruft „weiter“ auf, solange Nutrotto nicht am Ziel steht."
      ],
      "check": {
        "prompt": "Warum ist die Karottenprüfung der letzte Block der Funktion?",
        "answer": "Erst vor dem Schritt steht Nutrotto vor dem Feld mit der Karotte.",
        "distractors": [
          "Karotten dürfen nur am Ende eines Befehls gesammelt werden.",
          "Der Sensor „hier“ funktioniert nur am Ende eines Befehls."
        ],
        "explanation": "„vorne ist Karotte?“ prüft das Feld vor Nutrotto. Darum steht die Prüfung vor dem Schritt.",
        "misconception": "Die Reihenfolge der Blöcke ist egal"
      },
      "runden": [
        {
          "name": "Tor im Wasser",
          "karte": [
            "~~~~~~~~~~~",
            "~>k.X=.k.F~",
            "~~~r~~~~~~~",
            "~~~~~~~~~~~"
          ]
        }
      ]
    }
  },
  {
    "kapitel": 12,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "jungtiere-reihenfolge",
      "title": "Der Reihe nach ins Nest",
      "description": "Vier Jungtiere sitzen durcheinander hinter dem Nest, Nutrotto steht links vom Nest. Sie sollen in Nummernreihenfolge ins Nest: erst 1, dann 2, 3, 4. Nummer 1 sitzt 2 Felder hinter dem Nest, Nummer 2 sitzt 4, Nummer 3 sitzt 1 und Nummer 4 sitzt 3 Felder dahinter.",
      "concept": "Liste und Zähler",
      "difficulty": 4,
      "rolle": "transfer",
      "blocks": [
        "move",
        "left",
        "collect",
        "putDown",
        "repeat",
        "for",
        "set",
        "lists",
        "item"
      ],
      "solution": "strecken = [2, 4, 1, 3]\nmove()\nfor i in range(4):\n    for _ in range(strecken[i]):\n        move()\n    collect()\n    left()\n    left()\n    for _ in range(strecken[i]):\n        move()\n    put_down()\n    left()\n    left()",
      "requirements": {
        "types": [
          "for"
        ]
      },
      "tips": [
        "Schreibe die vier Entfernungen in eine Liste, in der Reihenfolge der Nummern 1 bis 4.",
        "Eine Zählschleife holt Jungtier für Jungtier: Der Zähler wählt den Listeneintrag (der erste hat Index 0).",
        "Jede Fahrt: so viele Felder hinaus, wie die Liste sagt, sammeln, umdrehen, genauso weit zurück, ablegen."
      ],
      "check": {
        "prompt": "Warum steht die Entfernung des Jungtiers mit Nummer 2 an Index 1 der Liste?",
        "answer": "Die Liste beginnt bei Index 0: Nummer 1 steht dort.",
        "distractors": [
          "Index 1 gehört der größten Entfernung in der ganzen Liste.",
          "Die Liste ist nach den Entfernungen geordnet."
        ],
        "explanation": "Nummern zählen ab 1, Indizes ab 0. Die Liste nutzt den Index der Zählvariablen.",
        "misconception": "Nummer und Index sind dieselbe Zahl"
      },
      "runden": [
        {
          "name": "Durcheinander",
          "karte": [
            "~~~~~~~~",
            "~>N3142~",
            "~~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": "all",
            "nestOrder": "ascending"
          }
        }
      ]
    }
  },
  {
    "kapitel": 2,
    "knobel": false,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "wo-waechst-schilf",
      "title": "Wo wächst Schilf?",
      "description": "Bringe Nutrotto zur Fahne. Wo am Rand Schilf wächst, kann „Brücke bauen“ eine Brücke legen. Am anderen Wasserfeld wächst kein Schilf: Dort muss Nutrotto außen herum.",
      "concept": "Planen: „bauen“ geht nur dort, wo Schilf wächst",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "build",
        "repeat",
        "if",
        "while",
        "senseAhead"
      ],
      "solution": "vorwaerts()\nbauen()\nvorwaerts()\nvorwaerts()\nrechts()\nvorwaerts()\nlinks()\nvorwaerts()\nvorwaerts()\nlinks()\nvorwaerts()",
      "tips": [],
      "runden": [
        {
          "name": "Schilf und Umweg",
          "karte": [
            "~~~~~~~~",
            "~>.=.~F~",
            "~~~~...~",
            "~~~~~~~~"
          ]
        }
      ],
      "requirements": {},
      "version": 1
    }
  },
  {
    "kapitel": 2,
    "knobel": false,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "karotten-und-stege",
      "title": "Sammeln und Bauen im Wechsel",
      "description": "Sammle die zwei Karotten und gehe zur Fahne. Zwischen den Karotten und vor der Fahne liegen zwei Wasserfelder mit Schilf. „sammeln“ erntet die Karotte vor {ihm}, „Brücke bauen“ wirkt auf das Feld vor {ihm}.",
      "concept": "Gleicher Plan, zwei Befehlsarten",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "build",
        "repeat",
        "if",
        "while",
        "senseAhead"
      ],
      "solution": "sammeln()\nvorwaerts()\nbauen()\nvorwaerts()\nsammeln()\nvorwaerts()\nbauen()\nvorwaerts()\nvorwaerts()",
      "tips": [],
      "runden": [
        {
          "name": "Zwei Karotten, zwei Brücken",
          "karte": [
            "~~~~~~~~",
            "~>k=k=F~",
            "~~~~~~~~"
          ]
        }
      ],
      "requirements": {},
      "version": 1
    }
  }
];
