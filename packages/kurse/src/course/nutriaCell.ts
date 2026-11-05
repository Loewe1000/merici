/**
 * Nutria-Mechaniken, reine Daten (ohne WebGL): Beschriftung eines Feldes für die 2D-Ansicht, den Bildschirmleser,
 * die Levelvorschau und die Lehrkraft-Karte, dazu zwei Fragen an die Welt, die Darstellung und Tests gleich beantworten.
 * Siehe docs/NUTRIA_MECHANIKEN.md.
 */
import type { Point, Task, WorldState } from "./engine.ts";

export type NutriaCell = {
  /** Kurzzeichen (Zahl oder Symbol) für die 2D-Ansicht */
  glyph: string;
  /** Beschriftung für Bildschirmleser und Tooltip */
  label: string;
  /** Art, für Farbe in Karten */
  kind: "baby" | "nest" | "burrow" | "turnip" | "gate";
};

const same = (a: Point, x: number, z: number) => a.x === x && a.z === z;

/** Beschriftung für Jungtier, Nest, Bau, Riegelrübe und Steintor auf diesem Feld (mit Zustand, falls bekannt). */
export function nutriaCell(
  task: Pick<Task, "babies" | "nest" | "burrows" | "turnips">,
  state: Pick<WorldState, "back" | "inNest" | "eaten"> | undefined,
  x: number,
  z: number,
): NutriaCell | undefined {
  const back = state?.back ?? [];
  const inNest = state?.inNest ?? [];
  const eaten = state?.eaten ?? [];
  const baby = task.babies?.find((item) => same(item.position, x, z));
  if (baby && !back.includes(baby.number) && !inNest.includes(baby.number))
    return { glyph: String(baby.number), label: `Jungtier ${baby.number}`, kind: "baby" };
  if (task.nest && same(task.nest, x, z)) {
    const count = inNest.length;
    return {
      glyph: "◎",
      label: count ? `Nest mit ${count} ${count === 1 ? "Jungtier" : "Jungtieren"}` : "Nest",
      kind: "nest",
    };
  }
  const burrow = task.burrows?.find((item) => same(item.position, x, z));
  if (burrow) return { glyph: "◍", label: `Bau ${burrow.id.toUpperCase()}`, kind: "burrow" };
  const turnip = task.turnips?.find((item) => same(item.position, x, z));
  if (turnip && !eaten.includes(turnip.id))
    return { glyph: "❦", label: "Riegelrübe", kind: "turnip" };
  const gate = task.turnips?.find((item) => same(item.gate, x, z));
  if (gate) {
    const over = eaten.includes(gate.id);
    return {
      glyph: over ? "▭" : "▮",
      label: over ? "Umgekipptes Steintor" : "Steintor",
      kind: "gate",
    };
  }
  return undefined;
}

/**
 * Zeigt die Welt Schilfbrücken statt Holzstegen? Seit dem Umbau des Gartens auf die Nutria-Mechaniken gilt das für
 * jede Gartenwelt: Brücken wachsen aus Schilf am Ufer. Der Holzsteg gehört nur noch zu den archivierten Aufgaben mit
 * Laternen und Schaltern (`stations`, `switches`).
 */
export function usesNutriaLook(
  task: Pick<Task, "babies" | "nest" | "burrows" | "turnips" | "world" | "chapterId"> &
    Partial<Pick<Task, "universe" | "stations" | "switches">>,
): boolean {
  if (task.stations?.length || task.switches?.length) return false;
  return (
    !task.universe ||
    task.chapterId === "nutria-werkstatt" ||
    !!(task.babies?.length || task.nest || task.burrows?.length || task.turnips?.length) ||
    task.world.some((row) => row.includes("i"))
  );
}

/** Eis-Felder: kurze Beschreibung für Karten. */
export const ICE_LABEL = "Eis";
export const REED_SITE_LABEL = "Schilfstelle: Hier kannst du eine Brücke bauen";
