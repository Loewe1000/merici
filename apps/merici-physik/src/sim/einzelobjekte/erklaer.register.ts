// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { EINZELOBJEKTE_BILD_IDS } from "./erklaer.ids";

export const EINZELOBJEKTE_BILDER: Record<(typeof EINZELOBJEKTE_BILD_IDS)[number], ErklaerBild> = {
  "einzelobjekte-abstand": lazy(() => import("./erklaer").then((m) => ({ default: m.AbstandWidget }))),
  "einzelobjekte-zeiger": lazy(() => import("./erklaer").then((m) => ({ default: m.ZeigerWidget }))),
  "einzelobjekte-wege": lazy(() => import("./erklaer").then((m) => ({ default: m.WegeWidget }))),
  "einzelobjekte-debroglie": lazy(() => import("./erklaer").then((m) => ({ default: m.BroglieWidget }))),
  "einzelobjekte-koinzidenz": lazy(() => import("./erklaer").then((m) => ({ default: m.KoinzidenzWidget }))),
  "einzelobjekte-unschaerfe": lazy(() => import("./erklaer").then((m) => ({ default: m.UnschaerfeWidget }))),
};
