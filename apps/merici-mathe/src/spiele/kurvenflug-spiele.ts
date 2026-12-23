// Angaben der Kurvenflug-Spiele (rein rechnerisch, ohne React). Baustein: kurvenflug.ts, Oberfläche: ui/Kurvenflug.tsx.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export const KURVENFLUG_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-lin-laser",
    solo: {
      id: "laser-raetsel",
      titel: "Laser-Rätsel",
      kurz: "Deine Laserkanone sitzt auf der y-Achse. Stelle Steigung m und y-Achsenabschnitt b ein und sprenge die Kristallsterne.",
      stufen: {
        1: "Ein Stern, ein Regler für m oder b. Die Vorschau gibt es nur in Runde 1.",
        2: "Zwei Sterne, ohne Vorschau: Berechne m und b aus den beiden Punkten.",
        3: "Ein Stern und Wände, die der Laser meiden muss. Werte auch in Viertelschritten.",
      },
      ziel: "Triff in jeder Runde alle Sterne. Jeder Fehlschuss kostet ein Herz. Beim ersten Schuss gibt es 30 Punkte und eine Krone.",
      anleitung: "Stelle die Werte mit Plus und Minus oder im Zahlfeld ein. Mit ± wechselst du das Vorzeichen. Dann feuerst du. Extra: Rechne aus, wo deine Kurve an der Bonusstelle ist, und tippe den Bonuskristall genau dorthin.",
    },
  },
  {
    block: "spiel-par-treffer",
    solo: {
      id: "parabel-treffer",
      titel: "Parabel-Treffer",
      kurz: "Ein Delfin springt und taucht auf der Parabel f(x) = a(x − d)² + e. Stelle a, d und e so ein, dass er durch die Reifen springt.",
      stufen: {
        1: "Ein Regler: Was bewirken a, d und e? Die Vorschau gibt es nur in Runde 1.",
        2: "Ein Wert ist gesperrt, Reifen auf Gitterpunkten, keine Vorschau.",
        3: "Alle drei Werte frei. Zwei Reifen sind gleich hoch, dazu ein dritter Reifen oder Sperren.",
      },
      ziel: "Triff in jeder Runde alle Reifen. Jeder Fehlsprung kostet ein Herz. Beim ersten Sprung gibt es 30 Punkte und eine Krone.",
      anleitung: "Stelle die Werte mit Plus und Minus oder im Zahlfeld ein. Mit ± wechselst du das Vorzeichen. Dann springt der Delfin. Extra: Rechne aus, wo deine Kurve an der Bonusstelle ist, und tippe den Bonusfisch genau dorthin.",
    },
  },
  {
    block: "spiel-per-wellenreiter",
    solo: {
      id: "wellenreiter",
      titel: "Wellenreiter",
      kurz: "Du baust die Welle f(x) = a · sin(b · (x − c)) + d. Dein Surfer soll auf ihr durch alle Ringe fahren.",
      stufen: {
        1: "Ein Wert frei (Amplitude, b oder Mittellinie). Die Vorschau gibt es nur in Runde 1.",
        2: "Amplitude, b und Mittellinie frei, ohne Vorschau, Werte ablesen.",
        3: "Surfstrecke: Jede Runde kommt ein Wert dazu, bis alle vier frei sind. Auch Kosinus, c als Vielfaches von π.",
      },
      ziel: "Triff in jeder Runde alle Ringe. Jeder Sturz kostet ein Herz. Bei der ersten Fahrt gibt es 30 Punkte und eine Krone.",
      anleitung: "Stelle die Werte mit Plus und Minus oder im Zahlfeld ein. Verschiebungen gibst du als Vielfaches von π ein, zum Beispiel 3π/4. Dann surfst du los. Extra: Rechne aus, wo deine Kurve an der Bonusstelle ist, und tippe die Bonusmünze genau dorthin.",
    },
  },
  {
    block: "spiel-fkt-schuetze",
    solo: {
      id: "parameter-schuetze",
      titel: "Parameter-Schütze",
      kurz: "Feuerwerk über der Stadt: Deine Rakete fliegt auf f(x) = a · (x − d)ⁿ + e. Zünde damit alle Laternen.",
      stufen: {
        1: "Hochzahl fest, ein Regler (a oder e). Die Vorschau gibt es nur in Runde 1.",
        2: "Hochzahl fest, ein Wert gesperrt, zwei Regler, ohne Vorschau.",
        3: "Auch die Hochzahl ist unbekannt (Potenz, Hyperbel, Wurzel). Zwei Laternen und Mauern.",
      },
      ziel: "Triff in jeder Runde alle Laternen. Jeder Fehlstart kostet ein Herz. Beim ersten Start gibt es 30 Punkte und eine Krone.",
      anleitung: "Stelle die Werte mit Plus und Minus oder im Zahlfeld ein. Mit ± wechselst du das Vorzeichen. Dann startest du die Rakete. Extra: Rechne aus, wo deine Kurve an der Bonusstelle ist, und tippe die Bonuslaterne genau dorthin.",
    },
  },
];
