// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { ENERGIEMASCHINE_BILD_IDS } from "./erklaer.ids";

export const ENERGIEMASCHINE_BILDER: Record<(typeof ENERGIEMASCHINE_BILD_IDS)[number], ErklaerBild> = {
  "em-diagramm-aufbau": lazy(() => import("./erklaer").then((m) => ({ default: m.DiagrammAufbau }))),
  "em-murmelbahn": lazy(() => import("./erklaer").then((m) => ({ default: m.Murmelbahn }))),
  "em-pfeil-umgebung": lazy(() => import("./erklaer").then((m) => ({ default: m.PfeilUmgebung }))),
  "em-speicher-oder-wandler": lazy(() => import("./erklaer").then((m) => ({ default: m.SpeicherOderWandler }))),
};
