// Alle Übungen (BlockDef). Neue Übungsarten hier eintragen.
import { spracheBlocks } from "../sprache/defs";
import type { BlockDef } from "../types";

export const blockDefs: BlockDef[] = [...spracheBlocks];

const byId = new Map<string, BlockDef>();
for (const def of blockDefs) {
  if (byId.has(def.id)) throw new Error(`Übungs-ID doppelt: ${def.id}`);
  byId.set(def.id, def);
}

/** Hängt eine Übung an (für neue Themen-Dateien; in Tests ein Prüfkatalog). */
export function registerBuiltinDef(def: BlockDef) {
  if (byId.has(def.id)) throw new Error(`Übungs-ID doppelt: ${def.id}`);
  blockDefs.push(def);
  byId.set(def.id, def);
}

/** Übung zu einer ID (undefined = unbekannt oder zurückgezogen) */
export function getBlockDef(id: string): BlockDef | undefined {
  return byId.get(id);
}
export const getExercise = getBlockDef;
