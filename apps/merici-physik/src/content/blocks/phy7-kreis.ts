// Physik 7, Abschnitt 4.3 Der Stromkreis energetisch: Elektronenstrom und Energiestrom. Generatoren nach docs/physik/plan/KATALOG-JG07-08.md; Katalogeinträge in catalog-physik7-kreis.ts.
// Aufbau und Schaltplan: phy7-kreis-bau.ts · Energieketten und Elektronenmodell: phy7-kreis-energie.ts · Sprache und Bedeutung: phy7-kreis-sprache.ts
import type { BlockDef } from "../types";
import { phy7KreisBauBlocks } from "./phy7-kreis-bau";
import { phy7KreisEnergieBlocks } from "./phy7-kreis-energie";
import { phy7KreisSpracheBlocks } from "./phy7-kreis-sprache";

export * from "./phy7-kreis-kit";

export const phy7KreisBlocks: BlockDef[] = [...phy7KreisBauBlocks, ...phy7KreisEnergieBlocks, ...phy7KreisSpracheBlocks];
