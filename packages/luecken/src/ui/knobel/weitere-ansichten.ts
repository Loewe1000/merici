// Gemeinsame Liste: Ansichten neuer Brettarten, Formen, Bilder und Aufdrucke, EINE Zeile je Datei, alphabetisch. Die Datei selbst wird erst geladen,
// wenn ein Rätsel sie braucht; hier steht nur, was der Rahmen vorher wissen muss (Höhe am Handy). Regeln und Texte: content/knobel/weitere.ts.
import { aufdruckAnsicht, brettAnsicht, formAnsicht, kartenBildAnsicht, zahlenBildAnsicht } from "./ansichten";

export { aufdruckAnsicht, brettAnsicht, formAnsicht, kartenBildAnsicht, zahlenBildAnsicht };

// ab hier die Zeilen
brettAnsicht("dreieck", () => import("./DreieckAnsicht"), { handy: 330 });
brettAnsicht("eckenzug", () => import("./EckenzugAnsicht"), { handy: 394 });
brettAnsicht("faecher", () => import("./FaecherAnsicht"), { handy: 380 });
brettAnsicht("faltblatt", () => import("./FaltblattAnsicht"), { handy: (b) => b.zeilen * 75 + 125 });
brettAnsicht("fenster", () => import("./FensterAnsicht"), { handy: 310 });
brettAnsicht("gruppen", () => import("./GruppenAnsicht"), { handy: (brett) => brett.gruppen * (brett.gruppen > 2 ? 122 : 136) + (brett.kette ? 36 : 0) });
brettAnsicht("kette", () => import("./KetteAnsicht"), { handy: (brett) => ("zahl" in brett.start ? 330 : 404) });
brettAnsicht("komma", () => import("./KommaAnsicht"), { handy: (brett) => (brett.zahlen.length > 4 ? 344 : 318) });
brettAnsicht("kranz", () => import("./KranzAnsicht"), { handy: 420 });
brettAnsicht("kreise", () => import("./KreiseAnsicht"), { handy: ({ feld: f }) => ((f.yMax - f.yMin + 0.6) * 366) / (f.xMax - f.xMin + 0.6) + 52 });
brettAnsicht("kuchen", () => import("./KuchenAnsicht"), { handy: (b) => ((b.hoehe + 6.2) * 366) / (b.breite + 3.6) });
brettAnsicht("mischen", () => import("./MischenAnsicht"), { handy: (brett) => (brett.kruege.length > 5 ? 412 : 320) });
brettAnsicht("muenzen", () => import("./MuenzenAnsicht"), { handy: (brett) => (brett.automaten.length > 1 ? 440 : 372) });
brettAnsicht("raeder", () => import("./RaederAnsicht"), { handy: (b) => Math.min(394, ((b.hoehe + 3.6) * 366) / (b.breite + 0.3)) });
brettAnsicht("rechtecke", () => import("./RechteckeAnsicht"), { handy: (b) => Math.max(320, Math.min(((b.zeilen + 0.32) * 366) / (b.spalten + 0.32), b.zeilen * 48) + 52) });
brettAnsicht("spiegeln", () => import("./SpiegelnAnsicht"), { handy: 420 });
brettAnsicht("staebe", () => import("./StaebeAnsicht"), { handy: 390 });
brettAnsicht("torwand", () => import("./TorwandAnsicht"), { handy: (b) => ((1.12 + 2 * 1.86) * 366) / Math.max(4.6, Math.ceil(b.schuesse / 2)) });
brettAnsicht("wand", () => import("./WandAnsicht"), { handy: (brett) => 148 + brett.reihen * 49 });
brettAnsicht("winkelnetz", () => import("./WinkelnetzAnsicht"), { handy: (b) => ((b.hoehe + 0.24) * 366) / (b.breite + 0.24) + 52 });
brettAnsicht("wippe", () => import("./WippeAnsicht"), { handy: 280 });
brettAnsicht("zerlegen", () => import("./ZerlegenAnsicht"), { handy: (b) => (Math.max(...b.ecken.map((p) => p[1])) + 2.7) * 39 + 52 });
formAnsicht("zahlen", "brote", () => import("./BroteAnsicht"), { handy: (brett) => Math.ceil(brett.felder.length / 2) * 70 + 138 });
formAnsicht("zahlen", "digitaluhr", () => import("./UhrAnsicht"), { handy: (b) => (b.uhrBilder?.length === 2 ? 372 : 392) });
formAnsicht("zahlen", "dose", () => import("./DoseAnsicht"), { handy: (brett) => 255 + (brett.dose?.morgen ? 2 : brett.dose?.teile.length ?? 2) * 38 });
formAnsicht("zahlen", "plusmal", () => import("./PlusmalAnsicht"), { handy: 370 });
formAnsicht("zahlen", "stange", () => import("./StangeAnsicht"), { handy: (brett) => 180 + (brett.felder.length - 1) * 41 });
formAnsicht("zahlen", "steinwaage", () => import("./SteinwaageAnsicht"), { handy: (brett) => 372 + (brett.steinwaage?.allein ? 24 : 0) });
formAnsicht("zahlen", "zeigeruhr", () => import("./ZeigeruhrAnsicht"), { handy: (brett) => (brett.zeigeruhr?.gefunden ? 292 : 420) });
zahlenBildAnsicht("stern", () => import("./SternBild"), { handy: 118 });
kartenBildAnsicht("bahn", () => import("./BahnBild"));
kartenBildAnsicht("duelltafel", () => import("./DuelltafelBild"));
kartenBildAnsicht("duellwuerfel", () => import("./DuellwuerfelBild"));
aufdruckAnsicht("prozent", () => import("./ProzentAufdruck"));
