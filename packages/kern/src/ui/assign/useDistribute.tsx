// „Verteilen“ an einer Stelle: Dialog, Meldung mit „Rückgängig“ und Freigabe zurücknehmen – für das Board, die Listen
// der Aufgabenserien und Trainingspläne, die Editoren und die Stand-Seite. Kam die Lehrkraft von einer Klassenseite,
// bietet die Meldung „Zur Klasse 5a“ an; dort ist das neu Verteilte dann kurz hervorgehoben (takeFresh).
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Undo2, X } from "lucide-react";
import type { AssignUndo, ClassInfo, DistributeRequest, DistributeResult } from "@app/src/shared/api-types";
import { errorMessage } from "@app/src/api";
import { formatClassName } from "../common";
import { href, navigate } from "@app/src/ui/router";
import { AssignDialog, type DistributeWhat } from "@app/src/ui/assign/AssignDialog";
import { assignService, classList, resultMessage } from "./service";
import { profil } from "../../shared/profil";

const TOAST_MS = 9000;
export const CLASS_KEY = `${profil.storage.dot}.assign.class`;

export function readStoredClass(): string | null {
  try { return localStorage.getItem(CLASS_KEY); } catch { return null; }
}

export function storeClass(id: string) {
  try { localStorage.setItem(CLASS_KEY, id); } catch { /* ohne Speicher */ }
}

/** Klassen, in denen die Lehrkraft Aufgaben stellen darf (ohne ausgeblendete, außer keep) */
export const assignableClasses = (classes: readonly ClassInfo[] | null, keep?: string | null) =>
  (classes ?? []).filter((item) => item.canAssign && (!item.hidden || item.id === keep));

/** vorgewählte Klasse: gemerkte, sonst die erste */
export const defaultClassId = (assignable: readonly ClassInfo[], wanted?: string | null) =>
  [wanted, readStoredClass()].find((id) => id && assignable.some((item) => item.id === id)) ?? assignable[0]?.id ?? null;

interface Toast {
  key: number;
  text: string;
  undo?: AssignUndo;
  action?: { label: string; run: () => void };
}

/** zuletzt Verteiltes (Zeilen-Schlüssel der Klassenseite: a:/g:/s:/p: + ID) – zum Hervorheben nach „Zur Klasse“ */
let fresh: { classIds: string[]; keys: string[]; at: number } | null = null;
const FRESH_MS = 10 * 60 * 1000;

function rememberFresh(request: DistributeRequest, result: DistributeResult) {
  const keys = [...result.assignmentIds.map((id) => "a:" + id), ...result.groupIds.map((id) => "g:" + id)];
  if (request.mode === "release" && request.target.type === "series") keys.push("s:" + request.target.worksheetId);
  if (request.mode === "release" && request.target.type === "plan") keys.push("p:" + request.target.sheetId);
  // einzeln freigegebene Übungen: die Zeile je Kapitel leuchtet, wenn eine ihrer Übungen dabei ist
  if (request.mode === "release" && request.target.type === "blocks") keys.push(...request.target.blockIds.map((id) => "b:" + id));
  fresh = { classIds: [...request.classIds], keys, at: Date.now() };
}

/** Schlüssel der eben verteilten Zeilen dieser Klasse (einmalig; danach leer) */
export function takeFresh(classId: string): Set<string> {
  if (!fresh || !fresh.classIds.includes(classId) || Date.now() - fresh.at > FRESH_MS) return new Set();
  const keys = new Set(fresh.keys);
  fresh = { ...fresh, classIds: fresh.classIds.filter((id) => id !== classId) };
  return keys;
}

interface OpenOptions {
  classIds: string[];
  releasedIn?: string[];
  /** kurzer Stand je Klasse für die Klassen-Chips im Dialog („frei“, „HA bis Do 1.10.“) */
  states?: Record<string, string>;
  /** nach erfolgreichem Verteilen (z. B. Auswahl leeren) */
  onDone?: () => void;
  /** vorgewählte Art (sonst nach dem, was verteilt wird) */
  mode?: "homework";
  /** vorausgefüllter Hinweis an die Kinder */
  note?: string;
  /** vorgewählte Kinder (Hausaufgabe an einzelne Kinder; nur mit genau einer Klasse) */
  studentIds?: string[];
}

function mergeUndo(list: AssignUndo[]): AssignUndo {
  const out: AssignUndo = {};
  for (const undo of list) {
    for (const key of Object.keys(undo) as (keyof AssignUndo)[]) {
      const value = undo[key];
      if (Array.isArray(value) && value.length) (out[key] as unknown[]) = [...((out[key] as unknown[] | undefined) ?? []), ...value];
    }
  }
  return out;
}

export function useDistribute({ classes, onChanged, backTo }: {
  classes: readonly ClassInfo[];
  onChanged?: () => void;
  /** Klasse, von deren Seite die Lehrkraft kam: Meldung mit „Zur Klasse …“ */
  backTo?: string | null;
}) {
  const [dialog, setDialog] = useState<({ what: DistributeWhat } & OpenOptions) | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const showToast = (next: Omit<Toast, "key">) => {
    window.clearTimeout(timer.current);
    const undo = next.undo && Object.values(next.undo).some((value) => Array.isArray(value) && value.length > 0) ? next.undo : undefined;
    setToast({ ...next, undo, key: Date.now() });
    // mit „Zur Klasse …“ länger stehen lassen (der Rückweg soll nicht verschwinden, während man noch liest)
    timer.current = window.setTimeout(() => setToast(null), next.action ? 3 * TOAST_MS : TOAST_MS);
  };

  const open = (what: DistributeWhat, options: OpenOptions) => setDialog({ what, ...options });

  async function submit(request: Parameters<typeof assignService.submit>[0], label?: string) {
    if (!dialog) return;
    const result = await assignService.submit(request);
    const { what, onDone } = dialog;
    setDialog(null);
    rememberFresh(request, result);
    const back = backTo && request.classIds.includes(backTo) ? classes.find((item) => item.id === backTo) : undefined;
    showToast({
      text: resultMessage(request, result, label ?? what.label, classes),
      undo: result.undo,
      action: back ? { label: `Zur Klasse ${formatClassName(back.name)}`, run: () => navigate(href.teacherClass(back.id, "aufgaben")) } : undefined,
    });
    onDone?.();
    onChanged?.();
  }

  async function revoke(classIds: string[]) {
    if (!dialog) return;
    const { what, onDone } = dialog;
    const undos: AssignUndo[] = [];
    for (const classId of classIds) {
      const result = what.type === "blocks"
        ? await assignService.revoke(classId, what.blockIds)
        : await assignService.revokeItem(classId, what.type === "series" ? { worksheetId: what.id } : { sheetId: what.id });
      undos.push(result.undo);
    }
    setDialog(null);
    showToast({ text: `Nicht mehr freiwillig für ${classList(classIds, classes)}: ${what.label}${what.label.endsWith(".") ? "" : "."}`, undo: mergeUndo(undos) });
    onDone?.();
    onChanged?.();
  }

  async function undo(item: Toast) {
    if (!item.undo) return;
    setToast(null);
    try {
      await assignService.undo(item.undo);
      showToast({ text: "Rückgängig gemacht." });
    } catch (err) {
      showToast({ text: errorMessage(err) });
    }
    onChanged?.();
  }

  const element = (
    <>
      {dialog && (
        <AssignDialog
          what={dialog.what}
          classes={classes}
          classIds={dialog.classIds}
          releasedIn={dialog.releasedIn}
          states={dialog.states}
          onSubmit={submit}
          onRevoke={revoke}
          onClose={() => setDialog(null)}
          initialNote={dialog.note}
          initialStudentIds={dialog.studentIds}
          initialMode={dialog.mode}
        />
      )}
      {toast && (
        <div className="as-toast" role="status" key={toast.key}>
          <span>{toast.text}</span>
          {toast.undo && <button type="button" className="button small ghost" onClick={() => void undo(toast)}><Undo2 size={16} aria-hidden="true" /> Rückgängig</button>}
          {toast.action && <button type="button" className="button small ghost toast-go" onClick={() => { const run = toast.action!.run; setToast(null); run(); }}>{toast.action.label} <ArrowRight size={16} aria-hidden="true" /></button>}
          <button type="button" className="icon-button small" aria-label="Meldung schließen" onClick={() => setToast(null)}><X size={18} /></button>
        </div>
      )}
    </>
  );

  return { open, element, showToast, className: (id: string) => formatClassName(classes.find((item) => item.id === id)?.name ?? "?") };
}
