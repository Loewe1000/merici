// Zwischenspeicher für „zählt diese Übung für meine Challenge?“ (GET /api/my-count), je Übung 60 Sekunden gültig.
// Der Startbildschirm der Stufenwahl ruft prefetchBlockCounts auf, damit PlayerChallenge beim Start der Runde die Daten schon hat
// und das Band sofort zeigt (ohne Nachladen, ohne Sprung).
import type { KidBlockCount } from "../../shared/challenge-types";
import { challengeApi } from "./api-challenge";

const TTL_MS = 60_000;
const store = new Map<string, { at: number; list: KidBlockCount[] }>();
const pending = new Map<string, Promise<KidBlockCount[]>>();

/** nur vollständige Einträge (älterer Server ohne team/blocks/rule: lieber nichts zeigen als die Aufgabe stören) */
const clean = (raw: unknown): KidBlockCount[] => (Array.isArray(raw) ? raw : []).filter((e): e is KidBlockCount => !!e && !!e.team && !!e.blocks && !!e.rule);

/** Schon geladen und noch frisch? Dann sofort, sonst undefined */
export function peekBlockCounts(blockId: string): KidBlockCount[] | undefined {
  const hit = store.get(blockId);
  return hit && Date.now() - hit.at < TTL_MS ? hit.list : undefined;
}

/**
 * Liste für eine Übung (aus dem Speicher oder vom Server); Fehler werden nicht gespeichert. Anfragen aus demselben Takt werden
 * gebündelt (Übungslisten fragen für jede Zeile): eine Anfrage je 60 Übungen.
 */
export function loadBlockCounts(blockId: string): Promise<KidBlockCount[]> {
  const hit = peekBlockCounts(blockId);
  if (hit) return Promise.resolve(hit);
  const running = pending.get(blockId);
  if (running) return running;
  const request = new Promise<KidBlockCount[]>((resolve, reject) => {
    queue.set(blockId, { resolve, reject });
    if (queue.size === 1) setTimeout(flush, 0);
  }).finally(() => pending.delete(blockId));
  pending.set(blockId, request);
  return request;
}

const CHUNK = 60;
const queue = new Map<string, { resolve: (list: KidBlockCount[]) => void; reject: (error: unknown) => void }>();

function flush(): void {
  const waiting = [...queue.entries()];
  queue.clear();
  for (let i = 0; i < waiting.length; i += CHUNK) {
    const part = waiting.slice(i, i + CHUNK);
    challengeApi.blockCounts(part.map(([id]) => id)).then((raw) => {
      const all = clean(raw);
      for (const [id, waiter] of part) {
        // je Übung nur ihr eigener Zustand (blocks enthält alle gefragten Übungen)
        const list = all.map((e) => ({ ...e, blocks: id in e.blocks ? { [id]: e.blocks[id]! } : {} }));
        store.set(id, { at: Date.now(), list });
        waiter.resolve(list);
      }
    }, (error) => { for (const [, waiter] of part) waiter.reject(error); });
  }
}

/** Vorab laden (Fehler still ignoriert) */
export function prefetchBlockCounts(blockIds: readonly string[]): void {
  for (const id of new Set(blockIds)) loadBlockCounts(id).catch(() => undefined);
}
