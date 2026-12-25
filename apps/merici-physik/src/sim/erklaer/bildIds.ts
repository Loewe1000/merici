// Ids der Bilder und Widgets für Erklär-Level (Block „bild“): nur Daten, ohne React und ohne Oberfläche, damit Selbsttest und Server sie lesen können.
// Jeder Kurs pflegt seine Ids in <kurs>/erklaer.ids.ts und die Komponenten in <kurs>/erklaer.register.ts; hier und in register.ts wird nur gesammelt.
import { ENERGIEKONTEN_BILD_IDS } from "../energiekonten/erklaer.ids";
import { ABLENKROEHRE_BILD_IDS } from "../ablenkroehre/erklaer.ids";
import { BEUGUNG_BILD_IDS } from "../beugung/erklaer.ids";
import { FRANCKHERTZ_BILD_IDS } from "../franckhertz/erklaer.ids";
import { FOTOEFFEKT_BILD_IDS } from "../fotoeffekt/erklaer.ids";
import { FADENSTRAHL_BILD_IDS } from "../fadenstrahl/erklaer.ids";
import { WIENFILTER_BILD_IDS } from "../wienfilter/erklaer.ids";
import { INTERFERENZ_BILD_IDS } from "../interferenz/erklaer.ids";
import { SCHWINGKREIS_BILD_IDS } from "../schwingkreis/erklaer.ids";
import { RC_BILD_IDS } from "../rc/erklaer.ids";
import { KONDENSATOR_BILD_IDS } from "../kondensator/erklaer.ids";
import { INDUKTION_BILD_IDS } from "../induktion/erklaer.ids";
import { POTENZIALTOPF_BILD_IDS } from "../potenzialtopf/erklaer.ids";
import { EINZELOBJEKTE_BILD_IDS } from "../einzelobjekte/erklaer.ids";
import { SPEKTRO_BILD_IDS } from "../spektrometer/erklaer.ids";
import { SPULENFELD_BILD_IDS } from "../spulenfeld/erklaer.ids";
import { STROMWAAGE_BILD_IDS } from "../stromwaage/erklaer.ids";

import { HALL_BILD_IDS } from "../halleffekt/erklaer.ids";
import { WELLEN_BILD_IDS } from "../stehendewellen/erklaer.ids";

import { MICHELSON_BILD_IDS } from "../michelson/erklaer.ids";

import { RADIOAKTIVITAET_BILD_IDS } from "../radioaktivitaet/erklaer.ids";
import { PENDEL_BILD_IDS } from "../pendel/erklaer.ids";
import { POL_BILD_IDS } from "../polarisation/erklaer.ids";
import { COULOMB_BILD_IDS } from "../coulomb/erklaer.ids";

import { FAHRBAHN_BILD_IDS } from "../fahrbahn/erklaer.ids";
import { KREIS_BILD_IDS } from "../kreis/erklaer.ids";

import { MACHZEHNDER_BILD_IDS } from "../machzehnder/erklaer.ids";

import { ROENTGEN_BILD_IDS } from "../roentgen/erklaer.ids";

import { FALL_BILD_IDS } from "../fall/erklaer.ids";

import { AKUSTIK_BILD_IDS } from "../akustik/erklaer.ids";

import { ENERGIEMASCHINE_BILD_IDS } from "../energiemaschine/erklaer.ids";

export const ERKLAER_BILD_IDS = [...ENERGIEKONTEN_BILD_IDS, ...ENERGIEMASCHINE_BILD_IDS, ...AKUSTIK_BILD_IDS, ...KREIS_BILD_IDS, ...FALL_BILD_IDS, ...ROENTGEN_BILD_IDS, ...MACHZEHNDER_BILD_IDS, ...FAHRBAHN_BILD_IDS, ...COULOMB_BILD_IDS, ...POL_BILD_IDS, ...WELLEN_BILD_IDS, ...PENDEL_BILD_IDS, ...MICHELSON_BILD_IDS, ...SPULENFELD_BILD_IDS, ...ABLENKROEHRE_BILD_IDS, ...HALL_BILD_IDS, ...POTENZIALTOPF_BILD_IDS, ...FRANCKHERTZ_BILD_IDS, ...FOTOEFFEKT_BILD_IDS, ...BEUGUNG_BILD_IDS, ...FADENSTRAHL_BILD_IDS, ...WIENFILTER_BILD_IDS, ...INTERFERENZ_BILD_IDS, ...SCHWINGKREIS_BILD_IDS, ...RC_BILD_IDS, ...KONDENSATOR_BILD_IDS, ...INDUKTION_BILD_IDS, ...EINZELOBJEKTE_BILD_IDS, ...SPEKTRO_BILD_IDS, ...STROMWAAGE_BILD_IDS, ...RADIOAKTIVITAET_BILD_IDS] as const;

export type ErklaerBildId = (typeof ERKLAER_BILD_IDS)[number];

export const hatErklaerBild = (id: string): id is ErklaerBildId => (ERKLAER_BILD_IDS as readonly string[]).includes(id);
