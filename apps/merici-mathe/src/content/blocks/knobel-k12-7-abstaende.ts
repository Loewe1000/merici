// Klasse 12, Abschnitt „Knobeln und Spielen“ im Kapitel Abstände und Winkel. Die Rätsel stehen je Übung in einer Datei in knobel-k12-raetsel.
import type { BlockDef } from "../types";
import { aufDerKippe } from "./knobel-k12-raetsel/auf-der-kippe";
import { festgehalten } from "./knobel-k12-raetsel/festgehalten";
import { glasscheibe } from "./knobel-k12-raetsel/glasscheibe";
import { kontrollflug } from "./knobel-k12-raetsel/kontrollflug";

export const knobelK12AbstaendeBlocks: BlockDef[] = [
  glasscheibe,
  kontrollflug,
  aufDerKippe,
  festgehalten,
];
