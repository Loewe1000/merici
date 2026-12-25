// Kindersicht einer Klasse („So sieht es ein Kind“): lädt GET /api/classes/:id/preview/home und zeigt die vorhandene
// Kinder-Startseite (StudentHome) oder „Mein Fortschritt“ (MyProgressPage) mit einem NEUTRALEN Beispielkind der Klasse.
// Darüber eine feste Leiste mit Umschalter; es wird nichts gespeichert, und es läuft kein Abruf eines Kindes
// (Karten kommen fertig herein, pausierte Runden und Lob sind leer). Plan: packages/kern/docs/PLAN-KINDERSICHT.md.
import { useCallback, useEffect, useMemo, useState, type MouseEvent } from "react";
import { ArrowLeft, Eye } from "lucide-react";
import type { BlockProgress, StudentAssignment, User } from "../shared/api-types";
import type { ClassPreviewHome } from "@schule/kern/src/shared/class-preview";
import { api, errorMessage } from "../api";
import { ErrorBox, formatClassName, Loading } from "@schule/kern/src/ui/common";
import { KidNiveauProvider } from "@schule/kern/src/ui/niveau";
import { FreiRegelProvider } from "@schule/kern/src/ui/freiRegel";
import { KlassenKapitelVorschau } from "@schule/kern/src/ui/student/klassenkapitel";
import { blockPlace, blockTitle, StudentFreePracticePage, StudentHome, StudentHomeworkPage, StudentToPracticePage } from "./Book";
import { MyProgressPage } from "@schule/kern/src/ui/lernstand/MyProgress";
import { PreviewSheetPage } from "./Sheet";
import { GroupPage } from "./GroupPage";
import { MixPractice } from "./PlanView";
import { PracticeSession } from "@schule/kern/src/ui/player/Player";
import { isReady, type Level } from "../content";
import { PreviewSeries } from "./WorksheetPlay";
import { href, navigate, parseHash } from "./router";
import "@schule/kern/src/ui/home.css";

/**
 * Links, die in der Vorschau geöffnet werden dürfen: Üben, Kapitel und Übungsseiten (Lehrkraft-Ansicht, nur lesen,
 * speichert nichts). Pläne, Serien und Hausaufgaben öffnen als eigene Vorschauseite; Runden laufen als Lehrkraft ohne Zuweisung,
 * also ohne Speichern.
 */
const allowed = (target: string) => target.startsWith("#/ueben/") || target.startsWith("#/kapitel/") || target.startsWith("#/block/");
/** Unterseiten der Startseite: in der Vorschau als Lehrkraft-Seite (gleiche Daten, nichts wird gespeichert) */
const subpageOf = (target: string): "hausaufgaben" | "zum-ueben" | "frei-ueben" | null =>
  target === "#/hausaufgaben" ? "hausaufgaben" : target === "#/zum-ueben" ? "zum-ueben" : target === "#/frei-ueben" ? "frei-ueben" : null;
const BLOCKED_HINT = "Das lässt sich in der Vorschau nicht öffnen. Übungen, Kapitel, Pläne, Serien und Hausaufgaben gehen.";
const MIX_HINT = "Gemischte Zeilen lassen sich in der Vorschau nicht üben. Einzelne Übungen gehen.";

export type PreviewPage = "start" | "fortschritt" | "hausaufgaben" | "zum-ueben" | "frei-ueben" | "plan" | "serie" | "hausaufgabe" | "gruppe";

export function ClassPreviewPage({ teacher, classId, page = "start", item, count, level }: {
  /** angemeldete Lehrkraft: Hausaufgaben laufen als ihre Runde (speichert nichts) */
  teacher: User;
  classId: string;
  page?: PreviewPage;
  /** Plan, Serie, Hausaufgabe bzw. Hausaufgabe aus mehreren Teilen */
  item?: string;
  /** Hausaufgabe: gewählte Anzahl und Stufe */
  count?: number;
  level?: Level;
}) {
  const [data, setData] = useState<ClassPreviewHome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try { setData(await api.classPreviewHome(classId)); } catch (problem) { setError(errorMessage(problem)); }
  }, [classId]);
  useEffect(() => { void load(); }, [load]);
  // jede Vorschauseite beginnt oben (die Seite wird je Adresse neu eingehängt)
  useEffect(() => { window.scrollTo(0, 0); }, []);

  const klasse = data ? formatClassName(data.className) : "Klasse";
  const niveau = data?.niveau ?? null;
  const partial = useMemo(() => {
    const ids = new Set<string>();
    for (const item of data?.assignments ?? []) if (item.partial) ids.add(item.id);
    for (const group of data?.groups ?? []) if (group.partial) ids.add(group.id);
    return ids;
  }, [data]);
  // Beispielkind: fiktiver Name, Rolle Kind, keine Fortschritte (leeres Fortschritts-Array = „noch nichts gemacht“).
  // Auf der Fortschrittsseite schon vor der Antwort des Startbilds bereit (die Seite lädt ihre Daten selbst).
  const beispielkind: User | null = data ? {
    id: "kindersicht:" + data.classId,
    name: "Beispielkind",
    role: "student",
    classIds: [data.classId],
    grades: data.grades,
    ...(niveau ? { niveau } : {}),
    ...(data.freiUeben ? { freiUeben: data.freiUeben } : {}),
  } : page === "fortschritt" ? { id: "kindersicht:" + classId, name: "Beispielkind", role: "student", classIds: [classId], grades: [] } : null;
  // Tagesziele der laufenden Challenges (Lehrkraft-Info in der Leiste): Zahlen, die ein Kind nur als Balken sieht
  const tagesziele = useMemo(() => {
    const parts: string[] = [];
    for (const view of data?.cards.challenges ?? []) {
      const challenge = view.standing.challenge;
      if (challenge.state === "ended") continue;
      const unit = challenge.settings.unit === "tasks" ? "Aufgaben" : "Punkte";
      if (challenge.settings.dailyGoal !== undefined) {
        parts.push(`${challenge.settings.dailyGoal} ${unit} je Team`);
      } else {
        const goals = Object.values(view.standing.goals ?? {});
        const range = goals.length > 1 ? ` (je Team ${Math.min(...goals)} bis ${Math.max(...goals)})` : "";
        parts.push(`${challenge.settings.goalPerKid} ${unit} je Kind${range}`);
      }
    }
    return parts.length ? parts.join(" · ") : null;
  }, [data]);
  const pageText = page === "fortschritt" ? "„Mein Fortschritt“." : page === "hausaufgaben" ? "die Hausaufgaben." : page === "zum-ueben" ? "„Von deiner Lehrkraft“." : page === "frei-ueben" ? "„Frei üben“." : page === "plan" ? "einen Plan." : page === "serie" ? "eine Aufgabenserie." : page === "gruppe" || page === "hausaufgabe" ? "eine Hausaufgabe." : "die Startseite.";
  const isSubpage = page !== "start" && page !== "fortschritt";
  /** Plan aus den Vorschaudaten (Pläne und Kapitel-Freigaben der Klasse) */
  const planSheet = page === "plan" && item ? data?.sheets.find((entry) => entry.sheet.id === item)?.sheet ?? null : null;
  const startHref = href.teacherClassPreview(classId);
  const progressHref = href.teacherClassPreview(classId, "fortschritt");

  /** Klicks in der Vorschau: Übungen öffnen, alles andere nur ein kurzer Hinweis */
  const intercept = (event: MouseEvent<HTMLDivElement>) => {
    const anchor = (event.target as HTMLElement).closest?.("a[href]");
    if (!anchor) return;
    const target = anchor.getAttribute("href") ?? "";
    if (allowed(target)) return;
    // eigene Seiten der Vorschau (z. B. „Zurück“ aus einer Serie)
    if (target.startsWith("#/lehrkraft/")) return;
    if (target === "#/" || target === "#") {
      event.preventDefault();
      navigate(startHref);
      return;
    }
    const sub = subpageOf(target);
    if (sub) {
      event.preventDefault();
      navigate(href.teacherClassPreview(classId, sub));
      return;
    }
    // Pläne und Serien der Klasse: als Vorschauseite; Zeilen eines Plans öffnen das Üben der Lehrkraft (speichert nichts)
    const route = parseHash(target);
    if (route.name === "classSheet") {
      event.preventDefault();
      // Zeile ohne Übung in der Adresse („Üben“ an der nächsten Zeile): Übung aus dem Plan, wie ClassSheetEntry; gemischt = keine einzelne Übung
      const row = route.entry ? data?.sheets.find((entry) => entry.sheet.id === route.sheetId)?.sheet.sections[route.entry.s]?.items[route.entry.i] : undefined;
      const blockId = route.entry ? route.entry.blockId ?? (row && !row.mix && !row.worksheetId ? row.blockIds[0] ?? null : null) : route.blockId;
      const level = route.entry ? route.entry.level : route.level;
      if (blockId) navigate(href.practice(blockId, level ?? undefined));
      else if (route.entry || route.blockId) setHint(MIX_HINT);
      else navigate(href.teacherClassPreviewItem(classId, "plan", route.sheetId, undefined));
      return;
    }
    // Kurs aus einem Plan: Die Kursseite ist für Lehrkräfte selbst eine Vorschau
    if (route.name === "courseWorld" || route.name === "courseChapter" || route.name === "courseLevel") return;
    if (route.name === "assignment") {
      event.preventDefault();
      navigate(href.teacherClassPreviewHomework(classId, route.assignmentId, route.count, "level" in route ? route.level ?? null : null, undefined));
      return;
    }
    if (route.name === "group") {
      event.preventDefault();
      navigate(href.teacherClassPreviewItem(classId, "gruppe", route.groupId, undefined));
      return;
    }
    if (route.name === "series") {
      event.preventDefault();
      navigate(href.teacherClassPreviewItem(classId, "serie", route.worksheetId, undefined));
      return;
    }
    event.preventDefault();
    setHint(BLOCKED_HINT);
  };

  // Serie: ganzseitig wie eine Runde des Kindes (ohne Leiste, die den Kopf der Runde verdecken würde), gespielt ohne Speichern;
  // Schließen der Runde führt zurück in die Vorschau
  // Hausaufgabe: ganzseitig wie die Runde des Kindes; zurück zur Hausaufgabe aus mehreren Teilen bzw. zu den Hausaufgaben
  const homework = page === "hausaufgabe" && item ? data?.assignments.find((entry) => entry.id === item) ?? null : null;
  if (homework) {
    const exitHref = homework.groupId ? href.teacherClassPreviewItem(classId, "gruppe", homework.groupId, undefined) : href.teacherClassPreview(classId, "hausaufgaben", undefined);
    return <PreviewHomework teacher={teacher} classId={classId} assignment={homework} count={count} level={level} exitHref={exitHref} />;
  }
  if (page === "serie" && item) return <PreviewSeries classId={classId} worksheetId={item} exitHref={href.teacherClassPreview(classId, "zum-ueben", undefined)} />;

  return (
    <div className="preview-shell">
      <div className="preview-bar" role="region" aria-label="Vorschau">
        <span className="preview-bar-text">
          <Eye size={20} aria-hidden="true" />
          <span>Vorschau: So sieht ein Kind der {klasse} {pageText} Es wird nichts gespeichert.</span>
        </span>
        <span className="seg preview-tabs" role="tablist" aria-label="Seite der Vorschau">
          <a role="tab" aria-selected={page === "start" || isSubpage} className={page === "start" || isSubpage ? "on" : ""} href={startHref}>Startseite</a>
          <a role="tab" aria-selected={page === "fortschritt"} className={page === "fortschritt" ? "on" : ""} href={progressHref}>Mein Fortschritt</a>
        </span>
        {(data?.demo || page === "start") && data && <span className="preview-bar-note">Beispieldaten: erfundene Runden.</span>}
        {page === "start" && tagesziele && <span className="preview-bar-note">Tagesziel heute: {tagesziele}.</span>}
        {page === "start" && data && data.notShown.length > 0 && <span className="preview-bar-note">Noch nicht in der Vorschau: {data.notShown.join(", ")}.</span>}
        <a className="button secondary" href={href.teacherClass(classId)}><ArrowLeft size={18} aria-hidden="true" /> Schließen</a>
      </div>
      {hint && <p className="notice notice-info preview-hint" role="status">{hint}</p>}
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!data && !error && <div className="center-screen"><Loading /></div>}
      {beispielkind && (
        <div onClickCapture={intercept}>
          <KidNiveauProvider niveau={niveau}>
            <FreiRegelProvider regel={data?.freiUeben ?? null}>
              <KlassenKapitelVorschau classId={classId}>
              {page === "fortschritt"
                ? <MyProgressPage user={beispielkind} preview={{ classId }} />
                : data && page === "hausaufgaben" ? (
                  <StudentHomeworkPage user={beispielkind} assignments={data.assignments} groups={data.groups} progress={[] as BlockProgress[]} error={null} onRetry={() => void load()} preview />
                ) : data && page === "zum-ueben" ? (
                  <StudentToPracticePage user={beispielkind} sheets={data.sheets} series={data.series} progress={[] as BlockProgress[]} error={null} onRetry={() => void load()} preview />
                ) : data && page === "plan" ? (
                  planSheet ? <PreviewSheetPage sheet={planSheet} /> : <main className="page narrow"><p className="calm-note">Diesen Plan hat die Klasse gerade nicht.</p></main>
                ) : data && page === "gruppe" && item ? (
                  data.groups.some((entry) => entry.id === item)
                    ? <GroupPage groupId={item} group={data.groups.find((entry) => entry.id === item) ?? null} progress={[] as BlockProgress[]} preview />
                    : <main className="page narrow"><p className="calm-note">Diese Hausaufgabe hat die Klasse gerade nicht.</p></main>
                ) : data && page === "hausaufgabe" ? (
                  <main className="page narrow"><p className="calm-note">Diese Hausaufgabe hat die Klasse gerade nicht.</p></main>
                ) : data && page === "frei-ueben" ? (
                  <StudentFreePracticePage user={beispielkind} progress={[] as BlockProgress[]} preview />
                ) : data ? (
                  <StudentHome
                    user={beispielkind}
                    assignments={data.assignments}
                    groups={data.groups}
                    progress={[] as BlockProgress[]}
                    summary={data.summary ?? null}
                    sheets={data.sheets}
                    series={data.series}
                    error={null}
                    onRetry={() => void load()}
                    settled
                    preview={{ cards: data.cards, partial }}
                  />
                ) : null}
              </KlassenKapitelVorschau>
            </FreiRegelProvider>
          </KidNiveauProvider>
        </div>
      )}
    </div>
  );
}

/**
 * Eine Hausaufgabe in der Kindersicht: dieselbe Runde wie beim Kind (Anzahl, Stufe, Notiz, Serie, gemischt), aber ohne Zuweisung.
 * Übungen laufen als Runde der Lehrkraft (der Server speichert für Lehrkräfte nichts), gemischte Runden und Serien wie ein
 * öffentliches Blatt (es geht nichts an den Server).
 */
function PreviewHomework({ teacher, classId, assignment, count: chosenCount, level: chosenLevel, exitHref }: {
  teacher: User;
  classId: string;
  assignment: StudentAssignment;
  count?: number;
  level?: Level;
  exitHref: string;
}) {
  const back = <a className="back-link" href={exitHref}><ArrowLeft size={22} aria-hidden="true" /> Zurück</a>;
  if (assignment.kind === "worksheet") {
    if (!assignment.worksheetId) return <main className="page narrow">{back}<p className="calm-note">Diese Aufgabenserie gibt es gerade nicht.</p></main>;
    return <PreviewSeries classId={classId} worksheetId={assignment.worksheetId} exitHref={exitHref} level={chosenLevel ?? assignment.level} />;
  }
  // wie beim Kind: Anzahl aus der Adresse nur, wenn das Kind sie wählen darf
  const count = chosenCount && (assignment.countBy === "child" || assignment.countBy === "min") ? chosenCount : assignment.count;
  const fixed = assignment.levelBy === "fixed";
  if (assignment.mix && assignment.mix.length > 1) {
    return (
      <MixPractice
        user={null}
        blockIds={assignment.mix}
        title={assignment.title}
        place="Hausaufgabe"
        note={assignment.note}
        count={count}
        levelBy={assignment.levelBy ?? "child"}
        startLevel={fixed ? assignment.level : chosenLevel ?? assignment.level}
        autoStart={!!chosenLevel}
        examples={assignment.examples !== false}
        exitHref={exitHref}
      />
    );
  }
  if (!assignment.blockId || !isReady(assignment.blockId)) return <main className="page narrow">{back}<p className="calm-note">Für diese Übung gibt es gerade keine Aufgaben.</p></main>;
  return (
    <PracticeSession
      user={teacher}
      blockId={assignment.blockId}
      title={blockTitle(assignment.blockId)}
      place={blockPlace(assignment.blockId)}
      note={assignment.note}
      level={fixed ? assignment.level : chosenLevel ?? null}
      levelLocked={fixed}
      examples={assignment.examples !== false}
      preselect={assignment.level}
      count={count}
      progress={null}
      exitHref={exitHref}
    />
  );
}
