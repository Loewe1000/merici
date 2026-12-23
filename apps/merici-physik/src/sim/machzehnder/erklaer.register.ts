// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { MACHZEHNDER_BILD_IDS } from "./erklaer.ids";

export const MACHZEHNDER_BILDER: Record<(typeof MACHZEHNDER_BILD_IDS)[number], ErklaerBild> = {
  "mz-zeiger": lazy(() => import("./erklaer").then((m) => ({ default: m.ZeigerWidget }))),
  "mz-klicks": lazy(() => import("./erklaer").then((m) => ({ default: m.KlicksWidget }))),
  "mz-weg": lazy(() => import("./erklaer").then((m) => ({ default: m.WegBild }))),
  "mz-radierer": lazy(() => import("./erklaer").then((m) => ({ default: m.RadiererWidget }))),
  "mz-spaet": lazy(() => import("./erklaer").then((m) => ({ default: m.SpaetBild }))),
  "mz-sicht": lazy(() => import("./erklaer").then((m) => ({ default: m.SichtWidget }))),
};
