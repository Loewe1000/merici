// Verbindung zwischen Spiel und Rahmen: das Spiel meldet, was passiert ist; der Rahmen zeigt Ring, Funken, Wackeln, Serie
// und spielt den Klang. Ohne Rahmen (Vorschau, Tests) passiert einfach nichts.
import { createContext, useContext } from "react";

/** richtig/teil/falsch zählen für Serie und Bilanz; daneben = Fehlversuch ohne Herz; teil = Zwischenerfolg; runde = nächste Runde; sieg = Zugspiel gewonnen */
export type Ereignis = "richtig" | "falsch" | "daneben" | "teil" | "runde" | "sieg";

export interface Gefuehl {
  /** ohneZaehlen: Wirkung zeigen, aber nicht noch einmal für die Serie zählen (dieselbe Antwort war schon gemeldet) */
  melde: (ereignis: Ereignis, ohneZaehlen?: boolean) => void;
}

/** Was der Rahmen während eines Spiels mitzählt (Ersatz, wenn ein Spiel keine Bilanz an onFertig gibt) */
export interface Statistik { richtig: number; fehler: number; serie: number; besteSerie: number }
export const neueStatistik = (): Statistik => ({ richtig: 0, fehler: 0, serie: 0, besteSerie: 0 });

const STUMM: Gefuehl = { melde: () => undefined };
export const GefuehlKontext = createContext<Gefuehl>(STUMM);
export const useGefuehl = () => useContext(GefuehlKontext);
