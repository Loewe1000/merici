// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { AKUSTIK_BILD_IDS } from "./erklaer.ids";

export const AKUSTIK_BILDER: Record<(typeof AKUSTIK_BILD_IDS)[number], ErklaerBild> = {
  "akustik-groessen": lazy(() => import("./erklaer").then((m) => ({ default: m.GroessenWidget }))),
  "akustik-pegel": lazy(() => import("./erklaer").then((m) => ({ default: m.PegelBild }))),
  "akustik-klang": lazy(() => import("./erklaer").then((m) => ({ default: m.KlangWidget }))),
  "akustik-teilchen": lazy(() => import("./erklaer").then((m) => ({ default: m.TeilchenWidget }))),
  "akustik-medien": lazy(() => import("./erklaer").then((m) => ({ default: m.MedienWidget }))),
};
