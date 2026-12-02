// Zahlen für Texte der Kondensator-Erklärseiten: deutsches Komma, Minuszeichen, TeX-Komma (ohne React).
/** Zahl mit deutschem Komma und echtem Minuszeichen */
export const de = (v: number, stellen: number): string => v.toFixed(stellen).replace(".", ",").replace("-", "−");
/** wie `de`, aber für TeX (Komma in geschweifter Klammer, kein Abstand dahinter) */
export const tex = (v: number, stellen: number): string => de(v, stellen).replace(",", "{,}");
