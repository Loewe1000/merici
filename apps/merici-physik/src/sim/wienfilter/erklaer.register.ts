// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { WIENFILTER_BILD_IDS } from "./erklaer.ids";

export const WIENFILTER_BILDER: Record<(typeof WIENFILTER_BILD_IDS)[number], ErklaerBild> = {
  "wienfilter-einzeln": lazy(() => import("./erklaer").then((m) => ({ default: m.EinzelnWidget }))),
  "wienfilter-gleichgewicht": lazy(() => import("./erklaer").then((m) => ({ default: m.GleichgewichtWidget }))),
  "wienfilter-sortieren": lazy(() => import("./erklaer").then((m) => ({ default: m.SortierenWidget }))),
  "wienfilter-halbkreis": lazy(() => import("./erklaer").then((m) => ({ default: m.HalbkreisWidget }))),
  "wienfilter-spektrum": lazy(() => import("./erklaer").then((m) => ({ default: m.SpektrumBild }))),
};
