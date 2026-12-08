// Plausible Protokolle für Demo-Runden: echte Aufgabe aus dem Generator der Übung, dazu das Protokoll der Ansicht
// (src/ui/exercise/Musik.tsx, Form MusikLog in src/content/musik/aufgaben.ts): die letzte Eingabe, Zahl der Versuche und die
// Fehlercodes. „first“ = gleich richtig, „second“ = erst falsch, dann richtig, „failed“ = zweimal falsch.
// Wird nur dynamisch geladen (index.ts), weil es die Aufgaben-Generatoren braucht.

import type { Level, Rng } from "../src/content/types.ts";
import type { Outcome } from "../src/content/progress.ts";
import type { TaskLog } from "../src/shared/api-types.ts";
import { generateTask, getBlockDef } from "../src/content/index.ts";
import type { Aufgabe, MusikLog } from "../src/content/musik/aufgaben.ts";
import { falscheAntwort, richtigeAntwort } from "../src/content/musik/antworten.ts";
import { pruefeAufgabe } from "../src/content/musik/pruefen.ts";
import { fehlerArt } from "../src/content/musik/zusammenfassung.ts";

export type DemoLogger = (blockId: string, level: Level, outcome: Outcome, rng: Rng, at: string) => TaskLog | null;

export function createDemoLogger(): DemoLogger {
  return (blockId, level, outcome, rng) => {
    const def = getBlockDef(blockId);
    if (!def) return null;
    const task = generateTask(def, level, rng);
    const aufgabe = task.data as Aufgabe;
    const variante = Math.floor(rng() * 4);
    const falsch = falscheAntwort(aufgabe, variante);
    const code = pruefeAufgabe(aufgabe, falsch).fehlercode;
    const codes = code ? [code] : [];
    const log: MusikLog = {
      v: 1,
      ergebnis: outcome,
      versuche: outcome === "first" ? 1 : 2,
      tipps: 0,
      antwort: outcome === "failed" ? falsch : richtigeAntwort(aufgabe),
      ...(outcome !== "first" && codes.length ? { fehler: outcome === "failed" ? [...codes, ...codes] : codes } : {}),
    };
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
      const task = def.generate(level, () => 0.5, seed);
      const a = task.data as Aufgabe;
      const art = fehlerArt(a, pruefeAufgabe(a, falscheAntwort(a, seed)));
      if (art) found.set(art.code, art);
    }
    const list = [...found.values()];
    cache.set(blockId, list);
    return list;
  };
}
