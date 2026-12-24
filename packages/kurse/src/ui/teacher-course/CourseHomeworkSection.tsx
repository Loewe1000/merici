// Level-Hausaufgaben einer Klasse (Reiter „Aufgaben“ der Klassenseite): je Hausaufgabe eine Zeile mit Termin und Zähler der
// Stände; aufgeklappt die Level und die Kinder nach Stand. Rendert nichts, solange es keine Level-Hausaufgabe gibt.
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CalendarDays, Check, ChevronRight, Circle, Clock, MoreHorizontal, Play, Trash2, Users } from "lucide-react";
import type { StudentInfo } from "@app/src/shared/api-types";
import type { CourseHomework } from "../../shared/course-teacher";
import { HOMEWORK_STATE_LABEL, type HomeworkState } from "../../shared/course-stand";
import { shortNames } from "@schule/kern/src/shared/names";
import { errorMessage } from "@app/src/api";
import { ConfirmDialog, Dialog, ErrorBox, todayIso } from "@schule/kern/src/ui/common";
import { MenuItem, Pop } from "@schule/kern/src/ui/layout";
import { KidsBadge, kidsText } from "@schule/kern/src/ui/assign/KidPicker";
import { shortDue } from "@schule/kern/src/ui/assign/service";
import { courseTeacherApi } from "./api";
import { AudienceChoice } from "./CourseReleaseDialog";
import "./teacher-course.css";

const STATES: HomeworkState[] = ["missed", "late", "started", "open", "ontime"];
const STATE_ICON: Record<HomeworkState, typeof Check> = { ontime: Check, late: Clock, missed: AlertTriangle, started: Play, open: Circle };

function StateTag({ state, count }: { state: HomeworkState; count: number }) {
  const Icon = STATE_ICON[state];
  return <span className={"tc-hw-state " + state}><Icon size={13} strokeWidth={2.8} aria-hidden="true" />{count} {HOMEWORK_STATE_LABEL[state]}</span>;
}

/** Termin ändern (ohne Klasseninfo: Datumsfeld) */
function DueEdit({ hw, onClose, onSave }: { hw: CourseHomework; onClose: () => void; onSave: (due: string | null) => Promise<void> }) {
  const [today] = useState(todayIso);
  const [due, setDue] = useState(hw.dueDate ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save(value: string | null) {
    setBusy(true);
    setError(null);
    try { await onSave(value); } catch (err) { setError(errorMessage(err)); setBusy(false); }
  }
  return (
    <Dialog
      title="Termin ändern"
      subtitle={`${hw.title} · bisher ${hw.dueDate ? "bis " + shortDue(hw.dueDate) : "ohne Termin"}`}
      onClose={onClose}
      className="assign-dialog due-dialog"
      actions={<>
        <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
        <button type="button" className="button ghost" disabled={busy || !hw.dueDate} onClick={() => void save(null)}>Ohne Termin</button>
        <button type="button" className="button primary" disabled={busy || !due || due === hw.dueDate} onClick={() => void save(due)}><CalendarDays size={20} aria-hidden="true" /> {due ? `Neuer Termin: ${shortDue(due)}` : "Neuer Termin"}</button>
      </>}
    >
      <div className="vt-settings">
        <label className="vt-row">
          <span className="vt-label">Bis wann?</span>
          <input className="vt-date" type="date" value={due} min={today} onChange={(event) => setDue(event.target.value)} />
        </label>
        {error && <ErrorBox message={error} />}
      </div>
    </Dialog>
  );
}

/** Schüler:innen ändern: ganze Klasse oder einzelne Kinder */
function KidsEdit({ hw, students, onClose, onSave }: { hw: CourseHomework; students: readonly StudentInfo[]; onClose: () => void; onSave: (ids: string[]) => Promise<void> }) {
  const [kidsMode, setKidsMode] = useState(hw.audience === "students");
  const [picked, setPicked] = useState<string[]>(() => (hw.recipients ?? []).filter((id) => students.some((kid) => kid.id === id)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const blocked = kidsMode && !picked.length;
  async function save() {
    setBusy(true);
    setError(null);
    try { await onSave(kidsMode ? picked : []); } catch (err) { setError(errorMessage(err)); setBusy(false); }
  }
  return (
    <Dialog
      title="Schüler:innen ändern"
      subtitle={hw.title}
      onClose={onClose}
      className="assign-dialog due-dialog"
      actions={<>
        {blocked && <p className="hint dialog-blocked" role="status"><span className="hint-text">Wähle mindestens eine Schüler:in.</span></p>}
        <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
        <button type="button" className="button primary" disabled={busy || blocked} onClick={() => void save()}><Users size={20} aria-hidden="true" /> {kidsMode ? `Für ${kidsText(picked.length)} speichern` : "Für die ganze Klasse speichern"}</button>
      </>}
    >
      <div className="vt-settings">
        <AudienceChoice kids={[...students]} kidsMode={kidsMode} onMode={setKidsMode} picked={picked} onPicked={setPicked} />
        <p className="muted small-print">Neu hinzugekommene Schüler:innen bekommen die Level freigegeben.</p>
        {error && <ErrorBox message={error} />}
      </div>
    </Dialog>
  );
}

export function CourseHomeworkSection({ classId, students, canEdit, onChanged }: { classId: string; students: readonly StudentInfo[]; canEdit: boolean; /** nach Änderungen (z. B. Klassenkopf neu zählen) */ onChanged?: () => void }) {
  const [list, setList] = useState<CourseHomework[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [dueEdit, setDueEdit] = useState<CourseHomework | null>(null);
  const [kidsEdit, setKidsEdit] = useState<CourseHomework | null>(null);
  const [toDelete, setToDelete] = useState<CourseHomework | null>(null);
  const [tick, setTick] = useState(0);

  const load = useCallback(() => {
    setError(null);
    courseTeacherApi.homeworkList(classId).then(setList).catch((err) => setError(errorMessage(err)));
  }, [classId]);
  useEffect(() => { setList(null); }, [classId]);
  useEffect(load, [load, tick]);

  const changed = (text: string) => { setNotice(text); setTick((n) => n + 1); onChanged?.(); };
  const toggle = (id: string) => setOpen((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });

  async function remove() {
    if (!toDelete) return;
    const item = toDelete;
    setToDelete(null);
    try { await courseTeacherApi.deleteHomework(item.id); changed("Hausaufgabe gelöscht."); } catch (err) { setError(errorMessage(err)); }
  }

  if (error && !list) return <ErrorBox message={error} onRetry={load} />;
  if (!list?.length) return null;

  const row = (hw: CourseHomework) => {
    const isOpen = open.has(hw.id);
    const names = shortNames(hw.kids);
    const bodyId = `tc-hw-${hw.id}`;
    return (
      <li key={hw.id} className="tc-hw">
        <div className="tc-hw-head">
          <button type="button" className="tc-hw-toggle plain-button" aria-expanded={isOpen} aria-controls={bodyId} onClick={() => toggle(hw.id)}>
            <ChevronRight size={20} aria-hidden="true" className={"tc-chev-right" + (isOpen ? " open" : "")} />
            <span className="tc-hw-main">
              <span className="tc-hw-title">{hw.title}</span>
              <span className="row-meta">{hw.tasks.length} Level · {hw.dueDate ? `bis ${shortDue(hw.dueDate)}` : "ohne Termin"}{hw.note ? ` · „${hw.note}“` : ""}</span>
              <span className="tc-tags">
                {hw.abgewaehlt && <span className="tag neutral">Abgewählt, Schüler:innen sehen sie nicht</span>}
                {STATES.filter((state) => hw.counts[state] > 0).map((state) => <StateTag key={state} state={state} count={hw.counts[state]} />)}
                {hw.audience === "students" && hw.recipients && <KidsBadge ids={hw.recipients} students={students} />}
              </span>
            </span>
          </button>
          {canEdit && (
            <Pop label={`${hw.title}: weitere Aktionen`} className="row-more" button={<MoreHorizontal size={20} />}>
              {(close) => (
                <>
                  <MenuItem icon={<CalendarDays size={18} />} label="Termin ändern …" onClick={() => { close(); setDueEdit(hw); }} />
                  <MenuItem icon={<Users size={18} />} label="Schüler:innen ändern …" onClick={() => { close(); setKidsEdit(hw); }} />
                  <MenuItem icon={<Trash2 size={18} />} label="Hausaufgabe löschen …" danger onClick={() => { close(); setToDelete(hw); }} />
                </>
              )}
            </Pop>
          )}
        </div>
        {isOpen && (
          <div id={bodyId} className="tc-hw-body">
            <div>
              <p className="tc-hw-sub">Level</p>
              <ol className="tc-hw-tasks">
                {hw.tasks.map((task) => (
                  <li key={task.id}>
                    <span>{task.missing ? "Level nicht mehr vorhanden" : task.title}</span>
                    {task.chapterTitle && <span className="muted small-print">{task.chapterTitle}</span>}
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <p className="tc-hw-sub">Schüler:innen</p>
              {STATES.filter((state) => hw.kids.some((kid) => kid.state === state)).map((state) => (
                <p key={state} className="tc-hw-kids">
                  <StateTag state={state} count={hw.kids.filter((kid) => kid.state === state).length} />{" "}
                  <span>{hw.kids.filter((kid) => kid.state === state).map((kid) => names.get(kid.id) ?? kid.name).join(", ")}</span>
                </p>
              ))}
              {!hw.kids.length && <p className="muted small-print">Keine Schüler:innen.</p>}
            </div>
          </div>
        )}
      </li>
    );
  };

  return (
    <section className="task-group tc-hw-section" aria-labelledby="tc-hw-title">
      <h2 className="group-title" id="tc-hw-title">Level-Hausaufgaben · {list.length}</h2>
      {error && <ErrorBox message={error} onRetry={load} />}
      {notice && <p className="notice notice-ok" role="status"><Check size={18} aria-hidden="true" /> <span>{notice}</span></p>}
      <ul className="list">{list.map(row)}</ul>
      {dueEdit && (
        <DueEdit
          hw={dueEdit}
          onClose={() => setDueEdit(null)}
          onSave={async (due) => { await courseTeacherApi.updateHomework(dueEdit.id, { dueDate: due }); setDueEdit(null); changed(`„${dueEdit.title}“: ${due ? "Termin bis " + shortDue(due) : "jetzt ohne Termin"}.`); }}
        />
      )}
      {kidsEdit && (
        <KidsEdit
          hw={kidsEdit}
          students={students}
          onClose={() => setKidsEdit(null)}
          onSave={async (ids) => { await courseTeacherApi.updateHomework(kidsEdit.id, { studentIds: ids }); setKidsEdit(null); changed(`„${kidsEdit.title}“: jetzt ${ids.length ? kidsText(ids.length) : "für die ganze Klasse"}.`); }}
        />
      )}
      {toDelete && (
        <ConfirmDialog
          title="Hausaufgabe löschen?"
          text={`„${toDelete.title}“ verschwindet bei allen Schüler:innen. Freigaben und Gelöstes bleiben erhalten.`}
          confirmLabel="Hausaufgabe löschen"
          danger
          onCancel={() => setToDelete(null)}
          onConfirm={() => void remove()}
        />
      )}
    </section>
  );
}
