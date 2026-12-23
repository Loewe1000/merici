// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { ABLENKROEHRE_BILD_IDS } from "./erklaer.ids";

export const ABLENKROEHRE_BILDER: Record<(typeof ABLENKROEHRE_BILD_IDS)[number], ErklaerBild> = {
  "ablenkroehre-energie": lazy(() => import("./erklaer").then((m) => ({ default: m.EnergieWidget }))),
  "ablenkroehre-wurf": lazy(() => import("./erklaer").then((m) => ({ default: m.WurfWidget }))),
  "ablenkroehre-bahn": lazy(() => import("./erklaer").then((m) => ({ default: m.BahnWidget }))),
  "ablenkroehre-schritte": lazy(() => import("./erklaer").then((m) => ({ default: m.SchritteBild }))),
  "ablenkroehre-herleitung": lazy(() => import("./erklaer").then((m) => ({ default: m.HerleitungWidget }))),
  "ablenkroehre-schirm": lazy(() => import("./erklaer").then((m) => ({ default: m.SchirmBild }))),
};
