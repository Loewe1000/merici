// Klasse 12, Abschnitt „Knobeln und Spielen“ im Vektorkapitel. Die Rätsel stehen je Übung in einer Datei in knobel-k12-raetsel.
import type { BlockDef } from "../types";
import { aufPapierUnmoeglich } from "./knobel-k12-raetsel/auf-papier-unmoeglich";
import { eineSchnur } from "./knobel-k12-raetsel/eine-schnur";
import { froschHeim } from "./knobel-k12-raetsel/frosch-heim";
import { pfeildetektor } from "./knobel-k12-raetsel/pfeildetektor";
import { sternbild } from "./knobel-k12-raetsel/sternbild";

export const knobelK12VektorenBlocks: BlockDef[] = [
  sternbild,
  eineSchnur,
  aufPapierUnmoeglich,
  pfeildetektor,
  froschHeim,
];
