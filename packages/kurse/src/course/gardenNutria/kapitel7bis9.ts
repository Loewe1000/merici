/**
 * Garten-Kurs mit den Nutria-Mechaniken (docs/levelentwurf/garten.md).
 * Karotten werden von vorne geerntet; wer ein Karottenfeld betritt, tritt die Karotte platt.
 */
import type { KursLevel } from "./typen.ts";

export const kapitel7bis9: KursLevel[] = [
  {
    "kapitel": 7,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "karotten-zaehlen",
      "title": "Wie groß ist die Ernte?",
      "description": "Erreiche die Fahne und sammle unterwegs jede Karotte. Nutrotto startet links und schaut nach rechts; die Fahne steht am Ende des Wegs. Auf dem Weg liegen 0 bis 3 Karotten. Eine Variable ist ein Platz mit Namen für eine Zahl. Zähle in der Variablen „anzahl“ mit, wie viele Karotten Nutrotto sammelt. Der Zähler startet bei 0; zähle nur dann eins dazu, wenn Nutrotto eine Karotte sammelt.",
      "concept": "Eine Variable merkt sich eine Zahl; der Zähler wächst nur beim Sammeln.",
      "difficulty": 2,
      "blocks": [
        "move",
        "collect",
        "senseHere",
        "if",
        "while",
        "set",
        "change",
        "senseAhead"
      ],
      "solution": "anzahl = 0\nwhile not (am_ziel()):\n    if karotte_vorne():\n        anzahl += 1\n        sammeln()\n    vorwaerts()",
      "tips": [
        "Wie viele Karotten liegen auf dem Weg, wenn Nutrotto noch am Start steht?",
        "Ein Zähler ist eine Variable: Sie startet bei 0 und bekommt für jede gesammelte Karotte eins dazu.",
        "Setze „anzahl“ vor der Wiederholung auf 0."
      ],
      "runden": [
        {
          "name": "Drei Karotten",
          "karte": [
            "~~~~~~~~",
            "~>k.kkF~",
            "~~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 6,
              "z": 1
            },
            "collected": "all",
            "variables": {
              "anzahl": 3
            }
          }
        },
        {
          "name": "Eine Karotte",
          "karte": [
            "~~~~~~",
            "~>.kF~",
            "~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 4,
              "z": 1
            },
            "collected": "all",
            "variables": {
              "anzahl": 1
            }
          }
        },
        {
          "name": "Keine Karotte",
          "karte": [
            "~~~~~~",
            "~>..F~",
            "~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 4,
              "z": 1
            },
            "collected": "all",
            "variables": {
              "anzahl": 0
            }
          }
        }
      ],
      "requirements": {
        "types": [
          "set",
          "change"
        ],
        "authoredCases": true
      },
      "starter": "anzahl = 0",
      "version": 1,
      "check": {
        "prompt": "Warum zählt „anzahl“ am Ende nur die Karotten und nicht die Felder?",
        "answer": "Weil der Zähler nur beim Sammeln größer wird.",
        "distractors": [
          "Weil die Variable automatisch jede Bewegung mitzählt.",
          "Weil „anzahl“ am Ende auf die Zahl der Felder gesetzt wird."
        ],
        "explanation": "Der Zähler startet bei 0. Jede gesammelte Karotte macht den Zähler um 1 größer; das Vorwärtsgehen allein verändert den Wert nicht.",
        "misconception": "Der Zähler wird bei jedem Feld erhöht statt nur beim Sammeln."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 7,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "jungtiere-zaehlen",
      "title": "Wie viele Jungtiere?",
      "description": "Gehe bis zur Fahne und nimm unterwegs jedes Jungtier auf den Rücken. Nutrotto startet links und schaut nach rechts; hinter der Fahne steht das Nest. Am Weg sitzen 1 bis 3 Jungtiere; der Weg ist sechs Felder lang. Bringe die Jungtiere ins Nest und lege sie am Ende dort ab. Zähle in „anzahl“ mit, wie viele Jungtiere Nutrotto aufnimmt, und gib den Zähler am Ende aus.",
      "concept": "Gezählt wird das Ereignis „Jungtier aufnehmen“, nicht jeder Schritt.",
      "difficulty": 2,
      "blocks": [
        "move",
        "collect",
        "putDown",
        "senseHere",
        "babyHere",
        "if",
        "while",
        "set",
        "change",
        "write"
      ],
      "solution": "anzahl = 0\nwhile not (am_ziel()):\n    vorwaerts()\n    if jungtier_hier():\n        sammeln()\n        anzahl += 1\nvorwaerts()\nablegen()\nausgeben(anzahl)",
      "tips": [
        "Woran erkennst du am Weg, dass Nutrotto ein Jungtier aufnehmen kann?",
        "Zähle nur beim Aufnehmen: Jedes Jungtier auf dem Rücken bekommt eine Eins im Zähler.",
        "Setze „anzahl“ vor der Wiederholung auf 0."
      ],
      "runden": [
        {
          "name": "Zwei Jungtiere",
          "karte": [
            "~~~~~~~~~~",
            "~>.1.2.FN~",
            "~~~~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": "all",
            "output": [
              2
            ],
            "variables": {
              "anzahl": 2
            }
          }
        },
        {
          "name": "Drei Jungtiere",
          "karte": [
            "~~~~~~~~~~",
            "~>123..FN~",
            "~~~~~~~~~~"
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
        },
        {
          "name": "Ein Jungtier",
          "karte": [
            "~~~~~~~~~~",
            "~>....1FN~",
            "~~~~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": "all",
            "output": [
              1
            ],
            "variables": {
              "anzahl": 1
            }
          }
        }
      ],
      "requirements": {
        "types": [
          "set",
          "change",
          "while",
          "write"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Wann darf „anzahl“ um 1 größer werden?",
        "answer": "Immer wenn ein Jungtier auf den Rücken klettert.",
        "distractors": [
          "Bei jedem Feld, das Nutrotto vorwärtsgeht.",
          "Erst wenn Nutrotto im Nest alle Jungtiere ablegt."
        ],
        "explanation": "Der Zähler misst Ereignisse: Jedes aufgenommene Jungtier zählt einmal, unabhängig von der Zahl der Felder.",
        "misconception": "Felder und Jungtiere werden verwechselt: Der Zähler steigt bei jeder Bewegung mit."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 7,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "rueckenplatz-bilanz",
      "title": "Platz auf dem Rücken",
      "description": "Hole die Jungtiere ins Nest. Nutrotto startet links vom ersten Jungtier und schaut nach rechts; das Nest steht am Ende des Wegs. Auf Nutrottos Rücken ist am Anfang Platz für 3 Jungtiere. Führe in „platz“ Buch über den freien Platz: Jedes aufgenommene Jungtier macht einen Platz weniger frei. Gib „platz“ aus, kurz bevor Nutrotto im Nest ablegt.",
      "concept": "Eine Variable beschreibt den freien Platz; jedes Jungtier verkleinert sie um 1.",
      "difficulty": 2,
      "blocks": [
        "move",
        "collect",
        "putDown",
        "senseHere",
        "babyHere",
        "repeat",
        "if",
        "set",
        "change",
        "write"
      ],
      "solution": "platz = 3\nfor _ in range(3):\n    vorwaerts()\n    if jungtier_hier():\n        sammeln()\n        platz += -1\nvorwaerts()\nausgeben(platz)\nablegen()",
      "tips": [
        "Wie viele der drei Plätze sind noch frei, wenn Nutrotto zwei Jungtiere auf dem Rücken hat?",
        "Beginne mit 3 freien Plätzen und ziehe für jedes aufgenommene Jungtier 1 ab.",
        "Setze „platz“ vor der Wiederholung auf 3."
      ],
      "runden": [
        {
          "name": "Drei Jungtiere und das Nest",
          "karte": [
            "~~~~~~~",
            "~>123N~",
            "~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": "all",
            "variables": {
              "platz": 0
            },
            "output": [
              0
            ]
          }
        },
        {
          "name": "Zwei Jungtiere und eine Lücke",
          "karte": [
            "~~~~~~~",
            "~>1.2N~",
            "~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": "all",
            "variables": {
              "platz": 1
            },
            "output": [
              1
            ]
          }
        }
      ],
      "requirements": {
        "types": [
          "set",
          "change",
          "write"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum steht in „platz“ am Ende 0, wenn drei Jungtiere auf dem Rücken sitzen?",
        "answer": "Weil jedes Jungtier einen der drei Plätze belegt.",
        "distractors": [
          "Weil das Nest den Wert „platz“ automatisch auf 0 setzt.",
          "Weil der freie Platz mit jedem Feld um 1 sinkt."
        ],
        "explanation": "Der freie Platz startet bei 3. Jedes aufgenommene Jungtier verringert den freien Platz um 1; bei drei Jungtieren bleibt 0.",
        "misconception": "Der freie Platz wird mit der Zahl der bereits abgelegten Jungtiere verwechselt."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 7,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "energie-kosten",
      "title": "Energie für die Brücken",
      "description": "Gehe zur Fahne und baue auf jedem Wasserfeld mit Schilf eine Brücke. Nutrotto startet links und schaut nach rechts; die Fahne steht am Ende. Es gibt Wege mit 3 oder 5 Brücken. Jede Brücke kostet 3 Energie. Zähle die gebauten Brücken in „anzahl“ und gib zuerst die Kosten und danach die Energie aus, die von 20 übrig bleibt.",
      "concept": "Erst Brücken zählen, dann Kosten und Restenergie ausrechnen.",
      "difficulty": 2,
      "blocks": [
        "move",
        "build",
        "senseAhead",
        "senseHere",
        "if",
        "while",
        "set",
        "change",
        "math",
        "write"
      ],
      "solution": "anzahl = 0\nwhile not (am_ziel()):\n    if wasser_vorne():\n        bauen()\n        anzahl += 1\n    vorwaerts()\nkosten = (anzahl * 3)\nausgeben(kosten)\nausgeben((20 - kosten))",
      "tips": [
        "Wie viele Brücken braucht Nutrotto, bevor die Fahne erreicht ist?",
        "Rechne erst nach der Wiederholung: Die Kosten wachsen mit jeder Brücke um 3; die Restenergie ist der Abstand von 20 zu den Kosten.",
        "Setze „anzahl“ vor der Wiederholung auf 0."
      ],
      "runden": [
        {
          "name": "Drei Brücken",
          "karte": [
            "~~~~~~~~~",
            "~>=.=.=F~",
            "~~~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 7,
              "z": 1
            },
            "output": [
              9,
              11
            ]
          }
        },
        {
          "name": "Fünf Brücken",
          "karte": [
            "~~~~~~~~~~~~~",
            "~>=.=.=.=.=F~",
            "~~~~~~~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 11,
              "z": 1
            },
            "output": [
              15,
              5
            ]
          }
        },
        {
          "name": "Brücken nebeneinander",
          "karte": [
            "~~~~~~~~~~",
            "~>.==..=F~",
            "~~~~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 8,
              "z": 1
            },
            "output": [
              9,
              11
            ]
          }
        }
      ],
      "requirements": {
        "types": [
          "set",
          "write",
          "while"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum zählt „anzahl“ nur die Brücken und nicht die Felder bis zur Fahne?",
        "answer": "Weil jede Brücke 3 Energie kostet, aber nicht jedes Feld.",
        "distractors": [
          "Weil jede Bewegung 3 Energie kostet, auch ohne Brücke.",
          "Weil die Kosten von der Länge des ganzen Wegs abhängen."
        ],
        "explanation": "Die Kosten hängen an den gebauten Brücken: 3 Energie pro Brücke. Die Felder ohne Brücke kosten nichts.",
        "misconception": "Es werden die Wegfelder gezählt; die Zahl der Brücken wird daraus geschätzt."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 7,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "zielmenge",
      "title": "Genau genug",
      "description": "Sammle genau so viele Karotten, wie in „ziel“ stehen. Zu Beginn steht in „ziel“ eine Zahl von 0 bis 5. Auf dem Weg liegen fünf Karotten mit Lücken. Zähle in „anzahl“ mit und höre auf, sobald „anzahl“ gleich „ziel“ ist. Die Fahne am Ende musst du nicht erreichen.",
      "concept": "Der Zähler selbst ist die Bedingung: Die Wiederholung läuft, solange der Zähler kleiner als das Ziel ist.",
      "difficulty": 3,
      "blocks": [
        "move",
        "collect",
        "if",
        "while",
        "set",
        "change",
        "logic",
        "senseAhead"
      ],
      "solution": "anzahl = 0\nwhile (anzahl < ziel):\n    if karotte_vorne():\n        sammeln()\n        anzahl += 1\n    vorwaerts()",
      "tips": [
        "Was soll Nutrotto tun, wenn „ziel“ 0 ist?",
        "Vergleiche „anzahl“ vor jedem Durchlauf mit „ziel“: Ist „anzahl“ schon gleich „ziel“, darf die Wiederholung nicht weiterlaufen.",
        "Setze „anzahl“ vor der Wiederholung auf 0."
      ],
      "runden": [
        {
          "name": "Ziel 0",
          "karte": [
            "~~~~~~~~~~~~~~",
            "~>k.kk.k.k..F~",
            "~~~~~~~~~~~~~~"
          ],
          "startwerte": {
            "ziel": 0
          },
          "erwartet": {
            "position": false,
            "collected": 0,
            "variables": {
              "anzahl": 0
            }
          }
        },
        {
          "name": "Ziel 2",
          "karte": [
            "~~~~~~~~~~~~~~",
            "~>k.kk.k.k..F~",
            "~~~~~~~~~~~~~~"
          ],
          "startwerte": {
            "ziel": 2
          },
          "erwartet": {
            "position": false,
            "collected": 2,
            "variables": {
              "anzahl": 2
            }
          }
        },
        {
          "name": "Ziel 3",
          "karte": [
            "~~~~~~~~~~~~~~",
            "~>k.kk.k.k..F~",
            "~~~~~~~~~~~~~~"
          ],
          "startwerte": {
            "ziel": 3
          },
          "erwartet": {
            "position": false,
            "collected": 3,
            "variables": {
              "anzahl": 3
            }
          }
        },
        {
          "name": "Ziel 5",
          "karte": [
            "~~~~~~~~~~~~~~",
            "~>k.kk.k.k..F~",
            "~~~~~~~~~~~~~~"
          ],
          "startwerte": {
            "ziel": 5
          },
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
        "types": [
          "set",
          "while",
          "change",
          "logic"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum darf die Wiederholung bei „ziel“ 2 nach der zweiten Karotte nicht weiterlaufen?",
        "answer": "Weil „anzahl“ dann gleich „ziel“ ist und die Bedingung nicht mehr stimmt.",
        "distractors": [
          "Weil Nutrotto nach zwei Karotten die Fahne erreicht hat.",
          "Weil die Wiederholung fest auf zwei Durchläufe eingestellt ist."
        ],
        "explanation": "Die Wiederholung prüft „anzahl < ziel“. Sobald der Zähler das Ziel erreicht, endet sie; die Fahne ist dafür nicht nötig.",
        "misconception": "Es wird bis zur Fahne gesammelt oder genau „ziel“ Felder gegangen; die Lücken zwischen den Karotten werden übersehen."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 7,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "ruecken-mit-platz",
      "title": "Nur solange Platz ist",
      "description": "Gehe zur Fahne und dann ins Nest dahinter. Nutrotto startet links und schaut nach rechts. Am Weg sitzen fünf Jungtiere; auf den Rücken passen 3. Nimm ein Jungtier nur auf, wenn auf dem Feld ein Jungtier sitzt und auf dem Rücken noch Platz ist. Prüfe das mit „hier ist Jungtier?“ und „Jungtiere auf dem Rücken“; höchstens 7 Blöcke.",
      "concept": "Der Sensor „Jungtiere auf dem Rücken“ kennt den freien Platz; eine zweite Bedingung verhindert das vierte Jungtier.",
      "difficulty": 3,
      "blocks": [
        "move",
        "collect",
        "putDown",
        "senseHere",
        "backCount",
        "babyHere",
        "if",
        "while",
        "logic"
      ],
      "solution": "while not am_ziel():\n    vorwaerts()\n    if jungtier_hier() and ruecken_anzahl() < 3:\n        sammeln()\nvorwaerts()\nablegen()",
      "tips": [
        "Was passiert, wenn Nutrotto das vierte Jungtier aufnehmen will?",
        "Verbinde zwei Prüfungen mit „und“: Hier muss ein Jungtier sitzen, und auf dem Rücken müssen weniger als 3 sein.",
        "Beginne die Wiederholung mit „solange nicht am Ziel“."
      ],
      "runden": [
        {
          "name": "Fünf Jungtiere",
          "karte": [
            "~~~~~~~~~~",
            "~>12345FN~",
            "~~~~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": 3
          }
        }
      ],
      "requirements": {
        "types": [
          "while",
          "if",
          "logic"
        ],
        "maxBlocks": 7
      },
      "version": 1,
      "check": {
        "prompt": "Warum bleibt das vierte Jungtier am Weg sitzen?",
        "answer": "Weil auf dem Rücken schon drei Jungtiere Platz belegen.",
        "distractors": [
          "Weil Nutrotto am Ziel keine Jungtiere mehr aufnehmen darf.",
          "Weil der Sensor „hier ist Jungtier?“ beim vierten Jungtier falsch meldet."
        ],
        "explanation": "Der Rücken fasst höchstens 3 Jungtiere. Die Bedingung „Jungtiere auf dem Rücken < 3“ verhindert das Aufnehmen des vierten.",
        "misconception": "Es wird nur geprüft, ob ein Jungtier da ist; der begrenzte Rückenplatz wird vergessen."
      }
    }
  },
  {
    "kapitel": 7,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "baue-zaehlen",
      "title": "Wie oft durch den Bau?",
      "description": "Sammle alle Karotten und gehe zur Fahne. Nutrotto startet oben links und schaut nach rechts. Jede Reihe endet an einem Bau, die letzte an der Fahne; es gibt 2 oder 4 Baue. Der Sensor „hier ist Bau?“ meldet erst das Ausgangsfeld. Zähle in „baue“, wie oft Nutrotto aus einem Bau herauskommt, und in „karotten“, wie viele Karotten Nutrotto sammelt. Gib zuerst „baue“ und danach „karotten“ aus.",
      "concept": "Zwei Zähler laufen gleichzeitig: einer für die Baue, einer für die Karotten.",
      "difficulty": 3,
      "blocks": [
        "move",
        "collect",
        "senseHere",
        "burrowHere",
        "if",
        "while",
        "set",
        "change",
        "write",
        "senseAhead"
      ],
      "solution": "baue = 0\nkarotten = 0\nwhile not (am_ziel()):\n    if karotte_vorne():\n        sammeln()\n        karotten += 1\n    vorwaerts()\n    if bau_hier():\n        baue += 1\nausgeben(baue)\nausgeben(karotten)",
      "tips": [
        "Wann steht Nutrotto auf einem Feld, das „hier ist Bau?“ meldet: am Eingang oder am Ausgang?",
        "Führe zwei getrennte Zähler: einen für die Baue, einen für die Karotten. Beide starten bei 0.",
        "Setze vor der Wiederholung „baue“ und „karotten“ auf 0."
      ],
      "runden": [
        {
          "name": "Drei Reihen",
          "karte": [
            "~~~~~~~",
            "~>kkkA~",
            "~~~~~~~",
            "~AkkkB~",
            "~~~~~~~",
            "~BkkkF~",
            "~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 5,
              "z": 5
            },
            "collected": "all",
            "output": [
              2,
              9
            ]
          },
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
        },
        {
          "name": "Fünf Reihen",
          "karte": [
            "~~~~~~~",
            "~>kkkA~",
            "~~~~~~~",
            "~AkkkB~",
            "~~~~~~~",
            "~BkkkC~",
            "~~~~~~~",
            "~CkkkD~",
            "~~~~~~~",
            "~DkkkF~",
            "~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 5,
              "z": 9
            },
            "collected": "all",
            "output": [
              4,
              15
            ]
          },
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
                "O"
              ]
            },
            {
              "id": "D",
              "oeffnungen": [
                "W",
                "O"
              ]
            }
          ]
        },
        {
          "name": "Reihen verschiedener Länge",
          "karte": [
            "~~~~~~~~",
            "~>kkkkA~",
            "~~~~~~~~",
            "~AkB~~~~",
            "~~~~~~~~",
            "~Bkk.F~~",
            "~~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 5,
              "z": 5
            },
            "collected": "all",
            "output": [
              2,
              7
            ]
          },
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
        "types": [
          "while",
          "if",
          "change",
          "write"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum zählt „baue“ erst am Ausgang des Baus?",
        "answer": "Weil Nutrotto nach dem Schritt durch den Bau auf dem Ausgangsfeld steht und „hier ist Bau?“ dort meldet.",
        "distractors": [
          "Weil der Eingang des Baus nur mit der Riegelrübe geöffnet wird.",
          "Weil Nutrotto vor dem Bau eine Karotte sammelt."
        ],
        "explanation": "Der Sensor „hier ist Bau?“ meldet das Baufeld. Nach dem Schritt in den Bau steht Nutrotto aber schon am Ausgang; deshalb wird der Zähler dort erhöht.",
        "misconception": "Der Bau wird am Eingang gezählt; der Schritt durch den Bau endet aber erst am Ausgang."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 7,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "jungtier-ringlauf",
      "title": "Der Rundweg",
      "description": "Bringe alle Jungtiere ins Nest und bleibe dort stehen. Nutrotto startet auf dem Rundweg; Start und Form sind jedes Mal anders. An jeder Ecke geht es nach rechts weiter. Auf den Rücken passen 3 Jungtiere. Zu Beginn steht in „gesamt“, wie viele Jungtiere es gibt (3 bis 7). „abgelegt“ zählt die Jungtiere im Nest: Beim Ablegen kommt die Zahl der Jungtiere auf dem Rücken dazu, nicht nur 1.",
      "concept": "Die Variable „abgelegt“ merkt sich den Fortschritt über mehrere Umrundungen; der Rückenplatz begrenzt jede Fahrt.",
      "difficulty": 4,
      "blocks": [
        "move",
        "right",
        "collect",
        "putDown",
        "senseAhead",
        "senseHere",
        "backCount",
        "babyHere",
        "nestHere",
        "if",
        "while",
        "set",
        "change",
        "logic"
      ],
      "solution": "abgelegt = 0\nwhile abgelegt < gesamt:\n    if not weg_frei_vorne():\n        rechts()\n    vorwaerts()\n    if jungtier_hier() and ruecken_anzahl() < 3:\n        sammeln()\n    if nest_hier() and ruecken_anzahl() > 0:\n        abgelegt += ruecken_anzahl()\n        ablegen()",
      "tips": [
        "Woran merkt dein Programm, dass alle Jungtiere im Nest sind?",
        "Zähle die abgelegten Jungtiere in „abgelegt“ und vergleiche mit „gesamt“. Lege nur ab, wenn Jungtiere auf dem Rücken sitzen.",
        "Setze vor der Wiederholung „abgelegt“ auf 0."
      ],
      "runden": [
        {
          "name": "Rechteck 6×4, sechs Jungtiere",
          "karte": [
            "~~~~~~~~",
            "~>123..~",
            "~.~~~~.~",
            "~.~~~~N~",
            "~.654..~",
            "~~~~~~~~"
          ],
          "startwerte": {
            "gesamt": 6
          },
          "erwartet": {
            "position": {
              "x": 6,
              "z": 3
            },
            "babiesInNest": "all"
          }
        },
        {
          "name": "Rechteck 7×4, Nest oben, fünf Jungtiere",
          "karte": [
            "~~~~~~~~~",
            "~>.12.N.~",
            "~.~~~~~.~",
            "~.~~~~~.~",
            "~..5.43.~",
            "~~~~~~~~~"
          ],
          "startwerte": {
            "gesamt": 5
          },
          "erwartet": {
            "position": {
              "x": 6,
              "z": 1
            },
            "babiesInNest": "all"
          }
        },
        {
          "name": "Quadrat 5×5, Nest gleich nach dem Start, vier Jungtiere",
          "karte": [
            "~~~~~~~",
            "~..1.2~",
            "~N~~~.~",
            "~^~~~3~",
            "~.~~~.~",
            "~...4.~",
            "~~~~~~~"
          ],
          "startwerte": {
            "gesamt": 4
          },
          "erwartet": {
            "position": {
              "x": 1,
              "z": 2
            },
            "babiesInNest": "all"
          }
        },
        {
          "name": "Rechteck 6×3, drei Jungtiere",
          "karte": [
            "~~~~~~~~",
            "~>.123.~",
            "~.~~~~N~",
            "~......~",
            "~~~~~~~~"
          ],
          "startwerte": {
            "gesamt": 3
          },
          "erwartet": {
            "position": {
              "x": 6,
              "z": 2
            },
            "babiesInNest": "all"
          }
        },
        {
          "name": "Rechteck 8×4, sieben Jungtiere",
          "karte": [
            "~~~~~~~~~~",
            "~>.12345.~",
            "~.~~~~~~N~",
            "~7~~~~~~.~",
            "~...6....~",
            "~~~~~~~~~~"
          ],
          "startwerte": {
            "gesamt": 7
          },
          "erwartet": {
            "position": {
              "x": 8,
              "z": 2
            },
            "babiesInNest": "all"
          }
        }
      ],
      "requirements": {
        "types": [
          "while",
          "if",
          "set"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum reicht eine feste Zahl von Umrundungen für den Rundweg nicht?",
        "answer": "Weil die Zahl der Jungtiere und die Lage des Nests jedes Mal anders sind.",
        "distractors": [
          "Weil das Nest nach jeder Umrundung woanders steht.",
          "Weil das Nest nur einmal pro Programm geöffnet werden darf."
        ],
        "explanation": "Der Rundweg und die Zahl der Jungtiere wechseln. Das Programm muss den Fortschritt in „abgelegt“ zählen und erst aufhören, wenn alle im Nest sind.",
        "misconception": "Es wird eine feste Zahl von Umrundungen gelaufen, statt den Fortschritt im Nest zu zählen."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 7,
    "knobel": true,
    "doc": {
      "format": 1,
      "id": "zwei-bedingungen",
      "title": "Nur solange Bedarf besteht",
      "description": "Gehe bis zur Fahne; Nutrotto startet links und schaut nach rechts. Am Weg liegen drei Karotten. Sammle nur dann eine Karotte, wenn vor Nutrotto eine liegt und „anzahl“ noch kleiner als „bedarf“ ist. Zu Beginn steht in „bedarf“ eine Zahl von 0 bis 8. Gib am Ende „rest“ aus: „bedarf“ minus „anzahl“; reicht die Zahl der Karotten am Weg nicht, ist „rest“ größer als 0.",
      "concept": "Sensor und Zahl werden mit „und“ verknüpft: Es wird nur gesammelt, solange Bedarf besteht.",
      "difficulty": 2,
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
        "senseAhead"
      ],
      "starter": "anzahl = 0",
      "solution": "anzahl = 0\nwhile not (am_ziel()):\n    if (karotte_vorne() and (anzahl < bedarf)):\n        anzahl += 1\n        sammeln()\n    vorwaerts()\nrest = (bedarf - anzahl)\nausgeben(rest)",
      "tips": [
        "Was ist, wenn „bedarf“ 0 ist und trotzdem eine Karotte vor Nutrotto liegt?",
        "Prüfe zwei Dinge gemeinsam: Liegt vorne eine Karotte, und ist „anzahl“ kleiner als „bedarf“?",
        "Setze „anzahl“ vor der Wiederholung auf 0."
      ],
      "check": {
        "prompt": "Warum sammelt Nutrotto bei „bedarf“ 0 keine Karotte?",
        "answer": "Weil „anzahl“ mit 0 nicht kleiner als „bedarf“ 0 ist.",
        "distractors": [
          "Weil bei „bedarf“ 0 keine Karotte auf dem Weg liegt.",
          "Weil die Fahne vor der ersten Karotte erreicht wird."
        ],
        "explanation": "Die Bedingung verbindet „Karotte vorne?“ mit „anzahl < bedarf“. Bei „bedarf“ 0 ist die zweite Bedingung von Anfang an falsch.",
        "misconception": "Es wird nur geprüft, ob eine Karotte da ist; der Bedarf bleibt unberücksichtigt."
      },
      "requirements": {
        "types": [
          "if",
          "while",
          "change",
          "write"
        ],
        "authoredCases": true
      },
      "optimaleSchritte": 5,
      "welt": "garten",
      "runden": [
        {
          "name": "Bedarf 0, drei Karotten am Weg",
          "karte": [
            "~~~~~~~~",
            "~>k.k.f~",
            "~~~~~~~~"
          ],
          "startwerte": {
            "bedarf": 0
          },
          "erwartet": {
            "position": {
              "x": 6,
              "z": 1
            },
            "collected": 0,
            "variables": {
              "bedarf": 0,
              "anzahl": 0,
              "rest": 0
            },
            "output": [
              0
            ]
          }
        },
        {
          "name": "Bedarf 2, drei Karotten am Weg",
          "karte": [
            "~~~~~~~~",
            "~>k.k.f~",
            "~~~~~~~~"
          ],
          "startwerte": {
            "bedarf": 2
          },
          "erwartet": {
            "position": {
              "x": 6,
              "z": 1
            },
            "collected": 2,
            "variables": {
              "bedarf": 2,
              "anzahl": 2,
              "rest": 0
            },
            "output": [
              0
            ]
          }
        },
        {
          "name": "Bedarf 3, drei Karotten am Weg",
          "karte": [
            "~~~~~~~~",
            "~>k.k.f~",
            "~~~~~~~~"
          ],
          "startwerte": {
            "bedarf": 3
          },
          "erwartet": {
            "position": {
              "x": 6,
              "z": 1
            },
            "collected": 3,
            "variables": {
              "bedarf": 3,
              "anzahl": 3,
              "rest": 0
            },
            "output": [
              0
            ]
          }
        },
        {
          "name": "Bedarf 8, drei Karotten am Weg",
          "karte": [
            "~~~~~~~~",
            "~>k.k.f~",
            "~~~~~~~~"
          ],
          "startwerte": {
            "bedarf": 8
          },
          "erwartet": {
            "position": {
              "x": 6,
              "z": 1
            },
            "collected": 3,
            "variables": {
              "bedarf": 8,
              "anzahl": 3,
              "rest": 5
            },
            "output": [
              5
            ]
          }
        }
      ],
      "zufall": {
        "generator": "runden.auswahl"
      },
      "version": 1,
      "rolle": "herausforderung"
    }
  },
  {
    "kapitel": 7,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "schrittbudget",
      "title": "Nicht weiter als erlaubt",
      "description": "Gehe von links nach rechts, bis vor Nutrotto ein Wasserfeld liegt oder das Budget verbraucht ist – je nachdem, was zuerst eintritt. Zu Beginn steht in „budget“ eine Zahl von 3 bis 5; der Weg ist 2, 4 oder 6 Felder lang. Zähle in „schritte“, wie oft Nutrotto vorwärtsgeht. Eine Fahne gibt es nicht; am Ende steht Nutrotto vor dem Wasserfeld oder hat das Budget genau aufgebraucht.",
      "concept": "Zwei Bedingungen in einer Wiederholung: Der Weg und das Budget müssen beide noch frei sein.",
      "difficulty": 3,
      "blocks": [
        "move",
        "senseAhead",
        "while",
        "set",
        "change",
        "logic"
      ],
      "solution": "schritte = 0\nwhile (weg_frei_vorne() and (schritte < budget)):\n    vorwaerts()\n    schritte += 1",
      "tips": [
        "Was stoppt Nutrotto zuerst: das Wasserfeld oder das aufgebrauchte Budget?",
        "Beide Bedingungen gehören mit „und“ in den „solange“-Block: Der Weg muss frei sein, und es muss noch Budget übrig sein.",
        "Setze „schritte“ vor der Wiederholung auf 0."
      ],
      "runden": [
        {
          "name": "2 Felder, Budget 5",
          "karte": [
            "~~~~~",
            "~>..~",
            "~~~~~"
          ],
          "startwerte": {
            "budget": 5
          },
          "erwartet": {
            "position": {
              "x": 3,
              "z": 1
            },
            "collected": 0,
            "variables": {
              "budget": 5,
              "schritte": 2
            }
          }
        },
        {
          "name": "4 Felder, Budget 4",
          "karte": [
            "~~~~~~~",
            "~>....~",
            "~~~~~~~"
          ],
          "startwerte": {
            "budget": 4
          },
          "erwartet": {
            "position": {
              "x": 5,
              "z": 1
            },
            "collected": 0,
            "variables": {
              "budget": 4,
              "schritte": 4
            }
          }
        },
        {
          "name": "6 Felder, Budget 3",
          "karte": [
            "~~~~~~~~~",
            "~>......~",
            "~~~~~~~~~"
          ],
          "startwerte": {
            "budget": 3
          },
          "erwartet": {
            "position": {
              "x": 4,
              "z": 1
            },
            "collected": 0,
            "variables": {
              "budget": 3,
              "schritte": 3
            }
          }
        }
      ],
      "rolle": "transfer",
      "requirements": {
        "types": [
          "while",
          "change"
        ],
        "authoredCases": true
      },
      "starter": "schritte = 0",
      "version": 1,
      "check": {
        "prompt": "Warum geht Nutrotto bei Budget 3 auf einem 6-Felder-Weg nur drei Felder?",
        "answer": "Weil das Budget nach drei Feldern aufgebraucht ist.",
        "distractors": [
          "Weil nach drei Feldern das Wasserfeld beginnt.",
          "Weil die Fahne nach drei Feldern erreicht ist."
        ],
        "explanation": "Die Wiederholung prüft beide Bedingungen. Bei Budget 3 endet sie nach drei Feldern, auch wenn der Weg noch weitergeht.",
        "misconception": "Nur eine der beiden Bedingungen wird geprüft; das Budget oder das Wasserfeld wird ignoriert."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 7,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "ringlauf-unbekannt",
      "title": "Der Rundweg: Einbuchtungen",
      "description": "Bringe alle Jungtiere ins Nest und bleibe dort stehen. Der Rundweg hat Ecken nach links und rechts; die Form wechselt. Eine Einbuchtung ist eine Ecke, an der es nach links weitergeht. Auf den Rücken passen 3 Jungtiere. In „gesamt“ steht die Zahl der Jungtiere (4 bis 6). „abgelegt“ zählt die Jungtiere im Nest und wächst beim Ablegen um die Zahl auf dem Rücken. Ein Programm löst alle vier Formen.",
      "concept": "An jeder Ecke entscheidet der Sensor „Weg vorne frei“, ob Nutrotto rechts abbiegt oder sich umdreht.",
      "difficulty": 5,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "putDown",
        "senseAhead",
        "senseHere",
        "backCount",
        "babyHere",
        "nestHere",
        "if",
        "while",
        "set",
        "change",
        "logic"
      ],
      "solution": "abgelegt = 0\nwhile abgelegt < gesamt:\n    if not weg_frei_vorne():\n        rechts()\n        if not weg_frei_vorne():\n            links()\n            links()\n    vorwaerts()\n    if jungtier_hier() and ruecken_anzahl() < 3:\n        sammeln()\n    if nest_hier() and ruecken_anzahl() > 0:\n        abgelegt += ruecken_anzahl()\n        ablegen()",
      "tips": [
        "Was ist an einer Einbuchtung anders als an einer normalen Ecke?",
        "An einer Ecke kann der Weg rechts oder links weitergehen. Prüfe beide Richtungen, bevor du gehst.",
        "Setze vor der Wiederholung „abgelegt“ auf 0."
      ],
      "runden": [
        {
          "name": "L-Form mit Einbuchtung, fünf Jungtiere",
          "karte": [
            "~~~~~~~~~~",
            "~.....>..~",
            "~.~~~~~~1~",
            "~5~~.3.2.~",
            "~.~~4~~~~~",
            "~.~~.~~~~~",
            "~..N.~~~~~",
            "~~~~~~~~~~"
          ],
          "startwerte": {
            "gesamt": 5
          },
          "erwartet": {
            "position": {
              "x": 3,
              "z": 6
            },
            "babiesInNest": "all"
          }
        },
        {
          "name": "Hufeisen, gegen den Uhrzeigersinn, sechs Jungtiere",
          "karte": [
            "~~~~~~~~~~~",
            "~.<..1.2..~",
            "~6~~~~~~~.~",
            "~.~.3..N..~",
            "~5~.~~~~~~~",
            "~.4.~~~~~~~",
            "~~~~~~~~~~~"
          ],
          "startwerte": {
            "gesamt": 6
          },
          "erwartet": {
            "position": {
              "x": 7,
              "z": 3
            },
            "babiesInNest": "all"
          }
        },
        {
          "name": "Treppenform, sechs Jungtiere",
          "karte": [
            "~~~~~~~~~~",
            "~>....~~~~",
            "~.~~~1~~~~",
            "~.~~~.~~~~",
            "~.~~~..2N~",
            "~.~~~~~~.~",
            "~6...~~~.~",
            "~~~~5~~~3~",
            "~~~~.~~~.~",
            "~~~~..4..~",
            "~~~~~~~~~~"
          ],
          "startwerte": {
            "gesamt": 6
          },
          "erwartet": {
            "position": {
              "x": 8,
              "z": 4
            },
            "babiesInNest": "all"
          }
        },
        {
          "name": "T-Form, vier Jungtiere",
          "karte": [
            "~~~~~~~~~~~",
            "~.1..>..2.~",
            "~.~~~~~~~.~",
            "~....~..3.~",
            "~~~~4~.~~~~",
            "~~~~.~.~~~~",
            "~~~~..N~~~~",
            "~~~~~~~~~~~"
          ],
          "startwerte": {
            "gesamt": 4
          },
          "erwartet": {
            "position": {
              "x": 6,
              "z": 6
            },
            "babiesInNest": "all"
          }
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "types": [
          "while",
          "if",
          "set"
        ],
        "authoredCases": true,
        "maxBlocks": 15
      },
      "version": 1,
      "check": {
        "prompt": "Warum scheitert das Programm aus dem einfachen Rundweg an einer Einbuchtung?",
        "answer": "Weil nach der Rechtsdrehung auch dort kein Weg frei ist.",
        "distractors": [
          "Weil das Nest in der Einbuchtung nicht erkannt wird.",
          "Weil der Sensor „Weg vorne frei“ die linke Öffnung nicht erkennt."
        ],
        "explanation": "Im einfachen Ringlauf reicht an jeder Ecke eine Rechtsdrehung. In der Einbuchtung ist auch danach der Weg versperrt; erst eine zweite Prüfung findet die linke Öffnung.",
        "misconception": "Es wird an jeder Ecke blind nach rechts gedreht; die zweite Öffnung wird nicht geprüft."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 8,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "mitlaufender-zaehler",
      "title": "Die Nummer des Durchlaufs",
      "description": "Gehe bis zur Fahne; Nutrotto startet links und schaut nach rechts. Zu Beginn steht in „n“, wie viele Felder der Weg lang ist (3, 4 oder 6). Ein Durchlauf führt die Blöcke im „für“-Block einmal aus; die Zählvariable ist ein Platz mit Namen für die Nummer des Durchlaufs. Gib vor jedem Feld 0, 1, … bis n − 1 aus: Die Zählvariable beginnt bei 0, die Grenze „bis vor n“ zählt nicht mit.",
      "concept": "Der „für“-Block zählt selbst: Die Zählvariable hat in jedem Durchlauf den nächsten Wert.",
      "difficulty": 2,
      "blocks": [
        "move",
        "set",
        "write",
        "for"
      ],
      "solution": "for i in range(0, n):\n    ausgeben(i)\n    vorwaerts()",
      "tips": [
        "Welche Zahl steht im ersten Durchlauf in der Zählvariable?",
        "Die Zählvariable beginnt bei 0 und wird vor jedem Durchlauf um 1 größer. Die Ausgabe soll genau diesen Wert zeigen.",
        "Setze den Wert nach „von“ im „für“-Block auf 0."
      ],
      "runden": [
        {
          "name": "4 Durchläufe",
          "karte": [
            "~~~~~~~",
            "~>...F~",
            "~~~~~~~"
          ],
          "startwerte": {
            "n": 4
          },
          "erwartet": {
            "position": {
              "x": 5,
              "z": 1
            },
            "collected": "all",
            "output": [
              0,
              1,
              2,
              3
            ]
          }
        },
        {
          "name": "6 Durchläufe",
          "karte": [
            "~~~~~~~~~",
            "~>.....F~",
            "~~~~~~~~~"
          ],
          "startwerte": {
            "n": 6
          },
          "erwartet": {
            "position": {
              "x": 7,
              "z": 1
            },
            "collected": "all",
            "output": [
              0,
              1,
              2,
              3,
              4,
              5
            ]
          }
        },
        {
          "name": "3 Durchläufe",
          "karte": [
            "~~~~~~",
            "~>..F~",
            "~~~~~~"
          ],
          "startwerte": {
            "n": 3
          },
          "erwartet": {
            "position": {
              "x": 4,
              "z": 1
            },
            "collected": "all",
            "output": [
              0,
              1,
              2
            ]
          }
        }
      ],
      "requirements": {
        "types": [
          "for",
          "write"
        ],
        "authoredCases": true
      },
      "starter": "for i in range(0, n):\n    pass",
      "version": 1,
      "check": {
        "prompt": "Warum ist die letzte ausgegebene Zahl bei n = 4 die 3?",
        "answer": "Weil die Grenze „bis vor n“ selbst nicht mehr mitzählt.",
        "distractors": [
          "Weil die Zählvariable erst im letzten Durchlauf auf 4 springt.",
          "Weil vor der Fahne nur drei Felder liegen."
        ],
        "explanation": "Der „für“-Block zählt 0, 1, 2, 3; die Grenze 4 ist ausgeschlossen. Deshalb erscheint die 4 nicht in der Ausgabe.",
        "misconception": "Die Grenze „bis vor n“ wird als letzter Wert mitgezählt; dadurch entstehen n + 1 Ausgaben."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 8,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "jungtiere-mit-nummern",
      "title": "Die Jungtiere bekommen Nummern",
      "description": "Bringe alle Jungtiere ins Nest am Ende des Wegs. Nutrotto startet links und schaut nach rechts. Zu Beginn steht in „n“, wie viele Jungtiere am Weg sitzen (2 oder 3). Gib vor jedem Sammeln die Nummer des Jungtiers aus: 1, 2, … bis n. Nutze den „für“-Block und beginne die Zählvariable bei 1.",
      "concept": "Die Zählvariable liefert die Nummer: Sie beginnt bei 1 und läuft bis n.",
      "difficulty": 2,
      "blocks": [
        "move",
        "collect",
        "putDown",
        "set",
        "math",
        "write",
        "for"
      ],
      "solution": "for i in range(1, n + 1):\n    ausgeben(i)\n    vorwaerts()\n    sammeln()\nvorwaerts()\nablegen()",
      "tips": [
        "Welche Nummer hat das erste Jungtier, das Nutrotto trifft?",
        "Die Zählvariable startet bei 1. Bis zu welchem Wert muss sie laufen, damit auch das letzte Jungtier noch eine Nummer bekommt?",
        "Setze den Wert nach „von“ im „für“-Block auf 1."
      ],
      "runden": [
        {
          "name": "Zwei Jungtiere",
          "karte": [
            "~~~~~~",
            "~>12N~",
            "~~~~~~"
          ],
          "startwerte": {
            "n": 2
          },
          "erwartet": {
            "position": false,
            "babiesInNest": "all",
            "output": [
              1,
              2
            ]
          }
        },
        {
          "name": "Drei Jungtiere",
          "karte": [
            "~~~~~~~",
            "~>123N~",
            "~~~~~~~"
          ],
          "startwerte": {
            "n": 3
          },
          "erwartet": {
            "position": false,
            "babiesInNest": "all",
            "output": [
              1,
              2,
              3
            ]
          }
        }
      ],
      "requirements": {
        "types": [
          "for",
          "write"
        ],
        "authoredCases": true,
        "maxBlocks": 7
      },
      "version": 1,
      "check": {
        "prompt": "Warum bleibt bei der Grenze „bis vor n“ das letzte Jungtier ohne Nummer?",
        "answer": "Weil dann nur die Nummern 1 bis n − 1 ausgegeben werden.",
        "distractors": [
          "Weil das letzte Jungtier erst im Nest gezählt wird.",
          "Weil die Zählvariable bei 0 beginnt und die 1 fehlt."
        ],
        "explanation": "Die Grenze „bis vor n“ schließt n aus. Mit dem Start bei 1 fehlt dann die letzte Nummer; die Grenze muss n + 1 sein.",
        "misconception": "Die obere Grenze wird als n statt n + 1 gesetzt; dadurch bleibt das letzte Jungtier sitzen."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 8,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "countdown-am-steg",
      "title": "Countdown bis zur Fahne",
      "description": "Gehe bis zur Fahne. Nutrotto startet links und schaut nach rechts. Zu Beginn steht in „n“, wie viele Felder Nutrotto bis zur Fahne geht (3 oder 5). Gib vor jedem Feld eine Zahl aus: zuerst n, dann n − 1, zuletzt 1. Nutze den „für“-Block und trage bei „in Schritten von“ die Zahl −1 ein; die Zählvariable beginnt bei n, die Grenze 0 zählt nicht mit.",
      "concept": "Rückwärts zählen: Der „für“-Block läuft von n bis vor 0 in Schritten von −1.",
      "difficulty": 2,
      "blocks": [
        "move",
        "set",
        "write",
        "for"
      ],
      "solution": "for i in range(n, 0, -1):\n    ausgeben(i)\n    vorwaerts()",
      "tips": [
        "Welche Zahl soll vor dem ersten Feld erscheinen?",
        "Lass die Zählvariable bei n beginnen und mit −1 kleiner werden. Die 0 selbst gehört nicht mehr zur Ausgabe.",
        "Trage im „für“-Block bei „in Schritten von“ die Zahl −1 ein."
      ],
      "runden": [
        {
          "name": "Drei Felder",
          "karte": [
            "~~~~~~",
            "~>..F~",
            "~~~~~~"
          ],
          "startwerte": {
            "n": 3
          },
          "erwartet": {
            "position": {
              "x": 4,
              "z": 1
            },
            "output": [
              3,
              2,
              1
            ]
          }
        },
        {
          "name": "Fünf Felder",
          "karte": [
            "~~~~~~~~",
            "~>....F~",
            "~~~~~~~~"
          ],
          "startwerte": {
            "n": 5
          },
          "erwartet": {
            "position": {
              "x": 6,
              "z": 1
            },
            "output": [
              5,
              4,
              3,
              2,
              1
            ]
          }
        }
      ],
      "requirements": {
        "types": [
          "for",
          "write"
        ],
        "authoredCases": true,
        "maxBlocks": 4
      },
      "version": 1,
      "check": {
        "prompt": "Warum erscheint die 0 nicht in der Ausgabe?",
        "answer": "Weil die Grenze 0 im „für“-Block nicht mitgezählt wird.",
        "distractors": [
          "Weil die Zählvariable bei 1 beginnen muss.",
          "Weil Nutrotto nach der 1 auf der Fahne steht."
        ],
        "explanation": "Der „für“-Block läuft von n bis vor 0. Die 0 ist die ausgeschlossene Grenze; die letzte ausgegebene Zahl ist 1.",
        "misconception": "Die 0 wird als letzter Wert mitgezählt; dadurch entsteht eine Ausgabe zu viel."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 8,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "jede-zweite-karotte",
      "title": "Jede zweite Karotte",
      "description": "Gehe zur Fahne und sammle nur die Karotten mit geraden Nummern: die 2., 4., 6. …, von Nutrotto aus gezählt. Zu Beginn steht in „n“, wie viele Karotten am Weg liegen (6 oder 7). Die anderen Karotten zählen nicht. Zum Beispiel bleibt bei 6 ÷ 2 kein Rest.",
      "concept": "Die Zählvariable entscheidet mit: Nur bei geraden Nummern wird gesammelt.",
      "difficulty": 3,
      "blocks": [
        "move",
        "collect",
        "if",
        "set",
        "math",
        "logic",
        "for"
      ],
      "solution": "for i in range(1, (n + 1)):\n    if ((i % 2) == 0):\n        sammeln()\n    vorwaerts()\nvorwaerts()",
      "tips": [
        "Welche Nummern haben die Karotten, die Nutrotto sammeln soll?",
        "Teile die Nummer durch 2 und prüfe den Rest: Bei geraden Nummern bleibt 0 übrig.",
        "Beginne die Zählvariable des „für“-Blocks bei 1."
      ],
      "runden": [
        {
          "name": "Sechs Karotten",
          "karte": [
            "~~~~~~~~~~",
            "~>kkkkkkF~",
            "~~~~~~~~~~"
          ],
          "startwerte": {
            "n": 6
          },
          "erwartet": {
            "position": {
              "x": 8,
              "z": 1
            },
            "collected": 3,
            "collectedPoints": [
              {
                "x": 3,
                "z": 1
              },
              {
                "x": 5,
                "z": 1
              },
              {
                "x": 7,
                "z": 1
              }
            ]
          }
        },
        {
          "name": "Sieben Karotten",
          "karte": [
            "~~~~~~~~~~~",
            "~>kkkkkkkF~",
            "~~~~~~~~~~~"
          ],
          "startwerte": {
            "n": 7
          },
          "erwartet": {
            "position": {
              "x": 9,
              "z": 1
            },
            "collected": 3,
            "collectedPoints": [
              {
                "x": 3,
                "z": 1
              },
              {
                "x": 5,
                "z": 1
              },
              {
                "x": 7,
                "z": 1
              }
            ]
          }
        }
      ],
      "requirements": {
        "types": [
          "for",
          "if",
          "math"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum wird die Karotte mit Nummer 3 nicht gesammelt?",
        "answer": "Weil der Rest von 3 ÷ 2 gleich 1 ist, nicht 0.",
        "distractors": [
          "Weil die Karotte mit Nummer 3 hinter der Fahne liegt.",
          "Weil der „für“-Block nur bis 2 zählt."
        ],
        "explanation": "Gerade Nummern haben bei ÷ 2 den Rest 0. Die 3 ist ungerade; deshalb wird ihre Karotte nicht gesammelt.",
        "misconception": "Gerade und ungerade Nummern werden verwechselt; es wird bei Rest 1 statt bei Rest 0 gesammelt."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 8,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "erst-oben-dann-unten",
      "title": "Die Terrasse",
      "description": "Sammle alle Karotten und gehe zur Fahne. Nutrotto startet oben links auf der Terrasse und schaut nach rechts. Oben liegen n Karotten, unten n + 1. Zwischen den Ebenen liegt eine Kante: Mit „vorwärts“ hüpft Nutrotto eine Stufe hinunter; hinauf kommt Nutrotto nicht mehr. Die Fahne steht unten links; höchstens 14 Blöcke.",
      "concept": "Erst oben ernten, dann hinunterhüpfen; die Einbahn zwingt zur richtigen Reihenfolge.",
      "difficulty": 3,
      "blocks": [
        "move",
        "right",
        "collect",
        "set",
        "for"
      ],
      "solution": "for i in range(0, n):\n    sammeln()\n    vorwaerts()\nvorwaerts()\nrechts()\nsammeln()\nvorwaerts()\nrechts()\nfor i in range(0, n):\n    sammeln()\n    vorwaerts()\nvorwaerts()",
      "tips": [
        "Warum darf Nutrotto nicht sofort zur Fahne hüpfen?",
        "Ernte zuerst die ganze obere Reihe. Erst an der Kante geht es hinunter; dort liegt noch eine Karotte mehr als oben.",
        "Beginne oben mit einer Zählschleife über „n“ Karotten."
      ],
      "runden": [
        {
          "name": "3 Karotten oben",
          "karte": [
            "~~~~~~~~",
            "~>kkk.~~",
            "~Fkkkk~~",
            "~~~~~~~~"
          ],
          "startwerte": {
            "n": 3
          },
          "erwartet": {
            "position": {
              "x": 1,
              "z": 2
            },
            "collected": "all"
          },
          "hoehen": [
            "00000000",
            "01111100",
            "00000000",
            "00000000"
          ]
        },
        {
          "name": "5 Karotten oben",
          "karte": [
            "~~~~~~~~~~",
            "~>kkkkk.~~",
            "~Fkkkkkk~~",
            "~~~~~~~~~~"
          ],
          "startwerte": {
            "n": 5
          },
          "erwartet": {
            "position": {
              "x": 1,
              "z": 2
            },
            "collected": "all"
          },
          "hoehen": [
            "0000000000",
            "0111111100",
            "0000000000",
            "0000000000"
          ]
        }
      ],
      "requirements": {
        "types": [
          "for"
        ],
        "maxBlocks": 14,
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum muss Nutrotto zuerst die obere Terrasse ernten?",
        "answer": "Weil Nutrotto nach dem Hinunterhüpfen nicht wieder hinaufkommt.",
        "distractors": [
          "Weil die Fahne oben auf der Terrasse steht.",
          "Weil unten mehr Karotten als oben liegen."
        ],
        "explanation": "Die Kante ist eine Einbahn nach unten. Wer zu früh hüpft, lässt die oberen Karotten liegen und kann nicht zurück.",
        "misconception": "Es wird der kürzeste Weg zur Fahne genommen; die obere Reihe bleibt ungeerntet."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 8,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "kante-und-wand",
      "title": "Kante und Wand",
      "description": "Sammle alle Karotten auf der Terrasse und gehe bis an die Wand; Nutrotto startet in der Mitte und schaut nach rechts. Der Block „vorne ist Kante?“ meldet, dass vor Nutrotto eine Stufe tiefer liegt; „vorne ist Wand?“ meldet, dass vor Nutrotto eine Stufe höher liegt. „Weg vorne frei“ ist an der Kante auch wahr. Die Terrasse ist 6 bis 10 Felder lang. Es gibt keine Fahne.",
      "concept": "Kante und Wand sind zwei verschiedene Sensoren; „Weg vorne frei“ reicht hier nicht.",
      "difficulty": 3,
      "blocks": [
        "move",
        "left",
        "collect",
        "senseAhead",
        "edge",
        "wall",
        "if",
        "while"
      ],
      "solution": "while not (kante_vorne()):\n    if karotte_vorne():\n        sammeln()\n    vorwaerts()\nlinks()\nlinks()\nwhile not (wand_vorne()):\n    if karotte_vorne():\n        sammeln()\n    vorwaerts()",
      "tips": [
        "Warum ist „Weg vorne frei“ an der Kante kein gutes Stoppzeichen?",
        "Prüfe am Ende der Terrasse „vorne ist Kante?“ und an der anderen Seite „vorne ist Wand?“. Dreh dich nach der Kante um.",
        "Beginne mit „solange nicht vorne ist Kante?“."
      ],
      "runden": [
        {
          "name": "Kurze Terrasse",
          "karte": [
            "~~~~~~~~~~",
            "~...>kk..~",
            "~~~~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 2,
              "z": 1
            },
            "collected": "all"
          },
          "hoehen": [
            "0000000000",
            "0211111100",
            "0000000000"
          ]
        },
        {
          "name": "Lange Terrasse",
          "karte": [
            "~~~~~~~~~~~~~~",
            "~....>.kk.k..~",
            "~~~~~~~~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 2,
              "z": 1
            },
            "collected": "all"
          },
          "hoehen": [
            "00000000000000",
            "02111111111100",
            "00000000000000"
          ]
        },
        {
          "name": "Karotte hinter dem Start",
          "karte": [
            "~~~~~~~~~~~~",
            "~..k.>..k..~",
            "~~~~~~~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 2,
              "z": 1
            },
            "collected": "all"
          },
          "hoehen": [
            "000000000000",
            "021111111100",
            "000000000000"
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
        "prompt": "Warum würde Nutrotto mit „solange Weg vorne frei“ über die Kante hüpfen?",
        "answer": "Weil „Weg vorne frei“ an der Kante ebenfalls wahr ist.",
        "distractors": [
          "Weil die Kante nur mit dem Wandsensor erkannt wird.",
          "Weil der Sensor „Weg vorne frei“ an der Kante falsch meldet."
        ],
        "explanation": "„Weg vorne frei“ fragt nur, ob Nutrotto das nächste Feld betreten kann. An der Kante kann Nutrotto hinunterhüpfen, also meldet der Sensor frei; erst „vorne ist Kante?“ stoppt Nutrotto.",
        "misconception": "„Weg vorne frei“ und „keine Kante“ werden als dieselbe Bedingung behandelt."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 8,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "rampe-nur-von-vorne",
      "title": "Die Rampe",
      "description": "Gehe zur Fahne oben. Nutrotto startet unten links und schaut nach rechts. Oben liegen n + 2 Karotten (n ist 2 oder 4); Nutrotto nimmt nur die ersten n mit und gibt ihre Nummern 1 bis n aus. Die Riegelrübe liegt ein Feld vor Nutrotto; frisst Nutrotto sie, kippt das zugehörige Steintor als Rampe um. Auf die Rampe kommt Nutrotto nur von vorne, nie von der Seite.",
      "concept": "Die Riegelrübe macht das Steintor zur Rampe; die Zählschleife nimmt genau n Karotten.",
      "difficulty": 3,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "set",
        "math",
        "write",
        "for"
      ],
      "solution": "vorwaerts()\nsammeln()\nvorwaerts()\nlinks()\nvorwaerts()\nvorwaerts()\nrechts()\nfor i in range(1, (n + 1)):\n    ausgeben(i)\n    sammeln()\n    vorwaerts()\nvorwaerts()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Wie kommt Nutrotto auf die obere Terrasse, ohne an der Wand zu scheitern?",
        "Frisse zuerst die Riegelrübe. Das Steintor kippt als Rampe; Nutrotto muss sie von unten betreten.",
        "Beginne unten mit dem Weg zur Riegelrübe und dem Sammeln."
      ],
      "runden": [
        {
          "name": "2 Karotten mitnehmen",
          "karte": [
            "~~~~~~~~~~",
            "~...kkkkF~",
            "~..R.....~",
            "~>r......~",
            "~~~~~~~~~~"
          ],
          "startwerte": {
            "n": 2
          },
          "erwartet": {
            "position": {
              "x": 8,
              "z": 1
            },
            "collected": 2,
            "collectedPoints": [
              {
                "x": 4,
                "z": 1
              },
              {
                "x": 5,
                "z": 1
              }
            ],
            "output": [
              1,
              2
            ]
          },
          "hoehen": [
            "0000000000",
            "0111111110",
            "0000000000",
            "0000000000",
            "0000000000"
          ]
        },
        {
          "name": "4 Karotten mitnehmen",
          "karte": [
            "~~~~~~~~~~~~",
            "~...kkkkkkF~",
            "~..R.......~",
            "~>r........~",
            "~~~~~~~~~~~~"
          ],
          "startwerte": {
            "n": 4
          },
          "erwartet": {
            "position": {
              "x": 10,
              "z": 1
            },
            "collected": 4,
            "collectedPoints": [
              {
                "x": 4,
                "z": 1
              },
              {
                "x": 5,
                "z": 1
              },
              {
                "x": 6,
                "z": 1
              },
              {
                "x": 7,
                "z": 1
              }
            ],
            "output": [
              1,
              2,
              3,
              4
            ]
          },
          "hoehen": [
            "000000000000",
            "011111111110",
            "000000000000",
            "000000000000",
            "000000000000"
          ]
        }
      ],
      "requirements": {
        "types": [
          "for",
          "write"
        ],
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum kommt Nutrotto nicht von der Seite auf die obere Terrasse?",
        "answer": "Weil die Terrasse dort eine Wand ist und nur die Rampe hinaufführt.",
        "distractors": [
          "Weil die Rampe nur von der Seite betreten werden darf.",
          "Weil Nutrotto auf der unteren Terrasse die Fahne verfehlt."
        ],
        "explanation": "Die Terrasse ist an der Seite eine Wand. Das Steintor kippt erst durch die Riegelrübe zur Rampe; sie ist der einzige Übergang nach oben.",
        "misconception": "Die Rampe wird von der Seite betreten; der Anlauf von unten fehlt."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 8,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "terrassen-ernte",
      "title": "Aufzug, Ernte, Rutschpartie",
      "description": "Sammle alle Karotten und erreiche die Fahne oben rechts; Nutrotto startet unten links mit Blick nach rechts. Zu Beginn steht in „n“, wie viele Karotten je Ebene liegen (4 oder 6). Gib vor jedem Sammeln die Nummer aus: 1 bis n, auf jeder Ebene neu. Unten führt ein Bau nach oben, der Ausgang öffnet sich nach rechts; am Ende rutscht Nutrotto über das Eis an der Kante zur Fahne. Höchstens 7 Blöcke.",
      "concept": "Zwei gleiche Zählschleifen in zwei Ebenen; die Nummer kommt aus der Zählvariable.",
      "difficulty": 4,
      "blocks": [
        "move",
        "collect",
        "repeat",
        "set",
        "math",
        "write",
        "for"
      ],
      "solution": "for _ in range(2):\n    for i in range(1, (n + 1)):\n        ausgeben(i)\n        sammeln()\n        vorwaerts()\n    vorwaerts()",
      "tips": [
        "Wie kommst du unten in die obere Ebene und wieder hinunter?",
        "Beide Ebenen haben dieselbe Zahl n. Zähle auf jeder Ebene von 1 bis n und nutze den Bau als Aufzug.",
        "Beginne unten mit dem „für“-Block für die Nummern."
      ],
      "runden": [
        {
          "name": "4 Karotten je Ebene",
          "karte": [
            "~~~~~~~~~",
            "~AkkkkiF~",
            "~######~~",
            "~>kkkkA~~",
            "~~~~~~~~~"
          ],
          "startwerte": {
            "n": 4
          },
          "erwartet": {
            "position": {
              "x": 7,
              "z": 1
            },
            "collected": "all",
            "output": [
              1,
              2,
              3,
              4,
              1,
              2,
              3,
              4
            ]
          },
          "hoehen": [
            "000000000",
            "011111100",
            "000000000",
            "000000000",
            "000000000"
          ],
          "baue": [
            {
              "id": "A",
              "oeffnungen": [
                "O",
                "W"
              ]
            }
          ]
        },
        {
          "name": "6 Karotten je Ebene",
          "karte": [
            "~~~~~~~~~~~",
            "~AkkkkkkiF~",
            "~########~~",
            "~>kkkkkkA~~",
            "~~~~~~~~~~~"
          ],
          "startwerte": {
            "n": 6
          },
          "erwartet": {
            "position": {
              "x": 9,
              "z": 1
            },
            "collected": "all",
            "output": [
              1,
              2,
              3,
              4,
              5,
              6,
              1,
              2,
              3,
              4,
              5,
              6
            ]
          },
          "hoehen": [
            "00000000000",
            "01111111100",
            "00000000000",
            "00000000000",
            "00000000000"
          ],
          "baue": [
            {
              "id": "A",
              "oeffnungen": [
                "O",
                "W"
              ]
            }
          ]
        }
      ],
      "requirements": {
        "types": [
          "for",
          "write"
        ],
        "nested": true,
        "maxBlocks": 7,
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum beginnt die Nummerierung oben wieder bei 1?",
        "answer": "Weil auf jeder Ebene eine neue Zählschleife von 1 bis n läuft.",
        "distractors": [
          "Weil der Bau die Zählvariable automatisch zurücksetzt.",
          "Weil oben nur eine Karotte mit Nummer 1 liegt."
        ],
        "explanation": "Die innere Zählschleife läuft auf jeder Ebene neu von 1 bis n. Deshalb erscheinen die Nummern 1 bis n zweimal.",
        "misconception": "Die Nummerierung läuft über beide Ebenen durch, statt auf jeder Ebene neu zu beginnen."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 8,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "gestuftes-feld",
      "title": "Der Stufengarten",
      "description": "Ernte die Reihen und erreiche die Fahne. Nutrotto startet oben links und schaut nach rechts. Zu Beginn steht in „n“, wie viele Reihen es gibt (3 oder 4). Die erste Reihe hat 1 Karotte, die zweite 2, und so weiter; die n-te Reihe hat n Karotten. Zwischen den Reihen liegt eine freie Zeile; die Fahne steht unten links.",
      "concept": "Die Zählvariable der äußeren Schleife ist die Länge der inneren Reihe.",
      "difficulty": 3,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "repeat",
        "set",
        "math",
        "for"
      ],
      "solution": "for i in range(1, (n + 1)):\n    for _ in range(i):\n        sammeln()\n        vorwaerts()\n    rechts()\n    vorwaerts()\n    rechts()\n    for _ in range(i):\n        vorwaerts()\n    links()\n    vorwaerts()\n    links()",
      "tips": [
        "Wie viele Karotten hat die dritte Reihe, wenn n = 3 ist?",
        "Die äußere Zählschleife läuft über die Reihen. Ihre Zählvariable sagt, wie oft die innere Schleife sammeln und vorwärtsgehen muss.",
        "Beginne mit der äußeren Zählschleife über die Reihen."
      ],
      "runden": [
        {
          "name": "3 wachsende Reihen",
          "karte": [
            "~~~~~~",
            "~>k~~~",
            "~..~~~",
            "~.kk~~",
            "~...~~",
            "~.kkk~",
            "~....~",
            "~F~~~~",
            "~~~~~~"
          ],
          "startwerte": {
            "n": 3
          }
        },
        {
          "name": "4 wachsende Reihen",
          "karte": [
            "~~~~~~~",
            "~>k~~~~",
            "~..~~~~",
            "~.kk~~~",
            "~...~~~",
            "~.kkk~~",
            "~....~~",
            "~.kkkk~",
            "~.....~",
            "~F~~~~~",
            "~~~~~~~"
          ],
          "startwerte": {
            "n": 4
          }
        }
      ],
      "rolle": "transfer",
      "requirements": {
        "types": [
          "for",
          "repeat"
        ],
        "authoredCases": true
      },
      "starter": "for i in range(1, (n + 1)):\n    pass",
      "version": 1,
      "check": {
        "prompt": "Warum hat die erste Reihe nur eine Karotte?",
        "answer": "Weil die Zählvariable der ersten Reihe den Wert 1 hat.",
        "distractors": [
          "Weil die erste Reihe als leerer Rückweg dient.",
          "Weil die Fahne direkt neben der ersten Reihe steht."
        ],
        "explanation": "Die Reihennummer ist zugleich die Anzahl der Karotten: Reihe 1 hat 1, Reihe 2 hat 2, usw.",
        "misconception": "Die Reihen beginnen bei 0 Karotten; die Zählvariable wird als Anzahl falsch gelesen."
      },
      "zufall": {
        "generator": "runden.auswahl"
      },
      "ablenker": [
        "left",
        "right"
      ]
    }
  },
  {
    "kapitel": 8,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "wachsende-spirale",
      "title": "Eine Spirale nach außen",
      "description": "Laufe alle Wegfelder der Spirale ab und erreiche die Fahne. Nutrotto startet in der Mitte und schaut nach rechts. Zu Beginn steht in „n“, wie viele Teilstücke die Spirale hat (4 oder 6). Das erste Teilstück ist 1 Feld lang; jedes folgende ist ein Feld länger. Die Fahne liegt am Ende; nutze höchstens 4 Blöcke.",
      "concept": "Die Zählvariable ist zugleich die Schrittzahl des Teilstücks; eine innere Schleife läuft i-mal.",
      "difficulty": 4,
      "blocks": [
        "move",
        "right",
        "repeat",
        "set",
        "math",
        "for"
      ],
      "solution": "for i in range(1, (n + 1)):\n    for _ in range(i):\n        vorwaerts()\n    rechts()",
      "tips": [
        "Wie lang ist das vierte Teilstück?",
        "Die Länge des Teilstücks wächst mit der Zählvariable. Eine innere Wiederholung läuft genau so oft wie die äußere Zählvariable.",
        "Beginne mit einer Zählschleife für die Teilstücke."
      ],
      "runden": [
        {
          "name": "Spirale mit 4 Teilstücken",
          "karte": [
            "~~~~~~",
            "~F~~~~",
            "~.~~~~",
            "~.~>.~",
            "~.~~.~",
            "~....~",
            "~~~~~~"
          ],
          "startwerte": {
            "n": 4
          },
          "erwartet": {
            "position": {
              "x": 1,
              "z": 1
            },
            "collected": "all",
            "visited": [
              {
                "x": 3,
                "z": 3
              },
              {
                "x": 4,
                "z": 3
              },
              {
                "x": 4,
                "z": 4
              },
              {
                "x": 4,
                "z": 5
              },
              {
                "x": 3,
                "z": 5
              },
              {
                "x": 2,
                "z": 5
              },
              {
                "x": 1,
                "z": 5
              },
              {
                "x": 1,
                "z": 4
              },
              {
                "x": 1,
                "z": 3
              },
              {
                "x": 1,
                "z": 2
              },
              {
                "x": 1,
                "z": 1
              }
            ]
          }
        },
        {
          "name": "Spirale mit 6 Teilstücken",
          "karte": [
            "~~~~~~~~",
            "~......~",
            "~.~~~~.~",
            "~.~>.~.~",
            "~.~~.~.~",
            "~....~.~",
            "~~~~~~.~",
            "~~~~~~F~",
            "~~~~~~~~"
          ],
          "startwerte": {
            "n": 6
          },
          "erwartet": {
            "position": {
              "x": 6,
              "z": 7
            },
            "collected": "all",
            "visited": [
              {
                "x": 3,
                "z": 3
              },
              {
                "x": 4,
                "z": 3
              },
              {
                "x": 4,
                "z": 4
              },
              {
                "x": 4,
                "z": 5
              },
              {
                "x": 3,
                "z": 5
              },
              {
                "x": 2,
                "z": 5
              },
              {
                "x": 1,
                "z": 5
              },
              {
                "x": 1,
                "z": 4
              },
              {
                "x": 1,
                "z": 3
              },
              {
                "x": 1,
                "z": 2
              },
              {
                "x": 1,
                "z": 1
              },
              {
                "x": 2,
                "z": 1
              },
              {
                "x": 3,
                "z": 1
              },
              {
                "x": 4,
                "z": 1
              },
              {
                "x": 5,
                "z": 1
              },
              {
                "x": 6,
                "z": 1
              },
              {
                "x": 6,
                "z": 2
              },
              {
                "x": 6,
                "z": 3
              },
              {
                "x": 6,
                "z": 4
              },
              {
                "x": 6,
                "z": 5
              },
              {
                "x": 6,
                "z": 6
              },
              {
                "x": 6,
                "z": 7
              }
            ]
          }
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "types": [
          "for",
          "repeat"
        ],
        "authoredCases": true,
        "maxBlocks": 4
      },
      "version": 1,
      "check": {
        "prompt": "Warum reicht für die Spirale eine innere Wiederholung mit der Zählvariable als Grenze?",
        "answer": "Weil das i-te Teilstück genau i Felder lang ist.",
        "distractors": [
          "Weil jede Ecke der Spirale ein eigenes Feld belegt.",
          "Weil die Fahne nach vier Teilstücken kommt."
        ],
        "explanation": "Die äußere Zählvariable i gibt die Länge des aktuellen Teilstücks an. Die innere Wiederholung geht deshalb i-mal vorwärts.",
        "misconception": "Alle Teilstücke werden gleich lang behandelt; die wachsende Länge bleibt unberücksichtigt."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 8,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "hochland",
      "title": "Das Hochland",
      "description": "Ernte alle sechs Karotten und erreiche die Fahne ganz oben. Nutrotto startet unten links und schaut nach rechts. Unten und in der Mitte liegen je zwei Karotten, oben zwei weitere. Unten versperrt ein Steintor den Weg; erst wenn Nutrotto die Riegelrübe frisst, kippt das Tor als Rampe um. Die Rampe führt in die Mitte, das Eis am rechten Rand zum Bau nach oben; höchstens 28 Blöcke.",
      "concept": "Alle Mechaniken in der richtigen Reihenfolge: Rübe, Rampe, Eis, Bau und Karotten.",
      "difficulty": 5,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "set",
        "for"
      ],
      "solution": "for i in range(0, 2):\n    sammeln()\n    vorwaerts()\nvorwaerts()\nvorwaerts()\nrechts()\nvorwaerts()\nsammeln()\nlinks()\nvorwaerts()\nlinks()\nvorwaerts()\nvorwaerts()\nrechts()\nfor i in range(0, 2):\n    sammeln()\n    vorwaerts()\nvorwaerts()\nlinks()\nvorwaerts()\nvorwaerts()\nfor i in range(0, 2):\n    sammeln()\n    vorwaerts()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Welche zwei Wege nach oben gibt es, und welcher braucht zuerst die Riegelrübe?",
        "Plane die Ebenen von unten nach oben: erst die Rübe und die Rampe, dann das Eis und den Bau. Auf jeder Ebene liegen zwei Karotten.",
        "Beginne unten mit den zwei Karotten am Start."
      ],
      "runden": [
        {
          "name": "Hochland",
          "karte": [
            "~~~~~~~~~~~~~",
            "~A.kk.F~~~~~~",
            "~~~~~~~~~~~~~",
            "~~~~~~~~~~A~~",
            "~~~~~~.kkii#~",
            "~>kk..R~~~~~~",
            "~~~~~r.~~~~~~",
            "~~~~~~~~~~~~~"
          ],
          "hoehen": [
            "0000000000000",
            "0222222000000",
            "0000000000000",
            "0000000000100",
            "0000001111110",
            "0000000000000",
            "0000000000000",
            "0000000000000"
          ],
          "baue": [
            {
              "id": "A",
              "oeffnungen": [
                "O",
                "S"
              ]
            }
          ]
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "authoredCases": true,
        "maxBlocks": 28
      },
      "version": 1,
      "check": {
        "prompt": "Warum muss Nutrotto zuerst die Riegelrübe fressen?",
        "answer": "Weil sonst das Steintor den Weg zur Rampe versperrt.",
        "distractors": [
          "Weil die Riegelrübe die Fahne oben öffnet.",
          "Weil die zwei unteren Karotten sonst nicht erreichbar sind."
        ],
        "explanation": "Das Steintor steht als geschlossene Wand vor der Rampe. Erst die Riegelrübe kippt es um und macht den Aufstieg möglich.",
        "misconception": "Die Rampe wird ohne Riegelrübe gesucht oder von der Seite betreten."
      }
    }
  },
  {
    "kapitel": 9,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "eigener-befehl",
      "title": "Mein erster eigener Befehl",
      "description": "Eine Funktion ist ein eigener Befehl, den du selbst baust: erst „definiere“, dann „rufe“. Definiere die Funktion „ernte_schritt“: Sie sammelt die Karotte vor Nutrotto und geht dann ein Feld vorwärts. Rufe die Funktion viermal auf und erreiche die Fahne. Nutrotto startet links; die vier Karotten liegen direkt hintereinander, die letzte auf der Fahne.",
      "concept": "Eine Funktion fasst mehrere Blöcke zusammen; definiert wird sie einmal, aufgerufen beliebig oft.",
      "difficulty": 2,
      "blocks": [
        "move",
        "collect",
        "repeat",
        "define",
        "call"
      ],
      "solution": "def ernte_schritt():\n    sammeln()\n    vorwaerts()\nfor _ in range(4):\n    ernte_schritt()",
      "tips": [
        "Was soll nach dem Sammeln der Karotte passieren, damit die nächste Karotte vor Nutrotto liegt?",
        "Packe Sammeln und Vorwärtsgehen in die Funktion. Die Wiederholung ruft dann nur noch den Funktionsnamen auf.",
        "Beginne mit dem Block „definiere“ und dem Namen „ernte_schritt“."
      ],
      "runden": [
        {
          "name": "Vier Ernteschritte",
          "karte": [
            "~~~~~~~",
            "~>kkkf~",
            "~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "minFunctions": 1,
        "types": [
          "define",
          "call"
        ]
      },
      "starter": "def ernte_schritt():\n    pass",
      "version": 1,
      "check": {
        "prompt": "Warum bleibt Nutrotto stehen, wenn die Funktion nur definiert, aber nicht aufgerufen wird?",
        "answer": "Weil die Blöcke in der Funktion erst beim Aufruf ausgeführt werden.",
        "distractors": [
          "Weil die Definition die Blickrichtung von Nutrotto ändert.",
          "Weil die Funktion ohne Aufruf automatisch einmal läuft."
        ],
        "explanation": "Definieren legt nur fest, was die Funktion tun soll. Erst ein Aufruf führt ihre Blöcke aus.",
        "misconception": "Definieren und Aufrufen werden als derselbe Schritt behandelt; die Funktion bleibt ungenutzt."
      }
    }
  },
  {
    "kapitel": 9,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "debug-holen-aufruf",
      "title": "Definiert, aber noch nicht benutzt",
      "description": "Im Startprogramm steht die Funktion „holen“ schon: Sie geht ein Feld vorwärts und sammelt das Jungtier auf diesem Feld. In der Wiederholung fehlt der Aufruf. Ergänze den Aufruf, damit Nutrotto die drei Jungtiere holt und im Nest hinter ihnen ablegt. Nutrotto startet links; das Nest steht hinter dem dritten Jungtier. Ändere nur den fehlenden Aufruf.",
      "concept": "Definieren und Aufrufen sind zwei Schritte: Ohne Aufruf passiert nichts.",
      "difficulty": 2,
      "blocks": [
        "move",
        "collect",
        "putDown",
        "repeat",
        "define",
        "call"
      ],
      "solution": "def holen():\n    vorwaerts()\n    sammeln()\nfor _ in range(3):\n    holen()\nvorwaerts()\nablegen()",
      "tips": [
        "Was fehlt in der Wiederholung, damit die Funktion „holen“ wirklich läuft?",
        "Die Funktion ist fertig. Du musst sie nur an der richtigen Stelle in der Wiederholung aufrufen.",
        "Setze den Aufruf „holen“ in die Wiederholung."
      ],
      "runden": [
        {
          "name": "Drei Jungtiere und das Nest",
          "karte": [
            "~~~~~~~",
            "~>123N~",
            "~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": "all"
          }
        }
      ],
      "requirements": {
        "minFunctions": 1,
        "editLimit": 1
      },
      "starter": "def holen():\n    vorwaerts()\n    sammeln()\nfor _ in range(3):\n    pass\nvorwaerts()\nablegen()",
      "version": 1,
      "check": {
        "prompt": "Warum holt Nutrotto ohne den Aufruf kein einziges Jungtier?",
        "answer": "Weil die Funktion „holen“ nur definiert und nie ausgeführt wird.",
        "distractors": [
          "Weil die Wiederholung ohne Aufruf gar nicht startet.",
          "Weil das Nest vor dem ersten Jungtier liegt."
        ],
        "explanation": "Die Definition von „holen“ legt nur die Blöcke fest. Ohne den Aufruf in der Wiederholung bleibt Nutrotto stehen.",
        "misconception": "Die Funktionsblöcke werden zusätzlich in die Wiederholung kopiert, statt die Funktion aufzurufen."
      }
    }
  },
  {
    "kapitel": 9,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "gehe-mit-parameter",
      "title": "Ein Befehl, verschiedene Längen",
      "description": "Eine Funktion kann einen Parameter bekommen: einen Wert, den du beim Aufruf mitgibst. Im Startprogramm steht die Funktion „gehe“ schon, sie geht aber nur ein Feld. Ergänze sie so, dass sie „n“ Felder vorwärtsgeht. Rufe „gehe“ mit 2, dann mit 4 und zuletzt mit 1 auf. Nutrotto startet unten links und schaut nach rechts; die Fahne steht oben rechts.",
      "concept": "Der Parameter „n“ bestimmt, wie oft die Wiederholung in der Funktion läuft.",
      "difficulty": 3,
      "blocks": [
        "move",
        "left",
        "right",
        "repeat",
        "set",
        "define",
        "call"
      ],
      "solution": "def gehe(n):\n    for _ in range(n):\n        vorwaerts()\ngehe(2)\nlinks()\ngehe(4)\nrechts()\ngehe(1)",
      "tips": [
        "Woher weiß die Funktion „gehe“, wie weit sie gehen soll?",
        "Der Wert beim Aufruf landet im Parameter n. Nutze n als Grenze der Wiederholung im Funktionsrumpf.",
        "Ergänze in der Funktion eine Wiederholung, die „n“-mal vorwärtsgeht."
      ],
      "runden": [
        {
          "name": "Zwei, vier, eins",
          "karte": [
            "~~~~~~",
            "~~~.F~",
            "~~~.~~",
            "~~~.~~",
            "~~~.~~",
            "~>..~~",
            "~~~~~~"
          ]
        }
      ],
      "requirements": {
        "minFunctions": 1,
        "parameter": true,
        "types": [
          "define",
          "call"
        ]
      },
      "starter": "def gehe(n):\n    vorwaerts()",
      "version": 1,
      "check": {
        "prompt": "Warum reicht eine Funktion „gehe“ mit einer festen Zahl nicht für alle drei Teilstücke?",
        "answer": "Weil die Teilstücke 2, 4 und 1 Felder lang sind.",
        "distractors": [
          "Weil die Funktion sonst zu viele Blöcke belegt.",
          "Weil Nutrotto nach jedem Teilstück die Richtung wechselt."
        ],
        "explanation": "Der Parameter n macht die Funktion flexibel: Beim Aufruf wird die passende Länge mitgegeben, und die Wiederholung läuft n-mal.",
        "misconception": "Der Parameter wird in der Funktion nicht benutzt; die Funktion geht immer gleich weit."
      },
      "ablenker": [
        "left",
        "right"
      ]
    }
  },
  {
    "kapitel": 9,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "funktion-lokaler-wert",
      "title": "Gleicher Name, anderer Wert",
      "description": "Setze „n“ außerhalb der Funktion auf 9. Definiere die Funktion „zeige“ mit dem Parameter „n“; sie gibt n aus. Rufe „zeige“ mit 2 und mit 5 auf und gib danach das n außerhalb der Funktion aus. Erwartet sind 2, 5, 9. Der Parameter gilt nur in der Funktion und verändert das äußere n nicht.",
      "concept": "Zwei Variablen mit demselben Namen sind getrennt: Der Parameter lebt nur im Aufruf.",
      "difficulty": 3,
      "blocks": [
        "set",
        "write",
        "define",
        "call"
      ],
      "solution": "n = 9\ndef zeige(n):\n    ausgeben(n)\nzeige(2)\nzeige(5)\nausgeben(n)",
      "tips": [
        "Welchen Wert hat das n außerhalb der Funktion, während „zeige“ mit 2 läuft?",
        "Der Parameter n in der Funktion ist ein eigener Platz. Das äußere n behält den Wert 9.",
        "Setze zuerst das n außerhalb der Funktion auf 9."
      ],
      "runden": [
        {
          "name": "Nutrottos Werkstatt",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              2,
              5,
              9
            ]
          }
        }
      ],
      "requirements": {
        "minFunctions": 1,
        "parameter": true,
        "types": [
          "write"
        ]
      },
      "version": 1,
      "check": {
        "prompt": "Warum gibt der letzte Ausgabebefehl die 9 aus und nicht die 5?",
        "answer": "Weil der Parameter 5 nur in der Funktion „zeige“ gilt.",
        "distractors": [
          "Weil die Funktion den Wert 5 wieder auf 9 zurücksetzt.",
          "Weil der letzte Aufruf von „zeige“ die 9 liefert."
        ],
        "explanation": "Der Parameter n gilt nur im Aufruf von „zeige“. Das äußere n wurde auf 9 gesetzt und bleibt davon unberührt.",
        "misconception": "Der Parameter überschreibt das äußere n; nach den Aufrufen wird 5 statt 9 erwartet."
      }
    }
  },
  {
    "kapitel": 9,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "funktion-fahrt",
      "title": "Ein Befehl für jede Fahrt",
      "description": "Bringe die drei Jungtiere einzeln ins Nest. Nutrotto startet links vom Nest und schaut nach rechts; das Nest steht ein Feld vor Nutrotto. Dahinter sitzen die drei Jungtiere in einer Reihe: Das erste ist 1 Feld vom Nest entfernt, das zweite 2, das dritte 3. Definiere die Funktion „fahrt“ mit dem Parameter „weg“ für eine Fahrt zum Jungtier, zurück und zum Ablegen.",
      "concept": "Der Parameter „weg“ ist die Länge der Fahrt; der Rest der Fahrt bleibt gleich.",
      "difficulty": 3,
      "blocks": [
        "move",
        "left",
        "collect",
        "putDown",
        "repeat",
        "set",
        "define",
        "call"
      ],
      "solution": "def fahrt(weg):\n    for _ in range(weg):\n        vorwaerts()\n    sammeln()\n    links()\n    links()\n    for _ in range(weg):\n        vorwaerts()\n    ablegen()\n    links()\n    links()\nvorwaerts()\nfahrt(1)\nfahrt(2)\nfahrt(3)",
      "tips": [
        "Was ist bei allen drei Fahrten gleich, und was ändert sich?",
        "Die Fahrt hat immer denselben Ablauf: bis zum Jungtier, sammeln, zurück, ablegen. Nur die Länge bis zum Jungtier ist anders.",
        "Beginne die Funktion mit einer Wiederholung über „weg“ Felder bis zum Jungtier."
      ],
      "runden": [
        {
          "name": "Drei Fahrten",
          "karte": [
            "~~~~~~~~",
            "~>N123~~",
            "~~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": "all"
          }
        }
      ],
      "requirements": {
        "minFunctions": 1,
        "parameter": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum braucht die Funktion „fahrt“ den Parameter „weg“?",
        "answer": "Weil die drei Jungtiere 1, 2 und 3 Felder vom Nest entfernt sitzen.",
        "distractors": [
          "Weil das Nest nach jeder Fahrt ein Feld weiterwandert.",
          "Weil Nutrotto für jedes Jungtier die Richtung wechseln muss."
        ],
        "explanation": "Der Weg bis zum Jungtier ist bei jeder Fahrt anders lang. Der Parameter „weg“ steuert die Wiederholung, der Rest der Fahrt bleibt gleich.",
        "misconception": "Die Fahrt wird für jede Länge ausgeschrieben, statt die Länge als Parameter zu übergeben."
      }
    }
  },
  {
    "kapitel": 9,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "funktion-energiebericht",
      "title": "Kosten als Ergebnis",
      "description": "Zu Beginn stehen in „a“, „b“ und „c“ drei Zahlen (0 bis 9); sie wechseln. Jede Brücke kostet 3 Energie; ab 5 Brücken werden einmal 2 Energie vom Gesamtpreis abgezogen. Definiere die Funktion „kosten“ mit dem Parameter „bruecken“. Sie schickt den Preis mit „gib zurück“ an den Aufruf; „gib … aus“ zeigt den Preis in der Ausgabe. Gib die Kosten für a, b und c aus; höchstens 8 Blöcke.",
      "concept": "Eine Funktion kann ein Ergebnis zurückgeben; der Aufrufer gibt das Ergebnis aus.",
      "difficulty": 3,
      "blocks": [
        "if",
        "set",
        "math",
        "write",
        "logic",
        "define",
        "return"
      ],
      "solution": "def kosten(bruecken):\n    if (bruecken > 4):\n        return ((bruecken * 3) - 2)\n    else:\n        return (bruecken * 3)\nausgeben(kosten(a))\nausgeben(kosten(b))\nausgeben(kosten(c))",
      "tips": [
        "Was ist der Unterschied zwischen „gib zurück“ und „gib … aus“?",
        "Die Funktion liefert nur den Preis. Ausgegeben wird erst außerhalb, für a, b und c.",
        "Beginne die Funktion mit der Prüfung, ob „bruecken“ größer als 4 ist."
      ],
      "runden": [
        {
          "name": "Kleine Mengen",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "startwerte": {
            "a": 2,
            "b": 4,
            "c": 7
          },
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              6,
              12,
              19
            ]
          }
        },
        {
          "name": "Rabatt an der Grenze",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "startwerte": {
            "a": 1,
            "b": 5,
            "c": 0
          },
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              3,
              13,
              0
            ]
          }
        },
        {
          "name": "Große Mengen",
          "karte": [
            "~~~",
            "~>~",
            "~~~"
          ],
          "startwerte": {
            "a": 6,
            "b": 3,
            "c": 9
          },
          "erwartet": {
            "position": "start",
            "collected": 0,
            "output": [
              16,
              9,
              25
            ]
          }
        }
      ],
      "requirements": {
        "minFunctions": 1,
        "parameter": true,
        "types": [
          "return"
        ],
        "maxBlocks": 8,
        "authoredCases": true
      },
      "version": 1,
      "check": {
        "prompt": "Warum steht „gib … aus“ außerhalb der Funktion „kosten“?",
        "answer": "Weil die Funktion den Preis nur zurückgibt und nicht selbst ausgibt.",
        "distractors": [
          "Weil „gib zurück“ in der Funktion nur einmal erlaubt ist.",
          "Weil a, b und c nur außerhalb bekannt sind."
        ],
        "explanation": "„gib zurück“ beendet die Funktion und liefert den Preis an den Aufruf. Die Ausgabe für a, b und c steht deshalb außerhalb.",
        "misconception": "In der Funktion wird „gib … aus“ statt „gib zurück“ benutzt; der Preis kommt nicht beim Aufruf an."
      },
      "zufall": {
        "generator": "runden.auswahl"
      }
    }
  },
  {
    "kapitel": 9,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "drei-gaerten",
      "title": "Die drei Beete",
      "description": "Ernte alle 18 Karotten und gehe zur Fahne unten links. Nutrotto startet oben links und schaut nach rechts. Jedes Beet hat zwei Reihen mit 3 Karotten; der Weg von Beet zu Beet ist 4 Felder nach unten. Definiere eine Funktion für ein Beet und rufe sie dreimal auf. Höchstens 23 Blöcke; „wenn … dann … sonst“, „solange“ und der „für“-Block sind gesperrt, „wiederhole … mal“ ist erlaubt.",
      "concept": "Gleiche Arbeit an drei Stellen: Eine Funktion spart Blöcke.",
      "difficulty": 4,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "repeat",
        "define",
        "call"
      ],
      "solution": "def beet():\n    for _ in range(3):\n        sammeln()\n        vorwaerts()\n    rechts()\n    vorwaerts()\n    rechts()\n    for _ in range(3):\n        sammeln()\n        vorwaerts()\nbeet()\nlinks()\nfor _ in range(4):\n    vorwaerts()\nlinks()\nbeet()\nlinks()\nfor _ in range(4):\n    vorwaerts()\nlinks()\nbeet()\nvorwaerts()",
      "tips": [
        "Welche Blöcke wiederholen sich in jedem Beet?",
        "Fasse ein ganzes Beet in eine Funktion. Die Funktion endet so, dass der Weg zum nächsten Beet wieder passt.",
        "Beginne die Funktion mit der ersten Reihe: dreimal sammeln und vorwärts."
      ],
      "runden": [
        {
          "name": "Drei Beete",
          "karte": [
            "~~~~~~~",
            "~~>kkk~",
            "~~kkk.~",
            "~~.~~~~",
            "~~.~~~~",
            "~~.~~~~",
            "~~.kkk~",
            "~~kkk.~",
            "~~.~~~~",
            "~~.~~~~",
            "~~.~~~~",
            "~~.kkk~",
            "~Fkkk.~",
            "~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "minFunctions": 1,
        "types": [
          "define",
          "call"
        ],
        "maxBlocks": 23,
        "commands": {
          "if": 0,
          "for": 0,
          "while": 0
        }
      },
      "version": 1,
      "check": {
        "prompt": "Warum ist eine Funktion für das Beet kürzer als drei ausgeschriebene Beete?",
        "answer": "Weil die Beet-Blöcke nur einmal definiert und dreimal aufgerufen werden.",
        "distractors": [
          "Weil die Funktion die Karotten automatisch sammelt.",
          "Weil der Weg zwischen den Beeten dann kürzer wird."
        ],
        "explanation": "Das Beet ist an drei Stellen gleich. Die Funktion steht einmal im Programm; jeder Aufruf führt dieselben Blöcke aus.",
        "misconception": "Das Beet wird dreimal ausgeschrieben; die Blockgrenze wird dadurch überschritten."
      }
    }
  },
  {
    "kapitel": 9,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "funktion-ernte-und-nest",
      "title": "Zwei Werkzeuge, ein Weg",
      "description": "Sammle zwei Karotten, dann drei Jungtiere, und lege sie im Nest ab. Nutrotto startet links; die Karotten liegen direkt hintereinander, danach folgen die Jungtiere und das Nest. Definiere „holen“ für einen Schritt: Karotte vorne sammeln, vorwärtsgehen, Jungtier hier aufnehmen. Definiere „reihe“ mit dem Parameter n; sie ruft „holen“ n-mal auf und erntet beide Teile. Es gibt keine Fahne.",
      "concept": "Zwei Funktionen bauen aufeinander: „reihe“ ruft „holen“ mehrfach auf.",
      "difficulty": 3,
      "blocks": [
        "move",
        "collect",
        "putDown",
        "repeat",
        "set",
        "define",
        "call",
        "if",
        "senseAhead",
        "senseHere"
      ],
      "solution": "def holen():\n    if karotte_vorne():\n        sammeln()\n    vorwaerts()\n    if jungtier_hier():\n        sammeln()\ndef reihe(n):\n    for _ in range(n):\n        holen()\nreihe(2)\nreihe(3)\nvorwaerts()\nablegen()",
      "requirements": {
        "minFunctions": 2,
        "parameter": true
      },
      "tips": [
        "Welche zwei verschiedenen Dinge soll ein einzelner Schritt erledigen?",
        "Lege die gemeinsamen Schritte in „holen“ und die Wiederholung in „reihe“. So kannst du beide Teile mit demselben Befehl ernten.",
        "Beginne mit der Funktion „holen“ und prüfe zuerst, ob vor Nutrotto eine Karotte liegt."
      ],
      "check": {
        "prompt": "Warum ruft „reihe“ die Funktion „holen“ auf, statt ihre Blöcke zu kopieren?",
        "answer": "Weil beide Teile denselben Schritt mehrfach brauchen.",
        "distractors": [
          "Weil „holen“ die Zahl n automatisch erhöht.",
          "Weil das Nest ohne „reihe“ nicht geöffnet wird."
        ],
        "explanation": "„holen“ erledigt einen Schritt. „reihe“ wiederholt nur diesen Aufruf; dadurch bleibt der Code für beide Teile gleich.",
        "misconception": "Die Schritte werden in beide Funktionen kopiert; die Aufgabenzerlegung fehlt."
      },
      "runden": [
        {
          "name": "Karotten, Jungtiere, Nest",
          "karte": [
            "~~~~~~~~~",
            "~>kk123N~",
            "~~~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "collected": "all",
            "babiesInNest": "all"
          }
        }
      ],
      "version": 1
    }
  },
  {
    "kapitel": 9,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "beete-verschiedene-laengen",
      "title": "Beete verschiedener Länge",
      "description": "Ernte alle 20 Karotten bis zur Fahne unten links. Nutrotto startet oben links; Blick nach rechts. Die Beete haben Reihen mit 3, 5 und 2 Karotten; der Weg zwischen ihnen ist 4 Felder lang. Definiere eine Funktion mit Parameter n und rufe sie mit 3, 5 und 2 auf. Höchstens 26 Blöcke; „wenn … dann … sonst“, „solange“ und der „für“-Block sind gesperrt, „wiederhole … mal“ ist erlaubt.",
      "concept": "Ein Parameter macht dieselbe Funktion für verschiedene Beetlängen nutzbar.",
      "difficulty": 4,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "repeat",
        "set",
        "define",
        "call"
      ],
      "solution": "def beet(n):\n    for _ in range(n):\n        sammeln()\n        vorwaerts()\n    rechts()\n    vorwaerts()\n    rechts()\n    for _ in range(n):\n        sammeln()\n        vorwaerts()\nbeet(3)\nlinks()\nfor _ in range(4):\n    vorwaerts()\nlinks()\nbeet(5)\nlinks()\nfor _ in range(4):\n    vorwaerts()\nlinks()\nbeet(2)\nvorwaerts()",
      "tips": [
        "Was ändert sich an den drei Beeten, und was bleibt gleich?",
        "Die Reihenlänge ist der Parameter. Beide Reihen eines Beets laufen mit demselben n.",
        "Beginne die Funktion mit der Wiederholung für die erste Reihe."
      ],
      "runden": [
        {
          "name": "Drei Längen",
          "karte": [
            "~~~~~~~~~",
            "~~>kkk~~~",
            "~~kkk.~~~",
            "~~.~~~~~~",
            "~~.~~~~~~",
            "~~.~~~~~~",
            "~~.kkkkk~",
            "~~kkkkk.~",
            "~~.~~~~~~",
            "~~.~~~~~~",
            "~~.~~~~~~",
            "~~.kk~~~~",
            "~Fkk.~~~~",
            "~~~~~~~~~"
          ]
        }
      ],
      "rolle": "transfer",
      "requirements": {
        "minFunctions": 1,
        "parameter": true,
        "types": [
          "define",
          "call"
        ],
        "maxBlocks": 26,
        "commands": {
          "if": 0,
          "for": 0,
          "while": 0
        }
      },
      "version": 1,
      "check": {
        "prompt": "Warum braucht die Funktion für die Beete den Parameter n?",
        "answer": "Weil die Reihen 3, 5 und 2 Karotten lang sind.",
        "distractors": [
          "Weil der Weg zwischen den Beeten unterschiedlich lang ist.",
          "Weil die Fahne sonst nicht erreicht wird."
        ],
        "explanation": "Der Parameter n steuert beide Wiederholungen im Beet. So kann dieselbe Funktion Reihen mit 3, 5 und 2 Karotten ernten.",
        "misconception": "Für jede Länge wird eine eigene Funktion geschrieben; der Parameter wird nicht genutzt."
      }
    }
  },
  {
    "kapitel": 9,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "werkzeugkasten",
      "title": "Nutrottos Werkzeugkasten",
      "description": "Ernte alle Beete und erreiche die Fahne. Zu Beginn steht in „beete“, wie viele Beete es sind (2 oder 3). Jedes Beet hat vier Karotten; hinter jedem Beet liegt eine freie Reihe zurück. Zerlege die Aufgabe in mindestens zwei Funktionen, eine davon mit Parameter. Höchstens 20 Blöcke; Nutrotto startet oben links und schaut nach rechts, die Fahne steht unten links.",
      "concept": "Mehrere kleine Funktionen bauen aufeinander auf und lösen den ganzen Garten.",
      "difficulty": 4,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "repeat",
        "set",
        "define",
        "call"
      ],
      "solution": "def gehe(n):\n    for _ in range(n):\n        vorwaerts()\ndef ernte(n):\n    for _ in range(n):\n        sammeln()\n        vorwaerts()\ndef beet(n):\n    ernte(n)\n    rechts()\n    vorwaerts()\n    rechts()\n    gehe(n)\n    links()\n    vorwaerts()\n    links()\nfor _ in range(beete):\n    beet(4)",
      "tips": [
        "Welche wiederkehrenden Teile erkennst du in jedem Beet?",
        "Baue kleine Funktionen: eine fürs Gehen, eine fürs Ernten, eine fürs Beet. Die Beet-Funktion ruft die anderen auf.",
        "Beginne mit der Funktion „gehe“ und einer Wiederholung über n."
      ],
      "runden": [
        {
          "name": "2 Viererbeete",
          "karte": [
            "~~~~~~~",
            "~>kkkk~",
            "~.....~",
            "~.kkkk~",
            "~.....~",
            "~F~~~~~",
            "~~~~~~~"
          ],
          "startwerte": {
            "beete": 2
          }
        },
        {
          "name": "3 Viererbeete",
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
          ],
          "startwerte": {
            "beete": 3
          }
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "minFunctions": 2,
        "parameter": true,
        "maxBlocks": 20,
        "authoredCases": true
      },
      "starter": "def gehe(n):\n    pass",
      "version": 1,
      "check": {
        "prompt": "Was ist der Vorteil, wenn Gehen und Ernten eigene Funktionen sind?",
        "answer": "Die Beet-Funktion kann sie mehrfach aufrufen, ohne ihre Blöcke zu kopieren.",
        "distractors": [
          "Die Funktionen dürfen dann nur einmal aufgerufen werden.",
          "Das Beet braucht dann keine Wiederholung mehr."
        ],
        "explanation": "Kleine Funktionen werden einmal definiert. Die Beet-Funktion setzt sie zusammen und ruft sie für jedes Beet auf; so bleiben die Blöcke kurz.",
        "misconception": "Die kleinen Funktionen werden nur einmal aufgerufen; die Beet-Funktion nutzt sie nicht mehrfach."
      },
      "zufall": {
        "generator": "runden.auswahl"
      },
      "ablenker": [
        "left",
        "right"
      ]
    }
  },
  {
    "kapitel": 9,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "drei-stufen",
      "title": "Drei Stufen, ein Befehl",
      "description": "Ziel ist die Fahne oben. Start unten rechts, Blick nach links. Drei Stufen, je ein Anlauf nach links. Jede Stufe hat eine Riegelrübe und ein Steintor; das Tor wird zur Rampe. Die Anläufe sind 2, 4 und 3 Felder lang; definiere eine Funktion mit Parameter für die Stufen. Höchstens 16 Blöcke; „wenn … dann … sonst“, „solange“ und der „für“-Block sind gesperrt, „wiederhole … mal“ erlaubt.",
      "concept": "Drei Stufen, ein Muster: Nur der Anlauf ist verschieden lang, der Aufstieg bleibt gleich.",
      "difficulty": 5,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "repeat",
        "set",
        "math",
        "define",
        "call"
      ],
      "solution": "def hoch(n):\n    for _ in range(n + 1):\n        vorwaerts()\n    sammeln()\n    rechts()\n    rechts()\n    vorwaerts()\n    links()\n    vorwaerts()\n    vorwaerts()\n    links()\nhoch(2)\nhoch(4)\nhoch(3)\nvorwaerts()",
      "tips": [
        "Was ist bei allen drei Stufen gleich, und was ist unterschiedlich lang?",
        "Fasse den Aufstieg mit der Rampe in eine Funktion. Der Anlauf ist der Parameter, der sich pro Stufe ändert.",
        "Beginne mit der Funktion „hoch“ und dem Anlauf bis zur Riegelrübe."
      ],
      "runden": [
        {
          "name": "Drei Stufen",
          "karte": [
            "~~~~~~~~~~~~~~",
            "~~~~~~~~~~~~~~",
            "~~F.~~~~~~~~~~",
            "~~~T~~~~~~~~~~",
            "~~t....~~~~~~~",
            "~~~~~~S~~~~~~~",
            "~~~~~s.....~~~",
            "~~~~~~~~~~R~~~",
            "~~~~~~~~~r..<~",
            "~~~~~~~~~~~~~~"
          ],
          "hoehen": [
            "00000000000000",
            "00000000000000",
            "00330000000000",
            "00020000000000",
            "00222220000000",
            "00000010000000",
            "00000111111000",
            "00000000000000",
            "00000000000000",
            "00000000000000"
          ]
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "minFunctions": 1,
        "parameter": true,
        "types": [
          "define",
          "call"
        ],
        "maxBlocks": 16,
        "commands": {
          "if": 0,
          "for": 0,
          "while": 0
        }
      },
      "version": 1,
      "check": {
        "prompt": "Warum lohnt sich hier eine Funktion mit Parameter statt drei ausgeschriebener Stufen?",
        "answer": "Weil der Aufstieg gleich bleibt und nur der Anlauf 2, 4 oder 3 Felder lang ist.",
        "distractors": [
          "Weil die Rampe ohne Funktion nicht umkippt.",
          "Weil die Fahne nur mit drei Funktionsaufrufen erscheint."
        ],
        "explanation": "Alle drei Stufen bestehen aus Anlauf und demselben Aufstieg. Der Parameter ersetzt nur die Länge des Anlaufs; die Funktion bleibt einmal geschrieben.",
        "misconception": "Anlauf und Aufstieg werden für jede Stufe ausgeschrieben; die Blockgrenze wird überschritten."
      }
    }
  }
];
