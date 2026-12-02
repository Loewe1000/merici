// Startseite der Kinder: Level-Hausaufgaben aus den Kursen (offene mit „Weiter“, erledigte als ruhige Zeilen).
// Still: ohne Daten, bei leerer Liste und bei Fehlern erscheint nichts.
import { useEffect, useState } from "react";
import { Calendar, ChevronRight, CircleCheck, Compass } from "lucide-react";
import type { StudentCourseHomework as HomeworkItem } from "../../shared/course-teacher";
import { shortDue } from "@schule/kern/src/shared/schedule";
import { daysUntil } from "@schule/kern/src/ui/common";
import { TeacherText } from "@app/src/ui/content/TeacherText";
import { href } from "@app/src/ui/router";
import { courseTeacherApi } from "./api";
import "./student-course-homework.css";

/** „bis heute“ · „bis morgen“ · „bis Fr 23.10.“ · „war bis Mi 14.10.“ (wie auf der übrigen Startseite) */
const dueLabel = (due: string): string => {
  const days = daysUntil(due);
  return days === 0 ? "bis heute" : days === 1 ? "bis morgen" : days < 0 ? "war bis " + shortDue(due) : "bis " + shortDue(due);
};

// Die Startseite fragt die Liste an zwei Stellen (Kopf: „n Hausaufgaben offen“, Abschnitt „Level-Hausaufgaben“): eine Anfrage genügt.
let pending: { at: number; promise: Promise<HomeworkItem[]> } | null = null;
function loadHomework(): Promise<HomeworkItem[]> {
  if (pending && Date.now() - pending.at < 3000) return pending.promise;
  const promise = courseTeacherApi.myHomework();
  pending = { at: Date.now(), promise };
  return promise;
}

/** Die Level-Hausaufgaben des Kindes (null = lädt oder nicht erreichbar; Kurse sind freiwillig) */
/** Level-Hausaufgaben; enabled = false (Kindersicht der Lehrkraft): leer, ohne Abruf */
export function useCourseHomework(enabled = true): HomeworkItem[] | null {
  const [list, setList] = useState<HomeworkItem[] | null>(enabled ? null : []);
  useEffect(() => {
    if (!enabled) { setList([]); return; }
    let live = true;
    loadHomework().then((items) => { if (live) setList(items); }).catch(() => { /* ohne Antwort bleibt der Bereich weg */ });
    return () => { live = false; };
  }, [enabled]);
  return list;
}

/** Offene Level-Hausaufgaben: Anzahl und frühester Termin (für die Zahl im Kopf der Startseite) */
export function openCourseHomework(list: HomeworkItem[] | null): { count: number; due: string | null } {
  const open = (list ?? []).filter((item) => !(item.state === "ontime" || item.state === "late"));
  const dues = open.map((item) => item.dueDate).filter((due): due is string => !!due).sort();
  return { count: open.length, due: dues[0] ?? null };
}

const isDone = (item: HomeworkItem) => item.state === "ontime" || item.state === "late";
const DONE_SHOWN = 3;

function DueMark({ due }: { due: string | null }) {
  if (!due) return null;
  const days = daysUntil(due);
  return (
    <span className={"tag " + (days >= 0 && days <= 1 ? "due-soon" : "hw")}>
      <Calendar size={13} strokeWidth={2.4} aria-hidden="true" />
      {dueLabel(due)}
    </span>
  );
}

function OpenRow({ item }: { item: HomeworkItem }) {
  const target = item.nextTaskId ? href.kursLevel(item.nextTaskId) : null;
  return (
    <div className="refresh-row started-row sch-row">
      <Compass size={20} aria-hidden="true" className="refresh-ic" />
      <span className="refresh-text">
        <span className="refresh-kicker">Kurs · Hausaufgabe</span>
        <span className="refresh-title">{item.title}</span>
        <span className="muted small-print">{item.solved} von {item.total} Level geschafft</span>
        <DueMark due={item.dueDate} />
        {item.note && <span className="assignment-note"><b>{item.teacherName ?? "Deine Lehrkraft"} schreibt:</b> <TeacherText text={item.note} /></span>}
      </span>
      {target && <a className="refresh-go sch-go" href={target}>Weiter <ChevronRight size={18} aria-hidden="true" /></a>}
    </div>
  );
}

export function StudentCourseHomework() {
  const list = useCourseHomework();
  if (!list || list.length === 0) return null;
  const open = list.filter((item) => !isDone(item));
  const done = list.filter(isDone).slice(0, DONE_SHOWN);
  if (open.length === 0 && done.length === 0) return null;
  return (
    <section className="section" aria-labelledby="course-hw-heading">
      <h2 id="course-hw-heading" className="kid-h2">Level-Hausaufgaben {open.length > 0 && <span className="tag hw">{open.length} zu tun</span>}</h2>
      {open.length > 0 && (
        <div className="assignment-list next-list">
          {open.map((item) => <OpenRow key={item.id} item={item} />)}
        </div>
      )}
      {done.length > 0 && (
        <ul className="done-list" aria-label="Geschafft">
          {done.map((item) => (
            <li key={item.id}>
              <CircleCheck size={22} className="done-check" aria-hidden="true" />
              <span className="done-text">
                <span className="done-title">{item.title}</span>
                <span className="done-sub">geschafft</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
