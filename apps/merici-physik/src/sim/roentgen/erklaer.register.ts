// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { ROENTGEN_BILD_IDS } from "./erklaer.ids";

export const ROENTGEN_BILDER: Record<(typeof ROENTGEN_BILD_IDS)[number], ErklaerBild> = {
  "roentgen-groessen": lazy(() => import("./erklaer").then((m) => ({ default: m.GroessenBild }))),
  "roentgen-bragg": lazy(() => import("./erklaer").then((m) => ({ default: m.BraggWidget }))),
  "roentgen-roehre": lazy(() => import("./erklaer").then((m) => ({ default: m.RoehreBild }))),
  "roentgen-bremsen": lazy(() => import("./erklaer").then((m) => ({ default: m.BremsWidget }))),
  "roentgen-niveaus": lazy(() => import("./erklaer").then((m) => ({ default: m.NiveauWidget }))),
  "roentgen-zaehlen": lazy(() => import("./erklaer").then((m) => ({ default: m.ZaehlWidget }))),
};
