// Typen zur Schnittstelle des Spiels (app.js, Kommentar über starteSpiel). Diese Datei gehört zu Merici und wird beim Holen nicht überschrieben.
export interface SpielVorgabe { id: string; nummer: number; umgebung: boolean; sterne?: number }
export interface Wirt {
  level: SpielVorgabe;
  speicher: Pick<Storage, "getItem" | "setItem">;
  zurueck(): void;
  zurueckText?: string;
  weiter(): void;
  weiterText?: string;
  ereignis(art: "start" | "pruefung" | "sterne", daten?: { richtig?: boolean; anzahl?: number }): void;
}
export interface Spiel { demo: unknown; bereit: Promise<void>; ladeLevel(level: SpielVorgabe): void; beende(): void }
export function starteSpiel(wurzel: HTMLElement, wirt: Wirt): Spiel;
