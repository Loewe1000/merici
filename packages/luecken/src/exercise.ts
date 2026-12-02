// Anbindung der Lücken-Übungen der App (Merici Mathe, Merici Physik) an das Kern-Modell. Liegt im Paket, weil die Datei in beiden
// Apps gleich ist; die App-eigenen Teile kommen über die Weiche `@app/…` (Ordner der jeweiligen App).
//
//   getExerciseDef(id)  – Kern-Übung zur ID, aus derselben Live-Quelle wie getBlockDef (Werkstatt-Übungen ersetzen eingebaute)
//   exerciseDefs()      – alle Kern-Übungen (eingebaute in Katalogreihenfolge, dann nur-dynamische)
//   exerciseDefOf(def)  – eine Übung der App einhüllen (Hülle wird je Übungsobjekt gemerkt: lädt die Werkstatt eine Übung
//                         nach, ist es ein neues Objekt und bekommt eine neue Hülle)
import { buildTask, contentKey, presentTask, retryableGeneration, taskKey } from "@app/src/content/blocks/registry";
import { blockDefs, dynamicDefs, getBlockDef } from "@app/src/content/blocks/index";
import type { BlockDef, Task } from "@app/src/content/types";
import { lueckenDef, type LueckenExerciseDef, type LueckenOps } from "./adapter";

export const lueckenOps: LueckenOps<BlockDef, Task> = {
  build: buildTask,
  taskKey,
  contentKey,
  present: presentTask,
  retryable: retryableGeneration,
};

export type AppExerciseDef = LueckenExerciseDef<BlockDef>;

const wrapped = new WeakMap<BlockDef, AppExerciseDef>();

/** Übung der App als Kern-Übung (kind „luecken“) */
export function exerciseDefOf(def: BlockDef): AppExerciseDef {
  let hull = wrapped.get(def);
  if (!hull) { hull = lueckenDef(def, lueckenOps); wrapped.set(def, hull); }
  return hull;
}

export function getExerciseDef(id: string): AppExerciseDef | undefined {
  const def = getBlockDef(id);
  return def ? exerciseDefOf(def) : undefined;
}

export function exerciseDefs(): AppExerciseDef[] {
  const out: AppExerciseDef[] = [];
  const seen = new Set<string>();
  for (const def of blockDefs) {
    const live = getBlockDef(def.id) ?? def;
    seen.add(live.id);
    out.push(exerciseDefOf(live));
  }
  for (const def of dynamicDefs()) if (!seen.has(def.id)) out.push(exerciseDefOf(def));
  return out;
}
