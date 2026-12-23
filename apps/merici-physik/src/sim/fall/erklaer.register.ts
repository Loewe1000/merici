// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { FALL_BILD_IDS } from "./erklaer.ids";

export const FALL_BILDER: Record<(typeof FALL_BILD_IDS)[number], ErklaerBild> = {
  "fall-zwei": lazy(() => import("./erklaer").then((m) => ({ default: m.ZweiWidget }))),
  "fall-strobo": lazy(() => import("./erklaer").then((m) => ({ default: m.StroboWidget }))),
  "fall-wurf": lazy(() => import("./erklaer").then((m) => ({ default: m.WurfWidget }))),
  "fall-wurf-tv": lazy(() => import("./erklaer").then((m) => ({ default: m.WurfTempoWidget }))),
};
