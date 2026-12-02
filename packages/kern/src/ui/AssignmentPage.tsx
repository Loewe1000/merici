// Seite einer einzelnen Hausaufgabe bzw. Freigabe (eine Übung) im Reiter „Aufgaben“ der Klasse: oben die Bilanz
// (erledigt / angefangen / nur selbst gewählt / nicht begonnen) und der Stand der Klasse in dieser Übung, darunter die Kinder
// in zwei Gruppen – „Noch offen“ zuerst, dann „Erledigt“ – mit Fortschritt, Stand (Symbol + Stufenpunkte) und den
// Runden zum Aufklappen, darunter (je nach App) „Häufige Fehler in dieser Hausaufgabe“. Ersetzt den früheren Dialog „Stand: …“.
import { useEffect, useState, type ReactNode } from "react";
import { BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Copy, Eye, Hourglass, UserRound, UserX } from "lucide-react";
import { LEVEL_LABELS } from "@app/src/content";
import { hasLevels } from "@app/src/ui/LevelChoice";
import type { ClassProgress, StudentInfo } from "@app/src/shared/api-types";
import { shortNames } from "../shared/names";
import type { BlockStand } from "@app/src/shared/lernstand";
import { aufgaben, Dialog } from "./common";
import { href } from "@app/src/ui/router";
import { BackLink } from "./layout";
import { CLASS_TAB_LABEL } from "./classBack";
import { OutcomeLegend, prefetchRuns, StudentRuns } from "@app/src/ui/RunLog";
import { lernstandApi } from "./lernstand/api";
import { useRangePreset, wdm } from "./lernstand/parts";
import { KidBar, StageDots, StatusKey, StatusMark } from "./lernstand/Status";
import "./lernstand/lernstand.css";
import "./task.css";

type Item = ClassProgress["assignments"][number];
type State = "done" | "started" | "free" | "none";

const dueText = (due: string | null) => {
  if (!due) return "ohne Termin";
  const d = new Date(due + "T12:00:00");
  const days = Math.round((d.getTime() - new Date(new Date().toLocaleDateString("sv-SE") + "T12:00:00").getTime()) / 86_400_000);
  const when = wdm(due);
  return days < 0 ? `war bis ${when}` : days === 0 ? `bis heute (${when})` : days === 1 ? `bis morgen (${when})` : `bis ${when} · noch ${days} Tage`;
};

/** Kopf einer Detailseite im Reiter „Aufgaben“ (auch für Plan- und Serienübersicht) */
export function TaskHead({ classId, kicker, title, meta, actions, back }: { classId: string; kicker: ReactNode; title: string; meta?: ReactNode; actions?: ReactNode; /** anderer Rückweg als die Liste (z. B. Nachkorrektur → Test) */ back?: { href: string; label: string } }) {
  return (
    <div className="ls-kidhead task-head">
      <div className="ls-kidhead-main">
        <BackLink href={back?.href ?? href.teacherClass(classId, "aufgaben")} label={back?.label ?? CLASS_TAB_LABEL.aufgaben} />
        <span className="task-kicker">{kicker}</span>
        <h2 className="ls-kidhead-name">{title}</h2>
        {meta && <p className="ls-kidhead-meta">{meta}</p>}
      </div>
      {actions && <div className="ls-kidhead-actions">{actions}</div>}
    </div>
  );
}

/** Spaltenköpfe der Kinderliste: Hausaufgabe (was das Kind gemacht hat) und Lernstand (wie sicher es in der Übung ist) */
function HwHead() {
  return (
    <div className="hw-head" aria-hidden="true">
      <div className="hw-head-cols"><span>Name</span><span>Hausaufgabe</span><span /><span>Lernstand in der Übung</span></div>
      <span className="hw-head-link" />
    </div>
  );
}

export function AssignmentPage({ classId, item, students, progress, errors }: { classId: string; item: Item; students: StudentInfo[]; progress: ClassProgress["progress"];
  /** „Häufige Fehler in dieser Hausaufgabe“ (nur Apps mit gespeicherten Eingaben; steht unter „Noch offen“) */ errors?: ReactNode }) {
  const [preset] = useRangePreset();
  const [stand, setStand] = useState<BlockStand | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  // Hausaufgabe an einzelne Kinder: der Stand zählt nur die Empfänger
  const recipientKey = item.recipients ? item.recipients.join(",") : "";
  useEffect(() => {
    if (!item.blockId) return;
    lernstandApi.blockStand(classId, item.blockId, preset, recipientKey ? recipientKey.split(",") : undefined).then(setStand).catch(() => setStand(null));
  }, [classId, item.blockId, preset, recipientKey]);

  const short = shortNames(students);
  const kids = item.recipients ? students.filter((s) => item.recipients!.includes(s.id)) : students;
  const stateOf = (id: string): State => {
    if (item.doneBy.includes(id)) return "done";
    if ((item.tasksBy?.[id] ?? 0) > 0 || item.pausedBy?.[id]) return "started";
    if (item.blockId && (progress[id] ?? []).some((p) => p.blockId === item.blockId && p.attempts > 0)) return "free";
    return "none";
  };
  const count = (st: State) => kids.filter((k) => stateOf(k.id) === st).length;
  const done = count("done");
  const byName = (a: StudentInfo, b: StudentInfo) => a.name.localeCompare(b.name, "de");
  const rank: Record<State, number> = { none: 0, free: 1, started: 2, done: 3 };
  const openKids = kids.filter((k) => stateOf(k.id) !== "done").sort((a, b) => rank[stateOf(a.id)] - rank[stateOf(b.id)] || byName(a, b));
  const doneKids = kids.filter((k) => stateOf(k.id) === "done").sort(byName);
  const need = item.count;

  const row = (kid: StudentInfo) => {
    const st = stateOf(kid.id);
    const tasks = st === "done" ? Math.max(item.tasksBy?.[kid.id] ?? need, need) : item.tasksBy?.[kid.id] ?? 0;
    const paused = item.pausedBy?.[kid.id];
    const ls = stand?.students[kid.id];
    const label: Record<State, ReactNode> = {
      done: <><Check size={14} strokeWidth={3} aria-hidden="true" /> erledigt</>,
      started: paused && !item.tasksBy?.[kid.id] ? <>angefangen {wdm(new Date(paused.since).toLocaleDateString("sv-SE"))}</> : <>{tasks} von {item.countBy === "min" ? "mindestens " : ""}{aufgaben(need)}</>,
      free: <span>nur selbst gewählt</span>,
      none: <>noch nicht begonnen</>,
    };
    return (
      <li key={kid.id} className={"hw-row " + st + (open === kid.id ? " open" : "")}>
        <button type="button" className="hw-row-main" aria-haspopup="dialog" onClick={() => setOpen(kid.id)}>
          <span className="hw-name" title={kid.name}>{short.get(kid.id) ?? kid.name}</span>
          <span className={"hw-state " + st}>{label[st]}</span>
          <span className="hw-progress" aria-hidden="true">{st !== "done" && st !== "none" && st !== "free" && <span className="ls-hw-bar"><i style={{ width: `${Math.min(100, (tasks / Math.max(1, need)) * 100)}%` }} /></span>}</span>
          <span className="hw-stand">{ls ? <><StatusMark status={ls.status} /> {ls.status !== "offen" && stand && <StageDots levels={stand.levels} sure={ls.sure} compact />}</> : null}</span>
        </button>
        <a className="hw-kidlink" href={href.teacherStudent(classId, kid.id, "kapitel", "alle", { from: { kind: "aufgabe", id: item.id } })} aria-label={`${kid.name}: Seite der Schüler:in ansehen`}><UserRound size={14} aria-hidden="true" /> Schüler:in ansehen ›</a>
      </li>
    );
  };

  const [copied, setCopied] = useState(false);
  async function copyNames() {
    const text = openKids.map((k) => k.name).join("\n");
    try { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 2500); } catch { setCopied(false); }
  }

  const ordered = [...openKids, ...doneKids];
  const openIndex = ordered.findIndex((k) => k.id === open);
  const openKid = openIndex >= 0 ? ordered[openIndex] : null;
  // Nachbarkinder vorladen, damit das Blättern ohne Springen geht
  useEffect(() => {
    if (openIndex < 0) return;
    const target = item.kind === "worksheet" && item.worksheetId ? { worksheetId: item.worksheetId } : { blockId: item.blockId ?? "" };
    for (const k of [ordered[openIndex - 1], ordered[openIndex + 1]]) if (k) prefetchRuns(classId, k.id, target);
  });
  // Pfeiltasten blättern im Popup durch die Kinder
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable]")) return;
      const i = ordered.findIndex((k) => k.id === open);
      if (event.key === "ArrowRight" && i < ordered.length - 1) setOpen(ordered[i + 1].id);
      if (event.key === "ArrowLeft" && i > 0) setOpen(ordered[i - 1].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return (
    <div className="ls-embedded task-page">
      <TaskHead
        classId={classId}
        kicker="Hausaufgabe"
        title={item.title}
        meta={(
          <>
            <span><Clock size={14} aria-hidden="true" /> {dueText(item.dueDate)}</span>
            <span>{hasLevels(item.blockId) ? `Stufe ${LEVEL_LABELS[item.level]} · ` : ""}{item.countBy === "min" ? "mindestens " : ""}{aufgaben(need)}</span>
            {item.recipients && <span>nur für {item.recipients.length} {item.recipients.length === 1 ? "Schüler:in" : "Schüler:innen"}</span>}
            {item.note && <span className="task-note">„{item.note}“</span>}
          </>
        )}
        actions={item.blockId ? <a className="button secondary small" href={href.block(item.blockId, href.teacherHomework(classId, item.id))}><Eye size={17} aria-hidden="true" /> Übung ansehen ›</a> : undefined}
      />

      <div className="ls-two task-sum">
        <section className="ls-card">
          <div className="ls-hw-big"><b>{done}</b><span>von {kids.length} erledigt</span></div>
          <span className="ls-hw-bar task-bar"><i style={{ width: `${(done / Math.max(1, kids.length)) * 100}%` }} /></span>
          <ul className="ls-hw-counts-big">
            <li className="ok"><Check size={16} aria-hidden="true" /><b>{done}</b> erledigt</li>
            <li className="late"><Hourglass size={16} aria-hidden="true" /><b>{count("started")}</b> angefangen</li>
            <li><BookOpen size={16} aria-hidden="true" /><b>{count("free")}</b> nur selbst gewählt</li>
            <li className="missed"><UserX size={16} aria-hidden="true" /><b>{count("none")}</b> nicht begonnen</li>
          </ul>
        </section>
        <section className="ls-card">
          <h2 className="ls-card-title">{item.recipients ? (item.recipients.length === 1 ? "Stand der Schüler:in" : `Stand der ${item.recipients.length} Schüler:innen`) : "Stand in dieser Übung"}</h2>
          {stand ? <KidBar kids={stand.kids} /> : <p className="muted">–</p>}
        </section>
      </div>

      <section className="ls-card">
        <div className="ls-card-head">
          <h2 className="ls-card-title">Noch offen <span className="muted">({openKids.length})</span></h2>
          <div className="ls-card-aside">
            {openKids.length > 0 && <button type="button" className="button ghost small" onClick={copyNames}><Copy size={16} aria-hidden="true" /> {copied ? "Kopiert" : "Namen kopieren"}</button>}
            <StatusKey />
          </div>
        </div>
        {openKids.length ? <><HwHead /><ul className="hw-list">{openKids.map(row)}</ul>{count("free") > 0 && <p className="muted small-print">nur selbst gewählt: zählt nicht als Hausaufgabe</p>}</> : <p className="muted">Alle haben die Aufgabe erledigt.</p>}
      </section>
      {errors}
      {doneKids.length > 0 && (
        <section className="ls-card">
          <details className="hw-done" open={doneKids.length <= 12}>
            <summary className="ls-card-head"><h2 className="ls-card-title">Erledigt <span className="muted">({doneKids.length})</span></h2><ChevronDown size={18} aria-hidden="true" className="hw-done-chev" /></summary>
            <HwHead /><ul className="hw-list">{doneKids.map(row)}</ul>
          </details>
        </section>
      )}
      {openKid && (
        <Dialog
          title={openKid.name}
          subtitle={<><b className="dialog-pos">Schüler:in {openIndex + 1} von {ordered.length}</b> · {item.title} · ← → zum Blättern</>}
          wide
          onClose={() => setOpen(null)}
          actions={(
            <>
              <button type="button" className="button secondary" disabled={openIndex <= 0} onClick={() => setOpen(ordered[openIndex - 1].id)}><ChevronLeft size={18} aria-hidden="true" /> {openIndex > 0 ? ordered[openIndex - 1].name : "Zurück"}</button>
              <button type="button" className="button secondary" disabled={openIndex >= ordered.length - 1} onClick={() => setOpen(ordered[openIndex + 1].id)}>{openIndex < ordered.length - 1 ? ordered[openIndex + 1].name : "Weiter"} <ChevronRight size={18} aria-hidden="true" /></button>
            </>
          )}
        >
          <OutcomeLegend />
          <StudentRuns legend={false} assignmentId={item.id} classId={classId} studentId={openKid.id} {...(item.kind === "worksheet" && item.worksheetId ? { worksheetId: item.worksheetId } : { blockId: item.blockId ?? "" })} />
        </Dialog>
      )}
    </div>
  );
}
