// Seite eines Kindes (KONZEPT 5, Mockup 2): Kopf mit Blättern, drei Kacheln, „Das fällt auf“ (feste Regeln, Details
// aufklappbar, ein Hauptknopf je Zeile), Hausaufgaben kompakt und Aufgaben je Woche, alle Kapitel als aufklappbare Liste
// (aktuelles Kapitel offen) mit einem Trio je Übung → Verlauf der Übung. Klassenvergleich nur als Schalter für die
// Lehrkraft (Standard aus, je Gerät gemerkt); er erscheint nie im Gesprächsbogen oder Export.
import { PraiseDialog, praiseApi } from "@schule/kern/src/ui/Praise";
import type { PraiseOverviewRow } from "../../shared/praise";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Award, CalendarDays, Check, CircleDashed, CheckCircle2, Heart, ChevronDown, ChevronLeft, ChevronRight, CalendarX, CircleCheck, ClipboardCheck, Clock, Flag, MessageCircleQuestion, MessageSquare, UserX, History, LayoutGrid,
} from "lucide-react";
import type { ClassInfo } from "../../shared/api-types";
import {
  dayLabel, homeworkTally, isEarlyDone, LEVEL_NAME, NOTICE_LABEL, SURE_TEXT, type BlockHistoryDetail, type HomeworkEntry, type KidChapterRow, type Notice, type RangePreset,
  type StudentMistakes, type StudentProfile, type WeekBar,
} from "../../shared/lernstand";
import { errorMessage } from "../../api";
import { Dialog, ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { href, navigate, type StudentTab } from "../router";
import { LeaveClassMenu } from "@schule/kern/src/ui/lernstand/LeaveClass";
import { setCodec, useEntryState } from "@schule/kern/src/ui/returnTo";
import { Tabs } from "@schule/kern/src/ui/layout";
import { StudentRuns } from "../RunLog";
import { assignableClasses, useDistribute } from "@schule/kern/src/ui/assign/useDistribute";
import { exportUrls, lernstandApi } from "./api";
import { CoverageButton, StatusTag } from "@schule/kern/src/ui/lernstand/Trio";
import { StageDots, StatusKey, StatusMark } from "./Status";
import { Card, ExportMenu, NoticeIcon, OpenQuestionsNote, RANGE_LABEL, SCOPE_NOW } from "@schule/kern/src/ui/lernstand/parts";
import { InfoTip } from "./LernstandTab";
import "./lernstand.css";
import "@schule/kern/src/ui/lernstand/studentpage.css";

/** Seite eines Kindes – eingebettet in den Reiter Lernstand der Klasse (Zeitraum kommt aus dessen Werkzeugleiste) */
export function StudentPage({ classId, studentId, tab, classes, preset, onChanged }: { classId: string; studentId: string; tab: StudentTab; classes: ClassInfo[] | null; preset: RangePreset; /** Kind aus der Klasse genommen bzw. gelöscht: Liste neu laden */ onChanged?: () => void }) {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  // nur die jüngste Anfrage zählt (schnelles Blättern: eine ältere Antwort darf die neuere nicht überschreiben)
  const latest = useRef(0);
  const load = useCallback(async () => {
    const ticket = ++latest.current;
    setError(null);
    try {
      const next = await lernstandApi.profile(classId, studentId, preset);
      if (ticket === latest.current) setProfile(next);
    } catch (err) { if (ticket === latest.current) setError(errorMessage(err)); }
  }, [classId, studentId, preset]);
  useEffect(() => { void load(); }, [load]);
  const [history, setHistory] = useState<{ blockId: string; title: string } | null>(null);
  const [printAll, setPrintAll] = useState(false);
  const [praising, setPraising] = useState(false);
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

  // beim Blättern bleibt das vorige Kind sichtbar (gedimmt), bis das neue geladen ist – die Seite springt nicht
  const p = profile;
  const stale = !!profile && profile.student.id !== studentId;
  return (
    <div className={"ls-student ls-embedded" + (stale ? " stale" : "")} aria-busy={stale || undefined}>
      {praising && p && <PraiseDialog classId={classId} studentId={studentId} name={p.student.name} onClose={() => setPraising(false)} />}
      <div className="ls-kidhead">
        <div className="ls-kidhead-main">
          {/* Zurück und Blättern in einer Zeile: die Pfeile bleiben an derselben Stelle, egal wie lang der Name ist */}
          <div className="ls-kidhead-nav">
            <a className="button secondary ls-back" href={href.lernstand(classId, "kinder")}><ChevronLeft size={18} aria-hidden="true" /> Alle Schüler:innen</a>
            <span className="ls-step">
              {p?.prev ? <a className="icon-button" href={href.teacherStudent(classId, p.prev.id, tab)} aria-label={`vorherige:r Schüler:in: ${p.prev.name}`} title={p.prev.name}><ChevronLeft size={20} /></a> : <span className="icon-button disabled" aria-hidden="true"><ChevronLeft size={20} /></span>}
              {p?.position && <small className="ls-step-pos">{p.position.index} von {p.position.total}</small>}
              {p?.next ? <a className="icon-button" href={href.teacherStudent(classId, p.next.id, tab)} aria-label={`nächste:r Schüler:in: ${p.next.name}`} title={p.next.name}><ChevronRight size={20} /></a> : <span className="icon-button disabled" aria-hidden="true"><ChevronRight size={20} /></span>}
            </span>
          </div>
          <h2 className="ls-kidhead-name">
            {p?.student.name ?? "…"}
          </h2>
          {p && (
            <p className="ls-kidhead-meta">
              <OpenQuestionsNote classId={classId} studentId={p.student.id} name={p.student.name} />
              <span>{p.student.last || p.student.hasLoggedIn ? <Clock size={14} aria-hidden="true" /> : <UserX size={14} aria-hidden="true" />} {p.student.last ? `zuletzt geübt ${dayLabel(p.student.last)}` : p.student.hasLoggedIn ? "noch nicht geübt" : "noch nie angemeldet"}</span>
              {p.student.since && <span>angemeldet seit {dayLabel(p.student.since)}</span>}
            </p>
          )}
        </div>
        {p && (
          <div className="ls-kidhead-actions">
            <a className="button primary small ls-talk-main" href={href.talkSheet(classId, studentId)}><MessageSquare size={17} aria-hidden="true" /> Gesprächsbogen ›</a>
            <button type="button" className="button ghost small" onClick={() => setPraising(true)}><Award size={17} aria-hidden="true" /> Lob schicken …</button>
            {(() => {
              const info = classes?.find((item) => item.id === classId);
              const canEdit = !!info && (!!info.adminAccess || info.access === "owner" || info.access === "shared-edit");
              return <LeaveClassMenu classId={classId} className={info?.name ?? ""} studentId={studentId} name={p.student.name} canEdit={canEdit} onDone={() => { navigate(href.lernstand(classId, "kinder")); onChanged?.(); }} />;
            })()}
            <ExportMenu
              pdfText="Vollständige Übersicht zum Ablegen oder Drucken"
              csvText="Je Übung und Woche, für Excel oder Numbers"
              onPdf={print}
              csvUrl={() => exportUrls.studentCsv(classId, studentId, preset)}
            />
          </div>
        )}
      </div>
      <div className="ls-tabs-row ls-kidtabs">
        <Tabs
          label="Bereiche"
          className="class-nav ls-kidnav"
          current={tab}
          items={[
            { id: "ueberblick", label: "Überblick", icon: <LayoutGrid size={18} aria-hidden="true" />, href: href.teacherStudent(classId, studentId) },
            { id: "hausaufgaben", label: "Hausaufgaben", icon: <ClipboardCheck size={18} aria-hidden="true" />, href: href.teacherStudent(classId, studentId, "hausaufgaben") },
            { id: "runden", label: "Runden & Fehler", icon: <History size={18} aria-hidden="true" />, href: href.teacherStudent(classId, studentId, "runden") },
          ]}
        />
      </div>
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!p && !error && <Loading />}
      {p && tab === "ueberblick" && (
        <Overview
          p={p}
          classId={classId}
          preset={preset}
          printAll={printAll}
          onHistory={(blockId, title) => setHistory({ blockId, title })}
          onAssign={(notice) => {
            if (notice.action.type !== "assign") return;
            const title = notice.text.split(",")[0].split(":")[0];
            // Vorschlag für dieses Kind: Hausaufgabe nur für es (im Dialog auf „Ganze Klasse“ umstellbar)
            distribute.open({ type: "blocks", blockIds: [notice.action.blockId], label: `„${title}“` }, { classIds: [classId], note: notice.action.note, studentIds: [studentId] });
          }}
        />
      )}
      {p && tab === "hausaufgaben" && <HomeworkList entries={p.homework} />}
      {p && tab === "runden" && <RoundsTab classId={classId} studentId={studentId} preset={preset} />}
      {history && <HistoryDialog classId={classId} studentId={studentId} name={p?.student.name ?? ""} target={history} onClose={() => setHistory(null)} />}
      {distribute.element}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Überblick

/** „Lob-Karten an dieses Kind“: die letzten drei Lob-Karten an dieses Kind (Datum mit Wochentag, Stand), Link zum Reiter Lob; ohne Karten nichts */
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
    <Card title={<><Award size={17} aria-hidden="true" className="ls-card-ic" /> Lob-Karten an dieses Kind</>} scope={list.length > 3 ? "die letzten drei" : undefined} aside={<a className="ls-tile-link" href={href.teacherClass(classId, "lob", studentId)}>Alle ({list.length}) ›</a>}>
      <ul className="praise-sent">
        {last.map((r) => (
          <li key={r.id}>
            <span className="praise-sent-day">{dayLabel(r.createdAt)}</span>
            <span className="praise-sent-what">{r.reasons.length ? r.reasons.map((x) => x.title).join(", ") : "persönlicher Satz"}</span>
            {r.thankedAt ? <span className="praise-status thanked"><Heart size={15} aria-hidden="true" /> hat sich gefreut</span>
              : r.openedAt ? <span className="praise-status opened"><Check size={15} aria-hidden="true" /> geöffnet</span>
                : <span className="praise-status unopened">– noch nicht geöffnet</span>}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Knopf-Beschriftung einer Hinweis-Aktion: öffnet ein Fenster, also mit „…“ */
const actionLabel = (label: string) => (label.endsWith("…") ? label : label + " …");

/** Knopf zu einem Hinweis (Übung ansehen / Hausaufgabe verteilen); null ohne Aktion */
function NoticeButton({ n, onHistory, onAssign }: { n: Notice; onHistory: (blockId: string, title: string) => void; onAssign: (notice: Notice) => void }) {
  if (n.action.type === "runs") { const a = n.action; return <button type="button" className="button secondary small" onClick={() => onHistory(a.blockId, n.block ?? n.text.split(":")[0].split(",")[0])}>{actionLabel(a.label)}</button>; }
  if (n.action.type === "assign") return <button type="button" className="button secondary small" onClick={() => onAssign(n)}>{actionLabel(n.action.label)}</button>;
  return null;
}

/**
 * Hinweise, die schon in „Fürs Gespräch“ stehen (Stärke, Lücke, häufiger Fehler): dort mit ihrem Knopf, in „Das fällt auf“ nicht noch einmal.
 */
function coveredBy(t: NonNullable<StudentProfile["forTalk"]>, n: Notice): "strength" | "gap" | "mistake" | null {
  if (n.kind === "err" && t.mistake) return "mistake";
  if (n.kind === "up" && t.strength === n.text) return "strength";
  if (n.kind === "tip" && t.gap === n.text) return "gap";
  return null;
}

/** „Fürs Gespräch“: je ein Satz Stärke, Lücke, häufiger Fehler (Fehlerart, Zähler, Regel, Beispiel) und Hausaufgaben – aus den vorhandenen Daten */
function ForTalk({ p, classId, onHistory, onAssign }: { p: StudentProfile; classId: string; onHistory: (blockId: string, title: string) => void; onAssign: (notice: Notice) => void }) {
  const t = p.forTalk;
  if (!t) return null;
  const button = (kind: "strength" | "gap" | "mistake") => { const n = p.notices.find((x) => coveredBy(t, x) === kind); return n ? <NoticeButton n={n} onHistory={onHistory} onAssign={onAssign} /> : null; };
  const rows: { key: string; label: string; icon: ReactNode; body: ReactNode; action?: ReactNode }[] = [];
  if (t.strength) rows.push({ key: "s", label: "Stärke", icon: <CircleCheck size={17} />, body: t.strength, action: button("strength") });
  if (t.gap) rows.push({ key: "g", label: "Noch üben", icon: <Clock size={17} />, body: t.gap, action: button("gap") });
  if (t.mistake) {
    const m = t.mistake;
    rows.push({
      key: "m", label: "Häufiger Fehler", icon: <Flag size={17} />,
      body: (
        <>
          {m.block}: „{m.tag}“ <span className="ls-talk-count">in {m.rounds} Runden</span>
          {m.rule ? <small className="ls-talk-rule">Regel: {m.rule}</small> : null}
          {m.example ? <small className="ls-talk-rule">Beispiel: {m.example.task}</small> : null}
          {m.example?.wrong && m.example.right ? <small className="ls-talk-rule">Falsch: {m.example.wrong} · richtig: {m.example.right}</small> : null}
        </>
      ),
      action: button("mistake"),
    });
  }
  rows.push({ key: "h", label: "Hausaufgaben", icon: <ClipboardCheck size={17} />, body: t.homework, action: <a className="ls-tile-link" href={href.teacherStudent(classId, p.student.id, "hausaufgaben")}>Alle Hausaufgaben ›</a> });
  return (
    <Card title="Fürs Gespräch" className="ls-fortalk">
      <ul className="ls-talk-list">
        {rows.map((r) => (
          <li key={r.key}>
            <span className="ls-talk-ic" aria-hidden="true">{r.icon}</span>
            <span className="ls-talk-label">{r.label}</span>
            <span className="ls-talk-body">{r.body}</span>
            {r.action && <span className="ls-talk-action">{r.action}</span>}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Overview({ p, classId, preset, printAll, onHistory, onAssign }: {
  p: StudentProfile;
  classId: string;
  preset: RangePreset;
  printAll: boolean;
  onHistory: (blockId: string, title: string) => void;
  onAssign: (notice: Notice) => void;
}) {
  const t = p.tiles;
  const wg = t.weekGoal && t.weekGoal.goal > 0 ? t.weekGoal : null;
  return (
    <>
      <ForTalk p={p} classId={classId} onHistory={onHistory} onAssign={onAssign} />
      <div className="ls-tiles ls-tiles-calm ls-tiles-two">
        <div className="ls-tile">
          <span className="ls-tile-label"><CalendarDays size={15} aria-hidden="true" /> Geübt</span>
          <span className="ls-tile-big">an {t.days} {t.days === 1 ? "Tag" : "Tagen"}</span>
          <span className="ls-tile-sub">{t.tasks} Aufgaben {RANGE_LABEL[preset]}</span>
        </div>
        <div className="ls-tile">
          <span className="ls-tile-label"><CircleCheck size={15} aria-hidden="true" /> Sicher <InfoTip title="Sicher" text={[SURE_TEXT, "Stand heute."]} /></span>
          <span className="ls-tile-big">{t.sure.assigned !== undefined ? `${t.sure.assignedSure ?? 0} von ${t.sure.assigned}` : `${t.sure.count} von ${t.sure.total}`}</span>
          <span className="ls-tile-sub">{t.sure.assigned !== undefined ? "verteilten Übungen" : "geübten Übungen"}{t.sure.chapter ? ` in ${t.sure.chapter.replace("Kap. ", "Kapitel ")}` : ""}{t.sure.freePracticed ? ` · +${t.sure.freePracticed} frei geübt` : ""} · {SCOPE_NOW}</span>
          {/* dieselbe Regel wie „Loben“ – nur zeigen, wenn es wirklich Neues gibt */}
          {t.sure.fresh > 0 && <span className="ls-tile-sub">{t.sure.fresh} davon neu seit {dayLabel(t.sure.freshSince)}</span>}
          {!t.sure.fresh && t.sure.better.length > 0 && <span className="ls-tile-sub">besser geworden seit {dayLabel(t.sure.freshSince)}: {t.sure.better.join(", ")}</span>}
        </div>
      </div>
      {wg && (
        <p className="ls-weekgoal">
          <CalendarDays size={15} aria-hidden="true" /> Wochenziel: {wg.goal} Übungstage je Woche ·{" "}
          {wg.target === 0 ? "diese Woche Ferien, sie zählen nicht" : `diese Woche ${wg.done} von ${wg.target}`}
          {wg.streak > 1 ? ` · ${wg.streak} Wochen in Folge erreicht` : ""}
        </p>
      )}

      <Notices notices={p.notices.filter((n) => !p.forTalk || !coveredBy(p.forTalk, n))} preset={preset} onHistory={onHistory} onAssign={onAssign} />

      <Card title="Aufgaben je Woche" scope={`die letzten Wochen im Zeitraum · ${RANGE_LABEL[preset]}`} aside={<span className="ls-legend"><span><i className="ls-sw hw" aria-hidden="true" />Hausaufgabe</span><span><i className="ls-sw free" aria-hidden="true" />frei geübt</span><span><i className="ls-sw now" aria-hidden="true" />Woche läuft</span></span>} className="ls-weekcard">
          <WeekChart all={p.weeks} />
        </Card>

      <Card title="Kapitel" scope={SCOPE_NOW} titleAside={<InfoTip title="Kapitel" text={["Balken: verteilte Übungen je Stand.", "Stand heute."]} />} aside={<span className="ls-legend-wrap"><StatusKey stages /></span>}>
        <ChapterList chapters={p.chapters} current={p.currentChapter} later={p.later} printAll={printAll} onHistory={onHistory} />
      </Card>

      {/* zuletzt: was schon an Lob geschickt wurde (stand vorher ohne Bezug mitten zwischen den Lerninhalten) */}
      <PraiseSent classId={classId} studentId={p.student.id} />
    </>
  );
}

/** Symbol je Hinweis: Nachfragen = Sprechblase mit Fragezeichen, häufiger Fehler = Flagge (nie Warndreieck) */
function KindIcon({ kind }: { kind: Notice["kind"] }) {
  if (kind === "err") return <span className="ls-fa-ic err lg" aria-hidden="true"><Flag size={18} strokeWidth={2.2} /></span>;
  if (kind === "pause") return <span className="ls-fa-ic pause lg" aria-hidden="true"><MessageCircleQuestion size={18} strokeWidth={2.2} /></span>;
  return <NoticeIcon kind={kind} large />;
}

function Notices({ notices, preset, onHistory, onAssign }: { notices: readonly Notice[]; preset: RangePreset; onHistory: (blockId: string, title: string) => void; onAssign: (notice: Notice) => void }) {
  const [open, setOpen] = useState<number | null>(null);
  // was „Fürs Gespräch“ schon sagt, steht hier nicht noch einmal; bleibt nichts übrig, entfällt die Karte
  if (notices.length === 0) return null;
  return (
    <Card title="Das fällt auf" scope={`${SCOPE_NOW} · Häufige Fehler: ${RANGE_LABEL[preset]}`} titleAside={<InfoTip title="Das fällt auf" text={["Weitere Hinweise, die oben unter „Fürs Gespräch“ noch nicht stehen."]} />} className="ls-notices ls-notices-calm">
      {(
        <ul className="ls-fa-list">
          {notices.map((n, i) => (
            <li key={n.kind + i} className="ls-fa-row">
              <KindIcon kind={n.kind} />
              <div className="ls-fa-main">
                <span className="ls-fa-kind">{NOTICE_LABEL[n.kind]}</span>
                <span className="ls-fa-text">{n.text}</span>
                {open === i && (
                  <div className="ls-fa-detail">
                    <p>{n.detail}</p>
                    <p className="muted"><b>Warum?</b> {n.why}</p>
                  </div>
                )}
              </div>
              <div className="ls-fa-actions">
                <NoticeButton n={n} onHistory={onHistory} onAssign={onAssign} />
                {/* Erklärung nur auf Wunsch: leiser Symbolknopf, in der Zeile bleibt genau ein Hauptknopf */}
                <button type="button" className="icon-button ls-fa-toggle" aria-expanded={open === i} aria-label={open === i ? "Erklärung ausblenden" : "Erklärung zeigen"} title="Erklärung" onClick={() => setOpen(open === i ? null : i)}>
                  <ChevronDown size={18} aria-hidden="true" className={open === i ? "flip" : ""} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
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
  laeuft: { label: (h) => (h.progress ? `läuft · ${h.progress.done}/${h.progress.need}` : "läuft"), cls: "run", icon: CircleDashed },
};

/** Tage bis zum Termin (heute = 0) */
const daysTo = (day: string) => Math.round((Date.parse(day + "T12:00:00") - Date.parse(todayIso() + "T12:00:00")) / 86_400_000);
const dueWords = (due: string | null) => {
  if (!due) return "ohne Termin";
  const n = daysTo(due);
  return n < 0 ? `war bis ${dayLabel(due)}` : n === 0 ? "bis heute" : n === 1 ? "bis morgen" : `bis ${dayLabel(due)} · noch ${n} Tage`;
};

/**
 * Hausaufgaben eines Kindes: oben die Bilanz (fällige erledigt – dieselbe Zählung wie die Kachel, Regel homeworkTally),
 * dann „Noch offen“ als Karten mit Fortschritt und „Vorbei“ als Zeitstrahl, neueste oben.
 */
function HomeworkList({ entries }: { entries: readonly HomeworkEntry[] }) {
  if (entries.length === 0) return <Card title="Hausaufgaben"><p className="muted">Im Zeitraum keine Hausaufgaben.</p></Card>;
  const tally = homeworkTally(entries, todayIso());
  const running = entries.filter((h) => h.state === "laeuft").sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"));
  // vorzeitig Erledigtes (noch nicht fällig) eigene Gruppe – Zählung und Liste kommen aus derselben Regel (isEarlyDone)
  const early = entries.filter((h) => h.state !== "laeuft" && isEarlyDone(h, todayIso()));
  const past = entries.filter((h) => h.state !== "laeuft" && !isEarlyDone(h, todayIso()));
  const timeline = (list: readonly HomeworkEntry[]) => (
    <ol className="ls-hw-timeline">
      {[...list].sort((a, b) => (b.due ?? b.createdAt).localeCompare(a.due ?? a.createdAt)).map((h) => {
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
  return (
    <>
      <Card className="ls-hw-sum">
        <div className="ls-hw-sum-row">
          <div className="ls-hw-big"><b>{tally.done}</b><span>von {tally.due} fälligen erledigt</span></div>
          <ul className="ls-hw-counts-big">
            <li className="ok"><Check size={16} aria-hidden="true" /><b>{tally.onTime}</b> pünktlich</li>
            <li className="late"><Clock size={16} aria-hidden="true" /><b>{tally.late}</b> später</li>
            <li className="missed"><CalendarX size={16} aria-hidden="true" /><b>{tally.missed}</b> versäumt</li>
            <li className="running"><CircleDashed size={16} aria-hidden="true" /><b>{tally.open}</b> noch offen</li>
          </ul>
        </div>
        <div className="ls-hw-strip" role="img" aria-label={chrono.map((h) => `${h.title}: ${HW_STATE[h.state].label(h)}`).join("; ")}>
          {chrono.map((h) => {
            const Icon = HW_STATE[h.state].icon;
            return <span key={h.id} className={"ls-hw-dot " + (HW_STATE[h.state].cls === "run" ? "running" : HW_STATE[h.state].cls)} title={`${h.title} · ${h.due ? `bis ${dayLabel(h.due)}` : "ohne Termin"} · ${HW_STATE[h.state].label(h)}`}><Icon size={14} aria-hidden="true" /></span>;
          })}
          <span className="ls-hw-strip-label muted">älteste → neueste</span>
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
        <Card title="Noch offen">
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

      {early.length > 0 && <Card title={`Erledigt (vorzeitig) · ${early.length}`}>{timeline(early)}</Card>}

      {past.length > 0 && <Card title="Vorbei">{timeline(past)}</Card>}
    </>
  );
}

/** Wochensäulen: Hausaufgabe (grün) und frei geübt (Koralle), Zahl über der Säule */
function WeekChart({ all }: { all: readonly WeekBar[] }) {
  // alle Wochen seit Zeitraum-Beginn; sind es zu viele (Handy 8, sonst 12), bleiben die letzten und die älteren stehen als Summe daneben
  const narrow = typeof window !== "undefined" && !!window.matchMedia?.("(max-width: 700px)").matches;
  const limit = narrow ? 8 : 12;
  const weeks = all.slice(-limit);
  const older = all.slice(0, Math.max(0, all.length - limit)).reduce((n, w) => n + w.homework + w.free, 0);
  const max = Math.max(1, ...weeks.map((w) => w.homework + w.free));
  return (
    <>
    <div className="ls-weeks" role="img" aria-label={weeks.map((w) => `KW ${w.kw}: ${w.homework} Hausaufgabe, ${w.free} frei geübt`).join("; ")}>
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
    {all.length > limit && <p className="ls-weeks-older muted">ältere Wochen: {older} {older === 1 ? "Aufgabe" : "Aufgaben"}</p>}
    </>
  );
}

// ---------------------------------------------------------------------------
// Kapitel-Liste (Lehrkraft und Kind)

export function ChapterList({ chapters, current, later, printAll = false, kid = false, onHistory }: {
  chapters: readonly KidChapterRow[];
  current: string | null;
  later: string | null;
  printAll?: boolean;
  kid?: boolean;
  onHistory?: (blockId: string, title: string) => void;
}) {
  const [open, setOpen] = useEntryState<ReadonlySet<string>>(kid ? "chapters.open.kid" : "chapters.open", () => new Set(current ? [current] : []), setCodec);
  // Handy: Abschnitte eingeklappt (Seite deutlich kürzer), Antippen klappt auf; Desktop und Druck: alles offen
  const narrow = !kid && typeof window !== "undefined" && window.matchMedia?.("(max-width: 700px)").matches;
  const [secOpen, setSecOpen] = useState<ReadonlySet<string>>(() => new Set());
  const toggleSec = (key: string) => setSecOpen((now) => { const next = new Set(now); if (next.has(key)) next.delete(key); else next.add(key); return next; });
  const toggle = (key: string) => setOpen((now) => { const next = new Set(now); if (next.has(key)) next.delete(key); else next.add(key); return next; });
  const shown = chapters.filter((c) => !c.freeOnly || c.sections.some((s) => s.blocks.some((b) => b.status !== "offen")));
  if (!shown.length) return <p className="muted">{kid ? "Hier erscheinen deine Kapitel, sobald du Übungen bekommst." : "Noch nichts verteilt."}</p>;
  return (
    <div className={"ls-klist" + (kid ? " kid" : "")}>
      {shown.map((c) => {
        const isOpen = printAll || open.has(c.key);
        const sub = kid
          ? (c.freeOnly ? "frei geübt" : c.homework?.open ? "Hausaufgabe läuft" : "")
          : `${c.freeOnly ? `${c.total} frei geübt` : `${c.total - c.free} verteilt${c.free ? ` · ${c.free} frei geübt` : ""}`}${c.homework?.open ? " · Hausaufgabe läuft" : ""}`;
        return (
          <div key={c.key} className={"ls-kchap" + (isOpen ? " open" : "")}>
            <div className="ls-kchap-head">
              <button type="button" className="ls-kchap-toggle" aria-expanded={isOpen} onClick={() => toggle(c.key)}>
                <ChevronRight size={18} aria-hidden="true" className="ls-chev" />
                <span className="ls-kchap-name"><b>Kapitel {c.number} · {c.title}</b><small>{sub}</small></span>
              </button>
              <CoverageButton coverage={c.coverage} trio={c.trio} partial={c.partial} title={`Kapitel ${c.number}`} kid={kid} size="lg" tasks={kid ? undefined : c.tasks} classTasks={c.classTasks} />
              {/* Lehrkraft: „x von y sicher“ steht schon im Knopf; hier nur, was dort fehlt */}
              {(kid || !c.practiced || c.assignedSure === undefined || c.total === c.free)
                ? <span className="ls-count">{c.practiced ? `${c.sure} von ${c.practiced} geübten sicher` : "noch nicht geübt"}</span>
                : <span className="ls-count" title={`${c.assignedSure} von ${c.total - c.free} verteilten Übungen sicher`}>{c.free ? `+${c.free} frei geübt` : ""}</span>}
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
                      <small>{kid && s.homework?.open ? "Hausaufgabe" + (s.homework.due ? ` bis ${dayLabel(s.homework.due)}` : "") + " · " : ""}{s.practiced ? `${s.sure} von ${s.practiced} geübten sicher` : "noch nicht geübt"}</small>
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
                            <StatusMark status={b.status} refresh={kid && b.refresh} />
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
        : <p className="ls-later">{`${later.replace("Kap. ", "Kapitel ")}: noch nichts verteilt`}</p>)}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Verlauf einer Übung

export function HistoryDialog({ classId, studentId, name, target, onClose }: { classId: string; studentId: string; name: string; target: { blockId: string; title: string }; onClose: () => void }) {
  const [data, setData] = useState<BlockHistoryDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    lernstandApi.history(classId, studentId, target.blockId).then(setData).catch((err) => setError(errorMessage(err)));
  }, [classId, studentId, target.blockId]);
  const max = Math.max(1, ...(data?.runs ?? []).map((r) => r.first + r.second + r.failed));
  return (
    <Dialog title={name} subtitle={target.title} onClose={onClose} wide>
      {error && <ErrorBox message={error} />}
      {!data && !error && <Loading />}
      {data && (
        <>
          <h3 className="ls-h3">Verlauf</h3>
          {data.runs.length === 0 ? <p className="muted">Noch keine Runden.</p> : (
            <>
              <div className="ls-hist" role="img" aria-label={data.runs.map((r) => `${dayLabel(r.at)} ${LEVEL_NAME[r.level]}: ${r.first} im 1. Versuch, ${r.second} im 2. Versuch, ${r.failed} mit Lösungsweg${r.sure ? ", Stufe sicher geworden" : ""}`).join("; ")}>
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
                <span><i className="ls-sw low" aria-hidden="true" />mit Lösungsweg</span>
                <span title={SURE_TEXT}><CheckCircle2 size={14} aria-hidden="true" /> Stufe sicher geworden</span>
              </p>
            </>
          )}
          <h3 className="ls-h3">Runden und Lösungsversuche</h3>
          <StudentRuns classId={classId} studentId={studentId} blockId={target.blockId} />
        </>
      )}
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Runden & Fehler

/**
 * Runden & Fehler: häufige Fehler je Übung (Fehlerarten als Chips, wie oft und wie oft selbst verbessert), Tipp und
 * Lösungsweg als zwei Balken, darunter die Runden (aufklappbar mit Protokoll).
 */
function RoundsTab({ classId, studentId, preset }: { classId: string; studentId: string; preset: RangePreset }) {
  const [data, setData] = useState<StudentMistakes | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [all, setAll] = useState(false);
  useEffect(() => {
    setFailed(false);
    lernstandApi.mistakes(classId, studentId, preset).then(setData).catch(() => setFailed(true));
  }, [classId, studentId, preset, attempt]);
  const groups = useMemo(() => {
    const map = new Map<string, { blockId: string; title: string; count: number; fixed: number; last: string; codes: StudentMistakes["byCode"] }>();
    for (const m of data?.byCode ?? []) {
      const g = map.get(m.blockId) ?? { blockId: m.blockId, title: m.title, count: 0, fixed: 0, last: m.last, codes: [] };
      g.count += m.count; g.fixed += m.fixed; if (m.last > g.last) g.last = m.last; g.codes.push(m);
      map.set(m.blockId, g);
    }
    // der häufigste Fehler (Quelle wie „Fürs Gespräch“) steht zuerst; sonst die meisten Fehler
    const topId = data?.top?.blockId;
    return [...map.values()].sort((a, b) => Number(b.blockId === topId) - Number(a.blockId === topId) || b.count - a.count || b.last.localeCompare(a.last));
  }, [data]);
  const shown = all ? groups : groups.slice(0, 4);
  const pct = (n: number, of: number) => Math.round((n / Math.max(1, of)) * 100);
  return (
    <>
      <Card title="Häufige Fehler" titleAside={<InfoTip title="Häufige Fehler" text={["Fehlerarten je Übung im gewählten Zeitraum.", "Zahl: wie oft aufgetreten und wie oft selbst verbessert."]} />}>
          {failed ? <ErrorBox message="Konnte nicht geladen werden." onRetry={() => setAttempt((n) => n + 1)} /> : !data ? <Loading /> : groups.length === 0 ? <p className="muted">Bisher keine wiederkehrenden Fehler gefunden.</p> : (
            <>
              <ul className="ls-stones">
                {shown.map((g) => (
                  <li key={g.blockId} className="ls-stone">
                    <div className="ls-stone-head">
                      <b>{g.title}</b>
                      {data?.top?.blockId === g.blockId && <span className="ls-top-flag"><Flag size={14} aria-hidden="true" /> Häufiger Fehler</span>}
                      <span className="muted">{g.count} Fehler · zuletzt {dayLabel(g.last)}</span>
                    </div>
                    <div className="ls-stone-chips">
                      {g.codes.sort((a, b) => b.rounds - a.rounds || b.count - a.count).map((m) => (
                        <span key={m.code} className={"ls-chip" + (data?.top?.blockId === g.blockId && data.top.code === m.code ? " top" : "")} title={`${m.rounds} ${m.rounds === 1 ? "Runde" : "Runden"} · ${m.count}-mal · ${m.fixed} selbst verbessert · zuletzt ${dayLabel(m.last)}`}>
                          „{m.tag}“ <b>{m.count}×</b>
                        </span>
                      ))}
                    </div>
                    <div className="ls-stone-fix">
                      <span className="ls-hw-bar"><i style={{ width: `${pct(g.fixed, g.count)}%` }} /></span>
                      <small>{g.fixed} von {g.count} selbst verbessert</small>
                    </div>
                  </li>
                ))}
              </ul>
              {groups.length > 4 && <button type="button" className="button ghost small" onClick={() => setAll(!all)}>{all ? "Weniger zeigen" : `Alle ${groups.length} Übungen zeigen`}</button>}
            </>
          )}
      </Card>
      {data?.hints && (
        <Card title="Tipp und Lösungsweg">
          {(
            <div className="ls-meters">
              <p className="muted">bei {data.hints.tasks} Aufgaben mit gespeicherten Versuchen</p>
              {([["Tipp geöffnet", data.hints.hint], ["Lösungsweg gezeigt", data.hints.solution]] as const).map(([label, n]) => (
                <div key={label} className="ls-meter-row">
                  <span>{label}</span>
                  <span className="ls-hw-bar"><i style={{ width: `${pct(n, data.hints!.tasks)}%` }} /></span>
                  <b>{pct(n, data.hints!.tasks)} %</b>
                </div>
              ))}
            </div>
          )}
          <p className="muted small-print">Hilfen zu nutzen ist erwünscht. Gespeicherte Versuche werden nach 365 Tagen gelöscht.</p>
        </Card>
      )}
      <Card title="Runden" titleAside={<InfoTip title="Runden" text="Neueste zuerst. Antippen zeigt jede Aufgabe mit Eingaben, Tipps und Lösungsweg." />}>
        <StudentRuns classId={classId} studentId={studentId} showTitle initialLimit={10} />
      </Card>
    </>
  );
}
