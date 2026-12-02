// Physik 7, Abschnitt 1.7 Nahrung und Energie. Generatoren nach docs/physik/plan/KATALOG-JG07-08.md; Katalogeinträge in catalog-physik7-joule.ts.
// Übungen: nahrung-wert-lesen und nahrung-vergleichen (phy7-nahrung-lesen.ts), nahrung-portion (phy7-nahrung-rechnen.ts),
// nahrung-kette und nahrung-bedarf (phy7-nahrung-koerper.ts); Bausteine in phy7-nahrung-kit.ts.
import type { BlockDef } from "../types";
import { nahrungVergleichen, nahrungWertLesen } from "./phy7-nahrung-lesen";
import { nahrungPortion } from "./phy7-nahrung-rechnen";
import { nahrungBedarf, nahrungKette } from "./phy7-nahrung-koerper";

export const phy7NahrungBlocks: BlockDef[] = [nahrungWertLesen, nahrungVergleichen, nahrungPortion, nahrungKette, nahrungBedarf];
