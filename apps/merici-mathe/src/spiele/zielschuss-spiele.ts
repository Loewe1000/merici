// Angaben der vier Zielschuss-Spiele (Baustein: zielschuss.ts, Oberfläche: ui/Zielschuss.tsx). Ohne React, damit Browser und
// Server dieselbe Liste kennen. Angemeldet in index.ts.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";
import { FEINSCHRITTE, MINDEST_PUNKTE, ZS_RUNDEN } from "./zielschuss";

const TIPPEN = `Tippe auf die Skala oder ziehe den Marker. Danach kannst du mit den Knöpfen noch ${FEINSCHRITTE} kleine Schritte machen.`;
const ZIEL = `Sammle in ${ZS_RUNDEN} Runden mindestens ${MINDEST_PUNKTE} von ${ZS_RUNDEN * 3} Punkten.`;

export const ZIELSCHUSS_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-zahlenstrahl-zielschuss",
    solo: {
      id: "zahlenstrahl-zielschuss",
      titel: "Zahlenstrahl-Zielschuss",
      kurz: "Eine Zahl wird genannt, tippe ihre Stelle auf dem Zahlenstrahl an. Die App zeigt, wie nah du warst.",
      stufen: {
        1: "Mit Hilfsmarken bei 250 000, 500 000 und 750 000.",
        2: "Nur 0 und 1 000 000 sind beschriftet.",
        3: "Du zoomst in einen Ausschnitt. Dort sind nur Anfang, Mitte und Ende beschriftet.",
      },
      ziel: ZIEL,
      anleitung: `${TIPPEN} In Stufe 3 tippst du erst grob, dann zoomst du und tippst genau.`,
    },
  },
  {
    block: "spiel-bruch-zielschuss",
    solo: {
      id: "bruch-zielschuss",
      titel: "Bruch-Zielschuss",
      kurz: "Brüche, Dezimalzahlen und Prozente suchen ihren Platz auf dem Strahl. Tippe die Stelle an.",
      stufen: {
        1: "Stammbrüche und Zehntel auf dem Strahl von 0 bis 1.",
        2: "Brüche und Dezimalzahlen gemischt, nur 0, 1/2 und 1 sind beschriftet.",
        3: "Prozente und gemischte Zahlen auf dem Strahl von 0 bis 2.",
      },
      ziel: ZIEL,
      anleitung: TIPPEN,
    },
  },
  {
    block: "spiel-winkel-schaetzmeister",
    solo: {
      id: "winkel-schaetzmeister",
      titel: "Winkel-Schätzmeister",
      kurz: "Stelle den Winkel nach Gefühl ein. Dann misst die App nach und zeigt dir, wie weit du lagst.",
      stufen: {
        1: "Spitze und stumpfe Winkel, mit Hilfslinien bei 90° und 180°.",
        2: "Ohne Hilfslinien, der feste Schenkel liegt schräg.",
        3: "Überstumpfe Winkel, auch über Uhr und Vollwinkel.",
      },
      ziel: ZIEL,
      anleitung: `Tippe in die Zeichnung oder ziehe den Schenkel. Danach kannst du mit den Knöpfen noch ${FEINSCHRITTE} Schritte von 1° machen.`,
    },
  },
  {
    block: "spiel-wurzel-zielschuss",
    solo: {
      id: "wurzel-zielschuss",
      titel: "Wurzel-Zielschuss",
      kurz: "Wo liegt eine Wurzel auf dem Zahlenstrahl? Schachtle sie ohne Taschenrechner mit Quadratzahlen ein.",
      stufen: {
        1: "Zwischen welchen ganzen Zahlen liegt die Wurzel? Strahl von 0 bis 10.",
        2: "Zoom auf eine Einheit, auf Zehntel genau.",
        3: "Terme wie 3 + √7 und größere Wurzeln, Strahl bis 15.",
      },
      ziel: ZIEL,
      anleitung: `${TIPPEN} Ab Stufe 2 zoomst du und kannst danach nicht zurück. Eine falsche Antwort bei der Probe kostet 1 Punkt.`,
    },
  },
];
