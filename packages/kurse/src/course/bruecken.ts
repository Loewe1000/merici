/**
 * Brückensätze: ein Satz am Anfang einer Anwenden-Folge, der das Gartenkapitel mit dem
 * Bild der Welt verbindet („Im Garten hast du … benutzt. Hier …“). Ohne diesen Impuls
 * bleibt der Transfer laut Forschung meist aus (docs/KURSARCHITEKTUR.md, 4.2).
 *
 * Je Welt und Gartenkapitel (1 bis 11) ein Satz, Wortwahl nach docs/AUFGABENTEXTE.md:
 * Blocknamen in „…“ exakt wie im Baukasten, keine Python-Namen, keine Fachwörter ohne Erklärung.
 * Gibt es für eine Kombination noch keine Aufgaben, gibt es auch noch keinen Satz;
 * `brueckenSatz` liefert dann einen allgemeinen Satz. Ein Test verlangt für jede Kombination
 * mit Aufgaben einen eigenen Satz.
 */
import type { AnwendenWelt } from "./areas.ts";

export const BRUECKEN: Readonly<
  Record<AnwendenWelt, Readonly<Partial<Record<number, string>>>>
> = {
  "rakete": {
    "1": "Im Garten hast du Befehle hintereinander gesetzt; hier steuerst du die Rakete mit „Geradeaus fliegen“ und „Nach links lenken“ durch die Asteroiden.",
    "2": "Im Garten hast du längere Wege geplant und Fehler in einem Plan gesucht; hier planst du den ganzen Kurs der Rakete und findest Fehler im Kursprogramm.",
    "3": "Im Garten hast du „wiederhole … mal“ benutzt; hier lässt du die Rakete damit ein Muster aus Sternen fliegen.",
    "4": "Im Garten hast du Wiederholungen ineinander gesetzt; hier fliegt die Rakete mit einer Wiederholung in der Wiederholung eine Sternenwelle.",
    "5": "Im Garten hast du mit „wenn … dann … sonst“ auf das reagiert, was vor dir liegt; hier fragt die Rakete mit „Asteroid voraus?“ und weicht aus.",
    "6": "Im Garten hast du mit „solange“ wiederholt, bis etwas erreicht war; hier fliegt die Rakete, solange sie noch unterwegs ist.",
    "7": "Im Garten hast du dir mit Variablen Zahlen gemerkt; hier merkt sich die Rakete damit Spuren und zählt ihre Lenkmanöver.",
    "8": "Im Garten hast du mit dem „für“-Block mitgezählt; hier lenkt die Rakete nach dem Zählwert und fliegt Stufen, die von Stufe zu Stufe länger werden.",
    "9": "Im Garten hast du mit „definiere“ eigene Funktionen gebaut; hier bekommt ein Ausweichmanöver der Rakete einen Namen, und du rufst es immer wieder auf.",
    "10": "Im Garten hast du Zahlen und Text mit „nächste Eingabe“ gelesen; hier funkt die Station der Rakete Reihen, Zielspur und Kursplan zu.",
    "11": "Im Garten hast du mit Listen Einträge über ihren Index gelesen; hier fliegt die Rakete einen Plan, den eine Liste Eintrag für Eintrag vorgibt."
  },
  "turtle": {
    "1": "Im Garten hast du Befehle nacheinander ausgeführt; hier zeichnet die Schildkröte mit „gehe … Schritte“ und „drehe rechts um … Grad“ ihre ersten Figuren.",
    "2": "Im Garten hast du längere Wege geplant und Fehler in einem Plan gesucht; hier planst du Figuren der Schildkröte und findest Fehler im Zeichenprogramm.",
    "3": "Im Garten hast du „wiederhole 4-mal“ benutzt. Hier zeichnet die Schildkröte damit ein Quadrat.",
    "4": "Im Garten hast du Wiederholungen ineinander gesetzt; hier zeichnet die Schildkröte mit einer Wiederholung in der Wiederholung Quadrat um Quadrat zu einer Blume.",
    "5": "Im Garten hast du mit „wenn … dann … sonst“ entschieden; hier entscheidet die Schildkröte mit „Stift unten?“, ob sie malt oder den Stift hebt.",
    "6": "Im Garten hast du mit „solange“ wiederholt, bis etwas erreicht war; hier läuft die Schildkröte mit „solange Platz für … Schritte?“ bis an den Zaun und dreht dort ab.",
    "7": "Im Garten hast du Variablen mit „setze … auf …“ und „ändere … um …“ verändert; hier wächst damit die Länge der Linie, bis eine Spirale entsteht.",
    "8": "Im Garten hast du mit dem „für“-Block mitgezählt; hier macht die Schildkröte mit der Zählvariable ihre Linien länger, bis Treppen und Strahlen entstehen.",
    "9": "Im Garten hast du mit „definiere“ eigene Funktionen gebaut; hier definierst du Figuren der Schildkröte und rufst sie immer wieder auf.",
    "10": "Im Garten hast du Zahlen mit „nächste Eingabe“ gelesen; hier bestimmt eine Eingabe, wie groß die Schildkröte ihre Figur zeichnet.",
    "11": "Im Garten hast du mit Listen Einträge über ihren Index gelesen; hier zeichnet die Schildkröte Linie für Linie, wie es eine Liste vorgibt."
  },
  "pixel": {
    "1": "Im Garten hast du Befehle nacheinander ausgeführt; hier malt der Roboter mit „nach rechts fahren“ und „Feld malen“ seinen ersten Strich.",
    "2": "Im Garten hast du längere Wege geplant und Fehler in einem Plan gesucht; hier planst du die Fahrt des Roboters und findest Fehler im Malprogramm.",
    "3": "Im Garten hast du „wiederhole … mal“ benutzt; hier malt der Roboter damit ganze Linien und Rahmen auf die Leinwand.",
    "4": "Im Garten hast du Wiederholungen ineinander gesetzt; hier malt der Roboter damit Zeile für Zeile Flächen und Streifen auf die Leinwand.",
    "5": "Im Garten hast du mit „wenn … dann … sonst“ entschieden; hier prüft der Roboter mit „Feld ist markiert“, ob er ein Feld malt oder löscht.",
    "6": "Im Garten hast du mit „solange“ wiederholt, bis etwas erreicht war; hier fährt der Roboter, solange das Feld nicht markiert ist.",
    "7": "Im Garten hast du mit Variablen und Rechnen gearbeitet; hier rechnet der Roboter mit Spalte, Zeile und Breite der Leinwand, um zu entscheiden, welche Felder er malt.",
    "8": "Im Garten hast du den „für“-Block mit seiner Zählvariable benutzt; hier läuft der Roboter damit Feld für Feld über die Leinwand und liest, was dort steht.",
    "9": "Im Garten hast du mit „definiere“ eigene Funktionen gebaut; hier malt der Roboter Rahmen und Quadrate mit einer Funktion, die du mehrmals aufrufst.",
    "10": "Im Garten hast du Zahlen mit „nächste Eingabe“ gelesen; hier bestimmt eine Eingabe, wie hoch der Roboter eine Säule malt.",
    "11": "Im Garten hast du mit Listen Einträge über ihren Index gelesen; hier malt der Roboter aus einer Liste von Zahlen oder Bits ein Diagramm oder ein Bild."
  },
  "musik": {
    "1": "Wie im Garten laufen Befehle nacheinander ab. Hier setzt du mit „Ton spielen“ und „Pause“ Töne in eine Reihe, und die Spieluhr spielt ein Lied.",
    "2": "Im Garten hast du längere Wege geplant und Fehler in einem Plan gesucht; hier planst du eine Melodie Ton für Ton und suchst den Ton, der nicht passt.",
    "3": "Wie im Garten wiederholt „wiederhole … mal“ Befehle, ohne dass du sie mehrmals schreibst. Hier wiederholst du damit Trommelwirbel und ganze Liedzeilen.",
    "4": "Wie im Garten darf eine Wiederholung in einer Wiederholung stehen. Hier baust du so Takte aus Schlägen und Strophen aus Takten.",
    "5": "Wie im Garten entscheidet „wenn … dann … sonst“ zwischen zwei Wegen. Hier fragt die Spieluhr mit „Schlag ist betont“, ob sie groß oder klein trommelt oder laut oder leise spielt.",
    "6": "Wie im Garten wiederholt „solange“, bis etwas erreicht ist. Hier spielt die Spieluhr, solange noch etwas zu spielen ist: Noten auf der Karte oder Schläge im Takt.",
    "7": "Wie im Garten merkt sich eine Variable eine Zahl, und du vergleichst Zahlen. Hier merkt eine Variable die Lautstärke oder den Ton, und du vergleichst „Schlag im Takt“ mit einer Zahl.",
    "8": "Wie im Garten zählt der „für“-Block mit einer Zählvariable mit. Hier ist die Zählvariable der Ton, und es entstehen Tonleitern und Arpeggien.",
    "9": "Wie im Garten baut „definiere“ einen eigenen Befehl. Hier spielen eigene Befehle einen Trommeltakt oder dasselbe Motiv mit verschiedenen Starttönen.",
    "10": "Wie im Garten liest „nächste Eingabe“ eine Zahl ein. Hier liest die Spieluhr eine Notenkarte und spielt, was darauf steht.",
    "11": "Wie im Garten liest du Einträge einer Liste über ihren Index. Hier steht eine Melodie als Liste, die du vorwärts, rückwärts oder nach dem höchsten Ton durchgehst."
  }
};
