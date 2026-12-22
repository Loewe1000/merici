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
      "description": "Sammle alle Karotten und erreiche die Fahne; die Karotten liegen in den beiden Welten an verschiedenen Stellen. Prüfe mit „vorne ist …?“ und „Karotte“ in einem „wenn“-Block, ob du sammeln darfst.",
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
        "answer": "Weil „sammeln“ ohne Karotte vor Nutrotto das Programm stoppt.",
        "distractors": [
          "Weil „sammeln“ nur auf dem Feld mit der Fahne überhaupt funktionieren kann.",
          "Weil „sammeln“ pro Programm nur ein einziges Mal ausgeführt werden kann."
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
      "description": "Bringe Nutrotto zur Fahne: Mal liegt sie ein Feld voraus, mal ist vorne Wasser und sie liegt ein Feld links. Wähle den Weg mit „wenn … dann … sonst“.",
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
        "answer": "Nur der Teil nach „sonst“ läuft: links drehen und vorwärts.",
        "distractors": [
          "Beide Teile laufen nacheinander: erst „dann“, gleich danach „sonst“.",
          "Der Teil nach „dann“ läuft, weil auch Wasser ein Feld ist."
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
      "description": "Ein Steintor versperrt den Weg zur Fahne. Hole die Riegelrübe aus der Nische rechts, zwei Felder voraus, und friss sie mit „sammeln“: Dann kippt das Tor um.",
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
        "answer": "Die Riegelrübe in der Nische mit „sammeln“ fressen.",
        "distractors": [
          "So lange gegen das Steintor laufen, bis es nachgibt und umkippt.",
          "Direkt vor dem Steintor „sammeln“ ausführen, auch ohne Rübe."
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
      "description": "Der Weg zur Fahne ist acht Felder lang und biegt einmal nach links ab; dort ist vorne Wasser. Wo die Ecke liegt, ist in jeder Welt anders.",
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
        "answer": "Weil die Ecke in jeder Welt nach anders vielen Feldern kommt.",
        "distractors": [
          "Weil die Fahne in jeder Welt auf einer anderen Seite des Wegs liegt.",
          "Weil der ganze Weg in jeder Welt verschieden lang ist."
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
      "description": "Der Weg zur Fahne ist sieben Felder lang und hat zwei Steintore an wechselnden Stellen. Ist vorne ein Tor zu, hole zuerst die Riegelrübe aus der Nische rechts.",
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
        "answer": "Nur wenn „vorne ist Tor zu?“ wahr meldet.",
        "distractors": [
          "Bei jedem Schritt, weil neben jedem Feld eine Nische liegt.",
          "Nur wenn vorne Wasser liegt, weil dann die Nische frei ist."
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
      "description": "Erreiche die Fahne, drei Felder weit. An wechselnden Stellen liegt Wasser mit Schilf: Baue nur dort eine Brücke.",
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
        "answer": "Das Programm stoppt, weil dort keine Brücke gebaut werden kann.",
        "distractors": [
          "Die Brücke wird auf Vorrat gebaut und später von selbst benutzt.",
          "Nutrotto geht weiter und baut die Brücke beim nächsten Wasser."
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
      "description": "Sammle alle Karotten und erreiche die Fahne, acht Felder weit. Ist vorne ein Steintor zu, hole zuerst die Riegelrübe aus der Nische rechts.",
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
        "answer": "Weil Karotten auch dort liegen, wo gar kein Tor ist.",
        "distractors": [
          "Weil eine Karotte nur auftaucht, wenn vorher ein Tor geschlossen war.",
          "Weil zwei „wenn“-Blöcke nicht ineinander stehen dürfen."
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
      "description": "Gehe elf Felder bis zur Fahne und sammle alle Karotten. Unterwegs warten Wasser mit Schilf und ein Steintor, dessen Riegelrübe rechts neben dem Feld davor liegt. Prüfe vor jedem Schritt, was vor Nutrotto liegt.",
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
        "answer": "Weil auch Tore und Karotten eigene Prüfungen brauchen.",
        "distractors": [
          "Weil „wenn“ in einer Wiederholung nur beim ersten Durchlauf prüft.",
          "Weil „wenn“ nach der ersten gebauten Brücke nicht mehr prüft."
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
      "description": "Sammle alle Karotten und erreiche die Fahne, sechs Felder weit. Die Karotten liegen in jeder Welt anders, in einer gibt es keine. Nutze höchstens 6 Blöcke.",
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
        "answer": "Weil „sammeln“ ohne Karotte vor Nutrotto das Programm stoppt.",
        "distractors": [
          "Weil es in der leeren Welt keine Fahne gibt und das Programm nicht endet.",
          "Weil „sammeln“ dort jedes Feld platt tritt und den Weg versperrt."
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
      "description": "Der Weg zur Fahne ist sieben Felder lang und hat zwei Steintore. Die Riegelrübe liegt rechts oder links neben dem Feld vor dem Tor, auf der anderen Seite ist Wasser. Ein Programm muss alle drei Wege lösen, mit höchstens 21 Blöcken.",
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
        "answer": "Nach rechts drehen: Ist der Weg frei, liegt sie rechts, sonst links.",
        "distractors": [
          "Die Rübe liegt rechts, denn auf der linken Seite ist überall Wasser.",
          "An der Lage der Fahne sieht man, auf welcher Seite die Rübe liegt."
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
      "description": "Gehe zwölf Felder bis zur Fahne und sammle alle Karotten; unterwegs sind Wasser mit Schilf und ein oder zwei Steintore über Wasser. Ein Tor kippt zur Brücke, wenn du seine Riegelrübe frisst, rechts oder links vor ihm. Nutze höchstens 25 Blöcke.",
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
        "answer": "Weil dort kein Schilf wächst, erst die Riegelrübe hilft.",
        "distractors": [
          "Weil ein Tor über Wasser nur von der anderen Seite aus aufgeht.",
          "Weil „Brücke bauen“ das Tor umwirft und dann die Rübe fehlt."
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
      "description": "Gehe, bis vor Nutrotto Wasser liegt, und bleibe dort stehen; eine Fahne gibt es nicht. Die Wege sind 2, 4 oder 7 Felder lang. „solange“ wiederholt seine Blöcke, solange die Bedingung wahr ist.",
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
        "answer": "Weil „solange“ vor jedem Durchlauf prüft, ob der Weg frei ist.",
        "distractors": [
          "Weil alle drei Wege in Wirklichkeit genau gleich viele Felder lang sind.",
          "Weil „solange“ nach zehn Durchläufen von selbst aufhört."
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
      "description": "Die Fahne liegt 2, 3 oder 5 Felder entfernt, und dahinter geht der Weg weiter. Prüfe mit „hier ist …?“ und „Ziel“, ob Nutrotto schon dort steht. Wähle am Pfeil neben „solange“ das „nicht“.",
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
            "~~~~~~~~~~~",
            "~>.F......~",
            "~~~~~~~~~~~"
          ]
        },
        {
          "name": "Fahne nach 3 Schritten",
          "karte": [
            "~~~~~~~~~~~",
            "~>..F.....~",
            "~~~~~~~~~~~"
          ]
        },
        {
          "name": "Fahne nach 5 Schritten",
          "karte": [
            "~~~~~~~~~~~",
            "~>....F...~",
            "~~~~~~~~~~~"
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
        "answer": "Weil der Weg hinter der Fahne weiter frei ist.",
        "distractors": [
          "Weil „Weg frei“ auf dem Feld mit der Fahne falsch meldet.",
          "Weil die Fahne am Wasser steht und dahinter nichts mehr kommt."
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
      "description": "Auf Eis rutscht Nutrotto nach „vorwärts“ weiter, bis Fels oder Wasser kommt oder das Eis endet; Drehen rutscht nicht. Bringe {ihn} zur Fahne, an jeder Ecke steht vor {ihm} ein Fels.",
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
        "answer": "Weil Nutrotto schon bis zum Fels gerutscht ist.",
        "distractors": [
          "Weil „vorwärts“ auf Eis nur ein halbes Feld weit trägt.",
          "Weil Nutrotto nach dem Rutschen von selbst die Richtung ändert."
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
      "description": "Bringe Nutrotto über das Eis zur Fahne; jede Bahn ist anders, an jeder Ecke geht es nach rechts. Prüfe mit „hier ist …?“ und „Ziel“, ob {er} schon dort ist.",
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
          "while"
        ],
        "tragend": [
          "while"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum reicht „solange Weg frei“ auf dieser Eisbahn nicht?",
        "answer": "Weil „Weg frei“ schon am Fels in der Ecke falsch ist.",
        "distractors": [
          "Weil „Weg frei“ auf Eis wahr bleibt und die Schleife endlos läuft.",
          "Weil hinter der Ecke ein Wasserfeld liegt, das alles stoppt."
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
      "description": "Erreiche die Fahne: Unterwegs liegen zwei oder vier Wasserfelder mit Schilf hintereinander. Prüfe vor jedem Schritt, ob du eine Brücke bauen musst.",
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
          "build"
        ],
        "tragend": [
          "while"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum genügt eine einzige Brücke nicht, obwohl alle Wasserfelder mit Schilf bewachsen sind?",
        "answer": "Weil jede Schilfbrücke hinter Nutrotto wieder versinkt.",
        "distractors": [
          "Weil Nutrotto mit jeder Brücke nur ein halbes Feld weit kommt.",
          "Weil „Brücke bauen“ im Programm nur einmal laufen darf."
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
      "description": "Nutrotto soll zur Fahne rutschen, bleibt aber am Start stehen, und das Programm endet nie. Finde den Fehler und ändere nur eine Stelle.",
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
        "Welcher Befehl muss in jedem Durchlauf laufen, auch ohne Fels?"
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
        "answer": "Ohne Fels läuft kein Befehl, also bleibt Nutrotto stehen.",
        "distractors": [
          "Die Drehung macht die Bedingung „nicht am Ziel“ sofort falsch.",
          "Nach jeder Drehung beginnt die Schleife ganz von vorn."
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
      "description": "Rutsche zur Fahne und sammle alle Karotten; sie liegen auf Feldern ohne Eis. Liegt vorne ein Fels, dreh dich nach rechts.",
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
        "tragend": [
          "while"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum liegen die Karotten auf den Feldern ohne Eis?",
        "answer": "Weil Nutrotto nur dort stehen bleibt und sammeln kann.",
        "distractors": [
          "Weil Karotten auf dem Eis festfrieren und dann verschwunden sind.",
          "Weil „sammeln“ auf Eis die Richtung beim Rutschen umdreht."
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
      "description": "Bringe Nutrotto zur Fahne und sammle alle Karotten. Liegt vorne Wasser mit Schilf, baue eine Brücke. Liegt vorne ein Fels, dreh dich nach rechts, sonst geh vorwärts.",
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
        "tragend": [
          "while"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum steht „vorwärts“ nur im Sonst-Teil der Fels-Prüfung?",
        "answer": "Vor einem Fels soll Nutrotto sich erst nur drehen.",
        "distractors": [
          "Weil „vorwärts“ nur auf Feldern mit Eis ausgeführt werden darf.",
          "Weil Nutrotto nach jeder Drehung von selbst einen Schritt geht."
        ],
        "explanation": "Liegt ein Fels vorne, läuft nur „rechts drehen“. Erst im nächsten Durchlauf wird neu geprüft, ob dahinter Wasser liegt oder Nutrotto gehen kann.",
        "misconception": "Nach dem Drehen muss im selben Durchlauf noch ein Schritt folgen."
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
      "description": "Sammle alle Karotten und erreiche die Fahne ohne feste Schrittzahl. Die drei Wege sind 2, 5 oder 7 Felder lang, und die Karotten liegen jedes Mal anders.",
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
        "tragend": [
          "while"
        ],
        "authoredCases": true
      },
      "starter": "while not (am_ziel()):\n    pass",
      "version": 1,
      "check": {
        "prompt": "Warum braucht der Plan keine Zahl für die Weglänge?",
        "answer": "Weil die Schleife erst auf der Fahne endet.",
        "distractors": [
          "Weil alle drei Wege in Wirklichkeit genau fünf Felder lang sind.",
          "Weil die Schleife so oft läuft, wie Karotten auf dem Weg liegen."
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
      "description": "Rutsche zur Fahne: An jedem Fels geht es nach links oder rechts weiter, auf der anderen Seite liegt Wasser. Nutze höchstens 10 Blöcke.",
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
        "tragend": [
          "while"
        ],
        "maxBlocks": 10,
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum reicht „bei Fels immer rechts drehen“ nicht für beide Bahnen?",
        "answer": "Weil der Weg an manchen Ecken nach links weitergeht.",
        "distractors": [
          "Weil „rechts drehen“ auf Eis nicht wirkt und Nutrotto weiterrutscht.",
          "Weil Nutrotto nach zwei Rechtsdrehungen nicht mehr gehen kann."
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
      "description": "Rutsche zur Fahne und sammle die Karotte hinter dem zweiten Steintor. Die Riegelrübe jedes Tors liegt rechts oder links neben dem Feld davor. Ein Programm muss beide Bahnen lösen, mit höchstens 23 Blöcken.",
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
        "tragend": [
          "while"
        ],
        "authoredCases": true,
        "maxBlocks": 23
      },
      "version": 1,
      "check": {
        "prompt": "Warum muss Nutrotto vor dem Tor anhalten, obwohl {er} auf Eis ist?",
        "answer": "Weil das geschlossene Steintor den Rutsch stoppt.",
        "distractors": [
          "Weil auf Eis vor jedem Tor von selbst eine Pause entsteht.",
          "Weil Nutrotto gegen das Tor prallt und ein Feld zurückrutscht."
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
