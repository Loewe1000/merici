// Fehlerarten-Texte für die Gittermethode (mul=gitter): überschreiben einzelne Einträge aus k2-kinds.ts
// (Stichwort, Regel, nächster Handgriff, Lösungsweg-Zeile), wenn das Kind dieses Verfahren gewählt hat.
// Nur Arten eintragen, deren Text sich je Verfahren unterscheidet – jede eingetragene Art macht die Aufgabe
// verfahrensabhängig (util-k2a.ts kindInfo fragt dann useMethod ab). Neue Codes ohne Gegenstück dürfen hier stehen.
//
// Hier stehen nur neue Codes gm.* (Gitter) ohne Gegenstück im Standardverfahren: Sie kommen nur in Gitter-Fassungen vor
// (util-k2b-lattice.ts, k2b-schriftlich-mul.ts). Gemeinsame Arten (sw.zwei-ziffern, mul.einmaleins …) werden bewusst
// NICHT überschrieben – sonst würden auch Additionsaufgaben von der Multiplikationswahl abhängen.

import type { KindInfo } from "./k2-kinds";

const k = (tag: string, rule: string | undefined, next: string, short: string): KindInfo => ({ tag, ...(rule ? { rule } : {}), next, short });

const GITTER = {
  "gm.zehner-einer-vertauscht": k("Zehner und Einer vertauscht",
    "Im Kästchen stehen die Zehner des Produkts im Dreieck oben links, die Einer im Dreieck unten rechts.",
    "Rechne das Produkt im Kästchen noch einmal und schreibe die Zehnerziffer nach oben links.",
    "Zehner oben links, Einer unten rechts."),
  "gm.kaestchen-zwei-ziffern": k("Ganzes Produkt in einem Dreieck",
    "Jedes Dreieck im Kästchen bekommt genau eine Ziffer: oben links die Zehner, unten rechts die Einer.",
    "Teile das Produkt in Zehner und Einer auf.",
    "In ein Dreieck gehört nur eine Ziffer."),
  "gm.diagonal-uebertrag": k("Übertrag vergessen",
    "Ist die Summe einer Diagonale zweistellig, kommt ihre Zehnerziffer als Übertrag in die nächste Diagonale links.",
    "Prüfe, ob die Diagonale rechts daneben eine zweistellige Summe hatte.",
    "Der Übertrag aus der Diagonale rechts fehlt."),
  "gm.diagonale-falsch": k("Diagonale falsch addiert",
    "Zu einer Diagonale gehören alle Ziffern zwischen den beiden schrägen Linien – aus allen Kästchen, durch die sie läuft.",
    "Fahre die Diagonale mit dem Finger entlang und addiere jede Ziffer darin.",
    "In der Diagonale fehlt eine Ziffer."),
  "gm.diagonale-zwei-ziffern": k("Zwei Ziffern in einem Feld",
    "Am Rand steht für jede Diagonale nur eine Ziffer; die Zehnerziffer der Summe kommt als Übertrag in die nächste Diagonale.",
    "Schreibe nur die Einerziffer der Diagonalsumme hin.",
    "Hier steht nur eine Ziffer."),
  "gm.diagonale-zehnerziffer": k("Zehnerziffer statt Einerziffer",
    "An den Rand kommt die Einerziffer der Diagonalsumme, die Zehnerziffer ist der Übertrag für die nächste Diagonale.",
    "Schreibe die Einerziffer der Diagonalsumme hin.",
    "Die Einerziffer kommt an den Rand."),
  "gm.ablese-richtung": k("Falsch herum abgelesen",
    "Das Ergebnis liest du am Rand von oben links nach unten rechts ab – von der größten Stelle bis zu den Einern.",
    "Beginne mit der Ziffer oben links und lies am Rand entlang bis unten rechts.",
    "Von oben links nach unten rechts lesen."),
  "gm.zeile-fehlt": k("Zeile im Gitter fehlt",
    "Jede Ziffer des zweiten Faktors bekommt im Gitter eine eigene Zeile, jede Ziffer des ersten Faktors eine eigene Spalte – auch die 0.",
    "Zähle die Ziffern beider Faktoren und vergleiche mit den Zeilen und Spalten des Gitters.",
    "Auch die 0 bekommt eine Zeile."),
  "gm.zeilen-mehr": k("Mehr Zeilen im Gitter",
    "Für jede Ziffer des zweiten Faktors bekommt das Gitter eine Zeile.",
    "Zähle die Ziffern des zweiten Faktors.",
    "So hat das Gitter mehr Zeilen."),
} as const satisfies Record<string, KindInfo>;

/** Fehlerart nur der Gittermethode (gm.*) */
export type GitterKind = keyof typeof GITTER;

export const MUL_GITTER_KINDS: Readonly<Record<string, KindInfo>> = GITTER;
