// Register der Bilder und kleinen Widgets für Erklär-Level (Block „bild“ in ErklaerLevel.bloecke): id → React-Komponente, lazy geladen.
// Jeder Kurs trägt seine Komponenten in <kurs>/erklaer.register.ts ein (Ids in <kurs>/erklaer.ids.ts); hier wird nur gesammelt.
// Eine Komponente hat eigenen Zustand und eigene kleine Regler, bekommt keine Props und zieht kein three.js nach (die Erklär-Seite ist reines Lesen).
import type { ComponentType, LazyExoticComponent } from "react";
import type { ErklaerBildId } from "./bildIds";
import { ENERGIEKONTEN_BILDER } from "../energiekonten/erklaer.register";
import { ABLENKROEHRE_BILDER } from "../ablenkroehre/erklaer.register";
import { BEUGUNG_BILDER } from "../beugung/erklaer.register";
import { FRANCKHERTZ_BILDER } from "../franckhertz/erklaer.register";
import { FOTOEFFEKT_BILDER } from "../fotoeffekt/erklaer.register";
import { FADENSTRAHL_BILDER } from "../fadenstrahl/erklaer.register";
import { WIENFILTER_BILDER } from "../wienfilter/erklaer.register";
import { INTERFERENZ_BILDER } from "../interferenz/erklaer.register";
import { SCHWINGKREIS_BILDER } from "../schwingkreis/erklaer.register";
import { RC_BILDER } from "../rc/erklaer.register";
import { KONDENSATOR_BILDER } from "../kondensator/erklaer.register";
import { INDUKTION_BILDER } from "../induktion/erklaer.register";
import { POTENZIALTOPF_BILDER } from "../potenzialtopf/erklaer.register";
import { EINZELOBJEKTE_BILDER } from "../einzelobjekte/erklaer.register";
import { SPEKTRO_BILDER } from "../spektrometer/erklaer.register";
import { SPULENFELD_BILDER } from "../spulenfeld/erklaer.register";
import { STROMWAAGE_BILDER } from "../stromwaage/erklaer.register";

import { HALL_BILDER } from "../halleffekt/erklaer.register";
import { WELLEN_BILDER } from "../stehendewellen/erklaer.register";

import { MICHELSON_BILDER } from "../michelson/erklaer.register";

import { RADIOAKTIVITAET_BILDER } from "../radioaktivitaet/erklaer.register";
import { PENDEL_BILDER } from "../pendel/erklaer.register";
import { POL_BILDER } from "../polarisation/erklaer.register";
import { COULOMB_BILDER } from "../coulomb/erklaer.register";

import { FAHRBAHN_BILDER } from "../fahrbahn/erklaer.register";
import { KREIS_BILDER } from "../kreis/erklaer.register";

import { MACHZEHNDER_BILDER } from "../machzehnder/erklaer.register";

import { ROENTGEN_BILDER } from "../roentgen/erklaer.register";

import { FALL_BILDER } from "../fall/erklaer.register";

import { AKUSTIK_BILDER } from "../akustik/erklaer.register";

import { ENERGIEMASCHINE_BILDER } from "../energiemaschine/erklaer.register";

export type ErklaerBild = LazyExoticComponent<ComponentType>;

/** Zu jeder id aus bildIds.ts gehört genau eine Komponente (der Typ prüft das) */
export const ERKLAER_BILDER: Record<ErklaerBildId, ErklaerBild> = { ...ENERGIEKONTEN_BILDER, ...ENERGIEMASCHINE_BILDER, ...AKUSTIK_BILDER, ...KREIS_BILDER, ...FALL_BILDER, ...ROENTGEN_BILDER, ...MACHZEHNDER_BILDER, ...FAHRBAHN_BILDER, ...COULOMB_BILDER, ...POL_BILDER, ...WELLEN_BILDER, ...PENDEL_BILDER, ...MICHELSON_BILDER, ...SPULENFELD_BILDER, ...ABLENKROEHRE_BILDER, ...HALL_BILDER, ...POTENZIALTOPF_BILDER, ...FRANCKHERTZ_BILDER, ...FOTOEFFEKT_BILDER, ...BEUGUNG_BILDER, ...FADENSTRAHL_BILDER, ...WIENFILTER_BILDER, ...INTERFERENZ_BILDER, ...SCHWINGKREIS_BILDER, ...RC_BILDER, ...KONDENSATOR_BILDER, ...INDUKTION_BILDER, ...EINZELOBJEKTE_BILDER, ...SPEKTRO_BILDER, ...STROMWAAGE_BILDER, ...RADIOAKTIVITAET_BILDER };
