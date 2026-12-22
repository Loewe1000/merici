/**
 * Garten-Kurs mit den Nutria-Mechaniken (docs/levelentwurf/garten.md).
 * Karotten werden von vorne geerntet; wer ein Karottenfeld betritt, tritt die Karotte platt.
 */
import type { KursLevel } from "./typen.ts";

export const kapitel10bis11: KursLevel[] = [
  {
    "kapitel": 10,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "statusmeldung",
      "title": "Eine fertige Ernte melden",
      "description": "Sammle alle Karotten am Weg und erreiche die Fahne. Gib erst danach genau einmal den Text „Fertig“ aus.",
      "concept": "Ausgabe: Text am richtigen Zeitpunkt",
      "difficulty": 2,
      "blocks": [
        "move",
        "collect",
        "senseHere",
        "if",
        "while",
        "write",
        "senseAhead"
      ],
      "solution": "while not (am_ziel()):\n    if karotte_vorne():\n        sammeln()\n    vorwaerts()\nausgeben(\"Fertig\")",
      "tips": [
        "Woran erkennst du unterwegs, ob auf dem nächsten Feld eine Karotte liegt?",
        "Die Ausgabe soll erst am Ende erscheinen, nicht bei jeder Karotte.",
        "Setze „gib … aus“ mit dem Text „Fertig“ hinter die Schleife."
      ],
      "runden": [
        {
          "name": "Ernte mit Lücken",
          "karte": [
            "~~~~~~~",
            "~>k.kf~",
            "~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 5,
              "z": 1
            },
            "collected": "all",
            "output": [
              "Fertig"
            ]
          }
        }
      ],
      "requirements": {
        "types": [
          "write"
        ],
        "outputAfterCollection": true
      },
      "starter": "while not (am_ziel()):\n    pass",
      "version": 1,
      "check": {
        "prompt": "Wann erscheint „Fertig“?",
        "answer": "Genau einmal, nachdem die letzte Karotte gesammelt und die Fahne erreicht ist.",
        "distractors": [
          "Nach jeder gesammelten Karotte.",
          "Schon vor dem Start des Programms."
        ],
        "explanation": "Die Ausgabe gehört hinter die Schleife, weil erst dann die Ernte abgeschlossen ist.",
        "misconception": "Die Ausgabe steht in der Schleife und erscheint bei jeder Karotte."
      }
    }
  },
  {
    "kapitel": 10,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "auftrag-lesen",
      "title": "Die Eingabe lesen",
      "description": "In der Box „Eingabe“ steht eine Zahl: 0, 2 oder 5. Lies sie mit „nächste Eingabe“ und sammle genau so viele Karotten. Zähle in anzahl mit; die Fahne musst du nicht erreichen.",
      "concept": "Eingabe: Wert von außen",
      "difficulty": 3,
      "blocks": [
        "move",
        "collect",
        "while",
        "set",
        "change",
        "logic",
        "read"
      ],
      "solution": "auftrag = naechste_eingabe()\nanzahl = 0\nwhile (anzahl < auftrag):\n    sammeln()\n    vorwaerts()\n    anzahl += 1",
      "tips": [
        "Was soll passieren, wenn die Eingabe 0 ist?",
        "Die gelesene Zahl bestimmt, wie oft du sammelst; lies sie nur einmal.",
        "Erhöhe anzahl nach jedem Sammeln; die 0 steht schon im Startprogramm."
      ],
      "runden": [
        {
          "name": "Auftrag: 2",
          "karte": [
            "~~~~~~~~~",
            "~>kkkkkf~",
            "~~~~~~~~~"
          ],
          "eingaben": [
            2
          ],
          "erwartet": {
            "position": false,
            "collected": 2,
            "variables": {
              "anzahl": 2
            }
          }
        },
        {
          "name": "Auftrag: 0",
          "karte": [
            "~~~~~~~~~",
            "~>kkkkkf~",
            "~~~~~~~~~"
          ],
          "eingaben": [
            0
          ],
          "erwartet": {
            "position": false,
            "collected": 0,
            "variables": {
              "anzahl": 0
            }
          }
        },
        {
          "name": "Auftrag: 5",
          "karte": [
            "~~~~~~~~~",
            "~>kkkkkf~",
            "~~~~~~~~~"
          ],
          "eingaben": [
            5
          ],
          "erwartet": {
            "position": false,
            "collected": 5,
            "variables": {
              "anzahl": 5
            }
          }
        }
      ],
      "requirements": {
        "authoredCases": true
      },
      "starter": "auftrag = naechste_eingabe()\nanzahl = 0",
      "version": 1,
      "check": {
        "prompt": "Die Eingabe ist 2. Woran erkennt dein Programm, dass es aufhören muss?",
        "answer": "Wenn anzahl gleich 2 ist; dann wurde zweimal gesammelt.",
        "distractors": [
          "Wenn Nutrotto die Fahne erreicht.",
          "Wenn alle fünf Karotten gesammelt sind."
        ],
        "explanation": "Die Schleife vergleicht den Zähler mit der gelesenen Zahl und endet bei Gleichheit.",
        "misconception": "Die Eingabe ist eine feste Beispielzahl."
      }
    }
  },
  {
    "kapitel": 10,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "erntebericht",
      "title": "Der echte Erntebericht",
      "description": "Sammle alle Karotten und erreiche die Fahne. Gib danach die Zahl aus, die der Block „gesammelte Karotten“ liefert. Schreibe keine feste Zahl ins Programm. Du darfst höchstens 5 Blöcke benutzen.",
      "concept": "Messgröße ausgeben",
      "difficulty": 3,
      "blocks": [
        "move",
        "collect",
        "senseHere",
        "if",
        "while",
        "write",
        "collected",
        "senseAhead"
      ],
      "solution": "while not (am_ziel()):\n    if karotte_vorne():\n        sammeln()\n    vorwaerts()\nausgeben(gesammelte_karotten())",
      "tips": [
        "Woher nimmt dein Programm die Zahl, wenn du sie nicht eintippst?",
        "Der Block „gesammelte Karotten“ liefert die Zahl; du musst sie nur ausgeben.",
        "Setze die Ausgabe hinter die Schleife."
      ],
      "runden": [
        {
          "name": "Zwei Karotten",
          "karte": [
            "~~~~~~~",
            "~>k.kF~",
            "~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 5,
              "z": 1
            },
            "collected": "all",
            "output": [
              2
            ]
          }
        },
        {
          "name": "Vier Karotten",
          "karte": [
            "~~~~~~~~",
            "~>kk.kf~",
            "~~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 6,
              "z": 1
            },
            "collected": "all",
            "output": [
              4
            ]
          }
        },
        {
          "name": "Keine Karotten",
          "karte": [
            "~~~~~~~",
            "~>...F~",
            "~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 5,
              "z": 1
            },
            "collected": "all",
            "output": [
              0
            ]
          }
        }
      ],
      "requirements": {
        "types": [
          "write"
        ],
        "authoredCases": true,
        "maxBlocks": 5
      },
      "starter": "while not (am_ziel()):\n    pass",
      "version": 2,
      "check": {
        "prompt": "Du hast 4 Karotten gesammelt. Warum ist „gib 2 aus“ falsch?",
        "answer": "Weil die Ausgabe die tatsächlich gesammelte Zahl liefern muss; sie ist je Welt verschieden.",
        "distractors": [
          "Sie ist gar nicht falsch, wenn Nutrotto die Fahne erreicht.",
          "Weil die Ausgabe vor der Schleife stehen muss."
        ],
        "explanation": "Die Welt kennt die aktuelle Ernte; eine feste Zahl passt nur zu einer Welt.",
        "misconception": "Eine Beispielzahl reicht für alle Runden."
      }
    }
  },
  {
    "kapitel": 10,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "jungtier-auftrag",
      "title": "Die Bestellung für das Nest",
      "description": "Lies, wie viele Jungtiere (1 bis 3) ins Nest sollen. Gehe über das Nest zu den Jungtieren, nimm genau so viele auf den Rücken und lege sie im Nest ab. Gib am Ende die gelesene Zahl aus.",
      "concept": "Eingabe steuert eine Zählschleife",
      "difficulty": 3,
      "blocks": [
        "move",
        "left",
        "collect",
        "putDown",
        "repeat",
        "set",
        "write",
        "read"
      ],
      "solution": "n = naechste_eingabe()\nvorwaerts()\nfor _ in range(n):\n    vorwaerts()\n    sammeln()\nlinks()\nlinks()\nfor _ in range(n):\n    vorwaerts()\nablegen()\nausgeben(n)",
      "tips": [
        "Wie kommst du vom Nest zu den Jungtieren und wieder zurück?",
        "Die gelesene Zahl bestimmt, wie oft du ein Jungtier aufnimmst.",
        "Gehe zuerst auf das Nest zu."
      ],
      "runden": [
        {
          "name": "Zwei Jungtiere",
          "karte": [
            "~~~~~~~",
            "~>N123~",
            "~~~~~~~"
          ],
          "eingaben": [
            2
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": 2,
            "output": [
              2
            ]
          }
        },
        {
          "name": "Ein Jungtier",
          "karte": [
            "~~~~~~~",
            "~>N123~",
            "~~~~~~~"
          ],
          "eingaben": [
            1
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": 1,
            "output": [
              1
            ]
          }
        },
        {
          "name": "Drei Jungtiere",
          "karte": [
            "~~~~~~~",
            "~>N123~",
            "~~~~~~~"
          ],
          "eingaben": [
            3
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": 3,
            "output": [
              3
            ]
          }
        }
      ],
      "requirements": {
        "types": [
          "write"
        ],
        "authoredCases": true
      },
      "version": 2,
      "check": {
        "prompt": "Die Eingabe ist 2. Du nimmst alle 3 Jungtiere auf. Was ist falsch?",
        "answer": "Du hast zu viele; die Eingabe bestimmt, wie viele du aufnimmst.",
        "distractors": [
          "Nichts; alle 3 gehören ins Nest.",
          "Du musst die 3 zuerst in eine Zahl umwandeln."
        ],
        "explanation": "Die Eingabe begrenzt die Anzahl; genau zwei Jungtiere gehören in dieser Runde ins Nest.",
        "misconception": "Die Eingabe bestimmt nur den Weg, nicht die Anzahl."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 10,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "bruecken-bestellung",
      "title": "Die Brücken-Bestellung",
      "description": "Die Eingabe nennt zweimal als Text, wie viele Brücken bestellt sind; jede kostet 3 Energie. Wandle die Texte mit „Zahl aus …“ um. Gib die Kosten der ersten, der zweiten und beider zusammen aus (höchstens 9 Blöcke).",
      "concept": "Text in Zahl umwandeln",
      "difficulty": 3,
      "blocks": [
        "set",
        "math",
        "write",
        "read",
        "number"
      ],
      "solution": "a = zahl_aus_text(naechste_eingabe())\nb = zahl_aus_text(naechste_eingabe())\nausgeben((a * 3))\nausgeben((b * 3))\nausgeben(((a + b) * 3))",
      "tips": [
        "Was steht in der Eingabe: die Zahl 3 oder der Text „3“?",
        "Wandle jede Bestellung zuerst in eine Zahl um; die Kosten sind Anzahl × 3.",
        "Lies zuerst die erste Bestellung und speichere sie."
      ],
      "runden": [
        {
          "name": "Drei und vier Brücken: „3“ und „4“",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            "3",
            "4"
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              9,
              12,
              21
            ]
          }
        },
        {
          "name": "Sieben und keine Brücke: „7“ und „0“",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            "7",
            "0"
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              21,
              0,
              21
            ]
          }
        },
        {
          "name": "Keine und keine Brücke: „0“ und „0“",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            "0",
            "0"
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              0,
              0,
              0
            ]
          }
        },
        {
          "name": "Zwei und fünf Brücken: „2“ und „5“",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            "2",
            "5"
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              6,
              15,
              21
            ]
          }
        }
      ],
      "requirements": {
        "types": [
          "write"
        ],
        "inputFlow": true,
        "authoredCases": true,
        "maxBlocks": 9
      },
      "version": 1,
      "check": {
        "prompt": "Was passiert, wenn du den Text „3“ ohne „Zahl aus …“ mit 3 malnimmst?",
        "answer": "Das geht nicht; der Text ist keine Rechenzahl. Erst „Zahl aus …“ macht daraus die 3.",
        "distractors": [
          "Es ergibt 9, weil im Text die Ziffer 3 steht.",
          "Es ergibt 333, weil der Text dreimal geschrieben wird."
        ],
        "explanation": "Text und Zahl sind verschieden; erst „Zahl aus …“ macht aus „3“ die Rechenzahl 3.",
        "misconception": "Text und Zahl sind für das Rechnen gleich."
      }
    }
  },
  {
    "kapitel": 10,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "reicht-die-energie",
      "title": "Reicht die Energie?",
      "description": "Lies zuerst die Zahl der geplanten Brücken, dann die vorhandene Energie. Beide Eingaben sind Zahlen. Jede Brücke kostet 3 Energie. Gib „ja“ aus, wenn die Energie für alle Brücken reicht, sonst „nein“. Genau so viel Energie reicht auch.",
      "concept": "Zwei Eingaben vergleichen",
      "difficulty": 3,
      "blocks": [
        "if",
        "set",
        "math",
        "write",
        "logic",
        "read"
      ],
      "solution": "bruecken = naechste_eingabe()\nenergie = naechste_eingabe()\nif (energie >= (bruecken * 3)):\n    ausgeben(\"ja\")\nelse:\n    ausgeben(\"nein\")",
      "tips": [
        "Wie viel Energie brauchen 4 Brücken?",
        "Rechne zuerst Brücken × 3 und vergleiche dann mit der vorhandenen Energie.",
        "Lies zuerst die Zahl der Brücken."
      ],
      "runden": [
        {
          "name": "Energie reicht deutlich: 3 und 10",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            3,
            10
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              "ja"
            ]
          }
        },
        {
          "name": "Energie knapp zu klein: 4 und 11",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            4,
            11
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              "nein"
            ]
          }
        },
        {
          "name": "Nichts geplant: 0 und 0",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            0,
            0
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              "ja"
            ]
          }
        },
        {
          "name": "Energie genau passend: 4 und 12",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            4,
            12
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              "ja"
            ]
          }
        },
        {
          "name": "Energie zu klein bei vielen Brücken: 5 und 14",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            5,
            14
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              "nein"
            ]
          }
        },
        {
          "name": "Knapp genug bei 3 Brücken: 3 und 11",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            3,
            11
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              "ja"
            ]
          }
        },
        {
          "name": "Mehr als genug bei 4 Brücken: 4 und 14",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            4,
            14
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              "ja"
            ]
          }
        }
      ],
      "requirements": {
        "types": [
          "if",
          "write"
        ],
        "inputFlow": true,
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "4 Brücken, 12 Energie. Was gibst du aus?",
        "answer": "„ja“, weil 4 × 3 genau 12 Energie sind.",
        "distractors": [
          "„nein“, weil genau so viel nicht reicht.",
          "„ja“, weil 12 größer als 4 ist."
        ],
        "explanation": "Bei Gleichheit reicht die Energie; der Vergleich muss also „größer oder gleich“ prüfen.",
        "misconception": "Genau so viel Energie ist zu wenig."
      }
    }
  },
  {
    "kapitel": 10,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "ernteauftraege-bis-stopp",
      "title": "Ernteaufträge bis zum Stopp",
      "description": "Lies mit „nächste Eingabe“ Aufträge und sammle jeweils so viele Karotten. Lies mit „solange“ weiter, bis −1 kommt; dann bist du fertig.",
      "concept": "Stoppsignal in der Eingabe",
      "difficulty": 3,
      "blocks": [
        "move",
        "collect",
        "while",
        "set",
        "logic",
        "for",
        "read"
      ],
      "solution": "wert = naechste_eingabe()\nwhile (wert != -1):\n    for i in range(0, wert):\n        sammeln()\n        vorwaerts()\n    wert = naechste_eingabe()",
      "tips": [
        "Woran erkennst du, dass kein Auftrag mehr kommt?",
        "Lies nach jedem Auftrag die nächste Zahl; nur −1 beendet das Lesen.",
        "Lies die erste Zahl vor der Schleife."
      ],
      "runden": [
        {
          "name": "Drei Aufträge: 2, 3, 1, −1",
          "karte": [
            "~~~~~~~~~~~~~",
            "~>kkkkkkkkkk~",
            "~~~~~~~~~~~~~"
          ],
          "eingaben": [
            2,
            3,
            1,
            -1
          ],
          "erwartet": {
            "position": false,
            "collected": 6
          }
        },
        {
          "name": "Sofort Stopp: −1",
          "karte": [
            "~~~~~~~~~~~~~",
            "~>kkkkkkkkkk~",
            "~~~~~~~~~~~~~"
          ],
          "eingaben": [
            -1
          ],
          "erwartet": {
            "position": false,
            "collected": 0
          }
        },
        {
          "name": "Zwei große Aufträge: 4, 4, −1",
          "karte": [
            "~~~~~~~~~~~~~",
            "~>kkkkkkkkkk~",
            "~~~~~~~~~~~~~"
          ],
          "eingaben": [
            4,
            4,
            -1
          ],
          "erwartet": {
            "position": false,
            "collected": 8
          }
        },
        {
          "name": "Fünf kleine Aufträge: 1, 1, 1, 1, 1, −1",
          "karte": [
            "~~~~~~~~~~~~~",
            "~>kkkkkkkkkk~",
            "~~~~~~~~~~~~~"
          ],
          "eingaben": [
            1,
            1,
            1,
            1,
            1,
            -1
          ],
          "erwartet": {
            "position": false,
            "collected": 5
          }
        }
      ],
      "requirements": {
        "types": [
          "while"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Die Aufträge sind 2, 3, 1, −1. Wie viele Karotten werden gesammelt?",
        "answer": "Sechs Karotten.",
        "distractors": [
          "Fünf Karotten.",
          "Sieben Karotten."
        ],
        "explanation": "Die −1 ist kein Auftrag; 2 + 3 + 1 ergibt 6.",
        "misconception": "Die −1 wird als Auftrag mitgezählt."
      }
    }
  },
  {
    "kapitel": 10,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "textauftrag",
      "title": "Ein Auftrag als Text",
      "description": "Der Auftrag hat die Form „Ernte: N“; die Zahl beginnt an Stelle 7 (gezählt ab 0). Hole sie mit „in … von … bis vor …“ und „Länge von“ (unter „Listen“). Sammle so viele Karotten und gib die Anzahl aus (höchstens 10 Blöcke).",
      "concept": "Text zerlegen und umwandeln",
      "difficulty": 4,
      "blocks": [
        "move",
        "collect",
        "while",
        "set",
        "change",
        "write",
        "logic",
        "read",
        "number",
        "textPart",
        "length"
      ],
      "solution": "auftrag = naechste_eingabe()\nbedarf = zahl_aus_text(teiltext(auftrag, 7, laenge_von(auftrag)))\nanzahl = 0\nwhile (anzahl < bedarf):\n    sammeln()\n    vorwaerts()\n    anzahl += 1\nausgeben(anzahl)",
      "tips": [
        "Zähle am Beispiel nach: E ist Stelle 0, das Leerzeichen Stelle 6, die 1 Stelle 7.",
        "Die Zahl kann ein- oder zweistellig sein: Nimm alles von Stelle 7 bis zum Textende.",
        "Bestimme mit „Länge von“ das Textende, schneide den Teil aus und wandle ihn mit „Zahl aus …“ um."
      ],
      "runden": [
        {
          "name": "Auftrag „Ernte: 12“",
          "karte": [
            "~~~~~~~~~~~~~~~~",
            "~>kkkkkkkkkkkkf~",
            "~~~~~~~~~~~~~~~~"
          ],
          "eingaben": [
            "Ernte: 12"
          ],
          "erwartet": {
            "position": false,
            "collected": 12,
            "output": [
              12
            ]
          }
        },
        {
          "name": "Auftrag „Ernte: 0“",
          "karte": [
            "~~~~~~~~~~~~~~~~",
            "~>kkkkkkkkkkkkf~",
            "~~~~~~~~~~~~~~~~"
          ],
          "eingaben": [
            "Ernte: 0"
          ],
          "erwartet": {
            "position": false,
            "collected": 0,
            "output": [
              0
            ]
          }
        },
        {
          "name": "Auftrag „Ernte: 2“",
          "karte": [
            "~~~~~~~~~~~~~~~~",
            "~>kkkkkkkkkkkkf~",
            "~~~~~~~~~~~~~~~~"
          ],
          "eingaben": [
            "Ernte: 2"
          ],
          "erwartet": {
            "position": false,
            "collected": 2,
            "output": [
              2
            ]
          }
        },
        {
          "name": "Auftrag „Ernte: 7“",
          "karte": [
            "~~~~~~~~~~~~~~~~",
            "~>kkkkkkkkkkkkf~",
            "~~~~~~~~~~~~~~~~"
          ],
          "eingaben": [
            "Ernte: 7"
          ],
          "erwartet": {
            "position": false,
            "collected": 7,
            "output": [
              7
            ]
          }
        },
        {
          "name": "Auftrag „Ernte: 10“",
          "karte": [
            "~~~~~~~~~~~~~~~~",
            "~>kkkkkkkkkkkkf~",
            "~~~~~~~~~~~~~~~~"
          ],
          "eingaben": [
            "Ernte: 10"
          ],
          "erwartet": {
            "position": false,
            "collected": 10,
            "output": [
              10
            ]
          }
        }
      ],
      "requirements": {
        "authoredCases": true,
        "maxBlocks": 10
      },
      "version": 2,
      "check": {
        "prompt": "Der Text ist „Ernte: 12“. Welchen Teil übergibst du an „Zahl aus …“?",
        "answer": "Die Zeichen von Stelle 7 bis zum Ende, also „12“.",
        "distractors": [
          "Die ganze Eingabe „Ernte: 12“.",
          "Die Stellen 0 bis 6, also „Ernte: “ (mit Leerzeichen)."
        ],
        "explanation": "Die Zahl beginnt nach „Ernte: “ an Stelle 7 und reicht bis zum Textende.",
        "misconception": "Die ganze Eingabe kann direkt in eine Zahl umgewandelt werden."
      }
    }
  },
  {
    "kapitel": 10,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "mehrere-auftraege",
      "title": "Wie viele fehlen noch?",
      "description": "Lies den Bedarf. Gehe bis zur Fahne und sammle höchstens so viele Karotten, wie du brauchst. Gib am Ende aus, wie viele Karotten noch fehlen. Bei Bedarf 0 sammelst du keine Karotte und gibst 0 aus. Sind zu wenige Karotten am Weg, gibst du die fehlende Zahl aus.",
      "concept": "Randfälle: 0 und zu wenig",
      "difficulty": 3,
      "blocks": [
        "move",
        "collect",
        "senseHere",
        "if",
        "while",
        "set",
        "change",
        "math",
        "write",
        "logic",
        "read",
        "senseAhead"
      ],
      "solution": "bedarf = naechste_eingabe()\nanzahl = 0\nwhile not (am_ziel()):\n    if (karotte_vorne() and (anzahl < bedarf)):\n        anzahl += 1\n        sammeln()\n    vorwaerts()\nausgeben((bedarf - anzahl))",
      "tips": [
        "Was ist der Unterschied zwischen gesammelten und fehlenden Karotten?",
        "Zähle mit und ziehe am Ende die gesammelte Zahl vom Bedarf ab.",
        "Erhöhe anzahl nur nach einer echten Sammelaktion; die 0 steht schon im Startprogramm."
      ],
      "runden": [
        {
          "name": "Zu wenige Karotten am Weg: Bedarf 7",
          "karte": [
            "~~~~~~~~",
            "~>k.k.f~",
            "~~~~~~~~"
          ],
          "eingaben": [
            7
          ],
          "erwartet": {
            "position": {
              "x": 6,
              "z": 1
            },
            "collected": 3,
            "output": [
              4
            ]
          }
        },
        {
          "name": "Kein Bedarf: Bedarf 0",
          "karte": [
            "~~~~~~~",
            "~>kkkf~",
            "~~~~~~~"
          ],
          "eingaben": [
            0
          ],
          "erwartet": {
            "position": {
              "x": 5,
              "z": 1
            },
            "collected": 0,
            "output": [
              0
            ]
          }
        },
        {
          "name": "Mehr Karotten als nötig: Bedarf 2",
          "karte": [
            "~~~~~~~",
            "~>kkkf~",
            "~~~~~~~"
          ],
          "eingaben": [
            2
          ],
          "erwartet": {
            "position": {
              "x": 5,
              "z": 1
            },
            "collected": 2,
            "output": [
              0
            ]
          }
        },
        {
          "name": "Wieder zu wenige: Bedarf 5",
          "karte": [
            "~~~~~~~~",
            "~>k.k.f~",
            "~~~~~~~~"
          ],
          "eingaben": [
            5
          ],
          "erwartet": {
            "position": {
              "x": 6,
              "z": 1
            },
            "collected": 3,
            "output": [
              2
            ]
          }
        },
        {
          "name": "Zu wenige trotz mehr Karotten: Bedarf 9",
          "karte": [
            "~~~~~~~~~",
            "~>kk.kkf~",
            "~~~~~~~~~"
          ],
          "eingaben": [
            9
          ],
          "erwartet": {
            "position": {
              "x": 7,
              "z": 1
            },
            "collected": 5,
            "output": [
              4
            ]
          }
        }
      ],
      "rolle": "transfer",
      "requirements": {
        "types": [
          "write",
          "if",
          "while"
        ],
        "authoredCases": true
      },
      "starter": "bedarf = naechste_eingabe()\nanzahl = 0",
      "version": 2,
      "check": {
        "prompt": "Bedarf 7, am Weg 3 Karotten. Was gibst du aus?",
        "answer": "4, weil noch vier Karotten fehlen.",
        "distractors": [
          "3, weil drei Karotten am Weg lagen.",
          "7, weil das der Bedarf ist."
        ],
        "explanation": "Die Ausgabe ist der offene Bedarf: 7 − 3 = 4.",
        "misconception": "Die Ausgabe ist die gesammelte Menge."
      }
    }
  },
  {
    "kapitel": 10,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "erntetag",
      "title": "Der Erntetag",
      "description": "Lies zwei Zahlen: zuerst die Zahl der Karotten (0 bis 4), dann die Zahl der Jungtiere (0 bis 3), die ins Nest sollen. Zähle beide Zahlen herunter; ist eine Zahl 0, nimmst du von dieser Sorte nichts mehr. Lege die Jungtiere am Nest ab, wenn du welche auf dem Rücken hast. Karotten und Jungtiere liegen abwechselnd am Weg; das Nest steht am Ende.",
      "concept": "Zwei Eingaben, zwei Zähler",
      "difficulty": 4,
      "blocks": [
        "move",
        "collect",
        "putDown",
        "senseHere",
        "backCount",
        "babyHere",
        "nestHere",
        "if",
        "while",
        "set",
        "change",
        "logic",
        "read",
        "senseAhead"
      ],
      "solution": "karotten = naechste_eingabe()\njungtiere = naechste_eingabe()\nwhile not nest_hier():\n    if jungtier_hier() and jungtiere > 0:\n        sammeln()\n        jungtiere += -1\n    if karotte_vorne() and karotten > 0:\n        sammeln()\n        karotten += -1\n    vorwaerts()\nif ruecken_anzahl() > 0:\n    ablegen()",
      "tips": [
        "Woran erkennst du, ob auf deinem Feld ein Jungtier steht oder vor dir eine Karotte liegt?",
        "Führe für Karotten und Jungtiere je einen eigenen Zähler.",
        "Lies zuerst die Karottenzahl; sie ist dein Karottenzähler und wird heruntergezählt."
      ],
      "runden": [
        {
          "name": "2 Karotten, 1 Jungtier: 2 und 1",
          "karte": [
            "~~~~~~~~~~~~~~~~~~",
            "~>k.1.k.2.k.3.k.N~",
            "~~~~~~~~~~~~~~~~~~"
          ],
          "eingaben": [
            2,
            1
          ],
          "erwartet": {
            "position": false,
            "collected": 2,
            "babiesInNest": 1
          }
        },
        {
          "name": "Nur Jungtiere: 0 und 3",
          "karte": [
            "~~~~~~~~~~~~~~~~~~",
            "~>k.1.k.2.k.3.k.N~",
            "~~~~~~~~~~~~~~~~~~"
          ],
          "eingaben": [
            0,
            3
          ],
          "erwartet": {
            "position": false,
            "collected": 0,
            "babiesInNest": 3
          }
        },
        {
          "name": "Nur Karotten: 4 und 0",
          "karte": [
            "~~~~~~~~~~~~~~~~~~",
            "~>k.1.k.2.k.3.k.N~",
            "~~~~~~~~~~~~~~~~~~"
          ],
          "eingaben": [
            4,
            0
          ],
          "erwartet": {
            "position": false,
            "collected": 4,
            "babiesInNest": 0
          }
        },
        {
          "name": "3 Karotten, 2 Jungtiere: 3 und 2",
          "karte": [
            "~~~~~~~~~~~~~~~~~~",
            "~>k.1.k.2.k.3.k.N~",
            "~~~~~~~~~~~~~~~~~~"
          ],
          "eingaben": [
            3,
            2
          ],
          "erwartet": {
            "position": false,
            "collected": 3,
            "babiesInNest": 2
          }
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
      "rolle": "herausforderung",
      "check": {
        "prompt": "Bestellt sind 2 Karotten und 0 Jungtiere. Du stehst am Nest. Was tust du?",
        "answer": "Nicht ablegen; es ist kein Jungtier auf dem Rücken.",
        "distractors": [
          "Ablegen, weil das Nest leer ist.",
          "Ein Jungtier nehmen, obwohl 0 bestellt sind."
        ],
        "explanation": "Ohne Jungtier auf dem Rücken gibt es nichts abzulegen.",
        "misconception": "Am Nest muss immer abgelegt werden."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 10,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "bestellungen-bis-stop",
      "title": "Bestellungen bis zum Stopp",
      "description": "Jede Zahl der Eingabe bestellt 1 bis 3 Jungtiere für eine Tour, −1 beendet die Arbeit. Hole die nächsten Jungtiere und lege sie im Nest ab; die Plätze der schon geholten sind leer. Höchstens 20 Blöcke.",
      "concept": "Stoppsignal und Versatz",
      "difficulty": 5,
      "blocks": [
        "move",
        "left",
        "collect",
        "putDown",
        "while",
        "set",
        "change",
        "math",
        "logic",
        "for",
        "read"
      ],
      "solution": "vorwaerts()\ngebracht = 0\nwert = naechste_eingabe()\nwhile wert != -1:\n    for i in range(0, gebracht):\n        vorwaerts()\n    for i in range(0, wert):\n        vorwaerts()\n        sammeln()\n    links()\n    links()\n    for i in range(0, gebracht + wert):\n        vorwaerts()\n    ablegen()\n    links()\n    links()\n    gebracht += wert\n    wert = naechste_eingabe()",
      "tips": [
        "Wie viele Jungtiere hast du nach der ersten Bestellung schon ins Nest gebracht?",
        "Bei jeder neuen Bestellung startest du am Nest; die Plätze der schon geholten Jungtiere sind leer.",
        "Setze gebracht vor der Schleife auf 0."
      ],
      "runden": [
        {
          "name": "Bestellung 1: 2, 1, 3, −1",
          "karte": [
            "~~~~~~~~~~~",
            "~>N1234567~",
            "~~~~~~~~~~~"
          ],
          "eingaben": [
            2,
            1,
            3,
            -1
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": 6
          }
        },
        {
          "name": "Bestellung 2: 3, 3, 1, −1",
          "karte": [
            "~~~~~~~~~~~",
            "~>N1234567~",
            "~~~~~~~~~~~"
          ],
          "eingaben": [
            3,
            3,
            1,
            -1
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": 7
          }
        },
        {
          "name": "Bestellung 3: 1, −1",
          "karte": [
            "~~~~~~~~~~~",
            "~>N1234567~",
            "~~~~~~~~~~~"
          ],
          "eingaben": [
            1,
            -1
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": 1
          }
        },
        {
          "name": "Bestellung 4: −1",
          "karte": [
            "~~~~~~~~~~~",
            "~>N1234567~",
            "~~~~~~~~~~~"
          ],
          "eingaben": [
            -1
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": 0
          }
        },
        {
          "name": "Bestellung 5: 1, 1, 1, 1, 1, 1, 1, −1",
          "karte": [
            "~~~~~~~~~~~",
            "~>N1234567~",
            "~~~~~~~~~~~"
          ],
          "eingaben": [
            1,
            1,
            1,
            1,
            1,
            1,
            1,
            -1
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": 7
          }
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "types": [
          "while"
        ],
        "authoredCases": true,
        "maxBlocks": 20
      },
      "version": 1,
      "check": {
        "prompt": "Die erste Bestellung ist 2, die zweite 1. Wie viele leere Plätze überspringst du zu Beginn der zweiten Tour?",
        "answer": "Zwei; die beiden schon gebrachten Jungtiere fehlen am Weg.",
        "distractors": [
          "Keinen; hinter dem Nest sitzt gleich das nächste Jungtier.",
          "Sieben; so viele Plätze hat der ganze Weg."
        ],
        "explanation": "Die Plätze der schon geholten Jungtiere sind leer und müssen zuerst passiert werden.",
        "misconception": "Jede Tour beginnt ohne Versatz beim nächsten Jungtier."
      }
    }
  },
  {
    "kapitel": 11,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "erster-und-letzter",
      "title": "Länge, erster, letzter",
      "description": "Die Eingabe ist eine Liste mit der Ernte je Beet, zum Beispiel [4, 7, 2]. Gib die Länge, den ersten und den letzten Eintrag aus (höchstens 6 Blöcke).",
      "concept": "Liste: Länge und Einträge",
      "difficulty": 2,
      "blocks": [
        "set",
        "math",
        "write",
        "read",
        "length",
        "item"
      ],
      "solution": "werte = naechste_eingabe()\nausgeben(laenge_von(werte))\nausgeben(listeneintrag(werte, 0))\nausgeben(listeneintrag(werte, (laenge_von(werte) - 1)))",
      "tips": [
        "Wie viele Einträge hat die Liste, und welcher steht vorn?",
        "Die Länge zählt die Einträge; der erste hat Index 0, der letzte Länge − 1.",
        "Beginne mit „Länge von“."
      ],
      "runden": [
        {
          "name": "Vier Beete: [4, 7, 2, 9]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              4,
              7,
              2,
              9
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              4,
              4,
              9
            ]
          }
        },
        {
          "name": "Ein Beet: [5]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              5
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              1,
              5,
              5
            ]
          }
        },
        {
          "name": "Sechs Beete: [3, 1, 4, 1, 5, 6]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              3,
              1,
              4,
              1,
              5,
              6
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              6,
              3,
              6
            ]
          }
        }
      ],
      "requirements": {
        "inputFlow": true,
        "authoredCases": true,
        "maxBlocks": 6
      },
      "version": 1,
      "check": {
        "prompt": "Eine Liste hat 4 Einträge. Welchen Index hat der letzte?",
        "answer": "Index 3.",
        "distractors": [
          "Index 4.",
          "Index 0."
        ],
        "explanation": "Bei vier Einträgen sind die Indizes 0, 1, 2 und 3; der letzte ist 3.",
        "misconception": "Die Länge ist der Index des letzten Eintrags."
      }
    }
  },
  {
    "kapitel": 11,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "alle-werte",
      "title": "Wie viel war es insgesamt?",
      "description": "Die Eingabe ist eine Liste mit einer Erntezahl pro Beet. Addiere alle Einträge und gib die Summe aus. Bei einer leeren Liste ist die Summe 0. Im Programm ist die Variable summe (ein Platz mit Namen für eine Zahl) schon auf 0 gesetzt. Nutrotto bleibt am Start.",
      "concept": "Liste: Summe",
      "difficulty": 3,
      "blocks": [
        "set",
        "change",
        "write",
        "for",
        "read",
        "length",
        "item"
      ],
      "solution": "werte = naechste_eingabe()\nsumme = 0\nfor i in range(0, laenge_von(werte)):\n    summe += listeneintrag(werte, i)\nausgeben(summe)",
      "tips": [
        "Wie oft muss die Schleife laufen?",
        "Addiere jeden Eintrag zu summe; bei einer leeren Liste bleibt 0.",
        "Prüfe, dass summe vor der Schleife auf 0 steht."
      ],
      "runden": [
        {
          "name": "Drei Beete: [1, 3, 5]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              1,
              3,
              5
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              9
            ]
          }
        },
        {
          "name": "Auch Nullen: [0, 3, 0, 5]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              0,
              3,
              0,
              5
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              8
            ]
          }
        },
        {
          "name": "Keine Beete: []",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            []
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              0
            ]
          }
        },
        {
          "name": "Acht Beete: [2, 0, 1, 4, 3, 0, 5, 2]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              2,
              0,
              1,
              4,
              3,
              0,
              5,
              2
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              17
            ]
          }
        }
      ],
      "requirements": {
        "types": [
          "write"
        ],
        "inputFlow": true,
        "authoredCases": true
      },
      "starter": "werte = naechste_eingabe()\nsumme = 0",
      "version": 1,
      "check": {
        "prompt": "Die Liste ist leer. Was gibst du aus?",
        "answer": "0, weil die Summe ohne Einträge 0 ist.",
        "distractors": [
          "Nichts.",
          "1, weil die Liste einmal durchlaufen wird."
        ],
        "explanation": "Eine leere Liste hat keinen Eintrag; die Summe bleibt beim Startwert 0.",
        "misconception": "Eine leere Liste ist ein Fehler."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 11,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "positive-lieferungen",
      "title": "Beete mit Ernte",
      "description": "Die Eingabe ist eine Liste mit der Ernte je Beet. Zähle die Beete, die mehr als 0 Karotten haben, und gib diese Anzahl aus. Bei einer leeren Liste ist die Antwort 0. Nutrotto bleibt am Start.",
      "concept": "Liste: filtern und zählen",
      "difficulty": 3,
      "blocks": [
        "if",
        "set",
        "change",
        "write",
        "logic",
        "for",
        "read",
        "length",
        "item"
      ],
      "solution": "werte = naechste_eingabe()\nanzahl = 0\nfor i in range(0, laenge_von(werte)):\n    if (listeneintrag(werte, i) > 0):\n        anzahl += 1\nausgeben(anzahl)",
      "tips": [
        "Woran erkennst du, dass ein Beet keine Karotten trägt?",
        "Prüfe jeden Eintrag: Ist der Eintrag größer als 0? Erhöhe nur dann den Zähler.",
        "Setze den Zähler vor der Schleife auf 0."
      ],
      "runden": [
        {
          "name": "Beete mit und ohne Ernte: [0, 3, 0, 2]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              0,
              3,
              0,
              2
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              2
            ]
          }
        },
        {
          "name": "Keine Beete: []",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            []
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              0
            ]
          }
        },
        {
          "name": "Alle Beete mit Ernte: [1, 1, 1]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              1,
              1,
              1
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              3
            ]
          }
        },
        {
          "name": "Vier Beete ohne Ernte: [0, 0, 0, 0]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              0,
              0,
              0,
              0
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              0
            ]
          }
        },
        {
          "name": "Acht Beete: [2, 0, 1, 4, 3, 0, 5, 2]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              2,
              0,
              1,
              4,
              3,
              0,
              5,
              2
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              6
            ]
          }
        }
      ],
      "requirements": {
        "types": [
          "if",
          "write"
        ],
        "inputFlow": true,
        "authoredCases": true
      },
      "version": 2,
      "check": {
        "prompt": "Die Liste ist [0, 3, 0, 2]. Was gibst du aus?",
        "answer": "2, weil zwei Beete mehr als 0 Karotten haben.",
        "distractors": [
          "4, weil die Liste vier Einträge hat.",
          "5, weil 3 + 2 fünf ist."
        ],
        "explanation": "Gezählt werden nur Einträge größer als 0; die beiden Nullen zählen nicht.",
        "misconception": "Die Länge der Liste ist die Anzahl der Beete mit Ernte."
      }
    }
  },
  {
    "kapitel": 11,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "liste-doppelte-kosten",
      "title": "Doppelte Ernte",
      "description": "Die Eingabe ist eine Liste mit der Ernte je Beet. Lege eine neue, leere Liste an. Hänge für jeden Eintrag das Doppelte mit „hänge … an … an“ an die neue Liste an. Gib die neue Liste aus. Die gelesene Liste bleibt unverändert. Bei einer leeren Liste ist die neue Liste leer.",
      "concept": "Liste: neue Liste füllen",
      "difficulty": 3,
      "blocks": [
        "set",
        "math",
        "write",
        "for",
        "read",
        "length",
        "lists",
        "item",
        "append"
      ],
      "solution": "werte = naechste_eingabe()\nkosten = []\nfor i in range(0, laenge_von(werte)):\n    kosten.append((listeneintrag(werte, i) * 2))\nausgeben(kosten)",
      "tips": [
        "Was ist das Doppelte von 0?",
        "Lege vor der Schleife eine leere Liste an und fülle sie in der Reihenfolge der Eingabe.",
        "Hänge den ersten verdoppelten Wert an die neue Liste an."
      ],
      "runden": [
        {
          "name": "Drei Beete, eines leer: [2, 0, 5]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              2,
              0,
              5
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              [
                4,
                0,
                10
              ]
            ]
          }
        },
        {
          "name": "Keine Beete: []",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            []
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              []
            ]
          }
        },
        {
          "name": "Zwei Beete: [1, 4]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              1,
              4
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              [
                2,
                8
              ]
            ]
          }
        },
        {
          "name": "Acht Beete: [2, 0, 1, 4, 3, 0, 5, 2]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              2,
              0,
              1,
              4,
              3,
              0,
              5,
              2
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              [
                4,
                0,
                2,
                8,
                6,
                0,
                10,
                4
              ]
            ]
          }
        }
      ],
      "requirements": {
        "types": [
          "append",
          "write"
        ],
        "inputFlow": true,
        "authoredCases": true
      },
      "version": 2,
      "check": {
        "prompt": "Warum darfst du die Eingabeliste [2, 0, 5] nicht selbst verdoppeln?",
        "answer": "Die gelesene Liste soll unverändert bleiben; die neue Liste wird separat gefüllt.",
        "distractors": [
          "Weil Listen nicht verändert werden können.",
          "Weil 0 nicht verdoppelt werden darf."
        ],
        "explanation": "Die Aufgabe verlangt eine neue Liste; die Eingabe bleibt als Vergleich erhalten.",
        "misconception": "Die alte Liste wird direkt verändert."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 11,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "liste-rueckwaerts",
      "title": "Der Rückweg",
      "description": "Die Eingabe ist eine Liste von Beetnummern. Baue mit „für“ eine neue Liste mit denselben Nummern in umgekehrter Reihenfolge und gib sie aus.",
      "concept": "Liste: rückwärts durchlaufen",
      "difficulty": 3,
      "blocks": [
        "set",
        "math",
        "write",
        "for",
        "read",
        "length",
        "lists",
        "item",
        "append"
      ],
      "solution": "weg = naechste_eingabe()\nzurueck = []\nfor i in range((laenge_von(weg) - 1), -1, -1):\n    zurueck.append(listeneintrag(weg, i))\nausgeben(zurueck)",
      "tips": [
        "Welchen Index hat der letzte Eintrag?",
        "Starte bei Länge − 1 und zähle rückwärts bis 0.",
        "Der „für“-Block zählt das Ende nicht mit: Trage als Ende −1 ein und hänge jeden Eintrag an die neue Liste an."
      ],
      "runden": [
        {
          "name": "Drei Beete: [1, 4, 7]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              1,
              4,
              7
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              [
                7,
                4,
                1
              ]
            ]
          }
        },
        {
          "name": "Keine Beete: []",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            []
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              []
            ]
          }
        },
        {
          "name": "Ein Beet: [9]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              9
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              [
                9
              ]
            ]
          }
        },
        {
          "name": "Doppelte Beetnummer: [2, 2, 5]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              2,
              2,
              5
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              [
                5,
                2,
                2
              ]
            ]
          }
        }
      ],
      "requirements": {
        "types": [
          "for",
          "append",
          "write"
        ],
        "inputFlow": true,
        "authoredCases": true
      },
      "version": 2,
      "check": {
        "prompt": "Die Liste ist [4, 7, 2]. Was gibst du aus?",
        "answer": "[2, 7, 4].",
        "distractors": [
          "[4, 7, 2].",
          "[2, 4, 7]."
        ],
        "explanation": "Die letzte Zahl steht vorn: aus [4, 7, 2] wird [2, 7, 4].",
        "misconception": "Rückwärts beginnt bei der Länge."
      }
    }
  },
  {
    "kapitel": 11,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "messreihe",
      "title": "Drei Beete vermessen",
      "description": "Die 1., 3. und 5. Reihe sind Beete, dazwischen liegen Wege. Ernte die Beete, geh zur Fahne und hänge für jedes Beet seine Ernte an „messwerte“ an, auch 0. Die Ernte ist „gesammelte Karotten“ nach dem Beet minus davor (höchstens 16 Blöcke).",
      "concept": "Liste als Messprotokoll",
      "difficulty": 3,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "repeat",
        "if",
        "set",
        "math",
        "collected",
        "lists",
        "append",
        "senseAhead"
      ],
      "solution": "messwerte = []\nfor _ in range(3):\n    vorher = gesammelte_karotten()\n    for _ in range(4):\n        if karotte_vorne():\n            sammeln()\n        vorwaerts()\n    messwerte.append((gesammelte_karotten() - vorher))\n    rechts()\n    vorwaerts()\n    rechts()\n    for _ in range(4):\n        vorwaerts()\n    links()\n    vorwaerts()\n    links()",
      "tips": [
        "Wie kannst du die Ernte einer Reihe messen, ohne jede Karotte einzeln zu zählen?",
        "Lies vor und nach jeder Reihe „gesammelte Karotten“ und bilde die Differenz.",
        "Lies direkt vor jeder Reihe den Stand von „gesammelte Karotten“."
      ],
      "runden": [
        {
          "name": "Ernten 3, 0, 2",
          "karte": [
            "~~~~~~~",
            "~>kk.k~",
            "~.....~",
            "~.....~",
            "~.....~",
            "~..kk.~",
            "~.....~",
            "~F~~~~~",
            "~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 1,
              "z": 7
            },
            "collected": "all",
            "variables": {
              "messwerte": [
                3,
                0,
                2
              ]
            }
          }
        },
        {
          "name": "Ernten 1, 4, 0",
          "karte": [
            "~~~~~~~",
            "~>..k.~",
            "~.....~",
            "~.kkkk~",
            "~.....~",
            "~.....~",
            "~.....~",
            "~F~~~~~",
            "~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 1,
              "z": 7
            },
            "collected": "all",
            "variables": {
              "messwerte": [
                1,
                4,
                0
              ]
            }
          }
        }
      ],
      "requirements": {
        "types": [
          "append"
        ],
        "maxBlocks": 16,
        "authoredCases": true
      },
      "starter": "messwerte = []",
      "version": 2,
      "check": {
        "prompt": "Vor einer Reihe hast du 5 Karotten gesammelt, danach 8. Welche Zahl hängst du an messwerte an?",
        "answer": "3, weil 8 − 5 = 3.",
        "distractors": [
          "8, weil das der neue Stand ist.",
          "5, weil das der alte Stand ist."
        ],
        "explanation": "Die Ernte der Reihe ist der Unterschied zwischen dem Stand nachher und vorher.",
        "misconception": "Der Endstand ist die Ernte der Reihe."
      },
      "ablenker": [
        "left",
        "right"
      ],
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 11,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "jungtier-notizbuch",
      "title": "Das Notizbuch der Jungtiere",
      "description": "Nimm alle Jungtiere am Weg auf den Rücken und lege sie im Nest ab. Jedes Jungtier hat eine Nummer: Lies sie mit „Nummer des Jungtiers hier“, bevor du es aufnimmst, und hänge sie an eine Liste an. Gib die Liste am Ende aus.",
      "concept": "Liste: Nummern sammeln",
      "difficulty": 4,
      "blocks": [
        "move",
        "collect",
        "putDown",
        "senseHere",
        "babyNumber",
        "babyHere",
        "nestHere",
        "if",
        "while",
        "set",
        "write",
        "lists",
        "append"
      ],
      "solution": "nummern = []\nwhile not (nest_hier()):\n    if jungtier_hier():\n        nummern.append(jungtier_nummer())\n        sammeln()\n    vorwaerts()\nablegen()\nausgeben(nummern)",
      "tips": [
        "Wo steht die Nummer eines Jungtiers, bevor du es aufnimmst?",
        "Lies die Nummer zuerst und hänge sie an die Liste an, bevor du sammelst.",
        "Lege vor der Schleife eine leere Liste an."
      ],
      "runden": [
        {
          "name": "Drei Jungtiere",
          "karte": [
            "~~~~~~~~~~~",
            "~>.3.1.2.N~",
            "~~~~~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": "all",
            "output": [
              [
                3,
                1,
                2
              ]
            ]
          }
        },
        {
          "name": "Zwei Jungtiere",
          "karte": [
            "~~~~~~~~~",
            "~>2.1..N~",
            "~~~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": "all",
            "output": [
              [
                2,
                1
              ]
            ]
          }
        },
        {
          "name": "Dicht beieinander",
          "karte": [
            "~~~~~~~~~",
            "~>321..N~",
            "~~~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": "all",
            "output": [
              [
                3,
                2,
                1
              ]
            ]
          }
        }
      ],
      "requirements": {
        "types": [
          "while",
          "if",
          "append"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Nutrotto trifft zuerst Nummer 3, dann Nummer 1. Wie sieht die Liste aus?",
        "answer": "[3, 1].",
        "distractors": [
          "[1, 3].",
          "[3]."
        ],
        "explanation": "Die Nummern werden in der Reihenfolge des Findens angehängt.",
        "misconception": "Die Liste wird automatisch sortiert."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 11,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "liste-haeufigkeiten",
      "title": "Wie oft kommt welches Beet vor?",
      "description": "Die Eingabe ist eine Liste von Beetnummern (0 bis 3). Gib eine Liste mit vier Zahlen aus: An Index 0 steht, wie oft Beet 0 vorkommt, an Index 1 die Anzahl für Beet 1, und so weiter bis Beet 3. Erhöhe den passenden Eintrag mit „setze in … Index … auf …“. Bei einer leeren Liste ist die Ausgabe [0, 0, 0, 0]. Nutrotto bleibt am Start.",
      "concept": "Liste: zählen mit Index",
      "difficulty": 4,
      "blocks": [
        "set",
        "math",
        "write",
        "for",
        "read",
        "length",
        "lists",
        "item",
        "setItem"
      ],
      "solution": "besuche = naechste_eingabe()\nanzahl = [0, 0, 0, 0]\nfor i in range(0, laenge_von(besuche)):\n    nummer = listeneintrag(besuche, i)\n    anzahl[nummer] += 1\nausgeben(anzahl)",
      "tips": [
        "Vier Zähler, einer für jedes Beet: Beet 0 gehört zu Index 0.",
        "Lies den bisherigen Eintrag an dieser Stelle, addiere 1 und setze den neuen Wert mit „setze in … Index … auf …“ zurück.",
        "Lege vor der Schleife eine Liste mit vier Nullen an."
      ],
      "runden": [
        {
          "name": "Vier Besuche an drei Beeten: [0, 2, 2, 3]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              0,
              2,
              2,
              3
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              [
                1,
                0,
                2,
                1
              ]
            ]
          }
        },
        {
          "name": "Keine Besuche: []",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            []
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              [
                0,
                0,
                0,
                0
              ]
            ]
          }
        },
        {
          "name": "Dreimal dasselbe Beet: [1, 1, 1]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              1,
              1,
              1
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              [
                0,
                3,
                0,
                0
              ]
            ]
          }
        },
        {
          "name": "Zwei Beete je zweimal: [3, 0, 3, 0]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              3,
              0,
              3,
              0
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              [
                2,
                0,
                0,
                2
              ]
            ]
          }
        },
        {
          "name": "Acht Besuche: [2, 0, 1, 3, 3, 0, 3, 2]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              2,
              0,
              1,
              3,
              3,
              0,
              3,
              2
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              [
                2,
                1,
                2,
                3
              ]
            ]
          }
        }
      ],
      "requirements": {
        "types": [
          "setItem",
          "write"
        ],
        "inputFlow": true,
        "authoredCases": true
      },
      "version": 2,
      "check": {
        "prompt": "Die Liste ist [1, 2, 2, 3]. Wie sieht die Ausgabe aus?",
        "answer": "[0, 1, 2, 1].",
        "distractors": [
          "[1, 2, 1, 0].",
          "[1, 2, 2, 3]."
        ],
        "explanation": "Beet 1 kommt einmal vor, Beet 2 zweimal, Beet 3 einmal; Beet 0 nicht. Die Beetnummer ist der Index ab 0, nicht die Position ab 1.",
        "misconception": "Die Beetnummer ist die Position ab 1."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 11,
    "knobel": true,
    "doc": {
      "format": 1,
      "id": "leerer-name",
      "title": "Ein Name darf nicht leer sein",
      "description": "Die Eingabe ist ein Name. Ein leerer Text enthält kein Zeichen; im Programm schreibst du dafür „“. Gib „Name fehlt“ aus, wenn der Name leer ist; sonst gib den Namen aus. Nutrotto bleibt am Start.",
      "concept": "Leerer Text als Eingabe",
      "difficulty": 3,
      "rolle": "herausforderung",
      "blocks": [
        "if",
        "set",
        "write",
        "logic",
        "read"
      ],
      "solution": "name = naechste_eingabe()\nif (name == \"\"):\n    ausgeben(\"Name fehlt\")\nelse:\n    ausgeben(name)",
      "tips": [
        "Was ist der Unterschied zwischen dem Text „0“ und dem leeren Text „“?",
        "Vergleiche die Eingabe mit dem leeren Text.",
        "Vergleiche die Eingabe mit dem leeren Text und entscheide dann mit „wenn … dann … sonst“."
      ],
      "check": {
        "prompt": "Die Eingabe ist „0“. Ist das ein leerer Text?",
        "answer": "Nein, der Text enthält die Ziffer 0.",
        "distractors": [
          "Ja, weil 0 nichts bedeutet.",
          "Ja, weil die Zahl 0 leer ist."
        ],
        "explanation": "Der Text „0“ hat ein Zeichen; leer ist nur der Text ohne Zeichen.",
        "misconception": "Leerer Text und die Zahl 0 sind dasselbe."
      },
      "requirements": {
        "types": [
          "if",
          "write"
        ],
        "inputFlow": true,
        "authoredCases": true
      },
      "optimaleSchritte": 0,
      "welt": "garten",
      "runden": [
        {
          "name": "Normaler Name: „Ufer West“",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            "Ufer West"
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              "Ufer West"
            ]
          }
        },
        {
          "name": "Leerer Name",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            ""
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              "Name fehlt"
            ]
          }
        },
        {
          "name": "Name ist die Ziffer 0",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            "0"
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              "0"
            ]
          }
        }
      ],
      "version": 2
    }
  },
  {
    "kapitel": 11,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "bestes-beet",
      "title": "Wo wächst am meisten?",
      "description": "Die Eingabe ist eine Liste mit einer Erntezahl pro Beet, das erste Beet zuerst. Gib die größte Ernte aus und danach die Nummer ihres Beets; das erste Beet hat die Nummer 1. Sind zwei Ernten gleich groß, gilt das vordere Beet. Nutrotto bleibt am Start.",
      "concept": "Liste: Maximum und Index",
      "difficulty": 4,
      "blocks": [
        "if",
        "set",
        "math",
        "write",
        "logic",
        "for",
        "read",
        "length",
        "item"
      ],
      "solution": "werte = naechste_eingabe()\nbestwert = listeneintrag(werte, 0)\nbestindex = 0\nfor i in range(1, laenge_von(werte)):\n    if (listeneintrag(werte, i) > bestwert):\n        bestwert = listeneintrag(werte, i)\n        bestindex = i\nausgeben(bestwert)\nausgeben((bestindex + 1))",
      "tips": [
        "Wie hältst du die bisher größte Zahl und ihre Beetnummer fest?",
        "Vergleiche jeden Eintrag mit der bisher größten; ersetze beide nur bei „größer“, nicht bei „gleich“.",
        "Setze die größte Zahl auf den ersten Eintrag und ihre Beetnummer auf 1."
      ],
      "runden": [
        {
          "name": "Eindeutiger Sieger: [2, 5, 1]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              2,
              5,
              1
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              5,
              2
            ]
          }
        },
        {
          "name": "Gleichstand: [5, 5, 2]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              5,
              5,
              2
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              5,
              1
            ]
          }
        },
        {
          "name": "Nur ein Beet: [7]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              7
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              7,
              1
            ]
          }
        },
        {
          "name": "Größter Wert am Ende: [1, 4, 9]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              1,
              4,
              9
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              9,
              3
            ]
          }
        },
        {
          "name": "Nur Nullen: [0, 0]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              0,
              0
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              0,
              1
            ]
          }
        },
        {
          "name": "Acht Beete: [2, 0, 1, 4, 3, 9, 5, 9]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              2,
              0,
              1,
              4,
              3,
              9,
              5,
              9
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              9,
              6
            ]
          }
        }
      ],
      "rolle": "transfer",
      "requirements": {
        "types": [
          "if",
          "write"
        ],
        "inputFlow": true,
        "authoredCases": true
      },
      "starter": "werte = naechste_eingabe()",
      "version": 2,
      "check": {
        "prompt": "[5, 5, 2]: Warum ist die Ausgabe 5 und 1?",
        "answer": "Weil bei Gleichstand das vordere Beet zählt.",
        "distractors": [
          "Weil 1 die kleinste Beetnummer ist.",
          "Weil das hintere Beet gewinnt."
        ],
        "explanation": "Nur ein echt größerer Wert ersetzt den bisherigen; bei Gleichstand bleibt das erste Beet.",
        "misconception": "Bei Gleichstand gewinnt das letzte Beet."
      }
    }
  },
  {
    "kapitel": 11,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "auftraege-ordnen",
      "title": "Kleinste Ernte zuerst",
      "description": "Die Eingabe ist eine Liste mit der Ernte je Beet. Verändere die gegebene Liste selbst und sortiere sie aufsteigend: die kleinste Zahl zuerst, die größte zuletzt; lege keine neue Liste an. Alle Werte bleiben erhalten, auch doppelte. Bei einer leeren Liste gibst du eine leere Liste aus. Nutrotto bleibt am Start. Du darfst höchstens 10 Blöcke benutzen.",
      "concept": "Liste: sortieren",
      "difficulty": 5,
      "blocks": [
        "if",
        "set",
        "math",
        "write",
        "logic",
        "for",
        "read",
        "length",
        "item",
        "setItem",
        "lists"
      ],
      "solution": "auftraege = naechste_eingabe()\nfor i in range(0, laenge_von(auftraege)):\n    for j in range((i + 1), laenge_von(auftraege)):\n        if (listeneintrag(auftraege, j) < listeneintrag(auftraege, i)):\n            hilfe = listeneintrag(auftraege, i)\n            auftraege[i] = listeneintrag(auftraege, j)\n            auftraege[j] = hilfe\nausgeben(auftraege)",
      "tips": [
        "Zum Tauschen zweier Einträge merkst du dir den ersten in einer Variablen, bevor du ihn ersetzt.",
        "Bringe zuerst die kleinste Zahl an Index 0, dann die nächste an Index 1.",
        "Dafür brauchst du eine Schleife in der Schleife."
      ],
      "runden": [
        {
          "name": "Rückwärts: [4, 2, 1]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              4,
              2,
              1
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              [
                1,
                2,
                4
              ]
            ]
          }
        },
        {
          "name": "Schon geordnet: [1, 2, 3]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              1,
              2,
              3
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              [
                1,
                2,
                3
              ]
            ]
          }
        },
        {
          "name": "Doppelte Werte: [3, 1, 3, 1]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              3,
              1,
              3,
              1
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              [
                1,
                1,
                3,
                3
              ]
            ]
          }
        },
        {
          "name": "Keine Beete: []",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            []
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              []
            ]
          }
        },
        {
          "name": "Drei Durchläufe nötig: [3, 2, 1, 0]",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "eingaben": [
            [
              3,
              2,
              1,
              0
            ]
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              [
                0,
                1,
                2,
                3
              ]
            ]
          }
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "types": [
          "setItem",
          "write"
        ],
        "inputFlow": true,
        "authoredCases": true,
        "maxBlocks": 10
      },
      "starter": "auftraege = naechste_eingabe()",
      "version": 2,
      "check": {
        "prompt": "Die Liste ist [3, 1]. Warum reicht es nicht, zuerst die 3 durch die 1 zu ersetzen?",
        "answer": "Weil die 3 dann weg ist, bevor du sie gesichert hast.",
        "distractors": [
          "Weil Listen nicht verändert werden dürfen.",
          "Weil man Listen nur mit „hänge an“ verändern darf."
        ],
        "explanation": "Beim Tauschen brauchst du einen Zwischenspeicher, sonst geht der erste Wert verloren.",
        "misconception": "Zwei Einträge lassen sich ohne Zwischenspeicher tauschen."
      }
    }
  }
];
