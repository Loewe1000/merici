// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { MICHELSON_BILD_IDS } from "./erklaer.ids";

export const MICHELSON_BILDER: Record<(typeof MICHELSON_BILD_IDS)[number], ErklaerBild> = {
  "michelson-strahlengang": lazy(() => import("./erklaer").then((m) => ({ default: m.StrahlengangWidget }))),
  "michelson-zeiger": lazy(() => import("./erklaer").then((m) => ({ default: m.ZeigerWidget }))),
  "michelson-ringe": lazy(() => import("./erklaer").then((m) => ({ default: m.RingeBild }))),
  "michelson-schraube": lazy(() => import("./erklaer").then((m) => ({ default: m.SchraubeBild }))),
  "michelson-groessen": lazy(() => import("./erklaer").then((m) => ({ default: m.GroessenBild }))),
  "michelson-kuevette": lazy(() => import("./erklaer").then((m) => ({ default: m.KuevetteBild }))),
  "michelson-welle": lazy(() => import("./erklaer").then((m) => ({ default: m.WellenDetektorBild }))),
};
