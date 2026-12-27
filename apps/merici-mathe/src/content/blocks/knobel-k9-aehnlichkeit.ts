// Klasse 9 · Kapitel 4 · Ähnlichkeit: Knobelaufgaben. Jedes Rätsel liegt in einer eigenen Datei unter knobel-k9-raetsel.
import type { BlockDef } from "../types";
import { aehnStaebe } from "./knobel-k9-raetsel/aehn-staebe";
import { dreiecksfamilie } from "./knobel-k9-raetsel/dreiecksfamilie";
import { flaschengeist } from "./knobel-k9-raetsel/flaschengeist";
import { schwester } from "./knobel-k9-raetsel/schwester";

export const knobelK9AehnlichkeitBlocks: BlockDef[] = [aehnStaebe, dreiecksfamilie, flaschengeist, schwester];
