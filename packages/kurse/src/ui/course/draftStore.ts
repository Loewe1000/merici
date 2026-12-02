// Entwürfe eines Levels: lokale Kopie (localStorage) + Abgleich mit dem Server. Reine Logik ohne React, damit sie ohne
// Browser getestet werden kann (server/tests/course-draft.test.ts).
import type { Program, Task } from "../../course/engine";
import type { BlockWorkspace } from "../../course/blockProgram";
import { toCode, type TextLanguage } from "../../course/code";

export type Mode = "blocks" | TextLanguage;
export const editorModes = (task: Pick<Task, "languages">): Mode[] => task.languages ?? ["blocks", "python", "javascript"];

export interface LocalDraft {
  version: number;
  language: Mode;
  source: string;
  program?: Program | null;
  workspace?: BlockWorkspace;
  /** zuletzt bearbeiteter Text je Sprache (damit ein Wechsel Python ⇄ JavaScript nichts verliert) */
  texts: Partial<Record<TextLanguage, string>>;
  blockProgram?: Program;
  hintLevel: number;
  updatedAt?: string;
  /** nicht vom Server bestätigt */
  unsynced?: boolean;
}

/** Entwurf, wie ihn `GET /api/course/draft/:id` liefert. */
export interface ServerDraft {
  taskId: string;
  version: number;
  language: Mode;
  source: string;
  program: Program | null;
  workspace: BlockWorkspace | null;
  editorCache: { texts?: Partial<Record<TextLanguage, string>>; workspace?: BlockWorkspace; blockProgram?: Program } | null;
  worldSeed: number | null;
  updatedAt: string;
}

const MODES: readonly string[] = ["blocks", "python", "javascript", "sql", "automaton"];
const storeKey = (userId: string) => `nutrotto:course:${userId}:drafts`; // Speicher-Schlüssel: alter Name aus Kompatibilität

type Store = Pick<Storage, "getItem" | "setItem">;

function readAll(storage: Store | undefined, userId: string): Record<string, LocalDraft> {
  try {
    const parsed = JSON.parse(storage?.getItem(storeKey(userId)) ?? "{}") as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, LocalDraft>) : {};
  } catch {
    return {};
  }
}

export function readLocalDraft(storage: Store | undefined, userId: string, taskId: string, version: number): LocalDraft | null {
  const candidate = readAll(storage, userId)[taskId];
  if (!candidate || candidate.version !== version || !MODES.includes(candidate.language) || typeof candidate.source !== "string") return null;
  return { ...candidate, texts: candidate.texts && typeof candidate.texts === "object" ? candidate.texts : {}, hintLevel: Number.isInteger(candidate.hintLevel) ? candidate.hintLevel : 0 };
}

/** Lokale Kopie speichern; false, wenn der Speicher voll oder gesperrt ist (der Server-Weg läuft trotzdem). */
export function writeLocalDraft(storage: Store | undefined, userId: string, taskId: string, draft: LocalDraft): boolean {
  try {
    const all = readAll(storage, userId);
    all[taskId] = draft;
    storage?.setItem(storeKey(userId), JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}

export function fromServerDraft(server: ServerDraft): LocalDraft {
  const cache = server.editorCache;
  const texts = { ...(cache?.texts ?? {}), ...(server.language !== "blocks" ? { [server.language]: server.source } : {}) } as Partial<Record<TextLanguage, string>>;
  return {
    version: server.version,
    language: server.language,
    source: server.source,
    program: server.program,
    workspace: server.workspace ?? cache?.workspace,
    texts,
    blockProgram: cache?.blockProgram ?? (server.language === "blocks" ? (server.program ?? undefined) : undefined),
    hintLevel: 0,
    updatedAt: server.updatedAt,
    unsynced: false,
  };
}

/** Welcher Stand gilt beim Öffnen: ein lokaler, noch nicht gesendeter oder jüngerer Stand gewinnt, sonst der Server. */
export function pickDraft(server: LocalDraft | null, local: LocalDraft | null): LocalDraft | null {
  if (!local) return server;
  if (!server) return local;
  const serverTime = server.updatedAt ? Date.parse(server.updatedAt) : 0;
  const localTime = local.updatedAt ? Date.parse(local.updatedAt) : 0;
  return local.unsynced === true || localTime > serverTime ? { ...local, unsynced: local.unsynced ?? true } : { ...server, hintLevel: Math.max(server.hintLevel, local.hintLevel) };
}

/** Ein Entwurf in einer Sprache, die das Level nicht anbietet, öffnet in der ersten Sprache des Levels. */
export function fitLanguage(task: Pick<Task, "languages" | "starter">, draft: LocalDraft): LocalDraft {
  const modes = editorModes(task);
  if (modes.includes(draft.language)) return draft;
  const language = modes[0];
  return { ...draft, language, source: language === "blocks" ? "" : toCode(draft.program ?? task.starter, language as TextLanguage) };
}

/** Rumpf für `PUT /api/course/draft/:id`. */
export function draftPayload(draft: LocalDraft, seed: number | null) {
  const blocks = draft.language === "blocks";
  return {
    version: draft.version,
    language: draft.language,
    source: blocks ? "" : draft.source,
    ...(blocks ? { workspace: draft.workspace, program: draft.workspace === undefined ? (draft.program ?? []) : undefined } : {}),
    editorCache: { texts: draft.texts, workspace: blocks ? undefined : draft.workspace, blockProgram: blocks ? undefined : draft.blockProgram },
    ...(seed !== null ? { worldSeed: seed } : {}),
  };
}

// ---------------------------------------------------------------- Speichern mit Wiederholung

export type SaveStatus = "" | "Ungespeicherte Änderungen" | "Wird gespeichert …" | "Gespeichert" | "Wartet auf Verbindung" | string;

export interface SaverOptions {
  send: (draft: LocalDraft) => Promise<void>;
  onStatus: (status: SaveStatus) => void;
  /** Soll ein Fehler später noch einmal versucht werden (Netz, 5xx, 429)? */
  retryable: (error: unknown) => boolean;
  message: (error: unknown) => string;
  online?: () => boolean;
  /** Zeitgeber (für Tests austauschbar); liefert eine Abbruchfunktion */
  timer?: (callback: () => void, ms: number) => () => void;
  debounceMs?: number;
}

export const RETRY_DELAYS = [2000, 4000, 8000, 16000, 30000] as const;

/**
 * Sendet immer nur den jüngsten Stand: neue Änderungen ersetzen wartende; ein Sendevorgang läuft nie doppelt.
 * Bei Netzfehlern folgt ein neuer Versuch mit wachsendem Abstand, bis es klappt.
 */
export class DraftSaver {
  private latest: LocalDraft | null = null;
  private sending = false;
  private cancelTimer: (() => void) | null = null;
  private failures = 0;
  private disposed = false;
  private waiters: (() => void)[] = [];
  constructor(private options: SaverOptions) {}

  private timer(callback: () => void, ms: number) {
    if (this.options.timer) return this.options.timer(callback, ms);
    const id = setTimeout(callback, ms);
    return () => clearTimeout(id);
  }
  private online() {
    return this.options.online ? this.options.online() : true;
  }

  /** Stand zum Speichern vormerken (nach kurzer Ruhe senden). */
  schedule(draft: LocalDraft) {
    if (this.disposed) return;
    this.latest = draft;
    this.cancelTimer?.();
    this.cancelTimer = this.timer(() => void this.drain(), this.options.debounceMs ?? 700);
  }
  /** Sofort senden (z. B. vor dem Abgeben oder beim Verlassen). */
  async flush(draft?: LocalDraft): Promise<boolean> {
    if (draft) this.latest = draft;
    this.cancelTimer?.();
    this.cancelTimer = null;
    this.failures = 0;
    await this.drain();
    return this.latest === null;
  }
  /** Der Browser ist wieder online (oder das Fenster hat den Fokus): sofort erneut versuchen. */
  resume() {
    if (this.latest && !this.sending) {
      this.cancelTimer?.();
      this.cancelTimer = null;
      void this.drain();
    }
  }
  get pending(): number {
    return this.latest ? 1 : 0;
  }
  dispose() {
    this.disposed = true;
    this.cancelTimer?.();
    this.cancelTimer = null;
  }

  private async drain() {
    if (this.disposed || this.sending || !this.latest) return;
    if (!this.online()) {
      this.options.onStatus("Wartet auf Verbindung");
      return;
    }
    this.sending = true;
    const draft = this.latest;
    this.options.onStatus("Wird gespeichert …");
    try {
      await this.options.send(draft);
      this.failures = 0;
      // Zwischendurch geänderter Stand: noch einmal; sonst fertig.
      if (this.latest === draft) {
        this.latest = null;
        this.options.onStatus("Gespeichert");
      }
    } catch (error) {
      if (this.options.retryable(error)) {
        this.options.onStatus("Wartet auf Verbindung");
        const delay = RETRY_DELAYS[Math.min(this.failures, RETRY_DELAYS.length - 1)];
        this.failures++;
        this.cancelTimer?.();
        this.cancelTimer = this.timer(() => void this.drain(), delay);
      } else {
        this.options.onStatus(`Nicht gespeichert: ${this.options.message(error)}`);
        // abgelehnt (z. B. Level gesperrt): der Stand bleibt lokal, kein Dauerfeuer
        if (this.latest === draft) this.latest = null;
      }
    } finally {
      this.sending = false;
      for (const waiter of this.waiters.splice(0)) waiter();
    }
    if (this.latest && this.latest !== draft && !this.disposed) await this.drain();
  }
}

// ---------------------------------------------------------------- Abgaben, die auf Netz warten

export interface PendingSubmit { key: string; taskId: string; body: Record<string, unknown>; at: string }
const pendingKey = (userId: string) => `nutrotto:course:${userId}:pending`; // Speicher-Schlüssel: alter Name aus Kompatibilität

export function readPending(storage: Store | undefined, userId: string): PendingSubmit[] {
  try {
    const list = JSON.parse(storage?.getItem(pendingKey(userId)) ?? "[]") as unknown;
    return Array.isArray(list) ? (list as PendingSubmit[]).filter((item) => item && typeof item.key === "string" && typeof item.taskId === "string") : [];
  } catch {
    return [];
  }
}
/** Ergebnis für später merken (höchstens eines je Level); false, wenn der Speicher voll ist. */
export function rememberPending(storage: Store | undefined, userId: string, item: PendingSubmit): boolean {
  try {
    const list = readPending(storage, userId).filter((entry) => entry.taskId !== item.taskId);
    storage?.setItem(pendingKey(userId), JSON.stringify([...list, item]));
    return true;
  } catch {
    return false;
  }
}
export function forgetPending(storage: Store | undefined, userId: string, key: string) {
  try {
    storage?.setItem(pendingKey(userId), JSON.stringify(readPending(storage, userId).filter((entry) => entry.key !== key)));
  } catch {
    /* nichts zu tun */
  }
}

/** Schlüssel für eine Abgabe (der Server speichert dieselbe Abgabe nur einmal). */
export function newSubmissionKey(random: () => string = () => globalThis.crypto.randomUUID()): string {
  return random().replace(/[^A-Za-z0-9_-]/g, "").slice(0, 60).padEnd(8, "0");
}
