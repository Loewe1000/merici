// Angaben der Klasse-5-Spiele dieser Reihe (Kapitel 2 Rechenpfad, 3 Eckenjäger, 4 Zaunbauer und Flächen-Domino,
// 5 Bauplan-Baumeister). Ohne React, damit Browser und Server dieselbe Liste kennen. Angemeldet in index.ts.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";
import { FLAECHEN_DOMINO } from "./flaechenDomino";
import { DOMINO_ANLEITUNG, DOMINO_ZIEL } from "./domino-spiele";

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
    block: "spiel-flaechen-domino", // Kl. 5 · 4 Flächeninhalt und Umfang
    solo: {
      id: FLAECHEN_DOMINO.id,
      titel: "Flächen-Domino",
      kurz: "Figuren, ihre Fläche und ihr Umfang gehören zusammen. Rechne nach und lege die Kette.",
      stufen: {
        1: "Offene Kette aus 6 Steinen, Flächen von Rechtecken und Quadraten, 1 Fangstein.",
        2: "Kreis aus 8 Steinen, Fläche und Umfang gemischt, 2 Fangsteine.",
        3: "Kreis aus 10 Steinen, L-Figuren und Rechtecke aus Teilangaben, 3 Fangsteine.",
      },
      ziel: DOMINO_ZIEL,
      anleitung: DOMINO_ANLEITUNG,
    },
  },
  {
    block: "spiel-bauplan-baumeister", // Kl. 5 · 5 Volumen und Oberflächeninhalt
    solo: {
      id: "bauplan-baumeister",
      titel: "Bauplan-Baumeister",
      kurz: "Baue aus Würfeln Türme auf einem Bauplan. Jeder Auftrag nennt die Zahl der Würfel und eine Oberfläche, die du treffen sollst.",
      stufen: {
        1: "Baue genau so viele Würfel mit dieser Oberfläche, nur 4 Messungen.",
        2: "Baue mit genau n Würfeln die kleinste Oberfläche, live sichtbar.",
        3: "Die Oberfläche wird nicht angezeigt. Du bestimmst sie selbst.",
      },
      ziel: "Erfülle alle Aufträge, mit höchstens 5 Fehlversuchen in Stufe 2, sonst 3.",
      anleitung: "Tippe ein Feld an, um dort einen Würfel zu setzen. Mit „Wegnehmen“ entfernst du einen Würfel.",
    },
  },
];
