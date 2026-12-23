// Komponenten zu den Ids aus erklaer.ids.ts (lazy geladen, ohne three.js). Gesammelt in src/sim/erklaer/register.ts.
import { lazy } from "react";
import type { ErklaerBild } from "../erklaer/register";
import type { BEUGUNG_BILD_IDS } from "./erklaer.ids";

export const BEUGUNG_BILDER: Record<(typeof BEUGUNG_BILD_IDS)[number], ErklaerBild> = {
  "beugung-roehre": lazy(() => import("./erklaer").then((m) => ({ default: m.RoehreBild }))),
  "beugung-winkel": lazy(() => import("./erklaer").then((m) => ({ default: m.WinkelBild }))),
  "beugung-wellenlaenge": lazy(() => import("./erklaer").then((m) => ({ default: m.WellenlaengeWidget }))),
  "beugung-kristall": lazy(() => import("./BraggWidget").then((m) => ({ default: m.BraggWidget }))),
  "beugung-kegel": lazy(() => import("./erklaer").then((m) => ({ default: m.KegelWidget }))),
  "beugung-zahlen": lazy(() => import("./erklaer").then((m) => ({ default: m.ZahlenWidget }))),
  "beugung-nonius": lazy(() => import("./erklaer").then((m) => ({ default: m.NoniusWidget }))),
  "beugung-optik": lazy(() => import("./analogie").then((m) => ({ default: m.KreuzgitterWidget }))),
  "beugung-einzeln": lazy(() => import("./analogie").then((m) => ({ default: m.EinzelElektronenWidget }))),
};
