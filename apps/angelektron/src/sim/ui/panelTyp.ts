// Zusatzfläche einer Simulation unter der Bühne (Schirmbild mit Messpunkt, Zeigerkette, Draufsicht, Kristallschema). Sie liest den Zustand,
// kennt kein three.js und stellt Regler über onAendern. Die Panels werden erst mit der Simulation geladen.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { SimDef, SimZustand } from "../kern/typen";
import type { Uhr } from "../kern/uhr";

export interface PanelProps {
  def: SimDef;
  zustand: SimZustand;
  gesperrt: readonly string[];
  /** Uhr der Simulation (nur wenn SimDef.zeit gesetzt ist) */
  uhr: Uhr;
  onAendern: (id: string, wert: number | boolean) => void;
}

export const PANELE: Record<string, LazyExoticComponent<ComponentType<PanelProps>>> = {
  fadenstrahlrohr: lazy(() => import("../fadenstrahl/panel")),
  interferenz: lazy(() => import("../interferenz/panel")),
  elektronenbeugung: lazy(() => import("../beugung/panel")),
  schwingkreis: lazy(() => import("../schwingkreis/panel")),
  kondensator: lazy(() => import("../kondensator/panel")),
  "rc-kreis": lazy(() => import("../rc/panel")),
  induktion: lazy(() => import("../induktion/panel")),
  fotoeffekt: lazy(() => import("../fotoeffekt/panel")),
  "franck-hertz": lazy(() => import("../franckhertz/panel")),
  spektrometer: lazy(() => import("../spektrometer/panel")),
  potenzialtopf: lazy(() => import("../potenzialtopf/panel")),
  einzelobjekte: lazy(() => import("../einzelobjekte/panel")),
};
