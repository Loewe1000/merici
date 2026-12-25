// Dialog „Für wen?“ beim Freigeben und Zurücknehmen von Kursen, Kapiteln und Leveln – plus kleine Bausteine, die auch der
// Hausaufgaben-Dialog braucht (Klassenwahl, Kinder einer Klasse).
import { useEffect, useState } from "react";
import { Check, LockOpen, Undo2 } from "lucide-react";
import type { ClassInfo, StudentInfo } from "@app/src/shared/api-types";
import type { ClassCourseReleases, ReleaseRequest } from "../../shared/course-teacher";
import { errorMessage } from "@app/src/api";
import { COURSE_SEQUENCE } from "@app/src/ui/course-catalog.app";
import { ConfirmDialog, Dialog, ErrorBox, formatClassName } from "@schule/kern/src/ui/common";
import { KidPicker, kidsText } from "@schule/kern/src/ui/assign/KidPicker";
import { courseTeacherApi } from "./api";

/** Kinder einer Klasse (aus den Freigaben der Klasse) – null, solange sie laden oder keine Klasse gewählt ist */
const KEINE: readonly string[] = [];
export function useClassKids(classId: string | null): { kids: StudentInfo[] | null; /** Level, die für die Klasse abgewählt sind */ abgewaehlt: readonly string[]; error: string | null } {
  const [state, setState] = useState<{ classId: string; kids: StudentInfo[]; abgewaehlt: readonly string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!classId) return;
    let alive = true;
    setError(null);
    courseTeacherApi.releases(classId)
      .then((data: ClassCourseReleases) => { if (alive) setState({ classId, kids: data.students.map((kid) => ({ id: kid.id, name: kid.name, hasLoggedIn: true })), abgewaehlt: data.abgewaehlt ?? [] }); })
      .catch((err) => { if (alive) setError(errorMessage(err)); });
    return () => { alive = false; };
  }, [classId]);
  const da = classId && state?.classId === classId ? state : null;
  return { kids: da?.kids ?? null, abgewaehlt: da?.abgewaehlt ?? KEINE, error };
}

/** Klassenwahl im Dialog (nur wenn keine Klasse vorgewählt ist und es mehrere gibt) */
export function ClassChips({ classes, value, onChange }: { classes: readonly ClassInfo[]; value: string | null; onChange: (id: string) => void }) {
  return (
    <div className="vt-row">
      <span className="vt-label">Klasse</span>
      <div className="vt-chips" role="group" aria-label="Klasse">
        {classes.map((item) => {
          const on = item.id === value;
          return (
            <button key={item.id} type="button" className={"chip" + (on ? " on" : "")} aria-pressed={on} onClick={() => onChange(item.id)}>
              {on && <Check size={16} strokeWidth={3} aria-hidden="true" />}{formatClassName(item.name)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Für wen: ganze Klasse oder einzelne Kinder */
export function AudienceChoice({ kids, kidsMode, onMode, picked, onPicked, label = "Für wen" }: {
  kids: StudentInfo[] | null;
  kidsMode: boolean;
  onMode: (kidsMode: boolean) => void;
  picked: string[];
  onPicked: (ids: string[]) => void;
  label?: string;
}) {
  return (
    <div className="vt-row">
      <span className="vt-label">{label}</span>
      <div className="vt-kids-box">
        <div className="seg" role="radiogroup" aria-label={label}>
          <button type="button" role="radio" aria-checked={!kidsMode} className={!kidsMode ? "on" : ""} onClick={() => onMode(false)}>Ganze Klasse</button>
          <button type="button" role="radio" aria-checked={kidsMode} className={kidsMode ? "on" : ""} onClick={() => onMode(true)}>Einzelne Schüler:innen</button>
        </div>
        {kidsMode && <KidPicker students={kids} picked={picked} onChange={onPicked} />}
      </div>
    </div>
  );
}

export interface ReleaseTarget {
  mode: "release" | "revoke";
  request: Pick<ReleaseRequest, "scope" | "targetIds">;
  /** Name für Überschrift und Meldung („Garten“, „Kapitel 3 · Schleifen“, „4 Level“) */
  label: string;
}

export function CourseReleaseDialog({ target, classes, classId, students, onClose, onDone }: {
  target: ReleaseTarget;
  classes: readonly ClassInfo[];
  /** vorgewählte Klasse (sonst Auswahl im Dialog) */
  classId: string | null;
  /** Kinder der vorgewählten Klasse, falls schon geladen */
  students: StudentInfo[] | null;
  onClose: () => void;
  onDone: (classId: string, message: string) => void;
}) {
  const [cid, setCid] = useState<string | null>(classId ?? (classes.length === 1 ? classes[0].id : null));
  const [kidsMode, setKidsMode] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const own = useClassKids(kidsMode && cid && !(cid === classId && students) ? cid : null);
  const kids = cid === classId && students ? students : own.kids;
  const info = classes.find((item) => item.id === cid);
  const revoke = target.mode === "revoke";
  const className = info ? formatClassName(info.name) : "";
  const ready = !!cid && (!kidsMode || picked.length > 0);

  async function run() {
    if (!cid) return;
    setBusy(true);
    setError(null);
    setConfirm(false);
    try {
      const request: ReleaseRequest = { ...target.request, studentIds: kidsMode ? picked : undefined };
      const result = revoke ? await courseTeacherApi.revoke(cid, request) : await courseTeacherApi.release(cid, request);
      const who = kidsMode ? kidsText(picked.length) : className;
      onDone(cid, revoke
        ? `${target.label}: nicht mehr freigegeben für ${who}.`
        : result.changed > 0 ? `${target.label}: freigegeben für ${who}.` : `${target.label}: war für ${who} schon freigegeben.`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }
  function submit() {
    if (!ready) return;
    if (revoke && !kidsMode) setConfirm(true); else void run();
  }

  return (
    <>
      <Dialog
        title={revoke ? "Freigabe zurücknehmen" : "Freigeben"}
        subtitle={target.label}
        onClose={onClose}
        className="assign-dialog due-dialog"
        actions={<>
          {!ready && <p className="hint dialog-blocked" role="status"><span className="hint-text">{!cid ? "Wähle eine Klasse." : "Wähle mindestens eine Schüler:in."}</span></p>}
          <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
          <button type="button" className="button primary" disabled={busy || !ready} onClick={submit}>
            {revoke ? <Undo2 size={20} aria-hidden="true" /> : <LockOpen size={20} aria-hidden="true" />}{" "}
            {revoke ? "Zurücknehmen" : "Freigeben"}{ready ? `: ${kidsMode ? kidsText(picked.length) : className}` : ""}
          </button>
        </>}
      >
        <div className="vt-settings">
          {!classId && classes.length > 1 && <ClassChips classes={classes} value={cid} onChange={(id) => { setCid(id); setPicked([]); }} />}
          <AudienceChoice kids={kids} kidsMode={kidsMode} onMode={setKidsMode} picked={picked} onPicked={setPicked} label="Für wen?" />
          {own.error && <ErrorBox message={own.error} />}
          <p className="muted small-print">
            {revoke
              ? "Die Schüler:innen sehen es danach nicht mehr. Bereits Gelöstes bleibt gespeichert."
              : `Die Schüler:innen sehen es danach in ihrem Kurs.${COURSE_SEQUENCE ? " Die Reihenfolge der Pflicht-Level gilt weiter." : ""}`}
          </p>
          {error && <ErrorBox message={error} />}
        </div>
      </Dialog>
      {confirm && (
        <ConfirmDialog
          title="Für die ganze Klasse zurücknehmen?"
          text={`Die Schüler:innen der ${className} sehen „${target.label}“ danach nicht mehr. Bereits Gelöstes bleibt gespeichert und ist wieder da, sobald die Level erneut freigegeben sind.`}
          confirmLabel="Zurücknehmen"
          danger
          onCancel={() => setConfirm(false)}
          onConfirm={() => void run()}
        />
      )}
    </>
  );
}
