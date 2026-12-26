// Trainingsplan (intern Übungsseite) für Kinder: Überschriften, Hinweise und Einträge mit „Wie viele?“ bzw. „Los“.
// Öffentlich (#/tp/<slug>, alt: #/uebungsseite/<slug>) ohne Anmeldung – es wird NICHTS gespeichert (kein /api/results, kein Protokoll).
// Für die Klasse freigegeben (#/klasse-seite/<id>) mit Speichern; dort auch Einträge mit Aufgabenserie.
// Lokal (nur dieses Gerät) gemerkt: zuletzt gesehene Aufgaben (für neue Varianten); geschaffte Einträge nur öffentlich
// ohne Anmeldung – angemeldete Kinder bekommen „geschafft“ vom Server (aus den gespeicherten Runden, entryProgress).
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { BlockSession, getBlockDef, isReady, locateBlock, type BlockState, type Level } from "../content";
import { builtinSheets } from "../content/sheets";
import { entryDone, entryRules, planEntryKey, planRows, type AppConfig, type BlockProgress, type PracticeSheet, type SheetItem, type User } from "../shared/api-types";
import { api, ApiError, errorMessage } from "../api";
import { ErrorBox, Loading, Logo } from "@schule/kern/src/ui/common";
import { sureTopOf, type LsItem } from "../shared/sure";
import { istRaetsel } from "@schule/kern/src/shared/raetsel";
import { RaetselEnde } from "@schule/kern/src/ui/player/RaetselEnde";
import { LevelStart, lockLevel, PracticeRound, readRecent, RoundEnd, sessionLsItems, summarize, writeRecent, type RoundRecord } from "@schule/kern/src/ui/player/Player";
import { usePlanKursStand } from "./planKursStand";
import { href, type EntryRef } from "./router";
import { blockPlace, progressFor } from "./Book";
import { EntryPractice, PlanEntries, PlanProgress, rememberDone, useDoneEntries } from "./PlanView";
import { MIX_SUFFIX, usePausedList } from "@schule/kern/src/ui/player/pause";
import { leaveTo } from "@schule/kern/src/ui/returnTo";
import { TeacherText } from "./content/TeacherText";
import { teacherPlain } from "@schule/luecken/src/content/typst";
import { profil } from "@schule/kern/src/shared/profil";

const PUBLIC_USER = "public";
const NOT_SAVED = "Ohne Anmeldung bleibt dein Stand nur auf diesem Gerät.";
/** Einleitung sagt das schon selbst: dann keine zweite Zeile */
const saysNotSaved = (intro: string | undefined) => !!intro && /gespeichert|ohne Konto|ohne Anmeldung/i.test(intro);

/** Scrollstelle der Übersicht, damit man nach einer Runde wieder bei „seiner“ Zeile landet */
let overviewScroll: { slug: string; y: number } | null = null;

type Load = { status: "loading" } | { status: "ok"; sheet: PracticeSheet } | { status: "missing" } | { status: "error"; message: string };

function useSheet(slug: string): [Load, () => void] {
  const builtin = builtinSheets.find((sheet) => sheet.slug === slug);
  const [state, setState] = useState<Load>(builtin ? { status: "ok", sheet: builtin } : { status: "loading" });
  const load = () => {
    if (builtin) { setState({ status: "ok", sheet: builtin }); return; }
    setState({ status: "loading" });
    api.publicSheet(slug)
      .then((sheet) => setState({ status: "ok", sheet }))
      .catch((error) => {
        if (error instanceof ApiError && (error.status === 404 || error.status === 403)) setState({ status: "missing" });
        else setState({ status: "error", message: errorMessage(error) });
      });
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [slug]);
  return [state, load];
}

export function PublicSheet({ slug, blockId, level, entry, config, user }: {
  slug: string;
  blockId: string | null;
  level: Level | null;
  /** Eintrag zum Üben (Anzahl gewählt) */
  entry?: EntryRef | null;
  config: AppConfig | null;
  /** undefined = wird noch geladen, null = nicht angemeldet */
  user: User | null | undefined;
}) {
  const [state, reload] = useSheet(slug);
  const sheet = state.status === "ok" ? state.sheet : null;

  useEffect(() => {
    const seite = `${profil.fach} · Merici`;
    document.title = sheet ? `${sheet.title}, ${seite}` : seite;
    return () => { document.title = seite; };
  }, [sheet]);

  if (blockId && level && getBlockDef(blockId)) {
    return <SheetRound key={blockId + level} slug={slug} blockId={blockId} level={level} />;
  }
  if (entry && sheet) {
    const item = sheet.sections[entry.s]?.items[entry.i];
    if (item?.unavailable) {
      return <main className="page narrow"><a className="back-link" href={href.sheet(slug)}><ArrowLeft size={22} aria-hidden="true" /> Zur Übersicht</a><p className="calm-note">Dieser Eintrag ist gerade nicht verfügbar.</p></main>;
    }
    if (item && item.kind !== "note" && !item.worksheetId && !item.kurs) {
      const rules = entryRules(sheet, item);
      const remember = (tasks: number) => rememberDone(publicKey(slug), planEntryKey(item, entry.blockId), tasks, user);
      return (
        <EntryPractice
          key={JSON.stringify(entry)}
          user={null}
          blockIds={entry.blockId ? [entry.blockId] : item.blockIds}
          mix={!entry.blockId && !!item.mix}
          title={teacherPlain(item.text)}
          count={entry.n}
          rules={rules}
          level={entry.level ?? null}
          progress={null}
          exitHref={href.sheet(slug)}
          onRoundDone={remember}
          publicSingle={(id, startAt, preselect, locked, examples) => (
            <SheetRound slug={slug} blockId={id} level={startAt} locked={locked} preselect={preselect} count={entry.n} onRoundDone={remember} examples={examples} />
          )}
        />
      );
    }
  }

  const canLogin = !user && !!config && (config.sso.enabled || config.demo);
  return (
    <div className="shell sheet-shell">
      <header className="topbar">
        <a className="topbar-home" href={href.sheet(slug)} aria-label="Zum Anfang des Trainingsplans"><Logo /></a>
        <div className="topbar-right">
          {user && <a className="link-button muted small" href={href.home()}>Zu {profil.name}</a>}
          {canLogin && <a className="link-button muted small" href={href.home()}>Anmelden</a>}
        </div>
      </header>
      {state.status === "loading" && <main className="page narrow"><Loading /></main>}
      {state.status === "error" && <main className="page narrow"><ErrorBox message={state.message} onRetry={reload} /></main>}
      {state.status === "missing" && (
        <main className="page narrow">
          <h1>Diesen Trainingsplan gibt es nicht</h1>
          <p className="calm-note">Vielleicht ist die Adresse falsch geschrieben, oder der Plan ist nicht mehr freigegeben. Frag am besten deine Lehrkraft nach dem richtigen Link.</p>
        </main>
      )}
      {sheet && <SheetOverview sheet={sheet} target={{ kind: "public", slug: sheet.slug }} user={user} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Übersicht: Überschriften, Hinweise, Einträge

/** Wohin die Einträge führen: öffentliche Seite (nichts speichern) oder Seite der Klasse (angemeldet, speichert) */
type SheetTarget = { kind: "public"; slug: string } | { kind: "class"; sheetId: string; progress: readonly BlockProgress[] | null };

const publicKey = (slug: string) => "oeffentlich-" + slug;
const targetKey = (target: SheetTarget) => (target.kind === "public" ? publicKey(target.slug) : "klasse-" + target.sheetId);

function SheetOverview({ sheet, target, user, probe = false }: { sheet: PracticeSheet; target: SheetTarget; user?: User | null; /** Knopf „Als Probearbeit“ (nur Kinder, Plan der Klasse) */ probe?: boolean }) {
  const key0 = targetKey(target);
  // öffentlich: Aufgaben je Zeile (angemeldete Kinder auf dem Server, sonst auf diesem Gerät); Klasse: vom Server
  const local = useDoneEntries(key0, target.kind === "public" ? user : null);
  // öffentlich: Stand der Kurs-Zeilen vom Gerät bzw. aus dem Kurs-Speicher des Kindes
  const kursStand = usePlanKursStand(target.kind === "public" && planRows(sheet.sections).some((row) => row.item.kurs));
  // Plan der Klasse: pausierte Runden je Zeile („Weiter bei 4 von 6“)
  const paused = usePausedList(target.kind === "class" ? { role: "student" } : null);
  const pausedOf = (_s: number, _i: number, item: SheetItem, blockId: string | null) => target.kind !== "class" ? undefined
    : item.worksheetId ? paused.get(`series:${item.worksheetId}:${target.sheetId}`) : paused.get(`plan:${target.sheetId}:${planEntryKey(item, blockId)}${item.mix && !blockId ? MIX_SUFFIX : ""}`);
  const tally = (key: string): { rounds: number; tasks: number } | null => {
    if (target.kind === "class") {
      const entry = sheet.entryProgress?.[key];
      return entry ? { rounds: entry.rounds, tasks: entry.tasks } : null;
    }
    return local[key] !== undefined ? { rounds: 1, tasks: local[key] } : null;
  };

  useEffect(() => {
    if (overviewScroll?.slug === key0) {
      const y = overviewScroll.y;
      overviewScroll = null;
      window.requestAnimationFrame(() => window.scrollTo(0, y));
    }
  }, [key0]);

  const remember = () => { overviewScroll = { slug: key0, y: window.scrollY }; };
  const stateOf = (_s: number, _i: number, item: SheetItem, blockId: string | null) => {
    if (item.kurs && target.kind === "public") {
      if (item.kursInfo?.nurAngemeldet) return null;
      const solved = kursStand(item.kursInfo);
      return { solved, done: solved > 0 && solved >= (item.kursInfo?.levelIds.length ?? 0) };
    }
    const stat = tally(planEntryKey(item, blockId));
    if (!stat) return { solved: null, done: false };
    if (item.worksheetId || item.kurs) return { solved: stat.tasks, done: stat.rounds > 0 };
    return { solved: stat.tasks, done: entryDone(entryRules(sheet, item), stat.rounds, stat.tasks) };
  };
  const hrefOf = (s: number, i: number, item: SheetItem, blockId: string | null) => {
    if (item.worksheetId) return target.kind === "class" ? () => href.series(item.worksheetId!, target.sheetId) : null;
    return (n: number, level?: Level | null) => {
      const entry = { s, i, n, blockId, level: level ?? null };
      return target.kind === "public" ? href.sheetEntry(target.slug, entry) : href.classSheetEntry(target.sheetId, entry);
    };
  };
  // Fortschritt: Zeilen, wie die Kinder sie sehen (bei älteren Plänen mit mehreren Übungen je Übung)
  const rows = planRows(sheet.sections, isReady)
    .filter((row) => !row.item.worksheetId || target.kind === "class")
    .flatMap((row) => stateOf(row.s, row.i, row.item, row.blockId) ?? []);
  const finished = rows.filter((row) => row.done).length;
  const goneEntries = sheet.sections.reduce((sum, section) => sum + section.items.filter((item) => item.unavailable).length, 0);

  return (
    <main className="page sheet-page kid-page" onClickCapture={remember}>
      <header className="sheet-head">
        <p className="sheet-subtitle">{target.kind === "class" ? "Trainingsplan · freiwillig" : "Trainingsplan"}{sheet.subtitle ? " · " + sheet.subtitle : ""}</p>
        <h1>{sheet.title}</h1>
        {/* Einleitung für Gäste („ohne Konto … nichts gespeichert“) nicht bei angemeldeten Kindern */}
        {sheet.intro && !(target.kind === "class" && /gespeichert|ohne Konto/i.test(sheet.intro)) && <p className="sheet-intro"><TeacherText text={sheet.intro} /></p>}
        {target.kind === "public" && !saysNotSaved(sheet.intro) && <p className="plan-note">{NOT_SAVED}</p>}
        {(rows.length > 1 || (rows.length > 0 && goneEntries > 0) || (rows.length === 1 && planRows(sheet.sections).length > 1)) && <PlanProgress done={finished} total={rows.length} gone={goneEntries} />}
        {probe && target.kind === "class" && planRows(sheet.sections, isReady).some((row) => !row.item.worksheetId) && <p><a className="button secondary" href={href.probeNew(target.sheetId)}>Als Probearbeit</a></p>}
      </header>
      {sheet.sections.length === 0 && <p className="calm-note">In diesem Plan gibt es noch keine Übungen.</p>}
      {sheet.sections.length > 0 && rows.length === 0 && !sheet.sections.some((section) => section.items.some((item) => item.kursInfo)) && (
        sheet.sections.some((section) => section.items.some((item) => item.kind !== "note"))
          ? <p className="calm-note">Die Übungen in diesem Plan sind gerade nicht verfügbar.</p>
          : <p className="calm-note">In diesem Plan gibt es noch keine Übungen.</p>
      )}
      <PlanEntries sheet={sheet} sections={sheet.sections} progress={target.kind === "class" ? target.progress : null} showSure stateOf={stateOf} hrefOf={hrefOf} pausedOf={pausedOf} />
    </main>
  );
}

// ---------------------------------------------------------------------------
// Eine Runde (6 Aufgaben) – nichts wird gesendet

function SheetRound({ slug, blockId, level, locked = false, preselect, count = 6, onRoundDone, examples = true }: {
  slug: string;
  blockId: string;
  /** gewählt bzw. fest → gleich los; null → erst Stufe wählen (preselect vorausgewählt) */
  level: Level | null;
  /** Stufe fest (Plan „Stufe: Fest“): am Ende kein „Andere Stufe wählen“ */
  locked?: boolean;
  preselect?: Level;
  count?: number;
  onRoundDone?: (tasks: number) => void;
  /** Beispiele („So geht’s“) erlaubt (Plan-Vorgabe, Standard: ja) */
  examples?: boolean;
}) {
  const block = getBlockDef(blockId)!;
  const title = locateBlock(blockId)?.block.title ?? blockId;
  const [session, setSession] = useState<BlockSession | null>(() => (level ? new BlockSession({ block, count, startLevel: level, state: null, recentKeys: readRecent(PUBLIC_USER, blockId) }) : null));
  /** Stand innerhalb dieses Besuchs (nur im Speicher, für „Nochmal“) */
  const [before, setBefore] = useState<BlockState | null>(null);
  /**
   * Aufgaben der bisherigen Runden dieses Besuchs: ohne Anmeldung gibt es keinen Server-Stand, „sicher“ wird nach der
   * Lernstand-Regel (src/shared/sure.ts) nur aus diesen Aufgaben berechnet.
   */
  const [visit, setVisit] = useState<LsItem[]>([]);
  const [chosen, setChosen] = useState<Level>(level ?? preselect ?? 1);
  const [round, setRound] = useState(0);
  const [record, setRecord] = useState<RoundRecord | null>(null);
  const [autoHint, setAutoHint] = useState(false);
  const [n, setN] = useState(count);
  const raetsel = istRaetsel(blockId);

  const back = () => leaveTo(href.sheet(slug));
  const start = (state: BlockState | null, startLevel: Level, total = count, hint = false) => {
    setSession(new BlockSession({ block, count: raetsel ? 1 : total, startLevel, state, recentKeys: readRecent(PUBLIC_USER, blockId) }));
    setN(total);
    setAutoHint(hint);
    setRecord(null);
    setRound((value) => value + 1);
  };

  if (!session) {
    return (
      <LevelStart
        blockId={blockId}
        title={title}
        count={n}
        value={chosen}
        mastered={sureTopOf(visit, block.levels)}
        backHref={href.sheet(slug)}
        backLabel="Zur Übersicht"
        onChange={setChosen}
        examples={examples}
        onStart={() => start(before, chosen)}
      />
    );
  }

  const keep = () => { setVisit([...visit, ...sessionLsItems(session.items, session.block, (visit.at(-1)?.run ?? 0) + 1)]); const state = session.currentState; setBefore(state); return state; };
  if (!record || raetsel) {
    return (
      <PracticeRound
        key={round}
        raetsel={raetsel ? {
          ende: record && (
            <RaetselEnde
              geloest={record.outcomes[0] !== "failed"} level={record.levels[0] ?? chosen} levels={block.levels} note={NOT_SAVED} doneLabel="Zur Übersicht"
              onAgain={() => { const state = keep(); start(state, record.levels[0] ?? state.level); }} onLevel={locked ? undefined : (next) => start(keep(), next)} onDone={back}
            />
          ),
          ...(locked ? {} : { onStufe: (next: Level) => start(record ? keep() : before, next) }),
        } : undefined}
        source={locked ? lockLevel(session) : session}
        title={title}
        autoHint={autoHint}
        levelLocked={locked}
        examples={examples}
        onQuit={back}
        onFinish={(result) => { writeRecent(PUBLIC_USER, blockId, session.askedKeys()); onRoundDone?.(session.items.length); setRecord(result); }}
      />
    );
  }

  return (
    <RoundEnd
      summary={summarize(session, null, record, title, visit)}
      onAgain={() => { const state = keep(); start(state, state.level); }}
      onChoose={locked ? undefined : () => { const state = keep(); setChosen(state.level); setSession(null); }}
      onLevel={locked ? undefined : (level) => start(keep(), level)}
      onHintRound={() => { const state = keep(); start(state, state.level, 3, true); }}
      onDone={back}
      doneLabel="Zur Übersicht"
    >
      <p className="save-note">{NOT_SAVED}</p>
    </RoundEnd>
  );
}


// ---------------------------------------------------------------------------
// Trainingsplan bzw. Kapitel-Freigabe der Klasse (angemeldet): gleiche Darstellung, Ergebnisse werden gespeichert (ohne To-do-Status)

export function ClassSheetPage({ sheetId, progress }: { sheetId: string; progress: readonly BlockProgress[] | null }) {
  const [state, setState] = useState<Load>({ status: "loading" });
  const load = () => {
    setState({ status: "loading" });
    api.mySheet(sheetId)
      .then((sheet) => setState({ status: "ok", sheet }))
      .catch((error) => setState(error instanceof ApiError && (error.status === 404 || error.status === 403) ? { status: "missing" } : { status: "error", message: errorMessage(error) }));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [sheetId]);
  const back = <a className="back-link" href={href.home()}><ArrowLeft size={22} aria-hidden="true" /> Zur Startseite</a>;
  if (state.status === "loading") return <main className="page narrow">{back}<Loading /></main>;
  if (state.status === "error") return <main className="page narrow">{back}<ErrorBox message={state.message} onRetry={load} /></main>;
  if (state.status === "missing") return <main className="page narrow">{back}<p className="calm-note">Das ist für deine Klasse gerade nicht freigegeben.</p></main>;
  return (
    <>
      <div className="page sheet-page sheet-back">{back}</div>
      <SheetOverview sheet={state.sheet} target={{ kind: "class", sheetId, progress }} probe />
    </>
  );
}

/**
 * Kindersicht der Lehrkraft: Plan der Klasse aus den Vorschaudaten (kein Abruf, kein Stand eines Kindes), Darstellung wie beim
 * Kind. Die Klicks auf Zeilen fängt ClassPreview ab (Übungen öffnen im Üben der Lehrkraft, Serien in der Vorschau).
 */
export function PreviewSheetPage({ sheet }: { sheet: PracticeSheet }) {
  return (
    <>
      <div className="page sheet-page sheet-back"><a className="back-link" href={href.home()}><ArrowLeft size={22} aria-hidden="true" /> Zur Startseite</a></div>
      <SheetOverview sheet={sheet} target={{ kind: "class", sheetId: sheet.id, progress: [] }} />
    </>
  );
}

/** Einen Eintrag eines freigegebenen Plans üben (Schüler:in, Ergebnis wird gespeichert, zählt als freies Üben) */
export function ClassSheetEntry({ sheetId, entry, user, progress, onSaved }: {
  sheetId: string;
  entry: EntryRef;
  user: User;
  progress: readonly BlockProgress[] | null;
  onSaved?: (progress: BlockProgress) => void;
}) {
  const [state, setState] = useState<Load>({ status: "loading" });
  const load = () => {
    setState({ status: "loading" });
    api.mySheet(sheetId)
      .then((sheet) => setState({ status: "ok", sheet }))
      .catch((error) => setState(error instanceof ApiError && (error.status === 404 || error.status === 403) ? { status: "missing" } : { status: "error", message: errorMessage(error) }));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [sheetId]);
  const exitHref = href.classSheet(sheetId);
  const back = <a className="back-link" href={exitHref}><ArrowLeft size={22} aria-hidden="true" /> Zurück</a>;
  if (state.status === "loading") return <div className="center-screen"><Loading /></div>;
  if (state.status === "error") return <main className="page narrow">{back}<ErrorBox message={state.message} onRetry={load} /></main>;
  const item = state.status === "ok" ? state.sheet.sections[entry.s]?.items[entry.i] : undefined;
  if (state.status === "missing") return <main className="page narrow">{back}<p className="calm-note">Das ist für deine Klasse gerade nicht freigegeben.</p></main>;
  if (item?.unavailable) return <main className="page narrow">{back}<p className="calm-note">Dieser Eintrag ist gerade nicht verfügbar.</p></main>;
  if (!item || item.kind === "note" || item.worksheetId || item.kurs) {
    return <main className="page narrow">{back}<p className="calm-note">Diesen Eintrag gibt es nicht mehr.</p></main>;
  }
  const sheet = (state as { sheet: PracticeSheet }).sheet;
  const blockIds = entry.blockId ? [entry.blockId] : item.blockIds;
  const mix = !entry.blockId && !!item.mix;
  return (
    <EntryPractice
      user={user}
      blockIds={blockIds}
      mix={mix}
      title={mix ? item.text : ""}
      place={mix ? sheet.title : blockPlace(blockIds[0])}
      count={entry.n}
      rules={entryRules(sheet, item)}
      level={entry.level ?? null}
      progress={mix ? null : progressFor(progress, blockIds[0]) ?? null}
      sheetId={sheetId}
      entryKey={planEntryKey(item, entry.blockId)}
      exitHref={exitHref}
      onSaved={onSaved}
    />
  );
}
