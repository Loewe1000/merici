// Klasse 9 · Kapitel 1 · Streifzug „Knobeln und Spielen“ (fakultativ, Förderung): Knobelaufgaben zu Quadratwurzeln.
// Je Rätsel eine Datei in knobel-k9-raetsel/.
import type { BlockDef } from "../types";
import { faltstreifen } from "./knobel-k9-raetsel/faltstreifen";
import { rabe } from "./knobel-k9-raetsel/rabe";
import { wurzelreihen } from "./knobel-k9-raetsel/wurzelreihen";
import { wurzelturm } from "./knobel-k9-raetsel/wurzelturm";
import { zug } from "./knobel-k9-raetsel/zug";

export const knobelK9WurzelnBlocks: BlockDef[] = [wurzelturm, wurzelreihen, zug, faltstreifen, rabe];
