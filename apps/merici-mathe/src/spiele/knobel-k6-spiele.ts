// Angaben der Klasse-6-Knobelspiele (rein rechnerisch, ohne React): Bruch-Labyrinth und Zahlenmaschine (Kap. 4), Mandala-Maler
// (Kap. 5), Winkel-Detektiv (Kap. 6), Kennwert-Jäger (Kap. 7). Regeln: bruch-labyrinth.ts, zahlenmaschine.ts, mandala.ts,
// winkel-detektiv.ts, kennwerte.ts. Oberfläche: ui/BruchLabyrinth.tsx, ui/Zahlenmaschine.tsx, ui/Mandala.tsx,
// ui/WinkelDetektiv.tsx, ui/KennwertJaeger.tsx. Angemeldet in index.ts.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export const K6_RUNDEN = { labyrinth: 4, maschine: 5, mandala: 4, winkel: 5, kennwert: 3 } as const;

export const KNOBEL_K6_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-bruch-labyrinth",
    solo: {
      id: "bruch-labyrinth",
      titel: "Bruch-Labyrinth",
      kurz: "Jedes Feld rechnet mit deiner Zahl, zum Beispiel mal 1/2. Finde den Weg, der genau die Zielzahl trifft.",
      stufen: {
        1: "Drei mal drei Felder, Stammbrüche und Zehnerpotenzen, nur nach rechts und unten.",
        2: "Vier mal vier Felder, Dezimalzahlen und Brüche, nur rechts und unten.",
        3: "Vier mal vier Felder mit Dritteln und Vierteln, kein Feld zweimal.",
      },
      ziel: `Finde in ${K6_RUNDEN.labyrinth} Labyrinthen den richtigen Weg, mit höchstens 3 Fehlversuchen (Stufe 3: 4).`,
      anleitung: "Tippe ein Nachbarfeld an. Tippe das letzte Feld an, um einen Schritt zurückzugehen.",
    },
  },
  {
    block: "spiel-zahlenmaschine",
    solo: {
      id: "zahlenmaschine",
      titel: "Die Zahlenmaschine",
      kurz: "Baue aus Bausteinen wie mal 10 oder geteilt durch 100 eine Kette. Sie soll die Eingangszahl in die Zielzahl verwandeln.",
      stufen: {
        1: "Bausteine mal und geteilt durch 10 und 100, später steht einer schon fest.",
        2: "Auch mal und geteilt durch 0,1 und 0,01.",
        3: "Vier Plätze, zwei Lücken, oder rückwärts die Eingangszahl finden.",
      },
      ziel: `Löse ${K6_RUNDEN.maschine} Aufgaben mit höchstens 4 Fehlversuchen, die Zielzahl muss genau stimmen.`,
      anleitung: "Tippe einen Baustein an, um ihn in die Kette zu legen. Tippe einen gelegten Baustein an, um ihn zu entfernen.",
    },
  },
  {
    block: "spiel-mandala-maler",
    solo: {
      id: "mandala-maler",
      titel: "Mandala-Maler",
      kurz: "Baue das Vorbild nach, die App spiegelt oder dreht jedes gefärbte Kästchen mit. Nutze die Symmetrie, dann brauchst du wenige Tipps.",
      stufen: {
        1: "Sechs mal sechs Kästchen. Du wählst zwischen zwei Symmetrien.",
        2: "Acht mal acht Kästchen. Fünf Symmetrien zur Auswahl, auch die Vierteldrehung.",
        3: "Mehr Symmetrien zur Auswahl, auch die Spiegelung an der Diagonalen.",
      },
      ziel: `Baue ${K6_RUNDEN.mandala} Vorbilder mit den erlaubten Tipps, mit höchstens 3 Fehlversuchen.`,
      anleitung: "Wähle eine Symmetrie. Jeder Tipp färbt auch die gespiegelten Kästchen mit. Nur Tipps mit neuen Kästchen zählen. Den letzten Tipp kannst du sofort zurücknehmen.",
    },
  },
  {
    block: "spiel-winkel-detektiv",
    solo: {
      id: "winkel-detektiv",
      titel: "Winkel-Detektiv",
      kurz: "Rechne den gesuchten Winkel α aus der Skizze aus, sie ist nicht maßstabsgetreu. Hinweiskarten helfen, kosten aber etwas, bei einfachen Fällen wählst du danach den Winkelsatz.",
      stufen: {
        1: "Scheitelwinkel, Nebenwinkel, Winkelsumme im Dreieck, ein Fall mit beidem. Höchstens 6 Hinweise.",
        2: "Parallelen mit Stufen- und Wechselwinkeln, gleichschenklige Dreiecke, Vierecke, Außenwinkel. Höchstens 7 Hinweise.",
        3: "Zwei Schritte nacheinander, Zickzack zwischen Parallelen, Außenwinkel, Parallelogramm. Höchstens 8 Hinweise.",
      },
      ziel: `Löse ${K6_RUNDEN.winkel} Fälle mit höchstens 3 Fehlern. Hinweise nur so viele, wie die Stufe erlaubt.`,
      anleitung: "Rechne α aus und tippe die Zahl ein. Bei einfachen Fällen wählst du danach den passenden Winkelsatz.",
    },
  },
  {
    block: "spiel-kennwert-jaeger",
    solo: {
      id: "kennwert-jaeger",
      titel: "Kennwert-Jäger",
      kurz: "Stelle die Säulen so ein, dass die Kennwerte genau die Zielwerte zeigen. Wenn alle Lämpchen leuchten, hast du den Datensatz gebaut.",
      stufen: {
        1: "Fünf Werte. Gesucht sind Mittelwert und Spannweite. Du siehst die Kennwerte live.",
        2: "Sieben Werte. Dazu kommt der Median. Deine Kennwerte siehst du erst nach dem Prüfen.",
        3: "Sieben Werte mit allen vier Kennwerten, du rechnest und prüfst selbst.",
      },
      ziel: `Baue ${K6_RUNDEN.kennwert} Datensätze, die alle Zielwerte treffen, mit höchstens 4 Fehlversuchen in Stufe 2 und 3.`,
      anleitung: "Tippe in eine Säule, um sie auf diese Höhe zu setzen. Mit Plus und Minus änderst du sie um 1.",
    },
  },
];
