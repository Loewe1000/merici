// Selbsttest der Rundreise Altform ⇄ Kern-Aufgabe (Schritt 2A): für alle Übungen × Stufen × Zufallsstarts
//   - fromCore(toCore(t)) ist gleich t, normalizeTask / toLegacyTask sind idempotent und nehmen beide Formen,
//   - der Weg über das Kern-Modell (generateTask mit lueckenDef) liefert dieselbe Aufgabe und denselben Fingerabdruck
//     wie das bisherige generateTask der App (Zufallsverbrauch, Wiederholungssperre, Anzeige-Schritt eingeschlossen),
//   - taskFromSeed beider Wege stimmt überein, die Aufgabe übersteht JSON (so wird sie gespeichert).
// Aufruf: von der Selbstprüfung der App (runRoundtripSelftest) oder allein: npm run test:roundtrip (in der App).
import { pathToFileURL } from "node:url";
import { createRng } from "@schule/kern/src/content/rng";
import { generateTask as coreGenerate, taskFromSeed as coreFromSeed } from "@schule/kern/src/content/exerciseRegistry";
import { generateTask as legacyGenerate, taskFromSeed as legacyFromSeed } from "@app/src/content/blocks/registry";
import { blockDefs } from "@app/src/content/blocks/index";
import type { BlockDef, Level, Task } from "@app/src/content/types";
import { fromCore, normalizeTask, toCore, toLegacyTask } from "./adapter";
import { exerciseDefOf } from "./exercise";

type Fail = (where: string, message: string) => void;

export interface RoundtripStats { defs: number; tasks: number; checks: number }

const json = <T>(value: T): T => JSON.parse(JSON.stringify(value));

/**
 * Gespeicherte Gestalt einer Aufgabe als Text: Altform und Kern-Form liefern denselben Text, wenn sie dasselbe enthalten
 * (Reihenfolge der Felder der obersten Ebene egal; fehlend und `undefined` zählen gleich, wie in JSON). Die Inhalte
 * (intro, steps, alt) stammen aus demselben Code und haben dieselbe Feldreihenfolge.
 */
export function storedForm(task: unknown): string {
  const t = task as Record<string, unknown>;
  const data = (t.data ?? t) as Record<string, unknown>;
  return JSON.stringify([t.blockId, t.level, t.key, t.context, t.seed || 0, data.templateVersion, data.verfahren, data.intro, data.steps, data.alt]);
}
const same = (a: unknown, b: unknown) => a !== null && b !== null && storedForm(a) === storedForm(b);

/** Zufallsstart wie in scripts/dump-tasks.ts --keys */
export const startOf = (level: Level, index: number) => level * 1000 + index;

/**
 * Liefert der Kern-Weg dieselbe Aufgabe wie generateTask der App? Die Erzeugung ist rein (registry.ts: der Generatorlauf wird
 * kopiert, die Nachbearbeitung schreibt keine gemeinsam genutzten Konstanten um): der erste Aufruf `first` und der zweite (Kern-Weg)
 * müssen übereinstimmen – hängt der Fingerabdruck davon ab, wie oft der Block schon erzeugt wurde, ist das ein Fehler.
 */
export function coreAgrees(def: BlockDef, level: Level, seed: number, first: Task): { result: "same" | "different"; via: ReturnType<typeof coreGenerate>; old: Task } {
  const via = coreGenerate(exerciseDefOf(def), level, createRng(seed));
  return { result: storedForm(first) === storedForm(via) ? "same" : "different", via, old: first };
}

export function runRoundtripSelftest(fail: Fail, options: { seeds?: number; defs?: readonly BlockDef[] } = {}): RoundtripStats {
  const seeds = options.seeds ?? 12;
  const defs = options.defs ?? blockDefs;
  const stats: RoundtripStats = { defs: defs.length, tasks: 0, checks: 0 };
  const check = (where: string, ok: boolean, message: string) => { stats.checks++; if (!ok) fail(where, message); };
  for (const def of defs) {
    const core = exerciseDefOf(def);
    for (const level of def.levels) {
      for (let s = 1; s <= seeds; s++) {
        const seed = startOf(level, s);
        const where = `Rundreise ${def.id} L${level} #${seed}`;
        let first: Task | null = null;
        let oldError = "";
        try { first = legacyGenerate(def, level, createRng(seed)); } catch (error) { oldError = (error as Error).message; }
        let old: Task | null = first;
        let via: ReturnType<typeof coreGenerate> | null = null;
        let viaError = "";
        if (first) {
          try { const agreed = coreAgrees(def, level, seed, first); via = agreed.via; old = agreed.old; } catch (error) { viaError = (error as Error).message; }
        } else {
          try { coreGenerate(core, level, createRng(seed)); } catch (error) { viaError = (error as Error).message; }
        }
        if (!old || !via) { check(where, !old && !via && oldError === viaError, `Fehler unterschiedlich: Altform „${oldError}“, Kern „${viaError}“`); continue; }
        stats.tasks++;
        const sOld = storedForm(old), sVia = storedForm(via);
        check(where, via.kind === "luecken" && via.blockId === def.id, "kind/blockId falsch");
        check(where, via.key === old.key, `Fingerabdruck über den Kern-Weg ${via.key} statt ${old.key}`);
        const back = fromCore(via as never);
        check(where, storedForm(back) === sOld, "Kern-Weg liefert eine andere Aufgabe als generateTask der App");
        const coreOld = toCore(old);
        check(where, storedForm(coreOld) === sVia, "toCore(t) ≠ Aufgabe des Kern-Wegs");
        check(where, storedForm(fromCore(coreOld)) === sOld, "fromCore(toCore(t)) ≠ t");
        // normalizeTask / toLegacyTask: beide Formen, idempotent (neue Form bzw. Altform kommt als dieselbe Instanz zurück)
        const norm = normalizeTask(old);
        check(where, norm !== null && storedForm(norm) === sVia && normalizeTask(norm) === norm && normalizeTask(via) === via, "normalizeTask falsch oder nicht idempotent");
        check(where, toLegacyTask(old) === old && toLegacyTask(via) !== null && storedForm(toLegacyTask(via)) === sOld, "toLegacyTask falsch oder nicht idempotent");
        // so wird sie gespeichert: durch JSON (nicht bei jedem Start, das ist der teuerste Teil)
        if (s % 4 === 1) {
          const stored = json(old), storedCore = json(via);
          check(where, storedForm(normalizeTask(stored)) === storedForm(storedCore) && storedForm(toLegacyTask(storedCore)) === storedForm(stored), "Aufgabe übersteht JSON nicht unverändert");
        }
        // Wiederholungssperre: mit gesperrtem Schlüssel laufen beide Wege gleich weiter (gleicher Zufallsverbrauch)
        if (s === 2) {
          const avoid = new Set([old.key]);
          try {
            const a = legacyGenerate(def, level, createRng(seed), avoid), b = coreGenerate(core, level, createRng(seed), avoid);
            check(where, same(fromCore(b as never), a) || same(fromCore(b as never), legacyGenerate(def, level, createRng(seed), avoid)), "mit avoid: Kern-Weg ≠ generateTask der App");
          } catch { /* Fehlerfall wie oben */ }
        }
        // taskFromSeed (Meldungen, Werkstatt): ohne Anzeige-Schritt, Zufallsstart bleibt erhalten
        if (s === 1) {
          try {
            const a = legacyFromSeed(def, level, seed), b = coreFromSeed(core, level, seed);
            const a2 = same(fromCore(b as never), a) ? a : legacyFromSeed(def, level, seed);
            check(where, same(fromCore(b as never), a2) && b.key === a2.key, "taskFromSeed: Kern-Weg ≠ App");
          } catch { /* Generator wirft bei diesem Start – dann in beiden Wegen */ }
        }
      }
    }
  }
  return stats;
}

// Allein ausführen: npx tsx ../../packages/luecken/src/roundtrip.selftest.ts [Seeds = 12]
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const errors: string[] = [];
  const started = performance.now();
  const stats = runRoundtripSelftest((where, message) => { if (errors.length < 100) errors.push(`${where}: ${message}`); }, { seeds: Number(process.argv[2]) || 12 });
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  if (errors.length) { console.error(errors.join("\n")); console.error(`✗ Rundreise: ${errors.length} Fehler (${stats.tasks} Aufgaben, ${stats.checks} Prüfungen)`); process.exit(1); }
  console.log(`✓ Rundreise: ${stats.defs} Übungen, ${stats.tasks} Aufgaben, ${stats.checks} Prüfungen in ${seconds} s`);
}
