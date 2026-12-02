// Helfer für Kapitel 2.6–2.10 (schriftliche Rechenverfahren, Potenzen).
// Kern: Rechenschemata im Format `column` – Stellen rechtsbündig, alle Zeilen gleich breit (mit null aufgefüllt),
// Überträge in einer eigenen kleinen Zeile, Division in der Schreibweise des Buchs („1584 : 6 = 264“, darunter
// „− 12“, Rest mit heruntergezogener Ziffer …).
//
// Aufgeteilt (Verfahrenswahl, PLAN AP0): util-k2b-base.ts (Zellen, Zeilen, Lücken, Lösungsweg-Zeilen) und je Rechenart
// util-k2b-add/-sub/-mul/-div.ts. Diese Datei reexportiert alles – bestehende Importe bleiben gültig.

export * from "./util-k2b-base";
export * from "./util-k2b-add";
export * from "./util-k2b-sub";
export * from "./util-k2b-mul";
export * from "./util-k2b-div";
