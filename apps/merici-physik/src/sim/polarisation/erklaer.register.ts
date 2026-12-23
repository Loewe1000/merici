// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { POL_BILD_IDS } from "./erklaer.ids";

export const POL_BILDER: Record<(typeof POL_BILD_IDS)[number], ErklaerBild> = {
  "polarisation-welle": lazy(() => import("./erklaer").then((m) => ({ default: m.WelleWidget }))),
  "polarisation-komponente": lazy(() => import("./erklaer").then((m) => ({ default: m.KomponenteWidget }))),
  "polarisation-kette": lazy(() => import("./erklaer").then((m) => ({ default: m.KetteWidget }))),
  "polarisation-pixel": lazy(() => import("./erklaer").then((m) => ({ default: m.PixelWidget }))),
  "polarisation-photon": lazy(() => import("./erklaer").then((m) => ({ default: m.PhotonWidget }))),
  "polarisation-super": lazy(() => import("./erklaer").then((m) => ({ default: m.SuperWidget }))),
  "polarisation-anteil": lazy(() => import("./erklaer").then((m) => ({ default: m.AnteilBild }))),
};
