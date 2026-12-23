// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { HALL_BILD_IDS } from "./erklaer.ids";

export const HALL_BILDER: Record<(typeof HALL_BILD_IDS)[number], ErklaerBild> = {
  "halleffekt-kraefte": lazy(() => import("./erklaer").then((m) => ({ default: m.KraefteWidget }))),
  "halleffekt-traeger": lazy(() => import("./erklaer").then((m) => ({ default: m.TraegerWidget }))),
  "halleffekt-vorzeichen": lazy(() => import("./erklaer").then((m) => ({ default: m.VorzeichenWidget }))),
  "halleffekt-quader": lazy(() => import("./erklaer").then((m) => ({ default: m.QuaderBild }))),
  "halleffekt-winkel": lazy(() => import("./erklaer").then((m) => ({ default: m.WinkelBild }))),
  "halleffekt-fehler": lazy(() => import("./erklaer").then((m) => ({ default: m.FehlerWidget }))),
};
