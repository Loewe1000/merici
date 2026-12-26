// Klasse 5 · Kapitel 2 · „Knobeln und Spielen“ (fakultativ): Rätsel zum Rechnen, je Übung eine Datei in knobel-k5-raetsel/.
import type { BlockDef } from "../types";
import { paeckchen } from "./knobel-k5-raetsel/paeckchen";
import { rechenzeichen } from "./knobel-k5-raetsel/rechenzeichen";
import { seerosenteich } from "./knobel-k5-raetsel/seerosenteich";
import { zahlenmauer } from "./knobel-k5-raetsel/zahlenmauer";

export const knobelK5Kap2Blocks: BlockDef[] = [paeckchen, zahlenmauer, rechenzeichen, seerosenteich];
