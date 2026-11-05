import { useState } from "react";
import { CalendarDays } from "lucide-react";
import type { ClassInfo } from "@app/src/shared/api-types";
import { errorMessage } from "@app/src/api";
import { Dialog, ErrorBox, todayIso } from "./common";
import { shortDue } from "./assign/service";
import { dueFor, DueChips, type DueChoice } from "@app/src/ui/assign/AssignDialog";

/** Termin einer Hausaufgabe ändern – dieselben Termin-Chips wie beim Verteilen */
export function DueDialog({ classInfo, title, current, onClose, onSave }: { classInfo: ClassInfo; title: string; current: string | null; onClose: () => void; onSave: (dueDate: string) => Promise<void> }) {
  const [today] = useState(todayIso);
  const [choice, setChoice] = useState<DueChoice>({ slot: "next" });
  const [info, setInfo] = useState(classInfo);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const due = dueFor(choice, info, today);
  async function save() {
    if (!due) return;
    setBusy(true);
    setError(null);
    try { await onSave(due); } catch (err) { setError(errorMessage(err)); setBusy(false); }
  }
  return (
    <Dialog
      title="Termin ändern"
      subtitle={`${title} · bisher ${current ? "bis " + shortDue(current) : "ohne Termin"}`}
      onClose={onClose}
      className="assign-dialog due-dialog"
      actions={<>
        {!due && <p className="hint dialog-blocked" role="status"><span className="hint-text">Wähle, bis wann.</span></p>}
        <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
        <button type="button" className="button primary" disabled={busy || !due} onClick={() => void save()}><CalendarDays size={20} aria-hidden="true" /> {due ? `Neuer Termin: ${shortDue(due)}` : "Neuer Termin"}</button>
      </>}
    >
      <div className="vt-settings">
        <DueChips choice={choice} chosen={[info]} today={today} onChange={setChoice} askDays={classInfo.lessonDays?.length ? [] : [info]} onDays={setInfo} />
        {error && <ErrorBox message={error} />}
      </div>
    </Dialog>
  );
}
