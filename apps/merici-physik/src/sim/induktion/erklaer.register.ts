// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { INDUKTION_BILD_IDS } from "./erklaer.ids";

export const INDUKTION_BILDER: Record<(typeof INDUKTION_BILD_IDS)[number], ErklaerBild> = {
  "induktion-beobachten": lazy(() => import("./erklaer2").then((m) => ({ default: m.BeobachtenWidget }))),
  "induktion-diagramm": lazy(() => import("./erklaer2").then((m) => ({ default: m.DiagrammBild }))),
  "induktion-fluss": lazy(() => import("./erklaer").then((m) => ({ default: m.FlussWidget }))),
  "induktion-schleife": lazy(() => import("./erklaer").then((m) => ({ default: m.SchleifeWidget }))),
  "induktion-lenz": lazy(() => import("./erklaer").then((m) => ({ default: m.LenzWidget }))),
  "induktion-ring": lazy(() => import("./erklaer").then((m) => ({ default: m.RingBild }))),
  "induktion-einschalten": lazy(() => import("./erklaer").then((m) => ({ default: m.EinschaltenWidget }))),
  "induktion-anwendung": lazy(() => import("./erklaer2").then((m) => ({ default: m.LadeWidget }))),
  "induktion-sinus": lazy(() => import("./erklaer2").then((m) => ({ default: m.SinusWidget }))),
  "induktion-energie": lazy(() => import("./erklaer2").then((m) => ({ default: m.EnergieWidget }))),
};
