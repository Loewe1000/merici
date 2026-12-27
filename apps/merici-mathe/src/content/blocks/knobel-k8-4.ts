// Klasse 8 · Kapitel 4 · Lineare Funktionen: Knobelaufgaben. Jedes Rätsel liegt in einer eigenen Datei unter knobel-k8-raetsel.

import type { BlockDef } from "../types";
import { kerzenbild } from "./knobel-k8-raetsel/kerzenbild";
import { kreuzUndQuer } from "./knobel-k8-raetsel/kreuz-und-quer";
import { tarife } from "./knobel-k8-raetsel/tarife";

export const k8Knobel4Blocks: BlockDef[] = [kreuzUndQuer, kerzenbild, tarife];
