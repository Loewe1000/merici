// Physik Jahrgang 11, Kapitel 2 „Ursache von Bewegungen“: alle Generatoren (Katalog: catalog-physik11.ts).
import type { BlockDef } from "../types";
import { dynBlocksA } from "./phy11-dyn-a";
import { dynBlocksB } from "./phy11-dyn-b";

export const phy11DynBlocks: BlockDef[] = [...dynBlocksA, ...dynBlocksB];
