// „So sehen es die Schüler:innen“: wie das Verteilte auf der Startseite der Kinder erscheint – unter „Hausaufgaben“ (mit
// Termin, als To-do) oder unter „Zum Üben“ (freigegeben). Nur Anzeige, hängt allein an Auswahl und Einstellungen.
import { BookOpen, ChevronRight, ListChecks, ListOrdered } from "lucide-react";
import { locateBlock } from "@app/src/content";
import { CHILD_COUNTS, type DistributeRequest } from "@app/src/shared/api-types";
import { lessonDueText } from "../common";
import { blockPlace, blockTitle } from "@app/src/ui/Book";
import { plural } from "@app/src/ui/assign/catalog";
import { TeacherText } from "@app/src/ui/content/TeacherText";
import type { DistributeWhat } from "@app/src/ui/assign/AssignDialog";

function TodoCard({ place, title, meta, note }: { place: string; title: string; meta: string; note?: string }) {
  return (
    <div className="kids-card">
      <span className="kids-place">{place}</span>
      <strong className="kids-title">{title}</strong>
      <span className="kids-meta"><span className="todo-status open">offen</span>{meta}</span>
      {note && <span className="kids-note">„<TeacherText text={note} />“</span>}
      <span className="kids-button" aria-hidden="true">Los geht’s</span>
    </div>
  );
}

function PracticeRow({ icon, title, meta }: { icon: "book" | "series" | "plan"; title: string; meta: string }) {
  const Icon = icon === "series" ? ListOrdered : icon === "plan" ? ListChecks : BookOpen;
  return (
    <div className="kids-page">
      <Icon size={20} aria-hidden="true" className="practice-page-icon" />
      <span className="kids-page-text"><strong>{title}</strong><span className="kids-meta">{meta}</span></span>
      <ChevronRight size={18} aria-hidden="true" />
    </div>
  );
}

/** Freigaben erscheinen je Kapitel als eine Seite */
function releaseChapters(blockIds: readonly string[]) {
  const chapters = new Map<string, { title: string; count: number }>();
  for (const id of blockIds) {
    const location = locateBlock(id);
    if (!location) continue;
    const key = location.chapter.id;
    const entry = chapters.get(key) ?? { title: `Kapitel ${location.chapter.number}: ${location.chapter.title}`, count: 0 };
    entry.count++;
    chapters.set(key, entry);
  }
  return [...chapters.values()];
}

/** atLesson: alle gewählten Klassen haben Unterrichtsstunden – sonst sehen die Kinder nur „bis Di 29.9.“ */
export function KidsPreview({ what, request, atLesson, allGone = false }: { what: DistributeWhat; request: DistributeRequest; atLesson: boolean; /** alle Übungen dahinter zurückgezogen: Kinder sehen nichts */ allGone?: boolean }) {
  let body;
  if (allGone) {
    body = <span className="kids-hint">{request.mode === "release" ? "Die Schüler:innen sehen diese Freigabe nicht." : "Die Schüler:innen sehen diese Hausaufgabe nicht."}</span>;
  } else if (request.mode === "release") {
    let rows;
    if (what.type === "blocks") {
      const chapters = releaseChapters(what.blockIds);
      rows = (
        <>
          {chapters.slice(0, 2).map((chapter) => <PracticeRow key={chapter.title} icon="book" title={chapter.title} meta={plural(chapter.count, "Übung", "Übungen")} />)}
          {chapters.length > 2 && <span className="kids-more">+ {plural(chapters.length - 2, "weiteres Kapitel", "weitere Kapitel")}</span>}
        </>
      );
    } else if (what.type === "series") {
      rows = <PracticeRow icon="series" title={what.title} meta={`Aufgabenserie · ${plural(what.count, "Aufgabe", "Aufgaben")}`} />;
    } else {
      rows = <PracticeRow icon="plan" title={what.title} meta={`Trainingsplan · ${plural(what.entries, "Eintrag", "Einträge")}`} />;
    }
    body = (
      <>
        <span className="kids-heading">Von deiner Lehrkraft</span>
        {rows}
        <span className="kids-hint">Freiwillig, ohne Termin. Gilt, bis du „Nicht mehr anbieten“ wählst.</span>
      </>
    );
  } else {
    const due = lessonDueText(request.dueDate ?? null, atLesson);
    const tail = due ? ` · ${due}` : "";
    const count = request.count ?? 6;
    const tasks = request.countBy === "child" ? `${CHILD_COUNTS.slice(0, -1).join(", ")} oder ${CHILD_COUNTS.at(-1)} Aufgaben` : request.countBy === "min" ? `mind. ${count === 1 ? "1 Aufgabe" : `${count} Aufgaben`}` : count === 1 ? "1 Aufgabe" : `${count} Aufgaben`;
    const doneRule = request.countBy === "child" ? "wenn eine Runde mit der selbst gewählten Anzahl geschafft ist"
      : request.countBy === "min" ? `sobald mindestens ${count} Aufgaben geschafft sind (mehr ist erlaubt)`
      : "wenn eine Runde mit dieser Anzahl geschafft ist";
    let card;
    let hint: string;
    if (what.type === "blocks" && what.blockIds.length === 1) {
      const first = what.blockIds[0];
      card = <TodoCard place={blockPlace(first)} title={blockTitle(first)} meta={`${tasks}${tail}`} note={request.note} />;
      hint = `Erledigt, ${doneRule}.`;
    } else if (what.type === "blocks") {
      const n = what.blockIds.length;
      card = <TodoCard place="Hausaufgabe" title={request.title ?? what.label} meta={`${plural(n, "Übung", "Übungen")} · je ${tasks}${tail}`} note={request.note} />;
      hint = `Eine Karte. Jede Übung ist erledigt, ${doneRule}.`;
    } else if (what.type === "series") {
      card = <TodoCard place="Aufgabenserie" title={what.title} meta={`${plural(what.count, "Aufgabe", "Aufgaben")}${tail}`} note={request.note} />;
      hint = "Ein Durchgang. Erledigt, wenn die Serie einmal ganz bearbeitet ist.";
    } else {
      card = <TodoCard place="Trainingsplan" title={what.title} meta={`${plural(what.entries, "Eintrag", "Einträge")}${tail}`} note={request.note} />;
      hint = "Erledigt, wenn jeder Eintrag geschafft ist, mit der gewählten bzw. vorgegebenen Anzahl, bei „mindestens“ mit der Mindestzahl.";
    }
    body = (
      <>
        <span className="kids-heading">Hausaufgaben</span>
        {card}
        <span className="kids-hint">{hint}</span>
      </>
    );
  }
  return (
    <aside className="kids-preview" aria-label="So sehen es die Schüler:innen">
      <p className="kids-label">So sehen es die Schüler:innen</p>
      <div className="kids-screen">{body}</div>
    </aside>
  );
}
