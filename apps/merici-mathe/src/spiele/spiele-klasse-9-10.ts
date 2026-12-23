// Angaben der Spiele für Klasse 9 (Ähnlichkeit, Trigonometrie) und Klasse 10 (Vierfeldertafeln, Potenzen), rein rechnerisch ohne React.
// Logik: schattenwerfer.ts, funkpeilung.ts, vierfeldfall.ts, potenzduell.ts. Oberfläche: ui/Schattenwerfer.tsx usw.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export const SPIELE_KLASSE_9_10: SpielAnmeldung[] = [
  {
    block: "spiel-schattenwerfer",
    solo: {
      id: "schattenwerfer",
      titel: "Schattenwerfer",
      kurz: "Eine Lampe wirft ein Dreieck als Schatten auf eine grüne Zielfigur. Finde den Gitterpunkt, an dem die Lampe steht.",
      stufen: {
        1: "Der Streckfaktor ist gegeben (2 oder 3), der Schatten ist größer.",
        2: "Der Schatten ist kleiner oder steht auf dem Kopf.",
        3: "Den Streckfaktor musst du selbst finden, dann die Lampe.",
      },
      ziel: "Finde in 5 Runden die Lampe, mit höchstens 5 falschen Tipps.",
      anleitung: "In Stufe 3 wählst du zuerst den Streckfaktor. Tippe dann das Gitter an, wo die Lampe steht, und stelle sie auf.",
    },
  },
  {
    block: "spiel-funkpeilung",
    solo: {
      id: "funkpeilung",
      titel: "Funkpeilung",
      kurz: "Ein Schiff in Seenot liegt im Nebel, zwei Leuchttürme peilen es an. Berechne mit dem Sinussatz die Entfernung zu einem Turm und schicke das Rettungsboot los.",
      stufen: {
        1: "Beide Peilwinkel sind spitz, Turmabstand 8, 10 oder 12 km.",
        2: "Ein Peilwinkel ist stumpf.",
        3: "Peilungen sind Kompasskurse von Norden. Erst die Winkel im Dreieck bestimmen.",
      },
      ziel: "Rette in 5 Einsätzen das Schiff, mit höchstens 3 Fehlfahrten.",
      anleitung: "Rechne die Entfernung aus und gib sie ein. Das Boot fährt genau so weit. Zum Abmessen reicht die Skizze nicht.",
    },
  },
  {
    block: "spiel-kommissar-vierfeld",
    solo: {
      id: "kommissar-vierfeld",
      titel: "Kommissar Vierfeld",
      kurz: "Fülle die Tafel aus den Hinweisen. Beweise mit Anteilen, wer der Täter ist.",
      stufen: {
        1: "Drei Hinweise mit absoluten Zahlen.",
        2: "Drei Hinweise, einer mit Prozent.",
        3: "Vier Hinweise, meist Prozente von Teilgruppen und von allen. Nur 3 Fälle.",
      },
      ziel: "Löse 4 Fälle (Stufe 3: 3 Fälle), mit höchstens 3 Fehlern.",
      anleitung: "Trage alle Anzahlen ein und prüfe die Tafel. Dann nennen zwei Zeugen einen Anteil. Belege jeden mit zwei Zahlen aus deiner Tafel und fasse den Täter.",
    },
  },
  {
    block: "spiel-potenz-duell",
    solo: {
      id: "potenz-duell",
      titel: "Potenz-Duell",
      kurz: "Du und die App habt je sieben Karten mit Potenzen. Die größere Karte gewinnt die Runde.",
      stufen: {
        1: "Natürliche Hochzahlen, auch 0 und 1 (2³, 10⁰, 7¹).",
        2: "Negative Hochzahlen und Brüche als Basis (2⁻³, (1/2)⁻²). Die Karten der App liegen verdeckt.",
        3: "Rationale Hochzahlen und Wurzeln (27^(2/3), 4^(−1/2)). Die Karten der App liegen verdeckt.",
      },
      ziel: "Gewinne 5 von 7 Runden. Nach 3 verlorenen Runden ist das Duell vorbei. Beim Ordnen hast du zwei Herzen für Fehler.",
      anleitung: "Tippe deine Karten von der kleinsten zur größten. Danach legt die App eine Karte, und du antwortest mit einer größeren. Gegen eine sehr große Karte kannst du deine schwächste opfern.",
    },
  },
];
