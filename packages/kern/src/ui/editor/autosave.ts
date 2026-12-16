// Automatisches Speichern der Editoren (Aufgabenserie, Trainingsplan): sobald es den ersten Eintrag gibt, wird auf dem
// Server angelegt (die Adresse bekommt die neue ID, ohne Neuladen), danach jede Änderung entprellt nach ~800 ms. Immer nur
// eine Anfrage zugleich; was währenddessen geändert wird, folgt direkt danach. Mitgeschickt wird die Version (updatedAt)
// – hat ein anderes Fenster (oder die App) inzwischen gespeichert, gibt es einen Konflikt statt Überschreiben.
// Zusätzlich liegt jeder noch nicht gespeicherte Stand lokal (localStorage) als Sicherung – beim Öffnen wird er
// angeboten. Leere Entwürfe werden nicht angelegt bzw. beim Verlassen gelöscht.
import { beiSichern, meldeUngespeichert } from "../../leerlauf/leerlauf-kern.mjs";
import { useEffect, useRef, useState } from "react";
import { ApiError, errorMessage } from "@app/src/api";
import { localUserKey } from "@app/src/ui/localData";
import { profil } from "../../shared/profil";
import { EDITOR_OFFEN } from "../entwuerfe";

/** Titel, unter dem ein Entwurf ohne eigenen Titel gespeichert wird (in Listen mit Marke „Entwurf“) */
export const UNTITLED = "Ohne Titel";
export const isUntitled = (title: string) => !title.trim() || title.trim() === UNTITLED;

export type SaveStatus =
  /** noch nichts drin – wird angelegt, sobald es den ersten Eintrag gibt */
  | { kind: "new" }
  | { kind: "saving" }
  | { kind: "saved" }
  | { kind: "error"; message: string }
  /** in einem anderen Fenster (oder der App) geändert */
  | { kind: "conflict" }
  /** gerade nicht speicherbar (z. B. leer, ungültige Adresse) */
  | { kind: "blocked"; message: string };

export interface SavedRef { id: string; version: string }

const DEBOUNCE_MS = 800;
const backupKey = (kind: string, id: string | null) => `${profil.storage.dash}-editor-${localUserKey()}-${kind}-${id ?? "neu"}`;

interface Backup<D> { draft: D; at: number }

function readBackup<D>(kind: string, id: string | null): Backup<D> | null {
  try {
    const raw = localStorage.getItem(backupKey(kind, id));
    return raw ? (JSON.parse(raw) as Backup<D>) : null;
  } catch {
    return null;
  }
}
function writeBackup<D>(kind: string, id: string | null, draft: D) {
  try { localStorage.setItem(backupKey(kind, id), JSON.stringify({ draft, at: Date.now() } satisfies Backup<D>)); } catch { /* voll/gesperrt */ }
}
function dropBackup(kind: string, id: string | null) {
  try { localStorage.removeItem(backupKey(kind, id)); } catch { /* egal */ }
}

/** Offene Editoren: Abmelden wartet kurz auf deren ausstehende Speicherung (flushEditorAutosaves) */
const flushers = new Set<() => Promise<void>>();

/** Alle ausstehenden Autospeicherungen der offenen Editoren jetzt senden und abwarten (Fehler werden verschluckt) */
export async function flushEditorAutosaves(): Promise<void> {
  await Promise.allSettled([...flushers].map((flush) => flush()));
}

// Kurz vor dem Abmelden durch Inaktivität (Paket 19): senden, solange die Anmeldung gilt
if (typeof window !== "undefined") beiSichern(flushEditorAutosaves);

export function useAutoSave<D>({ kind, draft, empty, problem, create, update, remove, onCreated }: {
  kind: "series" | "plan";
  /** aktueller Stand (null = lädt noch) */
  draft: D | null;
  /** keine Einträge: nicht anlegen; ein in dieser Sitzung angelegter bzw. unbenannter Entwurf wird beim Verlassen gelöscht */
  empty: (draft: D) => boolean;
  /** Grund, warum gerade nicht gespeichert werden kann (null = geht) */
  problem: (draft: D) => string | null;
  create: (draft: D) => Promise<SavedRef>;
  update: (id: string, draft: D, version: string) => Promise<SavedRef>;
  remove: (id: string) => Promise<unknown>;
  /** neu angelegt: z. B. Adresse umstellen */
  onCreated: (id: string) => void;
}) {
  const [status, setStatus] = useState<SaveStatus>({ kind: "new" });
  /** derselbe Stand sofort lesbar: Vor dem Abmelden zählt er, bevor React neu gezeichnet hat */
  const jetzt = useRef<SaveStatus["kind"]>("new");
  const zeige = (next: SaveStatus) => { jetzt.current = next.kind; setStatus(next); };
  /** Stand auf dem Server (bzw. beim Laden) – ungleich draft = ungespeichert */
  const base = useRef<D | null>(null);
  const target = useRef<SavedRef | null>(null);
  const latest = useRef<D | null>(draft);
  latest.current = draft;
  const running = useRef<Promise<void> | null>(null);
  const again = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const createdHere = useRef(false);
  const halted = useRef(false);
  const stopped = useRef(false);
  const untitled = useRef(false);
  const fns = useRef({ empty, problem, create, update, remove, onCreated });
  fns.current = { empty, problem, create, update, remove, onCreated };
  const [, setTick] = useState(0);
  /** Editor noch offen? Nach dem Verlassen nur noch speichern – Adresse und Anzeige nicht mehr anfassen */
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const run = (): Promise<void> => {
    if (running.current) { again.current = true; return running.current; }
    const job = (async () => {
      const current = latest.current;
      if (!current || current === base.current || halted.current) return;
      const f = fns.current;
      if (f.empty(current)) {
        zeige(target.current ? { kind: "blocked", message: "Leer, nicht gespeichert" } : { kind: "new" });
        dropBackup(kind, target.current?.id ?? null);
        return;
      }
      const reason = f.problem(current);
      if (reason) { zeige({ kind: "blocked", message: reason }); return; }
      zeige({ kind: "saving" });
      try {
        if (target.current) {
          target.current = await f.update(target.current.id, current, target.current.version);
        } else {
          target.current = await f.create(current);
          createdHere.current = true;
          dropBackup(kind, null);
          if (alive.current) { f.onCreated(target.current.id); setTick((n) => n + 1); }
        }
        base.current = current;
        if (latest.current === current) { zeige({ kind: "saved" }); dropBackup(kind, target.current.id); }
        else again.current = true;
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) { halted.current = true; zeige({ kind: "conflict" }); return; }
        zeige({ kind: "error", message: errorMessage(err) });
      }
    })().finally(() => {
      running.current = null;
      if (again.current) { again.current = false; schedule(0); }
    });
    running.current = job;
    return job;
  };

  const schedule = (ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { void run(); }, ms);
  };

  // Abmelden: ausstehende Änderung nicht verlieren (die lokale Sicherung wird beim Abmelden gelöscht)
  useEffect(() => {
    const flushMe = async () => {
      const current = latest.current;
      if (!current || current === base.current || halted.current) return;
      window.clearTimeout(timer.current);
      if (running.current) await running.current;
      await run();
    };
    flushers.add(flushMe);
    return () => { flushers.delete(flushMe); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Was sich nicht speichern lässt (gesperrt, Konflikt, Fehler), liegt nur als lokale Sicherung hier: vor dem Abmelden nennen
  useEffect(() => meldeUngespeichert(() => {
    const current = latest.current;
    if (!current || current === base.current || stopped.current || fns.current.empty(current)) return null;
    return jetzt.current === "blocked" || jetzt.current === "conflict" || jetzt.current === "error" ? EDITOR_OFFEN : null;
  }), []);

  // jede Änderung: lokal sichern, dann speichern (neu: gleich beim ersten Eintrag, sonst entprellt)
  useEffect(() => {
    if (!draft || draft === base.current || halted.current) return;
    if (!fns.current.empty(draft)) writeBackup(kind, target.current?.id ?? null, draft);
    schedule(target.current ? DEBOUNCE_MS : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  // Verlassen (im Programm): Ausstehendes gleich senden; leeren Entwurf löschen
  useEffect(() => {
    const leaveEmpty = () => {
      const current = latest.current;
      const saved = target.current;
      if (!current || !saved || !fns.current.empty(current)) return false;
      if (!createdHere.current && !untitled.current) return false;
      void fns.current.remove(saved.id).catch(() => undefined);
      dropBackup(kind, saved.id);
      return true;
    };
    const onPageHide = () => { leaveEmpty(); };
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      window.clearTimeout(timer.current);
      if (leaveEmpty()) return;
      if (latest.current && latest.current !== base.current && !halted.current) void run();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dirty = !!draft && draft !== base.current;
  const pending = dirty || status.kind === "saving";
  // Fenster schließen mit Ungespeichertem: nachfragen (die lokale Sicherung bleibt ohnehin)
  useEffect(() => {
    if (!pending || status.kind === "new") return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending, status.kind]);

  return {
    status,
    id: target.current?.id ?? null,
    /** noch nicht auf dem Server */
    dirty,
    /** geladener Stand vom Server (bzw. neu: null) – ab hier wird verglichen */
    load(loaded: D, saved: SavedRef | null, options: { untitled?: boolean } = {}) {
      base.current = loaded;
      target.current = saved;
      untitled.current = !!options.untitled;
      zeige(saved ? { kind: "saved" } : { kind: "new" });
    },
    /** lokale Sicherung, falls es eine gibt (vom letzten Mal nicht gespeichert) */
    backup(): Backup<D> | null { return readBackup<D>(kind, target.current?.id ?? null); },
    dropBackup() { dropBackup(kind, target.current?.id ?? null); },
    /** jetzt speichern (Cmd/Strg+S, vor dem Verteilen); liefert die ID, wenn alles auf dem Server ist */
    async flush(next?: D): Promise<string | null> {
      if (next) latest.current = next;
      window.clearTimeout(timer.current);
      if (running.current) await running.current;
      await run();
      if (running.current) await running.current;
      return target.current && latest.current === base.current ? target.current.id : null;
    },
    /** nach einem Fehler nochmal */
    retry() { halted.current = false; void run(); },
    /** nichts mehr speichern (z. B. gelöscht) */
    stop() { halted.current = stopped.current = true; window.clearTimeout(timer.current); },
  };
}
