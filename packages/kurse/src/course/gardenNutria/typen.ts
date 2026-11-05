import type { GartenLevel } from "../levelFormat/schema.ts";

/** Ein Level des Garten-Kurses: Gartenkapitel (1 bis 11), Level-Dokument und Kennzeichen als Knobelaufgabe. */
export interface KursLevel {
  kapitel: number;
  /** Knobelaufgabe: freiwillig, nie Voraussetzung (`Task.knobel`). */
  knobel?: boolean;
  doc: GartenLevel;
}
