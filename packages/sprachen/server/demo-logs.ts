// Plausible Protokolle für Demo-Runden: echte Aufgabe aus dem Generator der Übung, dazu das Protokoll der Ansicht
// (gemeinsames Aufgabenformat, StepLog in packages/luecken/src/shared/logs.ts): je Schritt die Eingaben aller Versuche.
// „first“ = gleich richtig, „second“ = erst falsch, dann richtig, „failed“ = zweimal falsch.
// Wird nur dynamisch geladen (index.ts), weil es die Aufgaben-Generatoren braucht.

import type { Level, Rng } from "../src/content/types.ts";
import type { Outcome } from "../src/content/progress.ts";
import type { TaskLog } from "../src/shared/api-types.ts";
import { generateTask, getBlockDef, taskFromSeed } from "../src/content/index.ts";
import { spracheAufgabeVon } from "../src/content/sprache/defs.ts";
import { protokollAus, teile } from "../src/content/sprache/luecken.ts";
import { falscheAntwort, richtigeAntwort } from "../src/content/sprache/antworten.ts";
import { pruefeAufgabe } from "../src/content/sprache/pruefen.ts";
import { fehlerArt } from "../src/content/sprache/zusammenfassung.ts";

export type DemoLogger = (blockId: string, level: Level, outcome: Outcome, rng: Rng, at: string) => TaskLog | null;

export function createDemoLogger(): DemoLogger {
  return (blockId, level, outcome, rng, at) => {
    const def = getBlockDef(blockId);
    if (!def) return null;
    const task = generateTask(def, level, rng);
    const aufgabe = spracheAufgabeVon(task);
    if (!aufgabe) return null;
    const variante = Math.floor(rng() * 4);
    const liste = teile(aufgabe);
    // Kette: der Fehler passiert in einem der Schritte
    const stelle = variante % liste.length;
    const log = protokollAus(aufgabe, liste.map((teil, i) => {
      const richtig = richtigeAntwort(teil);
      if (i !== stelle || outcome === "first") return [richtig];
      const falsch = falscheAntwort(teil, variante);
      return outcome === "second" ? [falsch, richtig] : [falsch, falsch];
    }), at);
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
      const a = spracheAufgabeVon(taskFromSeed(def, level, seed));
      if (!a) continue;
      const art = fehlerArt(a, pruefeAufgabe(a, falscheAntwort(a, seed)));
      if (art) found.set(art.code, art);
    }
    const list = [...found.values()];
    cache.set(blockId, list);
    return list;
  };
}
