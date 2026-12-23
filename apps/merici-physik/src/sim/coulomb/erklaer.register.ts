// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { COULOMB_BILD_IDS } from "./erklaer.ids";

export const COULOMB_BILDER: Record<(typeof COULOMB_BILD_IDS)[number], ErklaerBild> = {
  "coulomb-gesetz": lazy(() => import("./erklaer").then((m) => ({ default: m.GesetzWidget }))),
  "coulomb-influenz": lazy(() => import("./erklaer").then((m) => ({ default: m.InfluenzBild }))),
  "coulomb-probe": lazy(() => import("./erklaer").then((m) => ({ default: m.ProbeWidget }))),
  "coulomb-kaefig": lazy(() => import("./erklaer").then((m) => ({ default: m.KaefigBild }))),
  "coulomb-feldlinien": lazy(() => import("./erklaer").then((m) => ({ default: m.FeldlinienWidget }))),
  "coulomb-gravitation": lazy(() => import("./erklaer").then((m) => ({ default: m.GravitationBild }))),
};
