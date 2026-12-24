// „Jetzt wichtig“ im Klassen-Überblick (UI-Plan P4), für alle drei Apps: dieselben Einträge und Regeln wie auf der Startseite
// (NowList.tsx), nur für eine Klasse. Fragen, Hausaufgaben (±2 Tage, auch Pläne und Hausaufgaben aus mehreren Übungen),
// häufige Fehler (im gewählten Zeitraum, an der Karte wählbar), Lange nicht geübt, Lob passt. Wie viele geübt haben, steht nicht
// hier, sondern im Kopfsatz des Überblicks (ClassLead).
import { useEffect, useState } from "react";
import type { ClassProgress } from "@app/src/shared/api-types";
import { problemWhy, type ClassLernstand, type ProblemRef, type RangePreset } from "@app/src/shared/lernstand";
import { api } from "@app/src/api";
import { href } from "@app/src/ui/router";
import { InfoTip, PraiseButton } from "./LernstandTab";
import { shortNames } from "../../shared/names";
import { wdDate } from "../../shared/lessons";
import { followUpEntry, homeworkEntry, inNowWindow, NowPanel, praiseEntry, problemEntry, questionEntry, type NowEntry } from "../NowList";

/** Kopfsatz des Überblicks: „8 von 10 haben seit deiner letzten Stunde (Di 3.11.) geübt.“ (nur hier und auf der Klassenkarte) */
export function ClassLead({ ls }: { ls: ClassLernstand }) {
  const k = ls.kennzahlen;
  return (
    <p className="co-lead">{k.sinceLesson
      ? <><b>{k.sinceLesson.practiced} von {k.students}</b> haben seit deiner letzten Stunde ({wdDate(k.sinceLesson.day)}) geübt.</>
      : <><b>{k.practicedLast7 ?? k.practiced} von {k.students}</b> haben in den letzten 7 Tagen geübt.</>}</p>
  );
}

/** offene Fragen der Schüler:innen einer Klasse (neu); null, solange sie laden. Im Überblick oben geladen, damit die Seite
 *  erst mit allen Quellen erscheint und „Jetzt wichtig“ nicht nachträglich wächst */
export function useClassQuestions(classId: string): number | null {
  const [questions, setQuestions] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    setQuestions(null);
    api.classReports({ classId, status: "neu" }).then((list) => { if (live) setQuestions(list.reports.length); }).catch(() => { if (live) setQuestions(0); });
    return () => { live = false; };
  }, [classId]);
  return questions;
}

export function ClassNow({ ls, classId, data, questions, loading = false, preset, onPreset, onRepeat, extra = [] }: {
  ls: ClassLernstand;
  classId: string;
  data: ClassProgress;
  /** offene Fragen (useClassQuestions), null = laden noch */
  questions: number | null;
  /** der gewählte Zeitraum lädt noch: graue Zeilen wie auf der Startseite (sonst stünden kurz die Fehler des alten Zeitraums da) */
  loading?: boolean;
  preset: RangePreset;
  onPreset: (value: RangePreset) => void;
  /** „Ansehen …“ am häufigen Fehler (Fenster bzw. Verteilen mit den Betroffenen) */
  onRepeat: (ref: ProblemRef) => void;
  /** weitere Einträge der App (z. B. Kurs-Level, in denen jemand hängt) */
  extra?: readonly NowEntry[];
}) {
  const k = ls.kennzahlen;
  // „Häufige Fehler“ des Lernstands (Merici Informatik hat die Ansicht nicht: dann öffnet der Titel das Wiederholen-Fenster)
  const errorsHref = (href as { lernstandErrors?: (id: string, blockIds?: readonly string[]) => string }).lernstandErrors;
  const short = shortNames(data.students);
  const full = new Map(data.students.map((st) => [st.id, st.name]));
  const shortOf = (kid: { studentId: string; name: string }) => short.get(kid.studentId) ?? kid.name;
  const all = data.students.map((st) => st.id);

  const entries: NowEntry[] = [...extra];
  if (questions) entries.push(questionEntry({ classId, count: questions, href: href.teacherQuestions(classId) }));
  const homework = (o: { key: string; title: string; due: string; who: readonly string[]; done: readonly string[]; href: string }) => {
    const missing = o.who.filter((id) => !o.done.includes(id));
    if (!missing.length) return;
    entries.push(homeworkEntry({
      key: o.key, classId, title: o.title, due: o.due, missing: missing.length, total: o.who.length, href: o.href,
      names: missing.map((id) => short.get(id) ?? "").filter(Boolean), tip: missing.map((id) => full.get(id) ?? "").filter(Boolean).join(", ") || undefined,
    }));
  };
  for (const a of data.assignments) {
    if (!inNowWindow(a.dueDate) || a.withdrawn) continue;
    const series = a.kind === "worksheet" && a.worksheetId;
    homework({ key: a.id, title: a.title, due: a.dueDate, who: a.recipients ?? all, done: a.doneBy, href: series ? href.teacherSeriesOverview(classId, a.worksheetId!) : href.teacherHomework(classId, a.id) });
  }
  for (const g of data.groups ?? []) {
    if (!inNowWindow(g.dueDate) || (g.partCount === 0 && g.withdrawnParts)) continue;
    homework({ key: "g" + g.id, title: g.title, due: g.dueDate, who: g.recipients ?? all, done: g.doneBy, href: g.kind === "plan" && g.sheetId ? href.teacherPlanOverview(classId, g.sheetId) : href.teacherClass(classId, "aufgaben") });
  }
  const seen = new Set<string>();
  const problems = ls.chapters.flatMap((c) => c.problems).filter((p) => (seen.has(p.blockId) ? false : (seen.add(p.blockId), true)));
  for (const p of problems) entries.push(problemEntry({ classId, blockId: p.blockId, title: p.title, kids: p.kids, why: problemWhy(p), href: errorsHref?.(classId, [p.blockId]), onRepeat: () => onRepeat(p) }));
  if (k.followUp.length) entries.push(followUpEntry({ classId, list: k.followUp, short: shortOf, href: href.lernstandKids(classId, "lange") }));
  if (k.newSure.names.length) entries.push(praiseEntry({ classId, names: k.newSure.names, short: shortOf, href: href.lernstandKids(classId, "loben"), button: <PraiseButton classId={classId} names={k.newSure.names} icon={false} /> }));

  const courses = extra.some((e) => e.kind === "kurs");

  return (
    <NowPanel
      entries={entries}
      loading={questions === null || loading}
      range={{ value: preset === "frei" ? "jahr" : preset, onChange: onPreset, yearFrom: ls.range.preset === "jahr" ? ls.range.from : undefined }}
      info={<InfoTip title="Jetzt wichtig" text={["Was in dieser Klasse jetzt Aufmerksamkeit braucht.", `Häufige Fehler: gewählter Zeitraum.${courses ? " „Hängt“ im Kurs: nicht geschafft, viele Abgaben oder alle Tipps benutzt, letzte Abgabe höchstens 14 Tage her." : ""}`]} />}
      empty="Gerade nichts Dringendes: keine fällige Hausaufgabe, alle üben."
    />
  );
}
