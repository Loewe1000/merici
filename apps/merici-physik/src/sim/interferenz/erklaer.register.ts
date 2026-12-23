// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { INTERFERENZ_BILD_IDS } from "./erklaer.ids";

export const INTERFERENZ_BILDER: Record<(typeof INTERFERENZ_BILD_IDS)[number], ErklaerBild> = {
  "interferenz-huygens": lazy(() => import("./erklaer").then((m) => ({ default: m.HuygensBild }))),
  "interferenz-gang": lazy(() => import("./erklaer").then((m) => ({ default: m.GangWidget }))),
  "interferenz-gitter": lazy(() => import("./erklaer").then((m) => ({ default: m.GitterWidget }))),
  "interferenz-schirm": lazy(() => import("./erklaer").then((m) => ({ default: m.SchirmWidget }))),
  "interferenz-zahlen": lazy(() => import("./erklaer").then((m) => ({ default: m.SchirmZahlenWidget }))),
  "interferenz-zeiger": lazy(() => import("./erklaer").then((m) => ({ default: m.ZeigerWidget }))),
  "interferenz-spektrum": lazy(() => import("./erklaer").then((m) => ({ default: m.SpektrumWidget }))),
  "interferenz-einzelspalt": lazy(() => import("./erklaer").then((m) => ({ default: m.EinzelspaltWidget }))),
  "interferenz-scheibe": lazy(() => import("./erklaer").then((m) => ({ default: m.ScheibeWidget }))),
  "interferenz-subjektiv": lazy(() => import("./erklaer").then((m) => ({ default: m.SubjektivWidget }))),
  "interferenz-weisslicht-aufbau": lazy(() => import("./erklaer").then((m) => ({ default: m.WeisslichtAufbauBild }))),
};
