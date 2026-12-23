// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { SPEKTRO_BILD_IDS } from "./erklaer.ids";

export const SPEKTRO_BILDER: Record<(typeof SPEKTRO_BILD_IDS)[number], ErklaerBild> = {
  "spektro-gitter": lazy(() => import("./erklaer").then((m) => ({ default: m.GitterWidget }))),
  "spektro-nonius": lazy(() => import("./erklaer").then((m) => ({ default: m.NoniusWidget }))),
  "spektro-niveaus": lazy(() => import("./erklaer").then((m) => ({ default: m.NiveauWidget }))),
  "spektro-balmer": lazy(() => import("./erklaer").then((m) => ({ default: m.BalmerWidget }))),
  "spektro-fluoreszenz": lazy(() => import("./erklaer").then((m) => ({ default: m.FluoreszenzWidget }))),
  "spektro-resonanz": lazy(() => import("./erklaer").then((m) => ({ default: m.ResonanzWidget }))),
  "spektro-ionen": lazy(() => import("./erklaer").then((m) => ({ default: m.IonenWidget }))),
};
