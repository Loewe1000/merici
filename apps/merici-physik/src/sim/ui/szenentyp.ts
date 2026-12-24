// Schnittstelle zwischen React und der three.js-Szene einer Simulation. Diese Datei importiert kein three: Sie wird sofort geladen,
// die Szenen selbst (eigener Chunk mit three.js) erst, wenn eine Simulation geöffnet wird.
import type { SimZustand } from "../kern/typen";
import type { Uhr } from "../kern/uhr";

export type Modus = "real" | "schema";

export interface SzenenOpts {
  /** Bildschirmleser-Beschreibung der Zeichenfläche */
  label: string;
  zustand: SimZustand;
  /** Uhr der Simulation (Simulationen mit Zeitverlauf) */
  uhr: Uhr;
  modus: Modus;
  ansicht: string;
  /** Betrachter hat gedreht oder gezoomt (true) bzw. ist wieder in der festen Ansicht (false) */
  onBewegt: (bewegt: boolean) => void;
  /** WebGL ist ausgefallen (true) bzw. wieder da (false) */
  onVerloren: (verloren?: boolean) => void;
  /** Die Szene stellt einen Regler (z. B. Antippen des Schirms setzt den Messpunkt) */
  onAendern: (id: string, wert: number | boolean) => void;
}

export interface SzeneHandle {
  setZustand(z: SimZustand): void;
  setModus(m: Modus): void;
  /** feste Ansicht anfliegen (Id aus SimDef.ansichten) */
  setAnsicht(id: string): void;
  /** zurück in die gewählte feste Ansicht */
  zuruecksetzen(): void;
  dispose(): void;
}

export type SzenenBauer = (host: HTMLElement, opts: SzenenOpts) => SzeneHandle;
export interface SzenenModul { baueSzene: SzenenBauer }

/** Szenen, deren `setModus` nichts tut: Dort gibt es keinen Umschalter Realansicht/Schema */
export const NUR_EINE_DARSTELLUNG: ReadonlySet<string> = new Set(["stromkreis", "akustik", "kreis", "fall", "fahrbahn", "radioaktivitaet", "halleffekt", "pendel", "stehendewellen"]);

/** Szenen-Lader je Simulation: der Import steht in der Funktion, damit three.js nicht in den Hauptteil der App gelangt */
export const SZENEN: Record<string, () => Promise<SzenenModul>> = {
  stromkreis: () => import("../stromkreis/szene"),
  akustik: () => import("../akustik/szene"),
  fall: () => import("../fall/szene"),
  machzehnder: () => import("../machzehnder/szene"),
  fahrbahn: () => import("../fahrbahn/szene"),
  kreis: () => import("../kreis/szene"),
  coulomb: () => import("../coulomb/szene"),
  polarisation: () => import("../polarisation/szene"),
  stehendewellen: () => import("../stehendewellen/szene"),
  pendel: () => import("../pendel/szene"),
  spulenfeld: () => import("../spulenfeld/szene"),
  fadenstrahlrohr: () => import("../fadenstrahl/szene"),
  wienfilter: () => import("../wienfilter/szene"),
  ablenkroehre: () => import("../ablenkroehre/szene"),
  interferenz: () => import("../interferenz/szene"),
  elektronenbeugung: () => import("../beugung/szene"),
  kondensator: () => import("../kondensator/szene"),
  induktion: () => import("../induktion/szene"),
  "franck-hertz": () => import("../franckhertz/szene"),
  fotoeffekt: () => import("../fotoeffekt/szene"),
  einzelobjekte: () => import("../einzelobjekte/szene"),
  spektrometer: () => import("../spektrometer/szene"),
  stromwaage: () => import("../stromwaage/szene"),
  michelson: () => import("../michelson/szene"),
  radioaktivitaet: () => import("../radioaktivitaet/szene"),
  roentgen: () => import("../roentgen/szene"),
  halleffekt: () => import("../halleffekt/szene"),
};
