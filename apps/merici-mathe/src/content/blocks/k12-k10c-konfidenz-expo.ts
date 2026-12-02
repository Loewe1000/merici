// Jahrgang 12/13 · Kapitel 10 (eA): 10.4 Konfidenzintervalle, Streifzug Exponentialverteilung
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP10.md.

import type { BlockDef } from "../types";
import { ideeBlock, vertraeglichkeitBlock, grafischBlock } from "./util-k12-k10c-1";
import { gleichungenBlock, grenzenBlock, naeherungBlock } from "./util-k12-k10c-2";
import { sachkontextBlock, laengeBlock, fehlersucheBlock } from "./util-k12-k10c-3";
import { ueberdeckungBlock, simulationBlock } from "./util-k12-k10c-4";
import { modellDichteBlock, wahrscheinlichkeitBlock, halbwertszeitBlock } from "./util-k12-k10c-5";

export const k12KonfidenzExpoBlocks: BlockDef[] = [ideeBlock, vertraeglichkeitBlock, grafischBlock, gleichungenBlock, grenzenBlock, naeherungBlock, sachkontextBlock, laengeBlock, fehlersucheBlock, ueberdeckungBlock, simulationBlock, modellDichteBlock, wahrscheinlichkeitBlock, halbwertszeitBlock];
