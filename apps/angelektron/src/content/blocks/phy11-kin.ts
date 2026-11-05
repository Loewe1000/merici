// Physik Jahrgang 11, Kapitel 1 „Bewegungen“: alle Generatoren (Katalog: catalog-physik11.ts). Nicht umgesetzt: kin-wurf-bahn (Format wurf-bahn fehlt).
import type { BlockDef } from "../types";
import { kinBlocksA } from "./phy11-kin-a";
import { kinBlocksB } from "./phy11-kin-b";

export const phy11KinBlocks: BlockDef[] = [...kinBlocksA, ...kinBlocksB];
