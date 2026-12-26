// Typen für index.js: der Einstieg in das Spiel.
import type { SpielLevel } from "./level.js";
import type { ZuZweitStand } from "./zuzweit-regeln.js";
export { KAPITEL, LEVEL, neueZahlen } from "./level.js";
export interface Spiel { starte(level: SpielLevel): void; beende(): void }
export interface Rahmen {
  hinaus: { zeichen: "karte" | "zurueck"; text: string; tu(): void };
  stumm?: boolean;
  ton?(stumm: boolean): void;
  /** Eintrag „Fehler melden“ hinter dem Fragezeichen; ohne gibt es ihn nicht */
  melden?(spiel: MeldeStelle): void;
}
/** Was das Spiel dazugibt: kurzer Stand als Text, zurueck() setzt den Fokus nach dem Dialog */
export interface MeldeStelle { stand(): string; zurueck(): void }
export function starteSpiel(element: HTMLElement, optionen: Rahmen & {
  melde?: {
    /** `stufe`: 1 bis 3, bei jedem Öffnen */
    tipp?(level: SpielLevel, stufe: number): void;
    /** ein Lauf oder eine Vorhersage ging daneben */
    versuch?(level: SpielLevel): void;
    geschafft?(level: SpielLevel, ergebnis: { vorhersage: boolean }): void;
    weiter?(level: SpielLevel): void;
  };
}): Promise<Spiel>;

export interface SpielZuZweit {
  /** neuer Stand aus eigener Sicht; `name` heißt das Gegenüber */
  zeige(stand: ZuZweitStand, sitz: 0 | 1, name: string): void;
  beende(): void;
}
/** `senden` schickt einen Zug: null oder ein Satz, warum er nicht geht. Danach muss zeige() den neuen Stand bringen. */
export function starteZuZweit(element: HTMLElement, optionen: Rahmen & { senden(zug: unknown): Promise<string | null> }): Promise<SpielZuZweit>;
