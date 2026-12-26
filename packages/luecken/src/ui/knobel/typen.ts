import type { Brett, Stand, StandVon } from "../../content/knobel";

/** Eigenschaften jeder Brettansicht: Stand von außen, Züge nach außen. Ohne onStand nur zum Ansehen. */
export interface BrettProps<B extends Brett> {
  brett: B;
  stand: StandVon<B>;
  /** mit = gehört zum vorigen Zug (Wischen): ein Schritt für „Rückgängig“ */
  onStand?: (stand: Stand, mit?: boolean) => void;
  /** Spielfläche (KnobelBrett) */
  imSpiel?: boolean;
}

/** Maße eines Bretts für die Größe in Einheiten (knobel.css rechnet daraus --u) */
export const masse = (breite: number, hoehe: number, fuss = 0): React.CSSProperties => ({ "--b": breite, "--h": hoehe, "--fuss": `${fuss}px` }) as React.CSSProperties;
