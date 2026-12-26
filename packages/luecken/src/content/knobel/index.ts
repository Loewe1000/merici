// Knobelbrett für Aufgabenautoren: alles, was eine Blockdatei braucht. Beispiele je Brettart: apps/merici-mathe/src/content/blocks/knobel-k5-raetsel/.
export * from "./typen";
export * from "./anordnung";
export * from "./figuren";
export { knobelMessung, knobelRegel, messwerte, pruefeVersuch, versuch, type Befund, type Messwert, type Versuch } from "./regeln";
export { baue, faerbe, freierPlatz, gleicherStand, imVorrat, istFest, istFrei, istLeer, kartenWert, legeKarte, leererStand, nimmKarte, passtAuf, plaetzeVon, setzePunkt, standPasst, stellenVon, tausche, tippe, wasFehlt } from "./brett";
export { rechne, zahlAus } from "./rechnen";
export { brettText, loesungText, messText, standText } from "./text";
export { knobelAufgabe, tippsVon, tippVerraet, type KnobelVorlage } from "./aufgabe";
export { fastRichtig, istStand, knobelMaengel } from "./maengel";
export { istKnobelGap, knobelPruefung, raetselVon } from "./fach";
