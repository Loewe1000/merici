// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { ENERGIEKONTEN_BILD_IDS } from "./erklaer.ids";

export const ENERGIEKONTEN_BILDER: Record<(typeof ENERGIEKONTEN_BILD_IDS)[number], ErklaerBild> = {
  "energiekonten-lesen": lazy(() => import("./erklaer").then((m) => ({ default: m.KontenLesenWidget }))),
};
