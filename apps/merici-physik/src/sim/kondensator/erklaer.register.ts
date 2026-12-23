// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { KONDENSATOR_BILD_IDS } from "./erklaer.ids";

export const KONDENSATOR_BILDER: Record<(typeof KONDENSATOR_BILD_IDS)[number], ErklaerBild> = {
  "kondensator-aufbau": lazy(() => import("./erklaer").then((m) => ({ default: m.AufbauBild }))),
  "kondensator-abstand": lazy(() => import("./erklaer").then((m) => ({ default: m.AbstandWidget }))),
  "kondensator-quelle": lazy(() => import("./erklaer").then((m) => ({ default: m.QuelleWidget }))),
  "kondensator-dielektrikum": lazy(() => import("./erklaer").then((m) => ({ default: m.DielektrikumWidget }))),
  "kondensator-feldlinien": lazy(() => import("./erklaer").then((m) => ({ default: m.FeldlinienBild }))),
  "kondensator-feld": lazy(() => import("./erklaer").then((m) => ({ default: m.FeldWidget }))),
  "kondensator-energie": lazy(() => import("./erklaer").then((m) => ({ default: m.EnergieWidget }))),
  "kondensator-potenzial": lazy(() => import("./erklaer").then((m) => ({ default: m.PotenzialBild }))),
};
