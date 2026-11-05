// Lernspiele (Knobeln und Spielen): gemeinsame Spielregeln für das Spiel gegen die App (läuft im Browser) und für zwei
// Tablets (der Server hält den Stand und prüft jeden Zug mit denselben Regeln). Plan: apps/merici/docs/plan-knobeln/UEBERSICHT.md.
// Regeln sind reine Funktionen ohne DOM und ohne Server-Abhängigkeit, damit Browser und Server dieselbe Datei nutzen.

export type Sitz = 0 | 1;

export interface Variante {
  id: string;
  titel: string;
  /** ein Satz für die Auswahl */
  kurz: string;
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
  /** Stand aus Sicht eines Sitzes (verdeckt, was der andere nicht sehen darf) */
  sicht(stand: S, sitz: Sitz): S;
  /** Zug der App (nur für das Spiel gegen die App) */
  appZug(stand: S, sitz: Sitz, stufe: GegnerStufe, rnd: () => number): Z;
}

export const anderer = (sitz: Sitz): Sitz => (sitz === 0 ? 1 : 0);
