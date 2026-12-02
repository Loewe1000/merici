// Schalter „Freies Experimentieren“ eines Kurses für eine Klasse (Lehrkraft-Kursfreigabe). Nur für Kurse, die der Katalog als
// Labor-Kurs meldet (ClassCourseReleases.labCourses). Schaltet für die ganze Klasse, nicht für einzelne Kinder.
import { useState } from "react";
import { FlaskConical } from "lucide-react";
import { errorMessage } from "@app/src/api";
import type { LabResult } from "../../shared/course-teacher";
import { courseTeacherApi } from "./api";

export function LaborSchalter({ classId, courseId, courseTitle, on, openForAll = false, readOnly = false, onChanged, onError }: {
  classId: string;
  courseId: string;
  courseTitle: string;
  on: boolean;
  /** Die Klassen-Freigaben melden „alles offen“ (openByDefault oder Demo): der Schalter ändert dann nichts und ist gesperrt. */
  openForAll?: boolean;
  /** Nur lesender Zugriff auf die Klasse: nicht schaltbar. */
  readOnly?: boolean;
  onChanged: (result: LabResult, message: string) => void;
  onError: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    try {
      const result = on ? await courseTeacherApi.labOff(classId, courseId) : await courseTeacherApi.labOn(classId, courseId);
      onChanged(result, on ? `${courseTitle}: freies Experimentieren ausgeschaltet.` : `${courseTitle}: freies Experimentieren eingeschaltet.`);
    } catch (err) {
      onError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  if (openForAll) {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={true}
        aria-label={`${courseTitle}: Freies Experimentieren ist für alle offen`}
        title="Alle Kurse sind für alle Kinder offen, auch das freie Experimentieren. Der Schalter ändert daran nichts."
        className="button small tc-act primary"
        disabled
      >
        <FlaskConical size={18} aria-hidden="true" /><span className="tc-act-text">Freies Experimentieren: an (für alle offen)</span>
      </button>
    );
  }
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={`${courseTitle}: Freies Experimentieren für die Klasse ${on ? "ausschalten" : "einschalten"}`}
      title="Die Kinder dürfen in diesem Kurs frei an den Simulationen experimentieren, ohne Aufgabe"
      className={"button small tc-act " + (on ? "primary" : "secondary")}
      disabled={busy || readOnly}
      onClick={() => void toggle()}
    >
      <FlaskConical size={18} aria-hidden="true" /><span className="tc-act-text">Freies Experimentieren: {on ? "an" : "aus"}</span>
    </button>
  );
}
