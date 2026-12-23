// Angaben der Kurvenflug-Spiele (rein rechnerisch, ohne React). Baustein: kurvenflug.ts, Oberfläche: ui/Kurvenflug.tsx.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export const KURVENFLUG_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-lin-laser",
    solo: {
      id: "laser-raetsel",
      titel: "Laser-Rätsel",
      kurz: "Stelle Steigung m und y-Achsenabschnitt b einer Geraden ein und feuere den Laser. Er soll die Sterne treffen.",
      stufen: {
        1: "Ein Stern, ein Regler für m oder b. Die Vorschau gibt es nur in Runde 1.",
        2: "Zwei Sterne, ohne Vorschau: Berechne m und b aus den beiden Punkten.",
        3: "Ein Stern und Wände, die der Laser meiden muss. Werte auch in Viertelschritten.",
      },
      ziel: "Triff in jeder Runde alle Sterne. Jeder Fehlschuss kostet ein Herz.",
      anleitung: "Stelle die Werte mit Plus und Minus oder im Zahlfeld ein. Mit ± wechselst du das Vorzeichen. Dann feuerst du.",
    },
  },
  {
    block: "spiel-par-treffer",
    solo: {
      id: "parabel-treffer",
      titel: "Parabel-Treffer",
      kurz: "Ein Ball fliegt auf der Parabel f(x) = a(x − d)² + e. Stelle a, d und e ein, er soll durch die Ringe fliegen.",
      stufen: {
        1: "Ein Regler: Was bewirken a, d und e? Die Vorschau gibt es nur in Runde 1.",
        2: "Ein Wert ist gesperrt, Ringe auf Gitterpunkten, keine Vorschau.",
        3: "Alle drei Werte frei, drei Ringe, dazu eine Mauer.",
      },
      ziel: "Triff in jeder Runde alle Ringe. Jeder Fehlwurf kostet ein Herz.",
      anleitung: "Stelle die Werte mit Plus und Minus oder im Zahlfeld ein. Mit ± wechselst du das Vorzeichen. Dann wirfst du.",
    },
  },
  {
    block: "spiel-per-wellenreiter",
    solo: {
      id: "wellenreiter",
      titel: "Wellenreiter",
      kurz: "Ein Gleiter fliegt auf f(x) = a · sin(b · (x − c)) + d. Stelle die Werte so ein, dass er durch die Ringe fliegt.",
      stufen: {
        1: "Ein Wert frei (Amplitude, b oder Mittellinie). Die Vorschau gibt es nur in Runde 1.",
        2: "Amplitude, b und Mittellinie frei, ohne Vorschau, Werte ablesen.",
        3: "Alle vier Werte frei, auch Kosinus, Bogenmaß: c als Vielfaches von π.",
      },
      ziel: "Triff in jeder Runde alle Ringe. Jeder Fehlflug kostet ein Herz.",
      anleitung: "Stelle die Werte mit Plus und Minus oder im Zahlfeld ein. Verschiebungen gibst du als Vielfaches von π ein, zum Beispiel 3π/4. Dann fliegst du los.",
    },
  },
  {
    block: "spiel-fkt-schuetze",
    solo: {
      id: "parameter-schuetze",
      titel: "Parameter-Schütze",
      kurz: "Stelle die Parameter von f(x) = a · (x − d)ⁿ + e ein. Der Graph soll alle Zielpunkte treffen.",
      stufen: {
        1: "Hochzahl fest, ein Regler (a oder e). Die Vorschau gibt es nur in Runde 1.",
        2: "Hochzahl fest, ein Wert gesperrt, zwei Regler, ohne Vorschau.",
        3: "Auch die Hochzahl ist unbekannt (Potenz, Hyperbel, Wurzel). Zwei Ringe und Mauern.",
      },
      ziel: "Triff in jeder Runde alle Ringe. Jeder Fehlschuss kostet ein Herz.",
      anleitung: "Stelle die Werte mit Plus und Minus oder im Zahlfeld ein. Mit ± wechselst du das Vorzeichen. Dann feuerst du.",
    },
  },
];
