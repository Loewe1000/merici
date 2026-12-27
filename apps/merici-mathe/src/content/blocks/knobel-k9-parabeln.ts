// Klasse 9 · Kapitel 3 · Quadratische Funktionen: Knobelaufgaben. Jedes Rätsel liegt in einer eigenen Datei unter knobel-k9-raetsel.
import type { BlockDef } from "../types";
import { esRegnet } from "./knobel-k9-raetsel/es-regnet";
import { flummi } from "./knobel-k9-raetsel/flummi";
import { parabelHirte } from "./knobel-k9-raetsel/parabel-hirte";
import { spinne } from "./knobel-k9-raetsel/spinne";

export const knobelK9ParabelnBlocks: BlockDef[] = [parabelHirte, esRegnet, flummi, spinne];
