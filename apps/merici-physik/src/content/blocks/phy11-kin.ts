// Physik Jahrgang 11, Kapitel 1 „Bewegungen“: alle Generatoren (Katalog: catalog-physik11.ts).
import type { BlockDef } from "../types";
import { kinBlocksA } from "./phy11-kin-a";
import { kinBlocksB } from "./phy11-kin-b";
import { kinWurfBahn } from "./phy11-wurf-bahn";

export const phy11KinBlocks: BlockDef[] = [...kinBlocksA, ...kinBlocksB, kinWurfBahn];
