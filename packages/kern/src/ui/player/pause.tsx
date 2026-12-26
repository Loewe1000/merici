// Runde pausieren und später an derselben Stelle weitermachen (Kinder, angemeldet).
//
// Nach jeder Prüfung, jedem Schritt und jeder neuen Aufgabe sichert der Player den ganzen Zustand auf dem Server
// (PUT /api/paused, nur vorwärts); Eingaben der laufenden Aufgabe zwischendurch und beim Verlassen der Seite als kleiner
// Entwurf. Beim Öffnen derselben Quelle geht es an genau der Stelle weiter: dieselbe Aufgabe (als JSON gesichert, nie neu
// gewürfelt), verbrauchte Versuche, gezeigter Lösungsweg, Stufe/Vorschläge, Punkte. Lehrkräfte (Ausprobieren) und
// öffentliche Seiten pausieren nicht.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ChevronRight, Info, Pause } from "lucide-react";
import type { Level } from "@app/src/content";
import type { TaskLog, User } from "@app/src/shared/api-types";
import { apiRequest, ApiError, bumpSessionEpoch, currentRequestUser, currentSessionEpoch, userHeaders } from "@app/src/api";
import { ConfirmDialog, Loading } from "../common";
import type { PlayerSnapshot } from "@app/src/ui/player.app";
import type { PausePos } from "./types";
import { profil } from "../../shared/profil";

/** Endung der Pause-Quelle eines gemischten Plan-Eintrags */
export const MIX_SUFFIX = "~mix";

/** Quelle einer Runde – höchstens eine pausierte Runde je Kind und Quelle */
export function pauseSource(options: { assignmentId?: string | null; sheetId?: string | null; entryKey?: string | null; blockId?: string | null; worksheetId?: string | null; mix?: boolean }): string | null {
  if (options.assignmentId) return "hw:" + options.assignmentId;
  if (options.worksheetId) return "series:" + options.worksheetId + (options.sheetId ? ":" + options.sheetId : "");
  // gemischter Eintrag: eigener Schlüssel, damit eine auf eine Übung geschrumpfte Mischrunde nicht die Pause des Einzeleintrags erbt
  if (options.sheetId) return options.entryKey || options.blockId ? `plan:${options.sheetId}:${options.entryKey ?? options.blockId}${options.mix ? MIX_SUFFIX : ""}` : null;
  return options.blockId ? "block:" + options.blockId : null;
}

/** Gesicherter Zustand einer Runde (Server speichert ihn als JSON) */
export interface RoundState<S> {
  v: 1;
  kind: "block" | "mix" | "series";
  session: S;
  player: PlayerSnapshot;
  /** Protokolle der fertigen Aufgaben (für das Speichern am Ende) */
  logs: TaskLog[];
  autoHint?: boolean;
  startLevel?: Level;
}

export interface PausedSummary {
  source: string;
  href: string;
  title: string;
  /** Aufgabe, bei der es weitergeht (1-basiert) */
  at: number;
  done: number;
  count: number;
  createdAt: string;
  updatedAt: string;
  /** verfällt dann (null = Hausaufgabe: bleibt, solange es sie gibt) */
  expiresAt: string | null;
  /** Aufgaben haben sich seitdem geändert (Übung zurückgezogen): nicht fortsetzbar – keine Karte, beim Öffnen neu */
  changed?: boolean;
  /** gesichert nach der Prüfung einer Aufgabe: beim Weitermachen steht erst deren Ergebnis da, `at` ist die darauf folgende */
  afterResult?: boolean;
  /** Runde „bis ich sicher bin“: `count` ist die Obergrenze (bei fertiger Runde = done) */
  open?: boolean;
}

/** noch so viele Tage bis zum Verfall, wenn es bald so weit ist (≤ 3), sonst null */
export function expiresInDays(paused: Pick<PausedSummary, "expiresAt">): number | null {
  if (!paused.expiresAt) return null;
  const days = Math.ceil((Date.parse(paused.expiresAt) - Date.now()) / 86_400_000);
  return days <= 3 ? Math.max(0, days) : null;
}

/** „2 fertige Aufgaben werden nicht gespeichert.“ */
export const lossText = (done: number) =>
  done === 0 ? "Du fängst dann neu an." : `${done} ${done === 1 ? "fertige Aufgabe wird" : "fertige Aufgaben werden"} nicht gespeichert.`;

export interface PausedRound<S> extends PausedSummary {
  pos: PausePos;
  state: RoundState<S>;
  /** Eingaben der laufenden Aufgabe (nur, wenn sie zur gesicherten Stelle gehören) */
  draft: unknown;
}

// ---------------------------------------------------------------------------
// „Diese Runde läuft gerade“ (Tab neu geladen, von Safari entladen): direkt weiter – sonst erst fragen

/** Marker gehören einer Person (gemeinsamer Schul-PC: ein abgelaufenes Konto soll nicht wegen der Runde eines anderen Kindes warnen) */
export const resumeMarkerPrefix = (userId: string | null) => `${profil.storage.dot}.pause.` + (userId ?? "") + "|";
const markerKey = (source: string) => resumeMarkerPrefix(currentRequestUser()) + source;

export function markResume(source: string) {
  try { sessionStorage.setItem(markerKey(source), "1"); } catch { /* ohne Speicher: dann wird gefragt */ }
}

function clearResume(source: string) {
  try { sessionStorage.removeItem(markerKey(source)); } catch { /* ohne Speicher */ }
}

function hasResume(source: string): boolean {
  try { return sessionStorage.getItem(markerKey(source)) === "1"; } catch { return false; }
}

// ---------------------------------------------------------------------------
// Sichern: eine Anfrage nach der anderen (nie überholt ein älterer Stand einen neueren), neuester Stand gewinnt

interface SavePayload { source: string; href: string; title: string; count: number; done: number; pos: PausePos; state: RoundState<unknown> }

const KEEPALIVE_MAX = 60_000;
/** Obergrenze des Servers für den Zustand (server/paused.ts MAX_STATE, etwas Luft) */
const MAX_STATE = 110 * 1024;

function send(method: "PUT" | "DELETE", path: string, body?: unknown, keepalive = false, signal?: AbortSignal, user: string | null = currentRequestUser()): Promise<Response> {
  return fetch(path, {
    method,
    signal,
    credentials: "same-origin",
    keepalive,
    headers: body === undefined ? { Accept: "application/json", ...userHeaders(user) } : { Accept: "application/json", "Content-Type": "application/json", ...userHeaders(user) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export class Pauser {
  private pending: SavePayload | null = null;
  private running: Promise<void> | null = null;
  /** Server ist weiter (anderes Gerät/Tab) – diese Runde nicht mehr sichern, der Player sperrt */
  private stale = false;
  /** Runde fertig (Ergebnis wird gespeichert): nichts mehr sichern */
  private closed = false;
  /** „Verwerfen“/„Neu anfangen“ läuft: alten Stand nicht wieder einreihen */
  private discarding = false;
  /** steigt bei jedem Verwerfen: eine Sendung, die davor begann, reiht ihren alten Stand nicht wieder ein */
  private generation = 0;
  /** gerade laufende Sicherung (PUT) – „Verwerfen“ bricht sie ab */
  private inFlight: AbortController | null = null;
  /** Sitzung, in der der Stand entstand: wechselt sie (Abmelden, anderes Kind), wird nichts mehr gesendet */
  private epoch = currentSessionEpoch();
  /** Person, für die gesichert wird: geht als X-MM-User mit, damit nichts im Konto eines anderen Kindes landet */
  private user = currentRequestUser();
  private send(method: "PUT" | "DELETE", path: string, body?: unknown, keepalive = false, signal?: AbortSignal) {
    return send(method, path, body, keepalive, signal, this.user);
  }
  private staleListeners = new Set<() => void>();
  /** weckt die Wartezeit zwischen zwei Sende-Versuchen auf (neues save(), „online“, Verwerfen) */
  private wake: (() => void) | null = null;

  constructor(readonly source: string) {}

  /** Zustand sichern (ersetzt einen noch nicht gesendeten älteren) */
  save(payload: Omit<SavePayload, "source">) {
    if (this.stale || this.closed) return;
    if (this.epoch !== currentSessionEpoch()) { this.closed = true; this.pending = null; return; }
    // sehr großer Zustand (viele Protokolle): ohne Protokolle sichern – die Runde bleibt fortsetzbar
    const full = { ...payload, source: this.source };
    this.pending = JSON.stringify(full).length > MAX_STATE ? { ...full, state: { ...full.state, logs: [] } } : full;
    markResume(this.source);
    this.setSynced(false);
    this.wake?.();
    if (!this.running) this.running = this.pump().finally(() => { this.running = null; });
  }

  /** Server hat den neuesten Stand bestätigt (false: noch offen oder Sichern gescheitert) */
  private synced = true;
  private syncListeners = new Set<() => void>();

  private setSynced(value: boolean) {
    if (this.synced === value) return;
    this.synced = value;
    for (const listener of [...this.syncListeners]) listener();
  }

  /** Ist alles gesichert? (Für „Gespeichert“ im Pause-Dialog – nie versprechen, was nicht bestätigt ist.) */
  isSaved(): boolean { return this.synced; }

  /** Änderungen von isSaved() abonnieren */
  onSyncChange(listener: () => void): () => void {
    this.syncListeners.add(listener);
    return () => { this.syncListeners.delete(listener); };
  }

  private async pump() {
    let failures = 0;
    /** Wiederholungen ohne Erfolg (offline, 401, 5xx): nach etwa 9 Minuten (20 Versuche, Wartezeit bis 30 s) aufhören – das nächste save() startet neu */
    let attempts = 0;
    while (this.pending) {
      if (this.epoch !== currentSessionEpoch()) { this.pending = null; this.closed = true; return; }
      const payload = this.pending;
      this.pending = null;
      this.setSynced(false);
      let retry = false;
      try {
        // abbrechbar: „Verwerfen“ soll eine noch laufende Sicherung nicht hinterher wieder anlegen lassen
        const inFlight = new AbortController();
        this.inFlight = inFlight;
        const response = await this.send("PUT", "/api/paused", payload, false, inFlight.signal).finally(() => { if (this.inFlight === inFlight) this.inFlight = null; });
        if (response.status === 409) {
          this.pending = null;
          if (!this.closed) { this.stale = true; for (const listener of [...this.staleListeners]) listener(); }
          return;
        }
        if (response.ok) { failures = 0; attempts = 0; }
        else if (response.status === 401) {
          // abgemeldet: nicht wiederholen (das nächste Cookie gehört evtl. einem anderen Kind); der Stand bleibt nicht gesichert
          bumpSessionEpoch();
          this.pending = null;
          return;
        } else {
          // 5xx: wiederholen; andere 4xx nur wenige Male (sonst endlos)
          failures += 1;
          retry = response.status >= 500 || failures < 3;
          if (!retry) return;
        }
      } catch {
        retry = true; // keine Verbindung
      }
      // später mit dem dann neuesten Stand nochmal
      if (retry && !this.pending) {
        if (++attempts > 20 || this.discarding || this.closed) return;
        const generation = this.generation;
        // Wartezeit wächst (4 s, 8 s … höchstens 30 s), damit ein ausgefallener Server nicht dauernd Anfragen bekommt;
        // ein neues save() oder „wieder online“ weckt sie sofort auf (der Timer wird abgebrochen)
        const ms = Math.min(30000, 4000 * 2 ** Math.min(attempts - 1, 3));
        await new Promise<void>((resolve) => {
          const done = () => { window.clearTimeout(timer); window.removeEventListener("online", online); this.wake = null; resolve(); };
          const online = () => { attempts = 0; done(); };
          const timer = window.setTimeout(done, ms);
          window.addEventListener("online", online);
          this.wake = done;
        });
        if (generation !== this.generation) return;
        if (!this.pending && !this.closed && !this.discarding) this.pending = payload;
      }
    }
    if (!this.closed) this.setSynced(true);
  }

  /** Eingaben der laufenden Aufgabe; leaving = Seite wird verlassen/versteckt (sofort, mit keepalive) */
  draft(inputs: unknown, pos: PausePos, leaving = false) {
    if (this.stale || this.closed) return;
    const body = { source: this.source, pos, inputs };
    if (leaving) {
      // keepalive-Sendungen teilen sich ein Kontingent von 64 KB: der noch nicht gesendete Stand zuerst (wenn er hineinpasst),
      // die Eingaben nur, wenn danach noch Platz ist (sonst gehen sie verloren, der Stand aber nicht)
      let room = KEEPALIVE_MAX;
      const pending = this.pending;
      if (pending) {
        const text = JSON.stringify(pending);
        if (text.length < room) { room -= text.length; this.pending = null; void this.send("PUT", "/api/paused", pending, true).catch(() => { /* beim nächsten Sichern */ }); }
      }
      if (JSON.stringify(body).length < room) void this.send("PUT", "/api/paused/draft", body, true).catch(() => { /* dann ohne Eingaben */ });
      return;
    }
    const go = () => this.send("PUT", "/api/paused/draft", body).then(() => undefined, () => { /* nächstes Mal */ });
    this.entwurf = this.running ? this.running.then(go) : go();
  }
  /** zuletzt gesendete Eingaben (gehen erst nach dem Stand hinaus) */
  private entwurf: Promise<void> | null = null;

  /** warten, bis Stand und Eingaben beim Server sind (höchstens `ms`): Nach dem Abmelden nähme er sie nicht mehr an */
  async gesendet(ms = 2500) {
    await Promise.race([Promise.all([this.running, this.entwurf]), new Promise((resolve) => window.setTimeout(resolve, ms))]);
  }

  /** warten, bis alles gesendet ist (höchstens `ms`) */
  async flush(ms = 2500) {
    const running = this.running;
    if (!running) return;
    await Promise.race([running, new Promise((resolve) => window.setTimeout(resolve, ms))]);
  }

  /** „Später weitermachen“: noch sichern, dann darf die Seite gehen; beim nächsten Öffnen wird gefragt */
  async pause() {
    await this.flush();
    clearResume(this.source);
  }

  /** verwerfen bzw. Runde fertig: pausierte Runde löschen (nach allem, was noch gesendet wird) */
  async discard() {
    this.discarding = true;
    this.generation += 1;
    this.inFlight?.abort();
    this.pending = null;
    this.wake?.();
    clearResume(this.source);
    try {
      // laufende Sendung abwarten, aber nie unbegrenzt (ohne Netz hinge sonst „Verwerfen“)
      await this.flush();
      this.stale = false;
      // mit Zeitlimit: bei hängendem Netz (WLAN ohne Internet) kommt das Kind trotzdem weiter
      const timeout = typeof AbortSignal !== "undefined" && "timeout" in AbortSignal ? AbortSignal.timeout(4000) : undefined;
      try { await this.send("DELETE", "/api/paused?source=" + encodeURIComponent(this.source), undefined, false, timeout); } catch { /* verfällt sonst nach 14 Tagen */ }
    } finally {
      this.discarding = false;
    }
  }

  /** eine Runde derselben Quelle beginnt bzw. wird fortgesetzt: wieder sichern */
  reset() {
    this.stale = false;
    this.closed = false;
  }

  /** Runde fertig: nichts mehr sichern. Die pausierte Runde schließt der Server beim Speichern des Ergebnisses ab
   *  (nur, wenn dieses Fenster nicht zurückliegt – sonst bleibt die neuere Pause stehen). */
  finished() {
    this.closed = true;
    this.pending = null;
    clearResume(this.source);
  }

  /** Meldung „anderes Fenster ist weiter“ abonnieren */
  onStale(listener: () => void): () => void {
    this.staleListeners.add(listener);
    if (this.stale) listener();
    return () => { this.staleListeners.delete(listener); };
  }
}

// ---------------------------------------------------------------------------
// Beim Öffnen: gibt es eine pausierte Runde? Dann weiter (bzw. fragen), sonst neu.

type Gate<S> =
  | { status: "loading" }
  | { status: "none" }
  | { status: "offline" }
  | { status: "changed" }
  | { status: "ask"; paused: PausedRound<S> }
  | { status: "resume"; paused: PausedRound<S> };

/** Stelle eines Plan-Eintrags („0-2“) aus der Adresse – bleibt stabil, auch wenn sich die Übungen des Eintrags ändern */
const planSlot = (href: string): string | null => /\/e\/(\d+-\d+)\//.exec(href)?.[1] ?? null;
const planPrefix = (source: string): string => source.slice(0, source.lastIndexOf(":") + 1);

async function loadPaused<S>(source: string): Promise<PausedRound<S> | "stale" | null> {
  // Erst die Liste (antwortet immer mit 200): gibt es keine pausierte Runde, entfällt die Einzelabfrage mit ihrer 404-Antwort
  // (die der Browser als Fehler in die Konsole schreibt)
  try {
    const list = await apiRequest<PausedSummary[]>("GET", "/api/paused");
    if (!list.some((item) => item.source === source)) {
      // Plan-Eintrag, dessen Übungen sich geändert haben (Rückzug in einer Mischrunde): der Schlüssel ist ein anderer, die alte
      // Pause derselben Stelle ist nicht mehr fortsetzbar – verwerfen, das Kind erfährt es
      const slot = source.startsWith("plan:") ? planSlot(window.location.hash) : null;
      const old = slot ? list.find((item) => item.changed && item.source !== source && item.source.startsWith("plan:") && planPrefix(item.source) === planPrefix(source) && planSlot(item.href) === slot) : undefined;
      if (old) {
        await send("DELETE", "/api/paused?source=" + encodeURIComponent(old.source)).catch(() => { /* Server räumt beim Sichern auf */ });
        return "stale";
      }
      return null;
    }
  } catch { /* dann direkt nachfragen */ }
  try {
    return await apiRequest<PausedRound<S>>("GET", "/api/paused/one?source=" + encodeURIComponent(source));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/**
 * Tor vor einer Runde: prüft, ob es für die Quelle eine pausierte Runde gibt. Läuft sie gerade (Tab neu geladen) oder
 * kommt das Kind über „Weiter bei …“, geht es direkt weiter; sonst die Wahl „Weiter bei Aufgabe 4 von 6“ oder „Neu
 * anfangen“ (mit Rückfrage). children bekommt die pausierte Runde (oder null) und den Pauser (null = nicht pausierbar).
 */
export function PauseGate<S>({ user, source, kind, title, place, backHref, valid, levelNote, children }: {
  user: User | null;
  source: string | null;
  kind: RoundState<S>["kind"];
  title: string;
  place?: string;
  backHref: string;
  /** passt der gesicherte Zustand noch (z. B. Serie inzwischen geändert)? */
  valid?: (state: RoundState<S>) => boolean;
  /** Hinweis in der Wahl „Weiter / Neu anfangen“, wenn der Link eine andere Stufe wollte als die angefangene Runde (null = kein Hinweis) */
  levelNote?: (paused: PausedRound<S>) => string | null;
  children: (paused: PausedRound<S> | null, pauser: Pauser | null) => ReactNode;
}) {
  const active = !!user && user.role === "student" && !!source;
  const pauser = useMemo(() => (active ? new Pauser(source!) : null), [active, source]);
  const [gate, setGate] = useState<Gate<S>>(() => (active ? { status: "loading" } : { status: "none" }));
  // Seite wird verlassen, ohne „Später weitermachen“ (Zurück, Link): Marker „läuft gerade“ aufräumen. Ein Neuladen des Tabs
  // führt keinen Aufräum-Code aus – der Marker bleibt dann stehen und die Runde geht direkt weiter. Erst nach einem Tick,
  // damit ein sofortiges Wiedereinhängen (Entwicklungsmodus, neuer Schlüssel) den Marker nicht verliert.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    const key = source;
    return () => {
      mounted.current = false;
      if (key) window.setTimeout(() => { if (!mounted.current) clearResume(key); }, 0);
    };
  }, [source]);
  /** zählt die erneuten Versuche, wenn die Abfrage ohne Verbindung scheiterte */
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let retry = 0;
    loadPaused<S>(source!)
      .then((paused) => {
        if (cancelled) return;
        if (paused === "stale") { setGate({ status: "changed" }); return; }
        const ok = paused && !paused.changed && paused.state && paused.state.v === 1 && paused.state.kind === kind && !!paused.state.player && (!valid || valid(paused.state));
        if (!paused) { setGate({ status: "none" }); return; }
        // Aufgaben haben sich geändert (z. B. eine Übung wurde zurückgezogen): die alte Runde passt nicht mehr – das Kind erfährt es
        if (!ok) { void pauser?.discard(); setGate({ status: "changed" }); return; }
        setGate({ status: hasResume(source!) ? "resume" : "ask", paused });
      })
      // keine Verbindung: nicht als „keine Pause“ behandeln (sonst später 409 „anderes Fenster“), sondern kurz warten und neu fragen
      .catch(() => { if (!cancelled) { setGate({ status: "offline" }); retry = window.setTimeout(() => setAttempt((value) => value + 1), 3000); } });
    return () => { cancelled = true; window.clearTimeout(retry); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, source, attempt]);

  if (!active) return <>{children(null, null)}</>;
  if (gate.status === "loading") return <div className="center-screen"><Loading /></div>;
  if (gate.status === "offline") {
    return (
      <div className="center-screen paused-offline" role="status">
        <Loading />
        <p className="muted">Verbindung prüfen …</p>
        <a className="back-link" href={backHref}><ArrowLeft size={22} aria-hidden="true" /> Zurück</a>
      </div>
    );
  }
  if (gate.status === "changed") {
    return (
      <main className="page narrow level-start paused-ask">
        <a className="back-link" href={backHref}><ArrowLeft size={22} aria-hidden="true" /> Zurück</a>
        {place && <p className="assignment-place">{place}</p>}
        <h1 className="block-title">{title}</h1>
        <p className="paused-line" role="status"><Info size={18} aria-hidden="true" /> Die Aufgaben haben sich geändert, du startest neu.</p>
        <div className="start-row paused-actions">
          <button type="button" className="button primary big practice-button" onClick={() => setGate({ status: "none" })} autoFocus>
            Los geht’s <ChevronRight size={22} aria-hidden="true" />
          </button>
        </div>
      </main>
    );
  }
  if (gate.status === "ask") {
    return (
      <PausedAsk
        paused={gate.paused}
        note={levelNote?.(gate.paused) ?? null}
        title={title}
        place={place}
        backHref={backHref}
        onResume={() => { markResume(source!); setGate({ status: "resume", paused: gate.paused }); }}
        onDiscard={() => { void pauser!.discard(); setGate({ status: "none" }); }}
      />
    );
  }
  return <>{children(gate.status === "resume" ? gate.paused : null, pauser)}</>;
}

/** Wahl beim Öffnen einer Quelle mit pausierter Runde */
function PausedAsk({ paused, note, title, place, backHref, onResume, onDiscard }: {
  paused: PausedSummary; note?: string | null; title: string; place?: string; backHref: string; onResume: () => void; onDiscard: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  // alle Aufgaben fertig, nur das Ergebnis der letzten steht noch aus: kein „Weiter bei Aufgabe 3 von 3“
  const allDone = paused.done >= paused.count;
  // Runde aus einer einzigen Aufgabe (Rätsel): keine Zählung „0 von 1“
  const eine = paused.count === 1 && !paused.open;
  return (
    <main className="page narrow level-start paused-ask">
      <a className="back-link" href={backHref}><ArrowLeft size={22} aria-hidden="true" /> Zurück</a>
      {place && <p className="assignment-place">{place}</p>}
      <h1 className="block-title">{title}</h1>
      <p className="paused-line"><Pause size={18} aria-hidden="true" /> {eine ? (allDone ? "Das hast du schon fertig." : "Du hast schon angefangen.") : allDone ? `Alle ${paused.count} Aufgaben sind fertig.` : paused.open ? `${paused.done} Aufgaben fertig, höchstens ${paused.count}.` : `${paused.done} von ${paused.count} Aufgaben fertig.`}{!eine && !allDone && paused.afterResult ? ` Zuerst siehst du das Ergebnis von Aufgabe ${paused.done}.` : ""}</p>
      {note && <p className="paused-line" role="status"><Info size={18} aria-hidden="true" /> {note}</p>}
      <div className="start-row paused-actions">
        <button type="button" className="button primary big practice-button" onClick={onResume} autoFocus>
          {paused.done === 0 ? "Weiter, wo du aufgehört hast" : allDone ? "Runde fertig, Ergebnis ansehen" : `Weiter mit Aufgabe ${paused.at}`} <ChevronRight size={22} aria-hidden="true" />
        </button>
        <button type="button" className="link-button paused-new" onClick={() => setConfirm(true)}>Neu anfangen</button>
      </div>
      {confirm && (
        <ConfirmDialog
          title="Neu anfangen?"
          text={lossText(paused.done)}
          confirmLabel="Neu anfangen"
          cancelLabel="Weiterspielen"
          safeDefault
          onCancel={() => setConfirm(false)}
          onCancelButton={() => { setConfirm(false); onResume(); }}
          onConfirm={() => { setConfirm(false); onDiscard(); }}
        />
      )}
    </main>
  );
}

// ---------------------------------------------------------------------------
// Karten: „Weiter bei Aufgabe 4 von 6“

/** pausierte Runden des Kindes (Quelle → Stand); leer für Lehrkräfte und ohne Verbindung */
export function usePausedList(user: Pick<User, "role"> | null | undefined): Map<string, PausedSummary> {
  const [list, setList] = useState<PausedSummary[]>([]);
  const student = user?.role === "student";
  useEffect(() => {
    if (!student) return;
    let cancelled = false;
    const load = () => { apiRequest<PausedSummary[]>("GET", "/api/paused").then((items) => { if (!cancelled) setList(items); }).catch(() => { /* ohne „Weiter bei …“ */ }); };
    load();
    const onShow = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", onShow);
    return () => { cancelled = true; document.removeEventListener("visibilitychange", onShow); };
  }, [student]);
  // geänderte Runden (Übung zurückgezogen) bekommen keine Karte „Weiter bei …“ – beim Öffnen beginnt das Kind neu
  return useMemo(() => new Map(list.filter((item) => !item.changed).map((item) => [item.source, item])), [list]);
}

/** Knopf „Weiter bei Aufgabe 4 von 6“ – öffnet die pausierte Runde direkt */
export function ResumeButton({ paused, className = "button secondary lg", short = false }: { paused: PausedSummary; className?: string; short?: boolean }) {
  return (
    <a className={className + " resume-button"} href={paused.href} title={paused.count === 1 && !paused.open ? undefined : paused.open ? `${paused.done} fertig, höchstens ${paused.count}` : `${paused.done} von ${paused.count} fertig`} onClick={() => markResume(paused.source)}>
      {short || (paused.count === 1 && !paused.open)
        ? "Weiter"
        : paused.afterResult
          ? <span className="resume-text">Weiter<span className="resume-sub">{paused.open ? `${paused.done} fertig` : `${paused.done} von ${paused.count} fertig`}</span></span>
          : <span className="resume-nowrap">{paused.open ? `Weiter · Aufgabe ${paused.at}` : `Weiter · ${paused.at} von ${paused.count}`}</span>} <ChevronRight size={20} aria-hidden="true" />
    </a>
  );
}

/** „Neu anfangen“ trotz pausierter Runde: Rückfrage, dann löschen und neu starten (href) */
export function NewRoundLink({ paused, href, label = "Neu anfangen" }: { paused: PausedSummary; href: string; label?: string }) {
  const [confirm, setConfirm] = useState(false);
  const go = async () => {
    setConfirm(false);
    try { await apiRequest("DELETE", "/api/paused?source=" + encodeURIComponent(paused.source)); } catch { /* dann fragt die Runde selbst */ }
    clearResume(paused.source);
    window.location.hash = href.slice(1);
  };
  return (
    <>
      <button type="button" className="link-button paused-new" onClick={() => setConfirm(true)}>{label}</button>
      {confirm && (
        <ConfirmDialog
          title="Neu anfangen?"
          text={lossText(paused.done)}
          confirmLabel="Neu anfangen"
          cancelLabel="Weiterspielen"
          safeDefault
          onCancel={() => setConfirm(false)}
          onCancelButton={() => { setConfirm(false); markResume(paused.source); window.location.hash = paused.href.slice(1); }}
          onConfirm={() => void go()}
        />
      )}
    </>
  );
}

