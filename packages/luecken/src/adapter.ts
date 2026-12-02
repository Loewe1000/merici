// Adapter: Lückenaufgaben (Task/Step/Content der Apps Merici Mathe und Merici Physik) als Aufgabenart „luecken“ des Kern-Modells
// (packages/kern/src/content/exercise.ts). Dieses Modul kennt die Inhaltstypen der Apps nicht (generisch über Content/Step);
// die App-Anbindung (buildTask, Fingerabdruck, Anzeige-Schritt) steht in exercise.ts.
//
//   Altform (App):  { blockId, level, intro?, steps, key, context?, seed?, templateVersion?, alt?, verfahren? }
//   Neue Form:      { blockId, kind: "luecken", level, seed, key, context?, data: LueckenData }
//   LueckenData:    { intro?, steps, alt?, verfahren?, templateVersion? }
//
// Der Fingerabdruck (`key`) wird beim Umwandeln UNVERÄNDERT mitgetragen, nie neu berechnet: Er stammt aus der Fassung vor der
// Anzeige-Nachbearbeitung (buildTask) und ließe sich aus den angezeigten Daten nicht mehr herleiten.

import type { ExerciseDef, Level, Rng, Task as CoreTask, TaskDraft } from "@schule/kern/src/content/exercise";

export const LUECKEN_KIND = "luecken";

export interface LueckenVariant<C = unknown, S = unknown> { intro?: C[]; steps: S[] }

/** Nutzlast einer Lückenaufgabe im Kern-Modell */
export interface LueckenData<C = unknown, S = unknown> {
  intro?: C[];
  steps: S[];
  /** Verfahrenswahl: alle Fassungen je Kombination (inklusive der Schlüssel-Fassung) */
  alt?: Record<string, LueckenVariant<C, S>>;
  /** angezeigte Kombination (Schlüssel in alt) */
  verfahren?: string;
  /** nur Werkstatt-Übungen: Version der Vorlage, aus der die Aufgabe entstand */
  templateVersion?: number;
  /** eingebaute Übungen: Zustand des Zufallsgenerators vor dem Erzeugen (Vorher und jetzt bei Meldungen) */
  rngState?: number;
}

/** Aufgabe in der Form der Apps (Task in src/content/types.ts) */
export interface LegacyTask<C = unknown, S = unknown> {
  blockId: string;
  level: Level;
  intro?: C[];
  steps: S[];
  key: string;
  context?: string;
  seed?: number;
  templateVersion?: number;
  rngState?: number;
  alt?: Record<string, LueckenVariant<C, S>>;
  verfahren?: string;
}

/** Übung in der Form der Apps (BlockDef in src/content/types.ts), soweit der Adapter sie braucht */
export interface LegacyDef {
  id: string;
  levels: Level[];
  seeded?: boolean;
}

export type LueckenTask<C = unknown, S = unknown> = CoreTask<LueckenData<C, S>>;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** Nutzlast aus einer Aufgabe der Apps (ohne Kopie; nur vorhandene Felder, damit die Rückumwandlung exakt ist) */
export function dataOf<C, S>(task: Pick<LegacyTask<C, S>, "intro" | "steps" | "alt" | "verfahren" | "templateVersion" | "rngState">): LueckenData<C, S> {
  return {
    ...(task.intro ? { intro: task.intro } : {}),
    steps: task.steps,
    ...(task.alt ? { alt: task.alt } : {}),
    ...(task.verfahren !== undefined ? { verfahren: task.verfahren } : {}),
    ...(task.templateVersion !== undefined ? { templateVersion: task.templateVersion } : {}),
    ...(task.rngState !== undefined ? { rngState: task.rngState } : {}),
  };
}

/** Altform → Kern-Aufgabe. seed fehlt ⇒ 0, der Schlüssel bleibt wie er ist. */
export function toCore<C, S>(task: LegacyTask<C, S>): LueckenTask<C, S> {
  return {
    blockId: task.blockId,
    kind: LUECKEN_KIND,
    level: task.level,
    seed: task.seed ?? 0,
    key: task.key,
    data: dataOf(task),
    ...(task.context !== undefined ? { context: task.context } : {}),
  };
}

/** Kern-Aufgabe → Altform. seed 0 ⇒ fehlt. */
export function fromCore<C, S>(task: LueckenTask<C, S>): LegacyTask<C, S> {
  const data = task.data;
  return {
    blockId: task.blockId,
    level: task.level,
    ...(data.intro ? { intro: data.intro } : {}),
    steps: data.steps,
    key: task.key,
    ...(task.context !== undefined ? { context: task.context } : {}),
    ...(task.seed ? { seed: task.seed } : {}),
    ...(data.templateVersion !== undefined ? { templateVersion: data.templateVersion } : {}),
    ...(data.rngState !== undefined ? { rngState: data.rngState } : {}),
    ...(data.alt ? { alt: data.alt } : {}),
    ...(data.verfahren !== undefined ? { verfahren: data.verfahren } : {}),
  };
}

/** Ist das eine Kern-Aufgabe der Art „luecken“ (neue Form)? */
export function isCoreLuecken(raw: unknown): raw is LueckenTask {
  return isObject(raw) && raw.kind === LUECKEN_KIND && isObject(raw.data) && Array.isArray(raw.data.steps);
}

/** Ist das eine Aufgabe in der Altform (Schritte flach am Objekt)? */
export function isLegacyTask(raw: unknown): raw is LegacyTask {
  return isObject(raw) && Array.isArray(raw.steps) && !("data" in raw && "kind" in raw);
}

/**
 * Aufgabe aus dem Speicher (Protokoll, pausierte Runde, Aufgabenblatt, Meldung) in die neue Form bringen. Nimmt beide
 * Formen; idempotent (neue Form kommt unverändert zurück). Alles andere (andere Aufgabenart, kaputt): null.
 */
export function normalizeTask(raw: unknown): LueckenTask | null {
  if (isCoreLuecken(raw)) return raw;
  if (isLegacyTask(raw)) return toCore(raw);
  return null;
}

/** Aufgabe aus dem Speicher in die Altform bringen (Leser, die noch task.steps erwarten, z. B. der Server). Idempotent. */
export function toLegacyTask(raw: unknown): LegacyTask | null {
  if (isLegacyTask(raw)) return raw;
  if (isCoreLuecken(raw)) return fromCore(raw);
  return null;
}

/** Anbindung an die App: die vorhandenen Funktionen, die der Adapter aufruft (registry.ts der App) */
export interface LueckenOps<D extends LegacyDef = LegacyDef, T extends LegacyTask = LegacyTask> {
  /** buildTask: ein Generatorlauf samt Fingerabdruck; seed nur bei Werkstatt-Übungen bzw. taskFromSeed */
  build(def: D, level: Level, rng: Rng, seed?: number): T;
  /** Fingerabdruck aus Einstieg und Schritten VOR der Anzeige-Nachbearbeitung */
  taskKey(task: Pick<T, "intro" | "steps">): string;
  /** Inhaltsschlüssel nur für die Wiederholungssperre */
  contentKey(task: Pick<T, "intro" | "steps">): string;
  /** Anzeige-Schritt nach dem Fingerabdruck (Namenssperre, Verfahrenswahl, Vorlagen-Version) */
  present(def: D, task: T): T;
  /** Fehler, nach denen mit den weiterlaufenden Zufallszahlen neu versucht wird (MethodDivergence) */
  retryable?(error: unknown): boolean;
}

/** Kern-Übung einer Lücken-Übung der App; `legacy` bleibt für alles erreichbar, was die App-Form braucht (tools …) */
export type LueckenExerciseDef<D extends LegacyDef = LegacyDef> = ExerciseDef<LueckenData> & { legacy: D };

/**
 * Hüllt eine Übung der Apps (BlockDef) als Kern-Übung ein. Ruft das bestehende buildTask auf und reicht den Fingerabdruck
 * durch (TaskDraft.key); Zufallsverbrauch und Ergebnis sind dieselben wie bei generateTask der App.
 */
export function lueckenDef<D extends LegacyDef, T extends LegacyTask>(legacy: D, ops: LueckenOps<D, T>): LueckenExerciseDef<D> {
  const stub = (task: Pick<CoreTask<LueckenData>, "data">) => ({ intro: task.data.intro, steps: task.data.steps }) as unknown as Pick<T, "intro" | "steps">;
  return {
    id: legacy.id,
    kind: LUECKEN_KIND,
    levels: legacy.levels,
    // Werkstatt-Übungen: eigener Zufallsstart je Aufgabe; eingebaute Übungen ziehen direkt aus der Zufallsquelle der Runde
    seeded: legacy.seeded === true,
    generate(level, rng, seed): TaskDraft<LueckenData> {
      const task = ops.build(legacy, level, rng, seed ? seed : undefined);
      return { data: dataOf(task), key: task.key, ...(task.context !== undefined ? { context: task.context } : {}) };
    },
    keyFn: (task) => ops.taskKey(stub(task)),
    contentKey: (task) => ops.contentKey(stub(task)),
    present: (task) => toCore(ops.present(legacy, fromCore(task) as T)),
    ...(ops.retryable ? { retryable: ops.retryable } : {}),
    legacy,
  };
}
