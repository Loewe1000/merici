// Typen für index.js: der Einstieg in das Spiel.
import type { Rahmen } from "../../term-transporter/spiel/index.js";
import type { Bahn } from "./level.js";
export interface Ort {
  /** Nummer im Kurs, steht vor dem Namen */
  nummer?: number;
  /** danach geht es zur Übersicht statt zur nächsten Bahn */
  letztes?: boolean;
  /** erst die Einführung zum Mitmachen */
  erklaeren?: boolean;
}
export interface Spiel { starte(bahn: Bahn, ort?: Ort): void; beende(): void }
export function starteSpiel(element: HTMLElement, optionen: Rahmen & {
  melde?: {
    /** Stufe 1 bis 3 wurde geöffnet */
    tipp?(stufe?: number): void;
    /** ein Lauf hat nicht alle Sterne geholt */
    versuch?(): void;
    geschafft?(): void;
    weiter?(): void;
  };
}): Promise<Spiel>;
