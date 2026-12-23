// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { PENDEL_BILD_IDS } from "./erklaer.ids";

export const PENDEL_BILDER: Record<(typeof PENDEL_BILD_IDS)[number], ErklaerBild> = {
  "pendel-zeiger": lazy(() => import("./erklaer").then((m) => ({ default: m.ZeigerWidget }))),
  "pendel-kurven": lazy(() => import("./erklaer").then((m) => ({ default: m.KurvenWidget }))),
  "pendel-takt": lazy(() => import("./erklaer").then((m) => ({ default: m.TaktWidget }))),
  "pendel-yva": lazy(() => import("./erklaer").then((m) => ({ default: m.YvaWidget }))),
  "pendel-huelle": lazy(() => import("./erklaer").then((m) => ({ default: m.HuellWidget }))),
  "pendel-resonanzkurve": lazy(() => import("./erklaer").then((m) => ({ default: m.ResonanzWidget }))),
};
