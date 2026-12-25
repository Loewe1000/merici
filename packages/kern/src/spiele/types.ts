// Lernspiele (Knobeln und Spielen): gemeinsame Spielregeln für das Spiel gegen die App (läuft im Browser) und für zwei
// Tablets (der Server hält den Stand und prüft jeden Zug mit denselben Regeln). Plan: apps/merici-mathe/docs/plan-knobeln/UEBERSICHT.md.
// Regeln sind reine Funktionen ohne DOM und ohne Server-Abhängigkeit, damit Browser und Server dieselbe Datei nutzen.

export type Sitz = 0 | 1;

export interface Variante {
  id: string;
  titel: string;
  /** ein Satz für die Auswahl */
  kurz: string;
  /** Siegregel in einem Satz (Startseite und „So geht’s“) */
  ziel?: string;
  /** Bedienung für „So geht’s“ im laufenden Spiel (1 bis 3 kurze Sätze); sonst nur `kurz` */
  anleitung?: string;
}

/** Stufe des App-Gegners: 1 = probiert, 2 = manchmal klug, 3 = spielt perfekt */
export type GegnerStufe = 1 | 2 | 3;

export interface SpielDef<S, Z> {
  id: string;
  titel: string;
  varianten: Variante[];
  /** neuer Stand; `beginnt` = wer den ersten Zug hat */
  start(variante: string, rnd: () => number, beginnt: Sitz): S;
  /** Zug prüfen und ausführen: neuer Stand oder Fehlertext für das Kind */
  zug(stand: S, sitz: Sitz, zug: Z): S | string;
  /** wer ziehen darf (null = beide, z. B. Aufstellen; oder Spiel vorbei) */
  amZug(stand: S): Sitz | null;
  /** Sieger oder null */
  sieger(stand: S): Sitz | null;
  /** Nur bei Spielen über mehrere Runden (sieger bleibt dort null): wer die Runde geschafft hat, null, solange sie läuft */
  ergebnis?(stand: S): [boolean, boolean] | null;
  /** Stand aus Sicht eines Sitzes (verdeckt, was der andere nicht sehen darf) */
  sicht(stand: S, sitz: Sitz): S;
  /** ein Satz unter „Diesmal hat die App gewonnen.“ (Hinweis auf die Strategie, ohne sie zu verraten) */
  tippNachNiederlage?: string;
  /** Zug der App (nur für das Spiel gegen die App) */
  appZug(stand: S, sitz: Sitz, stufe: GegnerStufe, rnd: () => number): Z;
}

export const anderer = (sitz: Sitz): Sitz => (sitz === 0 ? 1 : 0);

/**
 * Einzelspiel: allein gegen das Rätsel, drei Stufen. Die Stufe gilt als geschafft, wenn das Spiel es meldet (eigene Regel,
 * z. B. „5 Runden, höchstens 2 Fehler“); Sterne = höchste geschaffte Stufe. Kein Zeitdruck als einziger Reiz, keine Rangliste.
 */
export interface SoloSpielInfo {
  id: string;
  titel: string;
  /** ein bis zwei Sätze: worum es geht (Kinderseite, über der Stufenwahl) */
  kurz: string;
  /** was die Stufen unterscheidet, je ein kurzer Satz */
  stufen: Record<GegnerStufe, string>;
  /** was „geschafft“ heißt, ein Satz („Schaffe 5 Runden mit höchstens 2 Fehlern.“) */
  ziel: string;
  /** Bedienung für „So geht’s“ im laufenden Spiel (1 bis 3 kurze Sätze); fehlt sie, zeigt „So geht’s“ nur `kurz` und `ziel` */
  anleitung?: string;
}

/** Bilanz eines Einzelspiels für das Finale (Spiele geben sie freiwillig als zweites Argument an onFertig) */
export interface Bilanz {
  /** Anzahl Runden des Spiels */
  runden?: number;
  /** davon geschafft */
  geschafft?: number;
  fehler: number;
  /** die meisten richtigen Antworten am Stück */
  besteSerie: number;
}
