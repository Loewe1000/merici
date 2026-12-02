// Physik 5, Kapitel 2: die übrigen Übungen (phy5-strom-bild.ts: Abschnitte 2.1 bis 2.3, phy5-strom-alltag.ts: Abschnitte 2.4 bis 2.7), von phy5-strom.ts angehängt.
import type { BlockDef } from "../types";
import { phy5StromAlltag } from "./phy5-strom-alltag";
import { phy5StromBild } from "./phy5-strom-bild";

export const phy5StromRest: BlockDef[] = [...phy5StromBild, ...phy5StromAlltag];
