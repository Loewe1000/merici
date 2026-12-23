// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { WELLEN_BILD_IDS } from "./erklaer.ids";

export const WELLEN_BILDER: Record<(typeof WELLEN_BILD_IDS)[number], ErklaerBild> = {
  "wellen-groessen": lazy(() => import("./erklaer").then((m) => ({ default: m.GroessenWidget }))),
  "wellen-richtung": lazy(() => import("./erklaer").then((m) => ({ default: m.RichtungWidget }))),
  "wellen-ueberlagerung": lazy(() => import("./erklaer").then((m) => ({ default: m.UeberlagerungWidget }))),
  "wellen-knoten": lazy(() => import("./erklaer").then((m) => ({ default: m.KnotenBild }))),
  "wellen-wand": lazy(() => import("./erklaer").then((m) => ({ default: m.WandBild }))),
  "wellen-gang": lazy(() => import("./erklaer").then((m) => ({ default: m.GangWidget }))),
  "wellen-em": lazy(() => import("./erklaer").then((m) => ({ default: m.EmBild }))),
  "wellen-reflexion": lazy(() => import("./erklaer").then((m) => ({ default: m.ReflexionBild }))),
  "wellen-eigen": lazy(() => import("./erklaer").then((m) => ({ default: m.EigenBild }))),
  "wellen-knoten-bauch": lazy(() => import("./erklaer").then((m) => ({ default: m.KnotenBauchBild }))),
  "wellen-fernfeld": lazy(() => import("./erklaer").then((m) => ({ default: m.FernfeldBild }))),
  "wellen-phase": lazy(() => import("./erklaer").then((m) => ({ default: m.PhaseBild }))),
  "wellen-wanne": lazy(() => import("./erklaer").then((m) => ({ default: m.WanneBild }))),
};
