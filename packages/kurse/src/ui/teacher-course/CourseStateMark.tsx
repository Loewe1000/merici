// Stand eines Kindes in einem Kurs-Level als Symbol + Wort – nie Farbe allein. Benutzt von der Matrix und vom Einzelfenster.
import { Lock } from "lucide-react";
import type { LevelState } from "../../shared/course-stand";
import { StatusIcon } from "@schule/kern/src/ui/lernstand/Status";
import type { LsStatus } from "@app/src/shared/lernstand";

export type CourseCellState = LevelState | "locked";

export const COURSE_STATE_LABEL: Record<CourseCellState, string> = {
  geloest: "geschafft",
  begonnen: "begonnen",
  haengt: "hängt",
  locked: "nicht freigegeben",
  none: "noch nichts",
};

const ICON: Record<Exclude<CourseCellState, "locked">, LsStatus> = { geloest: "sicher", begonnen: "weg", haengt: "hilfe", none: "offen" };

/** Symbol allein trägt sein Wort (title und Name zum Vorlesen); `decorative`, wo das Wort direkt daneben steht oder der Knopf es nennt. */
export function CourseStateIcon({ state, size = 18, decorative = false }: { state: CourseCellState; size?: number; decorative?: boolean }) {
  const icon = state === "locked" ? <Lock className="cl-lock" size={Math.round(size * 0.85)} aria-hidden="true" /> : <StatusIcon status={ICON[state]} size={size} />;
  if (decorative) return icon;
  return <span className="cl-ico" role="img" title={COURSE_STATE_LABEL[state]} aria-label={COURSE_STATE_LABEL[state]}>{icon}</span>;
}

/** Symbol mit Wort */
export function CourseStateMark({ state, size = 16 }: { state: CourseCellState; size?: number }) {
  return <span className={"cl-state " + state}><CourseStateIcon state={state} size={size} decorative /> {COURSE_STATE_LABEL[state]}</span>;
}
