// Physik 7, Abschnitte 4.1 Die elektrische Ladung und 4.2 Ladung und Strom, Elektronenmodell. Generatoren nach docs/physik/plan/KATALOG-JG07-08.md;
// Katalogeinträge in catalog-physik7-ladung.ts. Die Übungen stehen in phy7-ladung-a.ts (4.1) und phy7-strom-a.ts, phy7-strom-b.ts (4.2).
import type { BlockDef } from "../types";
import { phy7LadungAbloecke } from "./phy7-ladung-a";
import { phy7StromAbloecke } from "./phy7-strom-a";
import { phy7StromBBloecke } from "./phy7-strom-b";

export * from "./phy7-ladung-kit";

export const phy7LadungBlocks: BlockDef[] = [...phy7LadungAbloecke, ...phy7StromAbloecke, ...phy7StromBBloecke];
