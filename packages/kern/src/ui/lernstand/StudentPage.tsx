// Seite eines Kindes (Lehrkraft): Kopf mit Blättern, drei Kennzahlen mit Bezug (Kapitel im Blick, Alle Kapitel, Geübt) und ein
// Segment Kapitel | Fürs Gespräch | Hausaufgaben | Runden und Fehler. Erst einfach, dann hineinklicken: Kapitel zugeklappt (nur das
// Kapitel im Blick offen), Fürs Gespräch je Zeile mit Übung, Kapitel, Stand und einer Aktion. Klassenvergleich nur als Schalter
// für die Lehrkraft (Standard aus, je Gerät gemerkt); er erscheint nie im Gesprächsbogen oder Export.
import { StudentChallengeStatus } from "../challenge/StudentChallengeStatus";
import { PraiseDialog, praiseApi } from "../Praise";
import type { PraiseOverviewRow } from "@app/src/shared/praise";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Award, BookOpen, CalendarDays, Check, CircleDashed, CheckCircle2, Heart, ChevronLeft, ChevronRight, CalendarX, CircleCheck, ClipboardCheck, Clock, Flag, Flame, Info, Layers, MessageSquare, UserX,
} from "lucide-react";
import type { ClassInfo } from "@app/src/shared/api-types";
import {
  blockZustand, dayLabel, homeworkTally, isEarlyDone, leichtDavon, LEVEL_NAME, NOTICE_LABEL, STATUS_LABEL, STATUS_ORDER, SURE_TEXT, wegWords, type BlockHistoryDetail, type HomeworkEntry, type KidChapterRow, type LsCoverage, type Notice, type NoticeAction, type RangePreset,
  type StudentMistakes, type StudentProfile, type TalkRef, type WeekBar,
} from "@app/src/shared/lernstand";
import { errorMessage } from "@app/src/api";
import { locateBlock } from "@app/src/content";
import { Dialog, ErrorBox, formatClassName, Loading } from "../common";
import { href, navigate, type StudentFrom, type StudentTab } from "@app/src/ui/router";
import { useUrlDialog } from "../urlDialog";
import { RangeSelect } from "./parts";
import { LeaveClassMenu } from "./LeaveClass";
import { setCodec, useEntryState } from "../returnTo";
import { Segment } from "../controls";
import { StudentRuns } from "@app/src/ui/RunLog";
import { assignableClasses, useDistribute } from "../assign/useDistribute";
import { exportUrls, lernstandApi } from "./api";
import { CoverageButton, CoverageFigure, StatusTag, TipButton } from "./Trio";
import { Glossary, MIT_HILFE, OHNE_HILFE, StageDots, StatusIcon, StatusKey, StatusMark } from "./Status";
import { lernstandApp } from "@app/src/ui/lernstand.app";
import { Card, ExportMenu, OpenQuestionsNote, RANGE_LABEL } from "./parts";
import { InfoTip } from "./LernstandTab";
import { ChapterName, chapterText, chapterTitle } from "./ChapterName";
import { ChapterLine } from "./ChapterLine";
import "./lernstand.css";
import "./studentpage.css";

/** Die vier Bereiche der Seite (Adresse und Segment) */
const TABS: readonly { value: StudentTab; label: string }[] = [
  { value: "kapitel", label: "Kapitel" },
  { value: "fuersgespraech", label: "Fürs Gespräch" },
  { value: "hausaufgaben", label: "Hausaufgaben" },
  { value: "runden", label: "Runden und Fehler" },
];

/**
 * Seite eines Kindes, eingebettet in den Reiter Lernstand der Klasse. Kopf mit Zurück und Blättern, die drei Kennzahlen, darunter das
 * Segment. Zurück führt zur Herkunft (`from`: Kapitelseite, Hausaufgabe, Häufige Fehler; sonst die Schülerliste, ggf. gefiltert).
 */
export function StudentPage({ classId, studentId, tab, show, from, history: historyBlock, classes, preset, onPreset, onChanged }: { classId: string; studentId: string; tab: StudentTab; /** aus der gefilterten Schülerliste geöffnet: Zurück und Blättern bleiben in dieser Liste */ show?: "lange" | "loben";
  /** Herkunft aus der Adresse (?von=) */ from?: StudentFrom; /** offenes Verlauf-Fenster (Übung aus der Adresse, ?uebung=) */ history?: string;
  classes: ClassInfo[] | null; preset: RangePreset; onPreset?: (preset: RangePreset) => void; /** Kind aus der Klasse genommen bzw. gelöscht: Liste neu laden */ onChanged?: () => void }) {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  // nur die jüngste Anfrage zählt (schnelles Blättern: eine ältere Antwort darf die neuere nicht überschreiben)
  const latest = useRef(0);
  const load = useCallback(async () => {
    const ticket = ++latest.current;
    setError(null);
    try {
      const next = await lernstandApi.profile(classId, studentId, preset, show);
      if (ticket === latest.current) setProfile(next);
    } catch (err) { if (ticket === latest.current) setError(errorMessage(err)); }
  }, [classId, studentId, preset, show]);
  useEffect(() => { void load(); }, [load]);
  // Verlauf einer Übung: Fenster mit eigener Adresse (Browser-Zurück schließt es)
  const historyDialog = useUrlDialog(!!historyBlock);
  const here = (t: StudentTab, uebung?: string | null) => href.teacherStudent(classId, studentId, t, show, { from, history: uebung });
  const [historyTitle, setHistoryTitle] = useState("");
  const [printAll, setPrintAll] = useState(false);
  const [praising, setPraising] = useState(false);
  /** „Kapitel im Blick“ angeklickt: Kapitel in der Liste aufklappen (n zählt hoch, damit derselbe Klick wieder wirkt) */
  const [reveal, setReveal] = useState<{ key: string; n: number } | null>(null);
  const distribute = useDistribute({ classes: assignableClasses(classes, classId), backTo: null });

  useEffect(() => {
    const after = () => setPrintAll(false);
    window.addEventListener("afterprint", after);
    return () => window.removeEventListener("afterprint", after);
  }, []);
  function print() {
    void lernstandApi.logStudentPrint(classId, studentId, preset).catch(() => { /* Druck geht trotzdem */ });
    setPrintAll(true);
    window.setTimeout(() => window.print(), 80);
  }
  const openHistory = (blockId: string, title: string) => { setHistoryTitle(title); historyDialog.open(here(tab, blockId)); };
  const assign = (action: Extract<NoticeAction, { type: "assign" }>, title: string) => {
    // Vorschlag für dieses Kind: Hausaufgabe nur für es (im Dialog auf „Ganze Klasse“ umstellbar)
    distribute.open({ type: "blocks", blockIds: [action.blockId], label: `„${title}“` }, { classIds: [classId], note: action.note, studentIds: [studentId] });
  };

  // beim Blättern bleibt das vorige Kind sichtbar (gedimmt), bis das neue geladen ist – die Seite springt nicht
  const p = profile;
  const stale = !!profile && profile.student.id !== studentId;
  const info = classes?.find((item) => item.id === classId);
  const className = formatClassName(info?.name ?? p?.classInfo.name ?? "Klasse");
  // Liste, in der geblättert wird: dieselbe Bezeichnung wie im Zurück-Knopf
  const listName = show === "lange" ? "Lange nicht geübt" : show === "loben" ? "Lob passt" : className;
  return (
    <div className={"ls-student ls-embedded" + (stale ? " stale" : "")} aria-busy={stale || undefined}>
      {praising && p && <PraiseDialog classId={classId} studentId={studentId} name={p.student.name} onClose={() => setPraising(false)} />}
      <div className="ls-kidhead">
        <div className="ls-kidhead-main">
          {/* Zurück und Blättern in einer Zeile: die Pfeile bleiben an derselben Stelle, egal wie lang der Name ist */}
          <div className="ls-kidhead-nav">
            <BackLink classId={classId} show={show} from={from} chapters={p?.chapters} className={className} />
            <span className="ls-step">
              {p?.prev ? <a className="icon-button" href={href.teacherStudent(classId, p.prev.id, tab, show, { from })} aria-label={`vorherige:r Schüler:in: ${p.prev.name}`} title={p.prev.name}><ChevronLeft size={20} /></a> : <span className="icon-button disabled" aria-hidden="true"><ChevronLeft size={20} /></span>}
              {p?.position && <small className="ls-step-pos">{p.position.index} von {p.position.total} in {listName}</small>}
              {p?.next ? <a className="icon-button" href={href.teacherStudent(classId, p.next.id, tab, show, { from })} aria-label={`nächste:r Schüler:in: ${p.next.name}`} title={p.next.name}><ChevronRight size={20} /></a> : <span className="icon-button disabled" aria-hidden="true"><ChevronRight size={20} /></span>}
            </span>
          </div>
          <h2 className="ls-kidhead-name">
            {p?.student.name ?? "…"}
          </h2>
        </div>
        {p && (
          <div className="ls-kidhead-actions">
            <a className="button primary small ls-talk-main" href={href.talkSheet(classId, studentId, { show, from, tab })}><MessageSquare size={17} aria-hidden="true" /> Gesprächsbogen ›</a>
            <button type="button" className="button secondary small" onClick={() => setPraising(true)}><Award size={17} aria-hidden="true" /> Lob schicken …</button>
            {(() => {
              const canEdit = !!info && (!!info.adminAccess || info.access === "owner" || info.access === "shared-edit");
              return <LeaveClassMenu classId={classId} className={info?.name ?? ""} studentId={studentId} name={p.student.name} canEdit={canEdit} onDone={() => { navigate(href.lernstandKids(classId, show)); onChanged?.(); }} />;
            })()}
            <ExportMenu
              pdfText="Vollständige Übersicht zum Ablegen oder Drucken"
              csvText="Je Übung und Woche, für Excel oder Numbers"
              onPdf={print}
              csvUrl={() => exportUrls.studentCsv(classId, studentId, preset)}
            />
          </div>
        )}
        {p && (
          <p className="ls-kidhead-meta">
            <OpenQuestionsNote classId={classId} studentId={p.student.id} name={p.student.name} />
            <span>
              {p.student.last || p.student.hasLoggedIn ? <Clock size={14} aria-hidden="true" /> : <UserX size={14} aria-hidden="true" />}{" "}
              {[
                p.student.last ? `zuletzt geübt ${dayLabel(p.student.last)}` : p.student.hasLoggedIn ? "noch nicht geübt" : "noch nie angemeldet",
                p.student.since ? `angemeldet seit ${dayLabel(p.student.since)}` : "",
              ].filter(Boolean).join(", ")}
            </span>
          </p>
        )}
      </div>
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!p && !error && <Loading />}
      {p && (
        <Tiles
          p={p}
          preset={preset}
          onPreset={onPreset}
          chapterHref={here("kapitel")}
          classGrade={classes ? info?.grade ?? null : undefined}
          onChapter={(key) => { setReveal((now) => ({ key, n: (now?.n ?? 0) + 1 })); if (tab !== "kapitel") navigate(here("kapitel")); }}
        />
      )}
      {p && <StudentChallengeStatus classId={classId} studentId={studentId} hrefOf={(state) => (state.kind === "duel" ? href.teacherDuel(state.id, here(tab)) : href.teacherChallenge(state.id, here(tab)))} />}
      <div className="ls-kidtabs">
        <Segment<StudentTab> aria-label="Bereiche der Seite" wide className="ls-kidseg" value={tab} options={TABS} onChange={(next) => navigate(here(next))} />
      </div>
      {p && tab === "kapitel" && (
        <Card title="Kapitel" aside={<span className="ls-legend-wrap"><StatusKey leicht={lernstandApp.leicht()} /></span>}>
          <ChapterList classId={classId} chapters={p.chapters} current={p.currentChapter} later={p.later} printAll={printAll} onHistory={openHistory} rangeWords={RANGE_LABEL[preset]} reveal={reveal} />
        </Card>
      )}
      {p && tab === "fuersgespraech" && (
        <>
          <ForTalk p={p} hrefOf={(t) => here(t)} onHistory={openHistory} onAssign={assign} rangeWords={RANGE_LABEL[preset]} />
          <PraiseSent classId={classId} studentId={p.student.id} />
        </>
      )}
      {p && tab === "hausaufgaben" && <HomeworkList entries={p.homework} preset={preset} onPreset={onPreset} rangeFrom={p.range} />}
      {p && tab === "runden" && <RoundsTab classId={classId} studentId={studentId} preset={preset} onPreset={onPreset} since={p.range.from} rangeFrom={p.range} weeks={p.weeks} />}
      {historyBlock && <HistoryDialog classId={classId} studentId={studentId} name={p?.student.name ?? ""} target={{ blockId: historyBlock, title: historyTitle }} onClose={() => historyDialog.close(here(tab))} />}
      {distribute.element}
    </div>
  );
}

/** „‹ Übung: <Titel>“ (lange Titel gekürzt) für den Rückweg zur Übungs-Ebene */
function blockBackLabel(blockId: string): string {
  const title = locateBlock(blockId)?.block.title;
  if (!title) return "Übung";
  if (title.length <= 28) return `Übung: ${title}`;
  // am Wortende kürzen
  const cut = title.slice(0, 28), space = cut.lastIndexOf(" ");
  return `Übung: ${(space > 10 ? cut.slice(0, space) : cut).trimEnd()} …`;
}

/** Zurück zur Herkunft: Startseite, Klasse („‹ Klasse 5a“), Kapitelseite („‹ Kapitel 3“), Übungs-Ebene, Hausaufgabe, Häufige Fehler, Kapitelliste, sonst die (gefilterte) Schülerliste */
function BackLink({ classId, show, from, chapters, className }: { classId: string; show?: "lange" | "loben"; from?: StudentFrom; chapters?: readonly KidChapterRow[]; /** Anzeigename der Klasse („Klasse 5a“) */ className: string }) {
  const target = from?.kind === "kapitel"
    ? { href: href.lernstandChapter(classId, from.chapter), label: (() => { const c = chapters?.find((x) => x.key === from.chapter); return c ? <ChapterName grade={c.grade} number={c.number} /> : "Kapitel"; })() }
    : from?.kind === "uebung" ? { href: href.lernstandBlock(classId, from.chapter, from.block), label: blockBackLabel(from.block) }
    : from?.kind === "start" ? { href: href.home(), label: "Start" }
    : from?.kind === "ueberblick" ? { href: href.teacherClass(classId), label: className }
    : from?.kind === "aufgabe" ? { href: href.teacherHomework(classId, from.id), label: "Hausaufgabe" }
    : from?.kind === "plan" ? { href: href.teacherPlanOverview(classId, from.id), label: "Trainingsplan" }
    : from?.kind === "serie" ? { href: href.teacherSeriesOverview(classId, from.id), label: "Aufgabenserie" }
      // mit Filter (Übungen) und offenem Eintrag: Zurück zeigt die Liste wie vorher
      : from?.kind === "fehler" ? (lernstandApp.errors ? { href: lernstandApp.errors.href(classId, from.blocks ?? [], from.open), label: "Häufige Fehler" } : { href: href.lernstand(classId), label: "Lernstand" })
        // Kapitelliste mit wieder offenem Fenster „Häufiger Fehler“
        : from?.kind === "liste" ? { href: from.problem ? href.lernstandProblem(classId, from.problem) : href.lernstand(classId), label: "Alle Kapitel" }
        : { href: href.lernstandKids(classId, show, from?.kind === "kinder" ? from.chapter : undefined), label: show === "lange" ? "Lange nicht geübt" : show === "loben" ? "Lob passt" : className };
  return <a className="button secondary ls-back" href={target.href}><ChevronLeft size={18} aria-hidden="true" /> {target.label}</a>;
}

// ---------------------------------------------------------------------------
// Kennzahlen: drei Kacheln, jede mit sichtbarem Bezug (welches Kapitel, alle, Zeitraum)

/** Erklärung von „sicher“ am Fragezeichen der Kachel „Alle Kapitel“ */
const SURE_TIP = [`8 der letzten 10 Aufgaben auf mittel oder schwer ${OHNE_HILFE}.`, `Oder die letzte Runde dort: mindestens 5 Aufgaben, davon mindestens 80 % ${OHNE_HILFE}.`];

const sumCoverage = (rows: readonly LsCoverage[]): LsCoverage => rows.reduce((all, c) => ({ sicher: all.sicher + c.sicher, weg: all.weg + c.weg, hilfe: all.hilfe + c.hilfe, offen: all.offen + c.offen, total: all.total + c.total, practiced: all.practiced + c.practiced, leicht: (all.leicht ?? 0) + (c.leicht ?? 0) }), { sicher: 0, weg: 0, hilfe: 0, offen: 0, total: 0, practiced: 0, leicht: 0 });

/** (i) an jeder Kachel: Bedeutung der vier Zeichen in Worten (Tooltip, mit Tipp erreichbar), die Regel für „sicher“ und der Weg ins Glossar */
function TileInfo({ title, note, onGlossary }: { title: string; note?: string; onGlossary: () => void }) {
  const words = STATUS_ORDER.map((st) => STATUS_LABEL[st]).join(", ");
  return (
    <TipButton
      className="ls-why lt-info"
      label={`${title}: Zeichen erklärt (${words}). ${SURE_TIP[0]}${note ? " " + note : ""}`}
      openLabel="Alle Begriffe"
      onOpen={onGlossary}
      tip={{
        title: "Zeichen",
        compact: true,
        extra: (
          <span className="lt-legend">
            {STATUS_ORDER.map((st) => <span key={st}><StatusIcon status={st} size={16} />{STATUS_LABEL[st]}</span>)}
          </span>
        ),
        rows: [{ text: `sicher: ${SURE_TIP[0]}` }, { text: SURE_TIP[1] }, ...(note ? [{ text: note }] : [])],
      }}
    >
      <Info size={18} aria-hidden="true" />
    </TipButton>
  );
}

function Tiles({ p, preset, onPreset, chapterHref, onChapter, classGrade }: {
  p: StudentProfile;
  preset: RangePreset;
  onPreset?: (preset: RangePreset) => void;
  chapterHref: string;
  onChapter: (key: string) => void;
  /** Jahrgang der Klasse (null = unbekannt, undefined = Klassen noch nicht geladen): Jahrgang des Kapitels nur bei Abweichung */
  classGrade?: number | null;
}) {
  const t = p.tiles;
  const [glossary, setGlossary] = useState(false);
  const wg = t.weekGoal && t.weekGoal.goal > 0 ? t.weekGoal : null;
  const focusRow = t.focus ? p.chapters.find((c) => c.key === t.focus!.key) : undefined;
  const given = p.chapters.filter((c) => !c.freeOnly);
  const all = sumCoverage(given.map((c) => c.coverage));
  // Das Kapitel im Blick ist das einzige mit verteilten Übungen: eine Kachel genügt (sonst stünde dieselbe Zahl zweimal da)
  const same = !!focusRow && given.length === 1 && given[0].key === focusRow.key;
  const days = (n: number) => `${n} ${n === 1 ? "Tag" : "Tage"}`;
  const tiles = (focusRow ? 1 : 0) + (given.length > 0 && !same ? 1 : 0) + 1;
  const open = () => setGlossary(true);
  return (
    <>
    <div className={"ls-tiles ls-tiles-calm ls-tiles-three" + (tiles < 3 ? " few" : "")}>
      {t.focus && focusRow && (
        <div className="ls-tile lt">
          <div className="lt-head">
            <span className="ls-tile-label"><BookOpen size={15} aria-hidden="true" /> Kapitel im Blick</span>
            <TileInfo title="Kapitel im Blick" note={same ? "Einziges Kapitel mit verteilten Übungen." : undefined} onGlossary={open} />
          </div>
          <div className="lt-mid">
            <ChapterLine
              chapter={t.focus}
              href={chapterHref}
              classGrade={classGrade}
              reason={t.focus.reason}
              due={t.focus.due}
              linkTitle="Kapitel in der Liste aufklappen"
              onClick={(event) => { event.preventDefault(); onChapter(t.focus!.key); }}
            />
          </div>
          <CoverageFigure
            coverage={focusRow.coverage}
            title={chapterText(focusRow)}
            aside={(focusRow.free > 0 && !focusRow.freeOnly) || (focusRow.coverage.leicht ?? 0) > 0 ? <span className="lt-aside">{(focusRow.coverage.leicht ?? 0) > 0 && <span className="ls-kid-leicht" title="Teilmenge von „auf dem Weg“, kein eigener Stand">{wegWords(focusRow.coverage)}</span>}{focusRow.free > 0 && !focusRow.freeOnly ? <>dazu {focusRow.free} selbst gewählt</> : null}</span> : undefined}
          />
        </div>
      )}
      {given.length > 0 && !same && (
        <div className="ls-tile lt">
          <div className="lt-head">
            <span className="ls-tile-label">
              <Layers size={15} aria-hidden="true" /> Alle Kapitel
              <span className="lt-count" role="img" aria-label={`${given.length} Kapitel mit verteilten Übungen`} title={`${given.length} Kapitel mit verteilten Übungen`}>{given.length}</span>
            </span>
            <TileInfo title="Alle Kapitel" onGlossary={open} />
          </div>
          <div className="lt-mid" />
          <CoverageFigure coverage={all} title="Alle Kapitel" aside={(all.leicht ?? 0) > 0 ? <span className="lt-aside"><span className="ls-kid-leicht" title="Teilmenge von „auf dem Weg“, kein eigener Stand">{wegWords(all)}</span></span> : undefined} />
        </div>
      )}
      <div className="ls-tile lt">
        <div className="lt-head">
          <span className="ls-tile-label" title="in allen Kapiteln"><CalendarDays size={15} aria-hidden="true" /> Geübt</span>
          {onPreset
            ? <RangeSelect className="lt-range" preset={preset} from={p.range.from} fromPreset={p.range.preset} onChange={onPreset} />
            : <span className="lt-range-text">{RANGE_LABEL[preset]}</span>}
        </div>
        <div className="lt-mid" />
        <span className="lt-num">
          <span className="ls-tile-big">{t.days} <small>{t.days === 1 ? "Tag" : "Tage"}</small></span>
          <span className="lt-aside">{t.tasks} {t.tasks === 1 ? "Aufgabe" : "Aufgaben"}</span>
        </span>
        <span className="lt-foot">
          {wg ? (
            <>
              <span className="ls-kidbar lg lt-goalbar" role="progressbar" aria-label={`Wochenziel ${days(wg.target || wg.goal)}: ${wg.target === 0 ? "Ferienwoche" : `${wg.done} von ${wg.target} Tagen`}`} aria-valuemin={0} aria-valuemax={Math.max(1, wg.target)} aria-valuenow={Math.min(wg.done, Math.max(1, wg.target))}>
                <span className="ls-kidbar-bar" aria-hidden="true">
                  {wg.target > 0 && wg.done > 0 && <b className="sicher" style={{ flexGrow: Math.min(wg.done, wg.target) }} />}
                  {(wg.target === 0 || wg.done < wg.target) && <b className="offen" style={{ flexGrow: wg.target === 0 ? 1 : wg.target - wg.done }} />}
                </span>
              </span>
              <span className="lt-goal-line">
                <b>Ziel {days(wg.target || wg.goal)}</b>
                <span className={wg.target > 0 && wg.done >= wg.target ? "reached" : undefined}>
                  {wg.target === 0 ? "Ferienwoche, zählt nicht"
                    : wg.done >= wg.target ? <><Check size={16} strokeWidth={3} aria-hidden="true" />erreicht mit {wg.done}</>
                    : `${wg.done} von ${wg.target}`}
                </span>
                {wg.streak > 1 && <span className="lt-streak" title={`Seit ${wg.streak} Wochen erreicht`} aria-label={`Seit ${wg.streak} Wochen erreicht`}><Flame size={16} aria-hidden="true" />{wg.streak}</span>}
              </span>
            </>
          ) : <span className="lt-goal-line"><span className="muted">Kein Wochenziel</span></span>}
        </span>
      </div>
    </div>
    {glossary && <Glossary onClose={() => setGlossary(false)} />}
    </>
  );
}

// ---------------------------------------------------------------------------
// Fürs Gespräch

/** Lob-Karten an dieses Kind: die letzten drei Lob-Karten an dieses Kind (Datum mit Wochentag, Stand), Link zum Reiter Lob; ohne Karten nichts */
function PraiseSent({ classId, studentId }: { classId: string; studentId: string }) {
  const [rows, setRows] = useState<PraiseOverviewRow[] | null>(null);
  useEffect(() => {
    let live = true;
    setRows(null);
    praiseApi.overview(classId).then((all) => { if (live) setRows(all.filter((r) => r.studentId === studentId)); }).catch(() => { /* nur ein Extra */ });
    return () => { live = false; };
  }, [classId, studentId]);
  if (!rows?.length) return null;
  // gleiche Karte (gleiche Anlässe, gleicher Tag) nur einmal; die geöffnete bzw. bedankte zählt
  const sorted = [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unique = new Map<string, PraiseOverviewRow>();
  for (const r of sorted) {
    const key = r.reasons.map((x) => x.title).sort().join(",") + "|" + r.createdAt.slice(0, 10);
    const had = unique.get(key);
    if (!had || (!had.openedAt && !had.thankedAt && (r.openedAt || r.thankedAt))) unique.set(key, r);
  }
  const list = sorted.filter((r) => [...unique.values()].includes(r));
  const last = list.slice(0, 3);
  return (
    <Card title={<><Award size={17} aria-hidden="true" className="ls-card-ic" /> Lob-Karten an diese Schüler:in</>} aside={<a className="ls-tile-link" href={href.teacherClass(classId, "lob", studentId)}>{list.length > 1 ? `Alle ${list.length} ›` : "Ansehen ›"}</a>}>
      <ul className="praise-sent">
        {last.map((r) => (
          <li key={r.id}>
            <span className="praise-sent-day">{dayLabel(r.createdAt)}</span>
            <span className="praise-sent-what">{r.reasons.length ? r.reasons.map((x) => x.title).join(", ") : "persönlicher Satz"}</span>
            {r.thankedAt ? <span className="praise-status thanked"><Heart size={15} aria-hidden="true" /> hat sich gefreut</span>
              : r.openedAt ? <span className="praise-status opened"><Check size={15} aria-hidden="true" /> geöffnet</span>
                : <span className="praise-status unopened">noch nicht geöffnet</span>}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Knopf-Beschriftung einer Aktion: öffnet ein Fenster, also mit „…“ */
const actionLabel = (label: string) => (label.endsWith("…") ? label : label + " …");

/** Knopf einer Zeile: Verlauf der Übung ansehen bzw. Hausaufgabe verteilen; null ohne Aktion */
function ActionButton({ action, title, onHistory, onAssign }: { action: NoticeAction; title: string; onHistory: (blockId: string, title: string) => void; onAssign: (action: Extract<NoticeAction, { type: "assign" }>, title: string) => void }) {
  if (action.type === "runs") return <button type="button" className="button secondary small" onClick={() => onHistory(action.blockId, title)}>{actionLabel("Verlauf")}</button>;
  if (action.type === "assign") return <button type="button" className="button secondary small" onClick={() => onAssign(action, title)}>{actionLabel("Verteilen")}</button>;
  return null;
}

/** Eine Zeile mit drei Spalten: Beschriftung | Übung (Kapitel, Stand) bzw. Text | Aktion; Einzelheiten hinter „Mehr ›“ */
interface TalkRow { key: string; label: string; icon: ReactNode; ref?: TalkRef; text?: ReactNode; action?: ReactNode; more?: ReactNode }

/**
 * „Fürs Gespräch“: Stärke, Noch üben, Lange nicht geübt, Häufige Fehler, weitere Hinweise und Hausaufgaben. Jede Zeile nennt die Übung mit
 * Kapitel und Stand und hat eine Aktion; Regel und Beispiel eines Fehlers stehen hinter „Mehr ›“.
 */
function ForTalk({ p, hrefOf, onHistory, onAssign, rangeWords }: { p: StudentProfile; hrefOf: (tab: StudentTab) => string; onHistory: (blockId: string, title: string) => void; onAssign: (action: Extract<NoticeAction, { type: "assign" }>, title: string) => void; rangeWords: string }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
  const t = p.forTalk;
  if (!t) return null;
  const act = (ref: TalkRef) => <ActionButton action={ref.action} title={ref.title} onHistory={onHistory} onAssign={onAssign} />;
  const rows: TalkRow[] = [];
  if (t.strength) rows.push({ key: "s", label: "Stärke", icon: <CircleCheck size={17} />, ref: t.strength, action: act(t.strength) });
  if (t.gap) rows.push({ key: "g", label: "Noch üben", icon: <Clock size={17} />, ref: t.gap, action: act(t.gap) });
  if (t.pause) rows.push({ key: "p", label: t.pause.label, icon: t.pause.label === "Noch nie angemeldet" ? <UserX size={17} /> : <Clock size={17} />, text: t.pause.text, action: t.pause.remind ? <span className="ls-talk-hint">Ans Üben erinnern</span> : undefined });
  if (t.mistake) {
    const m = t.mistake;
    rows.push({
      key: "m", label: "Häufige Fehler", icon: <Flag size={17} />, ref: m,
      text: <>„{m.tag}“ <span className="ls-talk-count">in {m.rounds} Runden, {rangeWords}</span></>,
      action: act(m),
      more: (
        <>
          {m.fixedRounds > 0 && <small className="ls-talk-rule">{m.fixedRounds} von {m.rounds} Runden selbst verbessert</small>}
          {m.rule ? <small className="ls-talk-rule">Regel: {m.rule}</small> : null}
          {m.example ? <small className="ls-talk-rule">Beispiel: {m.example.task}</small> : null}
          {m.example?.wrong && m.example.right ? <small className="ls-talk-rule">Falsch: {m.example.wrong}, richtig: {m.example.right}</small> : null}
        </>
      ),
    });
  }
  // was bleibt (nicht schon oben): Vorschläge u. Ä. mit Beleg und Regel hinter „Mehr ›“
  p.notices.forEach((n, i) => rows.push({
    key: "n" + i, label: NOTICE_LABEL[n.kind], icon: <NoticeKindIcon kind={n.kind} />, text: n.text,
    action: n.action.type === "none" ? undefined : <ActionButton action={n.action} title={n.block ?? n.text.split(",")[0].split(":")[0]} onHistory={onHistory} onAssign={onAssign} />,
    more: <><small className="ls-talk-rule">{n.detail}</small><small className="ls-talk-rule"><b>Warum?</b> {n.why}</small></>,
  }));
  rows.push({ key: "h", label: "Hausaufgaben", icon: <ClipboardCheck size={17} />, text: t.homework, action: <a className="ls-tile-link" href={hrefOf("hausaufgaben")}>Alle Hausaufgaben ›</a> });
  const toggle = (key: string) => setOpen((now) => { const next = new Set(now); if (next.has(key)) next.delete(key); else next.add(key); return next; });
  return (
    <Card title="Fürs Gespräch" className="ls-fortalk">
      <ul className="ls-talk-list">
        {rows.map((r) => (
          <li key={r.key} className={r.more && open.has(r.key) ? "open" : ""}>
            <span className="ls-talk-label"><span className="ls-talk-ic" aria-hidden="true">{r.icon}</span>{r.label}</span>
            <span className="ls-talk-body">
              {r.ref && (
                <span className="ls-talk-ref">
                  <b>{r.ref.title}</b>
                  {r.ref.status !== "offen" && <StatusTag status={r.ref.status} />}
                  {r.ref.note && <span className="ls-talk-count">{r.ref.note}</span>}
                </span>
              )}
              {r.ref?.chapter && <ChapterName compact grade={r.ref.chapter.grade} number={r.ref.chapter.number} title={r.ref.chapter.title} />}
              {r.text && <span className={r.ref ? "ls-talk-text" : ""}>{r.text}</span>}
            </span>
            <span className="ls-talk-action">
              {r.action}
              {r.more && <button type="button" className="button ghost small" aria-expanded={open.has(r.key)} onClick={() => toggle(r.key)}>{open.has(r.key) ? "Weniger ‹" : "Mehr ›"}</button>}
            </span>
            {r.more && open.has(r.key) && <div className="ls-talk-more">{r.more}</div>}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Symbol je Hinweis: Lange nicht geübt = Uhr (Sprechblase steht für Fragen), häufiger Fehler = Flagge (nie Warndreieck) */
function NoticeKindIcon({ kind }: { kind: Notice["kind"] }) {
  if (kind === "err") return <Flag size={17} />;
  if (kind === "pause") return <Clock size={17} />;
  if (kind === "up") return <CircleCheck size={17} />;
  return <BookOpen size={17} />;
}

const todayIso = () => new Date().toLocaleDateString("sv-SE");
/** erledigt, aber der Termin ist noch nicht erreicht: „vorzeitig erledigt“ (nicht „pünktlich“) */
const isEarly = (h: HomeworkEntry) => (h.state === "puenktlich" || h.state === "erledigt") && isEarlyDone(h, todayIso());
const HW_STATE: Record<HomeworkEntry["state"], { label: (h: HomeworkEntry) => string; cls: string; icon: typeof Check }> = {
  puenktlich: { label: (h) => (isEarly(h) ? "vorzeitig erledigt" : "pünktlich"), cls: "ok", icon: Check },
  erledigt: { label: (h) => (isEarly(h) ? "vorzeitig erledigt" : "erledigt"), cls: "ok", icon: Check },
  spaeter: { label: (h) => { const days = h.due && h.doneOn ? Math.round((Date.parse(h.doneOn) - Date.parse(h.due)) / 86_400_000) : 0; return days === 1 ? "1 Tag später" : `${days} Tage später`; }, cls: "late", icon: Clock },
  versaeumt: { label: () => "versäumt", cls: "missed", icon: CalendarX },
  // gestrichelter Kreis: „noch offen“ unterscheidet sich von „später“ (Uhr) und „versäumt“ (Kalender mit Kreuz)
  laeuft: { label: (h) => (h.progress ? `läuft, ${h.progress.done} von ${h.progress.need}` : "läuft"), cls: "run", icon: CircleDashed },
};

/** Tage bis zum Termin (heute = 0) */
const daysTo = (day: string) => Math.round((Date.parse(day + "T12:00:00") - Date.parse(todayIso() + "T12:00:00")) / 86_400_000);
const dueWords = (due: string | null) => {
  if (!due) return "ohne Termin";
  const n = daysTo(due);
  return n < 0 ? `war bis ${dayLabel(due)}` : n === 0 ? "bis heute" : n === 1 ? "bis morgen" : `bis ${dayLabel(due)}, noch ${n} Tage`;
};

/** Zeile „Zeitraum“ über Bereichen, deren Zahlen er ändert (Hausaufgaben, Runden und Fehler): nur der Bezug als Text, geändert wird er in der Kachel „Geübt“ */
function RangeRow({ preset }: { preset: RangePreset; onPreset?: (preset: RangePreset) => void; range: StudentProfile["range"] }) {
  return <p className="ls-range-row"><span className="ls-range-label">Zeitraum: {RANGE_LABEL[preset]}</span></p>;
}

/**
 * Hausaufgaben eines Kindes: oben die Bilanz (fällige erledigt, dieselbe Zählung wie überall, Regel homeworkTally), dann nach Zeit:
 * „Noch offen“ als Karten mit Fortschritt, „Vorzeitig erledigt“ und „Vorbei“ als Zeitstrahl, älteste zuerst.
 */
function HomeworkList({ entries, preset, onPreset, rangeFrom }: { entries: readonly HomeworkEntry[]; preset: RangePreset; onPreset?: (preset: RangePreset) => void; rangeFrom: StudentProfile["range"] }) {
  const range = <RangeRow preset={preset} onPreset={onPreset} range={rangeFrom} />;
  if (entries.length === 0) return <>{range}<Card title="Hausaufgaben"><p className="muted">Keine Hausaufgaben, {RANGE_LABEL[preset]}.</p></Card></>;
  const tally = homeworkTally(entries, todayIso());
  const running = entries.filter((h) => h.state === "laeuft").sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"));
  // vorzeitig Erledigtes (noch nicht fällig) eigene Gruppe, Zählung und Liste kommen aus derselben Regel (isEarlyDone)
  const early = entries.filter((h) => h.state !== "laeuft" && isEarlyDone(h, todayIso()));
  const past = entries.filter((h) => h.state !== "laeuft" && !isEarlyDone(h, todayIso()));
  const timeline = (list: readonly HomeworkEntry[]) => (
    <ol className="ls-hw-timeline">
      {[...list].sort((a, b) => (a.due ?? a.createdAt).localeCompare(b.due ?? b.createdAt)).map((h) => {
        const state = HW_STATE[h.state];
        const Icon = state.icon;
        return (
          <li key={h.id} className={"ls-hw-tl " + state.cls}>
            <span className="ls-hw-tl-date">{h.due ? dayLabel(h.due) : "ohne Termin"}</span>
            <span className="ls-hw-tl-dot"><Icon size={13} aria-hidden="true" /></span>
            <span className="ls-hw-tl-title">{h.title}</span>
            {state.cls === "ok" ? <span /> : <span className={"ls-pill " + state.cls}>{state.label(h)}</span>}
          </li>
        );
      })}
    </ol>
  );
  const chrono = [...entries].sort((a, b) => (a.due ?? a.createdAt).localeCompare(b.due ?? b.createdAt));
  const counts = [
    { cls: "ok", icon: Check, n: tally.onTime, word: "pünktlich" },
    { cls: "late", icon: Clock, n: tally.late, word: "später" },
    { cls: "missed", icon: CalendarX, n: tally.missed, word: "versäumt" },
  ].filter((c) => c.n > 0);
  return (
    <>
      {range}
      <Card className="ls-hw-sum">
        {tally.due === 0
          ? <p className="ls-hw-none">Noch keine Hausaufgabe fällig.</p>
          : (
            <div className="ls-hw-sum-row">
              <div className="ls-hw-big"><b>{tally.done}</b><span>von {tally.due} fälligen erledigt <small className="muted">(Termin bis heute)</small></span></div>
              {counts.length > 0 && (
                <ul className="ls-hw-counts-big">
                  {counts.map((c) => { const Icon = c.icon; return <li key={c.cls} className={c.cls}><Icon size={16} aria-hidden="true" /><b>{c.n}</b> {c.word}</li>; })}
                </ul>
              )}
            </div>
          )}
        <div className="ls-hw-strip" role="img" aria-label={chrono.map((h) => `${h.title}: ${HW_STATE[h.state].label(h)}`).join("; ")}>
          {chrono.map((h) => {
            const Icon = HW_STATE[h.state].icon;
            return <span key={h.id} className={"ls-hw-dot " + (HW_STATE[h.state].cls === "run" ? "running" : HW_STATE[h.state].cls)} title={`${h.title}, ${h.due ? `bis ${dayLabel(h.due)}` : "ohne Termin"}, ${HW_STATE[h.state].label(h)}`}><Icon size={14} aria-hidden="true" /></span>;
          })}
          <span className="ls-hw-strip-label muted">älteste zuerst</span>
        </div>
        {/* Legende der Punkte: dieselben Zeichen wie in der Zählung darüber */}
        <p className="ls-legend ls-hw-strip-key">
          <span><i className="ls-hw-dot ok" aria-hidden="true"><Check size={12} /></i> erledigt</span>
          <span><i className="ls-hw-dot late" aria-hidden="true"><Clock size={12} /></i> später</span>
          <span><i className="ls-hw-dot missed" aria-hidden="true"><CalendarX size={12} /></i> versäumt</span>
          <span><i className="ls-hw-dot running" aria-hidden="true"><CircleDashed size={12} /></i> noch offen</span>
          <span>ein Punkt = eine Hausaufgabe</span>
        </p>
      </Card>

      {running.length > 0 && (
        <Card title={`Noch offen · ${running.length}`} titleAside={<InfoTip title="Noch offen" text={["Der Termin ist noch nicht erreicht. Sie zählen deshalb nicht zu den fälligen."]} />}>
          <div className="ls-hw-cards">
            {running.map((h) => {
              const pr = h.progress;
              const soon = h.due !== null && daysTo(h.due) <= 1;
              return (
                <div key={h.id} className={"ls-hw-card" + (soon ? " soon" : "")}>
                  <b>{h.title}</b>
                  <span className="ls-hw-when">{dueWords(h.due)}</span>
                  {pr && (
                    <span className="ls-hw-progress">
                      <span className="ls-hw-bar"><i style={{ width: `${Math.min(100, (pr.done / Math.max(1, pr.need)) * 100)}%` }} /></span>
                      <small>{pr.done} von {pr.need} Aufgaben</small>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {early.length > 0 && <Card title={`Vorzeitig erledigt · ${early.length}`}>{timeline(early)}</Card>}

      {past.length > 0 && <Card title={`Vorbei (älteste zuerst) · ${past.length}`}>{timeline(past)}</Card>}
    </>
  );
}

/** Wochensäulen: Hausaufgabe (grün) und selbst gewählt (Koralle), Zahl über der Säule; immer die letzten 12 Wochen, unabhängig vom Zeitraum */
function WeekChart({ all }: { all: readonly WeekBar[] }) {
  const weeks = all.slice(-12);
  const max = Math.max(1, ...weeks.map((w) => w.homework + w.free));
  return (
    <Card title={`Aufgaben je Woche, letzte ${weeks.length} Wochen`} aside={<span className="ls-legend"><span><i className="ls-sw hw" aria-hidden="true" />Hausaufgabe</span><span><i className="ls-sw free" aria-hidden="true" />selbst gewählt</span><span><i className="ls-sw now" aria-hidden="true" />Woche läuft</span></span>} className="ls-weekcard">
      <div className="ls-weeks" role="img" aria-label={weeks.map((w) => `KW ${w.kw}: ${w.homework} Hausaufgabe, ${w.free} selbst gewählt`).join("; ")}>
        {weeks.map((w, i) => {
          const n = w.homework + w.free;
          return (
            <div key={w.start} className={"ls-week" + (i === weeks.length - 1 ? " now" : "")}>
              <span className="ls-week-n">{n || ""}</span>
              <span className="ls-week-bar" style={{ height: n ? `max(8px, ${(n / max) * 100}%)` : "0" }}>
                {w.free > 0 && <i className="free" style={{ flexGrow: w.free }} />}
                {w.homework > 0 && <i className="hw" style={{ flexGrow: w.homework }} />}
              </span>
              <span className="ls-week-kw">{i === weeks.length - 1 ? "läuft" : <><span className="ls-kw-word">KW </span>{w.kw}</>}</span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}


// ---------------------------------------------------------------------------
// Kapitel-Liste (Lehrkraft und Kind)

/** Zeile unter einem Abschnitt (Lehrkraft): „1 von 3 Übungen sicher, 1 auf dem Weg, 1 noch nicht geübt“, die Zählung erklärt den Stand */
function sectionWords(c: LsCoverage): string {
  const rest = (["weg", "hilfe", "offen"] as const).filter((st) => c[st] > 0).map((st) => st === "weg" ? wegWords(c, { inList: true }) : `${c[st]} ${STATUS_LABEL[st]}`);
  return [`${c.sicher} von ${c.total} ${c.total === 1 ? "Übung" : "Übungen"} sicher`, ...rest].join(", ");
}

export function ChapterList({ chapters, current, later, printAll = false, kid = false, onHistory, classId, reveal }: {
  chapters: readonly KidChapterRow[];
  current: string | null;
  later: string | null;
  printAll?: boolean;
  kid?: boolean;
  onHistory?: (blockId: string, title: string) => void;
  /** Lehrkraft: Klasse (Link „Verteilen ›“ am Ende) */
  classId?: string;
  /** Lehrkraft: Zeitraum in Worten („diese Woche“) für die Aufgaben je Kapitel */
  rangeWords?: string;
  /** Lehrkraft: dieses Kapitel aufklappen und ins Bild holen (Klick auf „Kapitel im Blick“) */
  reveal?: { key: string; n: number } | null;
}) {
  const [open, setOpen] = useEntryState<ReadonlySet<string>>(kid ? "chapters.open.kid" : "chapters.open", () => new Set(current ? [current] : []), setCodec);
  // Handy: Abschnitte eingeklappt (Seite deutlich kürzer), Antippen klappt auf; Desktop und Druck: alles offen
  const narrow = !kid && typeof window !== "undefined" && window.matchMedia?.("(max-width: 700px)").matches;
  const [secOpen, setSecOpen] = useState<ReadonlySet<string>>(() => new Set());
  const toggleSec = (key: string) => setSecOpen((now) => { const next = new Set(now); if (next.has(key)) next.delete(key); else next.add(key); return next; });
  const toggle = (key: string) => setOpen((now) => { const next = new Set(now); if (next.has(key)) next.delete(key); else next.add(key); return next; });
  useEffect(() => {
    if (!reveal) return;
    setOpen((now) => (now.has(reveal.key) ? now : new Set([...now, reveal.key])));
    const id = window.requestAnimationFrame(() => document.getElementById("kap-" + reveal.key)?.scrollIntoView({ block: "center", behavior: "smooth" }));
    return () => window.cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal?.n]);
  const shown = chapters.filter((c) => !c.freeOnly || c.sections.some((s) => s.blocks.some((b) => b.status !== "offen")));
  if (!shown.length) return <p className="muted">{kid ? "Hier erscheinen deine Kapitel, sobald du Übungen bekommst." : "Noch nichts verteilt."}</p>;
  return (
    <div className={"ls-klist" + (kid ? " kid" : "")}>
      {shown.map((c) => {
        const isOpen = printAll || open.has(c.key);
        // Lehrkraft: Unterzeile nur bei Bedarf (selbst gewählt, laufende Hausaufgabe, Aufgaben im Zeitraum)
        const sub = kid
          ? (c.freeOnly ? "selbst gewählt" : c.homework?.open ? "Hausaufgabe läuft" : "")
          : [
            c.freeOnly ? "selbst gewählt" : c.free ? `${c.total - c.free} verteilt, ${c.free} selbst gewählt` : "",
            c.homework?.open ? "Hausaufgabe läuft" : "",
          ].filter(Boolean).join(", ");
        return (
          <div key={c.key} id={kid ? undefined : "kap-" + c.key} className={"ls-kchap" + (isOpen ? " open" : "")}>
            <div className="ls-kchap-head">
              <button type="button" className="ls-kchap-toggle" aria-expanded={isOpen} onClick={() => toggle(c.key)}>
                <ChevronRight size={18} aria-hidden="true" className="ls-chev" />
                <span className="ls-kchap-name"><b>{kid ? `Kapitel ${c.number} · ${chapterTitle(c.title)}` : <ChapterName grade={c.grade} number={c.number} title={c.title} />}</b>{sub && <small>{sub}</small>}</span>
              </button>
              <CoverageButton coverage={c.coverage} trio={c.trio} partial={c.partial} title={kid ? `Kapitel ${c.number}` : chapterText(c)} kid={kid} size="lg" tasks={kid ? undefined : c.tasks} classTasks={c.classTasks} hideCount={!kid} unit={!kid} leicht={c.coverage.leicht} leichtWords={leichtDavon(c.coverage.leicht, { kid })} />
              {kid
                ? <span className="ls-count">{c.practiced ? `${c.sure} von ${c.practiced} geübten sicher` : "noch nicht geübt"}{(c.coverage.leicht ?? 0) > 0 && <small className="ls-kid-leicht">{wegWords(c.coverage, { kid: true })}</small>}</span>
                : null}
              {c.practiced > 0 && <StatusTag status={c.status} kid={kid} partial={c.partial} />}
            </div>
            {isOpen && (
              <div className="ls-ksections">
                {c.sections.map((s) => (
                  <div key={s.key} className="ls-ksec ls-ksec2">
                    <div className="ls-ksec-name">
                      {narrow && !printAll
                        ? <button type="button" className="ls-ksec-toggle" aria-expanded={secOpen.has(s.key)} onClick={() => toggleSec(s.key)}><ChevronRight size={16} aria-hidden="true" className={"ls-chev" + (secOpen.has(s.key) ? " open" : "")} /><b>{s.number ? `${s.number} ` : ""}{s.title}</b></button>
                        : <b>{s.number ? `${s.number} ` : ""}{s.title}</b>}
                      <small>{kid && s.homework?.open ? "Hausaufgabe" + (s.homework.due ? ` bis ${dayLabel(s.homework.due)}` : "") + " · " : ""}{s.practiced ? (kid ? `${s.sure} von ${s.practiced} geübten sicher` : sectionWords(s.coverage)) : "noch nicht geübt"}</small>
                      {kid && (s.coverage.leicht ?? 0) > 0 && <small className="ls-kid-leicht">{wegWords(s.coverage, { kid: true })}</small>}
                    </div>
                    {s.practiced > 0 ? <StatusTag status={s.status} kid={kid} partial={s.partial} /> : <span />}
                    <ul className="ls-blist" hidden={narrow && !printAll && !secOpen.has(s.key)}>
                      {s.blocks.map((b) => {
                        const levels = ([1, 2, 3] as const).filter((level) => b.trio[level]);
                        const sure = levels.filter((level) => b.trio[level]?.sure);
                        return (
                          <li key={b.id} className="ls-brow">
                            {kid
                              ? <a className="ls-brow-title" href={href.practice(b.id)}>{b.title}</a>
                              : <button type="button" className="ls-brow-title" onClick={onHistory ? () => onHistory(b.id, b.title) : undefined} title="Verlauf ansehen">{b.title}</button>}
                            <StageDots levels={levels} sure={sure} />
                            <StatusMark status={b.status} refresh={kid && b.refresh} leicht={blockZustand(b) === "leicht"} kid={kid} />
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
      {later && (kid
        ? <p className="ls-later">{later} <a href={href.home()}>Zu „Frei üben“</a></p>
        : <p className="ls-later">{later}: noch nichts verteilt{classId && <> <a href={href.teacherAssign(classId)}>Verteilen ›</a></>}</p>)}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Verlauf einer Übung

export function HistoryDialog({ classId, studentId, name, target, studentHref, onClose }: { classId: string; studentId: string; name: string; /** title leer: kommt mit den Daten (Fenster direkt über die Adresse geöffnet) */ target: { blockId: string; title: string }; /** Kapitelseite: Link zur Seite der Schüler:in */ studentHref?: string; onClose: () => void }) {
  const [data, setData] = useState<BlockHistoryDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    lernstandApi.history(classId, studentId, target.blockId).then(setData).catch((err) => setError(errorMessage(err)));
  }, [classId, studentId, target.blockId]);
  const max = Math.max(1, ...(data?.runs ?? []).map((r) => r.first + r.second + r.failed));
  return (
    <Dialog
      title={name || "Verlauf"}
      subtitle={target.title || data?.title || ""}
      onClose={onClose}
      wide
      actions={studentHref ? <a className="button secondary" href={studentHref}>Seite der Schüler:in ›</a> : undefined}
    >
      {error && <ErrorBox message={error} />}
      {!data && !error && <Loading />}
      {data && (
        <>
          <h3 className="ls-h3">Verlauf</h3>
          {data.runs.length === 0 ? <p className="muted">Noch keine Runden.</p> : (
            <>
              <div className="ls-hist" role="img" aria-label={data.runs.map((r) => `${dayLabel(r.at)} ${LEVEL_NAME[r.level]}: ${r.first} im 1. Versuch, ${r.second} im 2. Versuch, ${r.failed} ${MIT_HILFE}${r.sure ? ", Stufe sicher geworden" : ""}`).join("; ")}>
                {data.runs.map((r, i) => (
                  <div key={i} className="ls-hist-col">
                    <span className="ls-hist-mark">{r.sure && <CheckCircle2 size={16} aria-hidden="true" />}</span>
                    <span className="ls-hist-bar" style={{ height: `${((r.first + r.second + r.failed) / max) * 100}%` }}>
                      {r.failed > 0 && <i className="failed" style={{ flexGrow: r.failed }} />}
                      {r.second > 0 && <i className="second" style={{ flexGrow: r.second }} />}
                      {r.first > 0 && <i className="first" style={{ flexGrow: r.first }} />}
                    </span>
                    <span className="ls-hist-lv">{LEVEL_NAME[r.level]}</span>
                    <span className="ls-hist-day">{dayLabel(r.at)}</span>
                  </div>
                ))}
              </div>
              <p className="ls-legend ls-hist-legend">
                <span><i className="ls-sw high" aria-hidden="true" />sofort richtig</span>
                <span><i className="ls-sw mid" aria-hidden="true" />selbst verbessert</span>
                <span><i className="ls-sw low" aria-hidden="true" />{MIT_HILFE}</span>
                <span title={SURE_TEXT}><CheckCircle2 size={14} aria-hidden="true" /> Stufe sicher geworden</span>
              </p>
            </>
          )}
          <h3 className="ls-h3">{lernstandApp.solution ? "Runden und Lösungsversuche" : "Runden"}</h3>
          <StudentRuns classId={classId} studentId={studentId} blockId={target.blockId} />
        </>
      )}
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Runden und Fehler

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Runden und Fehler: oben die Aufgaben je Woche (folgen dem Zeitraum nicht), dann je Zeitraum die Häufigen Fehler (Fehlerarten in
 * mindestens 2 Runden, gezählt in Runden), Tipp und Lösungsweg und die Runden (aufklappbar mit Protokoll).
 */
function RoundsTab({ classId, studentId, preset, onPreset, since, rangeFrom, weeks }: { classId: string; studentId: string; preset: RangePreset; onPreset?: (preset: RangePreset) => void; since?: string; rangeFrom: StudentProfile["range"]; weeks: readonly WeekBar[] }) {
  const [data, setData] = useState<StudentMistakes | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [all, setAll] = useState(false);
  useEffect(() => {
    setFailed(false);
    lernstandApi.mistakes(classId, studentId, preset).then(setData).catch(() => setFailed(true));
  }, [classId, studentId, preset, attempt]);
  const groups = useMemo(() => {
    const map = new Map<string, { blockId: string; title: string; last: string; codes: StudentMistakes["byCode"] }>();
    for (const m of data?.byCode ?? []) {
      const g = map.get(m.blockId) ?? { blockId: m.blockId, title: m.title, last: m.last, codes: [] };
      if (m.last > g.last) g.last = m.last;
      g.codes.push(m);
      map.set(m.blockId, g);
    }
    // die häufigste Fehlerart (Quelle wie „Fürs Gespräch“) steht zuerst; sonst die meisten Runden
    const topId = data?.top?.blockId;
    const rounds = (g: { codes: StudentMistakes["byCode"] }) => g.codes.reduce((n, m) => Math.max(n, m.rounds), 0);
    return [...map.values()].sort((a, b) => Number(b.blockId === topId) - Number(a.blockId === topId) || rounds(b) - rounds(a) || b.last.localeCompare(a.last));
  }, [data]);
  const shown = all ? groups : groups.slice(0, 4);
  const words = RANGE_LABEL[preset];
  const hints = data?.hints && data.hints.tasks >= 10 ? data.hints : null;
  const pct = (n: number, of: number) => Math.round((n / Math.max(1, of)) * 100);
  return (
    <>
      <WeekChart all={weeks} />
      <RangeRow preset={preset} onPreset={onPreset} range={rangeFrom} />
      <Card title="Häufige Fehler" aside={<span className="muted">{words}</span>} titleAside={<InfoTip title="Häufige Fehler" text={["Fehlerarten je Übung, die in mindestens 2 Runden vorkamen.", "Gezählt in Runden: in wie vielen Runden die Fehlerart auftrat, davon in wie vielen selbst verbessert."]} />}>
          {failed ? <ErrorBox message="Konnte nicht geladen werden." onRetry={() => setAttempt((n) => n + 1)} /> : !data ? <Loading /> : groups.length === 0 ? <p className="muted">Keine Fehlerart in mindestens 2 Runden, {words}.</p> : (
            <>
              <ul className="ls-stones">
                {shown.map((g) => (
                  <li key={g.blockId} className="ls-stone">
                    <div className="ls-stone-head">
                      <b>{g.title}</b>
                      {data?.top?.blockId === g.blockId && <span className="ls-top-flag"><Flag size={14} aria-hidden="true" /> Fürs Gespräch</span>}
                      <span className="muted">{plural(g.codes.length, "Fehlerart", "Fehlerarten")}, zuletzt {dayLabel(g.last)}</span>
                    </div>
                    <div className="ls-stone-chips">
                      {[...g.codes].sort((a, b) => b.rounds - a.rounds || b.count - a.count).map((m) => (
                        <span key={m.code} className={"ls-chip" + (data?.top?.blockId === g.blockId && data.top.code === m.code ? " top" : "")} title={`zuletzt ${dayLabel(m.last)}`}>
                          <span>„{m.tag}“ <b>in {m.rounds} Runden</b>{m.fixedRounds > 0 ? `, ${m.fixedRounds} davon selbst verbessert` : ""}</span>
                        </span>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
              {groups.length > 4 && <button type="button" className="button ghost small" onClick={() => setAll(!all)}>{all ? "Weniger zeigen" : `Alle ${groups.length} Übungen zeigen`}</button>}
            </>
          )}
      </Card>
      {hints && (
        <Card title="Tipp und Lösungsweg" aside={<span className="muted">{words}</span>}>
          <p className="ls-hints-line">In {hints.tasks} Aufgaben, {words}: Tipp geöffnet in {pct(hints.hint, hints.tasks)} %, Lösungsweg gezeigt in {pct(hints.solution, hints.tasks)} %.</p>
          <p className="muted small-print">Hilfen zu nutzen ist erwünscht.</p>
        </Card>
      )}
      <Card title="Runden" aside={<span className="muted">{words}</span>} titleAside={<InfoTip title="Runden" text={["Neueste zuerst.", lernstandApp.solution ? "Antippen zeigt jede Aufgabe mit Eingaben, Tipps und Lösungsweg." : "Antippen zeigt jede Aufgabe mit Eingaben und Tipps."]} />}>
        <StudentRuns classId={classId} studentId={studentId} showTitle initialLimit={10} since={since} />
      </Card>
    </>
  );
}
