// Typen für level.js: was der Kurs vom Spiel wissen muss.
export interface Bahn { id: string; name: string; text: string; tipp: string; zufall?: string }
export interface BahnKapitel { name: string; ziel: string; bahnen: Bahn[] }
export const KAPITEL: Record<"geraden" | "parabeln" | "kurven" | "tangenten", BahnKapitel[]>;
export const BAHNEN: Bahn[];
export const PROBEBAHN: Bahn;
