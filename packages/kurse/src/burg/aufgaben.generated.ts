// Erzeugt von packages/crypto-castle/aufgaben.mjs, nicht von Hand ändern.
export interface BurgAufgabe { id: string; name: string; /** Schlösser und Wappen („frag:…“), die danach offen sind */ loest: string[]; freiwillig?: boolean }
/** k und g: Auswahl im Spiel; neu und ueben: geschätzte Minuten; fundstuecke: Nummern der Blätter zum Ausfüllen */
export interface BurgBereich { k: string; g: string; neu: number; ueben: number; fundstuecke: string[]; aufgaben: BurgAufgabe[] }
export const BURG_BEREICHE = {
  "burg-turm": {
    "k": "c12345",
    "g": "",
    "neu": 113,
    "ueben": 95,
    "fundstuecke": [
      "F1",
      "F2"
    ],
    "aufgaben": [
      {
        "id": "t1",
        "name": "Eisengitter",
        "loest": [
          "iron"
        ]
      },
      {
        "id": "c1",
        "name": "Kugelfeld",
        "loest": [
          "kugeln"
        ]
      },
      {
        "id": "cR",
        "name": "Emils Nachtbild",
        "loest": [
          "rolle"
        ]
      },
      {
        "id": "t2",
        "name": "Holztür",
        "loest": [
          "wood123"
        ]
      },
      {
        "id": "c2",
        "name": "ASCII-Orgel",
        "loest": [
          "orgel"
        ]
      },
      {
        "id": "c3",
        "name": "Buchstaben-Mobile",
        "loest": [
          "mobile"
        ]
      },
      {
        "id": "c4",
        "name": "Schachfeld und Brunnen",
        "loest": [
          "schach"
        ]
      },
      {
        "id": "c7",
        "name": "Der zerrissene Strichcode",
        "loest": [
          "strich"
        ]
      },
      {
        "id": "c5",
        "name": "Prüfrad",
        "loest": [
          "pruefrad"
        ]
      },
      {
        "id": "t3",
        "name": "Aufzug mit zwei Körben",
        "loest": [
          "tz"
        ]
      },
      {
        "id": "t5",
        "name": "Farbmischer",
        "loest": [
          "rgb"
        ]
      },
      {
        "id": "cW",
        "name": "Tribar-Wappen",
        "loest": [
          "frag:tribar"
        ]
      }
    ]
  },
  "burg-hof": {
    "k": "s12",
    "g": "",
    "neu": 110,
    "ueben": 96,
    "fundstuecke": [
      "F3",
      "F4"
    ],
    "aufgaben": [
      {
        "id": "s1",
        "name": "Riemen am Pfahl",
        "loest": [
          "gate894"
        ]
      },
      {
        "id": "s2",
        "name": "Kellertür",
        "loest": [
          "well"
        ]
      },
      {
        "id": "sP",
        "name": "Emils Maschine",
        "loest": [
          "strukto"
        ]
      },
      {
        "id": "s4",
        "name": "Schlüsselbund-Maschine",
        "loest": [
          "chest25"
        ]
      },
      {
        "id": "s5",
        "name": "Fünf Regale",
        "loest": [
          "regale"
        ]
      },
      {
        "id": "s7",
        "name": "Vier Burgen",
        "loest": [
          "burgen"
        ]
      },
      {
        "id": "b7",
        "name": "Werkbank zum Zählen",
        "loest": [
          "bench"
        ]
      },
      {
        "id": "b8",
        "name": "Eulentafel",
        "loest": [
          "owl"
        ]
      },
      {
        "id": "s10",
        "name": "Gutachten für Königin Anna",
        "loest": [
          "gutachten"
        ]
      },
      {
        "id": "sW",
        "name": "Eulen-Wappen",
        "loest": [
          "frag:eule"
        ]
      }
    ]
  },
  "burg-gruft": {
    "k": "a123",
    "g": "",
    "neu": 81,
    "ueben": 60,
    "fundstuecke": [
      "F5"
    ],
    "aufgaben": [
      {
        "id": "g1",
        "name": "Botenbahn",
        "loest": [
          "ivy"
        ]
      },
      {
        "id": "a1",
        "name": "Gitter im Mausoleum",
        "loest": [
          "gitter"
        ]
      },
      {
        "id": "g2",
        "name": "Emils Umladetisch",
        "loest": [
          "mitm"
        ]
      },
      {
        "id": "g3",
        "name": "Zeras Lichttisch",
        "loest": [
          "cert"
        ]
      },
      {
        "id": "g5",
        "name": "Hash-Mühle",
        "loest": [
          "altar"
        ]
      },
      {
        "id": "g4",
        "name": "Prüfpult und Torrad",
        "loest": [
          "sig"
        ]
      },
      {
        "id": "g7",
        "name": "Schwere Fracht",
        "loest": [
          "fracht"
        ]
      },
      {
        "id": "g6",
        "name": "Geisterprüfung",
        "loest": [
          "quiz"
        ]
      },
      {
        "id": "aW",
        "name": "Mond-Wappen",
        "loest": [
          "frag:mond"
        ]
      }
    ]
  },
  "burg-hoehle": {
    "k": "c12345-s12-a123-f2",
    "g": "csa",
    "neu": 40,
    "ueben": 40,
    "fundstuecke": [
      "F6"
    ],
    "aufgaben": [
      {
        "id": "hp1",
        "name": "Portal der Eule",
        "loest": [
          "p1"
        ]
      },
      {
        "id": "hp2",
        "name": "Portal des Tribars",
        "loest": [
          "p2"
        ]
      },
      {
        "id": "hp3",
        "name": "Portal des Mondes",
        "loest": [
          "p3"
        ]
      },
      {
        "id": "hP",
        "name": "Emils Prahlerei",
        "loest": [
          "prahl"
        ]
      },
      {
        "id": "h3",
        "name": "Strandorgel",
        "loest": [
          "chestB"
        ]
      },
      {
        "id": "h7",
        "name": "Berts Kahn",
        "loest": [
          "kahn"
        ]
      },
      {
        "id": "h4",
        "name": "Prüfrad der Schatzkiste",
        "loest": [
          "treasure"
        ]
      }
    ]
  }
} satisfies Record<string, BurgBereich>;
export type BurgBereichId = keyof typeof BURG_BEREICHE;
