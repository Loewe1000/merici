// Spiele, die auf den gemeinsamen Spielregeln des Kerns stehen (packages/kern/src/spiele): Zugspiele gegen die App oder zu zweit
// und Einzelspiele mit drei Stufen. Hier stehen nur Regeln und Angaben (ohne React), damit Browser und Server dieselbe Liste
// kennen. Die Oberfläche meldet ui/index.ts an, die Kurse dazu stehen in ../kurse/stufenspiele. Nim und Schiffe bringt der Kern mit.
import { registriereSpiele } from "@schule/kern/src/spiele";
import type { SoloSpielInfo } from "@schule/kern/src/spiele/types";
import { landspiel } from "./landnahme";
import { maltausend } from "./maltausend";
import { quadratspiel } from "./schraege-quadrate";
import { teilerjagd } from "./teilerjagd";
import { zaehlspiel } from "./zaehlspiel";
import { zwischenduell } from "./zwischenduell";

const KONSTRUKTIONS_WERKSTATT: SoloSpielInfo = {
  id: "konstruktions-werkstatt",
  titel: "Konstruktions-Werkstatt",
  kurz: "Konstruiere nur mit Zirkel und Lineal, am besten in wenigen Schritten. Jede geschaffte Grundkonstruktion wird dein eigenes Werkzeug.",
  stufen: {
    1: "Grundkonstruktionen: gleichseitiges Dreieck, Mittelsenkrechte, Mittelpunkt, Senkrechte, Lot, Winkelhalbierende.",
    2: "Anwenden: Parallele, Dreieck aus drei Seiten, Kreismittelpunkt, Tangente, 60°-Winkel.",
    3: "Dreieck und Kreis: Umkreis, Inkreis, Schwerpunkt, Höhenschnittpunkt, Thaleskreis, Tangente von außen.",
  },
  ziel: "Löse alle Aufgaben mit höchstens 3 Fehlern. Mehr als 4 Schritte über dem Bestwert zählen als Fehler.",
  anleitung: "Wähle ein Werkzeug und tippe die Punkte an. Mit dem Zirkel tippst du erst den Mittelpunkt, dann einen Punkt des Kreises. Ein freier Radius geht auch, wenn du irgendwohin tippst. Einen gesuchten Punkt setzt du am Ende mit dem Werkzeug Punkt auf den Schnittpunkt.",
};

const ZUFALLS_DETEKTIV: SoloSpielInfo = {
  id: "zufalls-detektiv",
  titel: "Zufalls-Detektiv",
  kurz: "Am Tatort liegt ein Säckchen mit Kugeln. Ziehe, rechne die Anteile aus, vergleiche mit den Mischungen der Verdächtigen und klage die richtige Figur an.",
  stufen: {
    1: "Drei Verdächtige, zwei Farben, Mischungen in Prozent.",
    2: "Drei Farben, Mischungen als Kugelzahlen. Du rechnest die Anteile selbst.",
    3: "Vier Verdächtige mit verschieden großen Säckchen und ähnlichen Anteilen.",
  },
  ziel: "Löse 5 Fälle mit einer Münzkasse und höchstens 2 falschen Anklagen.",
  anleitung: "Ziehe Kugeln, jede kostet 1 Münze und kommt zurück. Tippe eine Figur an, rechne im Beweisblatt den Anteil aus und erhebe Anklage. Richtig gerechnet gibt Münzen zurück. Punkte gibt es vor allem für sichere Beweise: Mehr Kugeln, sicherer Beweis. Ab Fall 3 gibt es einen Komplizen mit fast gleicher Mischung.",
};

const UBOOT_JAGD: SoloSpielInfo = {
  id: "uboot-jagd",
  titel: "U-Boot-Jagd",
  kurz: "Unter Wasser liegt ein U-Boot, das du nicht siehst. Lege eine Sonar-Gerade durch den Raum und finde es mit den Echos.",
  stufen: {
    1: "Ziele auf einen Punkt U. Das Echo nennt den Lotfußpunkt F, damit rechnest du weiter.",
    2: "Das Echo nennt nur den Abstand. Berechne die Koordinaten.",
    3: "Das U-Boot fährt. Berechne Ort und Zeit, am Ende braucht sogar dein Torpedo Zeit.",
  },
  ziel: "Finde alle 3 U-Boote, bevor der Sonar-Vorrat leer ist.",
  anleitung: "Alle drei U-Boote teilen sich einen Vorrat an Peilungen. Wer sparsam peilt, bekommt das Sonar-Abzeichen, steigt im Rang und darf ein Schatzwrack heben. Stelle die Zahlen mit − und + ein und drehe das Bild mit dem Finger.",
};

registriereSpiele([
  ...[zaehlspiel, teilerjagd, landspiel, quadratspiel, maltausend, zwischenduell].map((zug) => ({ zug })),
  ...[KONSTRUKTIONS_WERKSTATT, ZUFALLS_DETEKTIV, UBOOT_JAGD].map((solo) => ({ solo })),
]);
