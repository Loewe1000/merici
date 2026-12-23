// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { FAHRBAHN_BILD_IDS } from "./erklaer.ids";

export const FAHRBAHN_BILDER: Record<(typeof FAHRBAHN_BILD_IDS)[number], ErklaerBild> = {
  "fahrbahn-gleichfoermig": lazy(() => import("./erklaer").then((m) => ({ default: m.GleichWidget }))),
  "fahrbahn-beschleunigt": lazy(() => import("./erklaer").then((m) => ({ default: m.SchnellerWidget }))),
  "fahrbahn-kraefte": lazy(() => import("./erklaer").then((m) => ({ default: m.KraefteWidget }))),
  "fahrbahn-energie": lazy(() => import("./erklaer").then((m) => ({ default: m.EnergieWidget }))),
  "fahrbahn-anhalten": lazy(() => import("./erklaer").then((m) => ({ default: m.AnhalteWidget }))),
};
