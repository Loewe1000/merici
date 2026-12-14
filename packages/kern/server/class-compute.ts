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
//
// Zwei Rechen-Threads („Bahnen“) in EINEM Objekt (Paket 10a, Plan 8.2): Eine zweite ClassCompute-Instanz auf derselben Datenbank
// ginge nicht (`computes` und `onRoundSaved` kennen nur ein Objekt je Datenbank, die zweite schaltete die Vorberechnung der ersten
// still ab). Die Bahn „normal“ ist der bisherige Thread, unverändert (Timeout 60 s, nach Ausfall Rückfall in den Haupt-Thread).
// Die Bahn „kennzahlen“ rechnet Schul- und Personenlisten-Aufträge (class-jobs.ts: kennzahlen-klasse, kennzahlen-liste) mit eigener
// Warteschlange, eigenem Timeout, kleinerem Heap und eigenem Ausfallzustand: Eine Zeitüberschreitung oder ein Absturz beendet nur
// diesen Thread und berührt `downUntil` der normalen Bahn nicht, die Startseite der Lehrkraft rechnet weiter im Worker. Für
// Kennzahlen gibt es keinen Rückfall in den Haupt-Thread und kein stilles Verwerfen: Warteschlange voll, Zeitüberschreitung,
// Ausfall oder fehlender Worker enden als KennzahlenBusy (die Route antwortet 503 mit Retry-After). Der Thread der Bahn startet erst
// beim ersten Kennzahlen-Auftrag und endet nach einer Ruhezeit wieder (ohne Nutzung kostet er nichts).

import { Worker } from "node:worker_threads";
import type { BlockCatalog } from "@app/server/blocks.ts";
import { all, type Db, type UserRow } from "@app/server/db.ts";
import type { PracticeSheet } from "@app/src/shared/api-types.ts";
import { cachedClassCtx, listCtx, resolveRange } from "@app/server/lernstand.ts";
import type { LsRange } from "@app/src/shared/lernstand.ts";
import { cachedAsync, classTag, jsonKey, onRoundSaved, stampOf } from "./cache.ts";
import { jobTags, runClassJob, type ClassJob, type KennzahlenJob, type KennzahlenKlassenJob, type NormalerJob } from "./class-jobs.ts";
import { KennzahlenBusy, type BusyGrund } from "./kennzahlen/fehler.ts";

/** so lange nach dem letzten Aufruf einer Lehrkraft lohnt sich das Vorrechnen (je Klasse und Art der Antwort; Lastmessung: 2 h kosteten dauerhaft ein halbes CPU) */
const INTEREST_MS = 15 * 60 * 1000;
const MAX_LOW_QUEUE = 4;
const JOB_TIMEOUT_MS = 60_000;
/** Heap-Grenze der Rechen-Threads (MB): normal wie bisher, Kennzahlen kleiner (Bilanz in der Übergabe von Paket 10a) */
export const HEAP_NORMAL_MB = 640;
export const HEAP_KENNZAHLEN_MB = 384;
/** höchstens so viele Teilaufträge einer Schulübersicht gleichzeitig offen (runTeile) */
export const MAX_OFFENE_TEILE = 3;

/** Grenzen der Bahn „kennzahlen“ (Tests setzen sie klein; Werte zur Laufzeit gelesen) */
export interface KennzahlenGrenzen {
  /** höchstens so lange rechnet ein Auftrag, dann endet der Thread der Bahn */
  timeoutMs: number;
  /** wartende Aufträge mit hoher Priorität (Klassen-, Kindansicht) bzw. niedriger (Teilaufträge der Schule) */
  maxHigh: number;
  maxLow: number;
  /** so lange ohne Auftrag, dann beendet sich der Thread (null: bleibt) */
  idleMs: number | null;
}

/** Infrastruktur der Bahn ausgefallen (nicht: der Auftrag selbst ist fehlgeschlagen) */
class BahnAusfall extends Error {
  constructor(message: string, readonly grund: BusyGrund) { super(message); }
}

interface Pending { id: number; job: ClassJob; stamp: string; resolve(text: string): void; reject(error: Error): void; low: boolean; timer?: NodeJS.Timeout }

export interface ClassComputeDeps {
  db: Db; catalog: BlockCatalog; builtinSheets: readonly PracticeSheet[]; useWorker: boolean;
  /** Modul (Datei-URL), das der Thread der Bahn „kennzahlen“ beim Start lädt und das den Kennzahlen-Rechner einträgt (Paket 10b) */
  kennzahlenModul?: string;
}

const computes = new WeakMap<object, ClassCompute>();
export const classComputeOf = (db: object): ClassCompute | undefined => computes.get(db);

interface BahnOptionen {
  name: "normal" | "kennzahlen";
  heapMb: number;
  timeoutMs(): number;
  maxLow(): number;
  maxHigh(): number;
  idleMs(): number | null;
  /** Aufträge nach close() ablehnen (normal: wie bisher liegen lassen) */
  ablehnenBeiEnde: boolean;
}

/** Ein Rechen-Thread mit eigener Warteschlange, eigenem Timeout und eigenem Ausfallzustand */
class Bahn {
  private worker: Worker | null = null;
  private nextId = 1;
  private readonly high: Pending[] = [];
  private readonly low: Pending[] = [];
  private current: Pending | null = null;
  private catalogSent = "";
  private failures = 0;
  downUntil = 0;
  private idleTimer: NodeJS.Timeout | null = null;
  private closed = false;

  constructor(private readonly owner: ClassCompute, private readonly options: BahnOptionen) {}

  /** Thread vorhanden oder startbar (nicht in der Ausfallpause) */
  get verfuegbar(): boolean { return Date.now() >= this.downUntil; }
  get geschlossen(): boolean { return this.closed; }
  get wartend(): number { return this.high.length + this.low.length + (this.current ? 1 : 0); }
  get laeuft(): boolean { return this.worker !== null; }

  /** Auftrag in die Warteschlange; lehnt sofort ab, wenn voll (low: verworfen, high bei Kennzahlen: voll) */
  anstellen(job: ClassJob, low: boolean): Promise<string> {
    const { db } = this.owner.deps;
    const stamp = stampOf(db, jobTags(job));
    return new Promise<string>((resolve, reject) => {
      const pending: Pending = { id: this.nextId++, job, stamp, resolve, reject, low };
      if (low) {
        if (this.low.length >= this.options.maxLow()) { reject(new BahnAusfall("Warteschlange voll", "warteschlange-voll")); return; }
        this.low.push(pending);
      } else {
        if (this.high.length >= this.options.maxHigh()) { reject(new BahnAusfall("Warteschlange voll", "warteschlange-voll")); return; }
        this.high.push(pending);
      }
      this.pump();
    });
  }

  /** Sekunden bis zum Ende der Ausfallpause (mindestens 1) */
  retryAfterSec(): number { return Math.max(1, Math.ceil((this.downUntil - Date.now()) / 1000)); }

  private pump() {
    if (this.current || this.closed) return;
    const next = this.high.shift() ?? this.low.shift();
    if (!next) { this.armIdle(); return; }
    this.disarmIdle();
    if (!this.worker) {
      this.spawn();
      if (!this.worker) { next.reject(new BahnAusfall("Worker nicht verfügbar", "ausgefallen")); this.pump(); return; }
    }
    this.current = next;
    const { db, catalog } = this.owner.deps;
    // Katalog nur mitschicken, wenn sich seit dem letzten Mal etwas geändert hat (Werkstatt, Textkorrekturen: globale Änderung)
    const catalogKey = stampOf(db, []);
    let catalogText: string | undefined;
    if (catalogKey !== this.catalogSent) { catalogText = JSON.stringify([...catalog.values()]); this.catalogSent = catalogKey; }
    next.timer = setTimeout(() => this.fail(new BahnAusfall("Zeitüberschreitung im Worker", "zeitueberschreitung")), this.options.timeoutMs());
    this.worker.postMessage({ type: "job", id: next.id, job: next.job, stamp: next.stamp, catalogKey, catalog: catalogText });
  }

  private spawn() {
    const { dbPath, deps } = this.owner;
    if (!dbPath) return;
    try {
      const worker = new Worker(new URL("./class-worker.ts", import.meta.url), {
        workerData: { dbPath, sheets: deps.builtinSheets, lane: this.options.name, kennzahlenModul: this.options.name === "kennzahlen" ? deps.kennzahlenModul ?? null : null },
        resourceLimits: { maxOldGenerationSizeMb: this.options.heapMb },
      });
      worker.on("message", (message: { id: number; ok: boolean; text?: string; error?: string }) => {
        const cur = this.current;
        if (!cur || cur.id !== message.id) return;
        clearTimeout(cur.timer);
        this.current = null;
        this.failures = 0;
        if (message.ok) { this.owner.zaehle(this.options.name); cur.resolve(message.text!); } else cur.reject(new Error(message.error ?? "Fehler im Worker"));
        this.pump();
      });
      worker.on("error", (error) => this.fail(error as Error));
      worker.on("exit", () => { if (this.worker === worker) { this.worker = null; this.fail(new BahnAusfall("Worker beendet", "ausgefallen")); } });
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
    // normale Bahn: Fehler unverändert (der Auftrag wird im Haupt-Thread gerechnet); Kennzahlen: immer als Ausfall der Bahn
    const grund = this.options.name === "normal" || error instanceof BahnAusfall ? error : new BahnAusfall(error.message, "ausgefallen");
    if (cur) { clearTimeout(cur.timer); cur.reject(grund); }
    const worker = this.worker;
    this.worker = null;
    void worker?.terminate();
    this.down(grund);
    this.pump();
  }

  /** nach Fehlern eine Weile nicht mehr annehmen (normale Bahn: im Haupt-Thread rechnen), dann neu versuchen */
  private down(error: Error) {
    this.failures++;
    this.downUntil = Date.now() + Math.min(5 * 60_000, 5_000 * 2 ** this.failures);
    console.warn(`[worker:${this.options.name}] ausgefallen (${error.message}); ${Math.round((this.downUntil - Date.now()) / 1000)} s ${this.options.name === "normal" ? "im Haupt-Thread gerechnet" : "keine Kennzahlen-Aufträge"}`);
    const abgelehnt = error instanceof BahnAusfall ? error : new BahnAusfall(error.message, "ausgefallen");
    for (const list of [this.high, this.low]) for (const p of list.splice(0)) p.reject(this.options.name === "normal" ? error : abgelehnt);
  }

  private armIdle() {
    const idle = this.options.idleMs();
    if (idle === null || !this.worker || this.idleTimer) return;
    this.idleTimer = setTimeout(() => {
      this.idleTimer = null;
      if (this.current || this.high.length || this.low.length) return;
      const worker = this.worker;
      this.worker = null; // exit löst dann keinen Ausfall aus
      void worker?.terminate();
    }, idle);
    this.idleTimer.unref();
  }

  private disarmIdle() { if (this.idleTimer) { clearTimeout(this.idleTimer); this.idleTimer = null; } }

  close() {
    this.closed = true;
    this.disarmIdle();
    if (this.options.ablehnenBeiEnde) {
      const cur = this.current;
      this.current = null;
      if (cur) { clearTimeout(cur.timer); cur.reject(new BahnAusfall("beendet", "beendet")); }
      for (const list of [this.high, this.low]) for (const p of list.splice(0)) p.reject(new BahnAusfall("beendet", "beendet"));
    }
    void this.worker?.terminate();
    this.worker = null;
  }
}

export class ClassCompute {
  private readonly normal: Bahn;
  private readonly kennzahlenBahn: Bahn;
  private readonly interest = new Map<string, number>();
  private readonly timers = new Map<string, NodeJS.Timeout>();
  private readonly lastWarm = new Map<string, number>();
  private closed = false;
  /** Entprellzeit und Mindestabstand der Vorberechnung nach einer Runde (Tests setzen sie klein) */
  warmDelayMs = 8_000;
  warmGapMs = 45_000;
  /** Zähler (Tests, Diagnose): Aufträge im Worker bzw. im Haupt-Thread; `kennzahlen`: in der Bahn „kennzahlen“ gerechnet */
  readonly stats = { worker: 0, inline: 0, kennzahlen: 0 };
  /** Grenzen der Bahn „kennzahlen“ */
  readonly kennzahlenGrenzen: KennzahlenGrenzen = { timeoutMs: 60_000, maxHigh: 12, maxLow: 8, idleMs: 10 * 60_000 };
  /**
   * Ohne Worker (Datenbank im Speicher, CLASS_WORKER=0) rechnen Kennzahlen NICHT im Haupt-Thread, sondern enden als KennzahlenBusy
   * („kein-worker“). Nur Tests und Entwicklung setzen dies auf true; in Betrieb nie.
   */
  kennzahlenImHauptThread = false;
  /** Pfad der Datenbankdatei (null: im Speicher → kein Worker) */
  readonly dbPath: string | null;

  constructor(readonly deps: ClassComputeDeps) {
    this.dbPath = deps.db.location() ?? null;
    this.normal = new Bahn(this, { name: "normal", heapMb: HEAP_NORMAL_MB, timeoutMs: () => JOB_TIMEOUT_MS, maxLow: () => MAX_LOW_QUEUE, maxHigh: () => Infinity, idleMs: () => null, ablehnenBeiEnde: false });
    this.kennzahlenBahn = new Bahn(this, {
      name: "kennzahlen", heapMb: HEAP_KENNZAHLEN_MB, timeoutMs: () => this.kennzahlenGrenzen.timeoutMs,
      maxLow: () => this.kennzahlenGrenzen.maxLow, maxHigh: () => this.kennzahlenGrenzen.maxHigh, idleMs: () => this.kennzahlenGrenzen.idleMs, ablehnenBeiEnde: true,
    });
    onRoundSaved(deps.db, (userId) => this.afterRound(userId));
  }

  /** @internal Zähler der Bahnen */
  zaehle(bahn: "normal" | "kennzahlen") { if (bahn === "normal") this.stats.worker++; else this.stats.kennzahlen++; }

  get usesWorker(): boolean { return this.deps.useWorker && !!this.dbPath && this.normal.verfuegbar; }
  /** Zustand der Bahn „kennzahlen“ (Tests, Diagnose) */
  get kennzahlenZustand() { return { laeuft: this.kennzahlenBahn.laeuft, wartend: this.kennzahlenBahn.wartend, verfuegbar: this.kennzahlenBahn.verfuegbar }; }
  /** Zeitpunkt, bis zu dem die normale Bahn ausgefallen ist (Tests: bleibt bei Ausfall der Kennzahlen-Bahn unberührt) */
  get normalDownUntil(): number { return this.normal.downUntil; }

  // --- Aufträge ----------------------------------------------------------

  /** JSON-Text zu einem Auftrag: im Worker, sonst im Haupt-Thread */
  run(job: NormalerJob, options: { low?: boolean } = {}): Promise<string> {
    this.noteRead(job, options.low);
    if (!this.usesWorker) { this.stats.inline++; return Promise.resolve(this.runInline(job)); }
    return this.normal.anstellen(job, !!options.low).catch((error) => {
      // Worker weg oder abgestürzt: dieser Auftrag wird im Haupt-Thread gerechnet (außer verworfene Vorberechnung)
      if (options.low) throw error instanceof BahnAusfall && error.grund === "warteschlange-voll" ? new Error("Vorberechnung verworfen (Warteschlange voll)") : error;
      console.warn("[worker] Auftrag im Haupt-Thread:", (error as Error).message);
      this.stats.inline++;
      return this.runInline(job);
    });
  }

  /**
   * Kennzahlen-Auftrag in der eigenen Bahn. Nie im Haupt-Thread nachgerechnet, nie still verworfen: Wenn die Bahn nicht annehmen
   * kann (Warteschlange voll, Zeitüberschreitung, Ausfall, kein Worker), wird KennzahlenBusy geworfen (Route: 503, Retry-After).
   * low: Teilaufträge der Schulübersicht, laufen nach den Aufträgen für Klassen- und Kindansichten.
   */
  async runKennzahlen(job: KennzahlenJob, options: { low?: boolean } = {}): Promise<string> {
    if (!this.deps.useWorker || !this.dbPath) {
      if (this.kennzahlenImHauptThread) { this.stats.inline++; return this.runInline(job); }
      throw new KennzahlenBusy("kein-worker", 30);
    }
    const bahn = this.kennzahlenBahn;
    if (bahn.geschlossen) throw new KennzahlenBusy("beendet", 30);
    if (!bahn.verfuegbar) throw new KennzahlenBusy("ausgefallen", bahn.retryAfterSec());
    try {
      return await bahn.anstellen(job, !!options.low);
    } catch (error) {
      if (error instanceof BahnAusfall) {
        throw new KennzahlenBusy(error.grund, error.grund === "warteschlange-voll" ? 5 : error.grund === "beendet" ? 30 : bahn.retryAfterSec(), error.message);
      }
      throw error;
    }
  }

  /**
   * Schulübersicht als Satz von Teilaufträgen je Fach-Klasse (niedrige Priorität, höchstens `parallel` gleichzeitig offen, damit
   * 30 bis 60 Klassen die Warteschlange nicht füllen). Das erste KennzahlenBusy bricht ab (kein Teilergebnis, 503).
   */
  async runTeile(jobs: readonly KennzahlenKlassenJob[], options: { parallel?: number } = {}): Promise<{ classId: string; text: string }[]> {
    const texte: string[] = new Array(jobs.length);
    let naechster = 0;
    let fehler: unknown = null;
    const parallel = Math.max(1, Math.min(options.parallel ?? MAX_OFFENE_TEILE, jobs.length));
    await Promise.all(Array.from({ length: parallel }, async () => {
      while (fehler === null) {
        const i = naechster++;
        if (i >= jobs.length) return;
        try { texte[i] = await this.runKennzahlen(jobs[i], { low: true }); } catch (error) { fehler ??= error; return; }
      }
    }));
    if (fehler !== null) throw fehler;
    return jobs.map((job, i) => ({ classId: job.classId, text: texte[i] }));
  }

  /** im Haupt-Thread rechnen (Rückfall und Vergleich in Tests) */
  runInline(job: ClassJob): string {
    const { db, catalog, builtinSheets } = this.deps;
    return runClassJob({
      db, catalog, builtinSheets,
      ctxOf: (classId) => cachedClassCtx(db, catalog, builtinSheets, classId),
      listCtx: (userIds) => listCtx(db, catalog, builtinSheets, userIds),
    }, job);
  }

  private noteRead(job: NormalerJob, low?: boolean) { if (!low) this.interest.set(`${job.classId}|${job.kind}`, Date.now()); }
  private interested(classId: string, kind: ClassJob["kind"]) { return Date.now() - (this.interest.get(`${classId}|${kind}`) ?? 0) <= INTEREST_MS; }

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
    this.normal.close();
    this.kennzahlenBahn.close();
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
