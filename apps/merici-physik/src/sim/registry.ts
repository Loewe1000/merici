// Verzeichnis der Simulationen. Beschreibung (SimDef) und Level sind klein und ohne Grafik; die Szene (three.js) wird erst beim Öffnen
// geladen (dynamischer Import, eigener Chunk). Eine neue Simulation trägt sich hier mit SimDef, Level und Szenen-Loader ein.
import type { KursLevel } from "./kern/kurs";
import type { SimDef } from "./kern/typen";
import { ENERGIEKONTEN } from "./energiekonten/def";
import { ENERGIEKONTEN_LEVEL } from "./energiekonten/kurs";
import { ABLENKROEHRE } from "./ablenkroehre/def";
import { ABLENK_LEVEL } from "./ablenkroehre/kurs";
import { FADENSTRAHL } from "./fadenstrahl/def";
import { FADEN_LEVEL } from "./fadenstrahl/kurs";
import { WIENFILTER } from "./wienfilter/def";
import { WIEN_LEVEL } from "./wienfilter/kurs";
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
import { SPULENFELD } from "./spulenfeld/def";
import { SPULENFELD_LEVEL } from "./spulenfeld/kurs";
import { STROMWAAGE } from "./stromwaage/def";
import { STROM_LEVEL } from "./stromwaage/kurs";

import { HALLEFFEKT } from "./halleffekt/def";
import { HALL_LEVEL } from "./halleffekt/kurs";
import { WELLEN } from "./stehendewellen/def";
import { WELLEN_LEVEL } from "./stehendewellen/kurs";

import { ROENTGEN } from "./roentgen/def";
import { ROENTGEN_LEVEL } from "./roentgen/kurs";
import { MICHELSON } from "./michelson/def";
import { MICHELSON_LEVEL } from "./michelson/kurs";

import { RADIOAKTIVITAET } from "./radioaktivitaet/def";
import { RA_LEVEL } from "./radioaktivitaet/kurs";
import { PENDEL } from "./pendel/def";
import { PENDEL_LEVEL } from "./pendel/kurs";
import { POLARISATION } from "./polarisation/def";
import { POL_LEVEL } from "./polarisation/kurs";
import { COULOMB_SIM } from "./coulomb/def";
import { COULOMB_LEVEL } from "./coulomb/kurs";

import { FAHRBAHN } from "./fahrbahn/def";
import { FAHRBAHN_LEVEL } from "./fahrbahn/kurs";
import { KREIS } from "./kreis/def";
import { KREIS_LEVEL } from "./kreis/kurs";

import { MACHZEHNDER } from "./machzehnder/def";
import { MACHZEHNDER_LEVEL } from "./machzehnder/kurs";

import { FALL } from "./fall/def";
import { FALL_LEVEL } from "./fall/kurs";

import { STROMKREIS } from "./stromkreis/def";
import { STROMKREIS_LEVEL } from "./stromkreis/kurs";

import { AKUSTIK } from "./akustik/def";
import { AKUSTIK_LEVEL } from "./akustik/kurs";

export interface SimEintrag {
  def: SimDef;
  level: KursLevel[];
}

export const SIMS: Record<string, SimEintrag> = {
  /** Entwurf: kein Eintrag in kurse.ts, darum für Kinder nicht sichtbar */
  stromkreis: { def: STROMKREIS, level: STROMKREIS_LEVEL },
  energiekonten: { def: ENERGIEKONTEN, level: ENERGIEKONTEN_LEVEL },
  akustik: { def: AKUSTIK, level: AKUSTIK_LEVEL },
  fall: { def: FALL, level: FALL_LEVEL },
  machzehnder: { def: MACHZEHNDER, level: MACHZEHNDER_LEVEL },
  fahrbahn: { def: FAHRBAHN, level: FAHRBAHN_LEVEL },
  kreis: { def: KREIS, level: KREIS_LEVEL },
  coulomb: { def: COULOMB_SIM, level: COULOMB_LEVEL },
  polarisation: { def: POLARISATION, level: POL_LEVEL },
  stehendewellen: { def: WELLEN, level: WELLEN_LEVEL },
  pendel: { def: PENDEL, level: PENDEL_LEVEL },
  fadenstrahlrohr: { def: FADENSTRAHL, level: FADEN_LEVEL },
  ablenkroehre: { def: ABLENKROEHRE, level: ABLENK_LEVEL },
  wienfilter: { def: WIENFILTER, level: WIEN_LEVEL },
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
  halleffekt: { def: HALLEFFEKT, level: HALL_LEVEL },
  einzelobjekte: { def: EINZELOBJEKTE, level: EINZEL_LEVEL },
  spulenfeld: { def: SPULENFELD, level: SPULENFELD_LEVEL },
  stromwaage: { def: STROMWAAGE, level: STROM_LEVEL },
  michelson: { def: MICHELSON, level: MICHELSON_LEVEL },
  radioaktivitaet: { def: RADIOAKTIVITAET, level: RA_LEVEL },
  roentgen: { def: ROENTGEN, level: ROENTGEN_LEVEL },
};

export const SIM_IDS = Object.keys(SIMS);
export const simDef = (id: string): SimDef | null => SIMS[id]?.def ?? null;
