// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { STROMWAAGE_BILD_IDS } from "./erklaer.ids";

export const STROMWAAGE_BILDER: Record<(typeof STROMWAAGE_BILD_IDS)[number], ErklaerBild> = {
  "stromwaage-feld": lazy(() => import("./erklaer").then((m) => ({ default: m.FeldBild }))),
  "stromwaage-finger": lazy(() => import("./erklaer").then((m) => ({ default: m.FingerBild }))),
  "stromwaage-zwei-magnete": lazy(() => import("./erklaer").then((m) => ({ default: m.ZweiMagnetWidget }))),
  "stromwaage-zerlegung": lazy(() => import("./erklaer").then((m) => ({ default: m.ZerlegungWidget }))),
  "stromwaage-hall": lazy(() => import("./erklaer").then((m) => ({ default: m.HallBild }))),
  "stromwaage-elektronen": lazy(() => import("./erklaer").then((m) => ({ default: m.ElektronenBild }))),
};
