import type { BurgBereichId } from "./ids.ts";

/** Worum es in einem Bereich geht (Levelseite und Kurs) */
export const BURG_TEXT: Record<BurgBereichId, string> = {
  "burg-turm": "Im Turm sind alle Schlösser codiert, Zahlen und Bilder stecken in Bits. Steig Stockwerk für Stockwerk nach oben und finde das erste Wappen.",
  "burg-hof": "Rund um den Hof liegen Nachrichten in alten Geheimschriften. Verschlüssle, entschlüssle und knacke sie, bis die Eule ihr Wappen hergibt.",
  "burg-gruft": "Unter dem Mausoleum arbeitet der Hof mit zwei Schlüsseln je Person. Schick Nachrichten sicher durch die Gruft, prüfe Unterschriften und hol das Wappen des Mondes.",
  "burg-hoehle": "Hinter den Portalen liegt der Schatz. Hier brauchst du, was du in den anderen Bereichen gelernt hast. Die Wappen für die Portale bekommst du geschenkt.",
};
