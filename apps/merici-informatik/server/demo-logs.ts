// Plausible Protokolle für Demo-Runden: echte Aufgabe aus dem Generator der Übung, dazu das Protokoll der Ansicht
// (gemeinsames Aufgabenformat, StepLog in packages/luecken/src/shared/logs.ts): die Eingaben aller Versuche.
// „first“ = gleich richtig, „second“ = erst falsch, dann richtig, „failed“ = zweimal falsch.
// Wird nur dynamisch geladen (index.ts), weil es die Aufgaben-Generatoren braucht.

import type { Level, Rng } from "../src/content/types.ts";
import type { Outcome } from "../src/content/progress.ts";
import type { TaskLog } from "../src/shared/api-types.ts";
import { generateTask, getBlockDef, taskFromSeed } from "../src/content/index.ts";
import { kodierAufgabeVon } from "../src/content/kodier/defs.ts";
import { protokollAus } from "../src/content/kodier/luecken.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../src/content/kodier/antworten.ts";
import { fehlerArt } from "../src/content/kodier/zusammenfassung.ts";

export type DemoLogger = (blockId: string, level: Level, outcome: Outcome, rng: Rng, at: string) => TaskLog | null;

export function createDemoLogger(): DemoLogger {
  return (blockId, level, outcome, rng, at) => {
    const def = getBlockDef(blockId);
    if (!def) return null;
    const task = generateTask(def, level, rng);
    const aufgabe = kodierAufgabeVon(task);
    if (!aufgabe) return null;
    const variante = Math.floor(rng() * 4);
    const richtig = richtigeAntwort(aufgabe);
    const falsch = falscheAntwort(aufgabe, variante);
    const log = protokollAus(aufgabe, outcome === "first" ? [richtig] : outcome === "second" ? [falsch, richtig] : [falsch, falsch], at);
    return { task, outcome, log };
  };
}

/** Fehlerarten einer Übung und Stufe, wie die Ansicht sie meldet (Code, Stichwort, Regel) – für Demo-Runden */
export type DemoMistakes = (blockId: string, level: Level) => { code: string; tag: string; rule?: string }[];

export function createDemoMistakes(): DemoMistakes {
  const cache = new Map<string, { code: string; tag: string }[]>();
  return (blockId, level) => {
    const hit = cache.get(blockId);
    if (hit) return hit;
    const def = getBlockDef(blockId);
    if (!def) return [];
    const found = new Map<string, { code: string; tag: string }>();
    // Fehler, wie sie beim Üben vorkommen: ein paar Aufgaben, je eine typische falsche Antwort
    for (let seed = 1; seed <= 6 && found.size < 3; seed++) {
      const a = kodierAufgabeVon(taskFromSeed(def, level, seed));
      if (!a) continue;
      const art = fehlerArt(a, pruefeEingaben(a, falscheAntwort(a, seed)));
      if (art) found.set(art.code, art);
    }
    const list = [...found.values()];
    cache.set(blockId, list);
    return list;
  };
}
