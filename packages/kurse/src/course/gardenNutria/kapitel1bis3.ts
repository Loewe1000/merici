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
      "description": "Ein Programm besteht aus Blöcken; jeder Block ist ein Befehl für Nutrotto. Unter dem Block „Start“ hängst du die Befehle ein; am Start schaut {er} nach rechts. Die Fahne ist dein Ziel und liegt zwei Felder vor {ihm}. Das Spielfeld besteht aus Feldern; „vorwärts“ geht genau ein Feld.",
      "concept": "Ein Programm ist eine Folge von Befehlen.",
      "difficulty": 1,
      "blocks": [
        "move"
      ],
      "solution": "vorwaerts()\nvorwaerts()",
      "tips": [
        "Zähle die Felder zwischen Nutrotto und der Fahne. Wie viele Felder sind es?",
        "Jeder Block „vorwärts“ bewegt Nutrotto genau ein Feld. Überlege, wie oft du diesen Block deshalb brauchst.",
        "Hänge unter das vorhandene „vorwärts“ einen zweiten gleichen Block und drücke „Start“."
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
        "answer": "Genau ein Feld weiter in die Richtung, in die Nutrotto schaut.",
        "distractors": [
          "Bis zur Fahne, egal wie weit sie weg ist.",
          "Bis zum nächsten Hindernis, dann bleibt Nutrotto stehen."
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
      "description": "Bringe Nutrotto zur Fahne; sie liegt hinter einer Ecke, und am Start schaut {er} nach rechts. Im Startprogramm stehen „vorwärts“, „links drehen“ und ein zweites „vorwärts“. Ein Startprogramm ist ein Programm, das im Bereich „Programm“ steht; du änderst oder ergänzt es. Mit dem Knopf „Schritt“ führst du nur den nächsten Block aus. Sage zuerst voraus, wo {er} danach steht; das ist eine Vorhersage.",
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
        "Führe die drei Blöcke mit „Schritt“ aus und prüfe, ob Nutrotto schon auf der Fahne steht."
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
        "answer": "Nur die Blickrichtung; Nutrotto bleibt auf demselben Feld stehen.",
        "distractors": [
          "Nutrotto geht ein Feld nach links.",
          "Nutrotto dreht sich und geht gleichzeitig ein Feld weiter."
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
      "description": "Sammle die Karotte und gehe zur Fahne; am Start schaut {er} nach rechts. Die Karotte liegt zwei Felder vor {ihm}, die Fahne zwei Felder hinter der Karotte. „sammeln“ erntet die Karotte auf dem Feld direkt vor {ihm}; {er} bleibt davor stehen. Nutrotto tritt die Karotte platt, wenn {er} auf ihr Feld läuft.",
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
        "answer": "Direkt vor der Karotte, auf dem Feld davor.",
        "distractors": [
          "Auf dem Karottenfeld selbst.",
          "Zwei Felder vor der Karotte."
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
      "description": "Bringe Nutrotto zur Fahne; am Start schaut {er} nach rechts. Der Fels liegt direkt vor {ihm} auf dem Weg; die Fahne steht zwei Felder vor {ihm}. Ein Fels ist ein Feld, das Nutrotto nicht betreten kann. Die Reihe neben dem Fels ist frei; dort kommt {er} außen herum.",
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
        "Dreh dich zuerst nach links und geh ein Feld; die freie Reihe liegt dann rechts von dir."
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
        "answer": "Weil der Fels direkt auf dem Weg liegt und nicht betreten werden kann.",
        "distractors": [
          "Weil der Fels zu hoch für einen Sprung ist.",
          "Weil Nutrotto vor jedem Hindernis nach rechts drehen muss."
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
      "title": "Sammeln kommt zu spät",
      "description": "Bringe Nutrotto zur Fahne; sie liegt hinter einer Ecke, und am Start schaut {er} nach rechts. Die Karotte liegt direkt vor {ihm}. Im Startprogramm steht „sammeln“ erst nach dem ersten „vorwärts“; dann ist die Karotte schon plattgetreten. Ändere die Reihenfolge so, dass {er} zuerst sammelt und dann geht.",
      "concept": "Die Reihenfolge der Blöcke entscheidet.",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "collect"
      ],
      "solution": "sammeln()\nvorwaerts()\nlinks()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Wo liegt die Karotte, wenn Nutrotto am Start steht?",
        "Nach einem Schritt steht Nutrotto auf der Karotte; dann ist sie platt und „sammeln“ findet sie nicht mehr.",
        "Prüfe, was Nutrotto mit der Karotte macht, wenn {er} den ersten Block ausführt."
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
        "answer": "Weil es zuerst ein Feld vorwärts geht und die Karotte dabei platt tritt; danach steht keine Karotte mehr vor Nutrotto.",
        "distractors": [
          "Weil „sammeln“ erst nach einer Drehung funktioniert.",
          "Weil die Karotte hinter Nutrotto liegt."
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
      "description": "Sammle beide Karotten und gehe zur Fahne; sie liegt am Ende des Wegs. Die erste Karotte liegt direkt vor {ihm}; danach führt der Weg an einer Ecke nach links. Die zweite Karotte liegt hinter der Ecke wieder direkt vor {ihm}. Am Start schaut {er} nach rechts.",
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
        "answer": "Nach der ersten Karotte, an der Ecke des Wegs.",
        "distractors": [
          "Vor der ersten Karotte.",
          "Erst nach der zweiten Karotte."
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
      "title": "Slalom um die Felsen",
      "description": "Sammle die drei Karotten und gehe zur Fahne am Ende des Wegs; am Start schaut {er} nach rechts. Die erste Karotte liegt vor dem einzelnen Fels, die zweite dahinter. Danach kommt eine Mauer aus zwei Felsen; die dritte Karotte liegt auf dem längeren Umweg um die Mauer. Felsen kann Nutrotto nicht betreten; {er} muss außen herum.",
      "concept": "Felsen umgehen und dabei sammeln.",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "right",
        "collect"
      ],
      "solution": "sammeln()\nvorwaerts()\nlinks()\nvorwaerts()\nrechts()\nvorwaerts()\nvorwaerts()\nrechts()\nsammeln()\nvorwaerts()\nlinks()\nvorwaerts()\nrechts()\nvorwaerts()\nvorwaerts()\nlinks()\nvorwaerts()\nvorwaerts()\nlinks()\nvorwaerts()\nsammeln()\nvorwaerts()\nrechts()\nvorwaerts()",
      "tips": [
        "Wie viele Karotten liegen vor dem ersten Fels, wie viele hinter der Mauer?",
        "Der einzelne Fels ist ein Feld breit, die Mauer zwei; der zweite Umweg ist länger.",
        "Sammle zuerst die Karotte vor dem einzelnen Fels und geh dann um den Fels herum."
      ],
      "runden": [
        {
          "name": "Slalom",
          "karte": [
            "~~~~~~~~~~",
            "~~...~~~~~",
            "~>k#k.#kF~",
            "~~~~~.#.~~",
            "~~~~~...~~",
            "~~~~~~~~~~"
          ]
        }
      ],
      "version": 1,
      "check": {
        "prompt": "Warum ist der zweite Umweg länger als der erste?",
        "answer": "Weil dort eine Mauer aus zwei Felsen steht; Nutrotto muss weiter außen herumgehen.",
        "distractors": [
          "Weil dort ein Wasserfeld mit Schilf liegt.",
          "Weil die Fahne hinter der Mauer steht."
        ],
        "explanation": "Der einzelne Fels braucht nur einen kleinen Bogen. Die Mauer aus zwei Felsen ist breiter, deshalb liegt der Weg um sie herum weiter außen.",
        "misconception": "Beide Felsen brauchen denselben Umweg."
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
      "description": "Sammle alle vier Karotten auf dem Rundweg. Nutrotto startet in einer Ecke und schaut nach rechts. Die Fahne steht auf dem Startfeld; kehre nach einem ganzen Rundgang dorthin zurück. Der Weg hat vier Seiten und vier Ecken.",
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
        "prompt": "Warum steht Nutrotto am Ende wieder auf dem Startfeld?",
        "answer": "Weil der Weg einmal im Kreis führt und Nutrotto nach vier Seiten wieder am Startfeld ankommt.",
        "distractors": [
          "Weil die Fahne auf der letzten Ecke des Wegs liegt.",
          "Weil Nutrotto nach zwei Seiten umdreht."
        ],
        "explanation": "Der Rundweg hat vier Seiten. Wenn Nutrotto alle vier Seiten gegangen ist, steht Nutrotto wieder auf dem Startfeld, auf dem die Fahne wartet.",
        "misconception": "Die Fahne liegt am Ende eines geraden Wegs, nicht am Start."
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
      "description": "Erreiche die Fahne in jeder der drei Welten; sie liegt jeweils am Ende des Wegs. Nutrotto steht jedes Mal woanders und schaut in eine andere Richtung. Mit dem Knopf „Neue Welt“ bekommst du eine andere Welt; dein Programm bleibt. Dein Plan muss in allen drei Welten funktionieren.",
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
        "prompt": "Warum funktioniert derselbe Plan in allen drei Welten?",
        "answer": "Weil der Plan nur Nutrottos Sicht nutzt, nicht die Lage auf dem Bildschirm.",
        "distractors": [
          "Weil die Fahne in allen Welten an derselben Bildschirmstelle steht.",
          "Weil Nutrotto in allen Welten nach rechts schaut."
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
      "description": "Sammle nur die erste, die dritte und die vierte Karotte auf dem Weg, in Gehrichtung gezählt. Die anderen drei Karotten musst du nicht sammeln; du darfst sie platt treten. Am Start schaut {er} nach rechts. Sobald die drei richtigen gesammelt sind, ist das Ziel erreicht; wo Nutrotto danach steht, ist egal. Du darfst höchstens 13 Schritte machen.",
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
        "prompt": "Welche Karotten musst du sammeln?",
        "answer": "Die 1., die 3. und die 4. Karotte in Gehrichtung; die anderen nicht.",
        "distractors": [
          "Alle sechs Karotten auf dem Weg.",
          "Nur die ersten drei Karotten."
        ],
        "explanation": "Gezählt wird in der Reihenfolge, in der Nutrotto an den Karotten vorbeikommt. Die zweite, fünfte und sechste Karotte bleiben ungeerntet.",
        "misconception": "Jede Karotte auf dem Weg muss gesammelt werden."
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
      "description": "Sammle die zwei Karotten und gehe die Treppe hinunter zur Fahne am Fuß der Treppe; am Start schaut {er} nach rechts. Benutze genau 7 Blöcke „vorwärts“, 3 „rechts drehen“, 3 „links drehen“ und 2 „sammeln“. Die Karotten liegen auf zwei verschiedenen Stufen.",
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
        "prompt": "Warum musst du die Drehungen vor dem Programmieren einplanen?",
        "answer": "Weil genau 3 „rechts drehen“ und 3 „links drehen“ erlaubt sind; jede muss an der richtigen Stufe stehen.",
        "distractors": [
          "Weil Drehungen keine Blöcke zählen.",
          "Weil die Drehungen sonst am Ende übrig bleiben."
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
      "description": "Baue mit dem Block „Brücke bauen“ eine Brücke über das Wasserfeld mit Schilf direkt vor Nutrotto; am Start schaut {er} nach rechts. Auf einem Wasserfeld kann {er} nicht gehen; Schilf am Rand zeigt, wo Bauen klappt. Gehe über die Brücke und erreiche die Fahne auf der anderen Seite. Die Brücke sinkt, sobald {er} sie verlässt; für diesen Weg reicht eine Brücke.",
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
        "answer": "Auf das Wasserfeld direkt vor Nutrotto, wenn dort Schilf wächst.",
        "distractors": [
          "Auf Nutrottos eigenes Feld.",
          "Auf jedes Wasserfeld im Garten auf einmal."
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
      "description": "Hole die Karotte hinter dem Wasserfeld mit Schilf und gehe zurück zur Fahne; am Start schaut {er} nach rechts. Die Fahne liegt ein Feld hinter dem Start. Die Brücke sinkt, sobald Nutrotto sie verlässt; auf dem Rückweg musst du sie deshalb neu bauen.",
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
        "answer": "Weil sie hinter Nutrotto sinkt; auf dem Rückweg muss {er} sie über das Wasserfeld neu bauen.",
        "distractors": [
          "Weil die Brücke nur für den Hinweg gebaut werden kann.",
          "Weil das Wasserfeld auf dem Rückweg breiter ist."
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
      "title": "Der erste falsche Befehl",
      "description": "Bringe Nutrotto zur Fahne; am Start schaut {er} nach rechts. Der Weg führt zwei Felder vorwärts und dann an einer Ecke nach links zur Fahne. Im Startprogramm steht: „vorwärts“, „links drehen“, „vorwärts“, „vorwärts“. Die Fehlerstelle ist der erste Block, der nicht zum Weg passt; finde sie und repariere sie.",
      "concept": "Die erste falsche Stelle im Programm finden.",
      "difficulty": 1,
      "blocks": [
        "move",
        "left"
      ],
      "solution": "vorwaerts()\nvorwaerts()\nlinks()\nvorwaerts()",
      "tips": [
        "An welcher Stelle biegt der Weg nach links ab: nach dem ersten oder nach dem zweiten Feld?",
        "Vergleiche den Plan Block für Block mit dem Weg; der erste Unterschied ist die Fehlerstelle.",
        "Prüfe, ob Nutrotto nach dem ersten „vorwärts“ schon an der Ecke steht."
      ],
      "runden": [
        {
          "name": "Zu früh abgebogen",
          "karte": [
            "~~~~~",
            "~~~F~",
            "~>..~",
            "~~~~~"
          ]
        }
      ],
      "starter": "vorwaerts()\nlinks()\nvorwaerts()\nvorwaerts()",
      "version": 1,
      "check": {
        "prompt": "Welcher Block ist die erste Fehlerstelle?",
        "answer": "Der zweite Block „links drehen“; der Block kommt ein Feld zu früh.",
        "distractors": [
          "Der erste Block „vorwärts“.",
          "Der dritte Block „vorwärts“."
        ],
        "explanation": "Nach einem Feld ist Nutrotto noch nicht an der Ecke. Nutrotto muss erst das zweite Feld vorwärts gehen, dann nach links drehen.",
        "misconception": "Die Fehlerstelle ist dort, wo das Programm sichtbar scheitert."
      },
      "ablenker": [
        "left"
      ]
    }
  },
  {
    "kapitel": 2,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "debug-bruecke-fehlt",
      "title": "Eine Brücke fehlt",
      "description": "Das Startprogramm führt Nutrotto bis an das Wasserfeld mit Schilf, baut aber keine Brücke; am Start schaut {er} nach rechts. Ergänze genau einen Block „Brücke bauen“ an der richtigen Stelle, damit {er} zur Fahne kommt. Die Fahne steht hinter dem Wasser.",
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
        "answer": "„Brücke bauen“; der Block muss vor dem Schritt auf das Wasserfeld stehen.",
        "distractors": [
          "Ein zweites „vorwärts“.",
          "„links drehen“."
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
      "title": "Die falsche Ecke",
      "description": "Sammle beide Karotten und erreiche die Fahne; am Start schaut {er} nach rechts. Im Startprogramm dreht Nutrotto an der Ecke in die falsche Richtung. Suche die falsche Drehung und ändere genau diesen einen Block. Die erste Karotte liegt vor der Ecke, die zweite danach; die Fahne steht am Ende des Wegs.",
      "concept": "Eine falsche Drehung austauschen.",
      "difficulty": 2,
      "blocks": [
        "move",
        "left",
        "right",
        "collect"
      ],
      "solution": "vorwaerts()\nsammeln()\nvorwaerts()\nlinks()\nvorwaerts()\nsammeln()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Wohin führt der Weg nach der ersten Karotte: weiter vorwärts oder nach links?",
        "Eine falsche Drehung verschiebt alle folgenden Schritte; suche die erste Abweichung.",
        "Prüfe den Block nach dem zweiten „vorwärts“: Welche Drehung steht dort?"
      ],
      "runden": [
        {
          "name": "Ecke nach oben",
          "karte": [
            "~~~~~~",
            "~~~F~~",
            "~~~k~~",
            "~~~.~~",
            "~>.k~~",
            "~~~~~~"
          ]
        }
      ],
      "requirements": {
        "editLimit": 1
      },
      "starter": "vorwaerts()\nsammeln()\nvorwaerts()\nrechts()\nvorwaerts()\nsammeln()\nvorwaerts()\nvorwaerts()",
      "version": 1,
      "check": {
        "prompt": "Welche Drehung gehört an die Ecke?",
        "answer": "„links drehen“; der Weg führt nach der ersten Karotte nach links weiter.",
        "distractors": [
          "„rechts drehen“.",
          "Gar keine Drehung."
        ],
        "explanation": "Mit „rechts drehen“ schaut Nutrotto in die falsche Richtung und erreicht die zweite Karotte nicht. Nach der ersten Karotte liegt der Weg links.",
        "misconception": "Die Blickrichtung ist für den weiteren Weg egal."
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
      "title": "Die Brücke kommt zu spät",
      "description": "Im Startprogramm stehen „vorwärts“ und „Brücke bauen“ in der falschen Reihenfolge; am Start schaut {er} nach rechts. Notiere nach jedem Block, wo Nutrotto steht und ob die Brücke schon da ist. Finde die erste Zeile, in der Ort und Brücke nicht zusammenpassen, und tausche die beiden Blöcke. Die Fahne steht hinter dem Wasser.",
      "concept": "Ort und Brücke Schritt für Schritt mitschreiben.",
      "difficulty": 2,
      "blocks": [
        "move",
        "build"
      ],
      "solution": "bauen()\nvorwaerts()\nvorwaerts()\nvorwaerts()\nvorwaerts()",
      "tips": [
        "Wo steht Nutrotto nach dem ersten Block, und ist die Brücke dann schon da?",
        "Schreibe für jeden Block auf: Feld und ob die Brücke schon da ist. Die erste unpassende Zeile zeigt den Fehler.",
        "Vergleiche die ersten beiden Blöcke: Welcher muss vor dem ersten Schritt kommen?"
      ],
      "runden": [
        {
          "name": "Reihenfolge am Wasser",
          "karte": [
            "~~~~~~~",
            "~>=..F~",
            "~~~~~~~"
          ]
        }
      ],
      "requirements": {
        "editLimit": 2
      },
      "starter": "vorwaerts()\nbauen()\nvorwaerts()\nvorwaerts()\nvorwaerts()",
      "version": 1,
      "check": {
        "prompt": "Welche zwei Blöcke musst du tauschen?",
        "answer": "Das erste „vorwärts“ und „Brücke bauen“.",
        "distractors": [
          "„Brücke bauen“ und das zweite „vorwärts“.",
          "Das erste und das letzte „vorwärts“."
        ],
        "explanation": "Nutrotto steht am Start direkt vor dem Wasser. Die Brücke muss vor dem ersten Schritt gebaut werden, sonst kommt {er} am Wasser nicht weiter.",
        "misconception": "Die Reihenfolge ist egal, weil beide Blöcke im Programm stehen."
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
      "description": "Das Startprogramm bringt Nutrotto zur Fahne, geht aber über beide Karotten hinweg und tritt sie platt; am Start schaut {er} nach rechts. Ergänze genau zwei Blöcke „sammeln“ an den richtigen Stellen, damit {er} beide Karotten erntet und trotzdem zur Fahne kommt. Die Fahne steht am Ende des Wegs.",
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
        "answer": "Weil auch beide Karotten gesammelt werden müssen; die Fahne allein erfüllt das Ziel nicht.",
        "distractors": [
          "Weil die Fahne erst nach dem Sammeln erscheint.",
          "Weil die Karotten hinter der Fahne liegen."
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
      "description": "Nutrotto soll beide Karotten sammeln und zur Fahne hinter der Ecke gehen; am Start schaut {er} nach rechts. Im Startprogramm stecken drei Fehler. Ändere höchstens drei Stellen. Starte nach jeder Änderung neu und lies die Rückmeldung; sie zeigt den nächsten Fehler.",
      "concept": "Fehler nacheinander beheben.",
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
        "Wo hält das Startprogramm zum ersten Mal an?",
        "Behebe immer nur den ersten Fehler und starte neu; der nächste wird erst dann sichtbar.",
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
        "prompt": "Warum sollst du nach jeder Änderung neu starten?",
        "answer": "Weil die Rückmeldung immer den ersten Fehler zeigt, der Nutrotto gerade aufhält.",
        "distractors": [
          "Weil die Rückmeldung sonst den letzten Fehler zeigt.",
          "Weil du sonst zu viele Blöcke benutzt."
        ],
        "explanation": "Behebe zuerst den Fehler, bei dem das Programm stehen bleibt. Danach zeigt die Rückmeldung den nächsten solchen Fehler; am Ende prüfst du, ob eine Karotte fehlt.",
        "misconception": "Alle Fehler lassen sich auf einmal finden, ohne neu zu starten."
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
      "description": "Sammle die drei Karotten und erreiche die Fahne am Ende des Wegs; am Start schaut {er} nach rechts. Eine Karotte liegt vor dem Wasserfeld mit Schilf, eine dahinter und die dritte auf dem längeren Umweg um den Fels. Baue am Schilf eine Brücke und gehe um den Fels herum.",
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
        "prompt": "Warum gehst du beim Fels auf den längeren Umweg?",
        "answer": "Weil der Fels nicht begehbar ist und auf diesem Umweg die dritte Karotte liegt.",
        "distractors": [
          "Weil dort das Wasserfeld mit Schilf ist.",
          "Weil die Fahne auf dem Umweg steht."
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
      "description": "Sammle die drei Karotten und erreiche die Fahne am Ende; am Start schaut {er} nach rechts. Du darfst höchstens 14 Schritte machen. Nutrotto kann an jedem der drei Wasserfelder mit Schilf eine Brücke bauen oder auf dem längeren Weg außen herumgehen.",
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
        "answer": "Der direkte Weg über die drei Brücken; der längere Weg außen herum braucht mehr Schritte.",
        "distractors": [
          "Der längere Weg, weil dieser Weg ohne Bauen auskommt.",
          "Beide Wege sind gleich lang."
        ],
        "explanation": "Drei Brücken und die Schritte bis zur Fahne ergeben genau 14. Der Weg außen herum ist länger und überschreitet die Grenze.",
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
      "description": "Nutrotto soll alle drei Karotten sammeln und zur Fahne hinter der Ecke gehen; am Start schaut {er} nach rechts. Im Startprogramm stecken drei Fehler. Ändere höchstens drei Stellen; das Programm darf höchstens 17 Blöcke haben. Starte nach jeder Änderung neu und lies die Rückmeldung.",
      "concept": "Fehler von vorne nach hinten beheben.",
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
        "Wo bleibt das Startprogramm zuerst stehen?",
        "Behebe einen Fehler, starte neu und lies die nächste Rückmeldung.",
        "Prüfe zuerst die Stelle vor dem Wasserfeld mit Schilf."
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
        "editLimit": 3,
        "maxBlocks": 17
      },
      "starter": "sammeln()\nvorwaerts()\nvorwaerts()\nvorwaerts()\nvorwaerts()\nrechts()\nvorwaerts()\nvorwaerts()\nrechts()\nvorwaerts()\nsammeln()\nvorwaerts()\nvorwaerts()",
      "version": 1,
      "check": {
        "prompt": "Warum suchst du die Fehler von vorne nach hinten?",
        "answer": "Weil die Rückmeldung immer den ersten Fehler zeigt, der Nutrotto gerade aufhält.",
        "distractors": [
          "Weil du sonst den Überblick über die Blockzahl verlierst.",
          "Weil die Rückmeldung sonst alle Fehler gleichzeitig zeigt."
        ],
        "explanation": "Behebe zuerst den Fehler, bei dem das Programm stehen bleibt. Danach zeigt die Rückmeldung den nächsten solchen Fehler; am Ende prüfst du, ob eine Karotte fehlt.",
        "misconception": "Man muss alle Fehler gleichzeitig erkennen."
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
      "description": "Sammle vier Karotten und gehe zur Fahne am Ende der Reihe; am Start schaut {er} nach rechts. Die vierte Karotte liegt auf der Fahne. Der Block „wiederhole … mal“ führt die Blöcke darin mehrmals aus; das nennt man eine Wiederholung. Nutze eine Wiederholung und höchstens vier Blöcke.",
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
        "answer": "Viermal, für vier Karotten und vier Felder bis zur Fahne.",
        "distractors": [
          "Dreimal, weil die Fahne schon zählt.",
          "Fünfmal, weil Nutrotto am Start steht."
        ],
        "explanation": "Vier Karotten liegen auf dem Weg. Jedes Mal, wenn die Wiederholung läuft, sammelt Nutrotto eine Karotte und geht ein Feld; nach vier Malen steht Nutrotto auf der Fahne.",
        "misconception": "Die Wiederholung zählt nur die Karotten, nicht die Schritte."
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
      "description": "Bringe Nutrotto zur Fahne am Ende des Wegs; am Start schaut {er} nach rechts. Der Weg besteht aus drei gleichen Teilstücken. Ein Teilstück: zwei Felder vorwärts, links drehen, ein Feld vorwärts, rechts drehen. Am Ende jedes Teilstücks schaut Nutrotto wieder nach rechts. Nutze „wiederhole … mal“ und höchstens 8 Blöcke.",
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
        "Wie viele gleiche Teilstücke hat der Weg, und woran erkennst du den Anfang eines Teilstücks?",
        "Achte darauf, wo ein Teilstück beginnt und endet: Am Anfang und am Ende schaut Nutrotto gleich.",
        "Setze zuerst zwei Blöcke „vorwärts“ in die Wiederholung."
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
      "starter": "for _ in range(3):\n    vorwaerts()",
      "version": 1,
      "check": {
        "prompt": "Warum gehören beide Drehungen in die Wiederholung?",
        "answer": "Weil Nutrotto am Anfang des nächsten Teilstücks wieder nach rechts schauen muss; sonst beginnt es in die falsche Richtung.",
        "distractors": [
          "Weil die Linksdrehung sonst nur einmal vorkommt.",
          "Weil sonst die Wiederholung zu kurz ist."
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
      "id": "bruecken-steg",
      "title": "Der breite Bach",
      "description": "Gehe über vier Wasserfelder mit Schilf, sammle die Karotte dahinter und erreiche die Fahne; am Start schaut {er} nach rechts. Die Brücke sinkt, sobald Nutrotto sie verlässt; baue deshalb vor jedem Schritt eine neue Brücke. Nutze eine Wiederholung und höchstens 7 Blöcke.",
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
        "answer": "Weil jede Brücke hinter Nutrotto sinkt und jedes der vier Wasserfelder eine neue Brücke braucht.",
        "distractors": [
          "Weil eine Brücke nur bis zur Mitte reicht.",
          "Weil Nutrotto nach jedem Bauen eine Drehung braucht."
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
      "id": "jungtiere-ins-nest",
      "title": "Jungtiere ins Nest",
      "description": "Bringe die drei Jungtiere ins Nest; am Start schaut {er} nach rechts. Sie sitzen nebeneinander am Weg; das Nest liegt direkt hinter dem Start. „sammeln“ nimmt das Jungtier auf, auf dem {er} steht, und setzt es auf den Rücken (höchstens 3); „ablegen“ setzt im Nest alle wieder ab. Nutze höchstens acht Blöcke.",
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
        "answer": "Weil das Nest hinter dem Start liegt und Nutrotto nur in Blickrichtung gehen kann.",
        "distractors": [
          "Weil „ablegen“ nur nach einer Drehung funktioniert.",
          "Weil die Jungtiere sonst vom Rücken fallen."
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
      "description": "Sammle alle drei Karotten und bringe die drei Jungtiere ins Nest; am Start schaut {er} nach rechts. Karotten und Jungtiere liegen abwechselnd am Weg; das Nest steht am Ende. In jedem Teilstück sammelst du eine Karotte und nimmst ein Jungtier auf. Wiederhole dieses Teilstück dreimal und nutze höchstens sieben Blöcke.",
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
        "answer": "Eine Karotte sammeln, zwei Felder vorwärts gehen und das nächste Jungtier aufnehmen.",
        "distractors": [
          "Nur eine Karotte sammeln.",
          "Nur ein Jungtier aufnehmen."
        ],
        "explanation": "Die Karotte liegt jeweils vor dem Jungtier. Ein Teilstück bringt Nutrotto von einer Karotte zum nächsten Jungtier.",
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
      "description": "Bringe alle fünf Jungtiere ins Nest; am Start schaut {er} nach rechts. Auf Nutrottos Rücken ist Platz für drei; also brauchst du zwei Fahrten. Das Nest liegt direkt hinter dem Start. „ablegen“ setzt im Nest alle Jungtiere ab. Nutze Wiederholungen und höchstens 22 Blöcke.",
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
        "answer": "Weil auf den Rücken nur drei Jungtiere passen und fünf zu holen sind.",
        "distractors": [
          "Weil das Nest nur drei Jungtiere aufnimmt.",
          "Weil Nutrotto nach drei Schritten umkehren muss."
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
      "description": "Bringe die drei Jungtiere ins Nest; am Start schaut {er} nach rechts. Zwischen Nest und Jungtieren liegt ein Wasserfeld mit Schilf. Die Brücke sinkt hinter Nutrotto; auf dem Rückweg musst du sie neu bauen. Das Nest liegt direkt hinter dem Start. Nutze Wiederholungen und höchstens 14 Blöcke.",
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
        "answer": "Weil die Brücke sinkt, sobald Nutrotto sie verlässt; das Wasserfeld ist dann wieder zu.",
        "distractors": [
          "Weil die Brücke nur bis zur Mitte des Wassers reicht.",
          "Weil das Nest hinter dem Wasser liegt."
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
      "title": "Jungtiere über den Bach",
      "description": "Hole alle fünf Jungtiere ins Nest; am Start schaut {er} nach rechts. Zwischen Nest und Jungtieren liegt ein Wasserfeld mit Schilf. Auf den Rücken passen drei; du brauchst also zwei Fahrten. Die Brücke sinkt nach jedem Übergang und muss neu gebaut werden. Das Nest liegt direkt hinter dem Start; nutze Wiederholungen und höchstens 34 Blöcke.",
      "concept": "Zwei Fahrten mit Hin- und Rückweg.",
      "difficulty": 4,
      "blocks": [
        "move",
        "left",
        "collect",
        "build",
        "putDown",
        "repeat"
      ],
      "solution": "bauen()\nvorwaerts()\nfor _ in range(3):\n    vorwaerts()\n    sammeln()\nlinks()\nlinks()\nfor _ in range(2):\n    vorwaerts()\nbauen()\nfor _ in range(3):\n    vorwaerts()\nablegen()\nlinks()\nlinks()\nvorwaerts()\nbauen()\nvorwaerts()\nfor _ in range(3):\n    vorwaerts()\nfor _ in range(2):\n    vorwaerts()\n    sammeln()\nlinks()\nlinks()\nfor _ in range(4):\n    vorwaerts()\nbauen()\nfor _ in range(3):\n    vorwaerts()\nablegen()",
      "tips": [
        "Wie viele Fahrten brauchst du bei fünf Jungtieren und drei Rückenplätzen?",
        "Auf jeder Fahrt baust du die Brücke hin und zurück neu.",
        "Beginne mit der ersten Fahrt: Brücke bauen, dann über das Wasser."
      ],
      "runden": [
        {
          "name": "Jenseits des Bachs",
          "karte": [
            "~~~~~~~~~~",
            "~N>=12345~",
            "~~~~~~~~~~"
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
        "maxBlocks": 34
      },
      "version": 1,
      "check": {
        "prompt": "Wie oft baust du die Brücke insgesamt?",
        "answer": "Viermal: auf jeder der zwei Fahrten einmal hin und einmal zurück.",
        "distractors": [
          "Zweimal, einmal pro Fahrt.",
          "Dreimal, weil die letzte Fahrt am Nest endet."
        ],
        "explanation": "Die Brücke sinkt nach jedem Übergang. Zwei Fahrten mit je einem Hin- und Rückweg brauchen deshalb vier Brücken.",
        "misconception": "Eine Brücke bleibt für beide Fahrten."
      }
    }
  },
  {
    "kapitel": 3,
    "doc": {
      "format": 1,
      "welt": "garten",
      "id": "patrouille",
      "title": "Eine Runde Wache",
      "description": "Laufe einmal außen um den quadratischen Platz und kehre zum Startfeld zurück; dort steht die Fahne. Von Ecke zu Ecke gehst du 3-mal vorwärts. Nutrotto startet in einer Ecke und schaut nach rechts. Nutze eine Wiederholung, höchstens 7 Blöcke und höchstens 16 Schritte; jede Drehung zählt mit. Am Ende schaut {er} wieder nach rechts.",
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
        "answer": "Weil Nutrotto am Ende wieder nach rechts schauen soll; die Fahne verlangt auch die Blickrichtung.",
        "distractors": [
          "Weil die vierte Drehung eine weitere Seite beginnt.",
          "Weil Nutrotto ohne die Drehung ein Feld weitergeht."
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
      "description": "Bringe die drei Jungtiere ins Nest am Ende der Treppe; am Start schaut {er} nach rechts. Auf jeder Stufe sitzt eins. Die drei Stufen sind gleich aufgebaut; wiederhole deshalb eine ganze Stufe. Nutze höchstens acht Blöcke.",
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
        "answer": "Eine ganze Stufe: vorwärts, Jungtier aufnehmen, links drehen, vorwärts, rechts drehen.",
        "distractors": [
          "Nur „vorwärts“ und „sammeln“.",
          "Nur die beiden Drehungen."
        ],
        "explanation": "Jede Stufe hat denselben Weg. Die Wiederholung muss deshalb alle Schritte einer Stufe enthalten, nicht nur das Sammeln.",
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
      "description": "Sammle auf dem Hinweg drei Karotten; hinter jedem Wasserfeld mit Schilf liegt eine. Gehe dann zurück zur Fahne hinter dem Start; am Start schaut {er} nach rechts. Die Brücke sinkt hinter Nutrotto; auf dem Rückweg musst du jedes Wasserfeld neu überbrücken. Nutze zwei Wiederholungen und höchstens 12 Blöcke.",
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
        "prompt": "Warum sind Hin- und Rückweg fast gleich aufgebaut?",
        "answer": "Weil auf dem Rückweg dieselben drei Wasserfelder liegen und jede Brücke neu gebaut werden muss.",
        "distractors": [
          "Weil auf dem Rückweg andere Wasserfelder liegen.",
          "Weil die Brücken auf dem Rückweg schon gebaut sind."
        ],
        "explanation": "Die Brücken sinken nach dem Überqueren. Der Rückweg führt über dieselben Wasserfelder, deshalb braucht jedes wieder eine Brücke.",
        "misconception": "Die Brücken bleiben für den Rückweg stehen."
      }
    }
  }
];
