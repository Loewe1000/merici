// Typen für level.js: was der Kurs vom Spiel wissen muss.
export interface SpielLevel { id: string; name: string; text: string; tipp: string }
export interface SpielKapitel { name: string; ziel: string; hallen: SpielLevel[] }
export const LEVEL: SpielLevel[];
export const KAPITEL: SpielKapitel[];
/** dieselbe Aufgabe mit anderen Zahlen */
export function neueZahlen(level: SpielLevel, zufall?: () => number): SpielLevel;
