// Aufgabenserie (intern Übungsblatt) bearbeiten: für Kinder (Hausaufgabe oder freigegeben, mit Speichern) und
// öffentlich (#/blatt/<slug>, ohne Speichern).
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { getBlockDef, type Level } from "../content";
import { planEntryKey, type AppConfig, type BlockProgress, type TaskLog, type User, type Worksheet } from "../shared/api-types";
import { api, ApiError, errorMessage } from "../api";
import { ErrorBox, Loading, Logo } from "@schule/kern/src/ui/common";
import { PracticeRound, readRecent, RoundEnd, roundPause, roundSummary, SavedRoundEnd, writeRecent, type RoundCard, type RoundRecord, type SeriesPart } from "@schule/kern/src/ui/player/Player";
import { WorksheetSession, type WorksheetSnapshot } from "@schule/kern/src/ui/player/WorksheetSession";
import { PauseGate, pauseSource, type PausedRound, type Pauser } from "@schule/kern/src/ui/player/pause";
import { href } from "./router";
import { leaveTo } from "@schule/kern/src/ui/returnTo";
import { reloadWorkshopBlocks, useWorkshopHold, useWorkshopVersion, workshopFailed, workshopFresh } from "@schule/luecken/src/ui/workshopLoader";
import { WorkshopLoading } from "@schule/luecken/src/ui/WorkshopLoading";

const NOT_SAVED = "Ohne Anmeldung wird dein Stand nicht gespeichert.";
const recentUser = (user: User | null) => (user ? user.id : "public");

/**
 * Aufgaben von Übungen, die es gerade nicht gibt (zurückgezogene Werkstatt-Übungen), weglassen: Zwischenüberschriften
 * rücken nach, das Ergebnis der übrigen Aufgaben lässt sich speichern. "wait" = eine Werkstatt-Übung kann noch kommen
 * (der Server hat den Stand noch nicht geliefert).
 */
export function usePlayable(worksheet: Worksheet | null): Worksheet | "wait" | "failed" | null {
  const stand = useWorkshopVersion();
  const missing = !!worksheet && worksheet.items.some((item) => !getBlockDef(item.blockId));
  // gleiche Eingaben → dasselbe Objekt (sonst finge die Runde bei jedem Rendern neu an)
  return useMemo(() => {
    if (!worksheet) return null;
    if (!missing) return worksheet;
    // Der Abruf läuft noch (auch wenn er lange dauert): warten statt Übungen wegzulassen
    if (!workshopFresh()) return "wait";
    // Laden gescheitert: nicht stillschweigend ohne diese Übungen spielen lassen (der Neuversuch läuft im Hintergrund)
    if (workshopFailed()) return "failed";
    const keep = worksheet.items.map((item) => !!getBlockDef(item.blockId));
    const marks = worksheet.marks?.map((mark) => ({ ...mark, at: keep.slice(0, mark.at).filter(Boolean).length }));
    return { ...worksheet, items: worksheet.items.filter((_, index) => keep[index]), ...(marks ? { marks } : {}) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worksheet, missing, stand]);
}

/** Teile einer Serie aus den Zwischenüberschriften (vor der ersten Überschrift: ein Teil ohne Titel, falls Aufgaben) */
export function seriesParts(worksheet: Pick<Worksheet, "marks" | "items" | "title">): SeriesPart[] {
  const heads = (worksheet.marks ?? []).filter((mark) => mark.kind === "head" && mark.at < worksheet.items.length).sort((a, b) => a.at - b.at);
  if (!heads.length) return [];
  const starts = heads[0].at > 0 ? [{ at: 0, title: worksheet.title }, ...heads.map((head) => ({ at: head.at, title: head.text }))] : heads.map((head) => ({ at: head.at, title: head.text }));
  const unique = starts.filter((part, index) => index === 0 || part.at !== starts[index - 1].at);
  return unique.map((part, index) => ({ at: part.at, title: part.title, count: (unique[index + 1]?.at ?? worksheet.items.length) - part.at }));
}

/**
 * Ein Blatt durcharbeiten. user = null → öffentlich, nichts wird gesendet. Mit user (Schüler:in) wird das Ergebnis samt
 * Protokoll gespeichert und die Runde ist pausierbar. Die erste Zwischenkarte ist zugleich die Startseite der Serie.
 */
export function WorksheetPlay(props: Omit<Parameters<typeof WorksheetPlayBody>[0], "resume" | "pauser">) {
  const { worksheet } = props;
  const source = props.user ? pauseSource({ assignmentId: props.assignmentId, worksheetId: worksheet.id, sheetId: props.sheetId }) : null;
  return (
    <PauseGate<WorksheetSnapshot>
      user={props.user}
      source={source}
      kind="series"
      title={worksheet.title}
      place="Aufgabenserie"
      backHref={props.exitHref}
      valid={(state) => state.session.count === worksheet.items.length}
    >
      {(paused, pauser) => <WorksheetPlayBody {...props} resume={paused} pauser={pauser} />}
    </PauseGate>
  );
}

function WorksheetPlayBody({ worksheet, user, assignmentId, sheetId, exitHref, backLabel = "Zurück", onSaved, initialLevel = 1, resume, pauser }: {
  resume: PausedRound<WorksheetSnapshot> | null;
  pauser: Pauser | null;
  worksheet: Worksheet;
  user: User | null;
  /** Zeile eines freigegebenen Plans: der Plan (die Zeile ist die Serie selbst) – daraus folgt „geschafft“ im Plan */
  sheetId?: string | null;
  /** „Stufe wählt das Kind“: vorgewählte Stufe (Startstufe der Zuweisung) */
  initialLevel?: Level;
  onSaved?: (progress: BlockProgress) => void;
  assignmentId?: string | null;
  exitHref: string;
  backLabel?: string;
}) {
  useWorkshopHold(); // laufende Runde: der Werkstatt-Stand bleibt stehen, bis sie zu Ende ist
  // Startstufe der Serie (neuere Serien), sonst die der Zuweisung; ändern geht während der Runde über den Stufen-Chip
  const level = worksheet.startLevel ?? initialLevel;
  const parts = useMemo(() => seriesParts(worksheet), [worksheet]);
  const cards = (index: number): RoundCard[] | null => {
    const here = worksheet.marks?.filter((mark) => mark.at === index) ?? [];
    // Überschrift(en) zuerst, Text darunter – alles auf einer Karte
    const found: RoundCard[] = [...here.filter((mark) => mark.kind === "head"), ...here.filter((mark) => mark.kind === "note")];
    if (index !== 0) return found.length ? found : null;
    // Start der Serie: immer eine Karte (Titel, ggf. Einleitung)
    const head = found.some((card) => card.kind === "head") ? [] : [{ kind: "head" as const, text: worksheet.title }];
    const intro = worksheet.intro ? [{ kind: "note" as const, text: worksheet.intro }] : [];
    return [...head, ...found, ...intro];
  };
  const create = (startLevel: Level) => new WorksheetSession({ worksheet, level: startLevel, recentKeys: readRecent(recentUser(user), "blatt-" + worksheet.id) });
  const [session, setSession] = useState<WorksheetSession>(() => (resume
    ? new WorksheetSession({ worksheet, level: resume.state.startLevel ?? level, recentKeys: readRecent(recentUser(user), "blatt-" + worksheet.id), restore: resume.state.session })
    : create(level)));
  const [record, setRecord] = useState<RoundRecord | null>(null);
  const [round, setRound] = useState(0);
  const logRef = useRef<TaskLog[]>(resume?.state.logs ?? []);

  const start = (startLevel: Level) => {
    logRef.current = [];
    setSession(create(startLevel));
    setRecord(null);
    setRound((value) => value + 1);
  };
  const leave = () => {
    const target = new URL(exitHref, window.location.href);
    // öffentliches Blatt: „Zum Anfang“ startet wieder von vorn (gleiche Adresse)
    if (target.hash === window.location.hash) { start(level); return; }
    leaveTo(exitHref);
  };

  if (!record) {
    return (
      <PracticeRound
        key={round}
        source={session}
        title={worksheet.title}
        parts={parts.length > 1 ? parts : undefined}
        cards={cards}
        onQuit={leave}
        onLog={user ? (entry) => { logRef.current = [...logRef.current, entry]; } : undefined}
        onFinish={(result) => { pauser?.finished(); writeRecent(recentUser(user), "blatt-" + worksheet.id, session.askedKeys()); setRecord(result); }}
        pause={roundPause({
          pauser, resume, round, kind: "series", title: worksheet.title, count: session.count, leave,
          done: () => session.items.length, session: () => session.snapshot(), logs: () => logRef.current, extra: () => ({ startLevel: session.startLevel }),
        })}
      />
    );
  }

  const summary = roundSummary(record, { title: worksheet.title, parts, withLevels: !!session.setLevel });
  const again = () => start(session.setLevel ? (session.items.at(-1)?.level ?? level) : level);

  if (!user) {
    return (
      <RoundEnd summary={summary} onAgain={again} onDone={leave} doneLabel={backLabel}>
        <p className="save-note">{NOT_SAVED}</p>
      </RoundEnd>
    );
  }
  return (
    <SavedRoundEnd
      key={round}
      user={user}
      result={{
        kind: "worksheet",
        worksheetId: worksheet.id,
        level: session.startLevel,
        assignmentId: assignmentId ?? null,
        ...(sheetId && !assignmentId ? { sheetId, entryKey: planEntryKey({ worksheetId: worksheet.id, blockIds: [] }, null) } : {}),
        items: [...session.items],
        log: logRef.current.length === session.items.length ? [...logRef.current] : undefined,
        ...(record.mistakes.length ? { mistakes: record.mistakes.slice(0, 5) } : {}),
      }}
      summary={summary}
      onSaved={onSaved}
      onAgain={again}
      onDone={leave}
    />
  );
}

/** Aufgabenserie laden (Schüler:in): als Hausaufgabe (assignmentId) oder freigegeben (ohne) */
export function WorksheetAssignment({ user, worksheetId, assignmentId, sheetId, onSaved, level = 1, exitHref = href.home(), fetch }: {
  /** null = Kindersicht der Lehrkraft: spielen ohne Speichern (wie öffentlich) */
  user: User | null;
  worksheetId: string;
  assignmentId: string | null;
  sheetId?: string | null;
  onSaved?: (progress: BlockProgress) => void;
  /** Startstufe der Zuweisung */
  level?: Level;
  exitHref?: string;
  /** anderer Abruf als GET /api/worksheets/:id (Kindersicht: Serie der Klasse) */
  fetch?: () => Promise<Worksheet>;
}) {
  const [loaded, setWorksheet] = useState<Worksheet | null>(null);
  const worksheet = usePlayable(loaded);
  const [error, setError] = useState<string | null>(null);
  const load = () => {
    setError(null);
    (fetch ? fetch() : api.worksheet(worksheetId)).then(setWorksheet).catch((err) => setError(errorMessage(err)));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [worksheetId]);
  const back = <a className="back-link" href={exitHref}><ArrowLeft size={22} aria-hidden="true" /> Zurück</a>;
  if (error) return <main className="page narrow">{back}<ErrorBox message={error} onRetry={load} /></main>;
  if (worksheet === "failed") return <main className="page narrow">{back}<ErrorBox message="Die Übungen konnten nicht geladen werden." onRetry={() => void reloadWorkshopBlocks()} /></main>;
  if (!worksheet || worksheet === "wait") return <div className="center-screen"><WorkshopLoading /></div>;
  if (worksheet.items.length === 0) {
    return <main className="page narrow">{back}<p className="calm-note">{loaded && (loaded.items.length > 0 || (loaded.withdrawn ?? 0) > 0) ? "Gerade gibt es in dieser Aufgabenserie nichts zu üben." : "In dieser Aufgabenserie sind noch keine Aufgaben."}</p></main>;
  }
  return <WorksheetPlay worksheet={worksheet} user={user} assignmentId={assignmentId} sheetId={sheetId} exitHref={exitHref} onSaved={onSaved} initialLevel={level} />;
}

/**
 * Freigegebene Aufgabenserie (Schüler:in, „Zum Üben“ bzw. aus einem Trainingsplan): freiwillig, Ergebnis wird
 * gespeichert; aus einem Plan (sheetId) zählt die Runde als Zeile des Plans.
 */
export function ReleasedSeries({ user, worksheetId, sheetId, exitHref, onSaved }: { user: User; worksheetId: string; sheetId?: string | null; exitHref: string; onSaved?: (progress: BlockProgress) => void }) {
  return <WorksheetAssignment user={user} worksheetId={worksheetId} assignmentId={null} sheetId={sheetId} exitHref={exitHref} onSaved={onSaved} />;
}

/**
 * Kindersicht der Lehrkraft: Aufgabenserie, wie ein Kind der Klasse sie bekommt; gespielt wird ohne Speichern (wie ein
 * öffentliches Blatt), es geht nichts an den Server.
 */
export function PreviewSeries({ classId, worksheetId, exitHref, level }: { classId: string; worksheetId: string; exitHref: string; /** Startstufe (Serie als Hausaufgabe) */ level?: Level }) {
  return <WorksheetAssignment user={null} worksheetId={worksheetId} assignmentId={null} exitHref={exitHref} {...(level ? { level } : {})} fetch={() => api.classPreviewSeries(classId, worksheetId)} />;
}

/** Öffentliches Blatt (#/blatt/<slug>) – ohne Anmeldung, ohne Speichern */
export function PublicWorksheet({ slug, config, user }: { slug: string; config: AppConfig | null; user: User | null | undefined }) {
  const [state, setState] = useState<{ status: "loading" } | { status: "ok"; worksheet: Worksheet } | { status: "missing" } | { status: "error"; message: string }>({ status: "loading" });
  const load = () => {
    setState({ status: "loading" });
    api.publicWorksheet(slug)
      .then((worksheet) => setState({ status: "ok", worksheet }))
      .catch((error) => setState(error instanceof ApiError && (error.status === 404 || error.status === 403) ? { status: "missing" } : { status: "error", message: errorMessage(error) }));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [slug]);
  if (state.status === "ok" && state.worksheet.items.length > 0) {
    return <WorksheetPlay worksheet={state.worksheet} user={null} exitHref={href.worksheetPublic(slug)} backLabel="Zum Anfang" />;
  }
  const canLogin = !user && !!config && (config.sso.enabled || config.demo);
  return (
    <div className="shell sheet-shell">
      <header className="topbar">
        <span className="topbar-home"><Logo /></span>
        <div className="topbar-right">{canLogin && <a className="link-button muted small" href={href.home()}>Anmelden</a>}</div>
      </header>
      <main className="page narrow">
        {state.status === "loading" && <Loading />}
        {state.status === "error" && <ErrorBox message={state.message} onRetry={load} />}
        {(state.status === "missing" || state.status === "ok") && (
          <>
            <h1>Diese Aufgabenserie gibt es nicht</h1>
            <p className="calm-note">Vielleicht ist die Adresse falsch geschrieben, oder die Serie ist nicht mehr freigegeben. Frag am besten deine Lehrkraft nach dem richtigen Link.</p>
          </>
        )}
      </main>
    </div>
  );
}
