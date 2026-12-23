// Angaben der Klasse-5-Spiele dieser Reihe (Kapitel 2 Rechenpfad, 3 Eckenjäger, 4 Zaunbauer und Inselbauer,
// 5 Bauplan-Baumeister). Ohne React, damit Browser und Server dieselbe Liste kennen. Angemeldet in index.ts.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export const KLASSE5_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-rechenpfad", // Kl. 5 · 2 Rechnen mit natürlichen Zahlen
    solo: {
      id: "rechenpfad",
      titel: "Rechenpfad",
      kurz: "Gehe über das Gitter mit Rechenfeldern von oben links nach unten rechts. Am Ziel muss genau die Zielzahl herauskommen.",
      stufen: {
        1: "3 mal 3 Felder mit Plus, Minus und Mal. Am Ziel siehst du die Zwischenergebnisse.",
        2: "3 mal 4 Felder, auch mit Geteilt. Du rechnest die Zwischenergebnisse selbst.",
        3: "Die Felder bilden einen Term mit Klammerfeldern. Es gilt Punkt vor Strich.",
      },
      ziel: "Finde in 4 Runden den Weg zur Zielzahl, mit höchstens 3 Fehlversuchen.",
      anleitung: "Gehe nur nach rechts oder nach unten. Tippe ein Feld auf dem Weg an, um bis dorthin zurückzugehen.",
    },
  },
  {
    block: "spiel-eckenjaeger", // Kl. 5 · 3 Grundbegriffe der Geometrie
    solo: {
      id: "eckenjaeger",
      titel: "Eckenjäger",
      kurz: "Drei Ecken eines Vierecks stehen im Koordinatensystem. Setze die vierte Ecke so, dass die gesuchte Figur entsteht.",
      stufen: {
        1: "Rechteck und Quadrat mit Seiten parallel zu den Achsen.",
        2: "Parallelogramm, schräges Rechteck. Du prüfst selbst, gezeichnet wird erst am Ende.",
        3: "Schräges Quadrat, Raute, Drachen und ein Parallelogramm mit allen drei Möglichkeiten.",
      },
      ziel: "Setze in 4 Runden die richtige Ecke, mit höchstens 3 Fehlversuchen.",
      anleitung: "Tippe einen Gitterpunkt an oder stelle x und y mit − und + ein. Dann tippe auf „Prüfen“.",
    },
  },
  {
    block: "spiel-zaunbauer", // Kl. 5 · 4 Flächeninhalt und Umfang
    solo: {
      id: "zaunbauer",
      titel: "Zaunbauer",
      kurz: "Baue mit einem Zaun ein Rechteck. Stelle die Seiten ein und beobachte, wie sich Fläche und Zaun verändern.",
      stufen: {
        1: "Der Zaun ist fest lang. Suche das Rechteck mit der größten Fläche. Du darfst 5 Rechtecke messen.",
        2: "Eine Seite ist die Hauswand, die Fläche rechnest du selbst.",
        3: "Die Fläche ist fest. Du suchst die Seiten und rechnest die Zaunlänge selbst.",
      },
      ziel: "Finde in 3 Aufträgen die beste Form, mit höchstens 3 Fehlversuchen.",
      anleitung: "Stelle eine Seite ein. Miss die Fläche mit „Fläche messen“ oder trage sie selbst ein. Dann gib deine Wahl ab.",
    },
  },
  {
    block: "spiel-flaechen-domino", // Kl. 5 · 4 Flächeninhalt und Umfang (Inselbauer, früher Flächen-Domino; Block und Spiel-Id sind geblieben)
    solo: {
      id: "domino-flaeche",
      titel: "Inselbauer",
      kurz: "Baue Inseln aus Kacheln, die genau die bestellte Fläche und Küstenlänge haben.",
      stufen: {
        1: "Rechteckige Inseln mit bestellter Fläche und Küste.",
        2: "Beliebige Formen rund um Felsen, die schon im Wasser stehen.",
        3: "Die kürzeste Küste und die größte Fläche finden.",
      },
      ziel: "Baue 4 Inseln, mit höchstens 3 falschen Versuchen.",
      anleitung: "Tippe ins Wasser, um eine Kachel zu setzen. Tippe auf Land, um sie wegzunehmen. Jede Kachel ist 1 m breit.",
    },
  },
  {
    block: "spiel-bauplan-baumeister", // Kl. 5 · 5 Volumen und Oberflächeninhalt
    solo: {
      id: "bauplan-baumeister",
      titel: "Würfelstadt",
      kurz: "Baue Häuser aus Würfeln nach Auftrag. Mit jedem fertigen Haus wächst deine Stadt.",
      stufen: {
        1: "Bauplan nachbauen und kleine Häuser mit passender Oberfläche bauen.",
        2: "Größere Häuser: Oberfläche genau treffen, möglichst klein und möglichst groß.",
        3: "Die Oberfläche wird nicht angezeigt. Du bestimmst sie selbst.",
      },
      ziel: "Erfülle alle Bauaufträge, mit höchstens 4 Fehlversuchen in Stufe 2, sonst 3.",
      anleitung: "Tippe ein Feld an, um dort einen Würfel zu setzen. Mit „Abreißen“ nimmst du einen weg. Mit dem Finger kannst du die Baustelle drehen.",
    },
  },
];
