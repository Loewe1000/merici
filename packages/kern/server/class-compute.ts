// Rechenhaus für die Klassen-Auswertungen (Lernstand, Übersicht, Kinderliste, Raster, Lob-Queue): ein Worker-Thread mit eigener
// schreibgeschützter Datenbankverbindung (WAL) rechnet sie, damit POST /api/results, PUT /api/paused und alle Kinder-Endpunkte
// im Haupt-Thread nie auf eine 200-ms-Rechnung warten.
//
// - Gleichzeitige Anfragen derselben Klasse teilen sich eine Berechnung (cachedAsync in cache.ts; nach einer Änderung nie das
//   Ergebnis einer älteren Berechnung).
// - Der Worker bekommt mit jedem Auftrag den Stand der Versionszähler der Klasse (stampOf) und wirft seinen Kontext weg, wenn
//   er sich geändert hat; Katalog und Ferien zieht er bei jeder globalen Änderung neu.
// - Ohne Worker (Datenbank im Speicher, Zwischenspeicher aus, Worker abgestürzt) rechnet derselbe Code im Haupt-Thread.
// - Vorberechnung: nach einer neuen Runde (afterRoundSaved) wird die Klasse entprellt im Hintergrund neu gerechnet, wenn eine
//   Lehrkraft sich zuletzt dafür interessiert hat; nach dem Start werden aktive Klassen der letzten Tage gedrosselt vorgewärmt.

import { Worker } from "node:worker_threads";
import type { BlockCatalog } from "@app/server/blocks.ts";
import { all, type Db, type UserRow } from "@app/server/db.ts";
import type { PracticeSheet } from "@app/src/shared/api-types.ts";
import { cachedClassCtx, resolveRange } from "@app/server/lernstand.ts";
import type { LsRange } from "@app/src/shared/lernstand.ts";
import { cachedAsync, classTag, jsonKey, onRoundSaved, stampOf } from "./cache.ts";
import { runClassJob, type ClassJob } from "./class-jobs.ts";

/** so lange nach dem letzten Aufruf einer Lehrkraft lohnt sich das Vorrechnen (je Klasse und Art der Antwort; Lastmessung: 2 h kosteten dauerhaft ein halbes CPU) */
const INTEREST_MS = 15 * 60 * 1000;
const MAX_LOW_QUEUE = 4;
const JOB_TIMEOUT_MS = 60_000;

interface Pending { id: number; job: ClassJob; stamp: string; resolve(text: string): void; reject(error: Error): void; low: boolean; timer?: NodeJS.Timeout }

export interface ClassComputeDeps { db: Db; catalog: BlockCatalog; builtinSheets: readonly PracticeSheet[]; useWorker: boolean }

const computes = new WeakMap<object, ClassCompute>();
export const classComputeOf = (db: object): ClassCompute | undefined => computes.get(db);

export class ClassCompute {
  private worker: Worker | null = null;
  private starting = false;
  private nextId = 1;
  private readonly high: Pending[] = [];
  private readonly low: Pending[] = [];
  private current: Pending | null = null;
  private catalogSent = "";
  private failures = 0;
  private downUntil = 0;
  private readonly interest = new Map<string, number>();
  private readonly timers = new Map<string, NodeJS.Timeout>();
  private readonly lastWarm = new Map<string, number>();
  private closed = false;
  /** Entprellzeit und Mindestabstand der Vorberechnung nach einer Runde (Tests setzen sie klein) */
  warmDelayMs = 8_000;
  warmGapMs = 45_000;
  /** Zähler (Tests, Diagnose): Aufträge im Worker bzw. im Haupt-Thread */
  readonly stats = { worker: 0, inline: 0 };
  /** Pfad der Datenbankdatei (null: im Speicher → kein Worker) */
  private readonly dbPath: string | null;

  constructor(private readonly deps: ClassComputeDeps) {
    this.dbPath = deps.db.location() ?? null;
    onRoundSaved(deps.db, (userId) => this.afterRound(userId));
  }

  get usesWorker(): boolean { return this.deps.useWorker && !!this.dbPath && Date.now() >= this.downUntil; }

  // --- Aufträge ----------------------------------------------------------

  /** JSON-Text zu einem Auftrag: im Worker, sonst im Haupt-Thread */
  run(job: ClassJob, options: { low?: boolean } = {}): Promise<string> {
    this.noteRead(job, options.low);
    if (!this.usesWorker) { this.stats.inline++; return Promise.resolve(this.runInline(job)); }
    const stamp = stampOf(this.deps.db, [classTag(job.classId)]);
    return new Promise<string>((resolve, reject) => {
      const pending: Pending = { id: this.nextId++, job, stamp, resolve, reject, low: !!options.low };
      if (pending.low) {
        if (this.low.length >= MAX_LOW_QUEUE) { reject(new Error("Vorberechnung verworfen (Warteschlange voll)")); return; }
        this.low.push(pending);
      } else this.high.push(pending);
      this.pump();
    }).catch((error) => {
      // Worker weg oder abgestürzt: dieser Auftrag wird im Haupt-Thread gerechnet (außer verworfene Vorberechnung)
      if (options.low) throw error;
      console.warn("[worker] Auftrag im Haupt-Thread:", (error as Error).message);
      this.stats.inline++;
      return this.runInline(job);
    });
  }

  /** im Haupt-Thread rechnen (Rückfall und Vergleich in Tests) */
  runInline(job: ClassJob): string {
    const { db, catalog, builtinSheets } = this.deps;
    return runClassJob({ db, catalog, builtinSheets, ctxOf: (classId) => cachedClassCtx(db, catalog, builtinSheets, classId) }, job);
  }

  private noteRead(job: ClassJob, low?: boolean) { if (!low) this.interest.set(`${job.classId}|${job.kind}`, Date.now()); }
  private interested(classId: string, kind: ClassJob["kind"]) { return Date.now() - (this.interest.get(`${classId}|${kind}`) ?? 0) <= INTEREST_MS; }

  private pump() {
    if (this.current || this.closed) return;
    const next = this.high.shift() ?? this.low.shift();
    if (!next) return;
    if (!this.worker) {
      this.spawn();
      if (!this.worker) { next.reject(new Error("Worker nicht verfügbar")); this.pump(); return; }
    }
    this.current = next;
    // Katalog nur mitschicken, wenn sich seit dem letzten Mal etwas geändert hat (Werkstatt, Textkorrekturen: globale Änderung)
    const catalogKey = stampOf(this.deps.db, []);
    let catalog: string | undefined;
    if (catalogKey !== this.catalogSent) { catalog = JSON.stringify([...this.deps.catalog.values()]); this.catalogSent = catalogKey; }
    next.timer = setTimeout(() => this.fail(new Error("Zeitüberschreitung im Worker")), JOB_TIMEOUT_MS);
    this.worker.postMessage({ type: "job", id: next.id, job: next.job, stamp: next.stamp, catalogKey, catalog });
  }

  private spawn() {
    if (this.starting || !this.dbPath) return;
    try {
      const worker = new Worker(new URL("./class-worker.ts", import.meta.url), {
        workerData: { dbPath: this.dbPath, sheets: this.deps.builtinSheets },
        resourceLimits: { maxOldGenerationSizeMb: 640 },
      });
      worker.on("message", (message: { id: number; ok: boolean; text?: string; error?: string }) => {
        const cur = this.current;
        if (!cur || cur.id !== message.id) return;
        clearTimeout(cur.timer);
        this.current = null;
        this.failures = 0;
        if (message.ok) { this.stats.worker++; cur.resolve(message.text!); } else cur.reject(new Error(message.error ?? "Fehler im Worker"));
        this.pump();
      });
      worker.on("error", (error) => this.fail(error as Error));
      worker.on("exit", () => { if (this.worker === worker) { this.worker = null; this.fail(new Error("Worker beendet")); } });
      worker.unref();
      this.worker = worker;
      this.catalogSent = "";
    } catch (error) {
      this.worker = null;
      this.down(error as Error);
    }
  }

  private fail(error: Error) {
    const cur = this.current;
    this.current = null;
    if (cur) { clearTimeout(cur.timer); cur.reject(error); }
    const worker = this.worker;
    this.worker = null;
    void worker?.terminate();
    this.down(error);
    this.pump();
  }

  /** nach Fehlern eine Weile im Haupt-Thread rechnen, dann neu versuchen */
  private down(error: Error) {
    this.failures++;
    this.downUntil = Date.now() + Math.min(5 * 60_000, 5_000 * 2 ** this.failures);
    console.warn(`[worker] ausgefallen (${error.message}); rechnet ${Math.round((this.downUntil - Date.now()) / 1000)} s im Haupt-Thread`);
    for (const list of [this.high, this.low]) for (const p of list.splice(0)) p.reject(error);
  }

  // --- Vorberechnung -----------------------------------------------------

  private warmRange(): LsRange { return resolveRange({ zeitraum: "jahr" }, new Date().toLocaleDateString("sv-SE")); }

  /** Antworten, die die Lehrkraft zuletzt aufgerufen hat (Zeitraum Schuljahr), im Hintergrund neu rechnen; `only`: nur diese Art */
  async warmClass(classId: string, only?: ClassJob["kind"]): Promise<void> {
    const { db } = this.deps;
    if (this.closed) return;
    this.lastWarm.set(classId, Date.now());
    const r = this.warmRange();
    const tags = [classTag(classId)];
    const low = { low: true };
    const base = `/api/classes/${classId}/lernstand`;
    const wants = (kind: ClassJob["kind"]) => (only ? only === kind : this.interested(classId, kind));
    if (wants("lernstand")) await cachedAsync(db, "json", jsonKey(base, "?zeitraum=jahr"), tags, () => this.run({ kind: "lernstand", classId, range: r }, low));
    if (wants("kinder")) await cachedAsync(db, "json", jsonKey(`${base}/kinder`, "?zeitraum=jahr"), tags, () => this.run({ kind: "kinder", classId, range: r, kapitel: null }, low));
    if (wants("overview")) await cachedAsync(db, "overview", overviewKey(classId, r), tags, () => this.run({ kind: "overview", classId, range: r }, low), { max: 80 });
  }

  private afterRound(userId: string) {
    const { db } = this.deps;
    if (this.closed || !this.usesWorker) return;
    for (const row of all<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ? AND role = 'student'", userId)) {
      const classId = row.class_id;
      if (this.timers.has(classId) || !(["lernstand", "kinder", "overview"] as const).some((kind) => this.interested(classId, kind))) continue;
      const wait = Math.max(this.warmDelayMs, (this.lastWarm.get(classId) ?? 0) + this.warmGapMs - Date.now());
      const timer = setTimeout(() => {
        this.timers.delete(classId);
        this.warmClass(classId).catch(() => { /* beim nächsten Mal */ });
      }, wait);
      timer.unref();
      this.timers.set(classId, timer);
    }
  }

  /** Nach dem Start: Klassen mit Runden in den letzten Tagen nacheinander vorwärmen (gedrosselt, höchstens `max` Klassen) */
  warmStart(options: { days?: number; max?: number; pauseMs?: number; delayMs?: number } = {}): void {
    const { db } = this.deps;
    const timer = setTimeout(async () => {
      if (this.closed || !this.usesWorker) return;
      const since = new Date(Date.now() - (options.days ?? 3) * 86_400_000).toISOString();
      const rows = all<{ class_id: string }>(
        db,
        `SELECT m.class_id FROM memberships m JOIN results r ON r.user_id = m.user_id WHERE m.role = 'student' AND r.created_at >= ?
         GROUP BY m.class_id ORDER BY MAX(r.created_at) DESC LIMIT ?`,
        since, options.max ?? 40,
      );
      for (const row of rows) {
        if (this.closed) return;
        // nach dem Start nur die Übersicht der Startseite (das Erste, was eine Lehrkraft morgens öffnet)
        try { await this.warmClass(row.class_id, "overview"); } catch { /* Warteschlange voll o. Ä.: weiter */ }
        await new Promise((resolve) => setTimeout(resolve, options.pauseMs ?? 1_500).unref());
      }
    }, options.delayMs ?? 30_000);
    timer.unref();
  }

  close(): void {
    this.closed = true;
    for (const t of this.timers.values()) clearTimeout(t);
    this.timers.clear();
    void this.worker?.terminate();
    this.worker = null;
  }
}

export const overviewKey = (classId: string, r: LsRange) => `${classId}|${new Date().toLocaleDateString("sv-SE")}|${r.preset}|${r.from}|${r.to}`;

export function createClassCompute(deps: ClassComputeDeps): ClassCompute {
  const compute = new ClassCompute(deps);
  computes.set(deps.db, compute);
  return compute;
}

/** Kurzform für Routen: Lehrkraft für die Lob-Queue */
export type { ClassJob, UserRow };
