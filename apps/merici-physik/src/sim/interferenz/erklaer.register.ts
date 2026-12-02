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
};
