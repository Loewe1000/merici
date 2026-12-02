// Katalog Physik Klasse 7, Kapitel „Energie“: Abschnitte 1.4 und 1.5 (eingebunden in catalog-physik7.ts).
import type { Section } from "./types";

// ---------------------------------------------------------------------------
// Abschnitt 4 – Energie an die Umgebung
export const abschnitt4: Section = {
  id: "energie-4-umgebung",
  number: "4",
  title: "Energie an die Umgebung",
  blocks: [
    {
      id: "abknickende-pfeile",
      title: "Energie an die Umgebung",
      description: "Bei Energiewandlern einzeichnen, welche Energie als thermische Energie oder Schall an die Umgebung geht (abknickende Pfeile).",
      coverage: "taught",
      levels: {
        1: "ein Wandler (Glühlampe, Ventilator, Muskel …), Auswahl aus wenigen Energiearten, Diagramm läuft schon",
        2: "Kette aus zwei Wandlern (Fahrrad-Dynamo, Solarauto …), alle Energiearten zur Auswahl",
        3: "längere Kette aus drei bis vier Wandlern, gestrichelte Pfeile zählen, begründen: je länger die Kette, desto mehr geht an die Umgebung",
      },
      typeHint: "Energieflussdiagramm mit Mehrfachauswahl am Wandler",
      digital: "gut",
    },
    {
      id: "erwuenscht-oder-umgebung",
      title: "Erwünscht oder an die Umgebung?",
      description: "Entscheiden, ob die thermische Energie ein Ziel des Geräts ist (Toaster, Föhn) oder an die Umgebung geht (Glühlampe, Laptop).",
      coverage: "taught",
      levels: {
        1: "drei Geräte in einer Tabelle, wofür das Gerät da ist, steht dabei",
        2: "sechs Geräte ohne Hinweis, danach das Diagramm lesen (normaler oder gestrichelter Pfeil)",
        3: "zwei Diagramme vergleichen (Toaster und Glühlampe): Was ist gleich, was ist anders?",
      },
      typeHint: "Auswahl in einer Tabelle, Mehrfachauswahl, Diagramm lesen",
      digital: "gut",
    },
    {
      id: "wo-ist-die-energie",
      title: "Wo ist die Energie am Ende?",
      description: "Erklären, dass die Energie am Ende einer Kette oder Bewegung als thermische Energie in der Umgebung steckt und nicht verschwunden ist.",
      coverage: "taught",
      levels: {
        1: "eine Bewegung (Skaterin, Flummi …) mit Wärmebild, Auswahl aus drei Antworten",
        2: "Ende einer Kette (Gong, Lautsprecher, Lampe, Bremse): Energieart und Ort ergänzen",
        3: "Begründen: Wo ist die Energie, wie groß ist die Summe, warum kann man sie nicht mehr nutzen?",
      },
      typeHint: "Szene und Diagramm, Auswahl und Begründung",
      digital: "gut",
    },
  ],
};

// ---------------------------------------------------------------------------
// Abschnitt 5 – Energiekonten und Energieerhaltung
export const abschnitt5: Section = {
  id: "energie-5-konten",
  number: "5",
  title: "Energiekonten und Energieerhaltung",
  blocks: [
    {
      id: "konten-zeichnen",
      title: "Energiekonten zeichnen",
      description: "Zu einer Stelle einer Bewegung (Skatepark, Pendel, Achterbahn, Flummi, Trampolin, Federpendel) die Säulen der Energiekonten zeichnen.",
      coverage: "taught",
      levels: {
        1: "Skatepark, Fadenpendel oder Achterbahn: Höhenenergie und Bewegungsenergie, die Summe bleibt 8 Kästchen",
        2: "Flummi, Trampolin oder Federpendel: dazu das Konto für die Spannenergie",
        3: "wie in echt, mit Konto T für die thermische Energie (ganze und halbe Kästchen), auch am Ende",
      },
      typeHint: "Säulen zeichnen zu einer Simulation",
      digital: "gut",
    },
    {
      id: "konten-lesen",
      title: "Energiekonten lesen",
      description: "Aus den Säulen ablesen, zu welcher Stelle sie gehören und welche Säule fehlt.",
      coverage: "taught",
      levels: {
        1: "Säulen ablesen und die passenden Stellen im Skatepark, Pendel oder in der Achterbahn wählen",
        2: "mit Spannenergie; welche Säule fehlt, wenn die Summe bekannt ist?",
        3: "mit thermischer Energie: Start, 1./2./3. Mal und Ende zuordnen, Summe bilden",
      },
      typeHint: "Säulen lesen, Auswahl und Zuordnen",
      digital: "gut",
    },
    {
      id: "energieerhaltung",
      title: "Energie bleibt erhalten",
      description: "Mit den Energiekonten begründen, dass die Summe gleich bleibt: Reibung, Batterie der Murmelbahn, Perpetuum mobile, Achterbahn.",
      coverage: "taught",
      levels: {
        1: "Summe bilden und sehen, welches Konto kleiner und welches größer wird (auch mit thermischer Energie)",
        2: "Murmelbahn mit Batterie, ohne Batterie und springender Flummi: Woher kommt die Energie, wohin geht sie?",
        3: "Achterbahn-Starthöhe, thermische Energie aus der Summe, Perpetuum mobile, Runden der Batterie",
      },
      typeHint: "Konten, Zahlen und Begründen durch Auswahl",
      digital: "gut",
    },
    {
      id: "wissenskasten",
      title: "Wissenskasten ergänzen",
      description: "Lückentexte aus den Wissenskästen (Energiekonten, Energieerhaltung, Energie an die Umgebung) mit Wortspeicher ergänzen.",
      coverage: "taught",
      levels: {
        1: "ein Wissenskasten mit drei Lücken und kleinem Wortspeicher, Bild läuft mit",
        2: "fünf bis sechs Lücken, Wortspeicher mit mehr falschen Wörtern",
        3: "ganzer Wissenskasten und ein zweiter, Wortspeicher mit vielen ähnlichen Wörtern",
      },
      typeHint: "Lückentext mit Wortspeicher",
      digital: "gut",
    },
  ],
};

