// Katalog Physik Klasse 7, Kapitel „Energie“: neue Übungen (NEUE-AUFGABENTYPEN.md). Die Generatoren stehen in blocks/energie-6-neu.ts und sind
// in blocks/index.ts eingetragen. Jede Liste gehört in den Abschnitt, der in der Überschrift genannt ist; `abschnittNeu` hängt vorübergehend
// alle drei in einen eigenen Abschnitt „1.6 Neue Übungen“ (zum Testen), bis sie in ihre Abschnitte eingeordnet sind.
import type { BlockInfo, Section } from "./types";

/** Abschnitt 1.1 Energiearten: Wer hat recht? (gilt für alle Themen, kann auch einen eigenen Platz bekommen) */
export const neueBloecke11: BlockInfo[] = [
  {
    id: "wer-hat-recht",
    title: "Wer hat recht?",
    description: "Im Klassenchat entscheiden, wessen Aussage zum Unterricht passt, und danach den Grund wählen.",
    coverage: "taught",
    levels: {
      1: "zwei Aussagen, in einer steckt ein Alltagswort statt des Namens der Energieart",
      2: "zwei Aussagen, in einer steckt ein Fehler im Modell (Batterie, Energie bleibt erhalten, Motor und Generator)",
      3: "gemischte Fehler, manchmal haben beide recht; bei „beide“ gibt es eigene Gründe",
    },
    typeHint: "Chat mit zwei Sprechblasen, Auswahl, danach Auswahl des Grundes",
    digital: "gut",
  },
];

/** Abschnitt 1.2 Energiewandler und Energiespeicher: Wer bin ich? */
export const neueBloecke12: BlockInfo[] = [
  {
    id: "wer-bin-ich",
    title: "Wer bin ich?",
    description: "Ein Gerät beschreibt sich in zwei oder drei Energie-Hinweisen; erst alle Hinweise zusammen treffen genau ein Gerät.",
    coverage: "taught",
    levels: {
      1: "vier Bildkarten, Energie-Hinweise (aufgenommene Energie, abgegebene Energie, Energie an die Umgebung)",
      2: "sechs Bildkarten, Energie-Hinweise; Geräte ohne Nebenstrom haben nur zwei Hinweise",
      3: "sechs ähnliche Geräte (Mixer, Akkuschrauber, Elektroauto, Föhn …); nur Energie-Hinweise, die Karten unterscheiden sich wenig",
    },
    typeHint: "Bildkarten antippen, zwei oder drei Hinweise nacheinander, Auflösung mit Energieflussdiagramm",
    digital: "gut",
  },
  {
    id: "satz-wandler",
    title: "Sag es in einem Satz",
    description: "Mit eigenen Worten in einem Satz sagen, welche Energie ein Gerät aufnimmt und in welche Energie es sie umwandelt. Eine KI liest nur die Energiearten aus dem Satz, die App vergleicht sie mit dem Gerät. Ohne KI stellt das Kind den Satz aus Bausteinen zusammen.",
    coverage: "taught",
    levels: {
      1: "ein Gerät mit elektrischer Energie als Aufnahme und einem Ziel (Wasserkocher, Lautsprecher, Mixer …)",
      2: "andere Aufnahme (Gas, Bewegung, Sonne) oder zwei Ziele (Föhn, Lagerfeuer); die Richtung nicht vertauschen",
      3: "dazu sagen, welche Energie nebenbei an die Umgebung geht (Glühlampe, Ventilator, Fahrraddynamo …)",
    },
    typeHint: "Freitext (ein Satz) mit KI-Prüfung der Merkmale; ohne KI Satzbausteine zum Antippen",
    digital: "gut",
  },
];

/** Abschnitt 1.5 Energiekonten und Energieerhaltung: Was passiert, wenn …? */
export const neueBloecke15: BlockInfo[] = [
  {
    id: "vorhersage",
    title: "Was passiert, wenn …?",
    description: "Vorhersagen, beobachten und erklären: Wie hoch kommt der Körper, wie viel Energie steckt wo? Gewertet wird nur die Erklärung.",
    coverage: "taught",
    levels: {
      1: "Skatepark, Pendel oder Flummi mit niedrigerem Start, Vorhersage ohne Wertung, Erklärung aus drei Sätzen",
      2: "dazu die Bewegungsenergie unten und die Achterbahn (Schafft er den Looping?)",
      3: "auch „wie in echt“: Energiekonten an drei Stellen vergleichen und zwei davon zeichnen",
    },
    typeHint: "Simulation mit Zollstock, Auswahl ohne Wertung, Erklärung als Auswahl bzw. Energiekonten zeichnen",
    digital: "gut",
  },
  {
    id: "energie-geblieben",
    title: "Wo ist die Energie geblieben?",
    description: "Nach einer Bewegung, die zur Ruhe gekommen ist, in ein bis zwei Sätzen erklären, wo die Energie jetzt steckt. Eine KI liest nur die Energiearten und den Ort aus dem Satz; die App prüft, ob die thermische Energie in der Umgebung genannt wird und ob das Kind meint, die Energie sei verschwunden. Ohne KI stellt das Kind den Satz aus Bausteinen zusammen.",
    coverage: "taught",
    levels: {
      1: "Skatepark, Pendel, Flummi oder Trampolin mit Wärmebild",
      2: "Bogen, Aufziehauto, Fahrrad (Bremse), Federpendel oder Achterbahn ohne Wärmebild",
      3: "Ketten im Diagramm: Gong, Glocke, Lautsprecher, Lampe, Ventilator; was geschieht mit dem Ton, dem Licht, der bewegten Luft?",
    },
    typeHint: "Simulation bzw. Diagramm, Freitext (ein bis zwei Sätze) mit KI-Prüfung der Merkmale; ohne KI Satzbausteine zum Antippen",
    digital: "gut",
  },
];

/** Vorübergehend: alle neuen Übungen in einem eigenen Abschnitt (Eintrag in catalog-physik7.ts) */
export const abschnittNeu: Section = {
  id: "energie-6-neu",
  number: "1.6",
  title: "Neue Übungen",
  blocks: [...neueBloecke12, ...neueBloecke15, ...neueBloecke11],
};
