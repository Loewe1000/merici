import type { BurgBereichId } from "./stand.ts";

/** Worum es in einem Bereich geht (Levelseite und Kurs) */
export const BURG_TEXT: Record<BurgBereichId, string> = {
  "burg-turm": "Im Turm sind alle Schlösser codiert: mit Bits, Buchstaben, Strichcodes und Farben. Steig Stockwerk für Stockwerk nach oben und finde das erste Wappen.",
  "burg-hof": "Rund um den Hof liegen Nachrichten in alten Geheimschriften. Verschlüssle, entschlüssle und knacke sie, bis die Eule ihr Wappen hergibt.",
  "burg-gruft": "Unter dem Mausoleum arbeitet der Hof mit zwei Schlüsseln je Person. Schick Nachrichten sicher durch die Gruft, prüfe Unterschriften und hol das Wappen des Mondes.",
  "burg-hoehle": "Drei Portale führen zum Schatz. Hier brauchst du alles aus Turm, Burghof und Gruft. Die drei Wappen bekommst du geschenkt, falls du sie noch nicht hast.",
};
