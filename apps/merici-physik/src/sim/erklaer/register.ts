// Register der Bilder und kleinen Widgets für Erklär-Level (Block „bild“ in ErklaerLevel.bloecke): id → React-Komponente, lazy geladen.
// Jeder Kurs trägt seine Komponenten in <kurs>/erklaer.register.ts ein (Ids in <kurs>/erklaer.ids.ts); hier wird nur gesammelt.
// Eine Komponente hat eigenen Zustand und eigene kleine Regler, bekommt keine Props und zieht kein three.js nach (die Erklär-Seite ist reines Lesen).
import type { ComponentType, LazyExoticComponent } from "react";
import type { ErklaerBildId } from "./bildIds";
import { BEUGUNG_BILDER } from "../beugung/erklaer.register";
import { FRANCKHERTZ_BILDER } from "../franckhertz/erklaer.register";
import { FOTOEFFEKT_BILDER } from "../fotoeffekt/erklaer.register";
import { FADENSTRAHL_BILDER } from "../fadenstrahl/erklaer.register";
import { INTERFERENZ_BILDER } from "../interferenz/erklaer.register";
import { SCHWINGKREIS_BILDER } from "../schwingkreis/erklaer.register";
import { RC_BILDER } from "../rc/erklaer.register";
import { KONDENSATOR_BILDER } from "../kondensator/erklaer.register";
import { INDUKTION_BILDER } from "../induktion/erklaer.register";
import { POTENZIALTOPF_BILDER } from "../potenzialtopf/erklaer.register";
import { EINZELOBJEKTE_BILDER } from "../einzelobjekte/erklaer.register";
import { SPEKTRO_BILDER } from "../spektrometer/erklaer.register";

export type ErklaerBild = LazyExoticComponent<ComponentType>;

/** Zu jeder id aus bildIds.ts gehört genau eine Komponente (der Typ prüft das) */
export const ERKLAER_BILDER: Record<ErklaerBildId, ErklaerBild> = { ...POTENZIALTOPF_BILDER, ...FRANCKHERTZ_BILDER, ...FOTOEFFEKT_BILDER, ...BEUGUNG_BILDER, ...FADENSTRAHL_BILDER, ...INTERFERENZ_BILDER, ...SCHWINGKREIS_BILDER, ...RC_BILDER, ...KONDENSATOR_BILDER, ...INDUKTION_BILDER, ...EINZELOBJEKTE_BILDER, ...SPEKTRO_BILDER };
