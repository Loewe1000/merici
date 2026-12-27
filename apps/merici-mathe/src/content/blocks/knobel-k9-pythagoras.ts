// Klasse 9 · Kapitel 2 · Satz des Pythagoras: Knobelaufgaben. Jedes Rätsel liegt in einer eigenen Datei unter knobel-k9-raetsel.
import type { BlockDef } from "../types";
import { ameise } from "./knobel-k9-raetsel/ameise";
import { floh } from "./knobel-k9-raetsel/floh";
import { pythLeiter } from "./knobel-k9-raetsel/pyth-leiter";
import { seil } from "./knobel-k9-raetsel/seil";

export const knobelK9PythagorasBlocks: BlockDef[] = [pythLeiter, ameise, floh, seil];
