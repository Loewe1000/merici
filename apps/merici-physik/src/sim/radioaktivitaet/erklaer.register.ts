// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { RADIOAKTIVITAET_BILD_IDS } from "./erklaer.ids";

export const RADIOAKTIVITAET_BILDER: Record<(typeof RADIOAKTIVITAET_BILD_IDS)[number], ErklaerBild> = {
  "radioaktivitaet-zaehlrohr": lazy(() => import("./erklaer").then((m) => ({ default: m.ZaehlrohrBild }))),
  "radioaktivitaet-durchdringung": lazy(() => import("./erklaer").then((m) => ({ default: m.DurchdringungBild }))),
  "radioaktivitaet-wuerfel": lazy(() => import("./erklaer").then((m) => ({ default: m.WuerfelWidget }))),
  "radioaktivitaet-nuklidkarte": lazy(() => import("./erklaer").then((m) => ({ default: m.NuklidWidget }))),
  "radioaktivitaet-detektor": lazy(() => import("./erklaer").then((m) => ({ default: m.DetektorWidget }))),
  "radioaktivitaet-exp": lazy(() => import("./erklaer").then((m) => ({ default: m.ExpWidget }))),
  "radioaktivitaet-halbleiter": lazy(() => import("./erklaer").then((m) => ({ default: m.HalbleiterBild }))),
  "radioaktivitaet-bragg": lazy(() => import("./erklaer").then((m) => ({ default: m.BraggBild }))),
  "radioaktivitaet-tochter": lazy(() => import("./erklaer").then((m) => ({ default: m.TochterBild }))),
  "radioaktivitaet-kerntopf": lazy(() => import("./erklaer").then((m) => ({ default: m.KernTopfWidget }))),
};
