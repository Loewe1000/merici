// Szenen des Bewegungslabors (gleicher Autor) als reine Rechnung: Erzeugen, Stellen A–E / 1–6 und die Konten an einer
// Stelle (`energiesAt`) – damit Übungen die richtigen Säulen selbst erzeugen und prüfen können.
import { KONTO_IDS, halbeMitSumme, halbeVerteilt, kontenGenau, kontenGeordnet, type KontenWerte, type KontoId } from "../konten";
import type { Rahmen, Sim } from "./basis";
import { Achterbahn, Federpendel, Flummi, Kugelbahn, Pendel, Skatepark, Trampolin } from "./szenen";
import { Aufziehauto, Bogenschuss, Fahrrad } from "./neu";

import { SCENE_IDS, isSceneId, type SceneId } from "../scenes";

export type { Energien, Marke, Rahmen } from "./basis";
export { Sim } from "./basis";
export { SCENE_IDS, isSceneId };
export type { SceneId };

/** Einstellungen einer Szene (alle optional) */
export interface SimOptions {
  /**
   * Reibung („wie in echt“): Konto T wächst, die Bewegung klingt aus. Murmelbahn: ohne = ideale Bahn (die Zahlen der
   * Arbeitsblätter: B 9, C 6), mit = die Bahn reibt wie im Bewegungslabor (B 9,1 · C 5,7 · T 0,3 bei D).
   */
  friction?: boolean;
  /**
   * Achterbahn: Starthöhe in Kästchen (3 bis 9, Schritt 0,5; Standard 8).
   * Skatepark, Pendel, Flummi, Trampolin: Start aus der Ruhe in dieser Höhe (höchstens die Standardhöhe 8); bei Skatepark und Pendel
   * rückt die Stelle A an den Start (Text „Start“), die übrigen Stellen bleiben, wo sie sind.
   */
  startHeight?: number;
  /** Murmelbahn: Batterie eingelegt (Standard ja) */
  battery?: boolean;
  /** Murmelbahn: Blick in den Sockel (zeigt Batterie und Magnet) */
  inside?: boolean;
}

const MAKERS: Record<SceneId, () => Sim> = {
  skatepark: () => new Skatepark(),
  pendel: () => new Pendel(),
  flummi: () => new Flummi(),
  trampolin: () => new Trampolin(),
  federpendel: () => new Federpendel(),
  achterbahn: () => new Achterbahn(),
  kugelbahn: () => new Kugelbahn(),
  bogen: () => new Bogenschuss(),
  aufziehauto: () => new Aufziehauto(),
  fahrrad: () => new Fahrrad(),
};

/** Szene bauen und die Einstellungen setzen (ein Neustart am Ende) */
export function createSim(scene: SceneId, options: SimOptions = {}): Sim {
  const sim = MAKERS[scene]();
  if (options.friction) sim.optionen.reibung = true;
  if (scene === "achterbahn" && options.startHeight !== undefined) sim.optionen.start = Math.min(9, Math.max(3, options.startHeight));
  else if (options.startHeight !== undefined && typeof sim.setzeStartHoehe === "function") sim.setzeStartHoehe(options.startHeight);
  if (scene === "kugelbahn") {
    if (options.battery === false) sim.optionen.batterie = false;
    if (options.inside) sim.optionen.sockel = true;
    if (!options.friction) { sim.muBahn = 0; sim.mu = 0; }
    sim.baue();
  }
  sim.reset();
  return sim;
}

const SIM_TO_ID: Record<string, KontoId> = { hoehe: "H", bewegung: "B", spann: "S", chemisch: "C", thermisch: "T" };

/** Konten einer Szene (H B [S] [C] [T]); T gehört immer dazu, wird aber erst mit Reibung gezeigt */
export function sceneKonten(scene: SceneId): KontoId[] {
  return MAKERS[scene]().konten.map((k) => SIM_TO_ID[k]).sort((a, b) => KONTO_IDS.indexOf(a) - KONTO_IDS.indexOf(b));
}

/** Szene mit einmaligem Ablauf (Bogenschuss …): Das Konto T gehört von Anfang an dazu, auch ohne Reibung-Schalter */
export const hatTImmer = (scene: SceneId): boolean => !!MAKERS[scene]().tImmer;

/** Konten, die die Szene gerade zeigt (ohne T, solange noch keine Reibung gewirkt hat) – wie `sichtbareKonten` im Bewegungslabor */
export function visibleKonten(sim: Sim): KontoId[] {
  return sim.sichtbareKonten().map((k) => SIM_TO_ID[k]).sort((a, b) => KONTO_IDS.indexOf(a) - KONTO_IDS.indexOf(b));
}

export interface SceneInfo {
  id: SceneId;
  title: string;
  /** Beschriftung der Stellen: „A“ … „E“ bzw. „1“ … „6“ (Murmelbahn A–D, Federpendel 1–5; Achterbahn A–E) */
  marks: { name: string; text: string }[];
  konten: KontoId[];
  /** Skala der Säulen in Kästchen */
  scale: number;
  /** Sichtfenster in Logik-Pixeln (1200 × 700), wenn die Szene nur einen Ausschnitt braucht (Flummi, Trampolin, Federpendel) */
  frame: Rahmen | null;
}

export function sceneInfo(scene: SceneId, options?: SimOptions): SceneInfo {
  const sim = options ? createSim(scene, options) : MAKERS[scene]();
  return {
    id: scene,
    title: sim.titel,
    marks: sim.marken.map((m, i) => ({
      name: m.name,
      // Flummi mit niedriger Starthöhe: nicht „oben im Regal“, sondern die tatsächliche Starthöhe
      text: scene === "flummi" && options?.startHeight !== undefined && sim.h0 < 8 && (i === 0 || i === sim.marken.length - 1)
        ? (i === 0 ? `Start: ${sim.h0} Kästchen hoch` : "wieder auf der Starthöhe")
        : m.text,
    })),
    konten: sceneKonten(scene),
    scale: sim.skala,
    frame: sim.rahmen ?? null,
  };
}

/** Index (ab 0) einer Stelle: „C“, „3“ oder der Index selbst */
export function markIndex(scene: SceneId, mark: number | string): number {
  if (typeof mark === "number") return mark;
  const index = sceneInfo(scene).marks.findIndex((m) => m.name === mark);
  if (index < 0) throw new Error(`Szene ${scene} hat keine Stelle „${mark}“`);
  return index;
}

/**
 * Konten an einer Stelle (Kästchen, auf Zehntel gerundet).
 * - mark: Buchstabe/Zahl der Stelle („C“, „3“) oder Index ab 0; "end" = wenn alles zur Ruhe gekommen ist (nur mit Reibung)
 * - pass: das wievielte Mal die Stelle durchlaufen wird (ab 1; ohne Reibung ist der Wert bei jedem Durchlauf gleich)
 * Konto T erscheint nur mit Reibung. Gibt null zurück, wenn die Stelle so oft nicht erreicht wird.
 */
export function energiesAt(scene: SceneId, mark: number | string, options: SimOptions & { pass?: number } = {}): KontenWerte | null {
  const sim = createSim(scene, options);
  sim.heizAn = false;
  const konten = sceneKonten(scene).filter((id) => id !== "T" || options.friction || sim.tImmer);
  const dt = 1 / 240;
  if (mark === "end") {
    if (!options.friction && !sim.tImmer) return null;
    for (let i = 0; i < 240 * 600 && !sim.fertig; i++) sim.schritt(dt, false);
    return sim.fertig ? kontenGenau(sim.energien(), konten) : null;
  }
  const index = markIndex(scene, mark);
  const pass = Math.max(1, options.pass ?? 1);
  if (index === 0 && pass === 1) return kontenGenau(sim.energien(), konten);
  let hits = 0;
  for (let i = 0; i < 240 * 600; i++) {
    const hit = sim.schritt(dt, true);
    if (hit === index && ++hits === pass) return kontenGenau(sim.energien(), konten);
    if (sim.fertig && hit === null) break;
  }
  return null;
}

/**
 * Wie `energiesAt`, aber für Aufgaben und Anzeige: nur ganze und halbe Kästchen, und die Summe aller Konten ist an JEDER Stelle
 * dieselbe (die auf Halbe gerundete Gesamtenergie: 8, bei der Achterbahn die Starthöhe, bei der Murmelbahn 15 bzw. 6 ohne
 * Batterie). Den Rest zur Summe trägt T (mit Reibung), sonst B – nicht jede Säule einzeln runden.
 */
export function energiesAtHalbe(scene: SceneId, mark: number | string, options: SimOptions & { pass?: number } = {}): KontenWerte | null {
  const genau = energiesAt(scene, mark, options);
  if (!genau) return null;
  const total = Math.round(2 * KONTO_IDS.reduce((sum, id) => sum + (genau[id] ?? 0), 0)) / 2;
  // Szenen mit einmaligem Ablauf: größte Reste statt „T trägt den Rest“ (sonst entstünde Phantom-T, oder ein genaues H wäre verschoben)
  if (hatTImmer(scene)) return kontenGeordnet(halbeVerteilt(genau, total));
  return kontenGeordnet(halbeMitSumme(genau, total, genau.T !== undefined ? "T" : "B"));
}
