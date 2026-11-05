// Tests: Entwürfe und Abgaben der Kurs-Oberfläche (src/ui/course/draftStore.ts) und reine Teile des Runners.
// npx tsx --test server/tests/course-ui-draft.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DraftSaver, RETRY_DELAYS, draftPayload, editorModes, fitLanguage, forgetPending, fromServerDraft, newSubmissionKey, pickDraft, readLocalDraft,
  readPending, rememberPending, writeLocalDraft, type LocalDraft, type ServerDraft,
} from "../../src/ui/course/draftStore.ts";
import { lineOf, normalizeProgram } from "../../src/ui/course/useCourseRunner.ts";
import { statusLabel } from "../../src/ui/course/runnerUi.ts";
import { COURSE_TASKS as TASKS } from "../course-access.ts";
import { fromCode } from "../../src/course/code.ts";
import { validateProgram } from "../../src/course/engine.ts";

class MemoryStorage {
  data = new Map<string, string>();
  full = false;
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) { if (this.full) throw new Error("QuotaExceededError"); this.data.set(key, value); }
}
const task = TASKS.find((item) => !item.universe)!;
const draft = (over: Partial<LocalDraft> = {}): LocalDraft => ({ version: 1, language: "python", source: "vorwaerts()", program: [], texts: { python: "vorwaerts()" }, hintLevel: 0, updatedAt: "2026-10-31T10:00:00.000Z", unsynced: true, ...over });

test("Lokale Kopie: je Konto und Level, nur die passende Fassung, Fehler im Speicher werden gemeldet", () => {
  const storage = new MemoryStorage();
  assert.equal(readLocalDraft(storage, "u1", "a", 1), null);
  assert.equal(writeLocalDraft(storage, "u1", "a", draft()), true);
  assert.equal(readLocalDraft(storage, "u1", "a", 1)?.source, "vorwaerts()");
  assert.equal(readLocalDraft(storage, "u2", "a", 1), null, "ein anderes Konto sieht nichts");
  assert.equal(readLocalDraft(storage, "u1", "a", 2), null, "eine neue Fassung des Levels verwirft den alten Entwurf");
  storage.full = true;
  assert.equal(writeLocalDraft(storage, "u1", "b", draft()), false);
  storage.data.set("nutrotto:course:u1:drafts", "{kaputt");
  assert.equal(readLocalDraft(storage, "u1", "a", 1), null);
});

test("Welcher Entwurf gilt: ungesendet oder jünger lokal gewinnt, sonst der Server", () => {
  const server = fromServerDraft({ taskId: "a", version: 1, language: "python", source: "x()", program: [], workspace: null, editorCache: { texts: { javascript: "y();" } }, worldSeed: 1, updatedAt: "2026-10-31T10:00:00.000Z" } satisfies ServerDraft);
  assert.deepEqual(server.texts, { javascript: "y();", python: "x()" });
  assert.equal(server.unsynced, false);
  assert.equal(pickDraft(null, null), null);
  assert.equal(pickDraft(server, null), server);
  assert.equal(pickDraft(null, draft())?.source, "vorwaerts()");
  assert.equal(pickDraft(server, draft({ unsynced: true, updatedAt: "2026-10-30T10:00:00.000Z" }))?.source, "vorwaerts()", "ungesendet gewinnt auch, wenn älter");
  assert.equal(pickDraft(server, draft({ unsynced: false, updatedAt: "2026-10-31T11:00:00.000Z" }))?.source, "vorwaerts()", "jünger lokal gewinnt");
  assert.equal(pickDraft(server, draft({ unsynced: false, updatedAt: "2026-10-30T10:00:00.000Z" }))?.source, "x()", "älter lokal verliert");
});

test("Sprache: ein Entwurf in einer Sprache, die das Level nicht anbietet, öffnet in der ersten", () => {
  assert.deepEqual(editorModes({ languages: undefined }), ["blocks", "python", "javascript"]);
  const onlyBlocks = { languages: ["blocks" as const], starter: task.starter };
  const fitted = fitLanguage(onlyBlocks, draft({ language: "python" }));
  assert.equal(fitted.language, "blocks");
  assert.equal(fitted.source, "");
  const text = fitLanguage({ languages: ["python" as const], starter: task.starter }, draft({ language: "blocks", source: "" }));
  assert.equal(text.language, "python");
  assert.doesNotThrow(() => validateProgram(fromCode(text.source, "python", task), task));
});

test("Rumpf für den Server: Blöcke schicken Arbeitsbereich (sonst Programm), Text den Quelltext; Zwischenspeicher der anderen Darstellung", () => {
  const blocks = draftPayload(draft({ language: "blocks", source: "", workspace: { blocks: { blocks: [] } } as never, program: [{ type: "move" }] as never }), 7);
  assert.equal(blocks.language, "blocks");
  assert.equal(blocks.source, "");
  assert.ok(blocks.workspace);
  assert.equal(blocks.program, undefined);
  assert.equal(blocks.worldSeed, 7);
  const noWorkspace = draftPayload(draft({ language: "blocks", source: "", workspace: undefined, program: [{ type: "move" }] as never }), null);
  assert.deepEqual(noWorkspace.program, [{ type: "move" }]);
  assert.equal("worldSeed" in noWorkspace, false);
  const text = draftPayload(draft(), null);
  assert.equal(text.source, "vorwaerts()");
  assert.deepEqual(text.editorCache.texts, { python: "vorwaerts()" });
});

/** Zeitgeber, der erst auf Anfrage feuert */
function fakeTimers() {
  const queue: { callback: () => void; ms: number; live: boolean }[] = [];
  return {
    timer: (callback: () => void, ms: number) => { const item = { callback, ms, live: true }; queue.push(item); return () => { item.live = false; }; },
    queue,
    fire: async () => { const item = queue.find((entry) => entry.live); if (item) { item.live = false; item.callback(); await new Promise((resolve) => setImmediate(resolve)); } },
  };
}

test("DraftSaver: sendet nur den jüngsten Stand, meldet Status, versucht bei Netzfehlern erneut", async () => {
  const timers = fakeTimers();
  const sent: string[] = [];
  const statuses: string[] = [];
  let fail = 2;
  const saver = new DraftSaver({
    send: async (value) => { if (fail-- > 0) throw Object.assign(new Error("offline"), { status: 0 }); sent.push(value.source); },
    onStatus: (status) => statuses.push(status),
    retryable: (error) => (error as { status?: number }).status === 0,
    message: (error) => (error as Error).message,
    timer: timers.timer,
    online: () => true,
  });
  saver.schedule(draft({ source: "a" }));
  saver.schedule(draft({ source: "b" }));
  assert.equal(timers.queue.filter((item) => item.live).length, 1, "ein wartender Sendevorgang, der erste ist ersetzt");
  assert.equal(timers.queue.find((item) => item.live)!.ms, 700);
  await timers.fire(); // 1. Versuch scheitert
  assert.equal(statuses.at(-1), "Wartet auf Verbindung");
  assert.equal(timers.queue.find((item) => item.live)!.ms, RETRY_DELAYS[0]);
  await timers.fire(); // 2. Versuch scheitert
  assert.equal(timers.queue.find((item) => item.live)!.ms, RETRY_DELAYS[1]);
  await timers.fire(); // 3. Versuch klappt
  assert.deepEqual(sent, ["b"]);
  assert.equal(statuses.at(-1), "Gespeichert");
  assert.equal(saver.pending, 0);
});

test("DraftSaver: abgelehnte Entwürfe (403) bleiben lokal ohne Dauerfeuer; offline wartet ohne zu senden; flush sendet sofort", async () => {
  const timers = fakeTimers();
  const statuses: string[] = [];
  let online = false;
  let calls = 0;
  const saver = new DraftSaver({
    send: async () => { calls++; throw Object.assign(new Error("Dieses Level ist noch zu."), { status: 403 }); },
    onStatus: (status) => statuses.push(status),
    retryable: (error) => (error as { status?: number }).status === 0,
    message: (error) => (error as Error).message,
    timer: timers.timer,
    online: () => online,
  });
  saver.schedule(draft());
  await timers.fire();
  assert.equal(calls, 0);
  assert.equal(statuses.at(-1), "Wartet auf Verbindung");
  online = true;
  saver.resume();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(calls, 1);
  assert.match(statuses.at(-1)!, /^Nicht gespeichert: Dieses Level ist noch zu\./);
  assert.equal(timers.queue.filter((item) => item.live).length, 0, "kein neuer Versuch bei einer Ablehnung");
  assert.equal(saver.pending, 0);
  assert.equal(await saver.flush(draft({ source: "z" })), true);
  assert.equal(calls, 2);
});

test("Abgaben, die auf Netz warten: je Level eine, Schlüssel bleibt, Aufräumen; voller Speicher wird gemeldet", () => {
  const storage = new MemoryStorage();
  assert.deepEqual(readPending(storage, "u1"), []);
  assert.equal(rememberPending(storage, "u1", { key: "k1abcdef", taskId: "a", body: { x: 1 }, at: "t" }), true);
  assert.equal(rememberPending(storage, "u1", { key: "k2abcdef", taskId: "a", body: { x: 2 }, at: "t" }), true);
  assert.equal(rememberPending(storage, "u1", { key: "k3abcdef", taskId: "b", body: { x: 3 }, at: "t" }), true);
  assert.deepEqual(readPending(storage, "u1").map((item) => item.key), ["k2abcdef", "k3abcdef"], "ein neueres Ergebnis ersetzt das alte desselben Levels");
  assert.deepEqual(readPending(storage, "u2"), []);
  forgetPending(storage, "u1", "k2abcdef");
  assert.deepEqual(readPending(storage, "u1").map((item) => item.key), ["k3abcdef"]);
  storage.full = true;
  assert.equal(rememberPending(storage, "u1", { key: "k4abcdef", taskId: "c", body: {}, at: "t" }), false);
  const key = newSubmissionKey();
  assert.match(key, /^[A-Za-z0-9_-]{8,80}$/);
  assert.notEqual(key, newSubmissionKey());
});

test("Runner: Zeile aus der Markierung, Programme ohne Block-Ids vergleichen, Wörter der Speicher-Pille", () => {
  assert.equal(lineOf("line:3"), 3);
  assert.equal(lineOf("block-7"), null);
  assert.equal(lineOf(undefined), null);
  assert.equal(normalizeProgram([{ id: "a", type: "move", negate: false }]), normalizeProgram([{ id: "b", type: "move" }]));
  assert.notEqual(normalizeProgram([{ type: "move" }]), normalizeProgram([{ type: "left" }]));
  assert.equal(statusLabel("Gespeichert", 0), "Gespeichert");
  assert.equal(statusLabel("Wartet auf Verbindung", 3), "Wartet auf Verbindung (3)");
});
