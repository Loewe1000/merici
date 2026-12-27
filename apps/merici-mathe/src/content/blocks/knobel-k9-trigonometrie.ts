// Klasse 9 · Kapitel 5 · Streifzug „Knobeln und Spielen“ (fakultativ, Förderung): Knobelaufgaben zur Trigonometrie.
// Je Rätsel eine Datei in knobel-k9-raetsel/.
import type { BlockDef } from "../types";
import { billard } from "./knobel-k9-raetsel/billard";
import { huettenweg } from "./knobel-k9-raetsel/huettenweg";
import { schneckenhaus } from "./knobel-k9-raetsel/schneckenhaus";
import { trigSinus } from "./knobel-k9-raetsel/trig-sinus";
import { trigTurm } from "./knobel-k9-raetsel/trig-turm";

export const knobelK9TrigBlocks: BlockDef[] = [schneckenhaus, billard, huettenweg, trigTurm, trigSinus];
