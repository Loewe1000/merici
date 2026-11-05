import { Check, TriangleAlert } from "lucide-react";
import type { WorkshopStatus } from "@app/src/shared/api-types";
import { STATUS_LABEL } from "./util";

export function StatusChip({ status }: { status: WorkshopStatus }) {
  return <span className={"ws-chip st-" + status}>{STATUS_LABEL[status]}</span>;
}

export function TestChip({ ok, unsavedOk = false, edited = false }: { ok: boolean | null; /** der Test war grün, aber für den noch nicht gespeicherten Stand im Editor */ unsavedOk?: boolean; /** ungespeicherte Änderungen: das Testergebnis gehört zur gespeicherten Version, nicht zu diesem Stand */ edited?: boolean }) {
  if (unsavedOk && ok !== true) return <span className="ws-chip test-ok" title="Nach dem Speichern gilt der Test für die Version."><Check size={14} strokeWidth={3} aria-hidden="true" /> Test bestanden (ungespeichert). Nach dem Speichern gilt er für die Version</span>;
  if (edited && ok !== null) return <span className="ws-chip test-none" title="Das Testergebnis gilt für die gespeicherte Version, nicht für deine Änderungen.">Änderungen nicht getestet</span>;
  if (ok === null) return <span className="ws-chip test-none">nicht getestet</span>;
  return ok
    ? <span className="ws-chip test-ok"><Check size={14} strokeWidth={3} aria-hidden="true" /> Test bestanden</span>
    : <span className="ws-chip test-bad"><TriangleAlert size={14} aria-hidden="true" /> Test mit Fehlern</span>;
}
