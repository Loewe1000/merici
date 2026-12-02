// Fehlerarten-Texte für die Addition mit Übertrag oben (add=oben): überschreiben einzelne Einträge aus k2-kinds.ts
// (Stichwort, Regel, nächster Handgriff, Lösungsweg-Zeile), wenn das Kind dieses Verfahren gewählt hat.
// Nur Arten eintragen, deren Text sich je Verfahren unterscheidet – jede eingetragene Art macht die Aufgabe
// verfahrensabhängig (util-k2a.ts kindInfo fragt dann useMethod ab). Neue Codes ohne Gegenstück dürfen hier stehen.
// Stand AP6: bewusst leer. Die Additions-Arten (sw.uebertrag-vergessen, sw.uebertrag-groesse, sw.zwei-ziffern,
// sw.zehnerziffer, sw.uebertrag-zu-viel, sw.spalte-nachrechnen, sl.*, wo.*) sagen nicht, WO der Übertrag steht, und
// passen deshalb zu beiden Verfahren. Außerdem nutzt die Multiplikation dieselben Codes beim Addieren der Teilprodukte
// (addDigitMistakesW) – dort steht der Übertrag nicht oben; eine Überschreibung hier wäre dort falsch und würde jede
// Multiplikationsaufgabe zusätzlich nach add aufspalten. Ortsangaben („oben über der nächsten Spalte“) stehen deshalb
// in den Schemata und Texten (util-k2b-add.ts, k2b-schriftlich-add.ts) über byMethod("add", …).

import type { KindInfo } from "./k2-kinds";

export const ADD_OBEN_KINDS: Readonly<Record<string, KindInfo>> = {};
