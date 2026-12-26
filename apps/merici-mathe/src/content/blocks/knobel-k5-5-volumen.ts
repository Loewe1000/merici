// Klasse 5 · Kapitel 5 · „Knobeln und Spielen“ (fakultativ): Rätsel zu Volumen und Oberflächeninhalt, je Übung eine Datei in knobel-k5-raetsel.

import type { BlockDef } from "../types";
import { ohneFarbe } from "./knobel-k5-raetsel/bemalter-wuerfel";
import { wuerfelAusWuerfeln } from "./knobel-k5-raetsel/quader-aus-wuerfeln";
import { vonZweiSeiten } from "./knobel-k5-raetsel/wuerfelgebaeude";

export const knobelK5Kap5Blocks: BlockDef[] = [wuerfelAusWuerfeln, ohneFarbe, vonZweiSeiten];
