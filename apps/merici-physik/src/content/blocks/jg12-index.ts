// Alle Generatoren für Jahrgang 12 (Kapitel 1 bis 9), eine Zeile in blocks/index.ts.
import type { BlockDef } from "../types";
import { elfeldABlocks } from "./jg12-elfeld";
import { kondensatorBlocks } from "./jg12-kondensator";
import { differenzBlocks } from "./jg12-differenz";
import { magfeldABlocks } from "./jg12-magfeld";
import { magfeldBBlocks } from "./jg12-magfeld2";
import { induktionBlocks } from "./jg12-induktion";
import { schwingABlocks } from "./jg12-schwing-a";
import { schwingBBlocks } from "./jg12-schwing-b";
import { welleABlocks } from "./jg12-welle-a";
import { welleBBlocks } from "./jg12-welle-b";
import { lichtABlocks } from "./jg12-licht-a";
import { lichtBBlocks } from "./jg12-licht-b";
import { quantABlocks } from "./jg12-quant-a";
import { quantBBlocks } from "./jg12-quant-b";
import { quantCBlocks } from "./jg12-quant-c";
import { atomABlocks } from "./jg12-atom-a";
import { atomBBlocks } from "./jg12-atom-b";
import { kernABlocks } from "./jg12-kern-a";
import { kernBBlocks } from "./jg12-kern-b";

export const phy12Blocks: BlockDef[] = [
  ...elfeldABlocks,
  ...kondensatorBlocks,
  ...differenzBlocks,
  ...magfeldABlocks,
  ...magfeldBBlocks,
  ...induktionBlocks,
  ...schwingABlocks,
  ...schwingBBlocks,
  ...welleABlocks,
  ...welleBBlocks,
  ...lichtABlocks,
  ...lichtBBlocks,
  ...quantABlocks,
  ...quantBBlocks,
  ...quantCBlocks,
  ...atomABlocks,
  ...atomBBlocks,
  ...kernABlocks,
  ...kernBBlocks,
];
