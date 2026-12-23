// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { RC_BILD_IDS } from "./erklaer.ids";

export const RC_BILDER: Record<(typeof RC_BILD_IDS)[number], ErklaerBild> = {
  "rc-laden": lazy(() => import("./erklaer").then((m) => ({ default: m.LadenWidget }))),
  "rc-tau": lazy(() => import("./erklaer").then((m) => ({ default: m.TauWidget }))),
  "rc-kurven": lazy(() => import("./erklaer").then((m) => ({ default: m.KurvenBild }))),
  "rc-gerade": lazy(() => import("./erklaer").then((m) => ({ default: m.GeradeWidget }))),
  "rc-flaeche": lazy(() => import("./erklaer").then((m) => ({ default: m.FlaecheWidget }))),
  "rc-kaestchen": lazy(() => import("./erklaer").then((m) => ({ default: m.KaestchenBild }))),
};
