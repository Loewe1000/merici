// Klasse 5 · Kapitel 1 · „Knobeln und Spielen“ (fakultativ): Rätsel zu großen Zahlen, Runden und Maßstab, je Übung eine Datei in knobel-k5-raetsel/.
import type { BlockDef } from "../types";
import { kasse } from "./knobel-k5-raetsel/kasse";
import { schatzkarte } from "./knobel-k5-raetsel/schatzkarte";
import { zahlenmaschine } from "./knobel-k5-raetsel/zahlenmaschine";
import { ziffernkarten } from "./knobel-k5-raetsel/ziffernkarten";

export const knobelK5Kap1Blocks: BlockDef[] = [ziffernkarten, kasse, schatzkarte, zahlenmaschine];
