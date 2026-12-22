// Prüfung der Fach-Bausteine (Lücken und Knoten, die nur ein Fach kennt, siehe FachInhalte/FachLuecken in types.ts).
// Die App meldet sie einmal in ihrer src/content/check.ts an; check.ts dieses Pakets fragt hier nach, sobald es einen Baustein nicht selbst kennt.
import type { FachEingabe, FachInhalt, FachLuecke, GapInput, GapVerdict } from "./types";
import type { AnyGap } from "./check";

export interface FachPruefung {
  /** Lücken eines Fach-Knotens in Reihenfolge ([] = reine Anzeige) */
  luecken(node: FachInhalt): readonly AnyGap[];
  /** leere Eingabe */
  leer(gap: FachLuecke): FachEingabe;
  /** richtige Eingabe („Lösung zeigen“, Selbsttests) */
  loesung(gap: FachLuecke): GapInput;
  /** Urteil über eine Eingabe; eine Eingabe anderer Art ist falsch */
  pruefe(gap: FachLuecke, input: GapInput): GapVerdict;
  /** Regeln über mehrere Lücken eines Schritts hinweg (ändert verdicts) */
  danach?(gaps: readonly AnyGap[], inputs: readonly GapInput[], verdicts: GapVerdict[]): void;
}

let pruefung: FachPruefung | null = null;

export function registerFachPruefung(neu: FachPruefung): void { pruefung = neu; }

export const fachBekannt = (): boolean => pruefung !== null;

/** angemeldete Prüfung; fehlt sie, ist der Baustein unbekannt (der Aufrufer macht den Schritt dann unprüfbar statt abzustürzen) */
export function fachPruefung(): FachPruefung {
  if (!pruefung) throw new Error("Fach-Baustein ohne angemeldete Prüfung (registerFachPruefung fehlt)");
  return pruefung;
}
export const fachDanach = (gaps: readonly AnyGap[], inputs: readonly GapInput[], verdicts: GapVerdict[]): void => pruefung?.danach?.(gaps, inputs, verdicts);
