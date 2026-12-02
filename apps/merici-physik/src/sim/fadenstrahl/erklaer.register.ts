// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { FADENSTRAHL_BILD_IDS } from "./erklaer.ids";

export const FADENSTRAHL_BILDER: Record<(typeof FADENSTRAHL_BILD_IDS)[number], ErklaerBild> = {
  "fadenstrahl-kraftrichtung": lazy(() => import("./erklaer").then((m) => ({ default: m.KraftrichtungBild }))),
  "fadenstrahl-bahnpunkt": lazy(() => import("./erklaer").then((m) => ({ default: m.BahnpunktWidget }))),
  "fadenstrahl-kreisbahn": lazy(() => import("./erklaer").then((m) => ({ default: m.KreisbahnWidget }))),
  "fadenstrahl-spannung": lazy(() => import("./erklaer").then((m) => ({ default: m.SpannungWidget }))),
  "fadenstrahl-spulen": lazy(() => import("./erklaer").then((m) => ({ default: m.SpulenBild }))),
  "fadenstrahl-radius": lazy(() => import("./erklaer").then((m) => ({ default: m.RadiusBild }))),
  "fadenstrahl-em": lazy(() => import("./erklaer").then((m) => ({ default: m.EmWidget }))),
};
