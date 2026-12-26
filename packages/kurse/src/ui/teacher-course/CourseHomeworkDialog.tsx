// Dialog „Als Hausaufgabe geben“ für Level aus den Kursen: Titel, Level (mit Entfernen), Termin (optional), Hinweis, Empfänger.
import { useMemo, useState } from "react";
import { ClipboardCheck, X } from "lucide-react";
import type { ClassInfo } from "@app/src/shared/api-types";
import { errorMessage } from "@app/src/api";
import { COURSE_SEQUENCE } from "@app/src/ui/course-catalog.app";
import { Dialog, ErrorBox, formatClassName, todayIso } from "@schule/kern/src/ui/common";
import { DueChips, dueFor, type DueChoice } from "@app/src/ui/assign/AssignDialog";
import { kidsText } from "@schule/kern/src/ui/assign/KidPicker";
import { shortDue } from "@schule/kern/src/ui/assign/service";
import { useUngespeichert } from "@schule/kern/src/ui/ungespeichert";
import { courseTeacherApi } from "./api";
import { AudienceChoice, ClassChips, useClassKids } from "./CourseReleaseDialog";

export interface HomeworkLevel { id: string; title: string; chapterTitle?: string; pflicht: boolean }
export interface HomeworkSource {
  /** Level in Kursreihenfolge; sind Pflicht und alle verschieden, bietet der Dialog den Umschalter an */
  all: HomeworkLevel[];
  /** Vorschlag für den Titel */
  suggestion: string;
  /** nur Pflicht-Level vorauswählen (Kapitel, Welt) */
  pflichtFirst: boolean;
}

export function CourseHomeworkDialog({ source, classes, classId, onClose, onDone }: {
  source: HomeworkSource;
  classes: readonly ClassInfo[];
  classId: string | null;
  onClose: () => void;
  onDone: (classId: string, message: string) => void;
}) {
  const [today] = useState(todayIso);
  const [cid, setCid] = useState<string | null>(classId ?? (classes.length === 1 ? classes[0].id : null));
  const hasKuer = source.all.some((level) => !level.pflicht) && source.all.some((level) => level.pflicht);
  const [pflichtOnly, setPflichtOnly] = useState(source.pflichtFirst && hasKuer);
  const [removed, setRemoved] = useState<Set<string>>(() => new Set());
  const [title, setTitle] = useState("");
  const [noDue, setNoDue] = useState(false);
  const [due, setDue] = useState<DueChoice>({ slot: "next" });
  const [saved, setSaved] = useState<Record<string, ClassInfo>>({});
  const [note, setNote] = useState("");
  useUngespeichert((title + note).trim() !== "");
  const [kidsMode, setKidsMode] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { kids, abgewaehlt, error: kidsError } = useClassKids(cid);

  const levels = useMemo(() => source.all.filter((level) => (!pflichtOnly || level.pflicht) && !removed.has(level.id) && !abgewaehlt.includes(level.id)), [source, pflichtOnly, removed, abgewaehlt]);
  const ohne = source.all.filter((level) => abgewaehlt.includes(level.id));
  const info = cid ? saved[cid] ?? classes.find((item) => item.id === cid) : undefined;
  const dueDate = noDue ? null : info ? dueFor(due, info, today) : null;
  const needDue = !noDue && !dueDate;
  const blocker = !cid ? "Wähle eine Klasse." : !levels.length ? "Wähle mindestens ein Level." : kidsMode && !picked.length ? "Wähle mindestens eine Schüler:in." : needDue ? "Wähle, bis wann, oder „Ohne Termin“." : null;

  async function submit() {
    if (!cid || blocker) return;
    setBusy(true);
    setError(null);
    try {
      const result = await courseTeacherApi.createHomework({
        classId: cid,
        taskIds: levels.map((level) => level.id),
        dueDate,
        note: note.trim() || undefined,
        title: title.trim() || undefined,
        studentIds: kidsMode ? picked : undefined,
      });
      onDone(cid, result.released > 0 ? `Hausaufgabe gestellt. ${result.released} Level zusätzlich freigegeben.` : "Hausaufgabe gestellt.");
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Dialog
      title="Als Hausaufgabe geben"
      subtitle={`${levels.length} Level${info ? " · " + formatClassName(info.name) : ""}${dueDate ? " · Abgabe " + shortDue(dueDate) : ""}`}
      onClose={onClose}
      className="assign-dialog due-dialog tc-hw-dialog"
      actions={<>
        {blocker && <p className="hint dialog-blocked" role="status"><span className="hint-text">{blocker}</span></p>}
        <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
        <button type="button" className="button primary" disabled={busy || !!blocker} onClick={() => void submit()}>
          <ClipboardCheck size={20} aria-hidden="true" /> Hausaufgabe stellen{!blocker && kidsMode ? `: ${kidsText(picked.length)}` : ""}
        </button>
      </>}
    >
      <form className="vt-settings" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
        {!classId && classes.length > 1 && <ClassChips classes={classes} value={cid} onChange={(id) => { setCid(id); setPicked([]); }} />}

        <div className="vt-row">
          <span className="vt-label">Level</span>
          <div className="tc-hw-levels">
            {hasKuer && (
              <div className="seg small" role="radiogroup" aria-label="Welche Level">
                <button type="button" role="radio" aria-checked={pflichtOnly} className={pflichtOnly ? "on" : ""} onClick={() => setPflichtOnly(true)}>Ohne freiwillige</button>
                <button type="button" role="radio" aria-checked={!pflichtOnly} className={!pflichtOnly ? "on" : ""} onClick={() => setPflichtOnly(false)}>Alle Level</button>
              </div>
            )}
            {levels.length === 0 && <p className="muted small-print">Keine Level mehr in der Hausaufgabe.</p>}
            <ul className="tc-hw-list" aria-label="Level der Hausaufgabe">
              {levels.map((level) => (
                <li key={level.id}>
                  <span className="tc-hw-name"><span>{level.title}</span>{level.chapterTitle && <span className="muted small-print">{level.chapterTitle}</span>}</span>
                  {!level.pflicht && <span className="tag neutral">freiwillig</span>}
                  <button type="button" className="icon-button small" aria-label={`${level.title} entfernen`} title="Entfernen" onClick={() => setRemoved((prev) => new Set(prev).add(level.id))}><X size={18} /></button>
                </li>
              ))}
            </ul>
            {ohne.length > 0 && <p className="muted small-print">Für diese Klasse abgewählt: {ohne.map((level) => level.title).join(", ")}</p>}
            {removed.size > 0 && <button type="button" className="link-button small" onClick={() => setRemoved(new Set())}>Entfernte Level wieder aufnehmen</button>}
          </div>
        </div>

        <div className="vt-row">
          <span className="vt-label">Termin</span>
          <div className="seg" role="radiogroup" aria-label="Termin">
            <button type="button" role="radio" aria-checked={!noDue} className={!noDue ? "on" : ""} onClick={() => setNoDue(false)}>Mit Termin</button>
            <button type="button" role="radio" aria-checked={noDue} className={noDue ? "on" : ""} onClick={() => setNoDue(true)}>Ohne Termin</button>
          </div>
        </div>
        {!noDue && info && (
          <DueChips
            choice={due}
            chosen={[info]}
            today={today}
            onChange={setDue}
            askDays={info.lessonDays?.length ? [] : [info]}
            onDays={(item) => setSaved((prev) => ({ ...prev, [item.id]: item }))}
          />
        )}

        <details className="tc-hw-mehr">
          <summary>Titel und Hinweis{title.trim() || note.trim() ? " (ausgefüllt)" : ""} <span className="muted">optional</span></summary>
          <label className="vt-row">
            <span className="vt-label">Titel <span className="muted">optional</span></span>
            <input className="vt-input" value={title} maxLength={120} placeholder={source.suggestion} onChange={(event) => setTitle(event.target.value)} />
          </label>

          <label className="vt-row">
            <span className="vt-label">Hinweis <span className="muted">optional · {note.length}/500</span></span>
            <textarea className="vt-input tc-hw-note" rows={2} value={note} maxLength={500} placeholder="z. B. Zur Vorbereitung auf die Klassenarbeit" onChange={(event) => setNote(event.target.value)} />
          </label>

        </details>

        <AudienceChoice kids={kids} kidsMode={kidsMode} onMode={setKidsMode} picked={picked} onPicked={setPicked} label="Für wen" />
        {kidsError && <ErrorBox message={kidsError} />}

        <p className="muted small-print">Die Level werden für diese Schüler:innen freigegeben.{COURSE_SEQUENCE ? " Die Reihenfolge der Pflicht-Level gilt weiter." : ""}</p>
        {error && <ErrorBox message={error} />}
      </form>
    </Dialog>
  );
}
