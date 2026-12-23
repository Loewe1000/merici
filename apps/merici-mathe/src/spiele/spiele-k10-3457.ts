// Angaben der Spiele für Kl. 10 Kap. 3 (Exponentielle Zusammenhänge), 4 (Kreisberechnungen), 5 (Körperberechnungen) und
// 7 (Zahlbereiche und Grenzprozesse). Ohne React, damit Browser und Server dieselbe Liste kennen. Angemeldet in index.ts.
//   Algenblüte (algenbluete.ts) und Mal-Tausend (maltausend.ts): Kap. 3
//   Rad-Rennen (radrennen.ts): Kap. 4
//   Verpackungs-Designer (verpackung.ts): Kap. 5
//   Zwischen-Duell (zwischenduell.ts) und Folgenfänger (folgenfaenger.ts): Kap. 7
import type { SpielAnmeldung } from "@schule/kern/src/spiele";
import { maltausend } from "./maltausend";
import { zwischenduell } from "./zwischenduell";

export const SPIELE_K10_3457: SpielAnmeldung[] = [
  { block: "spiel-exp-mal-tausend", zug: maltausend },
  { block: "spiel-zahl-zwischen-duell", zug: zwischenduell },
  {
    block: "spiel-exp-algenbluete",
    solo: {
      id: "algenbluete",
      titel: "Algenblüte",
      kurz: "Im See wachsen die Algen jede Woche. Plane 12 Wochen mit Maßnahmen, damit es am Ende nicht zu viele sind.",
      stufen: {
        1: "Filter und Nährstoffsperre, mit Vorschau der Kurve beim Planen.",
        2: "Auch ein Sonnensegel. Punkte kommen dazu, ohne Vorschau.",
        3: "Knappes Budget und ein Höchstwert, der in jeder Woche gilt.",
      },
      ziel: "Schaffe 4 Runden mit höchstens 3 Fehlversuchen.",
      anleitung: "Wähle oben eine Maßnahme und tippe die Woche an. Zum Entfernen wähle Streichen. Die Wirkung steht auf den Knöpfen der Maßnahmen.",
    },
  },
  {
    block: "spiel-kreis-rad-rennen",
    solo: {
      id: "rad-rennen",
      titel: "Rad-Rennen",
      kurz: "Ein Rad soll genau am Ziel stehen bleiben. Bestimme die Umdrehungen oder den Radius, dann rollt es los.",
      stufen: {
        1: "Der Radius ist gegeben, du suchst die Zahl der Umdrehungen.",
        2: "Die Umdrehungen sind gegeben, du suchst den Radius.",
        3: "Zwei Räder auf einer Achse, die gleichzeitig am Ziel ankommen sollen.",
      },
      ziel: "Schaffe 5 Runden mit höchstens 2 Fehlern.",
      anleitung: "Eine Umdrehung rollt den Umfang des Rades ab. Beide Räder auf einer Achse drehen sich gleich oft.",
    },
  },
  {
    block: "spiel-koerper-verpackung",
    solo: {
      id: "verpackungs-designer",
      titel: "Verpackungs-Designer",
      kurz: "Entwirf Verpackungen für ein vorgegebenes Volumen und rechne aus, wie viel Material sie brauchen.",
      stufen: {
        1: "Zylinder, Quader und offener Eimer: Volumen und Oberfläche mit einfachen Formeln.",
        2: "Spitztüte und Geschenkpackung mit Mantellinie s (Pythagoras) und ein Zylinder.",
        3: "Zusammengesetzte Körper: Trinkflasche (Zylinder mit Halbkugel), Keksdose mit Kegeldeckel, Eistüte.",
      },
      ziel: "Deine Rechnung darf um höchstens 2 % abweichen, dein Körper um höchstens 5 % vom gewünschten Volumen.",
      anleitung: "Stelle die Maße ein, rechne das Volumen aus und mache die Füllprobe. Passt der Körper, rechnest du die Oberfläche. Der Pappvorrat muss für alle drei Pakete reichen. Nimm einen Taschenrechner.",
    },
  },
  {
    block: "spiel-zahl-folgenfaenger",
    solo: {
      id: "folgenfaenger",
      titel: "Folgenfänger",
      kurz: "Du siehst nur die ersten Glieder. Bestimme den Grenzwert g aus dem Term und wirf ein Netz um die Folge.",
      stufen: {
        1: "Die Netzbreite ist vorgegeben, du suchst den Grenzwert.",
        2: "Suche den Grenzwert und das n, ab dem alle Glieder im Netz liegen.",
        3: "Auch Folgen ohne Grenzwert. Dort passt kein schmales Netz.",
      },
      ziel: "Schaffe 5 Runden mit höchstens 2 Fehlern.",
      anleitung: "Tippe g ein und wirf das Netz. Danach prüft das Fernglas weit rechts. Ein Treffer beim ersten Wurf und ein engeres Netz bringen mehr Fangpunkte.",
    },
  },
];
