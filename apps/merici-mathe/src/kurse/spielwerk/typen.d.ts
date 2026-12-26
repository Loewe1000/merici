// Gemeinsame Form der Lernspiele: jedes bringt index.js (starteSpiel) und level.js (KAPITEL) mit.
export interface Level {
  /** steht im Fortschritt der Kinder: nie ändern */
  id: string;
  name: string;
  /** Aufgabe und Tipp in einem Satz, reiner Text (stehen auch in der Übersicht der Lehrkraft) */
  text: string;
  tipp: string;
  /** immer neue Lage, freiwillig */
  zufall?: boolean;
  [angabe: string]: unknown;
}
export interface Kapitel { name: string; /** ein Satz */ ziel: string; level: readonly Level[] }
export interface Ort { nummer?: number; /** danach geht es zur Übersicht */ letztes?: boolean; /** erst die Einführung zum Mitmachen */ erklaeren?: boolean }
export interface Optionen {
  hinaus: { text: string; tu(): void };
  stumm?: boolean;
  ton?(stumm: boolean): void;
  melde?: { /** stufe: 1 für den ersten Tipp */ tipp?(stufe?: number): void; /** ein Versuch ging daneben */ versuch?(): void; geschafft?(): void; weiter?(): void };
  /** Eintrag „Fehler melden“ hinter dem Fragezeichen, immer der letzte; ohne gibt es ihn nicht */
  melden?(spiel: { /** kurzer Stand als Text */ stand(): string; /** Fokus nach dem Dialog */ zurueck(): void }): void;
  /** von der Lehrkraft für die Klasse festgelegt: Einstellung des Kurses → Wert (schreibweise.js) */
  einstellungen?: Readonly<Record<string, string>>;
  /** Sammelhefte und Rekorde auf diesem Gerät */
  speicher?: { lies(): Record<string, unknown>; schreib(daten: Record<string, unknown>): void };
}
export interface Spiel { starte(level: Level, ort?: Ort): void; beende(): void }
