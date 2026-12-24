// Typen für index.js: der Einstieg in das Spiel.
import type { SpielLevel } from "./level.js";
export { KAPITEL, LEVEL } from "./level.js";
export interface Spiel { starte(level: SpielLevel): void; beende(): void }
export function starteSpiel(element: HTMLElement, optionen: {
  hinaus: { zeichen: "karte" | "zurueck"; text: string; tu(): void };
  stumm?: boolean;
  ton?(stumm: boolean): void;
  melde?: {
    tipp?(level: SpielLevel): void;
    /** ein Lauf oder eine Vorhersage ging daneben */
    versuch?(level: SpielLevel): void;
    geschafft?(level: SpielLevel, ergebnis: { vorhersage: boolean }): void;
    weiter?(level: SpielLevel): void;
  };
}): Promise<Spiel>;
