// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { FOTOEFFEKT_BILD_IDS } from "./erklaer.ids";

export const FOTOEFFEKT_BILDER: Record<(typeof FOTOEFFEKT_BILD_IDS)[number], ErklaerBild> = {
  "fotoeffekt-led": lazy(() => import("./erklaer").then((m) => ({ default: m.LedBild }))),
  "fotoeffekt-photon": lazy(() => import("./erklaer").then((m) => ({ default: m.PhotonWidget }))),
  "fotoeffekt-austritt": lazy(() => import("./erklaer").then((m) => ({ default: m.AustrittWidget }))),
  "fotoeffekt-gerade": lazy(() => import("./erklaer").then((m) => ({ default: m.GeradeWidget }))),
};
