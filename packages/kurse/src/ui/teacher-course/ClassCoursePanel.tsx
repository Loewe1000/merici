// Block „Kurse“ in der Klassen-Übersicht: laufendes Kapitel mit Kinder-Balken, geschaffte Level der Woche, wer gerade hängt.
// Rendert nichts, solange die Klasse keine Kursaktivität hat.
import { useEffect, useMemo, useState } from "react";
import { Check, CircleDot, Flag, Circle } from "lucide-react";
import type { StudentInfo } from "@app/src/shared/api-types";
import type { ClassCourseOverview } from "../../shared/course-teacher";
import { shortNames } from "@schule/kern/src/shared/names";
import { Panel } from "@schule/kern/src/ui/DashboardPanels";
import { href } from "@app/src/ui/router";
import { courseTeacherApi } from "./api";
import { OPEN_CELL_KEY } from "./CourseLernstand";
import { StuckTip } from "./StuckTip";
import "./class-course-panel.css";

type Kids = NonNullable<ClassCourseOverview["current"]>["kids"];

const PARTS = [
  { key: "done", label: "alle Pflicht-Level geschafft", icon: Check },
  { key: "started", label: "begonnen", icon: CircleDot },
  { key: "stuck", label: "hängt", icon: Flag },
  { key: "none", label: "noch nichts", icon: Circle },
] as const;

/** Balken: Kinder je Stand im laufenden Kapitel, Zahlen mit Symbol und Wort darunter (nie Farbe allein) */
function CourseKidBar({ kids, chapter }: { kids: Kids; chapter: string }) {
  const words = PARTS.filter((p) => kids[p.key] > 0).map((p) => `${kids[p.key]} ${p.label}`).join(", ");
  return (
    <div className="ccp-kids">
      <p className="ccp-kids-title">{kids.total} {kids.total === 1 ? "Schüler:in" : "Schüler:innen"} im Kapitel „{chapter}“ (jede:r einmal gezählt):</p>
      <span className="ccp-bar" role="img" aria-label={`Schüler:innen im Kapitel ${chapter}: ${words || "keine"}`}>
        {PARTS.map((p) => (kids[p.key] > 0 ? <b key={p.key} className={p.key} style={{ flexGrow: kids[p.key] }} /> : null))}
        {kids.total === 0 && <b className="none" style={{ flexGrow: 1 }} />}
      </span>
      <span className="ccp-legend">
        {PARTS.map((p) => (
          <span key={p.key} className={kids[p.key] ? "" : "zero"} aria-hidden="true">
            <p.icon size={13} aria-hidden="true" /><b>{kids[p.key]}</b> {p.label}
          </span>
        ))}
        <StuckTip />
      </span>
    </div>
  );
}

/** „zuletzt vor 2 Tagen“ */
function lastText(iso: string, now = Date.now()): string {
  const days = Math.floor((now - new Date(iso).getTime()) / 86_400_000);
  if (!Number.isFinite(days) || days <= 0) return "zuletzt heute";
  return days === 1 ? "zuletzt gestern" : `zuletzt vor ${days} Tagen`;
}

/** Daten des Blocks (Klassen-Überblick lädt sie einmal für „Jetzt wichtig“ und diesen Block); null = (noch) keine */
export function useClassCourseOverview(classId: string, enabled = true): { data: ClassCourseOverview | null; settled: boolean } {
  const [state, setState] = useState<{ data: ClassCourseOverview | null; settled: boolean }>({ data: null, settled: !enabled });
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    setState({ data: null, settled: false });
    courseTeacherApi.overview(classId).then((o) => { if (alive) setState({ data: o, settled: true }); }).catch(() => { if (alive) setState({ data: null, settled: true }); /* ohne Block */ });
    return () => { alive = false; };
  }, [classId, enabled]);
  return state;
}

export function ClassCoursePanel({ classId, students, canEdit, data: given, showStuck = true }: { classId: string; students: readonly StudentInfo[]; canEdit: boolean;
  /** schon geladene Daten (sonst lädt der Block selbst) */
  data?: ClassCourseOverview | null;
  /** „Hängen gerade“ zeigen (im Klassen-Überblick nein: die Kinder stehen dort in „Jetzt wichtig“) */
  showStuck?: boolean }) {
  const own = useClassCourseOverview(classId, given === undefined);
  const data = given === undefined ? own.data : given;
  const short = useMemo(() => shortNames(students.map((s) => ({ id: s.id, name: s.name }))), [students]);

  if (!data || (!data.current && (!showStuck || data.stuck.length === 0) && data.weekLevels <= 0)) return null;
  const { current, weekLevels } = data;
  const stuck = showStuck ? data.stuck : [];
  return (
    <Panel
      title="Kurse"
      className="ccp"
      aside={canEdit ? <a className="button secondary small" href={href.teacherCourses(classId)}>Kurse freigeben</a> : undefined}
      foot={<a className="ls-tile-link" href={href.lernstand(classId, "kurse")}>Lernstand Kurse ansehen ›</a>}
    >
      {current && (
        <div className="ccp-current">
          <p className="ccp-line" title="Das Kapitel, an dem in den letzten 14 Tagen die meisten Kinder gearbeitet haben">Hier arbeitet die Klasse gerade: <b>{current.worldTitle} · {current.title}</b></p>
          <CourseKidBar kids={current.kids} chapter={current.title} />
        </div>
      )}
      {weekLevels > 0 && <p className="ccp-week"><b>{weekLevels}</b> Level diese Woche geschafft</p>}
      {stuck.length > 0 && (
        <div className="ccp-stuck">
          <h3 className="ccp-sub">Hängen gerade <span className="ccp-sub-note">· alle Kapitel</span> <StuckTip /></h3>
          <ul className="ccp-list">
            {stuck.map((kid) => {
              const name = short.get(kid.studentId) ?? kid.name;
              return (
                <li key={kid.studentId + kid.taskId}>
                  <a
                    className="ccp-row"
                    title={`${kid.name}: Einzelansicht im Lernstand Kurse öffnen`}
                    href={href.lernstand(classId, "kurse", kid.course)}
                    onClick={() => { try { window.sessionStorage.setItem(OPEN_CELL_KEY, JSON.stringify({ studentId: kid.studentId, taskId: kid.taskId })); } catch { /* ohne Speicher: nur die Matrix */ } }}
                  >
                    <Flag size={16} aria-hidden="true" className="ccp-ico" />
                    <span className="ccp-row-main">
                      <strong>{name}</strong>
                      <span className="ccp-where">{kid.chapterNumber ? `Kapitel ${kid.chapterNumber} · ` : ""}{kid.levelNumber ? `Level ${kid.levelNumber}: ` : ""}{kid.taskTitle}</span>
                      <small>{kid.attempts} {kid.attempts === 1 ? "Versuch" : "Versuche"} · {lastText(kid.lastAt)}</small>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Panel>
  );
}
