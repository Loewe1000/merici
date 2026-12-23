import { bereichVon, bereichVonKapitel, vertiefenLabel, vertiefenThemaVon } from "./areas.ts";
import { tasks } from "./tasks.ts";
import { getUniverse, type UniverseId } from "./universes/index.ts";

export interface Chapter {
  id: string;
  number: number;
  title: string;
  description: string;
  concepts: string[];
  /** Absent for Nutrotto's garden course. */
  universe?: UniverseId;
  /** Intended grade or course level, shown as a badge (see docs/CURRICULUM.md). */
  stufe?: string;
  /**
   * Vertiefen-Thema eines Garten-Kapitels, das nicht zu den zwölf Gartenkapiteln gehört („dunkel“: Im Dunkeln).
   * Solche Kapitel haben keine Welt (`universe`), zählen aber nicht zum Garten-Kurs.
   */
  thema?: string;
}

export const chapters: Chapter[] = [
  [
    "Laufen und Sammeln",
    "Gehe Wege, umfahre Felsen und sammle Karotten.",
    ["Befehl", "Sequenz", "Blickrichtung", "Hindernis"],
  ],
  [
    "Längere Wege und Fehlersuche",
    "Plane längere Wege mit Wasser und Brücken und finde Fehler in fertigen Programmen.",
    ["Sequenz", "Zustand", "Fehlerstelle", "Trace", "Reparatur"],
  ],
  [
    "Feste Wiederholungen",
    "Fasse gleiche Befehlsgruppen zusammen.",
    ["Wiederholung", "Schleifenrumpf", "Durchlauf", "Blockzahl"],
  ],
  [
    "Verschachtelte Wiederholungen",
    "Wiederhole ganze Reihen und Wegmodule.",
    ["innere Schleife", "äußere Schleife", "Verschachtelung", "Gesamtzahl"],
  ],
  [
    "Bedingungen und Entscheidungen",
    "Reagiere auf Karotten, Tore, freie Wege und Wasser.",
    ["Sensor", "Bedingung", "Dann/Sonst", "aktueller Zustand"],
  ],
  [
    "Bedingte Wiederholungen",
    "Löse wechselnde Wege, auch auf Eis, und halte rechtzeitig an.",
    ["Solange", "Verneinung", "Terminierung", "Zustandsänderung"],
  ],
  [
    "Variablen, Rechnen und Logik",
    "Merke, verändere und vergleiche Werte.",
    ["Initialisierung", "Zuweisung", "Änderung", "UND", "Zähler"],
  ],
  [
    "Zählende Wiederholungen",
    "Verwende den Schleifenindex und passende Grenzen.",
    ["Zählvariable", "exklusive Grenze", "Index", "Off-by-one"],
  ],
  [
    "Funktionen und Zerlegung",
    "Erfinde eigene Befehle mit Parametern.",
    ["Definition", "Aufruf", "Parameter", "lokaler Wert", "Zerlegung"],
  ],
  [
    "Eingabe und Ausgabe",
    "Lies Nutrottos Aufträge und melde Ergebnisse.",
    ["Eingabe", "Ausgabe", "Datentyp", "Textumwandlung"],
  ],
  [
    "Listen und Daten",
    "Verarbeite Messwerte, Aufträge und Listen.",
    ["Liste", "Index", "Länge", "Aggregation", "Maximum", "Sortieren"],
  ],
].map(([title, description, concepts], i) => ({
  id: `kapitel-${i + 1}`,
  number: i + 1,
  title: title as string,
  description: description as string,
  concepts: concepts as string[],
  stufe: i < 6 ? "Jg. 9" : "Jg. 10",
}));

/** Example chapters of the other worlds; each world has its own sequence. */
const worldChapters: Omit<Chapter, "number">[] = [
  {
    id: "welt-lager",
    stufe: "Jg. 10",
    universe: "lager",
    title: "Ordnung im Regal",
    description:
      "Ein Greifarm setzt nummerierte Kisten um: Plätze, Index, Tauschen über einen Hilfsplatz, Maximum und Zählen.",
    concepts: ["Liste", "Index", "Tauschen", "Maximum", "Zählen"],
  },
  {
    id: "welt-lager-suchen",
    stufe: "QP",
    universe: "lager",
    title: "Suchen im Regal",
    description:
      "Lineare und binäre Suche mit gezählten Blicken: Abbruchbedingung, Grenzen und die Vorbedingung „sortiert“.",
    concepts: ["lineare Suche", "binäre Suche", "Aufwand", "Abbruchbedingung"],
  },
  {
    id: "welt-lager-sortieren",
    stufe: "QP",
    universe: "lager",
    title: "Sortierverfahren",
    description:
      "Selection-, Insertion- und Bubblesort am Regal: Invariante, Durchläufe, gezählte Vergleiche und Stabilität.",
    concepts: [
      "Selection Sort",
      "Insertion Sort",
      "Bubblesort",
      "Invariante",
      "Stabilität",
      "Aufwand",
    ],
  },
  {
    id: "welt-lager-stapel",
    stufe: "QP",
    universe: "lager",
    title: "Stapelplatz und Förderband",
    description:
      "Ein Stapel gibt nur die oberste Kiste her, das Förderband die vorderste: LIFO und FIFO zum Anfassen.",
    concepts: ["Stapel", "Schlange", "LIFO", "FIFO", "dynamische Reihung"],
  },
  {
    id: "welt-lager-rekursion",
    stufe: "QP eA",
    universe: "lager",
    title: "Teile und herrsche",
    description:
      "Rekursion mit Basisfall: Türme von Hanoi, rekursive Suche, Mergesort mit Hilfsregal und Quicksort.",
    concepts: [
      "Rekursion",
      "Basisfall",
      "Teile und herrsche",
      "Mergesort",
      "Quicksort",
    ],
  },
  {
    id: "welt-lager-baum",
    stufe: "QP eA",
    universe: "lager",
    title: "Der Sortierturm",
    description:
      "Der Turm ist ein Baum aus Knoten: Kisten einfügen, suchen und in verschiedenen Reihenfolgen ausgeben.",
    concepts: ["Binärbaum", "Suchbaum", "Inorder", "Preorder", "Postorder"],
  },
  {
    id: "welt-rakete",
    stufe: "Jg. 9",
    universe: "rakete",
    title: "Kurs durchs Asteroidenfeld",
    description:
      "Die Rakete steigt mit jedem Befehl. Plane Kurse als Befehlsfolgen und erkenne Muster für Wiederholungen.",
    concepts: ["Sequenz", "Wiederholung", "Muster", "Fehlersuche"],
  },
  {
    id: "welt-rakete-ausweichen",
    stufe: "Jg. 9",
    universe: "rakete",
    title: "Sensoren und Ausweichmanöver",
    description:
      "Sensoren melden Asteroiden: Die Rakete entscheidet selbst, weicht aus, zählt Sterne und fliegt, solange es nötig ist.",
    concepts: ["Bedingung", "Verzweigung", "Solange", "Variable", "Logik"],
  },
  {
    id: "welt-rakete-funk",
    stufe: "EP",
    universe: "rakete",
    title: "Der Funkraum",
    description:
      "Die Station funkt Nachrichten. Zeichen zählen, umkehren, ausschneiden und suchen: Zeichenketten mit Index.",
    concepts: ["Zeichenkette", "Index", "Teilstring", "Zählen", "Suchen"],
  },
  {
    id: "welt-rakete-krypto",
    stufe: "EP",
    universe: "rakete",
    title: "Geheime Funksprüche",
    description:
      "Caesar ver- und entschlüsseln, per Brute Force und Häufigkeitsanalyse knacken und mit Vigenère sicherer funken.",
    concepts: [
      "Caesar",
      "Modulo",
      "Brute Force",
      "Häufigkeitsanalyse",
      "Vigenère",
    ],
  },
  {
    id: "welt-rakete-sicher",
    stufe: "EP",
    universe: "rakete",
    title: "Sparsam und sicher funken",
    description:
      "Funkzeit ist knapp und Störungen kippen Bits: Lauflänge und Huffman sparen Zeichen, Paritätsbit und Hamming-Code finden und reparieren Fehler.",
    concepts: ["Lauflängenkodierung", "Huffman-Kodierung", "Paritätsbit", "Hamming-Code", "Prüfziffer"],
  },
  {
    id: "welt-turtle",
    stufe: "Jg. 9",
    universe: "turtle",
    title: "Figuren mit der Schildkröte",
    description:
      "Die Schildkröte zieht Linien. Aus Strecken, Winkeln und Wiederholungen werden Figuren und regelmäßige Vielecke.",
    concepts: ["Sequenz", "Winkel", "Wiederholung", "Vieleck"],
  },
  {
    id: "welt-turtle-funktionen",
    stufe: "Jg. 9/10",
    universe: "turtle",
    title: "Eigene Befehle mit Parametern",
    description:
      "Ein Befehl „vieleck(n, seite)“ zeichnet viele Figuren: Unterprogramme und Parameter.",
    concepts: ["Unterprogramm", "Parameter", "Wiederverwendung"],
  },
  {
    id: "welt-turtle-muster",
    stufe: "Jg. 10",
    universe: "turtle",
    title: "Spiralen und Muster",
    description:
      "Variablen wachsen mit: Spiralen, Rosetten und Farbverläufe aus Zählschleifen und Rechnungen.",
    concepts: ["Variable", "Zählschleife", "Rechnen", "Verschachtelung"],
  },
  {
    id: "welt-turtle-fraktale",
    stufe: "QP eA",
    universe: "turtle",
    title: "Fraktale",
    description:
      "Ein Befehl ruft sich selbst kleiner auf: Baum, Koch-Kurve und Sierpinski-Dreieck mit Basisfall.",
    concepts: ["Rekursion", "Basisfall", "Selbstähnlichkeit"],
  },
  {
    id: "welt-pixel",
    stufe: "Jg. 9",
    universe: "pixel",
    title: "Muster malen",
    description:
      "Der Malroboter färbt Felder einer Leinwand: Reihen, Rahmen und Flächen mit verschachtelten Wiederholungen.",
    concepts: ["Sequenz", "Wiederholung", "Verschachtelung", "Raster"],
  },
  {
    id: "welt-pixel-bedingt",
    stufe: "Jg. 9/10",
    universe: "pixel",
    title: "Koordinaten und Bedingungen",
    description:
      "Markierungen, Spalte und Zeile entscheiden, was der Roboter malt: wenn, sonst und solange.",
    concepts: ["Koordinaten", "Bedingung", "Solange-Schleife", "Vergleich"],
  },
  {
    id: "welt-pixel-daten",
    stufe: "Jg. 10",
    universe: "pixel",
    title: "Diagramme aus Listen",
    description:
      "Zahlen werden zu Säulen und Balken: Eingaben, Zählschleife und Listen.",
    concepts: ["Eingabe", "Zählschleife", "Liste", "Diagramm"],
  },
  {
    id: "welt-pixel-codierung",
    stufe: "Jg. 9/10",
    universe: "pixel",
    title: "Bilder codieren",
    description:
      "Ein Bild besteht aus Daten: Lies eine Pixelzeile und codiere sie als Bits.",
    concepts: ["Codierung", "Pixel", "Bit"],
  },
  {
    id: "welt-musik",
    stufe: "Jg. 9",
    universe: "musik",
    title: "Melodien und Rhythmus",
    description:
      "Töne, Pausen und Trommeln werden zur Melodie: erst nacheinander, dann mit Wiederholungen und Fehlersuche.",
    concepts: ["Sequenz", "Wiederholung", "Verschachtelung", "Fehlersuche"],
  },
  {
    id: "welt-musik-takt",
    stufe: "Jg. 9/10",
    universe: "musik",
    title: "Takt, Betonung und Lautstärke",
    description:
      "Die Spieluhr kennt den Takt: Betonen, bis zum Taktstrich spielen und mit Variablen lauter werden.",
    concepts: ["Bedingung", "Solange", "Variable", "Vergleich"],
  },
  {
    id: "welt-musik-bausteine",
    stufe: "Jg. 10",
    universe: "musik",
    title: "Tonleitern, Karten und Listen",
    description:
      "Zählschleifen bauen Tonleitern, Funktionen spielen Motive, Notenkarten und Listen liefern die Töne.",
    concepts: ["Zählschleife", "Funktion", "Eingabe", "Liste"],
  },
  {
    id: "welt-archiv",
    stufe: "QP",
    universe: "archiv",
    title: "Abfragen auf einer Tabelle",
    description:
      "Tiere, Gehege und Pfleger liegen in Tabellen (Relationen) aus Datensätzen und Attributen. Auswählen, filtern, sortieren und nach Mustern suchen. Verbünde und Gruppen kommen später.",
    concepts: [
      "Relation",
      "Attribut",
      "Projektion",
      "Selektion",
      "Sortierung",
      "Muster",
    ],
  },
  {
    id: "welt-archiv-gruppen",
    stufe: "QP",
    universe: "archiv",
    title: "Zählen und Gruppieren",
    description:
      "Wie viele, wie schwer, wer am meisten? Aggregatfunktionen, Gruppen und Bedingungen an Gruppen. Verbünde folgen im nächsten Kapitel.",
    concepts: ["Aggregat", "GROUP BY", "HAVING", "NULL"],
  },
  {
    id: "welt-archiv-verbund",
    stufe: "QP",
    universe: "archiv",
    title: "Tabellen verknüpfen",
    description:
      "Schlüssel verbinden Tabellen: Verbund über zwei und drei Tabellen, LEFT JOIN und das Kreuzprodukt.",
    concepts: ["Primärschlüssel", "Fremdschlüssel", "Verbund", "LEFT JOIN"],
  },
  {
    id: "welt-archiv-modell",
    stufe: "QP",
    universe: "archiv",
    title: "Vom Modell zur Tabelle",
    description:
      "ER-Diagramm lesen und in Tabellen umsetzen: Kardinalitäten, Schlüssel und Zwischentabellen. Änderungs-, Einfüge- und Löschanomalie mit Abfragen aufdecken und Normalisierung begründen.",
    concepts: [
      "ER-Modell",
      "Kardinalität",
      "Zwischentabelle",
      "Anomalien",
      "Normalisierung",
    ],
  },
  {
    id: "welt-kodier-schalter",
    stufe: "EP",
    universe: "kodier",
    title: "Codierwerkstatt",
    description:
      "Frei üben: Zeichen, Schalter, Hex-Codes und Farben entschlüsseln. Die Weltseite zeigt die freie Aufgabenübersicht.",
    concepts: ["Binärsystem", "Divisionsmethode", "Schleife", "Rest"],
  },
  {
    id: "welt-automat",
    stufe: "QP",
    universe: "automat",
    title: "Zustände und Übergänge",
    description:
      "Drehkreuz, Codeschloss und Aufzug: Zustandsgraphen und Übergangstabellen lesen, simulieren und die akzeptierte Sprache beschreiben.",
    concepts: ["Zustand", "Übergang", "Simulation", "Sprache"],
  },
  {
    id: "welt-automat-bauen",
    stufe: "QP",
    universe: "automat",
    title: "Automaten konstruieren",
    description:
      "Zu einer Sprache den passenden DEA bauen: Fehlerzustand, Vollständigkeit, Minimalität und Grenzen endlicher Automaten.",
    concepts: ["DEA", "Fehlerzustand", "Minimalität", "Grenzen"],
  },
  {
    id: "welt-automat-ausgabe",
    stufe: "QP",
    universe: "automat",
    title: "Ausgabe und Programm",
    description:
      "Automaten mit Ausgabe und Automaten als Programm: Mealy-Automaten, Zustandsvariable und Anwendungen.",
    concepts: [
      "Mealy-Automat",
      "Ausgabe",
      "Zustandsvariable",
      "Implementierung",
    ],
  },
  {
    id: "welt-automat-keller",
    stufe: "QP eA",
    universe: "automat",
    title: "Keller und Grammatiken",
    description:
      "Ein Kellerspeicher erweitert den Automaten: Grammatiken, Ableitungen, Klammern und aⁿbⁿ.",
    concepts: ["Kellerautomat", "Grammatik", "Ableitung", "kontextfrei"],
  },
  {
    id: "welt-haus",
    stufe: "Jg. 9",
    universe: "haus",
    title: "Eingabe, Verarbeitung, Ausgabe",
    description:
      "Das Smarthaus misst mit Sensoren und schaltet mit Aktoren. Lampe, Heizung und Fenster per Programm steuern und dabei das EVA-Prinzip erkennen.",
    concepts: ["Sensor", "Aktor", "EVA-Prinzip", "Messwert", "Befehl"],
  },
  {
    id: "welt-haus-regeln",
    stufe: "Jg. 9",
    universe: "haus",
    title: "Regeln mit Schwellenwerten",
    description:
      "Licht, wenn es dunkel ist, Lüften, wenn es warm ist: Steuerregeln mit Schwellenwerten, Verzweigungen, UND und ODER, Tag für Tag in einer Schleife.",
    concepts: ["Schwellenwert", "Verzweigung", "UND/ODER", "Steuerschleife"],
  },
  {
    id: "welt-haus-merken",
    stufe: "Jg. 9/10",
    universe: "haus",
    title: "Messen, zählen, merken",
    description:
      "Das Haus merkt sich etwas: Besucher zählen, Höchstwerte finden, Mittelwerte bilden und die Heizung mit zwei Schwellen ruhig regeln.",
    concepts: ["Variable", "Zähler", "Mittelwert", "Zustand", "Hysterese"],
  },
  {
    id: "welt-kueche",
    stufe: "Jg. 9",
    universe: "kueche",
    title: "Ein Rezept, ein Plan",
    description:
      "Nutrotto kocht nach Rezept: Was muss zuerst fertig sein, was läuft von allein und wann ist alles auf dem Tisch?",
    concepts: ["Reihenfolge", "Voraussetzung", "Handarbeit und Gerät", "Warten", "Wiederholung"],
  },
  {
    id: "welt-kueche-parallel",
    stufe: "Jg. 9/10",
    universe: "kueche",
    title: "Warten ist geschenkte Zeit",
    description:
      "Während der Topf kocht, geht noch etwas anderes: Wartezeiten füllen, zwei Platten nutzen und die längste Kette finden.",
    concepts: ["Gleichzeitigkeit", "Abhängigkeit", "Startzeitpunkt", "längste Kette", "Engpass"],
  },
  {
    id: "welt-kueche-bestellungen",
    stufe: "Jg. 10/11",
    universe: "kueche",
    title: "Viele Bestellungen",
    description:
      "Ein Rezept wird zur Funktion, der Bestellzettel zur Liste: Aufträge abarbeiten, anstellen und geschickt sortieren.",
    concepts: ["Funktion", "Parameter", "Liste", "Warteschlange", "mittlere Wartezeit"],
  },
  {
    id: "welt-netz",
    stufe: "Jg. 10",
    universe: "netz",
    title: "Pakete und Adressen",
    description:
      "Nachrichten reisen als Pakete mit Absender und Ziel. Als Router entscheidest du anhand der IP-Adresse, über welchen Anschluss ein Paket weiterläuft.",
    concepts: ["Paket", "IP-Adresse", "Netzanteil", "Router", "Switch"],
  },
  {
    id: "welt-netz-dienste",
    stufe: "Jg. 10",
    universe: "netz",
    title: "Namen, Server und Dienste",
    description:
      "Der Browser fragt den DNS-Server nach der Adresse, dann den Webserver nach der Seite: Client und Server, Anfrage und Antwort, Zwischenspeicher.",
    concepts: ["DNS", "Client", "Server", "Anfrage", "Antwort"],
  },
  {
    id: "welt-netz-transport",
    stufe: "Jg. 10",
    universe: "netz",
    title: "Zerlegen, ankommen, nachfordern",
    description:
      "Lange Nachrichten werden in nummerierte Pakete zerlegt. Sie kommen durcheinander oder gar nicht an: sortieren, Lücken finden, fehlende Pakete nachfordern.",
    concepts: ["Paketnummer", "Reihenfolge", "Verlust", "Bestätigung"],
  },
  {
    id: "welt-netz-spuren",
    stufe: "Jg. 10",
    universe: "netz",
    title: "Was das Netz verrät",
    description:
      "Auch ohne Inhalt verraten Absender, Ziel und Uhrzeit viel. Aus Verbindungsdaten Profile erkennen und sehen, was Verschlüsselung schützt und was nicht.",
    concepts: ["Metadaten", "Profil", "Verschlüsselung", "Datenschutz"],
  },
  {
    id: "welt-ki-daten",
    stufe: "QP",
    universe: "ki",
    title: "Daten auswerten",
    description:
      "Eine Messreihe wird zur Erkenntnis: filtern, zählen, Mittelwert, Minimum und Maximum, Häufigkeiten. So bereitest du Daten für ein Diagramm vor.",
    concepts: ["Datensatz", "Merkmal", "Filter", "Mittelwert", "Häufigkeit"],
  },
  {
    id: "welt-ki-regeln",
    stufe: "QP",
    universe: "ki",
    title: "Klassifizieren mit Regeln",
    description:
      "Ein Programm ordnet Datensätze Klassen zu: Schwellenwert, Entscheidungsbaum und nächster Nachbar. Mit Testdaten misst du, wie gut die Regel ist.",
    concepts: ["Klassifikation", "Entscheidungsbaum", "Trainingsdaten", "Testdaten", "Genauigkeit"],
  },
  {
    id: "welt-ki-perzeptron",
    stufe: "QP",
    universe: "ki",
    title: "Das Perzeptron",
    description:
      "Ein künstliches Neuron gewichtet Eingaben, summiert und entscheidet. Mit der Lernregel passt es seine Gewichte selbst an, und an XOR stößt es an seine Grenze.",
    concepts: ["Gewicht", "Schwellenwert", "Aktivierung", "Lernregel", "Grenzen"],
  },
  {
    id: "welt-kitz",
    stufe: "Jg. 9",
    universe: "kitz",
    title: "Streifen für Streifen",
    description:
      "Vor der Mahd liegen Rehkitze unsichtbar im hohen Gras. Eine Drohne sucht die Wiese früh am Morgen mit der Wärmekamera ab, die Helfer tragen die markierten Kitze in Sicherheit.",
    concepts: ["Koordinaten", "Schleife", "Schwellenwert", "verschachtelte Schleife", "Zähler"],
  },
  {
    id: "welt-kitz-akku",
    stufe: "Jg. 9/10",
    universe: "kitz",
    title: "Der Akku zählt",
    description:
      "Die Drohne muss mit ihrem Akku zurück zum Landeplatz kommen. Plane den Weg, merke dir den höchsten Messwert und kehre rechtzeitig um.",
    concepts: ["Flugmuster", "Rest beim Teilen", "while", "Maximum", "Planen"],
  },
  {
    id: "welt-kitz-fein",
    stufe: "Jg. 10/11",
    universe: "kitz",
    title: "Von grob nach fein",
    description:
      "Von oben sieht die Kamera viele Felder auf einmal. Suche erst grob, dann genau, mit eigenen Funktionen und Listen.",
    concepts: ["Funktion", "Parameter", "Liste", "grob nach fein", "Aufwand"],
  },
  {
    id: "welt-treibgut",
    stufe: "Profis",
    universe: "treibgut",
    title: "Die Werft am Fluss",
    description:
      "Ein freies Spiel ohne Level: Deine Programme fischen Treibgut aus dem Fluss. Damit baust du die Werft aus, bekommst neue Befehle und lässt am Ende drei Schiffe vom Stapel.",
    concepts: ["Endlosschleife", "Planen", "Halbieren", "Rekursion", "Wegsuche", "Arbeitsteilung"],
  },
];
chapters.push(
  ...worldChapters.map((chapter, i) => ({
    ...chapter,
    number: chapters.length + i + 1,
  })),
);
// Vertiefen „Im Dunkeln“: Garten-Level, die nur Nutrottos Sicht zeigen (docs/NUTRIA_MECHANIKEN.md, „Nutrottos Sicht“).
chapters.push({
  id: "welt-garten-dunkel",
  number: chapters.length + 1,
  stufe: "Jg. 10",
  thema: "dunkel",
  title: "Im Dunkeln",
  description:
    "Nutrotto sieht nur, was vor {ihm} liegt. Ohne Übersicht planst du Programme mit Sensoren, Schleifen und Bedingungen, die in jeder Welt zum Ziel kommen.",
  concepts: ["Sensor", "Bedingung", "Solange", "unbekannte Welt"],
});
export const gardenChapters = chapters.filter((chapter) => !chapter.universe && !chapter.thema);

export const CHAPTERS = chapters;

/**
 * Name eines Kapitels in Listen der Lehrkraft. Die Nummer gibt es nur im Garten (Erarbeiten); alle anderen Kapitel
 * stehen mit ihrer Welt oder ihrem Thema: „Raketenflug · Kurs durchs Asteroidenfeld“, „Vertiefen · Im Dunkeln“.
 */
export function kapitelLabel(chapter: Pick<Chapter, "id" | "number" | "title" | "universe" | "thema">): string {
  const bereich = bereichVonKapitel(chapter.id, chapter.universe);
  if (bereich === "erarbeiten") return `${chapter.number}. ${chapter.title}`;
  const thema = vertiefenThemaVon({ chapterId: chapter.id, universe: chapter.universe });
  if (thema) {
    const name = vertiefenLabel(thema);
    return chapter.title === name ? `Vertiefen · ${name}` : `${name} · ${chapter.title}`;
  }
  const welt = chapter.universe ? (getUniverse(chapter.universe)?.title ?? chapter.universe) : undefined;
  return welt ? `${welt} · ${chapter.title}` : chapter.title;
}
export const getChapter = (id: string) =>
  chapters.find((chapter) => chapter.id === id);
export const chapterTasks = (id: string) =>
  tasks.filter((task) => task.chapterId === id);
export const coreTasks = (id?: string) =>
  tasks.filter(
    (task) =>
      task.role === "core" &&
      (id ? task.chapterId === id : !task.universe && bereichVon(task) !== "vertiefen"),
  );
export const getTaskChapter = (taskId: string) =>
  getChapter(tasks.find((task) => task.id === taskId)?.chapterId ?? "");
export function chapterCompleted(
  id: string,
  progress: { taskId: string; completed: boolean; version?: number }[],
): boolean {
  const required = coreTasks(id);
  return (
    required.length > 0 &&
    required.every((task) =>
      progress.some(
        (row) =>
          row.taskId === task.id &&
          row.completed &&
          (row.version ?? 1) === (task.version ?? 1),
      ),
    )
  );
}
