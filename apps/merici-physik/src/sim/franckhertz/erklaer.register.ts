// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { FRANCKHERTZ_BILD_IDS } from "./erklaer.ids";

export const FRANCKHERTZ_BILDER: Record<(typeof FRANCKHERTZ_BILD_IDS)[number], ErklaerBild> = {
  "franckhertz-aufbau": lazy(() => import("./erklaer").then((m) => ({ default: m.AufbauBild }))),
  "franckhertz-stoss": lazy(() => import("./erklaer").then((m) => ({ default: m.StossWidget }))),
  "franckhertz-niveaus": lazy(() => import("./erklaer").then((m) => ({ default: m.NiveauBild }))),
  "franckhertz-schichten": lazy(() => import("./erklaer").then((m) => ({ default: m.SchichtenWidget }))),
  "franckhertz-kennlinie": lazy(() => import("./erklaer").then((m) => ({ default: m.KennlinieWidget }))),
  "franckhertz-photon": lazy(() => import("./erklaer").then((m) => ({ default: m.PhotonWidget }))),
  "franckhertz-neonlicht": lazy(() => import("./erklaer").then((m) => ({ default: m.NeonlichtBild }))),
};
