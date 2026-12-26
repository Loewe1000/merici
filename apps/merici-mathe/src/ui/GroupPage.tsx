// Schüler:in: eine Hausaufgabe aus mehreren Teilen (#/hausaufgabe/<id>) – mehrere Übungen (z. B. ein Kapitel) oder ein
// Trainingsplan. Aufgebaut wie der Plan (Überschriften, Hinweise, Einträge); je Eintrag „Wie viele?“ bzw. „Los“, nach
// dem Üben „6 geschafft“. Erledigt, wenn jeder Teil geschafft ist (gewählte bzw. vorgegebene Anzahl, bei „mindestens“
// die Mindestzahl).
import { useEffect, useState } from "react";
import { ArrowLeft, CircleCheck } from "lucide-react";
import type { BlockProgress, EntryRules, SheetItem, StudentGroup, StudentGroupPart } from "../shared/api-types";
import { api, ApiError, errorMessage } from "../api";
import { ErrorBox, lessonDueText, Loading } from "@schule/kern/src/ui/common";
import { href } from "./router";
import { PlanEntries, PlanProgress } from "./PlanView";
import { usePausedList } from "@schule/kern/src/ui/player/pause";
import { TeacherText } from "./content/TeacherText";
import { isReady } from "../content";
import { nurRaetsel } from "@schule/kern/src/shared/raetsel";
import { groupTitle } from "@schule/kern/src/ui/groupTitle";
import { useWorkshopPending, useWorkshopRefresh } from "@schule/luecken/src/ui/workshopLoader";

/** Teil zu einer Zeile: über die gespeicherte Stelle im Plan, sonst (ältere Hausaufgaben) über Übung bzw. Serie */
function partFor(group: StudentGroup, s: number, i: number, item: SheetItem, blockId: string | null): StudentGroupPart | undefined {
  if (item.kurs) return undefined; // Kurs: nur ein Link, zählt nicht zur Hausaufgabe
  if (item.worksheetId) return group.parts.find((part) => part.worksheetId === item.worksheetId);
  const id = blockId ?? item.blockIds[0];
  const atEntry = group.parts.filter((part) => part.entry?.[0] === s && part.entry?.[1] === i);
  if (item.mix) return atEntry.find((part) => part.mix) ?? group.parts.find((part) => part.mix && part.blockId === item.blockIds[0]);
  return atEntry.find((part) => part.blockId === id && !part.mix) ?? group.parts.find((part) => part.blockId === id && !part.mix);
}

const partRules = (part: StudentGroupPart): EntryRules => ({
  countBy: part.countBy ?? "teacher",
  count: part.count,
  levelBy: part.levelBy ?? "child",
  startLevel: part.level,
  ...(!part.mix && nurRaetsel(part.blockId ? [part.blockId] : null) ? { raetsel: true as const } : {}),
});

export function GroupPage({ groupId, group: initial, progress, preview = false }: { groupId: string; group: StudentGroup | null; progress: BlockProgress[] | null; /** Kindersicht der Lehrkraft: Daten kommen fertig herein, kein Abruf des Kindes */ preview?: boolean }) {
  const [group, setGroup] = useState<StudentGroup | null>(initial);
  const [state, setState] = useState<"ok" | "missing" | "unavailable" | { error: string }>("ok");
  const paused = usePausedList({ role: "student" });
  // Werkstatt-Übungen dieser Hausaufgabe kommen evtl. erst mit dem Werkstatt-Paket: bis dahin „Einen Moment …“ statt nur des bekannten Teils
  const workshopPending = useWorkshopPending();
  useWorkshopRefresh(group);
  const load = () => {
    api.myGroup(groupId)
      .then((next) => { setGroup(next); setState("ok"); })
      .catch((err) => setState(err instanceof ApiError && err.status === 404 ? (err.body?.unavailable ? "unavailable" : "missing") : { error: errorMessage(err) }));
  };
  // immer frisch laden: der Stand ändert sich mit jeder Runde
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (!preview) load(); }, [groupId]);
  const back = <a className="back-link" href={href.home()}><ArrowLeft size={22} aria-hidden="true" /> Zur Startseite</a>;
  if (state === "missing") return <main className="page narrow">{back}<p className="calm-note">Diese Hausaufgabe gibt es nicht mehr.</p></main>;
  if (state === "unavailable") return <main className="page narrow">{back}<p className="calm-note">Diese Hausaufgabe ist gerade nicht verfügbar.</p></main>;
  if (typeof state === "object" && !group) return <main className="page narrow">{back}<ErrorBox message={state.error} onRetry={load} /></main>;
  if (!group) return <main className="page narrow">{back}<Loading /></main>;

  const done = group.parts.filter((part) => part.done).length;
  const due = lessonDueText(group.dueDate, !!group.atLesson);
  const total = group.parts.length;
  // alle Teile sind Übungen, die gerade zurückgezogen sind (Aufgabenserien zählen nicht mit): vorübergehend nicht verfügbar
  const allGone = !workshopPending && total > 0 && group.parts.every((part) => !part.worksheetId && (part.mix?.length ? part.mix.every((id) => !isReady(id)) : !!part.blockId && !isReady(part.blockId)));
  if (allGone) return <main className="page narrow">{back}<h1 className="block-title">{groupTitle(group)}</h1><p className="calm-note">Diese Hausaufgabe ist gerade nicht verfügbar.</p><p><a className="button primary" href={href.home()}>Zur Startseite</a></p></main>;
  return (
    <main className="page sheet-page group-page kid-page">
      {back}
      <header className="sheet-head">
        <p className="sheet-subtitle">Hausaufgabe{due ? " · " + due : ""}{group.content.subtitle ? " · " + group.content.subtitle : ""}</p>
        <h1>{groupTitle(group)}</h1>
        {group.note && <p className="assignment-note">„<TeacherText text={group.note} />“</p>}
        {group.content.intro && <p className="sheet-intro"><TeacherText text={group.content.intro} /></p>}
        <PlanProgress done={done} total={total} gone={workshopPending ? 0 : group.content.sections.reduce((sum, section) => sum + section.items.filter((item) => item.kind !== "note" && !item.worksheetId && item.blockIds.length > 0 && !item.blockIds.some(isReady)).length, 0)}>
          {group.done && <span className="kid-meta good"><CircleCheck size={18} aria-hidden="true" /> erledigt</span>}
        </PlanProgress>
        {!group.done && total > 1 && <p className="muted small-print">Fertig, wenn alle {total} geschafft sind.</p>}
      </header>
      {workshopPending && group.parts.some((part) => (part.blockId && !isReady(part.blockId)) || part.mix?.some((id) => !isReady(id)))
        ? <Loading />
        : <PlanEntries
        sheet={{ rules: group.content.rules }}
        sections={group.content.sections}
        progress={progress}
        hideSingleHeading={group.title}
        rulesFor={(s, i, item, blockId) => { const part = partFor(group, s, i, item, blockId); return part ? partRules(part) : null; }}
        stateOf={(s, i, item, blockId) => {
          const part = partFor(group, s, i, item, blockId);
          return part ? { solved: part.solved ?? (part.done ? part.count : null), done: part.done } : null;
        }}
        pausedOf={(s, i, item, blockId) => { const part = partFor(group, s, i, item, blockId); return part ? paused.get("hw:" + part.assignmentId) : undefined; }}
        hrefOf={(s, i, item, blockId) => {
          const part = partFor(group, s, i, item, blockId);
          if (!part) return null;
          // ein Tipp: die Runde startet direkt (Anzahl und Stufe aus der Zeile)
          return (n, level) => href.assignment(part.assignmentId, part.kind === "worksheet" ? part.count : n, level ?? part.level);
        }}
      />}
    </main>
  );
}
