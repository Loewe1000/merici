// Zahlen für Texte der Erklär-Level zur Induktion: deutsches Komma, Minuszeichen, TeX-Komma (ohne React).
/** Zahl mit deutschem Komma und echtem Minuszeichen */
export const de = (v: number, stellen: number): string => (Math.abs(v) < 0.5 * 10 ** -stellen ? 0 : v).toFixed(stellen).replace(".", ",").replace("-", "−");
/** wie `de`, aber für TeX (Komma in geschweifter Klammer, kein Abstand dahinter) */
export const tex = (v: number, stellen: number): string => de(v, stellen).replace(",", "{,}");
