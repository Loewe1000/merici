// Qualifikationsphase · Kapitel 2 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu e-Funktion und Wachstum.
// Alle vier sind Rätsel mit Knobelbrett, je eine Datei in knobel-k12-raetsel.

import type { BlockDef } from "../types";
import { gipfelstuermer } from "./knobel-k12-raetsel/gipfelstuermer";
import { qwachsDgl } from "./knobel-k12-raetsel/qwachs-dgl";
import { qwachsModell } from "./knobel-k12-raetsel/qwachs-modell";
import { rutschpartie } from "./knobel-k12-raetsel/rutschpartie";

export const knobelK12WachstumBlocks: BlockDef[] = [
  qwachsModell,
  qwachsDgl,
  rutschpartie,
  gipfelstuermer,
];
