// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { KREIS_BILD_IDS } from "./erklaer.ids";

export const KREIS_BILDER: Record<(typeof KREIS_BILD_IDS)[number], ErklaerBild> = {
  "kreis-groessen": lazy(() => import("./erklaer").then((m) => ({ default: m.GroessenWidget }))),
  "kreis-richtung": lazy(() => import("./erklaer").then((m) => ({ default: m.RichtungWidget }))),
  "kreis-formel": lazy(() => import("./erklaer").then((m) => ({ default: m.FormelWidget }))),
  "kreis-karussell": lazy(() => import("./erklaer").then((m) => ({ default: m.KarussellWidget }))),
};
