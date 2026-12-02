// Verzeichnis der Simulationen. Beschreibung (SimDef) und Level sind klein und ohne Grafik; die Szene (three.js) wird erst beim Öffnen
// geladen (dynamischer Import, eigener Chunk). Eine neue Simulation trägt sich hier mit SimDef, Level und Szenen-Loader ein.
import type { KursLevel } from "./kern/kurs";
import type { SimDef } from "./kern/typen";
import { FADENSTRAHL } from "./fadenstrahl/def";
import { FADEN_LEVEL } from "./fadenstrahl/kurs";
import { INTERFERENZ } from "./interferenz/def";
import { INTERFERENZ_LEVEL } from "./interferenz/kurs";
import { ELEKTRONENBEUGUNG } from "./beugung/def";
import { BEUGUNG_LEVEL } from "./beugung/kurs";
import { SCHWINGKREIS } from "./schwingkreis/def";
import { SCHWING_LEVEL } from "./schwingkreis/kurs";
import { KONDENSATOR } from "./kondensator/def";
import { KOND_LEVEL } from "./kondensator/kurs";
import { RC_KREIS } from "./rc/def";
import { RC_LEVEL } from "./rc/kurs";
import { INDUKTION } from "./induktion/def";
import { INDUKTION_LEVEL } from "./induktion/kurs";
import { FOTOEFFEKT } from "./fotoeffekt/def";
import { FOTO_LEVEL } from "./fotoeffekt/kurs";
import { FRANCK_HERTZ } from "./franckhertz/def";
import { FH_LEVEL } from "./franckhertz/kurs";
import { SPEKTROMETER } from "./spektrometer/def";
import { SPEKTRO_LEVEL } from "./spektrometer/kurs";
import { POTENZIALTOPF } from "./potenzialtopf/def";
import { TOPF_LEVEL } from "./potenzialtopf/kurs";
import { EINZELOBJEKTE } from "./einzelobjekte/def";
import { EINZEL_LEVEL } from "./einzelobjekte/kurs";

export interface SimEintrag {
  def: SimDef;
  level: KursLevel[];
}

export const SIMS: Record<string, SimEintrag> = {
  fadenstrahlrohr: { def: FADENSTRAHL, level: FADEN_LEVEL },
  interferenz: { def: INTERFERENZ, level: INTERFERENZ_LEVEL },
  elektronenbeugung: { def: ELEKTRONENBEUGUNG, level: BEUGUNG_LEVEL },
  schwingkreis: { def: SCHWINGKREIS, level: SCHWING_LEVEL },
  kondensator: { def: KONDENSATOR, level: KOND_LEVEL },
  "rc-kreis": { def: RC_KREIS, level: RC_LEVEL },
  induktion: { def: INDUKTION, level: INDUKTION_LEVEL },
  fotoeffekt: { def: FOTOEFFEKT, level: FOTO_LEVEL },
  "franck-hertz": { def: FRANCK_HERTZ, level: FH_LEVEL },
  spektrometer: { def: SPEKTROMETER, level: SPEKTRO_LEVEL },
  potenzialtopf: { def: POTENZIALTOPF, level: TOPF_LEVEL },
  einzelobjekte: { def: EINZELOBJEKTE, level: EINZEL_LEVEL },
};

export const SIM_IDS = Object.keys(SIMS);
export const simDef = (id: string): SimDef | null => SIMS[id]?.def ?? null;
