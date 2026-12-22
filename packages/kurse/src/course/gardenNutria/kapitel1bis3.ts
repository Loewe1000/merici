/**
 * Garten-Kurs mit den Nutria-Mechaniken (docs/levelentwurf/garten.md).
 * Karotten werden von vorne geerntet; wer ein Karottenfeld betritt, tritt die Karotte platt.
 */
import type { KursLevel } from "./typen.ts";

export const kapitel1bis3: KursLevel[] = [
  {
    "kapitel": 1,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "erste-schritte",
      "title": "Hallo, Nutrotto!",
      "description": "Jeder Block unter „Start“ ist ein Befehl für Nutrotto. „vorwärts“ geht genau ein Feld in die Richtung, in die {er} schaut. Bringe {ihn} zur Fahne.",
      "concept": "Ein Programm ist eine Folge von Befehlen.",
      "difficulty": 1,
      "blocks": [
        "move"
      ],
      "solution": "vorwaerts()\nvorwaerts()",
      "tips": [
        "Zähle die Felder zwischen Nutrotto und der Fahne. Wie viele Felder sind es?",
        "Jeder Block „vorwärts“ bewegt Nutrotto genau ein Feld. Überlege, wie oft du diesen Block deshalb brauchst.",
        "Drücke „Start“ und schau, wie weit {er} kommt. Wie viele Felder fehlen dann noch?"
      ],
      "runden": [
        {
          "name": "Originalwelt",
          "karte": [
            "~~~~~",
            "~>.F~",
            "~~~~~"
          ]
        }
      ],
      "starter": "vorwaerts()",
      "version": 1,
      "check": {
        "prompt": "Wie weit bringt dich ein Block „vorwärts“?",
        "answer": "Genau ein Feld in {sein}e Blickrichtung.",
        "distractors": [
          "So weit, bis die Fahne erreicht ist.",
          "Bis zum nächsten Hindernis und nicht weiter."
        ],
        "explanation": "Jeder Block ist ein Befehl. „vorwärts“ bewegt Nutrotto ein Feld in Blickrichtung; die Fahne liegt zwei Felder entfernt, also brauchst du zwei solche Blöcke.",
        "misconception": "Ein Block bewegt Nutrotto bis zum Ziel, nicht nur ein Feld."
      }
    }
  },
  {
    "kapitel": 1,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "einzelschritte",
      "title": "Schritt für Schritt",
      "description": "Bringe Nutrotto um die Ecke zur Fahne. Tippe auf „Einzelschritt“ und sage vor jedem Block voraus, wo {er} danach steht.",
      "concept": "Drehen ändert nur die Blickrichtung.",
      "difficulty": 1,
      "blocks": [
        "move",
        "left"
      ],
      "solution": "vorwaerts()\nlinks()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Wo steht Nutrotto nach dem ersten „vorwärts“? Zähle vom Startfeld aus.",
        "Eine Drehung bewegt Nutrotto nicht auf ein anderes Feld; sie ändert nur, wohin {er} schaut.",
        "Führe die drei Blöcke mit „Einzelschritt“ aus und prüfe, ob Nutrotto schon auf der Fahne steht."
      ],
      "runden": [
        {
          "name": "Eine Ecke mit Auslauf",
          "karte": [
            "~~~~",
            "~~F~",
            "~~.~",
            "~>.~",
            "~~~~"
          ]
        }
      ],
      "starter": "vorwaerts()\nlinks()\nvorwaerts()",
      "version": 1,
      "check": {
        "prompt": "Was ändert der Block „links drehen“?",
        "answer": "Nur die Blickrichtung, nicht das Feld.",
        "distractors": [
          "Nutrotto geht ein Feld nach links.",
          "Nutrotto dreht sich und geht ein Feld."
        ],
        "explanation": "Drehen und Gehen sind zwei verschiedene Befehle. Nach „links drehen“ steht Nutrotto noch am selben Feld und schaut in die neue Richtung.",
        "misconception": "Eine Drehung bewegt Nutrotto auch ein Feld weiter."
      },
      "ablenker": [
        "left"
      ]
    }
  },
  {
    "kapitel": 1,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "erste-karotte",
      "title": "Die erste Karotte",
      "description": "„sammeln“ erntet die Karotte auf dem Feld direkt vor Nutrotto; läuft {er} auf ihr Feld, ist sie platt. Sammle die Karotte und geh zur Fahne.",
      "concept": "Erst vor die Karotte stellen, dann sammeln.",
      "difficulty": 1,
      "blocks": [
        "move",
        "collect"
      ],
      "solution": "vorwaerts()\nsammeln()\nvorwaerts()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Auf welchem Feld muss Nutrotto stehen, damit die Karotte direkt vor {ihm} liegt?",
        "Sammeln wirkt nach vorne; wenn Nutrotto auf der Karotte steht, ist sie schon platt.",
        "Gehe zuerst ein Feld vorwärts und setze dann den Block „sammeln“."
      ],
      "runden": [
        {
          "name": "Eine Karotte",
          "karte": [
            "~~~~~~~",
            "~>.k.F~",
            "~~~~~~~"
          ]
        }
      ],
      "version": 1,
      "check": {
        "prompt": "Wo steht Nutrotto, wenn {er} die Karotte sammelt?",
        "answer": "Auf dem Feld direkt vor der Karotte.",
        "distractors": [
          "Auf dem Feld, auf dem die Karotte liegt.",
          "Zwei ganze Felder vor der Karotte."
        ],
        "explanation": "„sammeln“ greift nach vorne. Deshalb steht Nutrotto auf dem Feld direkt vor der Karotte und zieht sie zu sich.",
        "misconception": "Nutrotto muss auf das Karottenfeld treten, um zu sammeln."
      }
    }
  },
  {
    "kapitel": 1,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "um-den-fels",
      "title": "Um den Fels",
      "description": "Ein Fels versperrt den direkten Weg, Nutrotto kann ihn nicht betreten. Bringe {ihn} außen herum zur Fahne.",
      "concept": "Um den Fels herum zur Fahne.",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "right"
      ],
      "solution": "links()\nvorwaerts()\nrechts()\nvorwaerts()\nvorwaerts()\nrechts()\nvorwaerts()",
      "tips": [
        "Welche Reihe neben dem Fels ist frei, und wo liegt die Fahne?",
        "Der Umweg braucht drei Drehungen: vom Fels weg, in der freien Reihe entlang und am Ende zur Fahne.",
        "Dreh dich zuerst nach links und geh ein Feld. Jetzt stehst du in der freien Reihe: Wohin musst du dich drehen, um an ihr entlangzugehen?"
      ],
      "runden": [
        {
          "name": "Der Fels im Weg",
          "karte": [
            "~~~~~",
            "~...~",
            "~>#F~",
            "~~~~~"
          ]
        }
      ],
      "version": 1,
      "check": {
        "prompt": "Warum kann Nutrotto nicht einfach vorwärts zur Fahne gehen?",
        "answer": "Ein Fels ist ein Feld, das man nicht betreten kann.",
        "distractors": [
          "Nutrotto muss vor jedem Fels kurz anhalten.",
          "Vor einem Hindernis dreht man sich nach rechts."
        ],
        "explanation": "Ein Fels ist ein Hindernis. Nutrotto muss auf die freie Reihe ausweichen und außen herumgehen.",
        "misconception": "Hindernisse lassen sich überspringen, wenn die Fahne dahinter liegt."
      }
    }
  },
  {
    "kapitel": 1,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "zu-frueh-gesammelt",
      "title": "Schon wieder platt",
      "description": "Das Programm soll die Karotte ernten und zur Fahne gehen, aber etwas geht schief. Finde den ersten falschen Block und repariere ihn.",
      "concept": "Die Reihenfolge der Blöcke entscheidet.",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "collect"
      ],
      "solution": "sammeln()\nvorwaerts()\nlinks()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Was soll mit der Karotte passieren, und was passiert wirklich?",
        "Geh das Programm mit „Einzelschritt“ durch und achte nach jedem Block auf die Karotte.",
        "Schau dir das Feld direkt vor Nutrotto in dem Moment an, in dem „sammeln“ drankommt. Liegt dort noch etwas?"
      ],
      "runden": [
        {
          "name": "Karotte am ersten Feld",
          "karte": [
            "~~~~",
            "~~F~",
            "~~.~",
            "~>k~",
            "~~~~"
          ]
        }
      ],
      "requirements": {
        "editLimit": 2
      },
      "starter": "vorwaerts()\nsammeln()\nlinks()\nvorwaerts()\nvorwaerts()",
      "version": 1,
      "check": {
        "prompt": "Warum sammelt das Startprogramm die Karotte nicht?",
        "answer": "Die Karotte ist dann schon platt getreten.",
        "distractors": [
          "„sammeln“ geht erst nach einer Drehung.",
          "Die Karotte liegt von Anfang an hinter {ihm}."
        ],
        "explanation": "Die Reihenfolge zählt: „sammeln“ wirkt auf das Feld vor Nutrotto. Erst sammeln, dann auf das leere Karottenfeld gehen.",
        "misconception": "Die Reihenfolge der Blöcke ist egal, solange alle Blöcke vorkommen."
      },
      "ablenker": [
        "left"
      ]
    }
  },
  {
    "kapitel": 1,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "karotten-um-die-ecke",
      "title": "Karotten hinter der Ecke",
      "description": "Der Weg biegt an einer Ecke ab. Sammle beide Karotten und geh zur Fahne.",
      "concept": "Nach der Ecke neu orientieren.",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "collect"
      ],
      "solution": "sammeln()\nvorwaerts()\nlinks()\nsammeln()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Wie viele Karotten liegen vor der Ecke, wie viele dahinter?",
        "Nach der ersten Karotte drehst du dich nach links; die zweite liegt dann wieder vor dir.",
        "Sammle zuerst die erste Karotte und gehe dann bis zur Ecke."
      ],
      "runden": [
        {
          "name": "Ecke zwischen zwei Karotten",
          "karte": [
            "~~~~",
            "~~F~",
            "~~k~",
            "~>k~",
            "~~~~"
          ]
        }
      ],
      "version": 1,
      "check": {
        "prompt": "Wann dreht sich Nutrotto nach links?",
        "answer": "An der Ecke, gleich nach der ersten Karotte.",
        "distractors": [
          "Gleich am Start, noch vor der ersten Karotte.",
          "Erst am Ende, nach der zweiten Karotte."
        ],
        "explanation": "Die erste Karotte liegt vor der Ecke. Danach dreht sich Nutrotto nach links, und die zweite Karotte liegt vor Nutrotto.",
        "misconception": "Die Drehung gehört vor die erste Karotte."
      }
    }
  },
  {
    "kapitel": 1,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "felsen-slalom",
      "title": "Ernten um den Fels",
      "description": "Ein Fels teilt den Weg. Sammle beide Karotten und geh außen herum zur Fahne.",
      "concept": "Felsen umgehen und dabei sammeln.",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "right",
        "collect"
      ],
      "solution": "sammeln()\nvorwaerts()\nlinks()\nvorwaerts()\nrechts()\nvorwaerts()\nvorwaerts()\nrechts()\nsammeln()\nvorwaerts()\nlinks()\nvorwaerts()",
      "tips": [
        "Welche Karotte liegt vor dem Fels und welche dahinter?",
        "Geh den Umweg in drei Teilen: vom Fels weg, an ihm vorbei, zurück auf den Weg. Die zweite Karotte erntest du von einem Nachbarfeld aus.",
        "Ernte zuerst die Karotte vor dir. Wenn du am Ende des Umwegs zur zweiten Karotte hinunterschaust, musst du noch nicht auf ihr Feld."
      ],
      "runden": [
        {
          "name": "Ein Fels",
          "karte": [
            "~~~~~~~",
            "~~...~~",
            "~>k#kF~",
            "~~~~~~~"
          ]
        }
      ],
      "version": 2,
      "check": {
        "prompt": "Von wo aus kann Nutrotto eine Karotte sammeln?",
        "answer": "Von einem Nachbarfeld, mit Blick zu ihr.",
        "distractors": [
          "Nur von links, in derselben Richtung wie am Start.",
          "Nur vom Karottenfeld selbst aus."
        ],
        "explanation": "„sammeln“ greift auf das Feld vor Nutrotto. Aus welcher Richtung {er} kommt, ist egal, solange {er} zur Karotte schaut.",
        "misconception": "Sammeln geht nur in der Startrichtung."
      }
    }
  },
  {
    "kapitel": 1,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "rundweg",
      "title": "Picknickrunde",
      "description": "Der Weg führt einmal um den Teich, die Fahne steht auf dem Startfeld. Sammle alle vier Karotten und kehre dorthin zurück.",
      "concept": "Vier Wege bis zur nächsten Ecke planen.",
      "difficulty": 3,
      "blocks": [
        "move",
        "right",
        "collect"
      ],
      "solution": "sammeln()\nvorwaerts()\nvorwaerts()\nvorwaerts()\nrechts()\nvorwaerts()\nsammeln()\nvorwaerts()\nvorwaerts()\nrechts()\nsammeln()\nvorwaerts()\nvorwaerts()\nvorwaerts()\nrechts()\nvorwaerts()\nsammeln()\nvorwaerts()\nvorwaerts()\nrechts()",
      "tips": [
        "Wie viele Felder geht Nutrotto von einer Ecke bis zur nächsten?",
        "Plane den Weg in vier gleiche Seiten; nach jeder Ecke drehst du dich nach rechts.",
        "Sammle die erste Karotte am Start und geh dann die erste Seite entlang."
      ],
      "runden": [
        {
          "name": "Rund um den Teich",
          "karte": [
            "~~~~~~",
            "~>...~",
            "~.~~.~",
            "~.~~.~",
            "~....~",
            "~~~~~~"
          ],
          "karotten": [
            {
              "x": 2,
              "z": 1
            },
            {
              "x": 4,
              "z": 3
            },
            {
              "x": 3,
              "z": 4
            },
            {
              "x": 1,
              "z": 2
            }
          ]
        }
      ],
      "version": 1,
      "check": {
        "prompt": "Wie oft drehst du dich nach rechts, bis {er} wieder wie am Start schaut?",
        "answer": "Viermal",
        "distractors": [
          "Dreimal",
          "Zweimal"
        ],
        "explanation": "Der Rundweg hat vier Ecken. Nach vier Rechtsdrehungen schaut Nutrotto wieder wie am Start.",
        "misconception": "Für eine Runde reichen drei Drehungen."
      }
    }
  },
  {
    "kapitel": 1,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "anderer-start",
      "title": "Ein Plan, neuer Start",
      "description": "Nutrotto steht jedes Mal woanders und schaut in eine andere Richtung. Dein Plan muss in deiner Welt und in drei weiteren funktionieren; mit „Neue Welt“ siehst du sie.",
      "concept": "Der Plan gilt aus Nutrottos Sicht.",
      "difficulty": 3,
      "blocks": [
        "move",
        "right"
      ],
      "solution": "vorwaerts()\nvorwaerts()\nvorwaerts()\nrechts()\nvorwaerts()",
      "tips": [
        "Wohin schaut Nutrotto am Start? Vergleiche die Blickrichtung mit dem Weg zur Fahne.",
        "Plane mit Nutrottos Blickrichtung, nicht mit den Richtungen auf dem Bildschirm.",
        "Teste deinen Plan mit „Neue Welt“; der Plan muss auch dort klappen."
      ],
      "runden": [
        {
          "name": "Am Ufer, Blick nach Osten",
          "karte": [
            "~~~~~~",
            "~>...~",
            "~~~~F~",
            "~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 4,
              "z": 2
            },
            "collected": 0
          }
        },
        {
          "name": "Am Steg, Blick nach Norden",
          "karte": [
            "~~~~~",
            "~~~~~",
            "~~.F~",
            "~~.~~",
            "~~.~~",
            "~~^~~",
            "~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 3,
              "z": 2
            },
            "collected": 0
          }
        },
        {
          "name": "Am Bach, Blick nach Westen",
          "karte": [
            "~~~~~~",
            "~~~~~~",
            "~F~~~~",
            "~...<~",
            "~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 1,
              "z": 2
            },
            "collected": 0
          }
        }
      ],
      "rolle": "transfer",
      "requirements": {
        "authoredCases": true
      },
      "starter": "vorwaerts()",
      "version": 1,
      "check": {
        "prompt": "Warum funktioniert derselbe Plan in allen vier Welten?",
        "answer": "Die Befehle gelten immer aus Nutrottos Sicht.",
        "distractors": [
          "Die Fahne liegt jedes Mal an derselben Stelle.",
          "Nutrotto schaut überall zuerst nach rechts."
        ],
        "explanation": "„Vorwärts“ und „rechts drehen“ gelten immer aus Nutrottos Sicht. Wo die Fahne auf dem Bildschirm liegt, ändert den Plan nicht.",
        "misconception": "Die Richtung auf dem Bildschirm bestimmt den Plan."
      },
      "zufall": {
        "generator": "runden.auswahl"
      },
      "ablenker": [
        "right"
      ]
    }
  },
  {
    "kapitel": 1,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "karotten-auswahl",
      "title": "Nur die richtigen Karotten",
      "description": "Sammle nur die erste, dritte und vierte Karotte in Gehrichtung; die anderen darfst du platt treten. Du hast höchstens 13 Schritte, Drehen und Sammeln zählen als Schritt.",
      "concept": "Nur ausgewählte Karotten sammeln.",
      "difficulty": 3,
      "blocks": [
        "move",
        "right",
        "collect"
      ],
      "solution": "sammeln()\nvorwaerts()\nvorwaerts()\nsammeln()\nvorwaerts()\nvorwaerts()\nrechts()\nvorwaerts()\nvorwaerts()\nrechts()\nvorwaerts()\nsammeln()\nvorwaerts()",
      "tips": [
        "Welche Karotten liegen vor der Ecke, welche danach?",
        "Zähle in Gehrichtung mit: Die zweite Karotte sammelst du nicht, die dritte schon.",
        "Sammle am Start die erste Karotte und geh dann weiter bis zur dritten."
      ],
      "runden": [
        {
          "name": "Eckweg",
          "karte": [
            "~~~~~~~",
            "~>kkk.~",
            "~~~~~.~",
            "~kkk..~",
            "~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "collected": 3,
            "collectedPoints": [
              {
                "x": 2,
                "z": 1
              },
              {
                "x": 4,
                "z": 1
              },
              {
                "x": 3,
                "z": 3
              }
            ]
          }
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "maxActions": 13
      },
      "version": 1,
      "check": {
        "prompt": "Wonach richtet sich, welche Karotte die dritte ist?",
        "answer": "Nach der Reihenfolge auf dem Weg.",
        "distractors": [
          "Nach der Lage von links nach rechts.",
          "Nach der Zahl der Blöcke im Programm."
        ],
        "explanation": "Gezählt wird in der Reihenfolge, in der Nutrotto an den Karotten vorbeikommt. Die zweite, fünfte und sechste Karotte bleiben ungeerntet.",
        "misconception": "Gezählt wird nach der Lage auf dem Bildschirm."
      }
    }
  },
  {
    "kapitel": 1,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "knapper-vorrat",
      "title": "Die Treppe mit festen Befehlen",
      "description": "Sammle beide Karotten und geh die Treppe hinunter zur Fahne. Benutze genau 7-mal „vorwärts“, 3-mal „rechts drehen“, 3-mal „links drehen“ und 2-mal „sammeln“.",
      "concept": "Mit einer festen Zahl von Blöcken planen.",
      "difficulty": 3,
      "blocks": [
        "move",
        "left",
        "right",
        "collect"
      ],
      "solution": "vorwaerts()\nrechts()\nsammeln()\nvorwaerts()\nlinks()\nvorwaerts()\nrechts()\nvorwaerts()\nlinks()\nsammeln()\nvorwaerts()\nrechts()\nvorwaerts()\nlinks()\nvorwaerts()",
      "tips": [
        "Wie viele Stufen hat die Treppe, und wo liegt welche Karotte?",
        "Weil die Anzahl jedes Blocks feststeht, musst du die Drehungen vorher auf die Stufen verteilen.",
        "Beginne mit „vorwärts“ und „rechts drehen“; dann liegt die erste Karotte vor dir."
      ],
      "runden": [
        {
          "name": "Treppe",
          "karte": [
            "~~~~~~~",
            "~>.~~~~",
            "~~k.~~~",
            "~~~.k~~",
            "~~~~.F~",
            "~~~~~~~"
          ]
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "commands": {
          "move": 7,
          "left": 3,
          "right": 3,
          "collect": 2
        }
      },
      "version": 1,
      "check": {
        "prompt": "Warum musst du die Drehungen vorher einplanen?",
        "answer": "Weil ihre Anzahl genau feststeht.",
        "distractors": [
          "Weil sie nicht als Blöcke zählen.",
          "Weil übrige Drehungen von selbst laufen."
        ],
        "explanation": "Die Blockzahlen sind fest. Eine Drehung an der falschen Stelle führt auf ein anderes Feld, und am Ende fehlt vielleicht ein Block.",
        "misconception": "Die Reihenfolge der Blöcke ist bei fester Anzahl beliebig."
      }
    }
  },
  {
    "kapitel": 2,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "erste-bruecke-ohne-schleife",
      "title": "Der kleine Bach",
      "description": "Vor Nutrotto liegt Wasser mit Schilf. „Brücke bauen“ legt dort eine Brücke auf das Feld vor {ihm}. Baue sie und geh zur Fahne.",
      "concept": "Erst bauen, dann über das Wasser gehen.",
      "difficulty": 1,
      "blocks": [
        "move",
        "build"
      ],
      "solution": "bauen()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Was liegt direkt vor Nutrotto: Land oder Wasser mit Schilf?",
        "„Brücke bauen“ wirkt auf das Feld vor Nutrotto; erst danach ist das Wasserfeld begehbar.",
        "Setze „Brücke bauen“ als ersten Block und geh dann auf das neue Feld."
      ],
      "runden": [
        {
          "name": "Kleiner Bach",
          "karte": [
            "~~~~~",
            "~>=F~",
            "~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 3,
              "z": 1
            },
            "collected": "all",
            "built": "all"
          }
        }
      ],
      "version": 1,
      "check": {
        "prompt": "Auf welches Feld legt „Brücke bauen“ die Brücke?",
        "answer": "Auf das Schilffeld direkt vor Nutrotto.",
        "distractors": [
          "Auf das Feld, auf dem Nutrotto gerade steht.",
          "Auf alle Wasserfelder im Garten zugleich."
        ],
        "explanation": "Der Block wirkt nach vorne. Nur am Schilf entsteht eine Brücke; danach kann Nutrotto das Wasserfeld betreten.",
        "misconception": "Bauen wirkt auf das eigene Feld oder auf alle Wasserfelder."
      }
    }
  },
  {
    "kapitel": 2,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "bruecke-bleibt-stehen",
      "title": "Die Brücke sinkt",
      "description": "Eine Brücke sinkt, sobald Nutrotto sie verlässt. Hole die Karotte hinter dem Wasser und geh zurück zur Fahne.",
      "concept": "Die Brücke sinkt nach dem Überqueren.",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "collect",
        "build"
      ],
      "solution": "bauen()\nvorwaerts()\nsammeln()\nvorwaerts()\nlinks()\nlinks()\nbauen()\nvorwaerts()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Wo liegt die Fahne, wenn Nutrotto die Karotte gesammelt hat: vor oder hinter {ihm}?",
        "Die Brücke trägt nur bis zum nächsten Feld; für den Rückweg ist das Wasser wieder offen.",
        "Baue zuerst die Brücke und sammle dann die Karotte auf der anderen Seite."
      ],
      "runden": [
        {
          "name": "Brücke und zurück",
          "karte": [
            "~~~~~~~",
            "~F>=k~~",
            "~~~~~~~"
          ]
        }
      ],
      "version": 1,
      "check": {
        "prompt": "Warum reicht eine Brücke für diesen Weg nicht?",
        "answer": "Die erste Brücke sinkt, sobald Nutrotto sie verlässt.",
        "distractors": [
          "Eine Brücke lässt sich nur in eine Richtung betreten.",
          "Das Wasserfeld ist auf dem Rückweg breiter als vorher."
        ],
        "explanation": "Die Schilfbrücke trägt nur einmal. Sobald Nutrotto sie verlässt, ist das Wasserfeld wieder zu; der Rückweg braucht eine neue Brücke.",
        "misconception": "Eine gebaute Brücke bleibt für immer stehen."
      }
    }
  },
  {
    "kapitel": 2,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "erste-fehlerstelle",
      "title": "Knapp daneben",
      "description": "Das Programm soll Nutrotto zur Fahne bringen, aber {er} kommt woanders an. Genau ein Block ist falsch: Finde ihn und repariere ihn.",
      "concept": "Die erste falsche Stelle im Programm finden.",
      "difficulty": 1,
      "blocks": [
        "move",
        "left"
      ],
      "solution": "vorwaerts()\nvorwaerts()\nlinks()\nvorwaerts()\nvorwaerts()\nlinks()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Bis zu welchem Block läuft Nutrotto so, wie du es selbst planen würdest?",
        "Plane den Weg zur Fahne zuerst selbst und vergleiche ihn Block für Block mit dem Programm.",
        "Zähle die Felder zwischen den beiden Ecken und vergleiche sie mit den Blöcken „vorwärts“ zwischen den beiden Drehungen."
      ],
      "runden": [
        {
          "name": "Ein Feld zu weit",
          "karte": [
            "~~~~~",
            "~...~",
            "~F..~",
            "~~~.~",
            "~>..~",
            "~~~~~"
          ]
        }
      ],
      "starter": "vorwaerts()\nvorwaerts()\nlinks()\nvorwaerts()\nvorwaerts()\nvorwaerts()\nlinks()\nvorwaerts()\nvorwaerts()",
      "version": 2,
      "check": {
        "prompt": "Wo steckt im Startprogramm die erste falsche Stelle?",
        "answer": "Nach der 1. Ecke ist ein „vorwärts“ zu viel.",
        "distractors": [
          "Die erste Drehung kommt schon ein ganzes Feld zu früh.",
          "Am Ende fehlt eine Drehung nach links."
        ],
        "explanation": "Von der ersten zur zweiten Ecke sind es zwei Felder. Das Programm geht drei Felder und biegt deshalb zu weit oben ab.",
        "misconception": "Die Fehlerstelle ist immer am Ende, wo man den Fehler sieht."
      },
      "ablenker": [
        "left"
      ],
      "requirements": {
        "editLimit": 1
      }
    }
  },
  {
    "kapitel": 2,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "debug-bruecke-fehlt",
      "title": "Kurz vor dem Ziel",
      "description": "Das Programm kommt nicht bis zur Fahne. Ergänze genau einen Block.",
      "concept": "Einen fehlenden Block ergänzen.",
      "difficulty": 1,
      "blocks": [
        "move",
        "build"
      ],
      "solution": "vorwaerts()\nbauen()\nvorwaerts()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Wo bleibt Nutrotto stehen, wenn du das Startprogramm laufen lässt?",
        "Vor dem Wasser fehlt ein Block; dieser Block wirkt auf das Feld vor Nutrotto.",
        "Füge den fehlenden Block direkt vor dem Wasserfeld ein."
      ],
      "runden": [
        {
          "name": "Bach ohne Brücke",
          "karte": [
            "~~~~~~~",
            "~>.=.F~",
            "~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "editLimit": 1
      },
      "starter": "vorwaerts()\nvorwaerts()\nvorwaerts()\nvorwaerts()",
      "version": 1,
      "check": {
        "prompt": "Welcher Block fehlt im Startprogramm?",
        "answer": "„Brücke bauen“ direkt vor dem Wasser.",
        "distractors": [
          "Noch ein „vorwärts“ ganz am Ende.",
          "Ein „vorwärts“ direkt vor dem Wasser."
        ],
        "explanation": "Ohne Brücke ist das Wasserfeld nicht begehbar. Der Block „Brücke bauen“ legt die Brücke auf das Feld vor Nutrotto.",
        "misconception": "Mehr „vorwärts“ löst das Problem am Wasser."
      }
    }
  },
  {
    "kapitel": 2,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "debug-drehung-karotten",
      "title": "Verlaufen",
      "description": "Sammle beide Karotten und erreiche die Fahne. Genau ein Block im Programm ist falsch: Finde ihn und ändere nur diesen.",
      "concept": "Eine falsche Drehung austauschen.",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "right",
        "collect"
      ],
      "solution": "vorwaerts()\nsammeln()\nvorwaerts()\nlinks()\nvorwaerts()\nsammeln()\nvorwaerts()\nrechts()\nvorwaerts()\nvorwaerts()\nlinks()\nvorwaerts()",
      "tips": [
        "Bis wohin stimmt der Weg, und ab welchem Feld läuft Nutrotto falsch?",
        "Geh das Programm mit „Einzelschritt“ durch und prüfe nach jeder Drehung, wohin {er} schaut.",
        "Alle drei Drehungen gehören zu einer Ecke. Vergleiche an jeder Ecke die Drehung mit der Richtung, in die der Weg weiterführt."
      ],
      "runden": [
        {
          "name": "Drei Ecken",
          "karte": [
            "~~~~~~~",
            "~~~~~F~",
            "~..k..~",
            "~.~.~~~",
            "~>.k~~~",
            "~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "editLimit": 1
      },
      "starter": "vorwaerts()\nsammeln()\nvorwaerts()\nlinks()\nvorwaerts()\nsammeln()\nvorwaerts()\nlinks()\nvorwaerts()\nvorwaerts()\nlinks()\nvorwaerts()",
      "version": 2,
      "check": {
        "prompt": "Warum stimmen nach einer falschen Drehung auch die nächsten Schritte nicht?",
        "answer": "Sie gehen dann von der falschen Richtung aus.",
        "distractors": [
          "Nutrotto führt danach keine Blöcke mehr aus.",
          "Eine Drehung verschiebt die Fahne im Garten."
        ],
        "explanation": "„vorwärts“ geht immer in Blickrichtung. Ist die falsch, landet Nutrotto auf anderen Feldern, obwohl die späteren Blöcke stimmen.",
        "misconception": "Ein Fehler betrifft nur den einen Block."
      },
      "ablenker": [
        "right"
      ]
    }
  },
  {
    "kapitel": 2,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "debug-bruecke-zu-spaet",
      "title": "Zwei Bäche",
      "description": "Nutrotto soll über beide Bäche zur Fahne, aber unterwegs geht etwas schief. Sage vor jedem „Einzelschritt“ voraus, wo {er} steht und wohin {er} schaut, und repariere den Fehler.",
      "concept": "Ort und Blickrichtung Schritt für Schritt verfolgen.",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "build"
      ],
      "solution": "vorwaerts()\nbauen()\nvorwaerts()\nvorwaerts()\nlinks()\nvorwaerts()\nbauen()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Bis zu welchem Block läuft alles so, wie du es vorhersagst?",
        "Schreibe nach jedem Block Feld und Blickrichtung auf. Prüfe an jedem Bach, wo {er} beim Bauen steht.",
        "Sieh dir den zweiten Bach an: Was ist vor {ihm}, wenn {er} den nächsten Schritt macht?"
      ],
      "runden": [
        {
          "name": "Zwei Bäche",
          "karte": [
            "~~~~~~",
            "~~~~F~",
            "~~~~=~",
            "~~~~.~",
            "~>.=.~",
            "~~~~~~"
          ]
        }
      ],
      "requirements": {
        "editLimit": 2
      },
      "starter": "vorwaerts()\nbauen()\nvorwaerts()\nvorwaerts()\nlinks()\nvorwaerts()\nvorwaerts()\nbauen()\nvorwaerts()",
      "version": 2,
      "check": {
        "prompt": "Wo steht {er} nach den ersten fünf Blöcken und wohin schaut {er}?",
        "answer": "Drei Felder vom Start, Blick zum 2. Bach.",
        "distractors": [
          "Vier Felder vom Start, mit Blick zum 2. Bach.",
          "Direkt vor dem 2. Bach, mit Blick zu diesem Bach."
        ],
        "explanation": "Die ersten fünf Blöcke sind „vorwärts“, „Brücke bauen“, zweimal „vorwärts“ und „links drehen“. Nur „vorwärts“ bringt {ihn} ein Feld weiter, also sind es drei Felder.",
        "misconception": "Bauen und Drehen bewegen Nutrotto auch ein Feld weiter."
      }
    }
  },
  {
    "kapitel": 2,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "debug-karotten-zielzustand",
      "title": "Fahne erreicht, trotzdem falsch",
      "description": "Das Programm bringt Nutrotto zur Fahne, tritt aber beide Karotten platt. Ergänze genau zwei Blöcke „sammeln“.",
      "concept": "Ort und gesammelte Karotten zählen beide.",
      "difficulty": 2,
      "blocks": [
        "move",
        "collect"
      ],
      "solution": "sammeln()\nvorwaerts()\nvorwaerts()\nsammeln()\nvorwaerts()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Wie viele Karotten liegen am Weg, und wo muss Nutrotto stehen, um sie zu sammeln?",
        "Die Fahne allein reicht nicht; beide Karotten müssen vor dem Überqueren geerntet werden.",
        "Setze ein „sammeln“ direkt vor das erste „vorwärts“."
      ],
      "runden": [
        {
          "name": "Karotten am Weg",
          "karte": [
            "~~~~~~~~",
            "~>k.k.F~",
            "~~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "editLimit": 2
      },
      "starter": "vorwaerts()\nvorwaerts()\nvorwaerts()\nvorwaerts()\nvorwaerts()",
      "version": 1,
      "check": {
        "prompt": "Warum reicht es nicht, nur die Fahne zu erreichen?",
        "answer": "Zum Ziel gehören auch beide gesammelten Karotten.",
        "distractors": [
          "Die Fahne erscheint erst, wenn alles gesammelt ist.",
          "Die Karotten liegen weit hinter der Fahne."
        ],
        "explanation": "Das Ziel prüft den Ort und die gesammelten Karotten. Wer über eine Karotte läuft, tritt sie platt; deshalb muss „sammeln“ davor stehen.",
        "misconception": "Die Fahne ist das einzige Ziel."
      }
    }
  },
  {
    "kapitel": 2,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "debug-ernte-am-bach",
      "title": "Ernte am Bach, aber falsch",
      "description": "Nutrotto soll beide Karotten sammeln und zur Fahne gehen, im Programm stecken drei Fehler. Ändere höchstens drei Stellen. Verfolge es mit „Einzelschritt“ und achte auf zertretene Karotten.",
      "concept": "Fehler im Einzelschritt finden.",
      "difficulty": 3,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "build"
      ],
      "solution": "sammeln()\nvorwaerts()\nvorwaerts()\nbauen()\nvorwaerts()\nvorwaerts()\nsammeln()\nvorwaerts()\nvorwaerts()\nlinks()\nvorwaerts()",
      "tips": [
        "Bei welchem Block geht zum ersten Mal etwas schief?",
        "Geh mit „Einzelschritt“ Block für Block durch: Wird eine Karotte platt, oder steht {er} vor Wasser?",
        "Prüfe zuerst die Stelle vor dem Wasserfeld mit Schilf: Fehlt dort ein Block?"
      ],
      "runden": [
        {
          "name": "Ernte am Bach",
          "karte": [
            "~~~~~~~~~",
            "~~~~~~~F~",
            "~>k.=.k.~",
            "~~~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "editLimit": 3
      },
      "starter": "sammeln()\nvorwaerts()\nvorwaerts()\nvorwaerts()\nvorwaerts()\nvorwaerts()\nvorwaerts()\nrechts()\nvorwaerts()",
      "version": 1,
      "check": {
        "prompt": "Woran erkennst du im Einzelschritt einen Fehler, bevor eine Meldung kommt?",
        "answer": "Eine Karotte wird dabei platt getreten.",
        "distractors": [
          "Im Programm sind noch viele Blöcke übrig.",
          "Nutrotto hält nach jedem Block kurz an."
        ],
        "explanation": "Beim „Einzelschritt“ siehst du, bei welchem Block etwas schiefgeht. Eine plattgetretene Karotte wird sonst erst viel später gemeldet.",
        "misconception": "Jeder Fehler wird genau dort gemeldet, wo er passiert."
      },
      "ablenker": [
        "right"
      ]
    }
  },
  {
    "kapitel": 2,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "bachlandschaft",
      "title": "Die Bachlandschaft",
      "description": "Sammle die drei Karotten und geh zur Fahne. Am Schilf kannst du eine Brücke bauen, um den Fels musst du außen herum.",
      "concept": "Brücke, Umweg und Ernte in einem Plan.",
      "difficulty": 3,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "build"
      ],
      "solution": "sammeln()\nvorwaerts()\nvorwaerts()\nbauen()\nvorwaerts()\nvorwaerts()\nsammeln()\nvorwaerts()\nrechts()\nvorwaerts()\nlinks()\nvorwaerts()\nsammeln()\nvorwaerts()\nvorwaerts()\nlinks()\nvorwaerts()",
      "tips": [
        "Wo liegt welche der drei Karotten: vor dem Wasserfeld mit Schilf, dahinter oder am Fels?",
        "Der Umweg um den Fels führt an der dritten Karotte vorbei.",
        "Sammle zuerst die erste Karotte und baue dann am Wasserfeld mit Schilf."
      ],
      "runden": [
        {
          "name": "Bachlandschaft",
          "karte": [
            "~~~~~~~~~~~",
            "~>k.=.k#~F~",
            "~~~~~~..k.~",
            "~~~~~~~~~~~"
          ]
        }
      ],
      "version": 1,
      "rolle": "transfer",
      "check": {
        "prompt": "Wozu führt dich der Umweg um den Fels außerdem?",
        "answer": "Er führt zur dritten Karotte.",
        "distractors": [
          "Er führt zu einem zweiten Bach.",
          "Er führt direkt auf die Fahne."
        ],
        "explanation": "Der Fels blockiert den direkten Weg. Der Umweg führt außen herum und bringt Nutrotto zur dritten Karotte.",
        "misconception": "Vor jedem Hindernis hilft eine Brücke."
      }
    }
  },
  {
    "kapitel": 2,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "bruecke-ohne-umweg",
      "title": "Bach oder Umweg?",
      "description": "Sammle die drei Karotten und erreiche die Fahne, über die Brücken oder außen herum. Du hast höchstens 14 Schritte; Drehen, Sammeln und Bauen zählen als Schritt.",
      "concept": "Kurzer Weg oder Umweg?",
      "difficulty": 3,
      "blocks": [
        "move",
        "collect",
        "build"
      ],
      "solution": "vorwaerts()\nbauen()\nvorwaerts()\nsammeln()\nvorwaerts()\nbauen()\nvorwaerts()\nsammeln()\nvorwaerts()\nbauen()\nvorwaerts()\nsammeln()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Wie viele Schritte kostet der Weg mit den drei Brücken?",
        "Zähle beide Wege getrennt; jeder Schritt, jede Brücke und jedes Sammeln zählt mit.",
        "Programmiere zuerst den Weg, den du für kürzer hältst, und prüfe die Schrittgrenze."
      ],
      "runden": [
        {
          "name": "Drei Bäche",
          "karte": [
            "~~~~~~~~~~~",
            "~>.=k=k=kF~",
            "~.........~",
            "~~~~~~~~~~~"
          ]
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "maxActions": 14
      },
      "version": 1,
      "check": {
        "prompt": "Welcher Weg passt in 14 Schritte?",
        "answer": "Der direkte Weg über die Brücken.",
        "distractors": [
          "Der Umweg, weil {er} dort nichts baut.",
          "Beide, denn sie sind gleich lang."
        ],
        "explanation": "Drei Brücken, drei Mal Sammeln und die Schritte bis zur Fahne ergeben genau 14. Der Weg außen herum ist länger und überschreitet die Grenze.",
        "misconception": "Der Weg ohne Bauen ist immer der kürzere."
      }
    }
  },
  {
    "kapitel": 2,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "debug-insel-zwei-fehler",
      "title": "Drei Fehler hintereinander",
      "description": "Nutrotto soll alle drei Karotten sammeln und zur Fahne gehen. Im Programm stecken drei Fehler; ändere höchstens drei Stellen und prüfe jede mit „Einzelschritt“.",
      "concept": "Auch ein Block zu viel ist ein Fehler.",
      "difficulty": 4,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "build"
      ],
      "solution": "sammeln()\nvorwaerts()\nsammeln()\nvorwaerts()\nvorwaerts()\nvorwaerts()\nrechts()\nvorwaerts()\nbauen()\nvorwaerts()\nlinks()\nvorwaerts()\nsammeln()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Bei welchem Block geht zum ersten Mal etwas schief?",
        "Ein Fehler kann ein Block zu viel, ein falscher Block oder ein fehlender Block sein. Prüfe nach jeder Änderung neu.",
        "Schau bei jedem „sammeln“, ob wirklich eine Karotte vor {ihm} liegt, und zähle am Ende die Schritte bis zur Fahne."
      ],
      "runden": [
        {
          "name": "Langer Weg",
          "karte": [
            "~~~~~~~~~~",
            "~>kk..~~~~",
            "~~~~~.~~~~",
            "~~~~~=.kF~",
            "~~~~~~~~~~"
          ]
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "editLimit": 3
      },
      "starter": "sammeln()\nvorwaerts()\nsammeln()\nvorwaerts()\nvorwaerts()\nsammeln()\nvorwaerts()\nrechts()\nvorwaerts()\nbauen()\nvorwaerts()\nrechts()\nvorwaerts()\nsammeln()\nvorwaerts()",
      "version": 2,
      "check": {
        "prompt": "Wo steht {er} nach „vorwärts“, „links drehen“, „links drehen“, „vorwärts“?",
        "answer": "Wieder auf dem Startfeld, Blick zurück.",
        "distractors": [
          "Zwei Felder nach dem Start, Blick wie vorher.",
          "Auf dem Startfeld, Blick wie am Anfang."
        ],
        "explanation": "Zwei Linksdrehungen sind eine Kehrtwende. Das zweite „vorwärts“ führt deshalb zurück auf das Startfeld, und {er} schaut in die Gegenrichtung.",
        "misconception": "Nach Drehungen geht „vorwärts“ weiter in die alte Richtung."
      },
      "ablenker": [
        "left",
        "right"
      ]
    }
  },
  {
    "kapitel": 3,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "immer-wieder",
      "title": "Vier Karotten im Takt",
      "description": "„wiederhole … mal“ führt die Blöcke darin mehrmals aus. Sammle die vier Karotten bis zur Fahne mit höchstens vier Blöcken.",
      "concept": "Gleiche Blöcke mit einer Wiederholung mehrmals ausführen.",
      "difficulty": 1,
      "blocks": [
        "move",
        "collect",
        "repeat"
      ],
      "solution": "for _ in range(4):\n    sammeln()\n    vorwaerts()",
      "tips": [
        "Wie viele Karotten liegen bis zur Fahne?",
        "Jedes Mal, wenn die Wiederholung läuft, sammelt Nutrotto eine Karotte und geht ein Feld. Überlege, wie viele Male bis zur Fahne nötig sind.",
        "Setze als Erstes den Block „sammeln“ in die Wiederholung."
      ],
      "runden": [
        {
          "name": "Originalwelt",
          "karte": [
            "~~~~~~~",
            "~~~~~~~",
            "~~~~~~~",
            "~>kkkf~",
            "~~~~~~~",
            "~~~~~~~",
            "~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "maxBlocks": 4
      },
      "version": 1,
      "check": {
        "prompt": "Wie oft muss die Wiederholung laufen?",
        "answer": "Viermal",
        "distractors": [
          "Dreimal",
          "Fünfmal"
        ],
        "explanation": "Vier Karotten liegen auf dem Weg. Bei jedem Durchlauf sammelt Nutrotto eine Karotte und geht ein Feld; nach vier Durchläufen steht {er} auf der Fahne.",
        "misconception": "Die Wiederholung zählt nur die Karotten, nicht die Schritte."
      }
    }
  },
  {
    "kapitel": 3,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "bruecken-steg",
      "title": "Der breite Bach",
      "description": "Vor Nutrotto liegen vier Wasserfelder mit Schilf, und jede Brücke sinkt hinter {ihm}. Sammle die Karotte dahinter und geh zur Fahne, mit höchstens 7 Blöcken.",
      "concept": "Bauen und Gehen wiederholen.",
      "difficulty": 2,
      "blocks": [
        "move",
        "collect",
        "build",
        "repeat"
      ],
      "solution": "for _ in range(4):\n    bauen()\n    vorwaerts()\nsammeln()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Was passiert mit der Brücke, wenn Nutrotto das nächste Feld betritt?",
        "Für jedes Wasserfeld brauchst du eine neue Brücke; Bauen und Gehen gehören zusammen.",
        "Setze „Brücke bauen“ als ersten Block in die Wiederholung."
      ],
      "runden": [
        {
          "name": "Vier Wasserfelder",
          "karte": [
            "~~~~~~~~~",
            "~>====kF~",
            "~~~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "types": [
          "repeat",
          "build"
        ],
        "maxBlocks": 7
      },
      "version": 1,
      "check": {
        "prompt": "Warum steht „Brücke bauen“ mit in der Wiederholung?",
        "answer": "Jedes Wasserfeld braucht seine eigene, neue Brücke.",
        "distractors": [
          "Eine Brücke reicht jeweils nur bis zur Mitte.",
          "Nutrotto muss sich nach jedem Bauen wieder neu ausrichten."
        ],
        "explanation": "Die Schilfbrücke trägt nur einmal. Nach jedem Feld ist das nächste Wasserfeld wieder offen; deshalb wechseln sich Bauen und Gehen ab.",
        "misconception": "Eine Brücke bleibt für alle Wasserfelder liegen."
      }
    }
  },
  {
    "kapitel": 3,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "zick-zack",
      "title": "Im Zickzack",
      "description": "Der Weg zur Fahne besteht aus gleichen Teilstücken. Finde eines und wiederhole es, mit höchstens 8 Blöcken.",
      "concept": "Ein ganzes Teilstück wiederholen.",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "right",
        "repeat"
      ],
      "solution": "for _ in range(3):\n    vorwaerts()\n    vorwaerts()\n    links()\n    vorwaerts()\n    rechts()",
      "tips": [
        "Wo endet das erste Teilstück, und ab wo wiederholt sich der Weg?",
        "Ein Teilstück führt geradeaus, um eine Ecke und wieder zurück in die alte Blickrichtung.",
        "Plane nur bis zu der Stelle, an der {er} wieder geradeaus wie am Start weiterlaufen kann. Wie oft kommt dieses Stück vor?"
      ],
      "runden": [
        {
          "name": "Drei gleiche Ecken",
          "karte": [
            "~~~~~~~~~",
            "~~~~~~~F~",
            "~~~~~...~",
            "~~~...~~~",
            "~>..~~~~~",
            "~~~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "types": [
          "repeat"
        ],
        "maxBlocks": 8
      },
      "version": 1,
      "check": {
        "prompt": "Warum gehören beide Drehungen in die Wiederholung?",
        "answer": "Damit das nächste Teilstück richtig beginnt.",
        "distractors": [
          "Weil eine Drehung sonst nur einmal wirkt.",
          "Weil jede Wiederholung zwei Drehungen braucht."
        ],
        "explanation": "Jedes Teilstück beginnt mit Blick nach rechts. Die Linksdrehung führt um die Ecke, die Rechtsdrehung stellt die Blickrichtung für das nächste Teilstück wieder her.",
        "misconception": "Nur die geraden Felder gehören in die Wiederholung."
      },
      "ablenker": [
        "left",
        "right"
      ]
    }
  },
  {
    "kapitel": 3,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "jungtiere-ins-nest",
      "title": "Jungtiere ins Nest",
      "description": "„sammeln“ setzt das Jungtier unter Nutrotto auf {sein}en Rücken, „ablegen“ lädt im Nest alle ab. Bringe die drei Jungtiere ins Nest hinter dem Start, mit höchstens acht Blöcken.",
      "concept": "Hinweg und Rückweg mit je einer Wiederholung.",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "collect",
        "putDown",
        "repeat"
      ],
      "solution": "for _ in range(3):\n    vorwaerts()\n    sammeln()\nlinks()\nlinks()\nfor _ in range(4):\n    vorwaerts()\nablegen()",
      "tips": [
        "Wo liegt das Nest, wenn Nutrotto bei den Jungtieren ist?",
        "Für den Hinweg und den Rückweg brauchst du je eine eigene Wiederholung.",
        "Dreh dich nach dem letzten Jungtier zweimal nach links, dann liegt das Nest vor dir."
      ],
      "runden": [
        {
          "name": "Drei Jungtiere",
          "karte": [
            "~~~~~~~",
            "~N>123~",
            "~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": "all"
          }
        }
      ],
      "requirements": {
        "types": [
          "repeat"
        ],
        "maxBlocks": 8
      },
      "version": 1,
      "check": {
        "prompt": "Warum musst du dich vor dem Rückweg umdrehen?",
        "answer": "Nutrotto läuft immer nur in {sein}e Blickrichtung.",
        "distractors": [
          "„ablegen“ wirkt erst nach zwei Drehungen.",
          "Die Jungtiere fallen sonst beim Laufen vom Rücken."
        ],
        "explanation": "Nutrotto geht immer vorwärts. Das Nest liegt hinter Nutrotto, deshalb dreht {er} sich zweimal nach links und geht zurück.",
        "misconception": "„ablegen“ wirkt auf das Feld vor Nutrotto."
      }
    }
  },
  {
    "kapitel": 3,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "karotten-und-jungtiere",
      "title": "Ernte mit Begleitung",
      "description": "Sammle alle Karotten und bringe die Jungtiere ins Nest, mit höchstens sieben Blöcken. Karotten sammelt {er} vom Feld davor, Jungtiere vom eigenen Feld.",
      "concept": "Karotte und Jungtier in einem Teilstück.",
      "difficulty": 2,
      "blocks": [
        "move",
        "collect",
        "putDown",
        "repeat"
      ],
      "solution": "for _ in range(3):\n    sammeln()\n    vorwaerts()\n    vorwaerts()\n    sammeln()\nvorwaerts()\nablegen()",
      "tips": [
        "Was liegt jeweils zwischen einer Karotte und dem nächsten Jungtier?",
        "Fasse eine Karotte und ein Jungtier zu einem Teilstück zusammen; dieses Teilstück wiederholst du dreimal.",
        "Beginne das Teilstück mit „sammeln“ für die Karotte vor Nutrotto."
      ],
      "runden": [
        {
          "name": "Abwechselnd",
          "karte": [
            "~~~~~~~~~~",
            "~>k1k2k3N~",
            "~~~~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "collected": "all",
            "babiesInNest": "all"
          }
        }
      ],
      "requirements": {
        "types": [
          "repeat"
        ],
        "maxBlocks": 7
      },
      "version": 1,
      "check": {
        "prompt": "Was gehört in ein Teilstück der Wiederholung?",
        "answer": "Je eine Karotte und ein Jungtier.",
        "distractors": [
          "Alle Karotten, aber noch kein Jungtier.",
          "Alle Jungtiere und der Weg zum Nest."
        ],
        "explanation": "Die Karotte liegt jeweils vor dem Jungtier. Ein Teilstück erntet eine Karotte, geht zwei Felder und nimmt das Jungtier dort auf.",
        "misconception": "Karotten und Jungtiere brauchen getrennte Wiederholungen."
      }
    }
  },
  {
    "kapitel": 3,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "jungtiere-zwei-fahrten",
      "title": "Fünf Jungtiere, drei Plätze",
      "description": "Auf Nutrottos Rücken passen nur drei Jungtiere. Bringe alle fünf ins Nest hinter dem Start, mit höchstens 22 Blöcken.",
      "concept": "Zwei Fahrten mit Wiederholungen.",
      "difficulty": 3,
      "blocks": [
        "move",
        "left",
        "collect",
        "putDown",
        "repeat"
      ],
      "solution": "for _ in range(3):\n    vorwaerts()\n    sammeln()\nlinks()\nlinks()\nfor _ in range(4):\n    vorwaerts()\nablegen()\nlinks()\nlinks()\nfor _ in range(5):\n    vorwaerts()\nsammeln()\nvorwaerts()\nsammeln()\nlinks()\nlinks()\nfor _ in range(6):\n    vorwaerts()\nablegen()",
      "tips": [
        "Wie viele Jungtiere bleiben nach der ersten Fahrt übrig?",
        "Plane zwei Fahrten; auf der zweiten Fahrt ist der Weg bis zum letzten Jungtier länger.",
        "Beginne die erste Fahrt bei den ersten drei Jungtieren und sammle jedes, sobald Nutrotto darauf steht."
      ],
      "runden": [
        {
          "name": "Fünf Jungtiere",
          "karte": [
            "~~~~~~~~~",
            "~N>12345~",
            "~~~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": "all"
          }
        }
      ],
      "requirements": {
        "types": [
          "repeat"
        ],
        "maxBlocks": 22
      },
      "version": 1,
      "check": {
        "prompt": "Warum reicht eine Fahrt nicht?",
        "answer": "Auf Nutrottos Rücken passen höchstens drei Jungtiere.",
        "distractors": [
          "In das Nest passen höchstens drei auf einmal.",
          "Nutrotto muss nach drei Schritten jedes Mal umkehren."
        ],
        "explanation": "Der Rücken fasst höchstens drei Jungtiere. Für die restlichen zwei braucht Nutrotto eine zweite Fahrt.",
        "misconception": "Der Rücken fasst alle fünf Jungtiere."
      }
    }
  },
  {
    "kapitel": 3,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "jungtiere-hinter-dem-bach",
      "title": "Drei Jungtiere hinter dem Bach",
      "description": "Zwischen Nest und Jungtieren liegt ein Bach, und die Brücke sinkt nach jedem Übergang. Bringe alle drei Jungtiere ins Nest, mit höchstens 14 Blöcken.",
      "concept": "Hin und zurück über den Bach.",
      "difficulty": 3,
      "blocks": [
        "move",
        "left",
        "collect",
        "build",
        "putDown",
        "repeat"
      ],
      "solution": "bauen()\nvorwaerts()\nfor _ in range(3):\n    vorwaerts()\n    sammeln()\nlinks()\nlinks()\nfor _ in range(2):\n    vorwaerts()\nbauen()\nfor _ in range(3):\n    vorwaerts()\nablegen()",
      "tips": [
        "Was liegt zwischen dem Nest und den Jungtieren?",
        "Die Brücke sinkt; baue sie auf dem Hinweg und noch einmal auf dem Rückweg.",
        "Baue zuerst die Brücke und geh dann auf das Wasserfeld."
      ],
      "runden": [
        {
          "name": "Ein Bach",
          "karte": [
            "~~~~~~~~",
            "~N>=123~",
            "~~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": "all"
          }
        }
      ],
      "requirements": {
        "types": [
          "repeat",
          "build"
        ],
        "maxBlocks": 14
      },
      "version": 1,
      "check": {
        "prompt": "Warum brauchst du auf dem Rückweg wieder eine Brücke?",
        "answer": "Die erste Brücke ist nach dem Übergang gesunken.",
        "distractors": [
          "Die Brücke reicht nur bis zur Mitte des Bachs.",
          "Mit Jungtieren braucht man eine breitere Brücke."
        ],
        "explanation": "Die Schilfbrücke trägt nur einmal. Auf dem Rückweg liegt dasselbe Wasserfeld wieder vor Nutrotto, deshalb baut {er} erneut.",
        "misconception": "Die Brücke bleibt für den Rückweg stehen."
      }
    }
  },
  {
    "kapitel": 3,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "jungtiere-ueber-den-bach",
      "title": "Der Rettungsplan klemmt",
      "description": "Alle drei Jungtiere sollen über den breiten Bach ins Nest. Im Programm stecken zwei Fehler: Finde sie mit „Einzelschritt“ und ändere höchstens zwei Stellen.",
      "concept": "Fehler in Wiederholungen finden.",
      "difficulty": 3,
      "blocks": [
        "move",
        "left",
        "collect",
        "build",
        "putDown",
        "repeat"
      ],
      "solution": "for _ in range(2):\n    bauen()\n    vorwaerts()\nfor _ in range(3):\n    vorwaerts()\n    sammeln()\nlinks()\nlinks()\nfor _ in range(2):\n    vorwaerts()\nfor _ in range(2):\n    bauen()\n    vorwaerts()\nfor _ in range(2):\n    vorwaerts()\nablegen()",
      "tips": [
        "Was fehlt am Ende, und wo bleibt Nutrotto hängen?",
        "Prüfe jede Wiederholung einzeln: Stimmt ihre Zahl, und steht alles in ihr, was bei jedem Durchlauf nötig ist?",
        "Vergleiche die Zahlen mit dem, was im Garten zu zählen ist, und die Bachüberquerung auf dem Rückweg mit der auf dem Hinweg."
      ],
      "runden": [
        {
          "name": "Breiter Bach",
          "karte": [
            "~~~~~~~~~",
            "~N>==123~",
            "~~~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": "all"
          }
        }
      ],
      "requirements": {
        "editLimit": 2
      },
      "version": 2,
      "check": {
        "prompt": "Woran erkennst du, dass eine Wiederholung zu selten läuft?",
        "answer": "Am Ende bleibt noch etwas zu tun übrig.",
        "distractors": [
          "Nutrotto läuft über das Ziel hinaus.",
          "Der erste Durchlauf wird übersprungen."
        ],
        "explanation": "Läuft eine Wiederholung einmal zu wenig, bleibt ein Teil der Arbeit liegen, hier ein Jungtier, und alle Schritte danach beginnen an der falschen Stelle.",
        "misconception": "Eine falsche Zahl fällt nur beim letzten Block auf."
      },
      "starter": "for _ in range(2):\n    bauen()\n    vorwaerts()\nfor _ in range(2):\n    vorwaerts()\n    sammeln()\nlinks()\nlinks()\nfor _ in range(2):\n    vorwaerts()\nfor _ in range(2):\n    vorwaerts()\nfor _ in range(2):\n    vorwaerts()\nablegen()"
    }
  },
  {
    "kapitel": 3,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "patrouille",
      "title": "Eine Runde Wache",
      "description": "Laufe einmal um den Platz zurück zur Fahne und schau am Ende nach rechts wie am Start. Nutze höchstens 7 Blöcke und 16 Schritte; jede Drehung zählt als Schritt.",
      "concept": "Vier gleiche Seiten mit einer Wiederholung.",
      "difficulty": 2,
      "blocks": [
        "move",
        "right",
        "repeat"
      ],
      "solution": "for _ in range(4):\n    vorwaerts()\n    vorwaerts()\n    vorwaerts()\n    rechts()",
      "tips": [
        "Wie oft musst du von einer Ecke zur nächsten vorwärts gehen?",
        "Nach drei Schritten vorwärts bist du an der nächsten Ecke; dort drehst du dich nach rechts.",
        "Setze in die Wiederholung zuerst zwei Blöcke „vorwärts“."
      ],
      "runden": [
        {
          "name": "Vier Seiten",
          "karte": [
            "~~~~~~",
            "~>...~",
            "~.~~.~",
            "~.~~.~",
            "~....~",
            "~~~~~~"
          ],
          "erwartet": {
            "position": {
              "x": 1,
              "z": 1
            },
            "collected": "all",
            "direction": 1,
            "visited": [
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
                "x": 4,
                "z": 2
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
                "x": 3,
                "z": 4
              },
              {
                "x": 2,
                "z": 4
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
              }
            ]
          }
        }
      ],
      "rolle": "transfer",
      "requirements": {
        "types": [
          "repeat"
        ],
        "maxActions": 16,
        "maxBlocks": 7
      },
      "starter": "for _ in range(4):\n    pass",
      "version": 1,
      "check": {
        "prompt": "Warum gehört die vierte Rechtsdrehung noch dazu?",
        "answer": "Damit {er} am Ende wieder wie am Start schaut.",
        "distractors": [
          "Weil damit eine fünfte Seite beginnt.",
          "Weil {er} sonst ein Feld zu weit läuft."
        ],
        "explanation": "Nach vier Seiten steht Nutrotto wieder am Start. Die vierte Drehung stellt die Blickrichtung nach rechts wieder her.",
        "misconception": "Die letzte Drehung ist überflüssig, sobald Nutrotto auf der Fahne steht."
      },
      "ablenker": [
        "right"
      ]
    }
  },
  {
    "kapitel": 3,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "jungtiere-treppe",
      "title": "Jungtiere auf der Treppe",
      "description": "Auf jeder der drei gleichen Stufen sitzt ein Jungtier. Bringe alle ins Nest, mit höchstens acht Blöcken.",
      "concept": "Eine ganze Stufe wiederholen.",
      "difficulty": 4,
      "blocks": [
        "move",
        "left",
        "right",
        "collect",
        "putDown",
        "repeat"
      ],
      "solution": "for _ in range(3):\n    vorwaerts()\n    sammeln()\n    links()\n    vorwaerts()\n    rechts()\nvorwaerts()\nablegen()",
      "tips": [
        "Wie viele Stufen hat die Treppe, und wo sitzt auf jeder Stufe das Jungtier?",
        "Eine Stufe endet erst, wenn Nutrotto wieder nach rechts schaut; bis dahin gehört alles in die Wiederholung.",
        "Setze zuerst „vorwärts“ und „sammeln“ in die Wiederholung."
      ],
      "runden": [
        {
          "name": "Treppe mit drei Stufen",
          "karte": [
            "~~~~~~~",
            "~~~~~~~",
            "~~~~.N~",
            "~~~.3~~",
            "~~.2~~~",
            "~>1~~~~",
            "~~~~~~~"
          ],
          "erwartet": {
            "position": false,
            "babiesInNest": "all"
          }
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "types": [
          "repeat"
        ],
        "maxBlocks": 8
      },
      "version": 1,
      "check": {
        "prompt": "Was gehört in die Wiederholung?",
        "answer": "Alle Befehle für eine ganze Stufe.",
        "distractors": [
          "Nur „vorwärts“ und „sammeln“.",
          "Nur die beiden Drehungen jeder Stufe."
        ],
        "explanation": "Jede Stufe hat denselben Weg: vorwärts, Jungtier aufnehmen, links drehen, vorwärts, rechts drehen. All das gehört in die Wiederholung.",
        "misconception": "Nur das Sammeln wird wiederholt."
      }
    }
  },
  {
    "kapitel": 3,
    "knobel": true,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "bruecken-runde",
      "title": "Hin und zurück über drei Bäche",
      "description": "Sammle auf dem Hinweg die drei Karotten und geh zurück zur Fahne hinter dem Start. Jede Brücke sinkt hinter Nutrotto; du hast höchstens 12 Blöcke.",
      "concept": "Hin und zurück mit zwei Wiederholungen.",
      "difficulty": 5,
      "blocks": [
        "move",
        "left",
        "collect",
        "build",
        "repeat"
      ],
      "solution": "for _ in range(3):\n    bauen()\n    vorwaerts()\n    sammeln()\n    vorwaerts()\nlinks()\nlinks()\nfor _ in range(3):\n    bauen()\n    vorwaerts()\n    vorwaerts()\nvorwaerts()",
      "tips": [
        "Wie viele Wasserfelder liegen zwischen Start und der letzten Karotte?",
        "Hin- und Rückweg sind fast gleich: Auf dem Rückweg fällt das Sammeln weg, dafür wird an jedem Wasserfeld neu gebaut.",
        "Beginne mit „Brücke bauen“ und „vorwärts“ in der ersten Wiederholung."
      ],
      "runden": [
        {
          "name": "Drei Bäche",
          "karte": [
            "~~~~~~~~~~",
            "~F>=k=k=k~",
            "~~~~~~~~~~"
          ]
        }
      ],
      "rolle": "herausforderung",
      "requirements": {
        "types": [
          "repeat",
          "build"
        ],
        "maxBlocks": 12
      },
      "version": 1,
      "check": {
        "prompt": "Was ist auf dem Rückweg anders als auf dem Hinweg?",
        "answer": "Nur das Sammeln der Karotten fällt weg.",
        "distractors": [
          "Die Brücken stehen dann noch.",
          "Es liegen andere Wasserfelder im Weg."
        ],
        "explanation": "Die Brücken sinken nach dem Überqueren. Der Rückweg führt über dieselben Wasserfelder, deshalb wird wieder gebaut; nur Karotten gibt es keine mehr.",
        "misconception": "Die Brücken bleiben für den Rückweg stehen."
      }
    }
  }
];
