// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { SCHWINGKREIS_BILD_IDS } from "./erklaer.ids";

export const SCHWINGKREIS_BILDER: Record<(typeof SCHWINGKREIS_BILD_IDS)[number], ErklaerBild> = {
  "schwingkreis-phasen": lazy(() => import("./erklaer").then((m) => ({ default: m.PhasenWidget }))),
  "schwingkreis-kurven": lazy(() => import("./erklaer").then((m) => ({ default: m.KurvenWidget }))),
  "schwingkreis-thomson": lazy(() => import("./erklaer").then((m) => ({ default: m.ThomsonWidget }))),
  "schwingkreis-daempfung": lazy(() => import("./erklaer").then((m) => ({ default: m.DaempfungWidget }))),
  "schwingkreis-frequenz": lazy(() => import("./erklaer").then((m) => ({ default: m.FrequenzWidget }))),
  "schwingkreis-resonanz": lazy(() => import("./erklaer").then((m) => ({ default: m.ResonanzWidget }))),
  "schwingkreis-aufbau": lazy(() => import("./aufbau").then((m) => ({ default: m.AufbauWidget }))),
  "schwingkreis-tisch": lazy(() => import("./aufbau").then((m) => ({ default: m.TischBild }))),
  "schwingkreis-generator": lazy(() => import("./aufbau").then((m) => ({ default: m.GeneratorBild }))),
};
