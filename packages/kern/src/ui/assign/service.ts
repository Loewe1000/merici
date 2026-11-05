// Service zwischen Oberfläche und Endpunkten für „Verteilen“. Der Dialog liefert nur ein DistributeRequest – was daraus
// wird (Endpunkte, Meldung, Rückgängig), steht hier.
import type { AssignUndo, ClassCatalogStatus, ClassInfo, DistributeRequest, DistributeResult, OwnUsage } from "@app/src/shared/api-types";
import { api } from "@app/src/api";
import { formatClassName, todayIso } from "../common";
import { shortDue } from "../../shared/schedule";
import { profil } from "../../shared/profil";

export const assignService = {
  submit: (request: DistributeRequest): Promise<DistributeResult> => api.distribute(request),
  /** Freigaben von Übungen zurücknehmen – liefert das Rückgängig zum Wiederherstellen */
  revoke: (classId: string, blockIds: string[]) => api.revokeRelease(classId, blockIds),
  /** Freigabe einer Aufgabenserie bzw. eines Trainingsplans zurücknehmen */
  revokeItem: (classId: string, item: { worksheetId: string } | { sheetId: string }) => api.revokeItem(classId, item),
  undo: (undo: AssignUndo) => api.undoAssign(undo),
  status: (classId: string): Promise<ClassCatalogStatus> => api.assignStatus(classId, todayIso()),
  usage: (): Promise<OwnUsage> => api.assignUsage(todayIso()),
  /** Serie bzw. Plan umbenennen (Entwurf „Ohne Titel“ im Verteilen-Dialog): aktuellen Stand laden, nur den Titel ändern */
  async rename(item: { type: "series" | "plan"; id: string }, title: string): Promise<void> {
    if (item.type === "series") {
      const { id, editable: _e, updatedAt, folderId: _f, ...rest } = await api.worksheet(item.id);
      await api.updateWorksheet(id, { ...rest, title }, updatedAt);
    } else {
      const sheet = (await api.sheets()).find((entry) => entry.id === item.id);
      if (!sheet) throw new Error("Diesen Trainingsplan gibt es nicht (mehr).");
      const { id, source: _s, editable: _e, updatedAt, classIds: _c, folderId: _f, blockIds: _b, entryProgress: _p, ...rest } = sheet;
      await api.updateSheet(id, { ...rest, title }, updatedAt);
    }
    window.dispatchEvent(new Event(OWN_RENAMED));
  },
};

const OWN_RENAMED = `${profil.storage.dash}-own-renamed`;
/** Listen eigener Serien/Pläne neu laden, wenn im Dialog umbenannt wurde (liefert die Abmeldung) */
export function onOwnRenamed(reload: () => void): () => void {
  window.addEventListener(OWN_RENAMED, reload);
  return () => window.removeEventListener(OWN_RENAMED, reload);
}

// ---------------------------------------------------------------------------
// Termine (Logik in src/shared/schedule.ts, gemeinsam mit dem Server)

export { dueSuggestions, distinctSuggestions, isLessonDay, lessonDaysText, shortDue, type DueSlot, type DueSuggestion } from "../../shared/schedule";

// ---------------------------------------------------------------------------
// Meldungen nach dem Verteilen

export function classList(classIds: readonly string[], classes: readonly ClassInfo[]): string {
  const names = classIds.map((id) => formatClassName(classes.find((item) => item.id === id)?.name ?? "?"));
  return names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} und ${names.at(-1)}`;
}

/** „Kapitel 1 ist Hausaufgabe für 5a bis Do 1.10.“, „„Runden“ ist für 5a zum Üben freigegeben.“ */
export function resultMessage(request: DistributeRequest, result: DistributeResult, label: string, classes: readonly ClassInfo[]): string {
  const text = baseResultMessage(request, result, label, classes);
  return result.notice ? `${text} ${result.notice}` : text;
}

function baseResultMessage(request: DistributeRequest, result: DistributeResult, label: string, classes: readonly ClassInfo[]): string {
  const who = classList(request.classIds, classes);
  // „2 Übungen sind …“, „„Runden“ ist …“
  const is = /^\d+ Übungen\b/.test(label) ? "sind" : "ist";
  if (request.mode === "release") {
    if (result.released === 0) return `${label} ${is} für ${who} schon zum Üben freigegeben.`;
    return `${label} ${is} für ${who} zum Üben freigegeben.`;
  }
  const perClass = request.dueDates && request.classIds.length > 1 && request.classIds.some((id) => (request.dueDates?.[id] ?? request.dueDate) !== request.dueDate);
  if (perClass) {
    const parts = request.classIds.map((id) => {
      const due = request.dueDates?.[id] ?? request.dueDate;
      return `${classList([id], classes)}${due ? " bis " + shortDue(due) : ""}`;
    });
    return `${label} ${is} Hausaufgabe für ${parts.slice(0, -1).join(", ")} und ${parts.at(-1)}.`;
  }
  const until = request.dueDate ? ` bis ${shortDue(request.dueDate)}` : "";
  if (request.studentIds) {
    // „Hausaufgabe für 4 Kinder der 5a gestellt“ (bzw. ergänzt, wenn sie schon lief)
    const n = result.recipients ?? request.studentIds.length;
    const kids = n === 1 ? "1 Schüler:in" : `${n} Schüler:innen`;
    const skipped = result.skipped?.length ? ` ${result.skipped.length === 1 ? "1 Schüler:in hatte" : `${result.skipped.length} Schüler:innen hatten`} das schon offen.` : "";
    return `Hausaufgabe für ${kids} der ${who}${until} ${result.merged ? "ergänzt" : "gestellt"}.${skipped}`;
  }
  const text = `${label} ${is} Hausaufgabe für ${who}${until}`;
  return text.endsWith(".") ? text : text + ".";
}
