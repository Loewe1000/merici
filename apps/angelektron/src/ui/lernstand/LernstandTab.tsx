// Reiter „Lernstand“ der Klassenseite (PLAN-LERNSTAND-2): Kapitel · Raster · Schüler:innen · Fehler. Kapitel: Kapitel/Abschnitte
// mit einem Balken „Kinder je Stand“ („Jetzt wichtig“ und die Woche stehen auf der Klassen-Übersicht).
// Raster: Kinder × Übungen eines Kapitels, eine Zelle = Stand-Symbol + Stufenpunkte (→ Verlauf). Kinder: eine Zeile je
// Kind für ein Kapitel. Überall dieselben vier Stände mit Symbol und Wort.
import { wdDate } from "@schule/kern/src/shared/lessons";
import { shortNames } from "@schule/kern/src/shared/names";
import { useClassShortNames } from "@schule/kern/src/ui/kidNames";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { ArrowUp, Award, BookOpen, CalendarX, Check, ClipboardCheck, ChevronDown, ChevronRight, Clock, Eye, FileText, Flag, Grid3x3, History, Info, Lightbulb, MessageCircleQuestion, Rocket, Send, UserX, Users } from "lucide-react";
import type { ClassInfo, ClassProgress } from "../../shared/api-types";
import { getBlockDef, practiceNote } from "../../content";
import { levelWord } from "@schule/kern/src/ui/levelWord";
import { dayLabel, followUpWords, problemWhy, STATUS_LABEL, type ClassGrid, type ClassLernstand, type ClassStudents, type LsChapterRow, type LsClassTasks, type LsStatus, type BlockStand, type LsStudentRow, type ProblemDetail, type ProblemRef, type RangePreset } from "../../shared/lernstand";
import { api, errorMessage } from "../../api";
import { Dialog, ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { PraiseBatchDialog } from "@schule/kern/src/ui/PraiseBatchDialog";
import { dayText, PraiseDialog, useOnPraiseSent } from "@schule/kern/src/ui/Praise";
import { PRAISE_QUIET_DAYS } from "../../shared/praise";
import { href, type LernstandSub, type StudentTab } from "../router";
import { setCodec, useEntryState } from "@schule/kern/src/ui/returnTo";
import { assignableClasses, useDistribute } from "@schule/kern/src/ui/assign/useDistribute";
import { Empty } from "@schule/kern/src/ui/layout";
import { lernstandApi, exportUrls } from "./api";
import { CoverageButton, TipButton } from "@schule/kern/src/ui/lernstand/Trio";
import { ClassErrors } from "@schule/luecken/src/ui/lernstand/ClassErrors";
import { CourseLernstand } from "@schule/kurse/src/ui/teacher-course/CourseLernstand";
import { KidBar, StageDots, StatusKey, StatusMark } from "./Status";
import { HistoryDialog, StudentPage } from "./StudentPage";
import { Card, ExportMenu, NoticeChip, NoticeIcon, RANGE_LABEL, RangeSelect, SCOPE_NOW, useRangePreset, wdm } from "@schule/kern/src/ui/lernstand/parts";
import { Select } from "@schule/kern/src/ui/Select";
import { LiveDot, liveByStudent, useLive } from "@schule/kern/src/ui/live";
import type { LiveStudent } from "../../shared/api-types";
import { profil } from "@schule/kern/src/shared/profil";


/** Unterreiter des Lernstands (oben in der Klasse nur „Lernstand“, Wunsch Lehrkraft 28.10.) */
const LS_SUBS: { id: LernstandSub; label: string; icon?: ReactNode }[] = [
  { id: "kapitel", label: "Kapitel" },
  { id: "raster", label: "Raster" },
  { id: "kinder", label: "Schüler:innen" },
  { id: "fehler", label: "Fehler" },
  { id: "kurse", label: "Kurse", icon: <Rocket size={15} aria-hidden="true" /> },
];
const LAST_SUB = profil.storage.lernstandSub;
/** zuletzt genutzter Unterreiter – der Reiter „Lernstand“ öffnet ihn wieder */
export function lastLernstandSub(): LernstandSub {
  try { const v = localStorage.getItem(LAST_SUB); return LS_SUBS.some((item) => item.id === v) ? (v as LernstandSub) : "kapitel"; } catch { return "kapitel"; }
}

export function LernstandTab({ classId, classes, sub, world, student, data, canEdit, onImport, onReload }: {
  classId: string;
  classes: readonly ClassInfo[];
  sub: LernstandSub;
  /** Lernstand › Kurse: gewählter Kurs */
  world?: string;
  student?: { id: string; tab: StudentTab };
  data: ClassProgress;
  canEdit: boolean;
  onImport: () => void;
  /** Klassendaten neu laden (nach Änderungen auf der Seite einer Schüler:in) */
  onReload?: () => void;
}) {
  const [preset, setPreset] = useRangePreset();
  useEffect(() => { try { localStorage.setItem(LAST_SUB, sub); } catch { /* egal */ } }, [sub]);
  const [ls, setLs] = useState<ClassLernstand | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    setError(null);
    setRefreshing(true);
    try { setLs(await lernstandApi.classLernstand(classId, preset)); } catch (err) { setError(errorMessage(err)); } finally { setRefreshing(false); }
  }, [classId, preset]);
  useEffect(() => { void load(); }, [load]);
  useOnPraiseSent(classId, useCallback(() => void load(), [load]));
  const [chapter, setChapter] = useEntryState<string | null>("ls.chapter", null);
  const distribute = useDistribute({ classes: assignableClasses(classes, classId), backTo: null, onChanged: () => void load() });
  // Detailblatt öffnet sofort (Platzhalter), die Daten kommen nach
  const [problem, setProblem] = useState<{ ref: ProblemRef; detail: ProblemDetail | null; error: string | null } | null>(null);
  // offenes Detailblatt je Eintrag gemerkt: nach „Aufgabe ansehen“ und Zurück ist es wieder offen
  const [problemRef, setProblemRef] = useEntryState<ProblemRef | null>("ls.problem", null);
  useEffect(() => { if (problemRef) void openProblem(problemRef); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function openProblem(ref: ProblemRef) {
    setProblemRef(ref);
    setProblem({ ref, detail: null, error: null });
    try {
      const detail = await lernstandApi.problem(classId, ref.blockId, preset);
      setProblem((current) => (current?.ref.blockId === ref.blockId ? { ref, detail, error: null } : current));
    } catch (err) {
      setProblem((current) => (current?.ref.blockId === ref.blockId ? { ref, detail: null, error: errorMessage(err) } : current));
    }
  }

  if (data.students.length === 0) {
    return (
      <Empty icon={<Users size={28} />} title="Noch keine Schüler:innen in dieser Klasse." text="Sie erscheinen, sobald sie sich anmelden.">
        {canEdit && <button type="button" className="button secondary" onClick={onImport}>Klassenliste importieren …</button>}
      </Empty>
    );
  }
  const chapters = ls?.chapters ?? [];
  const shownChapter = chapter ?? ls?.currentChapter ?? null;
  // Kapitelwahl steht als Überschrift über Raster bzw. Kinderliste – dort, wo sie wirkt (nicht in der Werkzeugleiste)
  const chapterChooser = chapters.length > 0 ? (
    <Select
      size="sm"
      className="ls-select ls-chapter-select ls-title-select"
      aria-label="Kapitel"
      icon={<BookOpen size={18} />}
      value={shownChapter ?? ""}
      onChange={setChapter}
      options={chapters.map((c) => ({ value: c.key, label: `Kapitel ${c.number} · ${c.title}` }))}
    />
  ) : null;
  return (
    <div className="ls">
      {error && sub !== "kurse" && <ErrorBox message={error} onRetry={() => void load()} />}
      {!ls && !error && sub !== "kurse" && <Loading />}
      <div className="ls-toolbar">
        <nav className="ls-subnav" aria-label="Ansichten des Lernstands">
          {LS_SUBS.map((item) => (
            <a key={item.id} className={"ls-subtab" + (sub === item.id ? " on" : "")} href={href.lernstand(classId, item.id)} aria-current={sub === item.id && !student ? "page" : undefined}>{item.icon}{item.label}</a>
          ))}
        </nav>
        {sub !== "kurse" && <div className="ls-toolbar-right">
          <RangeSelect preset={preset} from={ls?.range.from} onChange={setPreset} />
          {!student && <ExportMenu
            pdfText={`Lernstand je Kapitel, Raster und Schüler:innen zum Ablegen oder Drucken · ${RANGE_LABEL[preset]}`}
            pdfUrl={(o) => exportUrls.classPdf(classId, preset, o.pseudo)}
            xlsxText="Mit Farben, festen Kopfzeilen und Filtern, für Excel, Numbers oder LibreOffice"
            xlsxUrl={(o) => exportUrls.classXlsx(classId, preset, o.pseudo)}
            csvText="Nur Zahlen, zum Weiterrechnen"
            csvOptions
            csvUrl={(o) => exportUrls.classCsv(classId, preset, o.level, o.pseudo)}
          />}
        </div>}
      </div>
      <div className={"ls-body" + (refreshing && ls ? " refreshing" : "")} aria-busy={refreshing || undefined}>
        {sub === "kapitel" && ls && (
          <ChapterTable ls={ls} onProblem={(ref) => void openProblem(ref)} />
        )}
        {sub === "fehler" && <ClassErrors classId={classId} classes={classes} preset={preset} canEdit={canEdit} />}
        {sub === "kurse" && <CourseLernstand classId={classId} world={world} canEdit={canEdit} />}
        {sub === "raster" && <GridView classId={classId} preset={preset} chapter={shownChapter} chooser={chapterChooser} />}
        {sub === "kinder" && student && <StudentPage classId={classId} studentId={student.id} tab={student.tab} classes={[...classes]} preset={preset} onChanged={onReload} />}
        {sub === "kinder" && !student && <StudentsTable classId={classId} preset={preset} chapter={shownChapter} chooser={chapterChooser} followUp={ls?.kennzahlen.followUp.map((f) => f.studentId) ?? []} />}
      </div>
      {problem && (
        <ProblemSheet
          ref_={problem.ref}
          classId={classId}
          detail={problem.detail}
          error={problem.error}
          canEdit={canEdit}
          onClose={() => { setProblem(null); setProblemRef(null); }}
          // Sprung zu einem Kind: Fenster zu, aber im Eintrag gemerkt – „Zurück“ öffnet es wieder
          onLeave={() => setProblem(null)}
          onRepeat={() => {
            const p = problem.detail;
            if (!p) return;
            setProblem(null);
            setProblemRef(null);
            // betroffene Kinder vorgewählt (Hausaufgabe an einzelne Kinder); ohne Betroffene: ganze Klasse
            distribute.open({ type: "blocks", blockIds: [p.blockId], label: `„${p.title}“` }, {
              classIds: [classId], note: practiceNote(getBlockDef(p.blockId), p.level),
              ...(p.studentIds?.length ? { studentIds: p.studentIds } : {}),
            });
          }}
        />
      )}
      {distribute.element}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Kennzahlen

/**
 * „Jetzt wichtig“ (Klassen-Übersicht, ClassOverview.tsx): was die Lehrkraft heute tun kann – häufige Fehler (Blatt mit Fehlern und betroffenen Kindern), Nachfragen,
 * Loben. Darunter in einer Zeile „letzte Woche geübt“. Unabhängig vom Zeitraum außer den häufigen Fehlern (die folgen dem Zeitraum).
 */
export function NowImportant({ ls, classId, data, preset, onProblem, onRepeat }: { ls: ClassLernstand; classId: string; data: ClassProgress; preset: RangePreset; onProblem: (ref: ProblemRef) => void; onRepeat: (ref: ProblemRef) => void }) {
  const k = ls.kennzahlen;
  const seen = new Set<string>();
  const allProblems = ls.chapters.flatMap((c) => c.problems).filter((p) => (seen.has(p.blockId) ? false : (seen.add(p.blockId), true))).sort((a, b) => b.kids - a.kids);
  const [allShown, setAllShown] = useState(false);
  const problems = allShown ? allProblems : allProblems.slice(0, 3);
  // offene Fragen der Kinder dieser Klasse (neu)
  const [questions, setQuestions] = useState(0);
  useEffect(() => {
    let live = true;
    api.classReports({ classId, status: "neu" }).then((list) => { if (live) setQuestions(list.reports.length); }).catch(() => { /* nur ein Hinweis */ });
    return () => { live = false; };
  }, [classId]);
  // Hausaufgaben, die heute oder in den nächsten 2 Tagen fällig sind (oder seit höchstens 2 Tagen vorbei) und noch fehlen
  const today = new Date().toLocaleDateString("sv-SE");
  const dayDiff = (due: string) => Math.round((Date.parse(due + "T12:00:00") - Date.parse(today + "T12:00:00")) / 86_400_000);
  // Kurznamen („Lea K.“), der volle Name steht im title
  const short = shortNames(data.students);
  const fullOf = new Map(data.students.map((st) => [st.id, st.name]));
  const nameOf = short;
  const dueSoon = data.assignments
    .filter((a) => a.dueDate && Math.abs(dayDiff(a.dueDate)) <= 2)
    .map((a) => {
      const who = a.recipients ?? data.students.map((st) => st.id);
      return { a, missing: who.filter((id) => !a.doneBy.includes(id)) };
    })
    .filter((x) => x.missing.length > 0)
    .sort((x, y) => (x.a.dueDate ?? "").localeCompare(y.a.dueDate ?? ""));
  const dueWords = (due: string) => { const n = dayDiff(due); return n < 0 ? `war fällig ${wdm(due)}` : n === 0 ? "heute fällig" : n === 1 ? "morgen fällig" : `fällig ${wdm(due)}`; };
  // höchstens 3 Kurznamen und „+N“; die volle Liste steht im Tooltip
  const kurz = (list: readonly string[], max = 3) => list.slice(0, max).join(", ") + (list.length > max ? ` +${list.length - max}` : "");
  const kidsNoun = (n: number) => `${n} ${n === 1 ? "Schüler:in" : "Schüler:innen"}`;
  const neverAll = k.followUp.every((f) => f.never);
  const followNames = k.followUp.map((f) => short.get(f.studentId) ?? f.name);
  const followTitle = k.followUp.length === 1
    ? `${neverAll ? "Nicht angemeldet" : "Länger nicht geübt"}: ${followNames[0]}`
    : `${k.followUp.length} ${neverAll ? "nicht angemeldet" : k.followUp.every((f) => !f.never) ? "länger nicht geübt" : "brauchen Nachfrage"}`;
  // alle Knöpfe als Umriss: nichts in „Jetzt wichtig“ ist ein Hauptknopf (der steht oben rechts: „Aufgabe verteilen …“)
  const btn = "button small secondary";
  const empty = !allProblems.length && !k.followUp.length && !k.newSure.kids && !dueSoon.length && !questions;
  return (
    <Card className="ls-now" title="Jetzt wichtig" scope={allProblems.length > 0 ? `${SCOPE_NOW} · Häufige Fehler: ${RANGE_LABEL[preset]}` : SCOPE_NOW} titleAside={<InfoTip title="Jetzt wichtig" text={["Häufiger Fehler: mehrere Schüler:innen kommen in einer Übung nicht weiter oder machen immer wieder denselben Fehler.", "Zählt im gewählten Zeitraum.", "Fragen, Hausaufgaben, Nachfragen und Lob: Stand heute.", `Lob: Schüler:innen, die seit ${wdm(k.newSure.since)} sicher geworden sind, deutlich besser wurden oder viel geübt haben.`, "Genaue Regel: im Glossar (?)."]} />}>
      {empty ? <p className="muted">Gerade nichts Dringendes: keine häufigen Fehler, keine fällige Hausaufgabe, alle üben.</p> : (
        <ul className="ls-now-list">
          {questions > 0 && (
            <li className="ls-now-item">
              <span className="ls-now-ico"><MessageCircleQuestion size={17} aria-hidden="true" /></span>
              <span className="ls-now-main"><a className="ls-now-title" href={href.teacherQuestions(classId)}>{questions} {questions === 1 ? "offene Frage" : "offene Fragen"}</a></span>
              <span className="ls-now-act"><a className={btn} href={href.teacherQuestions(classId)}>Lesen ›</a></span>
            </li>
          )}
          {dueSoon.map(({ a, missing }) => {
            const missingNames = missing.map((id) => nameOf.get(id) ?? "").filter(Boolean);
            return (
              <li key={a.id} className="ls-now-item">
                <span className="ls-now-ico due"><ClipboardCheck size={17} aria-hidden="true" /></span>
                <span className="ls-now-main">
                  <a className="ls-now-title" href={href.teacherHomework(classId, a.id)}>{a.title}</a>
                  <small title={missing.map((id) => fullOf.get(id) ?? "").filter(Boolean).join(", ")}>{dueWords(a.dueDate!)} · {missing.length} {missing.length === 1 ? "fehlt" : "fehlen"}: {kurz(missingNames)}</small>
                </span>
                <span className="ls-now-act"><a className={btn} href={href.teacherHomework(classId, a.id)}>Ansehen ›</a></span>
              </li>
            );
          })}
          {problems.map((p) => (
            <li key={p.blockId} className="ls-now-item">
              <span className="ls-now-ico problem"><Flag size={17} aria-hidden="true" /></span>
              <span className="ls-now-main">
                <button type="button" className="ls-now-title" onClick={() => onProblem(p)}>{p.title}</button>
                <small title={problemWhy(p)}>Häufiger Fehler · {p.kids} {p.kids === 1 ? "Kind" : "Kinder"}</small>
              </span>
              <span className="ls-now-act"><button type="button" className={btn} onClick={() => onRepeat(p)}>Wiederholen …</button></span>
            </li>
          ))}
          {allProblems.length > 3 && (
            <li className="ls-now-more"><button type="button" className="ls-glossary-btn" onClick={() => setAllShown(!allShown)}>{allShown ? "Weniger zeigen" : `Alle ${allProblems.length} zeigen`}</button></li>
          )}
          {k.followUp.length > 0 && (
            <li className="ls-now-item">
              <span className="ls-now-ico">{neverAll ? <UserX size={17} aria-hidden="true" /> : <Clock size={17} aria-hidden="true" />}</span>
              <span className="ls-now-main">
                <a className="ls-now-title" href={k.followUp.length === 1 ? href.teacherStudent(classId, k.followUp[0].studentId) : href.lernstand(classId, "kinder")}>{followTitle}</a>
                {k.followUp.length > 1 && <small title={k.followUp.map((f) => `${f.name} (${followUpWords(f)})`).join(", ")}>{kurz(followNames)}</small>}
              </span>
              <span className="ls-now-act"><a className={btn} href={k.followUp.length === 1 ? href.teacherStudent(classId, k.followUp[0].studentId) : href.lernstand(classId, "kinder")}>Ansehen ›</a></span>
            </li>
          )}
          {k.newSure.kids > 0 && (
            <li className="ls-now-item">
              <span className="ls-now-ico up"><Award size={17} aria-hidden="true" /></span>
              <span className="ls-now-main">
                <b>Lob: {kidsNoun(k.newSure.kids)}</b>
                <small title={k.newSure.names.map((n) => n.name).join(", ")}>{kurz(k.newSure.names.map((n) => short.get(n.studentId) ?? n.name), 3)}</small>
              </span>
              <span className="ls-now-act"><PraiseButton classId={classId} names={k.newSure.names} label="Loben …" /></span>
            </li>
          )}
        </ul>
      )}
      <p className="ls-now-foot">{k.sinceLesson
        ? <>Seit deiner letzten Stunde ({wdDate(k.sinceLesson.day)}) haben <b>{k.sinceLesson.practiced} von {k.students}</b> Schüler:innen geübt.</>
        : <>In den letzten 7 Tagen haben <b>{k.practicedLast7 ?? k.practiced} von {k.students}</b> Schüler:innen geübt.</>}</p>
    </Card>
  );
}

/** ⓘ mit kurzer Erklärung – je Zeile ein kurzer Satz (keine Textwand; genaue Regeln stehen im Glossar) */
export function InfoTip({ title, text }: { title: string; text: string | string[] }) {
  const lines = Array.isArray(text) ? text : [text];
  return (
    <TipButton className="ls-why" label={`${title}: ${lines.join(" ")}`} tip={{ title, compact: true, rows: lines.map((line) => ({ text: line })) }}>
      <Info size={15} aria-hidden="true" />
    </TipButton>
  );
}

// ---------------------------------------------------------------------------
// Kapitel-Tabelle

function ChapterTable({ ls, onProblem }: { ls: ClassLernstand; onProblem: (ref: ProblemRef) => void }) {
  const [open, setOpen] = useEntryState<ReadonlySet<string>>("ls.open", () => new Set(ls.currentChapter ? [ls.currentChapter] : []), setCodec);
  const toggle = (key: string) => setOpen((current) => { const next = new Set(current); if (next.has(key)) next.delete(key); else next.add(key); return next; });
  const [onlyHw, setOnlyHw] = useEntryState("ls.onlyHw", false);
  const shownChapters = onlyHw ? ls.chapters.filter((c) => c.homework?.open) : ls.chapters;
  if (!ls.chapters.length) return <Empty icon={<BookOpen size={28} />} title="Noch nichts verteilt oder geübt." text="Sobald die Klasse Übungen bekommt, erscheinen hier die Kapitel." />;
  const hwText = (h: LsChapterRow["homework"]) => (h?.open ? (h.due ? `Hausaufgabe bis ${wdm(h.due)}` : "Hausaufgabe ohne Termin") + (h.kids ? ` · ${h.kids === 1 ? "1 Schüler:in" : `${h.kids} Schüler:innen`}` : "") : null);
  return (
    <Card
      className="ls-chapters"
      title="Kapitel"
      scope={SCOPE_NOW}
      aside={<label className="ls-check ls-only-up"><input type="checkbox" checked={onlyHw} onChange={(event) => setOnlyHw(event.target.checked)} /> nur Kapitel mit offener Hausaufgabe</label>}
    >
      <p className="ls-cov-key"><StatusKey /></p>
      <div className="ls-ctable" role="table" aria-label="Kapitel und Abschnitte">
        <div className="ls-crow ls-chead" role="row">
          <span role="columnheader">Kapitel · Abschnitt</span>
          <span role="columnheader">Schüler:innen je Stand im Abschnitt <InfoTip title="Schüler:innen je Stand" text={["Jede Schüler:in zählt einmal, mit ihrem Stand im ganzen Kapitel bzw. Abschnitt.", "Einzelne Übungen siehe Raster.", "Stand heute."]} /></span>
        </div>
        {shownChapters.length === 0 && <p className="muted ls-empty-row">Gerade läuft in keinem Kapitel eine Hausaufgabe.</p>}
        {shownChapters.map((chapter) => {
          const isOpen = open.has(chapter.key);
          const blocks = chapter.blockIds.length;
          return (
            <div key={chapter.key} className={"ls-cgroup" + (isOpen ? " open" : "")} role="rowgroup">
              <div className="ls-crow ls-chap" role="row">
                <span role="cell" className="ls-cname">
                  <button type="button" className="ls-ctoggle" aria-expanded={isOpen} onClick={() => toggle(chapter.key)}>
                    <ChevronRight size={18} aria-hidden="true" className="ls-chev" />
                    <span>
                      <b>Kapitel {chapter.number} · {chapter.title}</b>
                      <small title="Verteilte Übungen. Frei geübte Übungen einzelner Schüler:innen stehen nur auf der Seite der Schüler:in.">{chapter.freeOnly ? `nur frei geübt · ${blocks} ${blocks === 1 ? "Übung" : "Übungen"}` : `${blocks} ${blocks === 1 ? "Übung" : "Übungen"} verteilt · ${chapter.sections.length} ${chapter.sections.length === 1 ? "Abschnitt" : "Abschnitte"}`}{hwText(chapter.homework) ? ` · ${hwText(chapter.homework)}` : ""}</small>
                    </span>
                  </button>
                </span>
                <span role="cell" className="ls-ctrio"><KidBar kids={chapter.kids} /></span>
              </div>
              {isOpen && chapter.sections.map((section) => (
                <div key={section.key} className={"ls-crow ls-sec" + (section.problems.length ? " flagged" : "")} role="row">
                  <span role="cell" className="ls-cname">
                    <span>
                      <b>{section.number ? `${section.number} ` : ""}{section.title}</b>
                      {!section.problems.length && section.hardInBlocks! > section.kids.hilfe && <small className="ls-hard-note"><Flag size={12} aria-hidden="true" /> {section.hardInBlocks} {section.hardInBlocks === 1 ? "Schüler:in" : "Schüler:innen"} in einer Übung noch schwierig</small>}
                      <small title="Verteilte Übungen. Frei geübte Übungen einzelner Schüler:innen stehen nur auf der Seite der Schüler:in.">{section.blockIds.length} {section.blockIds.length === 1 ? "Übung" : "Übungen"} verteilt{hwText(section.homework) ? ` · ${hwText(section.homework)}` : ""}</small>
                      {section.problems.length > 0 && (
                        <span className="ls-inline-problems">
                          {section.problems.map((p) => <button key={p.blockId} type="button" className="ls-inline-problem" title={`${p.title}: ${problemWhy(p)}`} onClick={() => onProblem(p)}><Flag size={13} aria-hidden="true" /> Häufiger Fehler: {p.title}</button>)}
                        </span>
                      )}
                    </span>
                  </span>
                  <span role="cell" className="ls-ctrio"><KidBar kids={section.kids} size="sm" /></span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/** „heute“, „gestern“, „vor 6 Tagen“, „vor 3 Wochen“ */
function agoText(iso: string): string {
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 86_400_000);
  return days <= 0 ? "heute" : days === 1 ? "gestern" : days < 14 ? `vor ${days} Tagen` : `vor ${Math.floor(days / 7)} Wochen`;
}

/** „Lob schicken …“: öffnet den Stapel-Dialog (Klassenseite und Startseite); `names` = Kinder mit Anlass aus „Loben“ */

export function PraiseButton({ classId, names, small = true, primary = false, label = "Lob schicken …" }: { classId: string; names: readonly { studentId: string; name: string; blocks: string[] }[]; small?: boolean; /** gefüllter Hauptknopf */ primary?: boolean; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={"button " + (primary ? "primary" : "secondary") + (small ? " small" : "")} title={`${names.length} ${names.length === 1 ? "Schüler:in" : "Schüler:innen"} mit Anlass`} onClick={() => setOpen(true)}><Award size={16} aria-hidden="true" /> {label}</button>
      {open && <PraiseBatchDialog classId={classId} startWith={names[0]?.studentId} onClose={() => setOpen(false)} />}
    </>
  );
}

/** „Häufige Fehler“ als Popup (Startseite): lädt die häufigsten Fehler; „Als Hausaufgabe wiederholen …“ über den Verteilen-Dialog */
export function ProblemPopup({ classId, problem, classes, onClose }: { classId: string; problem: ProblemRef; classes: readonly ClassInfo[]; onClose: () => void }) {
  const [detail, setDetail] = useState<ProblemDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const distribute = useDistribute({ classes: assignableClasses(classes, classId), backTo: null });
  const canEdit = assignableClasses(classes, classId).some((c) => c.id === classId);
  useEffect(() => {
    lernstandApi.problem(classId, problem.blockId, "jahr").then(setDetail).catch((err) => setError(errorMessage(err)));
  }, [classId, problem.blockId]);
  return (
    <>
      <ProblemSheet
        ref_={problem}
        classId={classId}
        detail={detail}
        error={error}
        canEdit={canEdit}
        onClose={onClose}
        onLeave={onClose}
        onRepeat={() => {
          if (!detail) return;
          distribute.open({ type: "blocks", blockIds: [detail.blockId], label: `„${detail.title}“` }, {
            classIds: [classId], note: practiceNote(getBlockDef(detail.blockId), detail.level),
            ...(detail.studentIds?.length ? { studentIds: detail.studentIds } : {}),
          });
        }}
      />
      {distribute.element}
    </>
  );
}

// ---------------------------------------------------------------------------
// Detailblatt „Häufige Fehler“ einer Übung

export function ProblemSheet({ ref_, classId, detail, error, canEdit, onClose, onLeave, onRepeat }: { ref_: ProblemRef; classId: string; detail: ProblemDetail | null; error: string | null; canEdit: boolean; onClose: () => void; /** Sprung zu einer Schüler:in */ onLeave: () => void; onRepeat: () => void }) {
  // Kurznamen der Klasse; bis die Klassenliste da ist, aus den betroffenen Kindern
  const kidNames = useClassShortNames(classId, detail?.kids);
  if (!detail) {
    return (
      <Dialog title={ref_.title} subtitle="Häufiger Fehler" onClose={onClose} wide>
        {error ? <ErrorBox message={error} /> : <Loading text="Die häufigsten Fehler werden geladen …" />}
      </Dialog>
    );
  }
  const hw = detail.homework?.open ? (detail.homework.due ? `Hausaufgabe bis ${wdm(detail.homework.due)}` : "Hausaufgabe ohne Termin") + (detail.homework.kids ? ` · ${detail.homework.kids === 1 ? "1 Schüler:in" : `${detail.homework.kids} Schüler:innen`}` : "") : null;
  return (
    <Dialog
      title={detail.title}
      subtitle={<>{detail.place}{hw ? ` · ${hw}` : ""}</>}
      onClose={onClose}
      wide
      actions={(
        <>
          <a className="button secondary" href={href.block(detail.blockId)}><Eye size={18} aria-hidden="true" /> Übung ansehen ›</a>
          {canEdit && <button type="button" className="button primary" onClick={onRepeat}><Send size={18} aria-hidden="true" /> Als Hausaufgabe wiederholen …</button>}
        </>
      )}
    >
      <p className="ls-sheet-kicker">Häufiger Fehler</p>
      {detail.homework?.open && canEdit && <p className="ls-sheet-warn"><Info size={16} aria-hidden="true" /> Diese Übung läuft schon als Hausaufgabe{detail.homework.due ? ` bis ${wdm(detail.homework.due)}` : ""}. „Als Hausaufgabe wiederholen“ stellt eine zweite, zusätzliche Hausaufgabe. Die laufende bleibt bestehen.</p>}
      <p className="ls-sheet-sentence">{detail.sentence}</p>
      {detail.kids && detail.kids.length > 0 && (
        <div className="ls-sheet-kids">
          <h3 className="ls-h3">Betroffene Schüler:innen ({detail.kids.length})</h3>
          <ul className="ls-kidlinks">
            {detail.kids.map((kid) => <li key={kid.id}><a href={href.teacherStudent(classId, kid.id)} onClick={onLeave} title={kid.name}>{kidNames.byId.get(kid.id) ?? kid.name} <ChevronRight size={15} aria-hidden="true" /></a></li>)}
          </ul>
        </div>
      )}
      <div className="ls-sheet-levels" role="table" aria-label="Schüler:innen je Stufe und Stand">
        <span className="ls-sheet-levels-head" role="row"><span role="columnheader">Stufe</span><span role="columnheader">Schüler:innen je Stand auf dieser Stufe</span></span>
        {([1, 2, 3] as const).filter((level) => detail.trio[level]).map((level) => (
          <span key={level} role="row" className={"ls-sheet-level" + (level === detail.level ? " hot" : "")}>
            <span role="cell">{levelWord(detail.blockId, level) || "alle"}{level === detail.level && detail.hot && <small>hier hakt es</small>}</span>
            <span role="cell">{(() => { const k = detail.trio[level]!; return k.sicher + k.weg + k.hilfe === 0 ? <span className="muted">noch nicht geübt</span> : <KidBar kids={k} size="sm" />; })()}</span>
          </span>
        ))}
      </div>
      <h3 className="ls-h3">Fehlerarten <InfoTip title="Fehlerarten" text={["Aus den letzten 4 Runden jeder Schüler:in.", "Zahlen: wie viele Schüler:innen · wie oft."]} /></h3>
      {!detail.mistakes.length && <p className="muted">Zu dieser Übung sind keine Fehlerarten gespeichert.</p>}
      <ul className="ls-mistakes">
        {detail.mistakes.map((m) => (
          <li key={m.code} className="ls-mistake">
            <div className="ls-mistake-head">
              <b>„{m.tag}“</b>
              <span className="muted">{m.kids} {m.kids === 1 ? "Schüler:in" : "Schüler:innen"} · {m.count}-mal</span>
            </div>
            {m.rule && <p className="ls-mistake-rule">{m.rule}</p>}
            {m.example && (
              <div className="ls-example">
                <ExampleText text={m.example.task} />
                {m.example.wrong && <p className="ls-example-answer">Eingabe <b className="ls-wrong">{m.example.wrong}</b>, richtig wäre <b className="ls-right">{m.example.right}</b></p>}
              </div>
            )}
            <p className="ls-names">{m.names.map(kidNames.byName).join(", ")}</p>
          </li>
        ))}
      </ul>
      {detail.others && detail.others.length > 0 && (
        <p className="ls-others">Weitere Schüler:innen mit eigenem Fehler: {detail.others.map((o) => `${kidNames.byName(o.name)} (${o.tag})`).join(", ")}</p>
      )}
      <p className="muted small-print">Beispiel aus dem Aufgabengenerator, nicht von einer Schüler:in. Namen alphabetisch.</p>
    </Dialog>
  );
}

/**
 * Beispielaufgabe lesbar: „| Tier | Anzahl | | Hund | 1 |“ (Tabelle aus dem Aufgabentext) als kleine Tabelle, eine
 * Liste „| Fisch | Pferd | …“ als umbrechende Kästchen; der Rest als Text.
 */
export function ExampleText({ text }: { text: string }) {
  const start = text.indexOf("|");
  if (start < 0) return <p className="ls-example-task">{text}</p>;
  const end = text.lastIndexOf("|");
  const before = text.slice(0, start).trim();
  const after = text.slice(end + 1).trim();
  const rows = text.slice(start, end + 1).split(/\|\s*\|/).map((row) => row.split("|").map((cell) => cell.trim()).filter(Boolean)).filter((row) => row.length);
  const table = rows.length > 1 && rows.every((row) => row.length === rows[0].length && row.length <= 4);
  return (
    <div className="ls-example-task">
      {before && <p>{before}</p>}
      {table ? (
        <table className="ls-example-table"><tbody>{rows.slice(0, 6).map((row, i) => <tr key={i}>{row.map((cell, j) => (i === 0 ? <th key={j}>{cell}</th> : <td key={j}>{cell}</td>))}</tr>)}</tbody></table>
      ) : (
        <p className="ls-example-chips">{rows.flat().slice(0, 24).map((cell, i) => <span key={i}>{cell}</span>)}</p>
      )}
      {after && <p>{after.replace(/…$/, "")}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Schüler:innen

type SortKey = "name" | "zuletzt" | "stand" | "aufgaben" | "ha";
/** Spalte und Richtung, z. B. "aufgaben:desc" */
type Sort = `${SortKey}:${"asc" | "desc"}`;
/** erste Richtung beim Antippen: das Auffällige zuerst */
const FIRST_DIR: Record<SortKey, "asc" | "desc"> = { name: "asc", zuletzt: "asc", stand: "asc", aufgaben: "desc", ha: "asc" };
/** schmale Ansicht: Sortierung mit Richtung in Worten */
const SORT_CHOICES: { value: Sort; label: string }[] = [
  { value: "name:asc", label: "Name A–Z" },
  { value: "name:desc", label: "Name Z–A" },
  { value: "zuletzt:asc", label: "Längste Pause zuerst" },
  { value: "zuletzt:desc", label: "Zuletzt geübt zuerst" },
  { value: "stand:asc", label: "Unterstützung zuerst" },
  { value: "stand:desc", label: "Sicherste zuerst" },
  { value: "ha:asc", label: "Hausaufgaben: wenigste erledigt" },
  { value: "ha:desc", label: "Hausaufgaben: meiste erledigt" },
  { value: "aufgaben:desc", label: "Aufgaben: meiste" },
  { value: "aufgaben:asc", label: "Aufgaben: wenigste" },
];
type KidFilter = "alle" | "loben" | "nachfragen";

function StudentsTable({ classId, preset, chapter, chooser, followUp }: { classId: string; preset: RangePreset; chapter: string | null; chooser: ReactNode; /** „Nachfragen“ (dieselbe Regel wie in „Jetzt wichtig“) */ followUp: readonly string[] }) {
  const [data, setData] = useState<ClassStudents | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sortRaw, setSort] = useEntryState<string>("ls.sort2", "name:asc");
  const sort = (/^(name|zuletzt|stand|aufgaben|ha):(asc|desc)$/.test(sortRaw) ? sortRaw : "name:asc") as Sort;
  const [sortKey, sortDir] = sort.split(":") as [SortKey, "asc" | "desc"];
  const [filter, setFilter] = useEntryState<KidFilter>("ls.kidFilter", "alle");
  const live = liveByStudent(useLive(classId));
  const load = useCallback(async () => {
    setError(null);
    try { setData(await lernstandApi.students(classId, preset, chapter)); } catch (err) { setError(errorMessage(err)); }
  }, [classId, preset, chapter]);
  useEffect(() => { void load(); }, [load]);
  // gerade gelobt: Haken und „Lob fällig“ sofort nachführen
  useOnPraiseSent(classId, useCallback(() => void load(), [load]));
  const rows = useMemo(() => {
    const list = [...(data?.students ?? [])];
    const byName = (a: LsStudentRow, b: LsStudentRow) => a.name.localeCompare(b.name, "de");
    // aufsteigend gedacht; „desc“ dreht nur den Hauptschlüssel, der Name bleibt A–Z
    const cmp: Record<SortKey, (a: LsStudentRow, b: LsStudentRow) => number> = {
      name: () => 0,
      zuletzt: (a, b) => (a.last ?? "").localeCompare(b.last ?? ""),
      stand: () => 0,
      aufgaben: (a, b) => a.tasks - b.tasks,
      ha: () => 0,
    };
    const sign = sortDir === "asc" ? 1 : -1;
    // Hausaufgaben: Anteil erledigter fälliger (aufsteigend = wenigste zuerst), gleich: mehr versäumte, dann mehr verspätete;
    // Kinder ohne fällige Hausaufgabe stehen in beiden Richtungen am Ende
    const hwShare = (r: LsStudentRow) => (r.homework.due ? r.homework.done / r.homework.due : null);
    const byHw = (a: LsStudentRow, b: LsStudentRow) => {
      const x = hwShare(a), y = hwShare(b);
      if (x === null || y === null) return x === y ? byName(a, b) : x === null ? 1 : -1;
      return sign * (x - y || b.homework.missed - a.homework.missed || b.homework.late - a.homework.late) || byName(a, b);
    };
    // Stand wie der Balken, den man sieht (Wunsch Lehrkraft 27.10.): aufsteigend = Unterstützung zuerst – wenig Grün (sicher),
    // bei gleichem Grün mehr Rot (noch schwierig), dann weniger Beige (auf dem Weg). Wer im Kapitel noch nichts geübt hat
    // (leerer Balken), steht in beiden Richtungen am Ende – das ist kein „wenig sicher“, sondern ein eigener Fall.
    const share = (r: LsStudentRow, k: "sicher" | "weg" | "hilfe") => (r.coverage.total ? r.coverage[k] / r.coverage.total : 0);
    const emptyBar = (r: LsStudentRow) => r.coverage.sicher + r.coverage.weg + r.coverage.hilfe === 0;
    const byStand = (a: LsStudentRow, b: LsStudentRow) => {
      if (emptyBar(a) || emptyBar(b)) return emptyBar(a) === emptyBar(b) ? byName(a, b) : emptyBar(a) ? 1 : -1;
      return sign * (share(a, "sicher") - share(b, "sicher") || share(b, "hilfe") - share(a, "hilfe") || share(a, "weg") - share(b, "weg")) || byName(a, b);
    };
    list.sort(sortKey === "ha" ? byHw : sortKey === "stand" ? byStand : (a, b) => (sortKey === "name" ? sign * byName(a, b) : sign * cmp[sortKey](a, b) || byName(a, b)));
    return list.filter((row) => (filter !== "loben" || row.up) && (filter !== "nachfragen" || followUp.includes(row.id)));
  }, [data, sortKey, sortDir, filter, followUp]);
  /** Spaltenkopf als Sortierknopf: erneut tippen dreht die Richtung */
  const sortBtn = (key: SortKey, label: string, title: string) => {
    const on = sortKey === key;
    const next: Sort = `${key}:${on ? (sortDir === "asc" ? "desc" : "asc") : FIRST_DIR[key]}`;
    return (
      <button type="button" className={"ls-sortbtn" + (on ? " on" : "")} aria-pressed={on} title={title} onClick={() => setSort(next)}>
        {label}<span aria-hidden="true">{on ? (sortDir === "asc" ? "▲" : "▼") : "↕"}</span>
      </button>
    );
  };
  const kidShort = useMemo(() => shortNames(data?.students ?? []), [data]);
  if (error) return <ErrorBox message={error} onRetry={() => void load()} />;
  if (!data) return <Loading />;
  const chapterLabel = data.chapter ? `Kapitel ${data.chapter.number}` : "Kapitel";
  return (
    <Card
      className="ls-kids"
      scope={`${SCOPE_NOW} · Aufgaben und Hausaufgaben: ${RANGE_LABEL[preset]}`}
      title={chooser ?? "Schüler:innen"}
      aside={(
        <span className="ls-sort-label">
          {/* schmal: Sortierung samt Richtung in einem Auswahlfeld (breit: Spaltenköpfe) */}
          <Select<Sort>
            size="sm"
            className="ls-select ls-sort-narrow"
            aria-label="Sortieren"
            value={sort}
            onChange={setSort}
            options={SORT_CHOICES}
          />
          <span className="muted ls-show-label">Zeigen</span>
          <Select<KidFilter>
            size="sm"
            className="ls-select"
            aria-label="Schüler:innen filtern"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "alle", label: `Alle Schüler:innen (${data.students.length})` },
              { value: "loben", label: `Lob fällig (${data.students.filter((r) => r.up).length})` },
              { value: "nachfragen", label: `Nachfragen (${followUp.length})` },
            ]}
          />
        </span>
      )}
    >
      <p className="ls-cov-key"><StatusKey glossary={false} /></p>
      <div className="ls-ktable" role="table" aria-label="Schüler:innen">
        <div className="ls-krow ls-khead" role="row">
          <span role="columnheader" className="ls-sortcol">{sortBtn("name", "Name", "Nach Name sortieren")} · {sortBtn("zuletzt", "zuletzt geübt", "Nach letzter Übung sortieren (längste Pause zuerst)")}</span>
          <span role="columnheader" className="ls-sortcol">{chapterLabel}: {sortBtn("stand", "Stand", "Wie der Balken: wenigste sichere Übungen zuerst (bei Gleichstand mehr noch schwierig); noch nichts geübt am Ende")}</span>
          <span role="columnheader" className="ls-hw-head">{sortBtn("ha", "Hausaufgaben", "Nach Anteil erledigter fälliger Hausaufgaben sortieren (wenigste zuerst; bei Gleichstand mehr versäumte, dann mehr verspätete)")}</span>
          <span role="columnheader">{sortBtn("aufgaben", "Aufgaben", "Nach bearbeiteten Aufgaben sortieren (meiste zuerst)")}</span>
          <span role="columnheader">Das fällt auf</span>
          <span role="columnheader" className="ls-kacts-head"><span className="visually-hidden">Aktionen</span></span>
        </div>
        {rows.map((row) => <StudentRow key={row.id} row={row} short={kidShort.get(row.id) ?? row.name} classId={classId} chapterLabel={chapterLabel} classTasks={data.classTasks} live={live.get(row.id)} />)}
        {rows.length === 0 && <p className="muted ls-empty-row">{filter !== "alle" ? "Niemand passt zu dieser Auswahl. „Alle Schüler:innen“ zeigt wieder alle." : "Keine Schüler:innen in dieser Klasse."}</p>}
      </div>
      <p className="ls-legend ls-krows-key">
        <span><ArrowUp size={14} aria-hidden="true" /> besser geworden</span>
        <span><Flag size={14} aria-hidden="true" /> häufiger Fehler</span>
        <span><Lightbulb size={14} aria-hidden="true" /> Tipp</span>
        <span><UserX size={14} aria-hidden="true" /> noch nie angemeldet</span>
        <span className="ls-hw-key">Hausaufgaben: x von y fälligen erledigt · <Clock size={12} aria-hidden="true" /> später · <CalendarX size={12} aria-hidden="true" /> versäumt</span>
      </p>
    </Card>
  );
}

/** ein Tabstopp je Zeile; Pfeil rechts/links wandert zu Trio, Hausaufgaben und Hinweis (Enter öffnet deren Tooltip) */
function rowKeys(event: ReactKeyboardEvent<HTMLDivElement>) {
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>(".ls-row-link, .ls-above button")];
  const index = items.indexOf(document.activeElement as HTMLElement);
  if (index < 0) return;
  event.preventDefault();
  items[(index + (event.key === "ArrowRight" ? 1 : items.length - 1)) % items.length]?.focus();
}

function StudentRow({ row, short, classId, chapterLabel, classTasks, live }: { row: LsStudentRow; /** Kurzname („Lea K.“); voller Name im title */ short: string; classId: string; chapterLabel: string; classTasks: LsClassTasks; /** übt gerade / eben online */ live?: LiveStudent }) {
  const hw = row.homework;
  const lastWeek = row.weeks[row.weeks.length - 1];
  const thisWeek = lastWeek ? lastWeek.homework + lastWeek.free : 0;
  const [praise, setPraise] = useState(false);
  // in der Ruhezeit gelobt: Haken am Lob-Knopf, Datum im Tooltip
  const praised = row.praisedAt && Date.now() - new Date(row.praisedAt).getTime() < PRAISE_QUIET_DAYS * 86_400_000 ? { day: dayText(row.praisedAt), ago: agoText(row.praisedAt) } : null;
  const praiseTitle = `${row.name} loben` + (row.up ? (praised ? ", besonderer Anlass" : ", Lob fällig") : "") + (praised ? `. Zuletzt gelobt ${praised.day}` : "");
  /** schmale Ansicht: Zeile aufgeklappt (Auffälliges, Aufgaben, Aktionen) */
  const [open, setOpen] = useState(false);
  // wie StatusTag: „sicher im Geübten“ (partial) zeigt das Zeichen „auf dem Weg“
  const shownStatus: LsStatus = row.partial ? "weg" : row.status;
  const statusWord = row.partial ? "sicher im Geübten" : STATUS_LABEL[row.status];
  // ein Tabstopp je Zeile: der Name ist ein Link über die ganze Zeile; Trio, HA und Hinweis bleiben antippbar (ohne Tabstopp)
  return (
    <div className={"ls-krow" + (row.hasLoggedIn ? "" : " never") + (open ? " open" : "")} role="row" onKeyDown={rowKeys}>
      <span role="cell" className="ls-kname">
        <a className="ls-row-link" href={href.teacherStudent(classId, row.id)} title={row.name}>{short}{live && <LiveDot s={live} />} <ChevronRight size={15} aria-hidden="true" /></a>
        <small>{!row.hasLoggedIn ? <span title="noch nie angemeldet"><UserX size={13} aria-label="noch nie angemeldet" /> noch nie</span> : row.last ? `zuletzt ${dayLabel(row.last)}` : "noch nicht geübt"}</small>
      </span>
      <span role="cell" className="ls-kstand ls-above">
        {/* nur Balken (Anteil) + Wort; die Zahlen stehen im Tooltip und in der Spalte „Aufgaben“ */}
        {/* obere Zeile: Stand-Symbol · Balken (Wort nur im title und für Vorleser); darunter „x von y verteilten sicher“ */}
        <span className="ls-kstand-top">
          {row.practiced > 0 && <span className={"ls-status " + shownStatus + (row.partial ? " partial" : "")}><StatusMark status={shownStatus} word={false} label={statusWord} /></span>}
          <CoverageButton coverage={row.coverage} trio={row.trio} partial={row.partial} tasks={row.tasks} classTasks={classTasks} title={`${row.name}, ${chapterLabel}`} tabIndex={-1} showText={false} />
        </span>
        {row.coverage.total > 0 && <small className="ls-kstand-mini" aria-hidden="true">{row.coverage.sicher}/{row.coverage.total} sicher</small>}
        {row.coverage.total > 0 && <small className="ls-kstand-sure" title="Nur verteilte Übungen; frei Geübtes steht auf der Seite der Schüler:in."><b>{row.coverage.sicher}</b> von {row.coverage.total} verteilten sicher</small>}
      </span>
      <span role="cell" className="ls-khw ls-above">
        <TipButton
          className="ls-hw-counts"
          tabIndex={-1}
          label={`Hausaufgaben: ${hw.done} von ${hw.due} erledigt, ${hw.late} später, ${hw.missed} versäumt, ${hw.early} vorzeitig erledigt, ${hw.running} noch offen`}
          tip={{ title: "Hausaufgaben", table: { head: [], rows: [{ label: "erledigt (fällig)", cells: [`${hw.done} von ${hw.due}`] }, { label: "davon später", cells: [String(hw.late)] }, { label: "versäumt", cells: [String(hw.missed)] }, { label: "vorzeitig erledigt", cells: [String(hw.early)] }, { label: "noch offen", cells: [String(hw.running)] }] }, compact: true }}
        >
          <span className="ls-hw-line">
            <span className={hw.due && hw.done === hw.due ? "ok" : ""}><span className="ls-hw-long"><b>{hw.done}</b> von {hw.due} erledigt</span><span className="ls-hw-short" aria-hidden="true"><b>{hw.done}</b>/{hw.due}<span className="ls-hw-sw"> erledigt</span></span></span>
            {hw.late > 0 && <span className="late"><Clock size={14} aria-hidden="true" />{hw.late}<span className="ls-hw-word">später</span></span>}
            {hw.missed > 0 && <span className="missed"><CalendarX size={14} aria-hidden="true" />{hw.missed}<span className="ls-hw-word">versäumt</span></span>}
          </span>
          {hw.early > 0 && <span className="early">+{hw.early} vorzeitig erledigt</span>}
        </TipButton>
      </span>
      <span role="cell" className="ls-ktasks" title={`${row.tasks} Aufgaben im Kapitel (Zeitraum), davon ${thisWeek} diese Woche (seit ${lastWeek ? dayLabel(lastWeek.start) : "Wochenbeginn"})`}>
        <b>{row.tasks} <span className="ls-ktasks-unit">gesamt</span></b>
        <small>diese Woche: {thisWeek}</small>
        {row.coverage.total > 0 && <small className="ls-ktasks-sure"><b>{row.coverage.sicher}</b> von {row.coverage.total} verteilten sicher</small>}
      </span>
      <span role="cell" className="ls-knotice ls-above">
        {/* Titel und „+n“ in einer Zeile, Übung darunter einzeilig (voller Text im Tooltip); ohne Hinweis nur „+n weitere“ */}
        {row.notice
          ? <NoticeChip notice={row.notice} tabIndex={-1} oneLine more={row.moreNotices ? { n: row.moreNotices, href: href.teacherStudent(classId, row.id), title: `${row.moreNotices} weitere ${row.moreNotices === 1 ? "Hinweis" : "Hinweise"} auf der Seite der Schüler:in` } : undefined} />
          : row.moreNotices ? <a className="ls-more-btn" href={href.teacherStudent(classId, row.id)} tabIndex={-1} title={`${row.moreNotices} weitere ${row.moreNotices === 1 ? "Hinweis" : "Hinweise"} auf der Seite der Schüler:in`}>+{row.moreNotices} weitere</a> : null}
      </span>
      {/* schmale Ansicht: Auffälliges als Symbol und Aufklappen (die ganze Zeile ist antippbar); breit nicht sichtbar */}
      {row.notice && <span className="ls-kchip" aria-hidden="true" title={row.notice.words}><NoticeIcon kind={row.notice.kind} /><span>{row.notice.words}</span></span>}
      <button type="button" className="ls-ktoggle" aria-expanded={open} aria-label={`${row.name}: Details ${open ? "zuklappen" : "aufklappen"}`} onClick={() => setOpen(!open)}>
        {row.notice && <NoticeIcon kind={row.notice.kind} />}
        <ChevronDown size={18} aria-hidden="true" className="ls-ktoggle-chev" />
      </button>
      {open && (
        <div className="ls-kdetail">
          {/* nur, was die Zeile nicht schon zeigt: Stand-Wort und „x von y sicher“ nur ganz schmal (dort zeigt die Zeile nur den
              Balken), Hausaufgaben nur die Einzelheiten neben „x/y erledigt“, Hinweise ohne den, der schon als Chip in der Zeile steht */}
          <section className="ls-kd-tile ls-kd-stand">
            <h4>Stand</h4>
            <p>{row.practiced > 0 ? <><span className={"ls-status " + shownStatus + (row.partial ? " partial" : "")}><StatusMark status={shownStatus} word={false} label={statusWord} /></span> {statusWord}</> : "noch nichts geübt"}{row.coverage.total > 0 && <small><b>{row.coverage.sicher}</b> von {row.coverage.total} verteilten sicher</small>}</p>
          </section>
          {(hw.late > 0 || hw.missed > 0 || hw.early > 0 || hw.running > 0) && (
            <section className="ls-kd-tile">
              <h4>Hausaufgaben</h4>
              <ul className="ls-kd-hw">
                {hw.late > 0 && <li className="late"><Clock size={14} aria-hidden="true" /><b>{hw.late}</b> später</li>}
                {hw.missed > 0 && <li className="missed"><CalendarX size={14} aria-hidden="true" /><b>{hw.missed}</b> versäumt</li>}
                {hw.early > 0 && <li className="early"><b>{hw.early}</b> vorzeitig erledigt</li>}
                {hw.running > 0 && <li className="running"><b>{hw.running}</b> noch offen</li>}
              </ul>
            </section>
          )}
          <section className="ls-kd-tile">
            <h4>Aufgaben</h4>
            <p className="ls-kd-big"><b>{row.tasks}</b> gesamt</p>
            <p><small>diese Woche: <b>{thisWeek}</b></small></p>
          </section>
          {(() => {
            const list = row.notices ?? (row.notice ? [row.notice] : []);
            if (!list.length) return null;
            return (
              <section className={"ls-kd-notices" + (list.length === 1 ? " only-first" : "")}>
                <h4>Das fällt auf</h4>
                <ul>
                  {list.map((n, i) => (
                    <li key={i} className={i === 0 ? "first" : undefined}><NoticeIcon kind={n.kind} /><span><b>{n.words}</b>{n.block && <small>{n.block}</small>}</span></li>
                  ))}
                </ul>
              </section>
            );
          })()}
          <div className="ls-kd-acts">
            {row.hasLoggedIn && <button type="button" className={"ls-kd-btn" + (row.up ? " up" : "")} onClick={() => setPraise(true)}><Award size={17} aria-hidden="true" /> Loben{praised && <small className="muted">gelobt {praised.ago}</small>}</button>}
            <a className="ls-kd-btn" href={href.teacherStudent(classId, row.id, "runden")}><History size={17} aria-hidden="true" /> Verlauf</a>
            <a className="ls-kd-btn" href={href.talkSheet(classId, row.id)}><FileText size={17} aria-hidden="true" /> Gesprächsbogen</a>
          </div>
        </div>
      )}
      {/* Aktionen je Zeile (nur Symbole): Loben – hervorgehoben bei Anlass –, Runden & Fehler, Gesprächsbogen */}
      <span role="cell" className="ls-kacts ls-above">
        {row.hasLoggedIn && (
          <button type="button" className={"ls-act" + (row.up ? " up" : "") + (praised ? " praised" : "")} tabIndex={-1} title={praiseTitle} aria-label={praiseTitle} onClick={() => setPraise(true)}>
            <Award size={18} aria-hidden="true" />
            {praised && <span className="ls-act-badge" aria-hidden="true"><Check size={10} strokeWidth={3.5} /></span>}
          </button>
        )}
        <a className="ls-act" href={href.teacherStudent(classId, row.id, "runden")} tabIndex={-1} title={`Runden & Fehler von ${row.name}`} aria-label={`Runden & Fehler von ${row.name}`}><History size={18} aria-hidden="true" /></a>
        <a className="ls-act" href={href.talkSheet(classId, row.id)} tabIndex={-1} title={`Gesprächsbogen für ${row.name}`} aria-label={`Gesprächsbogen für ${row.name}`}><FileText size={18} aria-hidden="true" /></a>
      </span>
      {praise && <PraiseDialog classId={classId} studentId={row.id} name={row.name} onClose={() => setPraise(false)} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Raster: Kinder × Übungen eines Kapitels

/** Raster-Tabelle mit Verlaufsrand rechts und Hinweis „→ weitere Übungen“, solange rechts noch Spalten verborgen sind */
export function GridScroll({ children, more: moreText = "weitere Übungen" }: { children: ReactNode; /** Wort im Hinweis, z. B. „weitere Aufgaben“ */ more?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setMore(element.scrollLeft + element.clientWidth < element.scrollWidth - 4);
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(element);
    if (element.firstElementChild) observer?.observe(element.firstElementChild);
    element.addEventListener("scroll", measure, { passive: true });
    return () => { observer?.disconnect(); element.removeEventListener("scroll", measure); };
  }, []);
  return (
    <div className={"ls-grid-scroll" + (more ? " more-right" : "")}>
      <div ref={ref} className="ls-grid-wrap">{children}</div>
      {more && <span className="ls-grid-more" aria-hidden="true">→ {moreText}</span>}
    </div>
  );
}

function GridView({ classId, preset, chapter, chooser }: { classId: string; preset: RangePreset; chapter: string | null; chooser: ReactNode }) {
  const [data, setData] = useState<ClassGrid | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<{ studentId: string; name: string; blockId: string; title: string } | null>(null);
  // Klick auf den Spaltenkopf: Stand der Klasse in dieser Übung
  const [standOf, setStandOf] = useState<{ blockId: string; title: string } | null>(null);
  const [onlyHard, setOnlyHard] = useEntryState("ls.grid.onlyHard", false);
  const [onlyHw, setOnlyHw] = useEntryState("ls.grid.onlyHw", false);
  // eingeklappte Abschnitte: je Schüler:in nur eine Sammelzelle (für den Überblick über die Abschnitte)
  const [folded, setFolded] = useEntryState<string[]>("ls.grid.folded", []);
  // Kapitel, in denen die frei geübten (nicht verteilten) Übungen ausgeklappt sind – standardmäßig eingeklappt
  const [freeOpen, setFreeOpen] = useEntryState<string[]>("ls.grid.free", []);
  const live = liveByStudent(useLive(classId));
  const kidShort = useMemo(() => shortNames(data?.students ?? []), [data]);
  const load = useCallback(async () => {
    setError(null);
    try { setData(await lernstandApi.grid(classId, preset, chapter)); } catch (err) { setError(errorMessage(err)); }
  }, [classId, preset, chapter]);
  useEffect(() => { void load(); }, [load]);
  if (error) return <ErrorBox message={error} onRetry={() => void load()} />;
  if (!data) return <Loading />;
  if (!data.chapter) return <Empty icon={<Grid3x3 size={28} />} title="Noch nichts verteilt oder geübt." text="Sobald die Klasse Übungen bekommt, erscheint hier das Raster." />;
  const chapterKey = data.chapter.key;
  const freeTotal = onlyHw ? 0 : data.sections.reduce((n, s) => n + (s.freeBlocks?.length ?? 0), 0);
  const showFree = freeTotal > 0 && freeOpen.includes(chapterKey);
  const toggleFree = () => setFreeOpen((list) => (list.includes(chapterKey) ? list.filter((k) => k !== chapterKey) : [...list, chapterKey]));
  type GBlock = (typeof data.sections)[number]["blocks"][number] & { free: boolean };
  // frei geübte Übungen an ihrer Stelle im Buch zwischen die verteilten einsortieren (nur ausgeklappt)
  const withFree = (s: (typeof data.sections)[number], own: GBlock[]): GBlock[] => {
    if (!showFree || !s.freeBlocks?.length) return own;
    const at = (after: string | null) => (s.freeBlocks ?? []).filter((f) => f.after === after).map((f): GBlock => ({ ...f, free: true }));
    return [...at(null), ...own.flatMap((b) => [b, ...at(b.id)])];
  };
  const sections = data.sections.map((s) => {
    const own = (onlyHw ? s.blocks.filter((b) => b.homework) : s.blocks).map((b): GBlock => ({ ...b, free: false }));
    const blocks = withFree(s, own);
    // Sammelspalte eines eingeklappten Abschnitts: verteilte Übungen sind Maßstab; nur ohne sie die frei geübten
    return { ...s, blocks, fold: own.length ? own : blocks, free: s.freeBlocks?.length ?? 0, folded: folded.includes(s.key) };
  }).filter((s) => s.blocks.length);
  const blocks = sections.flatMap((s) => s.blocks.map((b, i) => ({ ...b, first: i === 0 })));
  const toggle = (key: string) => setFolded((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));
  const allFolded = sections.every((s) => s.folded);
  const foldAll = () => setFolded(allFolded ? [] : sections.map((s) => s.key));
  // Spalten der Tabelle: offene Abschnitte je Übung, eingeklappte als eine Sammelspalte
  type Col = { kind: "block"; b: (typeof blocks)[number] } | { kind: "sec"; s: (typeof sections)[number] };
  const cols: Col[] = sections.flatMap((s): Col[] => (s.folded ? [{ kind: "sec", s }] : s.blocks.map((b, i) => ({ kind: "block", b: { ...b, first: i === 0 } }))));
  const students = [...data.students]
    .filter((st) => !onlyHard || blocks.some((b) => st.cells[b.id]?.status === "hilfe"))
    .sort((a, b) => Number(b.hasLoggedIn) - Number(a.hasLoggedIn) || a.name.localeCompare(b.name, "de"));
  const filters = (
    <span className="ls-sort2" role="group" aria-label="Filtern">
      <label className="ls-check ls-only-up"><input type="checkbox" checked={onlyHard} onChange={(event) => setOnlyHard(event.target.checked)} /> nur Schüler:innen mit „noch schwierig“</label>
      <label className="ls-check ls-only-up"><input type="checkbox" checked={onlyHw} onChange={(event) => setOnlyHw(event.target.checked)} /> nur Übungen mit offener Hausaufgabe</label>
    </span>
  );
  return (
    <Card className="ls-gridcard" scope={SCOPE_NOW} title={chooser ?? `Kapitel ${data.chapter.number} · ${data.chapter.title}`} aside={filters}>
      <p className="ls-cov-key"><StatusKey stages glossary={false} /> <InfoTip title="Raster" text={["Zelle: Stand der Schüler:in, darunter leicht · mittel · schwer (gefüllt = sicher).", "Grau-kursive Spalten: frei geübt (nicht verteilt). Zellen nur bei Schüler:innen mit Aufgaben im Zeitraum. Sie zählen nicht zum Stand von Kapitel und Schüler:in."]} /></p>
      <p className="ls-grid-hint">Spaltenkopf: Stand der Klasse · Zelle: Verlauf der Schüler:in · Abschnitt antippen: ein-/ausklappen <button type="button" className="link-button ls-g-foldall" onClick={foldAll}>{allFolded ? "Alle aufklappen" : "Alle einklappen"}</button>
        {freeTotal > 0 && <button type="button" className="link-button ls-g-freebtn" aria-pressed={showFree} title="Übungen dieses Kapitels, die nicht verteilt sind, aber von Schüler:innen frei geübt wurden, zählen nicht zum Stand" onClick={toggleFree}>{showFree ? `− frei geübt ausblenden` : `+ ${freeTotal} frei geübt`}</button>}
      </p>
      {blocks.length > 0 && students.length > 0 ? (
      <GridScroll>
        <table className="ls-grid">
          <thead>
            <tr>
              <th className="ls-g-name" />
              {sections.map((s) => (
                <th key={s.key} colSpan={s.folded ? 1 : s.blocks.length} className={"ls-g-sec" + (s.folded ? " folded" : "")}>
                  <button type="button" className="ls-g-secbtn" aria-expanded={!s.folded} title={`${s.number} ${s.title}`.trim() + (s.folded ? ", aufklappen" : ", einklappen")} onClick={() => toggle(s.key)}>
                    <ChevronRight size={14} aria-hidden="true" className="ls-chev" /><span className="ls-g-secname">{s.number && <b>{s.number}</b>} {!s.folded && s.title}</span>
                  </button>
                </th>
              ))}
            </tr>
            <tr>
              <th className="ls-g-name ls-g-kind" scope="col">Schüler:in</th>
              {cols.map((c) => c.kind === "sec" ? (
                <th key={c.s.key} scope="col" className="ls-g-col first ls-g-seccol">
                  <button type="button" className="ls-g-colbtn" title={`${c.s.number} ${c.s.title}, aufklappen`.trim()} onClick={() => toggle(c.s.key)}>
                    <span className="ls-g-colname">{c.s.title}</span>
                    <small className="ls-g-count">{c.s.fold.length} Üb.</small>
                  </button>
                </th>
              ) : (
                <th key={c.b.id} scope="col" className={"ls-g-col" + (c.b.first ? " first" : "") + (c.b.free ? " free" : "")}>
                  <button type="button" className="ls-g-colbtn" title={`${c.b.title}${c.b.free ? ", frei geübt (nicht verteilt)" : ""}, Stand der Klasse in dieser Übung`} onClick={() => setStandOf({ blockId: c.b.id, title: c.b.title })}>
                    <span className="ls-g-colname">{c.b.title}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {students.map((st) => (
              <tr key={st.id} className={st.hasLoggedIn ? "" : "never"}>
                <th scope="row" className="ls-g-name ls-live-name">
                  <a href={href.teacherStudent(classId, st.id)} title={st.name}>{kidShort.get(st.id) ?? st.name}{live.get(st.id) && <LiveDot s={live.get(st.id)!} />}</a>
                  <small>{st.hasLoggedIn ? STATUS_LABEL[st.status] : "noch nie angemeldet"}</small>
                </th>
                {cols.map((c) => {
                  if (c.kind === "sec") {
                    // Sammelzelle: ein Punkt je Übung in der Farbe des Stands
                    const states = c.s.fold.filter((b) => !b.free || st.cells[b.id]).map((b) => st.cells[b.id]?.status ?? "offen");
                    const sure = states.filter((x) => x === "sicher").length;
                    const label = `${st.name}, ${c.s.number} ${c.s.title}: ${sure} von ${states.length} sicher${states.includes("hilfe") ? ", etwas noch schwierig" : ""}`;
                    return (
                      <td key={c.s.key} className="ls-g-cell first ls-g-seccell">
                        <span className="ls-g-pips" role="img" aria-label={label} title={label}>{states.map((x, i) => <i key={i} className={"ls-g-pip " + x} />)}</span>
                      </td>
                    );
                  }
                  const b = c.b;
                  const cell = st.cells[b.id];
                  // frei geübt: nur Kinder mit Aufgaben im Zeitraum haben eine Zelle – sonst bleibt sie leer (kein „offen“-Kreis)
                  if (!cell) return <td key={b.id} className={"ls-g-cell free" + (b.first ? " first" : "")} />;
                  const label = `${st.name}, ${b.title}${b.free ? " (frei geübt)" : ""}: ${STATUS_LABEL[cell.status]}${cell.tasks ? `, ${cell.tasks} Aufgaben im Zeitraum` : ""}`;
                  return (
                    <td key={b.id} className={"ls-g-cell" + (b.first ? " first" : "") + (b.free ? " free" : "")}>
                      <button type="button" className={"ls-g-cellbtn " + cell.status} aria-label={label} title={label} onClick={() => setHistory({ studentId: st.id, name: st.name, blockId: b.id, title: b.title })}>
                        <StatusMark status={cell.status} word={false} size={cell.status === "hilfe" ? 24 : 20} />
                        {cell.status !== "offen" && <StageDots levels={b.levels} sure={cell.sure} compact />}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot className="ls-g-foot">
            <tr>
              <th scope="row" className="ls-g-name" title="Nur Schüler:innen, die die Übung geübt haben">sicher / geübt</th>
              {cols.map((c) => {
                if (c.kind === "sec") {
                  const sure = c.s.fold.reduce((n, b) => n + b.kids.sicher, 0);
                  const practiced = c.s.fold.reduce((n, b) => n + b.kids.sicher + b.kids.weg + b.kids.hilfe, 0);
                  const hard = c.s.fold.reduce((n, b) => n + b.kids.hilfe, 0);
                  return <td key={c.s.key} className="ls-g-sum first" title="sicher / geübt, über alle Übungen des Abschnitts">{sure}/{practiced}{hard > 0 && <small className="ls-g-hard"><b>!</b> {hard}</small>}</td>;
                }
                const b = c.b;
                const practiced = b.kids.sicher + b.kids.weg + b.kids.hilfe;
                return (
                  <td key={b.id} className={"ls-g-sum" + (b.first ? " first" : "") + (b.free ? " free" : "")} title={b.free ? `frei geübt (nicht verteilt): ${b.kids.sicher} sicher, ${b.kids.weg} auf dem Weg, ${b.kids.hilfe} noch schwierig, nur Schüler:innen mit Aufgaben im Zeitraum` : `${b.kids.sicher} sicher, ${b.kids.weg} auf dem Weg, ${b.kids.hilfe} noch schwierig, ${b.kids.offen} noch nicht geübt`}>
                    {b.kids.sicher}/{practiced}
                    {b.kids.hilfe > 0 && <small className="ls-g-hard" title={`${b.kids.hilfe} noch schwierig`}><b>!</b> {b.kids.hilfe}</small>}
                  </td>
                );
              })}
            </tr>
          </tfoot>
        </table>
      </GridScroll>
      ) : <p className="muted ls-empty-row">Nichts für diese Filter.</p>}
      {history && <HistoryDialog classId={classId} studentId={history.studentId} name={history.name} target={{ blockId: history.blockId, title: history.title }} onClose={() => setHistory(null)} />}
      {standOf && <BlockStandDialog classId={classId} preset={preset} target={standOf} names={new Map(data.students.map((st) => [st.id, kidShort.get(st.id) ?? st.name]))} onClose={() => setStandOf(null)} />}
    </Card>
  );
}

/** Stand der Klasse in einer Übung (Spaltenkopf im Raster): Kinder je Stand als Balken, darunter die Kinder nach Stand – Namen führen zur Kindseite */
export function BlockStandDialog({ classId, preset, target, names, onClose }: { classId: string; preset: RangePreset; target: { blockId: string; title: string }; names: ReadonlyMap<string, string>; onClose: () => void }) {
  const [stand, setStand] = useState<BlockStand | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { lernstandApi.blockStand(classId, target.blockId, preset).then(setStand).catch((err) => setError(errorMessage(err))); }, [classId, target.blockId, preset]);
  // das Auffällige zuerst: noch schwierig, auf dem Weg, noch nicht geübt, sicher
  const order: LsStatus[] = ["hilfe", "weg", "offen", "sicher"];
  return (
    <Dialog
      title={target.title}
      subtitle={`Stand der Klasse in dieser Übung · ${SCOPE_NOW}`}
      onClose={onClose}
      wide
      actions={<a className="button secondary" href={href.block(target.blockId)}><Eye size={18} aria-hidden="true" /> Übung ansehen ›</a>}
    >
      {error && <ErrorBox message={error} />}
      {!stand && !error && <Loading />}
      {stand && (
        <>
          <KidBar kids={stand.kids} />
          {order.map((status) => {
            const ids = [...names.keys()].filter((id) => stand.students[id]?.status === status).sort((a, b) => (names.get(a) ?? "").localeCompare(names.get(b) ?? "", "de"));
            if (!ids.length) return null;
            return (
              <section key={status} className="ls-standgroup">
                <h3 className="ls-h3"><StatusMark status={status} /> <span className="muted">· {ids.length} {ids.length === 1 ? "Schüler:in" : "Schüler:innen"}</span></h3>
                <ul className="ls-standlist">
                  {ids.map((id) => {
                    const entry = stand.students[id];
                    return (
                      <li key={id}>
                        <a href={href.teacherStudent(classId, id)}>{names.get(id)} <ChevronRight size={15} aria-hidden="true" /></a>
                        {status !== "offen" && <StageDots levels={stand.levels} sure={entry.sure} compact />}
                        <small>{entry.tasks > 0 ? `${entry.tasks} ${entry.tasks === 1 ? "Aufgabe" : "Aufgaben"}` : "keine Aufgabe im Zeitraum"}{entry.last ? ` · zuletzt ${dayLabel(entry.last)}` : ""}</small>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
          <p className="muted small-print">Stand heute. Die Aufgaben zählen im Zeitraum „{RANGE_LABEL[preset]}“.</p>
        </>
      )}
    </Dialog>
  );
}
