/**
 * Stichwörter der Fehlercodes aus den Kapiteln „Intervalle“ (Jahrgang 6 und 7), für „Häufige Fehler“ (3 bis 40 Zeichen).
 * zusammenfassung.ts nimmt sie vor den eigenen Einträgen auf; dort bereits vorhandene Codes behalten ihr Stichwort.
 */
export const INTERVALL_TAGS: Record<string, string> = {
  "grundton-nicht-mitgezaehlt": "Grundton nicht mitgezählt",
  "zu-weit-gezaehlt": "ein Ton zu viel gezählt",
  "zahl-geraten": "Zahl geraten statt gezählt",
  "zahl-statt-halbtoene": "Zahl im Namen als Halbtöne genommen",
  "klein-gross-verwechselt": "groß und klein verwechselt",
  "art-verwechselt": "Art des Intervalls verwechselt",
  "art-nicht-getauscht": "Art beim Umkehren nicht getauscht",
  "gleiche-zahl": "Zahl beim Umkehren nicht geändert",
  "acht-statt-neun": "beim Umkehren mit 8 statt 9 gerechnet",
  "halbtonstellen-uebersehen": "Halbtonstellen übersehen",
  "schwarze-uebersprungen": "schwarze Tasten nicht mitgezählt",
  "schritte-uebersprungen": "einen Schritt ausgelassen",
  "vorzeichen-als-schritt": "Vorzeichen als Schritt gezählt",
  "vorzeichen-falsch-herum": "Vorzeichen in falscher Richtung",
  "vorzeichen-ignoriert": "Vorzeichen nicht beachtet",
  "zahl-nach-halbtoenen": "Buchstabe nach Halbtönen statt Zahl",
  "oktave-falsch": "falsche Oktave",
};
