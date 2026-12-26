// Klasse 5 · Kapitel 4 · „Knobeln und Spielen“ (fakultativ): Rätsel zu Flächeninhalt und Umfang, je Übung eine Datei in knobel-k5-raetsel.

import type { BlockDef } from "../types";
import { einePlatte } from "./knobel-k5-raetsel/fliesen";
import { zweiNachbarn } from "./knobel-k5-raetsel/gleicher-umfang";
import { kaestchenDazu } from "./knobel-k5-raetsel/kaestchen-umfang";

export const knobelK5Kap4Blocks: BlockDef[] = [zweiNachbarn, einePlatte, kaestchenDazu];
