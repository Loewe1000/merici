// Typen für zuzweit-regeln.js: Regeln der Spiele zu zweit. Der Stand geht die Einbauenden nichts an.
export interface ZuZweitStand { readonly variante: string; readonly runde: number }
export const VARIANTEN: readonly { id: string; titel: string; kurz: string; /** gegeneinander statt miteinander */ gegen: boolean }[];
export function start(variante: string, zufall: () => number): ZuZweitStand;
/** neuer Stand oder ein Satz, warum es nicht geht */
export function zug(stand: ZuZweitStand, sitz: 0 | 1, zug: unknown): ZuZweitStand | string;
export function sicht(stand: ZuZweitStand, sitz: 0 | 1): ZuZweitStand;
/** Wer hat die Runde geschafft? null, solange sie läuft */
export function ergebnis(stand: ZuZweitStand): [boolean, boolean] | null;
