/**
 * Garten-Kurs mit den Nutria-Mechaniken (docs/levelentwurf/garten.md).
 * Karotten werden von vorne geerntet; wer ein Karottenfeld betritt, tritt die Karotte platt.
 */
import type { KursLevel } from "./typen.ts";

export const kapitel4bis6: KursLevel[] = [
  {
    "kapitel": 4,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "durch-den-bau",
      "title": "Durch den Bau",
      "description": "Bringe Nutrotto zur Fahne auf der anderen Insel. Nutrotto schaut am Start nach rechts. Nach drei Feldern führt ein Bau auf die andere Insel. Nutrotto kommt am zweiten Erdloch heraus und schaut dorthin, wohin sich dessen Öffnung richtet. Die Fahne liegt von dort zwei Felder entfernt.",
      "concept": "Durch einen Bau gehen und am Ausgang neu orientieren",
      "difficulty": 2,
      "blocks": [
        "move",
        "right",
        "repeat"
      ],
      "solution": "for _ in range(3):\n    vorwaerts()\nrechts()\nfor _ in range(2):\n    vorwaerts()",
      "tips": [
        "Welche Öffnung hat das zweite Erdloch, und wohin schaut Nutrotto dort?",
        "Der Bau ist eine Tür, keine Strecke: Nach dem Herauskommen zählt nur die Blickrichtung am Ausgang.",
        "Plane zuerst die drei Schritte bis zum Eingang; prüfe dann am Ausgang, ob du dich drehen musst."
      ],
      "runden": [
        {
          "name": "Zwei Inseln",
          "karte": [
            "~~~~~~~~",
            "~>..A~~~",
            "~~~~~~~~",
            "~~~A~~~~",
            "~~~.~~~~",
            "~~~F~~~~",
            "~~~~~~~~"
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
      ],
      "version": 1,
      "check": {
        "prompt": "Nutrotto kommt aus einem Bau heraus. Wovon hängt ab, wohin {er} danach schaut?",
        "answer": "Von der Öffnung des Ausgangs: Nutrotto schaut in die Richtung, in die sich das zweite Erdloch öffnet.",
        "distractors": [
          "Von der Richtung, in die Nutrotto vor dem Bau geschaut hat.",
          "Von der Lage der Fahne: Nutrotto dreht sich beim Herauskommen zur Fahne."
        ],
        "explanation": "Der Bau setzt Nutrotto an das zweite Erdloch. Die Blickrichtung dort ist die Richtung, in die sich dieses Loch öffnet, nicht die alte Richtung und nicht die Fahne.",
        "misconception": "Die alte Blickrichtung bleibt nach dem Bau erhalten."
      }
    }
  },
  {
    "kapitel": 4,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "bau-richtung",
      "title": "Zwei Baue hintereinander",
      "description": "Bringe Nutrotto zur Fahne. Nutrotto schaut am Start nach rechts. Nach zwei Feldern liegt der erste Bau, nach drei weiteren der zweite. Der zweite Ausgang öffnet sich nach links; die Fahne liegt vier Felder entfernt auf dieser Seite.",
      "concept": "Die Öffnung des Ausgangs bestimmt die Blickrichtung",
      "difficulty": 2,
      "blocks": [
        "move",
        "repeat"
      ],
      "solution": "for _ in range(2):\n    vorwaerts()\nfor _ in range(3):\n    vorwaerts()\nfor _ in range(4):\n    vorwaerts()",
      "tips": [
        "Wo kommt Nutrotto aus dem zweiten Bau heraus, und wohin zeigt dort die Öffnung?",
        "Verfolge die Blickrichtung an jedem Ausgang. Am zweiten Ausgang zeigt sie schon zur Fahne.",
        "Beginne am ersten Bau: Prüfe die Öffnung, aus der Nutrotto dort herauskommt, bevor du die Schritte danach zählst."
      ],
      "runden": [
        {
          "name": "Zwei Baue",
          "karte": [
            "~~~~~~~~~",
            "~>.A~~~~~",
            "~~~~~~~~~",
            "~~~A..B~~",
            "~~~~~~~~~",
            "~~F...B~~",
            "~~~~~~~~~"
          ],
          "baue": [
            {
              "id": "A",
              "oeffnungen": [
                "W",
                "O"
              ]
            },
            {
              "id": "B",
              "oeffnungen": [
                "W",
                "W"
              ]
            }
          ]
        }
      ],
      "version": 1,
      "check": {
        "prompt": "Warum muss Nutrotto nach dem zweiten Bau nicht mehr zur Fahne drehen?",
        "answer": "Weil der zweite Ausgang nach links zeigt und die Fahne links von diesem Ausgang liegt.",
        "distractors": [
          "Weil Nutrotto nach jedem Bau automatisch zur Fahne schaut.",
          "Weil die Fahne direkt vor dem zweiten Ausgang liegt."
        ],
        "explanation": "Der zweite Bau dreht die Blickrichtung nach links. Die Fahne liegt in dieser Richtung, deshalb genügt Weitergehen.",
        "misconception": "Ein Bau ändert nur den Ort, nicht die Blickrichtung."
      }
    }
  },
  {
    "kapitel": 4,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "beet-reihen",
      "title": "Reihe für Reihe",
      "description": "Sammle in drei Reihen je vier Karotten und erreiche die Fahne unten links. Nutrotto schaut am Start nach rechts. Zwischen den Reihen liegt je ein freies Feld; der Rückweg führt nach jeder Reihe zum nächsten Reihenanfang, nach der dritten zur Fahne. Eine Wiederholung (Schleife) führt ihre Blöcke mehrmals aus: innen eine Reihe, außen alle drei. Du darfst höchstens 16 Blöcke benutzen.",
      "concept": "Zwei Wiederholungen ineinander: innen eine Reihe, außen alle Reihen",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "repeat"
      ],
      "solution": "for _ in range(3):\n    for _ in range(4):\n        sammeln()\n        vorwaerts()\n    rechts()\n    vorwaerts()\n    rechts()\n    for _ in range(4):\n        vorwaerts()\n    links()\n    vorwaerts()\n    links()",
      "tips": [
        "Wie viele Karotten sammelt die innere Wiederholung, und wie oft muss die äußere laufen?",
        "Baue zuerst den Plan für eine Reihe samt Rückweg. Setze diesen Plan dann in die äußere Wiederholung.",
        "Beginne mit der inneren Wiederholung: Sie enthält „sammeln“ und „vorwärts“ für eine Reihe."
      ],
      "runden": [
        {
          "name": "Drei Viererreihen",
          "karte": [
            "~~~~~~~",
            "~>kkkk~",
            "~.....~",
            "~.kkkk~",
            "~.....~",
            "~.kkkk~",
            "~.....~",
            "~F~~~~~",
            "~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "nested": true,
        "types": [
          "repeat"
        ],
        "maxBlocks": 16
      },
      "starter": "for _ in range(3):\n    for _ in range(4):\n        pass",
      "version": 1,
      "check": {
        "prompt": "Was gehört in die innere Wiederholung, und was in die äußere?",
        "answer": "Innen stehen „sammeln“ und „vorwärts“ für eine Reihe; außen stehen die drei Reihen mit dem Rückweg.",
        "distractors": [
          "Innen stehen alle drei Reihen; außen steht nur der Rückweg.",
          "Innen steht der Rückweg; außen stehen die Karotten einer Reihe."
        ],
        "explanation": "Die innere Wiederholung bearbeitet genau eine Reihe. Die äußere zählt die Reihen und enthält auch den Rückweg zum nächsten Reihenanfang.",
        "misconception": "Der Rückweg gehört in die innere Wiederholung."
      },
      "ablenker": [
        "left",
        "right"
      ]
    }
  },
  {
    "kapitel": 4,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "debug-reihen-bau",
      "title": "Nur eine Reihe geerntet",
      "description": "Im Startprogramm werden nur die Karotten der ersten Reihe gesammelt. Ändere genau eine Zahl, sodass Nutrotto beide Reihen sammelt und die Fahne erreicht. Nutrotto schaut am Start nach rechts; nach der ersten Reihe bringt {ihn} ein Bau zur zweiten. Die innere Wiederholung mit den drei Karotten stimmt.",
      "concept": "Die äußere Wiederholung zählt die Reihen",
      "difficulty": 2,
      "blocks": [
        "move",
        "collect",
        "repeat"
      ],
      "solution": "for _ in range(2):\n    for _ in range(3):\n        sammeln()\n        vorwaerts()\n    vorwaerts()",
      "tips": [
        "Welche der beiden Zahlen im Startprogramm entscheidet, wie viele Reihen abgearbeitet werden?",
        "Die innere Zahl passt zu den drei Karotten einer Reihe. Suche die Zahl, die zu den zwei Reihen gehört.",
        "Vergleiche die beiden Zahlen mit den zwei Reihen und den drei Karotten einer Reihe."
      ],
      "runden": [
        {
          "name": "Zwei Reihen",
          "karte": [
            "~~~~~~~",
            "~>kkkA~",
            "~~~~~~~",
            "~AkkkF~",
            "~~~~~~~"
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
      ],
      "requirements": {
        "nested": true,
        "editLimit": 1
      },
      "starter": "for _ in range(1):\n    for _ in range(3):\n        sammeln()\n        vorwaerts()\n    vorwaerts()",
      "version": 1,
      "check": {
        "prompt": "Warum muss die Zahl in der äußeren Wiederholung geändert werden?",
        "answer": "Weil die äußere Wiederholung die beiden Reihen zählt; die innere Zahl passt schon zu den drei Karotten einer Reihe.",
        "distractors": [
          "Weil die innere Wiederholung eine Karotte zu wenig sammelt.",
          "Weil der Bau nur nach zwei Durchläufen der inneren Wiederholung funktioniert."
        ],
        "explanation": "Die innere Wiederholung sammelt die drei Karotten. Die äußere Wiederholung bestimmt, wie viele Reihen folgen; mit der äußeren Zahl 1 wird die zweite Reihe nicht mehr gesammelt.",
        "misconception": "Die Zahl der Karotten und die Zahl der Reihen sind austauschbar."
      }
    }
  },
  {
    "kapitel": 4,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "debug-karotten-innen",
      "title": "Sammeln an der falschen Stelle",
      "description": "Im Startprogramm steht „sammeln“ an der falschen Stelle: Nutrotto tritt die Karotten der ersten Reihe platt und erreicht die Fahne nicht. Repariere das Programm, sodass Nutrotto alle acht Karotten sammelt und die Fahne erreicht. Nach der ersten Reihe bringt {ihn} ein Bau zur zweiten. Du hast zwei Änderungen.",
      "concept": "Eine Aktion gehört in die Wiederholung, die sie wiederholt",
      "difficulty": 2,
      "blocks": [
        "move",
        "collect",
        "repeat"
      ],
      "solution": "for _ in range(2):\n    for _ in range(4):\n        sammeln()\n        vorwaerts()\n    vorwaerts()",
      "tips": [
        "Welche Aktion soll bei jeder Karotte passieren, und wo steht sie im Startprogramm?",
        "Die innere Wiederholung läuft einmal pro Karotte. Alles, was pro Karotte passieren soll, muss in ihr stehen.",
        "Vergleiche die innere Wiederholung mit einer Reihe: Dort fehlt zwischen den Schritten der Befehl „sammeln“."
      ],
      "runden": [
        {
          "name": "Zwei Reihen mit vier Karotten",
          "karte": [
            "~~~~~~~~",
            "~>kkkkA~",
            "~~~~~~~~",
            "~AkkkkF~",
            "~~~~~~~~"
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
      ],
      "requirements": {
        "nested": true,
        "editLimit": 2
      },
      "starter": "for _ in range(2):\n    for _ in range(4):\n        vorwaerts()\n    sammeln()\n    vorwaerts()",
      "version": 1,
      "check": {
        "prompt": "Warum sammelt das Startprogramm nicht alle acht Karotten?",
        "answer": "Weil „sammeln“ außerhalb der inneren Wiederholung steht und die inneren Schritte die Karotten nur platt treten.",
        "distractors": [
          "Weil die innere Wiederholung nur drei statt vier Schritte macht.",
          "Weil der Bau nach der ersten Reihe die gesammelten Karotten wieder entfernt."
        ],
        "explanation": "Die innere Wiederholung wiederholt nur „vorwärts“. Danach steht Nutrotto direkt vor dem Bau; dort liegt keine Karotte, „sammeln“ findet nichts und das Programm stoppt, bevor die zweite Reihe beginnt.",
        "misconception": "Ein Befehl außerhalb der Wiederholung wirkt trotzdem bei jedem Durchlauf."
      }
    }
  },
  {
    "kapitel": 4,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "reihen-mit-bau",
      "title": "Reihen mit Abkürzung",
      "description": "Sammle in drei Reihen je vier Karotten und erreiche die Fahne. Nutrotto schaut am Start nach rechts. Am Ende der ersten beiden Reihen bringt ein Bau Nutrotto an den Anfang der nächsten Reihe; die dritte Reihe endet an der Fahne. Nutze eine äußere Wiederholung für die Reihen und darin eine innere für die vier Karotten. Du darfst höchstens 8 Blöcke benutzen.",
      "concept": "Baue übernehmen den Wechsel zwischen den Reihen",
      "difficulty": 3,
      "blocks": [
        "move",
        "collect",
        "repeat"
      ],
      "solution": "for _ in range(3):\n    for _ in range(4):\n        sammeln()\n        vorwaerts()\n    vorwaerts()",
      "tips": [
        "Was passiert am Ende der ersten beiden Reihen, und warum brauchst du dort keinen Rückweg?",
        "Der Bau übernimmt die Wende. Dein Programm muss nur Reihe für Reihe sammeln und am Reihenende ein Feld weitergehen.",
        "Setze zuerst die innere Wiederholung für die vier Karotten; danach kommt der Schritt in den Bau."
      ],
      "runden": [
        {
          "name": "Drei Reihen",
          "karte": [
            "~~~~~~~~",
            "~>kkkkA~",
            "~~~~~~~~",
            "~AkkkkB~",
            "~~~~~~~~",
            "~BkkkkF~",
            "~~~~~~~~"
          ],
          "baue": [
            {
              "id": "A",
              "oeffnungen": [
                "W",
                "O"
              ]
            },
            {
              "id": "B",
              "oeffnungen": [
                "W",
                "O"
              ]
            }
          ]
        }
      ],
      "requirements": {
        "nested": true,
        "types": [
          "repeat"
        ],
        "maxBlocks": 8
      },
      "version": 1,
      "check": {
        "prompt": "Warum ist dieses Programm kürzer als ein Programm mit Rückweg?",
        "answer": "Weil die Baue Nutrotto am Reihenende direkt zum Anfang der nächsten Reihe bringen; der lange Rückweg entfällt.",
        "distractors": [
          "Weil die innere Wiederholung alle drei Reihen auf einmal sammelt.",
          "Weil Nutrotto nach jedem Bau automatisch zur Fahne läuft."
        ],
        "explanation": "Der Bau übernimmt den Ortswechsel und die Blickrichtung. Das Programm muss nur die vier Karotten je Reihe sammeln und einen Schritt in den Bau machen.",
        "misconception": "Der Bau muss im Programm mit einer Drehung vorbereitet werden."
      }
    }
  },
  {
    "kapitel": 4,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "schlangenbeet",
      "title": "Das Schlangenbeet",
      "description": "Sammle in vier Reihen je fünf Karotten und erreiche die Fahne. Nutrotto schaut am Start nach rechts. Am Ende der ersten drei Reihen bringt ein Bau Nutrotto zur nächsten Reihe; die vierte Reihe endet an der Fahne. Die Baue bestimmen dabei die neue Blickrichtung. Du darfst höchstens 8 Blöcke benutzen.",
      "concept": "Baue verbinden die Reihen und drehen Nutrotto",
      "difficulty": 3,
      "blocks": [
        "move",
        "collect",
        "repeat"
      ],
      "solution": "for _ in range(4):\n    for _ in range(5):\n        sammeln()\n        vorwaerts()\n    vorwaerts()",
      "tips": [
        "In welche Richtung schaut Nutrotto nach jedem Bau, und wo liegt die nächste Reihe?",
        "Die Baue verbinden die Reihen und drehen Nutrotto. Plane die Wende nicht mit eigenen Drehungen.",
        "Schreibe zuerst die innere Wiederholung für fünf Karotten; am Reihenende genügt ein Schritt in den Bau."
      ],
      "runden": [
        {
          "name": "Schlangenbeet",
          "karte": [
            "~~~~~~~~~",
            "~>kkkkkA~",
            "~~~~~~~~~",
            "~BkkkkkA~",
            "~~~~~~~~~",
            "~BkkkkkC~",
            "~~~~~~~~~",
            "~FkkkkkC~",
            "~~~~~~~~~"
          ],
          "baue": [
            {
              "id": "A",
              "oeffnungen": [
                "W",
                "W"
              ]
            },
            {
              "id": "B",
              "oeffnungen": [
                "O",
                "O"
              ]
            },
            {
              "id": "C",
              "oeffnungen": [
                "W",
                "W"
              ]
            }
          ]
        }
      ],
      "requirements": {
        "nested": true,
        "types": [
          "repeat"
        ],
        "maxBlocks": 8
      },
      "version": 1,
      "check": {
        "prompt": "Warum enthält der Plan keine Drehung nach einer Reihe?",
        "answer": "Weil jeder Bau Nutrotto zur nächsten Reihe bringt und dort schon in die richtige Richtung schaut.",
        "distractors": [
          "Weil Nutrotto auf dem Schlangenbeet geradeaus bis zum Ende geht.",
          "Weil die Fahne nach jeder Reihe die Blickrichtung vorgibt."
        ],
        "explanation": "Die Baue übernehmen Ortswechsel und Blickrichtung. Nach dem Herauskommen zeigt Nutrotto in die Richtung der nächsten Reihe; eigene Drehungen würden die Richtung wieder ändern.",
        "misconception": "Nach jedem Bau muss Nutrotto selbst zur nächsten Reihe drehen."
      }
    }
  },
  {
    "kapitel": 4,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "beetanlage",
      "title": "Die Beetanlage",
      "description": "Sammle alle 15 Karotten und erreiche die Fahne. Nutrotto schaut am Start nach rechts. Drei Reihen mit je vier Karotten sind durch Baue verbunden; der letzte Bau führt zu drei Karotten untereinander. Nutze für die Reihen zwei Wiederholungen ineinander und danach eine einfache Wiederholung für die drei Karotten. Du darfst höchstens 10 Blöcke benutzen.",
      "concept": "Zwei Muster: Reihen über Baue und eine Strecke nach unten",
      "difficulty": 3,
      "blocks": [
        "move",
        "collect",
        "repeat"
      ],
      "solution": "for _ in range(3):\n    for _ in range(4):\n        sammeln()\n        vorwaerts()\n    vorwaerts()\nfor _ in range(3):\n    sammeln()\n    vorwaerts()\nvorwaerts()",
      "tips": [
        "Aus wie vielen Teilen besteht der Weg, und wo endet der Reihenteil?",
        "Der letzte Bau dreht Nutrotto nach unten. Der zweite Teil ist keine Reihe mehr, sondern eine kurze Wiederholung in dieser Richtung.",
        "Baue zuerst den Reihenteil mit der äußeren und inneren Wiederholung; prüfe danach die Blickrichtung am letzten Bau."
      ],
      "runden": [
        {
          "name": "Anlage",
          "karte": [
            "~~~~~~~~",
            "~>kkkkA~",
            "~~~~~~~~",
            "~AkkkkB~",
            "~~~~~~~~",
            "~BkkkkC~",
            "~~~~~~~~",
            "~~~~~~C~",
            "~~~~~~k~",
            "~~~~~~k~",
            "~~~~~~k~",
            "~~~~~~F~",
            "~~~~~~~~"
          ],
          "baue": [
            {
              "id": "A",
              "oeffnungen": [
                "W",
                "O"
              ]
            },
            {
              "id": "B",
              "oeffnungen": [
                "W",
                "O"
              ]
            },
            {
              "id": "C",
              "oeffnungen": [
                "W",
                "S"
              ]
            }
          ]
        }
      ],
      "requirements": {
        "nested": true,
        "types": [
          "repeat"
        ],
        "maxBlocks": 10
      },
      "version": 1,
      "check": {
        "prompt": "Warum braucht der untere Teil eine eigene Wiederholung?",
        "answer": "Weil nach dem letzten Bau drei Karotten untereinander liegen und eine andere Anzahl als die vier Karotten pro Reihe gesammelt wird.",
        "distractors": [
          "Weil der letzte Bau die Wiederholung für die Reihen beendet und eine Drehung verlangt.",
          "Weil die drei Karotten untereinander in die innere Reihen-Wiederholung gehören."
        ],
        "explanation": "Der Reihenteil sammelt drei mal vier Karotten. Nach dem letzten Bau zeigt Nutrotto nach unten; dort folgen drei Karotten, also eine eigene Wiederholung mit der Zahl 3.",
        "misconception": "Die Zahl der Reihen gilt auch für die Karotten untereinander."
      }
    }
  },
  {
    "kapitel": 4,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "gartenraster",
      "title": "Der große Garten",
      "description": "Sammle in drei Reihen je fünf Karotten und erreiche die Fahne unten links. Nutrotto schaut am Start nach rechts. Die Reihen sind fünf Felder lang und liegen zwei Felder auseinander; die Fahne liegt zwei Felder unter der letzten Reihe am linken Rand. Du darfst höchstens 14 Blöcke benutzen.",
      "concept": "Einen Reihenplan auf eine größere Welt übertragen",
      "difficulty": 3,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "repeat"
      ],
      "solution": "for _ in range(3):\n    for _ in range(5):\n        sammeln()\n        vorwaerts()\n    rechts()\n    vorwaerts()\n    rechts()\n    for _ in range(5):\n        vorwaerts()\n    links()\n    vorwaerts()\n    links()",
      "tips": [
        "Wie lang ist eine Reihe hier, und wie viele Schritte brauchst du auf dem Rückweg?",
        "Trenne den Plan in „eine Reihe sammeln“ und „zur nächsten Reihe kommen“. Beide Teile wiederholen sich.",
        "Beginne mit der inneren Wiederholung: Sie sammelt die fünf Karotten einer Reihe."
      ],
      "runden": [
        {
          "name": "Drei Fünferreihen",
          "karte": [
            "~~~~~~~~",
            "~>kkkkk~",
            "~......~",
            "~.kkkkk~",
            "~......~",
            "~.kkkkk~",
            "~......~",
            "~F~~~~~~",
            "~~~~~~~~"
          ]
        }
      ],
      "rolle": "transfer",
      "requirements": {
        "types": [
          "repeat"
        ],
        "nested": true,
        "maxBlocks": 14
      },
      "starter": "for _ in range(3):\n    pass",
      "version": 1,
      "check": {
        "prompt": "Was musst du beim Übertragen auf die größere Welt ändern?",
        "answer": "Karotten pro Reihe und Rückweg sind hier fünf statt vier; die drei Reihen und die Wende bleiben gleich.",
        "distractors": [
          "Die Reihenfolge der Drehungen, weil die Fahne unten links liegt.",
          "Die Zahl der Reihen: Es sind hier vier statt drei."
        ],
        "explanation": "Die Welt ist nur breiter: drei Reihen, aber je fünf Karotten. Auch der Rückweg ist ein Feld länger; die Wende bleibt gleich.",
        "misconception": "Bei einer größeren Welt muss der ganze Plan neu erfunden werden."
      },
      "ablenker": [
        "left",
        "right"
      ]
    }
  },
  {
    "kapitel": 4,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "raster-kompakt",
      "title": "Ernten und heimkehren",
      "description": "Sammle die drei Reihen mit je vier Karotten und kehre zum Start zurück. Nutrotto schaut am Start nach rechts und soll am Ende wieder nach rechts schauen. Am linken Rand führt ein Weg zurück nach oben. Du darfst höchstens 16 Blöcke benutzen.",
      "concept": "Hin und zurück: Der Rückweg ist ein eigener Teil mit eigener Richtung",
      "difficulty": 4,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "repeat"
      ],
      "solution": "for _ in range(3):\n    for _ in range(4):\n        sammeln()\n        vorwaerts()\n    rechts()\n    vorwaerts()\n    rechts()\n    for _ in range(4):\n        vorwaerts()\n    links()\n    vorwaerts()\n    links()\nlinks()\nfor _ in range(6):\n    vorwaerts()\nrechts()",
      "tips": [
        "Wo endet der Rückweg, und in welche Richtung muss Nutrotto dort schauen?",
        "Der Rückweg gehört in die Reihen-Wiederholung: Nach jeder Reihe kommst du nach unten und zurück zum linken Rand. Danach führt ein Weg nach oben.",
        "Setze nach der Reihen-Wiederholung zuerst „links drehen“; danach folgt der Rückweg am linken Rand nach oben."
      ],
      "runden": [
        {
          "name": "Hin und zurück",
          "karte": [
            "~~~~~~~",
            "~>kkkk~",
            "~.....~",
            "~.kkkk~",
            "~.....~",
            "~.kkkk~",
            "~.....~",
            "~.~~~~~",
            "~~~~~~~"
          ],
          "erwartet": {
            "position": "start",
            "collected": "all",
            "direction": 1
          }
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "nested": true,
        "maxBlocks": 16
      },
      "version": 1,
      "check": {
        "prompt": "Warum reicht es nicht, nach der letzten Reihe einfach weiterzugehen?",
        "answer": "Weil Nutrotto sonst am unteren Rand weiterläuft; der Rückweg führt am linken Rand nach oben zum Start, und dort muss die Blickrichtung wieder nach rechts zeigen.",
        "distractors": [
          "Weil nach der letzten Reihe noch eine vierte Reihe mit Karotten kommt.",
          "Weil Nutrotto am Start automatisch anhält und sich nicht mehr drehen kann."
        ],
        "explanation": "Das Ziel ist der Start mit Blick nach rechts. Nach der letzten Reihe steht Nutrotto unten links; von dort muss {er} am linken Rand nach oben und am Ende noch einmal nach rechts drehen.",
        "misconception": "Am Start reicht die Position; die Blickrichtung ist egal."
      }
    }
  },
  {
    "kapitel": 4,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "bau-gaerten",
      "title": "Gärten mit mehreren Reihen",
      "description": "Sammle in zwei Gärten je zwei Reihen mit drei Karotten und erreiche die Fahne. Nutrotto schaut am Start nach rechts. Der erste Garten liegt waagerecht; der zweite liegt senkrecht und wird über Baue erreicht. Achte an jedem Bau auf die Öffnung, aus der Nutrotto herauskommt. Du darfst höchstens 9 Blöcke benutzen.",
      "concept": "Drei Wiederholungen ineinander und Bau-Öffnungen lesen",
      "difficulty": 4,
      "blocks": [
        "move",
        "collect",
        "repeat"
      ],
      "solution": "for _ in range(2):\n    for _ in range(2):\n        for _ in range(3):\n            sammeln()\n            vorwaerts()\n        vorwaerts()\n    vorwaerts()",
      "tips": [
        "Aus welcher Richtung kommt Nutrotto nach dem Bau B heraus, und wo liegt die nächste Reihe?",
        "Der zweite Garten ist wie der erste aufgebaut, nur um 90 Grad gedreht. Die Baue übernehmen die Richtungswechsel.",
        "Setze zuerst die innerste Wiederholung für die drei Karotten; dann kommt der Schritt in den Bau."
      ],
      "runden": [
        {
          "name": "Zwei Gärten",
          "karte": [
            "~~~~~~~",
            "~>kkkA~",
            "~~~~~~~",
            "~AkkkB~",
            "~~~~~~~",
            "~B~C~D~",
            "~.~k~F~",
            "~k~k~~~",
            "~k~k~~~",
            "~k~D~~~",
            "~C~~~~~"
          ],
          "baue": [
            {
              "id": "A",
              "oeffnungen": [
                "W",
                "O"
              ]
            },
            {
              "id": "B",
              "oeffnungen": [
                "W",
                "S"
              ]
            },
            {
              "id": "C",
              "oeffnungen": [
                "S",
                "N"
              ]
            },
            {
              "id": "D",
              "oeffnungen": [
                "S",
                "N"
              ]
            }
          ]
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "nested": true,
        "maxBlocks": 9
      },
      "version": 1,
      "check": {
        "prompt": "Warum brauchst du im zweiten Garten keine eigenen Drehungen?",
        "answer": "Weil die Baue C und D Nutrotto jeweils in die senkrechte Richtung des zweiten Gartens bringen und dort ausrichten.",
        "distractors": [
          "Weil Nutrotto nach dem ersten Garten automatisch nach rechts schaut.",
          "Weil im zweiten Garten nur zwei Reihen mit je vier Karotten liegen."
        ],
        "explanation": "Die Baue verbinden die Reihen und geben die neue Blickrichtung vor. C führt in den senkrechten Garten, D führt zur Fahne; eigene Drehungen würden davon abweichen.",
        "misconception": "Die Öffnung eines Baus ist nur für den Ort wichtig, nicht für die Blickrichtung."
      }
    }
  },
  {
    "kapitel": 5,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "nur-wenn-vorhanden",
      "title": "Erst schauen, dann sammeln",
      "description": "Sammle auf dem Weg alle Karotten und erreiche die Fahne. Nutrotto schaut am Start nach rechts; die Fahne steht fünf Felder entfernt, die Karotten liegen in den beiden Welten woanders. „vorne ist …?“ prüft mit „Karotte“, ob vor Nutrotto eine Karotte liegt. Der Block „wenn … dann … sonst“ prüft die Bedingung: Ist sie wahr, läuft der Teil nach „dann“; ist sie falsch, läuft der Teil nach „sonst“.",
      "concept": "Nur sammeln, wenn wirklich eine Karotte vorne liegt",
      "difficulty": 2,
      "blocks": [
        "move",
        "collect",
        "repeat",
        "if",
        "senseAhead"
      ],
      "solution": "for _ in range(5):\n    if karotte_vorne():\n        sammeln()\n    vorwaerts()",
      "tips": [
        "Was passiert, wenn du „sammeln“ ohne Prüfung ausführst und vor Nutrotto keine Karotte liegt?",
        "Prüfe an jeder Stelle zuerst, was vor Nutrotto liegt. Nur bei „wahr“ darf „sammeln“ laufen.",
        "Setze den Block „wenn … dann … sonst“ in die Wiederholung; in den Teil nach „dann“ kommt „sammeln“."
      ],
      "runden": [
        {
          "name": "Karotten auf 1, 3 und 5",
          "karte": [
            "~~~~~~~~",
            "~>k.k.f~",
            "~~~~~~~~"
          ]
        },
        {
          "name": "Karotten auf 2 und 4",
          "karte": [
            "~~~~~~~~",
            "~>.k.kF~",
            "~~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "types": [
          "if"
        ],
        "authoredCases": true
      },
      "starter": "for _ in range(5):\n    vorwaerts()",
      "version": 1,
      "check": {
        "prompt": "Warum reicht es nicht, in jedem Feld „sammeln“ auszuführen?",
        "answer": "Weil „sammeln“ ohne Karotte vor Nutrotto das Programm stoppt; der Block „wenn … dann … sonst“ führt „sammeln“ nur aus, wenn „vorne ist …?“ mit „Karotte“ wahr meldet.",
        "distractors": [
          "Weil „sammeln“ nur auf dem Feld der Fahne funktioniert.",
          "Weil der Block „wenn … dann …“ auch bei falscher Bedingung den Teil nach „dann“ ausführt."
        ],
        "explanation": "Die Karotten liegen nicht auf jedem Feld. Der Block „vorne ist …?“ meldet „wahr“ nur vor einer Karotte; nur dann darf „sammeln“ laufen, sonst stoppt das Programm.",
        "misconception": "„sammeln“ kann überall ausgeführt werden und sammelt einfach nichts."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 5,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "freier-weg",
      "title": "Geradeaus oder abbiegen?",
      "description": "Bringe Nutrotto zur Fahne. Nutrotto schaut am Start nach rechts. In einer Welt liegt die Fahne ein Feld voraus; in der anderen ist vorne Wasser und die Fahne liegt ein Feld links. Der Block „wenn … dann … sonst“ wählt den passenden Weg.",
      "concept": "Mit „wenn … dann … sonst“ beide Wege abdecken",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "senseAhead",
        "if"
      ],
      "solution": "if weg_frei_vorne():\n    vorwaerts()\nelse:\n    links()\n    vorwaerts()",
      "tips": [
        "Woran erkennst du vor dem ersten Schritt, welcher der beiden Fälle gilt?",
        "Der Teil nach „dann“ gilt für freien Weg, der Teil nach „sonst“ für Wasser vorne.",
        "Beginne den Teil nach „sonst“ mit einer Drehung; prüfe dann, ob ein Schritt zur Fahne reicht."
      ],
      "runden": [
        {
          "name": "Vorne frei",
          "karte": [
            "~~~~",
            "~>F~",
            "~~~~"
          ]
        },
        {
          "name": "Vorne Wasser, links frei",
          "karte": [
            "~~~",
            "~F~",
            "~>~",
            "~~~"
          ]
        }
      ],
      "requirements": {
        "types": [
          "if"
        ],
        "authoredCases": true
      },
      "starter": "if weg_frei_vorne():\n    vorwaerts()",
      "version": 1,
      "check": {
        "prompt": "Was passiert im Block „wenn … dann … sonst“, wenn vorne Wasser liegt?",
        "answer": "Es läuft nur der Teil nach „sonst“: Nutrotto dreht sich nach links und geht ein Feld zur Fahne.",
        "distractors": [
          "Es laufen beide Teile nacheinander: erst vorwärts, dann links und vorwärts.",
          "Es läuft der Teil nach „dann“, weil Wasser auch ein Feld ist."
        ],
        "explanation": "„wenn … dann … sonst“ prüft die Bedingung einmal. Bei „Weg frei“ läuft der Teil nach „dann“, bei Wasser der Teil nach „sonst“; nur einer von beiden läuft.",
        "misconception": "Beide Teile des wenn-Blocks laufen hintereinander."
      },
      "zufall": {
        "generator": "runden.auswahl"
      },
      "ablenker": [
        "left"
      ]
    }
  },
  {
    "kapitel": 5,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "das-steintor",
      "title": "Das Steintor",
      "description": "Bringe Nutrotto zur Fahne. Nutrotto schaut am Start nach rechts; zwei Felder voraus liegt rechts eine Nische mit einer Riegelrübe. Ein Steintor versperrt den Weg. Frisst Nutrotto die Riegelrübe mit „sammeln“, kippt das Tor um und der Weg wird frei.",
      "concept": "Riegelrübe fressen, dann geht das Steintor auf",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "repeat"
      ],
      "solution": "for _ in range(2):\n    vorwaerts()\nrechts()\nvorwaerts()\nsammeln()\nlinks()\nlinks()\nvorwaerts()\nrechts()\nfor _ in range(5):\n    vorwaerts()",
      "tips": [
        "Wo liegt die Riegelrübe, und wie kommst du von dort wieder auf den Weg?",
        "Die Rübe wirkt auf das Tor, auch wenn du nicht direkt davor stehst. Merke dir die Richtung zurück zum Weg.",
        "Gehe zuerst die zwei Felder bis zum Feld neben der Nische und drehe dort nach rechts."
      ],
      "runden": [
        {
          "name": "Tor mit Rübe",
          "karte": [
            "~~~~~~~~~~",
            "~>...R..F~",
            "~~~r~~~~~~",
            "~~~~~~~~~~"
          ]
        }
      ],
      "version": 1,
      "check": {
        "prompt": "Was muss Nutrotto tun, damit das Steintor umkippt?",
        "answer": "Nutrotto muss die Riegelrübe in der Nische mit „sammeln“ fressen; dann kippt das zugehörige Steintor um.",
        "distractors": [
          "Nutrotto muss gegen das Steintor laufen, dann öffnet es sich.",
          "Nutrotto muss auf dem Feld vor dem Tor „sammeln“ ausführen, obwohl dort keine Rübe liegt."
        ],
        "explanation": "Die Riegelrübe ist der Auslöser. Sie liegt in der Nische neben dem Weg; erst nach dem Fressen ist das Tor kein Hindernis mehr.",
        "misconception": "Das Tor öffnet sich schon durch Berühren oder durch einfaches Davorstehen."
      }
    }
  },
  {
    "kapitel": 5,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "sicherer-weg",
      "title": "Ein kluger Umweg",
      "description": "Bringe Nutrotto zur Fahne. Nutrotto schaut am Start nach rechts. Der Weg hat eine Ecke nach links; die beiden Teilstücke sind 4 und 4, 5 und 3 oder 3 und 5 Felder lang, zusammen sind es immer acht Felder. Vor der Ecke liegt Wasser, deshalb geht es dort nicht geradeaus weiter.",
      "concept": "An jeder Stelle prüfen, wo der Weg weitergeht",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "senseAhead",
        "repeat",
        "if"
      ],
      "solution": "for _ in range(8):\n    if weg_frei_vorne():\n        vorwaerts()\n    else:\n        links()\n        vorwaerts()",
      "tips": [
        "Wie viele Schritte liegen vor der Ecke, und wie viele danach?",
        "Du kennst die Länge der Teilstücke nicht. Prüfe deshalb vor jedem Schritt, ob vorne frei ist.",
        "Setze in die Wiederholung zuerst die Prüfung „vorne ist …?“ mit „Weg frei“; der Teil nach „sonst“ beginnt mit „links drehen“."
      ],
      "runden": [
        {
          "name": "Vier und vier",
          "karte": [
            "~~~~~~~",
            "~####F~",
            "~####.~",
            "~####.~",
            "~####.~",
            "~>....~",
            "~~~~~~~"
          ]
        },
        {
          "name": "Fünf und drei",
          "karte": [
            "~~~~~~~~",
            "~~~~~~~~",
            "~#####F~",
            "~#####.~",
            "~#####.~",
            "~>.....~",
            "~~~~~~~~"
          ]
        },
        {
          "name": "Drei und fünf",
          "karte": [
            "~~~~~~",
            "~###F~",
            "~###.~",
            "~###.~",
            "~###.~",
            "~###.~",
            "~>...~",
            "~~~~~~"
          ]
        }
      ],
      "requirements": {
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum funktioniert ein Programm mit der festen Folge „vier vorwärts, links, vier vorwärts“ nicht in allen drei Welten?",
        "answer": "Weil die Ecke in den drei Welten nach 4, 5 oder 3 Feldern kommt; nur eine Prüfung vor jedem Schritt findet sie in jeder Welt.",
        "distractors": [
          "Weil die Fahne in den drei Welten jeweils auf der anderen Seite liegt.",
          "Weil „links drehen“ an der Ecke die Blickrichtung nicht ändert."
        ],
        "explanation": "Die Gesamtlänge ist immer acht, aber die Ecke liegt unterschiedlich. Ein fester Plan passt nur zu einer Welt; die Prüfung „Weg frei“ reagiert auf die Ecke.",
        "misconception": "Die Gesamtlänge legt auch die Lage der Ecke fest."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 5,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "tor-oeffnen",
      "title": "Tor zu? Rübe holen",
      "description": "Bringe Nutrotto zur Fahne. Nutrotto schaut am Start nach rechts; der Weg ist sieben Felder lang. Auf dem Weg stehen zwei Steintore an wechselnden Stellen. Zu jedem Tor gehört eine Riegelrübe in einer Nische rechts neben dem Feld davor. Ist vorne ein Tor zu, hole zuerst die Rübe.",
      "concept": "Nur bei geschlossenem Tor die Rübe holen",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "senseAhead",
        "gateShut",
        "repeat",
        "if"
      ],
      "solution": "for _ in range(7):\n    if tor_zu_vorne():\n        rechts()\n        vorwaerts()\n        sammeln()\n        links()\n        links()\n        vorwaerts()\n        rechts()\n    vorwaerts()",
      "tips": [
        "Woran erkennst du, dass Nutrotto vor einem geschlossenen Tor steht?",
        "Der Teil mit der Rübe gehört in den Teil nach „dann“ des Blocks „wenn … dann … sonst“ und läuft nicht bei jedem Schritt.",
        "Setze in die Wiederholung zuerst die Prüfung auf „Tor zu“; im Teil nach „dann“ beginnt die Nische mit „rechts drehen“."
      ],
      "runden": [
        {
          "name": "Tore weit auseinander",
          "karte": [
            "~~~~~~~~~~",
            "~>..R..SF~",
            "~~~r~~s~~~",
            "~~~~~~~~~~"
          ]
        },
        {
          "name": "Erstes Tor früh",
          "karte": [
            "~~~~~~~~~~",
            "~>.R..S.F~",
            "~~r~~s~~~~",
            "~~~~~~~~~~"
          ]
        },
        {
          "name": "Tore dicht beisammen",
          "karte": [
            "~~~~~~~~~~",
            "~>...R.SF~",
            "~~~~r~s~~~",
            "~~~~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Wann darf Nutrotto die Nische mit der Riegelrübe betreten?",
        "answer": "Nur wenn „vorne ist …?“ mit „Tor zu“ wahr meldet; dann liegt die Rübe in der Nische rechts neben dem Feld vor dem Tor.",
        "distractors": [
          "Bei jedem Schritt, weil in jeder Nische eine Rübe liegt.",
          "Nur wenn vorne Wasser liegt, weil die Nische dann frei ist."
        ],
        "explanation": "Die Nische gehört zu einem bestimmten Tor. Der Block „vorne ist …?“ mit „Tor zu“ sagt, wann die Rübe gebraucht wird; sonst würde Nutrotto unnötig von der Fahne weglaufen.",
        "misconception": "Die Rübe muss immer geholt werden, egal ob ein Tor vorne ist."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 5,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "bauen-wenn-wasser",
      "title": "Land oder Brücke?",
      "description": "Überquere den Weg und erreiche die Fahne. Nutrotto schaut am Start nach rechts; der Weg ist drei Felder lang. An wechselnden Stellen liegen ein oder zwei Wasserfelder mit Schilf. Baue nur dann eine Brücke, wenn vor Nutrotto Wasser liegt.",
      "concept": "Nur über Wasser eine Brücke bauen",
      "difficulty": 2,
      "blocks": [
        "move",
        "build",
        "senseAhead",
        "repeat",
        "if"
      ],
      "solution": "for _ in range(3):\n    if wasser_vorne():\n        bauen()\n    vorwaerts()",
      "tips": [
        "Woran erkennst du vor dem Schritt, dass eine Brücke nötig ist?",
        "Baue nicht auf Verdacht: „Brücke bauen“ funktioniert nur auf einem Wasserfeld mit Schilf direkt vor Nutrotto.",
        "Setze in die Wiederholung zuerst die Prüfung „vorne ist …?“ mit „Wasser“; in den Teil nach „dann“ kommt „Brücke bauen“."
      ],
      "runden": [
        {
          "name": "Wasser vorne",
          "karte": [
            "~~~~~~",
            "~>=.F~",
            "~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 4,
              "z": 1
            },
            "collected": "all",
            "built": "all"
          }
        },
        {
          "name": "Wasser hinten",
          "karte": [
            "~~~~~~",
            "~>.=F~",
            "~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 4,
              "z": 1
            },
            "collected": "all",
            "built": "all"
          }
        },
        {
          "name": "Zwei Wasserfelder hintereinander",
          "karte": [
            "~~~~~~",
            "~>==F~",
            "~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 4,
              "z": 1
            },
            "collected": "all",
            "built": "all"
          }
        }
      ],
      "requirements": {
        "types": [
          "if",
          "build"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Was passiert, wenn du „Brücke bauen“ auf einem Feld ohne Wasser ausführst?",
        "answer": "Das Programm stoppt, weil „Brücke bauen“ nur auf einem Wasserfeld mit Schilf direkt vor Nutrotto funktioniert.",
        "distractors": [
          "Es wird trotzdem eine Brücke gebaut, die später gebraucht wird.",
          "Nutrotto geht automatisch ein Feld weiter und baut dort die Brücke."
        ],
        "explanation": "Bauen braucht ein Wasserfeld mit Schilf vor Nutrotto. Deshalb prüft der Plan zuerst mit „vorne ist …?“ und „Wasser“, ob gebaut werden muss.",
        "misconception": "„Brücke bauen“ kann überall ausgeführt werden und legt die Brücke irgendwohin."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 5,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "ernte-und-tore",
      "title": "Karotten und Tore",
      "description": "Sammle alle Karotten und erreiche die Fahne. Nutrotto schaut am Start nach rechts; der Weg ist acht Felder lang. Auf dem Weg liegen Karotten und zwei Steintore an wechselnden Stellen. Ist vorne ein Tor zu, hole die Riegelrübe aus der Nische rechts; danach sammelst du die Karotte vor Nutrotto, wenn dort eine liegt.",
      "concept": "Zwei Prüfungen pro Schritt: Tor und Karotte",
      "difficulty": 3,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "senseAhead",
        "gateShut",
        "repeat",
        "if"
      ],
      "solution": "for _ in range(8):\n    if tor_zu_vorne():\n        rechts()\n        vorwaerts()\n        sammeln()\n        links()\n        links()\n        vorwaerts()\n        rechts()\n    if karotte_vorne():\n        sammeln()\n    vorwaerts()",
      "tips": [
        "Welche zwei Dinge können vor Nutrotto liegen, und was tust du jeweils?",
        "Die Tor-Prüfung und die Karotten-Prüfung sind zwei getrennte „wenn“-Blöcke; der zweite gehört nicht in den Teil nach „dann“ des ersten.",
        "Setze zuerst die Tor-Prüfung samt dem Teil, der die Rübe holt; danach folgt die Karotten-Prüfung vor dem Schritt."
      ],
      "runden": [
        {
          "name": "Karotten vor den Toren",
          "karte": [
            "~~~~~~~~~~~",
            "~>k.Rk.kSF~",
            "~~~r~~~s~~~",
            "~~~~~~~~~~~"
          ]
        },
        {
          "name": "Erstes Tor früh",
          "karte": [
            "~~~~~~~~~~~",
            "~>.R.kk.SF~",
            "~~r~~~~s~~~",
            "~~~~~~~~~~~"
          ]
        },
        {
          "name": "Karotten am Anfang",
          "karte": [
            "~~~~~~~~~~~",
            "~>kkR..kSF~",
            "~~~r~~~s~~~",
            "~~~~~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum stehen die Tor-Prüfung und die Karotten-Prüfung hintereinander und nicht ineinander?",
        "answer": "Weil Tor und Karotte unabhängig vorkommen: Eine Karotte kann vor einem Tor, zwischen Toren oder danach liegen. Wäre die Karotten-Prüfung nur im Tor-Teil, würden Karotten ohne Tor übersehen.",
        "distractors": [
          "Weil die Karotten-Prüfung nur dann laufen darf, wenn ein Tor zu ist.",
          "Weil der Tor-Block die Karotten-Prüfung automatisch mit ausführt."
        ],
        "explanation": "Tor und Karotte sind verschiedene Bedingungen. Die Karotten-Prüfung muss deshalb bei jedem Schritt laufen, nicht nur im Teil nach „dann“ der Tor-Prüfung.",
        "misconception": "Die zweite Prüfung gehört in den Teil nach „dann“ der ersten Prüfung."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 5,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "gartentour",
      "title": "Die Gartentour",
      "description": "Gehe elf Felder bis zur Fahne und sammle alle Karotten. Nutrotto schaut am Start nach rechts. Auf dem Weg liegen Wasserfelder mit Schilf, ein Steintor mit Riegelrübe rechts neben dem Feld davor und Karotten an wechselnden Stellen. Prüfe an jedem Feld, was vor Nutrotto liegt, und wähle die passende Aktion.",
      "concept": "Mehrere Fälle in einer Wiederholung unterscheiden",
      "difficulty": 3,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "build",
        "senseAhead",
        "gateShut",
        "repeat",
        "if"
      ],
      "solution": "for _ in range(11):\n    if wasser_vorne():\n        bauen()\n    else:\n        if tor_zu_vorne():\n            rechts()\n            vorwaerts()\n            sammeln()\n            links()\n            links()\n            vorwaerts()\n            rechts()\n    if karotte_vorne():\n        sammeln()\n    vorwaerts()",
      "tips": [
        "Welche drei Dinge können vor Nutrotto liegen, und welche Aktion gehört zu jedem?",
        "Wasser und Tor schließen sich an einer Stelle aus. Prüfe sie mit „wenn … dann … sonst“; die Karotte prüfst du danach noch einmal.",
        "Beginne mit der Wasser-Prüfung; in den Teil nach „sonst“ kommt die Tor-Prüfung mit dem Teil, der die Rübe holt."
      ],
      "runden": [
        {
          "name": "Tour A",
          "karte": [
            "~~~~~~~~~~~~~~",
            "~>.k=.k.R.=kF~",
            "~~~~~~~r~~~~~~",
            "~~~~~~~~~~~~~~"
          ]
        },
        {
          "name": "Tour B",
          "karte": [
            "~~~~~~~~~~~~~~",
            "~>=k.R.k.=k.F~",
            "~~~~r~~~~~~~~~",
            "~~~~~~~~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "types": [
          "if",
          "build",
          "collect"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum reicht ein einzelnes „wenn“ für Wasser nicht aus?",
        "answer": "Weil an anderen Stellen ein geschlossenes Tor oder eine Karotte vor Nutrotto liegt; der Plan braucht mehrere Fälle, sonst bleibt Nutrotto stehen oder übersieht die Rübe.",
        "distractors": [
          "Weil „wenn“ nur auf Wasserfeldern funktioniert.",
          "Weil nach dem Bauen ein Tor folgt und die Wasser-Prüfung dann falsch ist."
        ],
        "explanation": "Die Tour enthält drei verschiedene Situationen. Ein Wasser-wenn allein behandelt weder das Tor noch die Karotte; die Fälle müssen nacheinander geprüft werden.",
        "misconception": "Ein einzelner wenn-Block kann alle Hindernisse der Tour behandeln."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 5,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "wechselnde-karotten",
      "title": "Drei verschiedene Ernten",
      "description": "Sammle auf dem Weg alle Karotten und erreiche die Fahne. Nutrotto schaut am Start nach rechts; der Weg ist sechs Felder lang. In den drei Welten liegen die Karotten an verschiedenen Stellen, in einer Welt gibt es keine. Dein Programm muss alle drei Verteilungen ohne Änderung lösen; du darfst höchstens 6 Blöcke benutzen.",
      "concept": "Mit Lücken umgehen: nur sammeln, wenn eine Karotte da ist",
      "difficulty": 2,
      "blocks": [
        "move",
        "collect",
        "repeat",
        "if",
        "senseAhead"
      ],
      "solution": "for _ in range(6):\n    if karotte_vorne():\n        sammeln()\n    vorwaerts()",
      "tips": [
        "Was passiert in der Welt ohne Karotten, wenn dein Programm trotzdem „sammeln“ ausführt?",
        "Ein festes Muster aus „sammeln“ und „vorwärts“ passt nur zu einer Verteilung. Prüfe stattdessen an jeder Stelle, ob eine Karotte da ist.",
        "Setze zuerst die Prüfung „vorne ist …?“ mit „Karotte“ in die Wiederholung."
      ],
      "runden": [
        {
          "name": "Frühe Ernte",
          "karte": [
            "~~~~~~~~~",
            "~>kk.k.F~",
            "~~~~~~~~~"
          ]
        },
        {
          "name": "Späte Ernte",
          "karte": [
            "~~~~~~~~~",
            "~>..k.kf~",
            "~~~~~~~~~"
          ]
        },
        {
          "name": "Leeres Beet",
          "karte": [
            "~~~~~~~~~",
            "~>.....F~",
            "~~~~~~~~~"
          ]
        }
      ],
      "rolle": "transfer",
      "requirements": {
        "types": [
          "if"
        ],
        "maxBlocks": 6,
        "authoredCases": true
      },
      "starter": "for _ in range(6):\n    pass",
      "version": 1,
      "check": {
        "prompt": "Warum scheitert ein Programm, das auf jedem Feld „sammeln“ ausführt, in der leeren Welt?",
        "answer": "Weil „sammeln“ ohne Karotte vor Nutrotto das Programm stoppt; in der leeren Welt gibt es keine einzige Karotte.",
        "distractors": [
          "Weil die leere Welt keine Fahne hat und das Programm deshalb nicht endet.",
          "Weil „sammeln“ in der leeren Welt alle Felder platt tritt."
        ],
        "explanation": "Die drei Welten haben unterschiedlich viele Karotten. Nur eine Prüfung vor dem Sammeln löst alle Verteilungen; ohne Prüfung bricht das Programm in der leeren Welt ab.",
        "misconception": "Ein Programm darf nur zu der Welt passen, die gerade angezeigt wird."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 5,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "ruebe-links-oder-rechts",
      "title": "Rübe links oder rechts?",
      "description": "Bringe Nutrotto zur Fahne; der Weg ist sieben Felder lang und trägt zwei Steintore. Nutrotto schaut am Start nach rechts. Die Riegelrübe eines Tors liegt in einer Nische rechts oder links neben dem Feld davor; Wasser verrät dir, welche Seite frei ist. Ein Programm muss alle drei Wege lösen. Du darfst höchstens 21 Blöcke benutzen.",
      "concept": "Erst das Tor prüfen, dann die Seite der Nische",
      "difficulty": 4,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "senseAhead",
        "gateShut",
        "repeat",
        "if"
      ],
      "solution": "for _ in range(7):\n    if tor_zu_vorne():\n        rechts()\n        if weg_frei_vorne():\n            vorwaerts()\n            sammeln()\n            links()\n            links()\n            vorwaerts()\n            rechts()\n        else:\n            links()\n            links()\n            vorwaerts()\n            sammeln()\n            rechts()\n            rechts()\n            vorwaerts()\n            links()\n    vorwaerts()",
      "tips": [
        "Welche Seite der Nische ist frei, wenn nach der Rechtsdrehung vorne Wasser liegt?",
        "Drehe dich zuerst nach rechts und prüfe den Weg. Ist dort Wasser, liegt die Rübe auf der anderen Seite; dann drehst du dich zweimal nach links.",
        "Beginne im Teil nach „dann“ der Tor-Prüfung mit „rechts drehen“ und der Prüfung „vorne ist …?“ mit „Weg frei“."
      ],
      "runden": [
        {
          "name": "Rechts, dann links",
          "karte": [
            "~~~~~~~~~~",
            "~~~~~~s~~~",
            "~>..R..SF~",
            "~~~r~~~~~~",
            "~~~~~~~~~~"
          ]
        },
        {
          "name": "Links, dann rechts",
          "karte": [
            "~~~~~~~~~~",
            "~~~r~~~~~~",
            "~>..R..SF~",
            "~~~~~~s~~~",
            "~~~~~~~~~~"
          ]
        },
        {
          "name": "Beide rechts",
          "karte": [
            "~~~~~~~~~~",
            "~~~~~~~~~~",
            "~>..R..SF~",
            "~~~r~~s~~~",
            "~~~~~~~~~~"
          ]
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "types": [
          "if"
        ],
        "authoredCases": true,
        "maxBlocks": 21
      },
      "version": 1,
      "check": {
        "prompt": "Wie findest du heraus, auf welcher Seite die Riegelrübe liegt?",
        "answer": "Nach der Drehung nach rechts prüfst du mit „vorne ist …?“ und „Weg frei“: Ist der Weg frei, liegt die Rübe rechts; ist dort Wasser, liegt sie links.",
        "distractors": [
          "Die Rübe liegt rechts; links steht nur Wasser.",
          "Die Fahne zeigt mit ihrer Lage, auf welcher Seite die Rübe liegt."
        ],
        "explanation": "Die Nische ist entweder rechts oder links. Wasser auf der rechten Seite bedeutet, dass die rechte Nische fehlt; dann muss die Rübe links liegen.",
        "misconception": "Die Nische liegt in allen Wegen auf derselben Seite."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 5,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "tor-ueber-wasser",
      "title": "Tor über dem Wasser",
      "description": "Gehe zwölf Felder bis zur Fahne und sammle alle Karotten. Nutrotto schaut am Start nach rechts; auf dem Weg liegen Wasserfelder mit Schilf und Steintore über Wasser. Vor einem Tor über Wasser hilft nur die Riegelrübe; sie macht das Tor zur Brücke. Die Nische liegt links oder rechts neben dem Feld davor; ein Programm muss alle drei Wege lösen. Du darfst höchstens 25 Blöcke benutzen.",
      "concept": "Schilfwasser und Tor über Wasser unterscheiden",
      "difficulty": 5,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "build",
        "senseAhead",
        "gateShut",
        "repeat",
        "if"
      ],
      "solution": "for _ in range(12):\n    if wasser_vorne():\n        bauen()\n    else:\n        if tor_zu_vorne():\n            rechts()\n            if weg_frei_vorne():\n                vorwaerts()\n                sammeln()\n                links()\n                links()\n                vorwaerts()\n                rechts()\n            else:\n                links()\n                links()\n                vorwaerts()\n                sammeln()\n                rechts()\n                rechts()\n                vorwaerts()\n                links()\n    if karotte_vorne():\n        sammeln()\n    vorwaerts()",
      "tips": [
        "Woran erkennst du vor einem Wasserfeld, ob du bauen darfst oder erst die Rübe brauchst?",
        "Prüfe das Wasser und behandle im Teil nach „sonst“ das Tor: Ein Tor über Wasser ist kein bebaubares Wasserfeld.",
        "Setze in die Wiederholung zuerst die Wasser-Prüfung; im Teil nach „sonst“ folgt die Tor-Prüfung mit der Seitenprüfung."
      ],
      "runden": [
        {
          "name": "Nische unten",
          "karte": [
            "~~~~~~~~~~~~~~~",
            "~>k=.k.X..k=.F~",
            "~~~~~~r~~~~~~~~"
          ]
        },
        {
          "name": "Nische oben",
          "karte": [
            "~~~~~~~~r~~~~~~",
            "~>.=k.k=.X.k.F~",
            "~~~~~~~~~~~~~~~"
          ]
        },
        {
          "name": "Zwei Tore",
          "karte": [
            "~~~~~~~~s~~~~~~",
            "~>k.X.k=.Y.k.F~",
            "~~~r~~~~~~~~~~~"
          ]
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "types": [
          "if",
          "build",
          "collect"
        ],
        "authoredCases": true,
        "maxBlocks": 25
      },
      "version": 1,
      "check": {
        "prompt": "Warum führt „Brücke bauen“ vor einem Tor über Wasser nicht zum Ziel?",
        "answer": "Weil dort kein Schilf wächst und „Brücke bauen“ nur auf einem Wasserfeld mit Schilf funktioniert; erst die Riegelrübe lässt das Tor zur Brücke kippen.",
        "distractors": [
          "Weil das Tor über Wasser nur von der anderen Seite geöffnet werden kann.",
          "Weil „Brücke bauen“ das Tor umkippen lässt und die Rübe dann fehlt."
        ],
        "explanation": "Unter dem Tor wächst kein Schilf; „Wasser vorne?“ meldet dort falsch. Erst die Riegelrübe kippt das Tor zur Brücke.",
        "misconception": "Jedes Wasserfeld lässt sich mit „Brücke bauen“ überqueren."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 6,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "bis-zum-ufer",
      "title": "Bis zum Ufer",
      "description": "Gehe so weit, bis vor Nutrotto Wasser liegt, und bleibe auf dem letzten trockenen Feld stehen. Nutrotto schaut am Start nach rechts. Die Wege sind 2, 4 oder 7 Felder lang; eine Fahne gibt es hier nicht. Der Block „solange“ wiederholt die Blöcke darin, solange die Bedingung wahr ist, und prüft vor jedem Durchlauf.",
      "concept": "Mit „solange“ bis zum Ufer gehen",
      "difficulty": 2,
      "blocks": [
        "move",
        "senseAhead",
        "while"
      ],
      "solution": "while weg_frei_vorne():\n    vorwaerts()",
      "tips": [
        "Woran erkennt Nutrotto am Ende des Wegs, dass {er} stehen bleiben muss?",
        "Die Länge ist unbekannt. Wiederhole den Schritt, solange vorne noch Weg frei ist.",
        "Setze zuerst die Prüfung „vorne ist …?“ mit „Weg frei“ in den Block „solange“."
      ],
      "runden": [
        {
          "name": "2 Felder bis zum Ufer",
          "karte": [
            "~~~~~",
            "~>..~",
            "~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 3,
              "z": 1
            },
            "collected": "all"
          }
        },
        {
          "name": "4 Felder bis zum Ufer",
          "karte": [
            "~~~~~~~",
            "~>....~",
            "~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 5,
              "z": 1
            },
            "collected": "all"
          }
        },
        {
          "name": "7 Felder bis zum Ufer",
          "karte": [
            "~~~~~~~~~~",
            "~>.......~",
            "~~~~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 8,
              "z": 1
            },
            "collected": "all"
          }
        }
      ],
      "requirements": {
        "types": [
          "while"
        ],
        "authoredCases": true
      },
      "starter": "while weg_frei_vorne():\n    pass",
      "version": 1,
      "check": {
        "prompt": "Warum brauchst du für dieses Ufer keine feste Zahl?",
        "answer": "Weil der Block „solange“ vor jedem Durchlauf prüft, ob vorne noch Weg frei ist; der Block endet von selbst am Wasser, egal wie lang der Weg ist.",
        "distractors": [
          "Weil die Wege genau vier Felder lang sind.",
          "Weil „solange“ nach einer festen Zahl von Durchläufen automatisch endet."
        ],
        "explanation": "Die drei Wege sind unterschiedlich lang. Eine feste Zahl passt nur zu einem; die Bedingung „Weg frei“ passt zu allen.",
        "misconception": "„solange“ läuft immer gleich oft wie eine feste Wiederholung."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 6,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "fahne-finden",
      "title": "Wo steht die Fahne?",
      "description": "Erreiche die Fahne ohne feste Schrittzahl. Nutrotto schaut am Start nach rechts; die Fahne liegt 2, 4 oder 6 Felder entfernt. Hinter der Fahne geht der Weg weiter, deshalb hilft „Weg frei“ hier nicht. Im Startprogramm ist die Bedingung verkehrt herum: Ohne „nicht“ tut es am Start nichts. Prüfe mit „hier ist …?“ und „Ziel“, ob Nutrotto schon auf der Fahne steht.",
      "concept": "Solange die Fahne nicht erreicht ist, weitergehen",
      "difficulty": 2,
      "blocks": [
        "move",
        "senseHere",
        "while"
      ],
      "solution": "while not (am_ziel()):\n    vorwaerts()",
      "tips": [
        "Was meldet „Weg frei“ hinter der Fahne, und warum ist das hier kein gutes Ende?",
        "Die Schleife soll nicht am Wegende, sondern an der Fahne enden. Prüfe deshalb das Feld, auf dem Nutrotto steht.",
        "Setze in den Block „solange“ die Prüfung „hier ist …?“ mit „Ziel“ und davor „nicht“."
      ],
      "runden": [
        {
          "name": "Fahne nach 2 Schritten",
          "karte": [
            "~~~~~~~~~~",
            "~>.F.....~",
            "~~~~~~~~~~"
          ]
        },
        {
          "name": "Fahne nach 4 Schritten",
          "karte": [
            "~~~~~~~~~~",
            "~>...F...~",
            "~~~~~~~~~~"
          ]
        },
        {
          "name": "Fahne nach 6 Schritten",
          "karte": [
            "~~~~~~~~~~",
            "~>.....F.~",
            "~~~~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "types": [
          "while"
        ],
        "authoredCases": true
      },
      "starter": "while am_ziel():\n    pass",
      "version": 1,
      "check": {
        "prompt": "Warum würde „solange Weg frei“ Nutrotto über die Fahne hinauslaufen lassen?",
        "answer": "Weil der Weg hinter der Fahne weiter frei ist; die Bedingung „Weg frei“ bleibt wahr und die Schleife endet erst am Wasser.",
        "distractors": [
          "Weil „Weg frei“ auf der Fahne falsch ist.",
          "Weil die Fahne selbst ein Wasserfeld ist und „Weg frei“ dort stoppt."
        ],
        "explanation": "Für diese Aufgabe ist nicht das Wegende das Ziel, sondern die Fahne. Der Block „hier ist …?“ mit „Ziel“ prüft das Feld unter Nutrotto.",
        "misconception": "Das Ziel ist immer das Ende des Weges."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 6,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "das-eis",
      "title": "Rutschpartie",
      "description": "Bringe Nutrotto zur Fahne. Nutrotto schaut am Start nach rechts. Auf dem Eis rutscht {er} nach „vorwärts“ weiter, bis vor {ihm} ein Fels oder Wasser kommt oder {er} ein Feld ohne Eis erreicht. Drehen rutscht nicht. Die Bahn hat mehrere Ecken; an jeder Ecke steht vor Nutrotto ein Fels.",
      "concept": "Auf Eis rutscht ein Befehl über mehrere Felder",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "right",
        "repeat"
      ],
      "solution": "for _ in range(2):\n    vorwaerts()\n    rechts()\n    vorwaerts()\n    links()\nvorwaerts()",
      "tips": [
        "Wie weit bringt dich ein einziges „vorwärts“ auf dem ersten Eisstück?",
        "Plane nicht Feld für Feld: Ein Schritt rutscht bis zum Fels. An jeder Ecke drehst du dich und rutschst weiter.",
        "Beginne mit einem Schritt vorwärts und prüfe, vor welchem Hindernis Nutrotto stehen bleibt."
      ],
      "runden": [
        {
          "name": "Eistreppe",
          "karte": [
            "~~~~~~~~~~",
            "~>ii#~~~~~",
            "~~~i~~~~~~",
            "~~~iii#~~~",
            "~~~#~i~~~~",
            "~~~~~iiiF~",
            "~~~~~#~~~~",
            "~~~~~~~~~~"
          ]
        }
      ],
      "version": 1,
      "check": {
        "prompt": "Warum würde ein zweites „vorwärts“ direkt nach dem ersten oft scheitern?",
        "answer": "Weil Nutrotto schon bis zum Fels gerutscht ist; ein weiterer Schritt würde gegen den Fels laufen.",
        "distractors": [
          "Weil „vorwärts“ auf Eis nur ein Feld weit trägt.",
          "Weil Nutrotto nach dem Rutschen automatisch die Richtung wechselt."
        ],
        "explanation": "Ein „vorwärts“ rutscht über alle zusammenhängenden Eisfelder bis zum Hindernis. Dort ist der nächste Schritt blockiert; erst eine Drehung öffnet den nächsten Abschnitt.",
        "misconception": "Auf Eis bewegt sich Nutrotto pro Befehl nur ein Feld."
      }
    }
  },
  {
    "kapitel": 6,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "eis-bis-zur-fahne",
      "title": "Rutschen bis zur Fahne",
      "description": "Bringe Nutrotto zur Fahne. Nutrotto schaut am Start nach rechts. Auf Eis rutscht {er} nach „vorwärts“ weiter, bis vor {ihm} Fels oder Wasser kommt oder {er} ein Feld ohne Eis erreicht. Der Weg führt an jeder Ecke nach rechts weiter. Prüfe mit „hier ist …?“ und „Ziel“, ob Nutrotto schon auf der Fahne steht.",
      "concept": "Solange nicht am Ziel: bei Fels drehen, sonst rutschen",
      "difficulty": 2,
      "blocks": [
        "move",
        "right",
        "senseAhead",
        "senseHere",
        "rock",
        "if",
        "while"
      ],
      "solution": "while not (am_ziel()):\n    if fels_vorne():\n        rechts()\n    else:\n        vorwaerts()",
      "tips": [
        "Woran erkennst du, dass Nutrotto an einer Ecke angekommen ist?",
        "Die Schleife endet erst auf der Fahne. Vor einem Fels musst du die Richtung ändern, sonst bleibt Nutrotto stehen.",
        "Setze in den Block „solange“ die Prüfung „hier ist …?“ mit „Ziel“ und davor „nicht“."
      ],
      "runden": [
        {
          "name": "Eisweg mit einer Ecke",
          "karte": [
            "~~~~~~~~",
            "~>iiii#~",
            "~~~~~i~~",
            "~~~~~i~~",
            "~~~~~F~~",
            "~~~~~~~~"
          ]
        },
        {
          "name": "Eisweg mit zwei Ecken",
          "karte": [
            "~~~~~~~~~",
            "~>iiiii#~",
            "~~~~~~i~~",
            "~~Fiiii~~",
            "~~~~~~#~~",
            "~~~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "types": [
          "while",
          "if"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum reicht „solange Weg frei“ auf dieser Eisbahn nicht?",
        "answer": "Weil vor der Ecke ein Fels liegt; „Weg frei“ meldet dort falsch, obwohl Nutrotto noch nicht an der Fahne ist. Die Schleife muss auf „Ziel“ prüfen.",
        "distractors": [
          "Weil „Weg frei“ auf Eis wahr bleibt und Nutrotto endlos rutscht.",
          "Weil die Fahne hinter einem Wasserfeld liegt und „Weg frei“ dort falsch ist."
        ],
        "explanation": "Der Fels unterbricht den Weg, bevor die Fahne erreicht ist. Die passende Bedingung ist „hier ist …?“ mit „Ziel“; der Fels wird im Inneren mit einer Drehung behandelt.",
        "misconception": "Wenn der Weg blockiert ist, ist auch das Ziel erreicht."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 6,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "bruecken-bis-zum-ziel",
      "title": "Bauen bis zur Fahne",
      "description": "Baue Brücken und erreiche die Fahne. Nutrotto schaut am Start nach rechts. Der Weg enthält zwei oder vier Wasserfelder mit Schilf hintereinander; die Fahne steht am Ende. Prüfe vor jedem Schritt mit „vorne ist …?“ und „Wasser“, ob eine Brücke nötig ist.",
      "concept": "Jede Brücke trägt nur einmal; Feld für Feld prüfen",
      "difficulty": 2,
      "blocks": [
        "move",
        "build",
        "senseAhead",
        "senseHere",
        "if",
        "while"
      ],
      "solution": "while not (am_ziel()):\n    if wasser_vorne():\n        bauen()\n    vorwaerts()",
      "tips": [
        "Warum ist nach dem Überqueren der ersten Brücke wieder Wasser vor Nutrotto?",
        "Die Schilfbrücke sinkt hinter Nutrotto. Du musst deshalb bei jedem Wasserfeld neu bauen, nicht nur einmal am Anfang.",
        "Setze in die Wiederholung zuerst die Prüfung „vorne ist …?“ mit „Wasser“; in den Teil nach „dann“ kommt „Brücke bauen“."
      ],
      "runden": [
        {
          "name": "Zwei Wasserfelder",
          "karte": [
            "~~~~~~",
            "~>==F~",
            "~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 4,
              "z": 1
            },
            "collected": "all",
            "built": "all"
          }
        },
        {
          "name": "Vier Wasserfelder",
          "karte": [
            "~~~~~~~~",
            "~>====F~",
            "~~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 6,
              "z": 1
            },
            "collected": "all",
            "built": "all"
          }
        }
      ],
      "requirements": {
        "types": [
          "while",
          "if",
          "build"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum genügt eine einzige Brücke nicht, obwohl alle Wasserfelder mit Schilf bewachsen sind?",
        "answer": "Weil jede Schilfbrücke hinter Nutrotto versinkt; für das nächste Wasserfeld muss erneut gebaut werden.",
        "distractors": [
          "Weil eine Brücke nur ein einziges Feld weit trägt und dann zerfällt.",
          "Weil „Brücke bauen“ nach dem ersten Mal nicht mehr benutzt werden darf."
        ],
        "explanation": "Die Brücke trägt nur, solange Nutrotto auf ihr steht. Nach dem Verlassen ist das Feld wieder Wasser mit Schilf; die Schleife baut deshalb Stück für Stück.",
        "misconception": "Eine einmal gebaute Brücke bleibt für den ganzen Weg liegen."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 6,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "debug-endlos-rutschen",
      "title": "Die Schleife kommt nicht weiter",
      "description": "Im Startprogramm fehlt der Befehl „vorwärts“ in der Schleife: Nutrotto steht am Start und kommt nie weiter. Ergänze den Befehl mit genau einer Änderung, sodass {er} über das Eis zur Fahne rutscht und dort anhält. Nutrotto schaut am Start nach rechts; an der Ecke steht ein Fels.",
      "concept": "Die Wiederholung muss ein Ende finden",
      "difficulty": 3,
      "blocks": [
        "move",
        "right",
        "senseAhead",
        "senseHere",
        "rock",
        "if",
        "while"
      ],
      "solution": "while not (am_ziel()):\n    if fels_vorne():\n        rechts()\n    vorwaerts()",
      "tips": [
        "Was ändert sich in jedem Durchlauf der Schleife, wenn nur gedreht wird?",
        "Die Bedingung „nicht am Ziel“ wird nur falsch, wenn Nutrotto sich bewegt. Eine Drehung allein bringt {ihn} nicht zur Fahne.",
        "Setze den fehlenden Befehl „vorwärts“ hinter die Fels-Prüfung, aber noch in die Schleife."
      ],
      "runden": [
        {
          "name": "Eisweg mit einer Ecke",
          "karte": [
            "~~~~~~~~",
            "~>iiii#~",
            "~~~~~i~~",
            "~~~~~i~~",
            "~~~~~F~~",
            "~~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "types": [
          "while"
        ],
        "editLimit": 1
      },
      "starter": "while not (am_ziel()):\n    if fels_vorne():\n        rechts()",
      "version": 1,
      "check": {
        "prompt": "Warum läuft das Startprogramm endlos, obwohl es eine Drehung enthält?",
        "answer": "Weil am Start vor Nutrotto Eis liegt und kein Fels: Die Fels-Prüfung ist falsch, deshalb läuft kein Befehl, Nutrotto bewegt sich nicht, und „nicht am Ziel“ bleibt für immer wahr.",
        "distractors": [
          "Weil die Drehung die Bedingung „nicht am Ziel“ sofort falsch macht.",
          "Weil die Schleife nach einer Drehung von vorn beginnt und die Fahne vergisst."
        ],
        "explanation": "Die Schleife prüft vor jedem Durchlauf. Am Start ist die Fels-Prüfung falsch, deshalb bleibt der Schleifenrumpf leer; ohne einen Schritt ändert sich die Position nie.",
        "misconception": "Eine Drehung zählt als Fortschritt zum Ziel."
      },
      "ablenker": [
        "right"
      ]
    }
  },
  {
    "kapitel": 6,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "eis-karotten",
      "title": "Karotten am Eisrand",
      "description": "Bringe Nutrotto zur Fahne und sammle alle Karotten. Nutrotto schaut am Start nach rechts. Auf Eis rutscht {er} nach „vorwärts“ weiter, bis ein Fels, Wasser oder ein Feld ohne Eis kommt. Liegt vorne ein Fels, dreh dich nach rechts. Die Karotten liegen auf den Feldern ohne Eis.",
      "concept": "Auf Eis rutschen, an Land sammeln, bei Fels drehen",
      "difficulty": 3,
      "blocks": [
        "move",
        "right",
        "collect",
        "senseAhead",
        "senseHere",
        "rock",
        "if",
        "while"
      ],
      "solution": "while not (am_ziel()):\n    if karotte_vorne():\n        sammeln()\n    if fels_vorne():\n        rechts()\n    else:\n        vorwaerts()",
      "tips": [
        "Warum kannst du eine Karotte nicht mitten auf dem Eis sammeln?",
        "Sammle nur, wenn Nutrotto steht. Vor einem Fels änderst du mit einer Rechtsdrehung die Richtung.",
        "Setze in die Schleife zuerst die Prüfung „vorne ist …?“ mit „Karotte“ und danach die Fels-Prüfung."
      ],
      "runden": [
        {
          "name": "Lange Bahn",
          "karte": [
            "~~~~~~~~~~~~",
            "~>iii.k#~~~~",
            "~~~~~~i~~~~~",
            "~~~~~~i~~~~~",
            "~~~~~~.~~~~~",
            "~~Fiiik~~~~~",
            "~~~~~~#~~~~~",
            "~~~~~~~~~~~~"
          ]
        },
        {
          "name": "Kurze Bahn",
          "karte": [
            "~~~~~~~~~",
            "~>i.k#~~~",
            "~~~~.~~~~",
            "~Fiik~~~~",
            "~~~~#~~~~",
            "~~~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "types": [
          "while",
          "if",
          "collect"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum liegen die Karotten auf den Feldern ohne Eis?",
        "answer": "Weil Nutrotto auf Eis weiterrutscht und erst auf einem Feld ohne Eis stehen bleibt; nur dort kann {er} die Karotte vor sich sammeln.",
        "distractors": [
          "Weil Karotten auf Eis nicht wachsen und deshalb daneben liegen.",
          "Weil „sammeln“ auf Eis die Rutschrichtung umdreht."
        ],
        "explanation": "Gesammelt wird, wenn Nutrotto steht. Eis trägt {ihn} weiter bis zum ersten Feld ohne Eis oder bis zum Hindernis; dort liegen die Karotten.",
        "misconception": "Nutrotto kann mitten im Rutschen sammeln."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 6,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "eisbahn-im-garten",
      "title": "Die große Eisbahn",
      "description": "Bringe Nutrotto zur Fahne und sammle alle Karotten. Nutrotto schaut am Start nach rechts. Auf dem Weg liegen Eis, Felsen, Wasserfelder mit Schilf und Karotten. Liegt vorne Wasser mit Schilf, baue eine Brücke; liegt vorne ein Fels, dreh dich nach rechts; sonst rutscht Nutrotto weiter.",
      "concept": "Mehrere Fälle in einer „solange“-Schleife",
      "difficulty": 4,
      "blocks": [
        "move",
        "right",
        "collect",
        "build",
        "senseAhead",
        "senseHere",
        "rock",
        "if",
        "while"
      ],
      "solution": "while not (am_ziel()):\n    if karotte_vorne():\n        sammeln()\n    if wasser_vorne():\n        bauen()\n    else:\n        if fels_vorne():\n            rechts()\n        else:\n            vorwaerts()",
      "tips": [
        "Welche vier Dinge können vor Nutrotto liegen, und welche Aktion gehört zu jedem?",
        "Prüfe die Karotte zuerst, danach Wasser und Fels. Die Fälle schließen sich nicht alle aus.",
        "Beginne mit der Karotten-Prüfung; danach folgt die Wasser-Prüfung mit „Brücke bauen“ im Teil nach „dann“."
      ],
      "runden": [
        {
          "name": "Bahn A",
          "karte": [
            "~~~~~~~~~~~~",
            "~>iii.k#~~~~",
            "~~~~~~i~~~~~",
            "~~~~~~i~~~~~",
            "~~~~~~.~~~~~",
            "~~Fii=k~~~~~",
            "~~~~~~#~~~~~",
            "~~~~~~~~~~~~"
          ]
        },
        {
          "name": "Bahn B",
          "karte": [
            "~~~~~~~~~",
            "~>.k#~~~~",
            "~~~i~~~~~",
            "~~~=~~~~~",
            "~Fik~~~~~",
            "~~~#~~~~~",
            "~~~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "types": [
          "while",
          "if",
          "build"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum steht die Karotten-Prüfung vor der Wasser- und Fels-Prüfung?",
        "answer": "Damit Nutrotto die Karotte auf dem Feld ohne Eis sammelt, bevor {er} weitergeht; die späteren Prüfungen behandeln nur Wasser und Fels und würden die Karotte übersehen.",
        "distractors": [
          "Weil „sammeln“ auch auf Wasser und Fels funktioniert.",
          "Weil die Karotten-Prüfung sonst die Brücke wieder abreißt."
        ],
        "explanation": "Nutrotto bleibt auf dem Feld ohne Eis stehen. Die Karotte muss vor dem nächsten Schritt geprüft werden; Wasser und Fels betreffen erst den folgenden Schritt.",
        "misconception": "Die Reihenfolge der Prüfungen ist beliebig."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 6,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "drei-weglangen",
      "title": "Ein Plan für jeden Weg",
      "description": "Sammle alle Karotten und erreiche die Fahne. Nutrotto schaut am Start nach rechts. Die drei Wege sind 2, 5 oder 7 Felder lang; die Karotten liegen an verschiedenen Stellen, mal direkt vor der Fahne. Dein Programm muss ohne feste Schrittzahl auskommen.",
      "concept": "Mit unbekannter Weglänge umgehen",
      "difficulty": 2,
      "blocks": [
        "move",
        "collect",
        "senseHere",
        "if",
        "while",
        "senseAhead"
      ],
      "solution": "while not (am_ziel()):\n    if karotte_vorne():\n        sammeln()\n    vorwaerts()",
      "tips": [
        "Was passiert mit einer festen Zahl wie „fünfmal vorwärts“ auf dem kurzen und auf dem langen Weg?",
        "Die Schleife endet erst auf der Fahne. Die Karotte prüfst du bei jedem Schritt, weil sie nicht immer an derselben Stelle liegt.",
        "Setze in den Block „solange“ die Prüfung „hier ist …?“ mit „Ziel“; in den Körper kommt die Karotten-Prüfung vor dem Schritt."
      ],
      "runden": [
        {
          "name": "Kurzer leerer Steg",
          "karte": [
            "~~~~~",
            "~>.F~",
            "~~~~~"
          ]
        },
        {
          "name": "Mittlerer Steg",
          "karte": [
            "~~~~~~~~",
            "~>k.k.F~",
            "~~~~~~~~"
          ]
        },
        {
          "name": "Langer Steg",
          "karte": [
            "~~~~~~~~~~",
            "~>.k..k.f~",
            "~~~~~~~~~~"
          ]
        }
      ],
      "rolle": "transfer",
      "requirements": {
        "types": [
          "while"
        ],
        "authoredCases": true
      },
      "starter": "while not (am_ziel()):\n    pass",
      "version": 1,
      "check": {
        "prompt": "Warum braucht der Plan keine Zahl für die Weglänge?",
        "answer": "Weil die drei Wege unterschiedlich lang sind; die Schleife prüft mit „hier ist …?“ und „Ziel“, ob Nutrotto schon auf der Fahne steht, und endet dort von selbst.",
        "distractors": [
          "Weil alle drei Wege genau fünf Felder lang sind.",
          "Weil die Fahne am Ende des kürzesten Weges liegt."
        ],
        "explanation": "Die Längen 2, 5 und 7 passen zu keiner gemeinsamen festen Zahl. Der Block „hier ist …?“ mit „Ziel“ beendet die Schleife unabhängig von der Länge.",
        "misconception": "Eine feste Wiederholung kann alle drei Wege gleichzeitig lösen."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 6,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "eis-irrgarten",
      "title": "Der Eis-Irrgarten",
      "description": "Bringe Nutrotto zur Fahne. Nutrotto schaut am Start nach rechts. Auf Eis rutscht {er} nach „vorwärts“ weiter, bis vor {ihm} Fels oder Wasser kommt. An jedem Fels führt der Weg nach links oder rechts weiter; auf der anderen Seite liegt Wasser. Du darfst höchstens 10 Blöcke benutzen.",
      "concept": "Nach dem Drehen prüfen, ob der Weg frei ist",
      "difficulty": 4,
      "blocks": [
        "move",
        "left",
        "right",
        "senseAhead",
        "senseHere",
        "rock",
        "if",
        "while"
      ],
      "solution": "while not (am_ziel()):\n    if fels_vorne():\n        rechts()\n        if weg_frei_vorne():\n            vorwaerts()\n        else:\n            links()\n            links()\n            vorwaerts()\n    else:\n        vorwaerts()",
      "tips": [
        "Woran erkennst du nach der Rechtsdrehung, ob der Weg rechts oder links weitergeht?",
        "Dreh dich zuerst nach rechts und prüfe. Ist dort Wasser, liegt der Weg auf der anderen Seite; dann drehst du dich zweimal nach links.",
        "Setze in den Teil nach „dann“ der Fels-Prüfung zuerst „rechts drehen“ und danach die Prüfung „vorne ist …?“ mit „Weg frei“."
      ],
      "runden": [
        {
          "name": "Rechts, dann links",
          "karte": [
            "~~~~~~~~~~~~",
            "~>iiii#~~~~~",
            "~~~~~i~~~~~~",
            "~~~~~i~~~~~~",
            "~~~~~iiiiF~~",
            "~~~~~#~~~~~~",
            "~~~~~~~~~~~~"
          ]
        },
        {
          "name": "Links, dann rechts",
          "karte": [
            "~~~~~~~~~~~~",
            "~~~~~#~~~~~~",
            "~~~~~iiiiF~~",
            "~~~~~i~~~~~~",
            "~~~~~i~~~~~~",
            "~>iiii#~~~~~",
            "~~~~~~~~~~~~"
          ]
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "types": [
          "while",
          "if"
        ],
        "maxBlocks": 10,
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum reicht „bei Fels immer rechts drehen“ nicht für beide Bahnen?",
        "answer": "Weil der Weg in einer Bahn nach links führt; nach der Rechtsdrehung liegt dort Wasser. Dann muss Nutrotto sich zweimal nach links drehen und in die andere Richtung gehen.",
        "distractors": [
          "Weil „rechts drehen“ auf Eis nicht funktioniert und Nutrotto weiterrutscht.",
          "Weil der Fels in beiden Bahnen auf derselben Seite liegt."
        ],
        "explanation": "Die Ecken sind unterschiedlich. Nach der Rechtsdrehung zeigt „Weg frei“, ob die rechte Richtung stimmt; bei Wasser liegt der Weg auf der linken Seite.",
        "misconception": "Alle Ecken führen in dieselbe Richtung."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 6,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "eis-und-tor",
      "title": "Eis, Tor und Rübe",
      "description": "Bringe Nutrotto zur Fahne und sammle die Karotte. Nutrotto schaut am Start nach rechts. Zwei Steintore stehen auf der Eisbahn; die Riegelrübe jedes Tors liegt in einer Nische rechts oder links neben dem Feld davor. „sammeln“ frisst die Rübe, das Tor kippt um. Hinter dem zweiten Tor liegt die Karotte; beide Bahnen müssen mit demselben Programm klappen. Du darfst höchstens 23 Blöcke benutzen.",
      "concept": "Eis, Tor und Nische in einer Schleife verbinden",
      "difficulty": 5,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "senseAhead",
        "senseHere",
        "gateShut",
        "if",
        "while"
      ],
      "solution": "while not (am_ziel()):\n    if tor_zu_vorne():\n        rechts()\n        if weg_frei_vorne():\n            vorwaerts()\n            sammeln()\n            links()\n            links()\n            vorwaerts()\n            rechts()\n        else:\n            links()\n            links()\n            vorwaerts()\n            sammeln()\n            rechts()\n            rechts()\n            vorwaerts()\n            links()\n    if karotte_vorne():\n        sammeln()\n    vorwaerts()",
      "tips": [
        "Wo bleibt Nutrotto vor einem geschlossenen Tor stehen, und warum ist dort der Teil mit der Rübe möglich?",
        "Das Tor hält Nutrotto auf dem Feld davor an. Prüfe zuerst das Tor, dann die Seite der Nische; die Karotte kommt erst nach dem zweiten Tor.",
        "Setze in die Schleife zuerst die Tor-Prüfung; in ihren Teil nach „dann“ kommt „rechts drehen“ und die Prüfung „vorne ist …?“ mit „Weg frei“."
      ],
      "runden": [
        {
          "name": "Unten, dann oben",
          "karte": [
            "~~~~~~~~~~~~~~",
            "~~~~~~~~s~~~~~",
            "~>iiiRiiiSkF~~",
            "~~~~r~~~~~~~~~",
            "~~~~~~~~~~~~~~"
          ]
        },
        {
          "name": "Oben, dann unten",
          "karte": [
            "~~~~~~~~~~~~~~",
            "~~~~r~~~~~~~~~",
            "~>iiiRiiiSkF~~",
            "~~~~~~~~s~~~~~",
            "~~~~~~~~~~~~~~"
          ]
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "types": [
          "while",
          "if",
          "collect"
        ],
        "authoredCases": true,
        "maxBlocks": 23
      },
      "version": 1,
      "check": {
        "prompt": "Warum muss Nutrotto vor dem Tor anhalten, obwohl {er} auf Eis ist?",
        "answer": "Weil das geschlossene Steintor den Weg versperrt; der Rutsch endet davor, und Nutrotto bleibt auf dem Feld davor stehen.",
        "distractors": [
          "Weil auf Eis vor jedem Tor automatisch eine Pause entsteht.",
          "Weil Nutrotto auf dem Tor selbst nicht stehen darf und deshalb zurückrutscht."
        ],
        "explanation": "Das Tor ist ein Hindernis. Der Rutsch endet davor; von diesem Feld aus liegt die Nische mit der Riegelrübe rechts oder links.",
        "misconception": "Auf Eis rutscht Nutrotto auch durch ein geschlossenes Tor hindurch."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  }
];
