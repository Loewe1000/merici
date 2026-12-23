// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { POTENZIALTOPF_BILD_IDS } from "./erklaer.ids";

export const POTENZIALTOPF_BILDER: Record<(typeof POTENZIALTOPF_BILD_IDS)[number], ErklaerBild> = {
  "topf-linien": lazy(() => import("./erklaer").then((m) => ({ default: m.LinienBild }))),
  "topf-saite": lazy(() => import("./erklaer").then((m) => ({ default: m.SaiteWidget }))),
  "topf-energie": lazy(() => import("./erklaer").then((m) => ({ default: m.EnergieWidget }))),
  "topf-farbstoff": lazy(() => import("./erklaer").then((m) => ({ default: m.FarbstoffWidget }))),
  "topf-atom": lazy(() => import("./erklaer").then((m) => ({ default: m.AtomWidget }))),
  "topf-herleitung": lazy(() => import("./erklaer").then((m) => ({ default: m.HerleitungWidget }))),
  "topf-pauli": lazy(() => import("./erklaer").then((m) => ({ default: m.PauliWidget }))),
};
