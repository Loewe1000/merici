// Angaben der vier Zielschuss-Spiele (Baustein: zielschuss.ts, Oberfläche: ui/Zielschuss.tsx). Ohne React, damit Browser und
// Server dieselbe Liste kennen. Angemeldet in index.ts.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";
import { FEINSCHRITTE, MINDEST_PUNKTE, ZS_RUNDEN } from "./zielschuss";

const TIPPEN = `Tippe auf die Skala oder ziehe den Marker. Danach kannst du mit den Knöpfen noch ${FEINSCHRITTE} kleine Schritte machen.`;
const GOLD = "Einmal pro Spiel gibt es den Goldschuss: Volltreffer 6 Punkte, sonst 0.";
const ZIEL = `Sammle in ${ZS_RUNDEN} Runden mindestens ${MINDEST_PUNKTE} von ${ZS_RUNDEN * 3} Punkten.`;

export const ZIELSCHUSS_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-zahlenstrahl-zielschuss",
    solo: {
      id: "zahlenstrahl-zielschuss",
      titel: "Zahlenstrahl-Zielschuss",
      kurz: "Feuer mit der Inselkanone! Triff die Zahl auf dem Zahlenstrahl und fülle deine Schatzkammer.",
      stufen: {
        1: "Mit Hilfsmarken bei 250 000, 500 000 und 750 000.",
        2: "Nur 0 und 1 000 000 sind beschriftet. Einmal triffst du die Mitte zweier Zahlen.",
        3: "Mit der Lupe in einen Ausschnitt. Auch runden und die Mitte finden.",
      },
      ziel: ZIEL,
      anleitung: `${TIPPEN} In Stufe 3 tippst du erst grob, dann nimmst du die Lupe. Die letzte Truhe bringt doppeltes Gold. ${GOLD}`,
    },
  },
  {
    block: "spiel-bruch-zielschuss",
    solo: {
      id: "bruch-zielschuss",
      titel: "Bruch-Zielschuss",
      kurz: "Bogenschießen auf der Festwiese: Triff Brüche, Dezimalzahlen und Prozente und lass den Ballon platzen.",
      stufen: {
        1: "Stammbrüche und Zehntel auf dem Strahl von 0 bis 1.",
        2: "Brüche und Dezimalzahlen gemischt, nur 0, 1/2 und 1 sind beschriftet.",
        3: "Prozente und gemischte Zahlen auf dem Strahl von 0 bis 2.",
      },
      ziel: ZIEL,
      anleitung: `${TIPPEN} ${GOLD}`,
    },
  },
  {
    block: "spiel-winkel-schaetzmeister",
    solo: {
      id: "winkel-schaetzmeister",
      titel: "Winkel-Schätzmeister",
      kurz: "Ein Schiff steckt im Nebel. Drehe den Lichtstrahl nach Gefühl auf den genannten Winkel und rette es.",
      stufen: {
        1: "Spitze und stumpfe Winkel, mit Hilfslinien bei 90° und 180°.",
        2: "Ohne Hilfslinien, der Steg liegt schräg.",
        3: "Überstumpfe Winkel, auch über Uhr und Vollwinkel.",
      },
      ziel: ZIEL,
      anleitung: `Der Steg ist der erste Schenkel. Tippe aufs Meer oder ziehe den Lichtstrahl. Danach gehen noch ${FEINSCHRITTE} Schritte von 1°. ${GOLD}`,
    },
  },
  {
    block: "spiel-wurzel-zielschuss",
    solo: {
      id: "wurzel-zielschuss",
      titel: "Wurzel-Zielschuss",
      kurz: "Schicke die Rakete zur Wurzel auf dem Zahlenstrahl. Schachtle sie ohne Taschenrechner mit Quadratzahlen ein.",
      stufen: {
        1: "Zwischen welchen ganzen Zahlen liegt die Wurzel? Strahl von 0 bis 10.",
        2: "Mit Lupe und Zündcode in eine Einheit, auf Zehntel genau.",
        3: "Terme wie 3 + √7 und größere Wurzeln, Strahl bis 15.",
      },
      ziel: ZIEL,
      anleitung: `${TIPPEN} Ab Stufe 2 nimmst du die Lupe und lädst den Treibstoff mit dem Zündcode. Falsche Lupe, falscher Code oder falsche Probe kostet 2 Punkte. ${GOLD}`,
    },
  },
];
