// Prüflauf einer Werkstatt-Vorlage außerhalb des Servers: testTemplate rechnet bei aufwendigen Vorlagen Minuten und braucht
// viel Speicher; eine einzelne riesige Allokation beendet bei einem Worker-Thread den GANZEN Prozess (V8: FATAL heap).
// Der Lauf geschieht deshalb in einem eigenen Kindprozess (child_process.fork) mit Speicherlimit (--max-old-space-size) und
// hartem Zeitlimit (kill). Ergebnis und Auftrag gehen als JSON über IPC.
//
// Verteilung der Plätze (verhindert, dass einzelne Personen den Pool aushungern):
//  - höchstens MAX_PARALLEL_TESTS (3) Läufe gleichzeitig; ein Platz bleibt der Moderation/Freigabe vorbehalten (Autor:innen
//    zusammen höchstens MAX_AUTHOR_PARALLEL = 2 gleichzeitig), Läufe der Moderation kommen in der Warteschlange zuerst
//  - je Person nacheinander, höchstens RATE_PER_MINUTE Prüfläufe pro Minute (je Art: Prüfen/Einreichen/Freigeben bzw. KI-Chat)
//  - mehr als MAX_WAITING wartende Läufe → 429 „Gerade laufen viele Prüfungen …“

import { fork, type ChildProcess } from "node:child_process";
import type { WorkshopTestReport } from "@app/src/shared/api-types.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { RequestAborted, rateLimit } from "./workshop-safety.ts";
import { capReport } from "./workshop-report.ts";

export const TEST_TIMEOUT_MS = 35_000;
export const MAX_PARALLEL_TESTS = 3;
export const MAX_AUTHOR_PARALLEL = 2;
export const MAX_WAITING = 8;
export const RATE_PER_MINUTE = 10;
const MEMORY_LIMIT_MB = 256;

export type TestPriority = "author" | "moderation";

export interface RunTestOptions {
  seeds?: number;
  /** Kennung für den Prüflauf (Block-ID) */
  id?: string;
  /** Person: nacheinander und höchstens RATE_PER_MINUTE pro Minute */
  userId?: string;
  /** Abbruchzeit in ms (Standard 35 s – länger als die Notbremse TEST_DEADLINE_MS des Prüflaufs (25 s, validate.ts), unter üblichen Proxy-Timeouts (60 s); Tests setzen weniger) */
  timeoutMs?: number;
  /** Freigabe durch die Moderation hat einen reservierten Platz und überholt wartende Autor:innen-Läufe */
  priority?: TestPriority;
  /** getrennter Zähler für die Ratenbegrenzung (Standard "test"; der KI-Chat nimmt "chat") */
  bucket?: string;
  /** Abbruch durch die Anfrage (Client bricht ab): Kindprozess wird beendet, der Platz frei */
  signal?: AbortSignal;
  /** nur für Tests: anderer Start-Code für den Kindprozess (z. B. absichtlich speicherhungrig) */
  workerFile?: URL | string;
}

/** Laufende Kindprozesse (zum Beenden beim Herunterfahren des Servers) */
const children = new Set<ChildProcess>();

/** Alle laufenden Prüf-Kindprozesse sofort beenden (Server fährt herunter); gibt die Anzahl zurück */
export function killTestChildren(): number {
  const n = children.size;
  for (const child of children) { try { child.kill("SIGKILL"); } catch { /* schon beendet */ } }
  children.clear();
  return n;
}

const WORKER_FILE = new URL("./workshop-test-worker.mjs", import.meta.url);

// --- Plätze und Warteschlange ---
interface Waiter { kind: TestPriority; start: () => void }
let running = 0;
let runningAuthors = 0;
const waiting: Waiter[] = [];
const perUser = new Map<string, Promise<unknown>>();

const canStart = (kind: TestPriority) => running < MAX_PARALLEL_TESTS && (kind === "moderation" || runningAuthors < MAX_AUTHOR_PARALLEL);

function pump() {
  for (;;) {
    // Moderation zuerst, sonst in Reihenfolge
    let index = waiting.findIndex((w) => w.kind === "moderation" && canStart(w.kind));
    if (index < 0) index = waiting.findIndex((w) => canStart(w.kind));
    if (index < 0) return;
    const [next] = waiting.splice(index, 1);
    next.start();
  }
}

/** Anzahl wartender Läufe (für Tests und Auslastungsanzeige) */
export const queueState = () => ({ running, runningAuthors, waiting: waiting.length });

function acquire(kind: TestPriority, signal?: AbortSignal): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new RequestAborted());
    const waiter: Waiter = {
      kind,
      start: () => { running++; if (kind === "author") runningAuthors++; signal?.removeEventListener("abort", onAbort); resolve(); },
    };
    const onAbort = () => {
      const at = waiting.indexOf(waiter);
      if (at >= 0) { waiting.splice(at, 1); reject(new RequestAborted()); }
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    waiting.push(waiter);
    pump();
    if (waiting.includes(waiter) && waiting.length > MAX_WAITING) {
      waiting.splice(waiting.indexOf(waiter), 1);
      signal?.removeEventListener("abort", onAbort);
      reject(new HttpError(429, "Gerade laufen viele Prüfungen. Versuche es gleich nochmal."));
    }
  });
}
function release(kind: TestPriority) {
  running--;
  if (kind === "author") runningAuthors--;
  pump();
}

function runInChild(template: unknown, seeds: number, id: string, timeoutMs: number, signal?: AbortSignal, workerFile: URL | string = WORKER_FILE): Promise<WorkshopTestReport> {
  return new Promise((resolve, reject) => {
    let settled = false;
    // eigene execArgv: nur das Speicherlimit (die tsx-Lader des Servers erbt das Kind nicht, der Starter meldet tsx selbst an)
    const child = fork(workerFile, [], { execArgv: [`--max-old-space-size=${MEMORY_LIMIT_MB}`], stdio: ["ignore", "ignore", "ignore", "ipc"], serialization: "json" });
    children.add(child);
    child.once("exit", () => children.delete(child));
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
      fn();
    };
    const onAbort = () => finish(() => reject(new RequestAborted()));
    const timer = setTimeout(() => finish(() => reject(new HttpError(422,
      "Der Prüflauf war zu aufwendig und wurde nach " + Math.round(timeoutMs / 1000) + " Sekunden abgebrochen. Bitte die Vorlage vereinfachen (weniger verschachtelte Wiederholungen, kleinere Listen, weniger Zufallswerte, nicht zu tief verschachtelte Formeln, keine nie erfüllbaren Bedingungen)."))), timeoutMs);
    if (signal?.aborted) return onAbort();
    signal?.addEventListener("abort", onAbort, { once: true });
    child.on("message", (msg: { ready?: boolean; report?: WorkshopTestReport; error?: string }) => {
      if (msg?.ready) { child.send({ template, seeds, id }); return; }
      if (msg?.report) { const report = capReport(msg.report); finish(() => resolve(report)); return; }
      if (msg?.error) { const text = msg.error; finish(() => reject(new HttpError(422, `Der Prüflauf ist abgebrochen: ${String(text).slice(0, 200)}`))); }
    });
    child.on("error", (error) => finish(() => reject(new HttpError(422, `Der Prüflauf ließ sich nicht starten: ${String(error.message).slice(0, 200)}`))));
    child.on("exit", (code, sig) => finish(() => reject(new HttpError(422, code === null || sig
      ? "Der Prüflauf war zu aufwendig (zu viel Speicher) und wurde abgebrochen. Bitte die Vorlage vereinfachen."
      : `Der Prüflauf wurde unerwartet beendet (Code ${code}). Vermutlich war die Vorlage zu aufwendig oder zu groß.`))));
  });
}

/** Prüflauf im Kindprozess; wirft HttpError 422 bei Zeit-/Speicherüberschreitung, 429 bei Überlast oder zu vielen Läufen. Ergebnis ist reines JSON. */
export async function runTemplateTest(template: unknown, opts: RunTestOptions = {}): Promise<WorkshopTestReport> {
  const { seeds = 40, id = "werkstatt-test", userId, timeoutMs = TEST_TIMEOUT_MS, priority = "author", bucket = "test", signal, workerFile } = opts;
  if (userId) rateLimit(`${bucket}:${userId}`, RATE_PER_MINUTE, 60_000, "Du startest gerade sehr viele Prüfungen. Bitte warte eine Minute und versuch es dann nochmal.");
  const job = async (): Promise<WorkshopTestReport> => {
    await acquire(priority, signal);
    try { return await runInChild(template, seeds, id, timeoutMs, signal, workerFile); } finally { release(priority); }
  };
  if (!userId) return job();
  const previous = perUser.get(userId) ?? Promise.resolve();
  const mine = previous.catch(() => undefined).then(job);
  const tail = mine.catch(() => undefined);
  perUser.set(userId, tail);
  void tail.then(() => { if (perUser.get(userId) === tail) perUser.delete(userId); });
  return mine;
}
