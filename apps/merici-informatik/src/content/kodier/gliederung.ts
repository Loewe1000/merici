/**
 * Gliederung der Übungen nach Büchern, Kapiteln und Unterkapiteln (nach dem Kerncurriculum
 * Informatik). Reine Daten. Die ids sind stabil und werden gespeichert: nie umbenennen, nie neu nummerieren, nur
 * Unterkapitel am Ende eines Kapitels und Kapitel am Ende eines Buchs anhängen.
 *
 * Ein Katalogeintrag gehört mit seinem Feld `ort` (id eines Unterkapitels, z. B. `jg9-1-1`) hierher. Eintragslisten
 * stehen je Kapitel in `kapitel/`. Unterkapitel ohne Übung und Bücher ohne Übung zeigt die Oberfläche nicht.
 *
 * Das Buch `codier` ist die Einführungsphase (Jahrgang 11). Sein Kapitel 1 „Kodierungen“ besteht aus den zehn
 * ursprünglichen Unterkapiteln `codier-1-1` bis `codier-1-10` (Einträge ohne `ort`, siehe `KODIER_ABSCHNITTE` in defs.ts);
 * die neuen Unterkapitel ab `codier-1-11` stehen hier.
 */

export interface GliederungUnterkapitel {
  /** z. B. `jg9-1-1` */
  id: string;
  /** z. B. „1.1“ */
  nummer: string;
  titel: string;
}

export interface GliederungKapitel {
  /** z. B. `jg9-1` */
  id: string;
  nummer: string;
  titel: string;
  unterkapitel: readonly GliederungUnterkapitel[];
}

export interface GliederungBuch {
  id: string;
  titel: string;
  /** Jahrgang: 9, 10, 11 (Einführungsphase), 12 (Q1), 13 (Q2) */
  grade: number;
  kapitel: readonly GliederungKapitel[];
}

/** Unterkapitel eines Kapitels aus den Titeln: Nummer „K.n“ und id `<Kapitel-id>-n` */
function unter(kapitelId: string, kapitelNummer: string, titel: readonly string[], ab = 1): GliederungUnterkapitel[] {
  return titel.map((t, i) => ({ id: `${kapitelId}-${ab + i}`, nummer: `${kapitelNummer}.${ab + i}`, titel: t }));
}

function kapitel(id: string, nummer: string, titel: string, unterkapitel: readonly string[], ab = 1): GliederungKapitel {
  return { id, nummer, titel, unterkapitel: unter(id, nummer, unterkapitel, ab) };
}

export const GLIEDERUNG: readonly GliederungBuch[] = [
  {
    id: "jg9",
    titel: "Jahrgang 9",
    grade: 9,
    kapitel: [
      kapitel("jg9-1", "1", "Informatiksysteme", ["Hardware und ihre Aufgaben", "EVA-Prinzip", "Ein- und Ausgabegeräte"]),
      kapitel("jg9-2", "2", "Algorithmen", ["Grundbausteine benennen", "Programme ausführen", "Programme überprüfen", "Variablen und Wertzuweisung"]),
      kapitel("jg9-3", "3", "Sensoren und Aktoren", ["Sensor, Verarbeitung, Aktor", "Sensorwerte auswerten", "Steuerprogramme lesen"]),
    ],
  },
  {
    id: "jg10",
    titel: "Jahrgang 10",
    grade: 10,
    kapitel: [
      kapitel("jg10-1", "1", "Algorithmen vertiefen", ["Struktogramme lesen und zeichnen", "Struktogramm und Programm", "Systematisch testen", "Abläufe in Teilschritte gliedern"]),
      kapitel("jg10-2", "2", "Netzwerke und Internet", [
        "Komponenten eines Netzwerks",
        "Dezentraler Aufbau",
        "Kommunikationswege",
        "Lokales Netz entwerfen",
        "Lokal oder verteilt",
        "Information und Daten",
      ]),
      kapitel("jg10-3", "3", "Internet und Datenschutz", [
        "Suchanfragen",
        "Seriosität von Quellen",
        "Soziale Netzwerke",
        "Datenmissbrauch",
        "Sichere Kommunikation",
        "Recht und Datenschutz",
      ]),
    ],
  },
  {
    id: "codier",
    titel: "Einführungsphase",
    grade: 11,
    kapitel: [
      // Die zehn ursprünglichen Unterkapitel (codier-1-1 bis codier-1-10) baut defs.ts aus KODIER_ABSCHNITTE; hier die neuen
      kapitel("codier-1", "1", "Kodierungen", ["Lauflängenkodierung", "Huffman-Kodierung", "Strichcodes und QR-Codes", "Hamming-Code", "Komponenten eines Informatiksystems"], 11),
      kapitel("codier-2", "2", "Kryptologie", [
        "Transposition",
        "Substitution",
        "Schlüsselraum und Sicherheit",
        "Häufigkeitsanalyse",
        "Verschlüsselte Texte systematisch analysieren",
        "Vigenère als Erweiterung",
        "Schlüsseltausch",
      ]),
      kapitel("codier-3", "3", "Textbasierte Programmierung", ["Grundbausteine in Python", "Variablen und Tracetabellen", "Operationen und Funktionen", "Programme vervollständigen"]),
    ],
  },
  {
    id: "q1",
    titel: "Q1",
    grade: 12,
    kapitel: [
      kapitel("q1-1", "1", "Datenanalyse und KI", ["Daten strukturieren", "Filtern und sortieren", "Diagramme", "Perzeptron", "Einfache KI-Verfahren", "Chancen und Risiken"]),
      kapitel("q1-2", "2", "Datenbanken", ["Begriffe", "Schlüssel", "Anomalien und Redundanz", "SQL lesen und schreiben", "Verbund", "Aggregatfunktionen", "DSGVO"]),
    ],
  },
  {
    id: "q2",
    titel: "Q2",
    grade: 13,
    kapitel: [
      kapitel("q2-1", "1", "Automaten", ["DEA lesen", "Zustandsfolgen", "Automaten vervollständigen", "Mealy-Automaten", "Grenzen endlicher Automaten"]),
      kapitel("q2-2", "2", "Objektorientierte Programmierung", ["Klasse und Objekt", "Klassendiagramm", "Parameter und Rückgabe", "Lokal und global", "Datentypen und Referenzen"]),
      kapitel("q2-3", "3", "Sortieren und Datenstrukturen", ["Reihungen", "Suchen", "Sortierverfahren", "Stapel und Schlange", "Zeichenketten", "Effizienz"]),
    ],
  },
];

export interface Ort {
  buch: GliederungBuch;
  kapitel: GliederungKapitel;
  unterkapitel: GliederungUnterkapitel;
}

const ORTE = new Map<string, Ort>(
  GLIEDERUNG.flatMap((buch) =>
    buch.kapitel.flatMap((kap) => kap.unterkapitel.map((unterkapitel) => [unterkapitel.id, { buch, kapitel: kap, unterkapitel }] as const)),
  ),
);

/** Buch, Kapitel und Unterkapitel zu einer Unterkapitel-id (undefined, wenn es sie nicht gibt) */
export const ortVon = (ort: string | undefined): Ort | undefined => (ort ? ORTE.get(ort) : undefined);

/** Alle Unterkapitel-ids der Gliederung */
export const ALLE_ORTE: readonly string[] = [...ORTE.keys()];
