// Oberfläche der Lernspiele: Bretter der Zugspiele, Einzelspiele und kleine Vorschauen. Apps melden ihre Spiele hier an
// (Mathe: apps/merici-mathe/src/spiele/ui.ts), die Regeln getrennt in src/spiele/index.ts (registriereSpiele).
import type { ComponentType } from "react";
import type { GegnerStufe } from "../../spiele/types";
import type { Partie } from "./partie";

export interface SoloProps {
  stufe: GegnerStufe;
  /** Das Spiel ist zu Ende: Stufe geschafft oder nicht. Das Spiel zeigt vorher selbst, was passiert ist. */
  onFertig: (geschafft: boolean) => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type BrettKomponente = ComponentType<{ partie: Partie<any, any> }>;

export const BRETTER: Record<string, BrettKomponente> = {};
export const SOLO_UI: Record<string, ComponentType<SoloProps>> = {};
export const VORSCHAUEN: Record<string, ComponentType> = {};

export function registriereSpielUi(id: string, teile: { brett?: BrettKomponente; solo?: ComponentType<SoloProps>; vorschau?: ComponentType }): void {
  if (teile.brett) BRETTER[id] = teile.brett;
  if (teile.solo) SOLO_UI[id] = teile.solo;
  if (teile.vorschau) VORSCHAUEN[id] = teile.vorschau;
}
