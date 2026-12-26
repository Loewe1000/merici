// Die Seite eines Levels: holt Kartei und Stand, startet den Runner und zeigt TaskScreen. Eigenes Vollbild (ohne Kopfzeile
// der Schüler-Shell), der Weg zurück führt in die Kapitelübersicht.
import { lazy, Suspense } from "react";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { useKursMelden, type KursStelle } from "@schule/kern/src/ui/useKursMelden";
import { href, navigate } from "@app/src/ui/router";
import { ToastProvider } from "./ds";
import { applySubmit, useCourseData } from "./courseStore";
import { cardIdOfTask, chapterLabel, worldMeta, isPflicht, nextLevelAfter, positionOf } from "./model";
import { useCourseRunner } from "./useCourseRunner";
import { istBurgBereich } from "../../burg/ids";
import "./course.css";

const TaskScreen = lazy(() => import("./TaskScreen"));
/** Treibgut ist ein freies Spiel mit eigener Seite statt Aufgabe und Prüfung (docs/TREIBGUT.md). */
const Treibgut = lazy(() => import("../treibgut/Treibgut"));
/** Crypto-Castle läuft als eigene Seite; hier stehen Stand, Start und die Übersicht der Lehrkraft (packages/crypto-castle/README.md). */
const Burg = lazy(() => import("../burg/Burg"));

export default function LevelPage({ userId, taskId, lehrkraft = false }: { userId: string; taskId: string; lehrkraft?: boolean }) {
  // Stand nur beim ersten Öffnen holen; nach jeder Abgabe ergänzt ihn die Antwort des Servers.
  const { catalog, standing, error, reload } = useCourseData(userId, { refresh: false });
  const summary = catalog?.tasks.find((item) => item.id === taskId);
  if (error && (!catalog || !standing)) return <Frame><ErrorBox message={error} onRetry={reload} /></Frame>;
  if (!catalog || !standing) return <Frame><Loading /></Frame>;
  if (!summary) return <Missing text="Dieses Level gibt es nicht." />;
  const welt = cardIdOfTask(catalog, summary);
  const stelle = { id: welt, titel: worldMeta(welt).title, level: { id: summary.id, titel: summary.title } };
  if (summary.universe === "treibgut")
    return <div className="ui-root"><ToastProvider><Suspense fallback={<Frame><Loading /></Frame>}><Treibgut stelle={stelle} lehrkraft={lehrkraft} onBack={() => navigate(href.kurse())} /></Suspense></ToastProvider></div>;
  if (istBurgBereich(taskId))
    return <div className="ui-root"><ToastProvider><Suspense fallback={<Frame><Loading /></Frame>}><Burg key={taskId} stelle={stelle} bereich={taskId} titel={summary.title} lehrkraft={lehrkraft} onBack={() => navigate(href.kurseKapitel("burg", "welt-burg"))} /></Suspense></ToastProvider></div>;
  return <LevelRunner key={taskId} userId={userId} taskId={taskId} stelle={stelle} lehrkraft={lehrkraft} />;
}

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="ui-root"><main className="ui-page ui-page--narrow" id="main">{children}</main></div>;
}

function Missing({ text }: { text: string }) {
  return <Frame><div className="ui-notice ui-notice--info"><span>{text}</span></div><p><a className="ui-button ui-button--secondary" href={href.kurse()}>Zu den Kursen</a></p></Frame>;
}

function LevelRunner({ userId, taskId, stelle, lehrkraft }: { userId: string; taskId: string; stelle: Omit<KursStelle, "art">; lehrkraft: boolean }) {
  const { oeffne: melde, dialog } = useKursMelden(lehrkraft ? "lehrkraft" : "kind");
  const { catalog, standing } = useCourseData(userId, { refresh: false });
  const summary = catalog!.tasks.find((item) => item.id === taskId)!;
  const runner = useCourseRunner({ taskId, version: summary.version, userId, onResult: applySubmit });
  const world = cardIdOfTask(catalog!, summary);
  const position = positionOf(catalog!, summary);
  const back = () => navigate(summary.chapterId ? href.kurseKapitel(world, summary.chapterId) : href.kurse());
  const next = nextLevelAfter(catalog!, summary, standing!);
  const chapterTasks = catalog!.tasks.filter((item) => item.chapterId === summary.chapterId && isPflicht(item));
  const done = new Set(standing!.progress.filter((row) => row.completed).map((row) => row.taskId));
  const chapterDone = chapterTasks.length > 0 && chapterTasks.every((item) => done.has(item.id));

  if (runner.phase.kind === "locked") return <Missing text={runner.phase.message} />;
  if (runner.phase.kind === "error") return <Frame><ErrorBox message={runner.phase.message} onRetry={runner.reload} /></Frame>;
  if (!runner.screen) return <Frame><Loading text="Level lädt …" /></Frame>;
  return (
    <div className="ui-root">
      <ToastProvider>
        <Suspense fallback={<Frame><Loading text="Level lädt …" /></Frame>}>
          <TaskScreen
            {...runner.screen}
            pflicht={isPflicht(summary)}
            position={{ number: Math.max(1, position.number), total: Math.max(1, position.total) }}
            chapterTitle={chapterLabel(position.chapter)}
            worldName={worldMeta(world).title.replace(/^Nutrottos\s+/, "")}
            hasNext={!!next}
            chapterDone={chapterDone}
            onNext={() => navigate(next ? href.kursLevel(next.id) : href.kurseKapitel(world, summary.chapterId ?? ""))}
            onBack={back}
            backLabel="Kapitelübersicht"
            onReport={(stand, danach) => melde({ ...stelle, art: "kurs", stand }, danach)}
          />
        </Suspense>
        {dialog}
      </ToastProvider>
    </div>
  );
}
