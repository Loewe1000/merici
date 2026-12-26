// Oberfläche der Lernspiele: Bretter der Zugspiele, Einzelspiele und kleine Vorschauen. Apps melden ihre Spiele hier an
// (Mathe: apps/merici-mathe/src/spiele/ui/index.ts), die Regeln getrennt in src/spiele/index.ts (registriereSpiele).
import type { ComponentType } from "react";
import type { Bilanz, GegnerStufe } from "../../spiele/types";
import type { Welt } from "./gefuehl/welten";
import type { Partie } from "./partie";

export interface SoloProps {
  stufe: GegnerStufe;
  /** Das Spiel ist zu Ende: Stufe geschafft oder nicht. Das Spiel zeigt vorher selbst, was passiert ist. */
  onFertig: (geschafft: boolean, bilanz?: Bilanz) => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type BrettKomponente = ComponentType<{ partie: Partie<any, any> }>;

export const BRETTER: Record<string, BrettKomponente> = {};
export const SOLO_UI: Record<string, ComponentType<SoloProps>> = {};
export const VORSCHAUEN: Record<string, ComponentType> = {};
const WELTEN: Record<string, Welt> = {};
export const weltVon = (spiel: string): Welt => WELTEN[spiel] ?? "insel";

export function registriereSpielUi(id: string, teile: { brett?: BrettKomponente; solo?: ComponentType<SoloProps>; vorschau?: ComponentType; welt?: Welt }): void {
  if (teile.welt) WELTEN[id] = teile.welt;
  if (teile.brett) BRETTER[id] = teile.brett;
  if (teile.solo) SOLO_UI[id] = teile.solo;
  if (teile.vorschau) VORSCHAUEN[id] = teile.vorschau;
}
