// Klasse 12, Abschnitt „Knobeln und Spielen“ im Ebenenkapitel. Die Rätsel stehen je Übung in einer Datei in knobel-k12-raetsel.
import type { BlockDef } from "../types";
import { kaesescheibe } from "./knobel-k12-raetsel/kaesescheibe";
import { regentropfen } from "./knobel-k12-raetsel/regentropfen";
import { schattenschrift } from "./knobel-k12-raetsel/schattenschrift";
import { vierSindZuViel } from "./knobel-k12-raetsel/vier-sind-zu-viel";

export const knobelK12EbenenBlocks: BlockDef[] = [
  vierSindZuViel,
  schattenschrift,
  regentropfen,
  kaesescheibe,
];
