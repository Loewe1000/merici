// Verfahrenswahl beim schriftlichen Rechnen (src/content/methods.ts): je Rechenart das Verfahren, mit dem das Kind rechnet.
// Muster wie padPrefs.ts: Die Wahl gilt sofort (lokaler Speicher + Store + setMethodPrefs für generateTask), der Server
// (PUT /api/me/prefs, Feld calcMethods) wird im Hintergrund nachgeführt. Schlägt das fehl (offline), bleiben die geänderten
// Rechenarten „unsynchronisiert“ (je Person gemerkt) und gehen beim nächsten Laden an den Server.
// Lehrkräfte: Die Wahl bleibt nur auf diesem Gerät (Vorschau, „Ansicht als …“) und wird nie gesendet. Ohne Anmeldung
// (öffentliche Übungsseiten) gilt nur die lokale Wahl.
import { useSyncExternalStore } from "react";
import { CALC_OPS, cleanMethodPrefs, DEFAULT_METHODS, parseComboKey, setMethodPrefs, type CalcMethod, type CalcMethodPrefs, type CalcOp } from "../content/methods";
import { type Task } from "../content/types";
import type { User as AppUser } from "@app/src/shared/api-types";
import { api } from "@app/src/api";
import { profil } from "@schule/kern/src/shared/profil";

/** Rechenverfahren gibt es nur in Mathe und Physik; die übrigen Fächer haben das Feld nicht */
type User = AppUser & { calcMethods?: CalcMethodPrefs };
const setPrefs = api.setPrefs as (prefs: { calcMethods: Partial<Record<CalcOp, string | null>> }) => Promise<unknown>;

export type { CalcMethod, CalcMethodPrefs, CalcOp };

const KEY = `${profil.storage.dash}-calc-methods`;
/** { user: Kennung, ops: noch nicht gesendete Rechenarten } */
const DIRTY = `${profil.storage.dash}-calc-methods-dirty`;

function read(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } }
function write(key: string, value: string | null) {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* egal */ }
}
function readJson(key: string): unknown { try { const raw = read(key); return raw ? JSON.parse(raw) : null; } catch { return null; } }

let current: CalcMethodPrefs = cleanMethodPrefs(readJson(KEY));
setMethodPrefs(current);
/** wer angemeldet ist: null = niemand (lokal), sonst Kennung und Rolle */
let who: { id: string; student: boolean } | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

function store(next: CalcMethodPrefs) {
  current = next;
  write(KEY, Object.keys(next).length ? JSON.stringify(next) : null);
  setMethodPrefs(next);
  emit();
}

function dirtyOps(userId: string): CalcOp[] {
  const raw = readJson(DIRTY) as { user?: unknown; ops?: unknown } | null;
  if (!raw || raw.user !== userId || !Array.isArray(raw.ops)) return [];
  return CALC_OPS.filter((op) => (raw.ops as unknown[]).includes(op));
}
function setDirty(userId: string, ops: CalcOp[]) {
  write(DIRTY, ops.length ? JSON.stringify({ user: userId, ops }) : null);
}

function push(userId: string, ops: CalcOp[]) {
  if (!ops.length) return;
  const body: Partial<Record<CalcOp, string | null>> = {};
  for (const op of ops) body[op] = current[op] ?? null;
  setPrefs({ calcMethods: body })
    .then(() => {
      if (who?.id !== userId) return;
      // nur, was inzwischen nicht wieder geändert wurde, gilt als gesendet
      setDirty(userId, dirtyOps(userId).filter((op) => !ops.includes(op) || (current[op] ?? null) !== body[op]));
    })
    .catch(() => { /* bleibt unsynchronisiert */ });
}

/** Nach der Anmeldung (oder dem Laden der Seite): Stand des Servers übernehmen, außer lokale Änderungen warten noch aufs Senden. */
export function syncMethodPrefsFromUser(user: User | null) {
  const before = who;
  who = user ? { id: user.id, student: user.role === "student" } : null;
  const changedRole = (before?.student ?? null) !== (who?.student ?? null) || before?.id !== who?.id;
  if (!user || user.role !== "student") { if (changedRole) emit(); return; }
  const pending = dirtyOps(user.id);
  const server = cleanMethodPrefs(user.calcMethods ?? {});
  const next: Record<string, string> = { ...server };
  for (const op of pending) { if (current[op] !== undefined) next[op] = current[op]!; else delete next[op]; }
  const merged = next as CalcMethodPrefs;
  if (JSON.stringify(merged) !== JSON.stringify(current)) store(merged);
  else if (changedRole) emit();
  if (pending.length) push(user.id, pending);
}

/** Verfahren dieser Rechenart setzen (null = zurücksetzen: wieder „noch nicht gefragt“) */
export function setCalcMethod<O extends CalcOp>(op: O, method: CalcMethod<O> | null) {
  if ((current[op] ?? null) === method) return;
  const next = { ...current } as Record<string, string>;
  if (method === null) delete next[op]; else next[op] = method;
  store(next as CalcMethodPrefs);
  if (who?.student) {
    setDirty(who.id, [...new Set([...dirtyOps(who.id), op])]);
    push(who.id, [op]);
  }
}

/** „Weiß ich nicht – nimm das Übliche“: den Standard speichern (zählt als gefragt) */
export const chooseDefaultMethod = (op: CalcOp) => setCalcMethod(op, DEFAULT_METHODS[op]);

export const getMethodPrefs = () => current;

export function useMethodPrefs(): CalcMethodPrefs {
  return useSyncExternalStore(subscribe, () => current, () => current);
}

/** Die erste Frage („Wie rechnest du schriftlich minus?“) stellen? Kinder und ohne Anmeldung ja, Lehrkräfte nie. */
export function useMethodAsk(): boolean {
  return useSyncExternalStore(subscribe, () => !who || who.student, () => false);
}

/** angezeigtes Verfahren dieser Rechenart (ohne Wahl: Standard) */
export const shownMethod = <O extends CalcOp>(prefs: CalcMethodPrefs, op: O): CalcMethod<O> => (prefs[op] ?? DEFAULT_METHODS[op]) as CalcMethod<O>;

/** Rechenarten, deren Verfahren in dieser Aufgabe eine Rolle spielt (aus Task.alt) */
export function methodOpsOf(task: Pick<Task, "alt">): CalcOp[] {
  if (!task.alt) return [];
  const ops = new Set<CalcOp>();
  for (const key of Object.keys(task.alt)) for (const op of Object.keys(parseComboKey(key)) as CalcOp[]) ops.add(op);
  return CALC_OPS.filter((op) => ops.has(op));
}

// ---------------------------------------------------------------------------
// Wortlaut (Kinder): Name kurz („Rechenweg: Entbündeln“) und ein Satz aus Sicht des Kindes

export const OP_WORD: Record<CalcOp, string> = { add: "plus", sub: "minus", mul: "mal", div: "geteilt" };
export const OP_TITLE: Record<CalcOp, string> = { add: "Plus", sub: "Minus", mul: "Mal", div: "Geteilt" };

export const METHOD_INFO: { [O in CalcOp]: Record<CalcMethod<O>, { name: string; text: string }> } = {
  add: {
    unten: { name: "Übertrag unten", text: "Ich schreibe den Übertrag klein unter die Zahlen, direkt über den Strich." },
    oben: { name: "Übertrag oben", text: "Ich schreibe den Übertrag klein über die obere Zahl." },
  },
  sub: {
    ae: { name: "Entbündeln", text: "Ich streiche durch und leihe mir 10." },
    ee: { name: "Ergänzen", text: "Ich ergänze und schreibe eine kleine 1 unten hin." },
  },
  mul: {
    standard: { name: "Untereinander", text: "Ich multipliziere Stelle für Stelle und schreibe die Teilergebnisse untereinander." },
    gitter: { name: "Gittermethode", text: "Ich rechne im Gitter: in jedes Kästchen ein Produkt, dann schräg addieren." },
  },
  div: {
    lang: { name: "Mit Zwischenzeilen", text: "Ich schreibe jedes Produkt und den Rest darunter." },
    kurz: { name: "Kurzform", text: "Ich rechne im Kopf und schreibe nur die Reste auf." },
  },
};

export const methodName = (op: CalcOp, method: string): string => (METHOD_INFO[op] as Record<string, { name: string }>)[method]?.name ?? method;

/** „Ergänzen“ bzw. „Entbündeln, Gittermethode“ zu einer Kennung wie "sub=ee" bzw. "sub=ae,mul=gitter" (Rundenprotokoll) */
export function comboLabel(key: string | undefined): string | null {
  if (!key) return null;
  const combo = parseComboKey(key);
  const parts = CALC_OPS.filter((op) => combo[op] !== undefined).map((op) => methodName(op, combo[op]!));
  return parts.length ? parts.join(", ") : null;
}
