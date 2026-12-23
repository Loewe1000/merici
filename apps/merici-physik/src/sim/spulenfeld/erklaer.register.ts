// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { SPULENFELD_BILD_IDS } from "./erklaer.ids";

export const SPULENFELD_BILDER: Record<(typeof SPULENFELD_BILD_IDS)[number], ErklaerBild> = {
  "spulenfeld-linien": lazy(() => import("./erklaer").then((m) => ({ default: m.LinienWidget }))),
  "spulenfeld-spule": lazy(() => import("./erklaer").then((m) => ({ default: m.SpuleWidget }))),
  "spulenfeld-hall": lazy(() => import("./erklaer").then((m) => ({ default: m.HallWidget }))),
  "spulenfeld-dichte": lazy(() => import("./erklaer").then((m) => ({ default: m.DichteWidget }))),
  "spulenfeld-kurz": lazy(() => import("./erklaer").then((m) => ({ default: m.KurzWidget }))),
};
