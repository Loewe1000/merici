// Prüfansicht einer Einheit (Übung × Stufe), für Admins und Lehrkräfte mit dem Recht „Aufgaben prüfen“: Beispielaufgaben mit festen Seeds (‹ ›, „Andere Zahlen“), die
// Aufgabe wie im Player, Lösung mit Lösungsweg, Tipps und alle Rückmeldungen als Karten; „Ausprobieren“ spielt genau
// diese Aufgabe im Player durch. Rechts (schmal: darunter) die drei Häkchen – ok sofort, „Problem“ mit Notiz und
// optional einer Meldung. Tasten: 1/2/3 ok an/aus, Umschalt+1/2/3 Problem, A alle ok, ←/→ Beispiel, N nächste offene.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, ArrowDown, ArrowLeft, Check, ChevronLeft, ChevronRight, ExternalLink, Flag, History, Keyboard, Lightbulb, ListChecks, Play, RefreshCw, Route, SkipForward, X } from "lucide-react";
import { collectGaps, createRng, formatNumber, generateTask, getBlockDef, LEVEL_LABELS, type Content, type Level, type Step, type Task } from "@app/src/content";
import {
  REVIEW_ASPECTS, REVIEW_ASPECT_HINT, REVIEW_ASPECT_LABEL, REVIEW_STATE_LABEL, reviewSeed,
  type ReviewAspect, type ReviewAspectInfo, type ReviewMark, type ReviewUnit,
} from "../../shared/review";
import { gradeLabel } from "@schule/kern/src/shared/grades";
import { api, errorMessage } from "@app/src/api";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { ContentView } from "@app/src/ui/content/ContentView";
import { RichText } from "@app/src/ui/content/richText";
import { ErrorBoundary } from "@schule/kern/src/ui/ErrorBoundary";
import { FeedbackCard } from "@schule/kern/src/ui/kit/FeedbackCard";
import { href, navigate } from "@app/src/ui/router";
import { ReviewBodyView, TaskBodyView } from "../TaskBody";
import { TryoutDialog } from "@app/src/ui/Tryout";
import { reviewFilter, StateChip } from "./AdminReviews";
import { gapOptionLists } from "./gapOptions";
import { invalidateReviewBadges } from "./badges";
import "./review.css";
import { profil } from "@schule/kern/src/shared/profil";

/** wie REPORTS_CHANGED in TeacherReports.tsx (Zähler „Meldungen“ neu laden) – ohne Import, sonst Kreis */
const REPORTS_CHANGED = `${profil.storage.dash}-reports-changed`;

const dayTime = (iso: string) => new Date(iso).toLocaleString("de-DE", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Beispiel `index` (fester Seed) – dieselbe Aufgabe wie im Fingerabdruck des Servers */
function sampleTask(blockId: string, level: Level, index: number): { task: Task } | { error: string } | null {
  const def = getBlockDef(blockId);
  if (!def) return null;
  try { return { task: generateTask(def, level, createRng(reviewSeed(index))) }; } catch (error) { return { error: error instanceof Error ? error.message : String(error) }; }
}

// ---------------------------------------------------------------------------
// Rückmeldungen einer Aufgabe (alle mistakes, wo auch immer sie im Inhalt stehen)

interface FeedbackItem { field: number | null; trigger: string | null; remark: boolean; detail: { message: string; why?: string; tag?: string; rule?: string; next?: string; nextShow?: Content[] } }

const show = (value: unknown): string => (typeof value === "number" ? formatNumber(value) : Array.isArray(value) ? `(${value.map(show).join("|")})` : String(value));

/** wodurch die Rückmeldung ausgelöst wird (Eingabe, Option, Term …) */
function triggerOf(owner: Record<string, unknown>, mistake: Record<string, unknown>): string | null {
  const list = (key: string) => (Array.isArray(owner[key]) ? (owner[key] as unknown[]) : null);
  if ("value" in mistake) return show(mistake.value);
  if ("option" in mistake && typeof mistake.option === "number") return `„${String(list("options")?.[mistake.option] ?? mistake.option + 1)}“`;
  for (const key of ["term", "equation", "interval", "text"]) if (typeof mistake[key] === "string") return String(mistake[key]);
  if (Array.isArray(mistake.order)) { const items = list("items"); return (mistake.order as number[]).map((i) => String(items?.[i] ?? i + 1)).join(" · "); }
  if ("left" in mistake && "right" in mistake) return `${String(list("left")?.[mistake.left as number] ?? "")} → ${String(list("right")?.[mistake.right as number] ?? "")}`;
  if ("count" in mistake) return show(mistake.count);
  if ("at" in mistake) return show(mistake.at);
  return null;
}

function feedbackOf(step: Step): FeedbackItem[] {
  const out: FeedbackItem[] = [];
  let gaps: object[] = [];
  try { gaps = collectGaps(step); } catch { /* ältere Form */ }
  const fieldOf = (obj: object) => { const index = gaps.indexOf(obj); return index >= 0 && gaps.length > 1 ? index + 1 : null; };
  const seen = new Set<string>();
  const walk = (value: unknown) => {
    if (Array.isArray(value)) { value.forEach(walk); return; }
    if (!value || typeof value !== "object") return;
    const obj = value as Record<string, unknown>;
    for (const [key, item] of Object.entries(obj)) {
      if (key === "mistakes" && Array.isArray(item)) {
        for (const raw of item) {
          if (!raw || typeof raw !== "object" || typeof (raw as { message?: unknown }).message !== "string") continue;
          const m = raw as Record<string, unknown>;
          const id = JSON.stringify([triggerOf(obj, m), m.message]);
          if (seen.has(id)) continue;
          seen.add(id);
          const text = (k: string) => (typeof m[k] === "string" ? (m[k] as string) : undefined);
          out.push({ field: fieldOf(obj), trigger: triggerOf(obj, m), remark: m.remark === true, detail: { message: m.message as string, why: text("why"), tag: text("tag"), rule: text("rule"), next: text("next"), nextShow: Array.isArray(m.nextShow) ? (m.nextShow as Content[]) : undefined } });
        }
      } else if (key !== "nextShow") walk(item);
    }
  };
  walk(step.content);
  return out;
}

/** Antwortmöglichkeiten aller Auswahl-Lücken eines Schritts (richtige markiert), damit man die Ablenker prüfen kann */
function GapOptions({ step }: { step: Step }) {
  const lists = useMemo(() => gapOptionLists(step), [step]);
  if (!lists.length) return null;
  return (
    <ul className="rv-options" aria-label="Auswahllisten">
      {lists.map((list, index) => (
        <li key={index}>
          <span className="rv-options-title small-print muted">{list.field ? `Auswahl in Feld ${list.field}` : "Auswahl"}</span>
          <ul className="rv-option-list">
            {list.options.map((option, i) => (
              <li key={i} className={"rv-option" + (option.answer ? " is-answer" : option.alsoRight ? " is-also" : "")}>
                {option.answer || option.alsoRight ? <Check size={14} aria-hidden="true" /> : null}
                <RichText text={option.text} formulas />
                {option.answer && <span className="visually-hidden"> (richtig)</span>}
                {option.alsoRight && <span className="visually-hidden"> (auch richtig)</span>}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

function FeedbackList({ step }: { step: Step }) {
  const items = useMemo(() => feedbackOf(step), [step]);
  const [open, setOpen] = useState<number | null>(null);
  if (!items.length) return <p className="muted small-print">Keine gezielten Rückmeldungen. Bei Fehlern sehen Schüler:innen nur „Deine … stimmt noch nicht.“</p>;
  return (
    <ul className="rv-fb-list">
      {items.map((item, index) => (
        <li key={index}>
          <p className="rv-fb-when small-print">{item.remark ? "Hinweis" : "Rückmeldung"}{item.field ? ` in Feld ${item.field}` : ""}{item.trigger ? <> bei <strong>{item.trigger}</strong></> : null}</p>
          <FeedbackCard detail={item.detail} others={0} othersTappable={false} open={open === index} onToggle={() => setOpen(open === index ? null : index)} anchor={() => null} />
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Vorher/Nachher (Zeilen-Diff)

function lineDiff(before: string, after: string): { kind: "same" | "del" | "add"; text: string }[] {
  const a = before.split("\n"), b = after.split("\n");
  const n = a.length, m = b.length;
  const lcs = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
  const out: { kind: "same" | "del" | "add"; text: string }[] = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { out.push({ kind: "same", text: a[i] }); i++; j++; }
    else if (i < n && (j >= m || lcs[i + 1][j] >= lcs[i][j + 1])) { out.push({ kind: "del", text: a[i] }); i++; }
    else { out.push({ kind: "add", text: b[j] }); j++; }
  }
  // unveränderte Zeilen nur als Kontext (eine Zeile vor/nach einer Änderung), sonst „…“
  const near = (index: number) => out.slice(Math.max(0, index - 1), index + 2).some((line) => line.kind !== "same");
  const shown: typeof out = [];
  out.forEach((line, index) => {
    if (line.kind !== "same" || near(index)) shown.push(line);
    else if (shown.at(-1)?.text !== "…") shown.push({ kind: "same", text: "…" });
  });
  return shown;
}

function ChangeBox({ change }: { change: NonNullable<ReviewUnit["change"]> }) {
  const [open, setOpen] = useState(false);
  const diff = useMemo(() => lineDiff(change.before, change.after), [change]);
  const changed = diff.filter((line) => line.kind === "add").length;
  return (
    <div className="rv-change">
      <p><History size={18} aria-hidden="true" /> <strong>Geändert seit der Prüfung</strong> <span className="muted small-print">vom {dayTime(change.reviewedAt)}</span></p>
      <button type="button" className="link-button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Vorher/Nachher ausblenden" : `Vorher/Nachher (Beispiel 1, ${changed} ${changed === 1 ? "Zeile" : "Zeilen"} geändert)`}</button>
      {open && (
        <pre className="rv-diff">
          {diff.map((line, index) => <span key={index} className={"d-" + line.kind}>{line.kind === "add" ? "+ " : line.kind === "del" ? "− " : "  "}{line.text}{"\n"}</span>)}
        </pre>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Häkchen

function AspectRow({ aspect, info, index, busy, admin, onSet, onClear, problemOpen, setProblemOpen }: {
  aspect: ReviewAspect;
  /** nur Admins können die Meldung unter Verwaltung → Meldungen öffnen */
  admin: boolean;
  info: ReviewAspectInfo | undefined;
  index: number;
  busy: boolean;
  onSet: (status: ReviewMark, note: string | null, ticket: boolean) => Promise<boolean>;
  onClear: () => void;
  problemOpen: boolean;
  setProblemOpen: (open: boolean) => void;
}) {
  const [note, setNote] = useState(info?.note ?? "");
  const [ticket, setTicket] = useState(!info?.reportId);
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { setNote(info?.note ?? ""); setTicket(!info?.reportId); }, [info?.note, info?.reportId]);
  useEffect(() => { if (problemOpen) area.current?.focus(); }, [problemOpen]);
  const status = info?.status ?? null;
  const save = async () => { if (await onSet("problem", note.trim() || null, ticket)) setProblemOpen(false); };
  return (
    <div className={"rv-aspect" + (status ? " " + status : "") + (info?.stale ? " stale" : "")}>
      <div className="rv-aspect-head">
        <span className="rv-key" aria-hidden="true">{index + 1}</span>
        <span className="rv-aspect-name">
          <strong>{REVIEW_ASPECT_LABEL[aspect]}</strong>
          <span className="muted small-print">{REVIEW_ASPECT_HINT[aspect]}</span>
        </span>
        {info?.stale && <span className="rv-chip s-geaendert">geändert</span>}
      </div>
      <div className="rv-aspect-actions" role="group" aria-label={REVIEW_ASPECT_LABEL[aspect]}>
        <button type="button" className={"rv-btn ok" + (status === "ok" ? " on" : "")} aria-pressed={status === "ok"} disabled={busy} onClick={() => (status === "ok" && !info?.stale ? onClear() : void onSet("ok", null, false))}>
          <Check size={18} aria-hidden="true" /> ok
        </button>
        <button type="button" className={"rv-btn problem" + (status === "problem" ? " on" : "")} aria-pressed={status === "problem"} aria-expanded={problemOpen} disabled={busy} onClick={() => setProblemOpen(!problemOpen)}>
          <AlertTriangle size={17} aria-hidden="true" /> Problem
        </button>
        {status && <button type="button" className="rv-btn clear" disabled={busy} onClick={onClear} aria-label={`${REVIEW_ASPECT_LABEL[aspect]} zurücksetzen`} title="Zurücksetzen (ungeprüft)"><X size={16} aria-hidden="true" /></button>}
      </div>
      {problemOpen ? (
        <div className="rv-problem">
          <textarea
            ref={area}
            value={note}
            rows={3}
            maxLength={1000}
            placeholder="Was stimmt nicht? (optional)"
            aria-label={`Notiz: ${REVIEW_ASPECT_LABEL[aspect]}`}
            onChange={(event) => setNote(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) { event.preventDefault(); void save(); }
              if (event.key === "Escape") { event.preventDefault(); setProblemOpen(false); }
            }}
          />
          <label className="rv-ticket">
            <input type="checkbox" checked={ticket} onChange={(event) => setTicket(event.target.checked)} />
            <span>{info?.reportId ? "Meldung aktualisieren" : "Als Meldung anlegen"}</span>
          </label>
          <div className="rv-problem-actions">
            <button type="button" className="button secondary small" onClick={() => setProblemOpen(false)}>Abbrechen</button>
            <button type="button" className="button primary small rv-save-problem" disabled={busy} onClick={() => void save()}>Speichern</button>
          </div>
        </div>
      ) : info && (info.note || info.reportId) ? (
        <div className="rv-note small-print">
          {info.note && <p>{info.note}</p>}
          {info.reportId && (admin
            ? <a href={href.teacherAdmin("meldungen")} className="rv-report-link"><Flag size={14} aria-hidden="true" /> Meldung angelegt</a>
            : <span className="rv-report-link"><Flag size={14} aria-hidden="true" /> Meldung angelegt</span>)}
        </div>
      ) : null}
      {info && <p className="muted small-print rv-who">{info.reviewerName ?? "Prüfung"}, {dayTime(info.updatedAt)}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------

function Panel({ icon, title, children, className = "" }: { icon: ReactNode; title: string; children: ReactNode; className?: string }) {
  return (
    <section className={"rv-panel " + className}>
      <h3 className="rv-panel-title">{icon} {title}</h3>
      {children}
    </section>
  );
}

/** Aufgabe, Lösung und Lösungsweg, Tipps und Rückmeldungen einer Beispielaufgabe (eigene Funktion: auch vom Test reviewRender.harness.tsx gerendert) */
export function ReviewPanels({ task }: { task: Task }) {
  return (
    <ErrorBoundary where="pruefung" fallback={() => <p className="notice notice-error">Diese Aufgabe lässt sich nicht anzeigen.</p>}>
      <Panel icon={<ListChecks size={18} aria-hidden="true" />} title="Aufgabe" className="rv-task">
        <div className="preview-task"><TaskBodyView task={task} solution={false} /></div>
        {task.steps.map((step, index) => <GapOptions key={index} step={step} />)}
      </Panel>
      <Panel icon={<Route size={18} aria-hidden="true" />} title="Lösung und Lösungsweg" className="rv-solution">
        <ReviewBodyView task={task} steps={task.steps.map(() => ({ checks: [], hintOpened: false, solutionShown: false }))} />
      </Panel>
      <Panel icon={<Lightbulb size={18} aria-hidden="true" />} title="Tipps und Rückmeldungen" className="rv-hints">
        {task.steps.map((step, index) => (
          <div key={index} className="rv-hint-step">
            {task.steps.length > 1 && <p className="step-number">Schritt {index + 1} von {task.steps.length}</p>}
            <div className="rv-tip">
              <span className="rv-tip-label"><Lightbulb size={16} aria-hidden="true" /> Tipp</span>
              <span><RichText text={step.hint} formulas /></span>
            </div>
            {step.hintShow && step.hintShow.length > 0 && (
              <div className="rv-tip rv-tip2">
                <span className="rv-tip-label"><Lightbulb size={16} aria-hidden="true" /> Noch ein Tipp (Bild)</span>
                <div className="rv-tip-show"><ContentView content={step.hintShow} /></div>
              </div>
            )}
            <FeedbackList step={step} />
          </div>
        ))}
      </Panel>
    </ErrorBoundary>
  );
}

export function ReviewScreen({ blockId, level, admin }: { blockId: string; level: Level; admin: boolean }) {
  const [unit, setUnit] = useState<ReviewUnit | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sample, setSample] = useState(0);
  const [trying, setTrying] = useState(false);
  const [problemOpen, setProblemOpen] = useState<ReviewAspect | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [keysOpen, setKeysOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    setUnit(null); setError(null); setSample(0); setProblemOpen(null); setNotice(null);
    api.reviewUnit(blockId, level).then((result) => { if (alive) setUnit(result); }).catch((err) => { if (alive) setError(errorMessage(err)); });
    return () => { alive = false; };
  }, [blockId, level]);

  const result = useMemo(() => sampleTask(blockId, level, sample), [blockId, level, sample]);
  const task = result && "task" in result ? result.task : null;

  const apply = useCallback((next: ReviewUnit) => { setUnit(next); invalidateReviewBadges(); }, []);
  const setAspect = useCallback(async (aspect: ReviewAspect, status: ReviewMark, note: string | null, ticket: boolean): Promise<boolean> => {
    setBusy(true); setError(null);
    try {
      const next = await api.setReview(blockId, level, aspect, { status, note, ticket, sample });
      apply(next);
      if (ticket && status === "problem") { setNotice("Meldung angelegt. Die Admins sehen sie unter Verwaltung → Meldungen."); window.dispatchEvent(new Event(REPORTS_CHANGED)); }
      return true;
    } catch (err) { setError(errorMessage(err)); return false; } finally { setBusy(false); }
  }, [blockId, level, sample, apply]);
  const clearAspect = useCallback(async (aspect: ReviewAspect) => {
    setBusy(true); setError(null);
    try { apply(await api.clearReview(blockId, level, aspect)); } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }, [blockId, level, apply]);
  const allOk = useCallback(async () => {
    for (const aspect of REVIEW_ASPECTS) {
      const info = unit?.aspects.find((item) => item.aspect === aspect);
      if (info?.status === "ok" && !info.stale) continue;
      if (!(await setAspect(aspect, "ok", null, false))) return;
    }
  }, [unit, setAspect]);

  const goNext = useCallback(async () => {
    setBusy(true);
    try {
      const filter = reviewFilter();
      const { next } = await api.reviewNext({ blockId, level }, { grade: filter.grade, chapter: filter.chapter });
      if (next) navigate(href.teacherReview(next.blockId, next.level));
      else setNotice("Keine offene Einheit mehr, alles geprüft.");
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }, [blockId, level]);

  // Tastenkürzel (nicht beim Schreiben, nicht über dem Ausprobieren-Fenster)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (trying || !unit || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.closest("input, textarea, select, [contenteditable='true']") || target.closest("[role='dialog']"))) return;
      const digit = /^Digit([123])$/.exec(event.code);
      if (digit) {
        event.preventDefault();
        const aspect = REVIEW_ASPECTS[Number(digit[1]) - 1];
        if (event.shiftKey) { setProblemOpen(aspect); return; }
        const info = unit.aspects.find((item) => item.aspect === aspect);
        if (info?.status === "ok" && !info.stale) void clearAspect(aspect); else void setAspect(aspect, "ok", null, false);
        return;
      }
      if (event.key === "ArrowRight") { event.preventDefault(); setSample((n) => n + 1); }
      else if (event.key === "ArrowLeft") { event.preventDefault(); setSample((n) => Math.max(0, n - 1)); }
      else if (event.key === "n" || event.key === "N") { event.preventDefault(); void goNext(); }
      else if (event.key === "a" || event.key === "A") { event.preventDefault(); void allOk(); }
      else if (event.key === "p" || event.key === "P") { event.preventDefault(); if (task) setTrying(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [trying, unit, task, setAspect, clearAspect, goNext, allOk]);

  if (error && !unit) return <div className="rv"><BackLink /><ErrorBox message={error} /></div>;
  if (!unit) return <Loading />;

  return (
    <div className="rv rv-screen">
      <BackLink />
      <header className="rv-head">
        <div className="rv-head-text">
          <h2 className="rv-title">{unit.title}</h2>
          <p className="muted small-print">Kl. {gradeLabel(unit.grade)} · Kapitel {unit.chapter}{unit.chapterTitle ? ` ${unit.chapterTitle}` : ""}{unit.section ? ` · ${unit.section}` : ""} · <a href={href.block(unit.blockId)}>Übung <ExternalLink size={13} aria-hidden="true" /></a></p>
        </div>
        <StateChip state={unit.state} />
      </header>
      <div className="rv-levels seg" role="group" aria-label="Stufe">
        {unit.otherLevels.map((item) => (
          <a key={item.level} href={href.teacherReview(unit.blockId, item.level)} className={"rv-level" + (item.level === unit.level ? " on" : "")} aria-current={item.level === unit.level ? "page" : undefined}>
            {LEVEL_LABELS[item.level]} <span className={"rv-dot s-" + item.state} title={REVIEW_STATE_LABEL[item.state]} aria-label={REVIEW_STATE_LABEL[item.state]} />
          </a>
        ))}
      </div>
      {unit.levelText && <p className="muted small-print rv-leveltext">{LEVEL_LABELS[unit.level]}: {unit.levelText}</p>}
      {unit.change && <ChangeBox change={unit.change} />}

      <div className="rv-grid">
        <div className="rv-content">
          <div className="rv-samples">
            <div className="rv-sample-nav" role="group" aria-label="Beispielaufgabe">
              <button type="button" className="button secondary small" disabled={sample === 0} onClick={() => setSample(sample - 1)} aria-label="Voriges Beispiel"><ChevronLeft size={18} aria-hidden="true" /></button>
              <span className="rv-sample-no">Beispiel {sample + 1}</span>
              <button type="button" className="button secondary small" onClick={() => setSample(sample + 1)} aria-label="Nächstes Beispiel"><ChevronRight size={18} aria-hidden="true" /></button>
            </div>
            <button type="button" className="button secondary small" onClick={() => setSample(sample + 1)}><RefreshCw size={16} aria-hidden="true" /> Andere Zahlen</button>
            <button type="button" className="button primary small" disabled={!task} onClick={() => setTrying(true)}><Play size={16} aria-hidden="true" /> Ausprobieren</button>
            <button type="button" className="link-button small-print rv-jump" onClick={() => document.querySelector(".rv-side")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
              <ArrowDown size={15} aria-hidden="true" /> Zu den Häkchen
            </button>
          </div>
          {result && "error" in result && <p className="notice notice-error">Beispiel konnte nicht erzeugt werden: {result.error}</p>}
          {!result && <p className="calm-note">Für diese Übung gibt es keinen Generator.</p>}
          {task && (
            <ReviewPanels key={sample} task={task} />
          )}
        </div>

        <aside className="rv-side" aria-label="Prüfen">
          <div className="rv-checks">
            {REVIEW_ASPECTS.map((aspect, index) => (
              <AspectRow
                key={aspect}
                aspect={aspect}
                index={index}
                info={unit.aspects.find((item) => item.aspect === aspect)}
                busy={busy}
                admin={admin}
                onSet={(status, note, ticket) => setAspect(aspect, status, note, ticket)}
                onClear={() => void clearAspect(aspect)}
                problemOpen={problemOpen === aspect}
                setProblemOpen={(open) => setProblemOpen(open ? aspect : null)}
              />
            ))}
          </div>
          {error && <p className="notice notice-error small-print" role="alert">{error}</p>}
          {notice && <p className="rv-notice small-print" role="status">{notice}</p>}
          <div className="rv-side-actions">
            <button type="button" className="button secondary" disabled={busy} onClick={() => void allOk()}><Check size={18} aria-hidden="true" /> Alle ok</button>
            <button type="button" className="button primary" disabled={busy} onClick={() => void goNext()} title="Weiter zur nächsten ungeprüften Einheit (N)">Weiter <SkipForward size={18} aria-hidden="true" /></button>
          </div>
          <button type="button" className="link-button muted small-print rv-keys-toggle" aria-expanded={keysOpen} onClick={() => setKeysOpen(!keysOpen)}><Keyboard size={15} aria-hidden="true" /> Tastenkürzel</button>
          {keysOpen && (
            <dl className="rv-keys small-print">
              <div><dt>1 · 2 · 3</dt><dd>ok an/aus</dd></div>
              <div><dt>⇧ 1 · 2 · 3</dt><dd>Problem mit Notiz</dd></div>
              <div><dt>A</dt><dd>alle ok</dd></div>
              <div><dt>← →</dt><dd>Beispiel</dd></div>
              <div><dt>P</dt><dd>ausprobieren</dd></div>
              <div><dt>N</dt><dd>nächste offene</dd></div>
              <div><dt>⌘/Strg ↵</dt><dd>Notiz speichern</dd></div>
            </dl>
          )}
          {unit.log.length > 0 && (
            <details className="rv-log small-print">
              <summary>Verlauf</summary>
              <ul>
                {unit.log.map((entry, index) => (
                  <li key={index}>
                    <span className="muted">{dayTime(entry.at)}</span> · {REVIEW_ASPECT_LABEL[entry.aspect]}: <strong>{entry.status === "cleared" ? "zurückgesetzt" : entry.status === "ok" ? "ok" : "Problem"}</strong>
                    {entry.note && <>, {entry.note}</>}
                    {entry.reviewerName && <span className="muted"> ({entry.reviewerName})</span>}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </aside>
      </div>
      {trying && task && <TryoutDialog task={task} onClose={() => setTrying(false)} />}
    </div>
  );
}

function BackLink() {
  return <a className="rv-back" href={href.teacherAdmin("pruefung")}><ArrowLeft size={16} aria-hidden="true" /> Übersicht</a>;
}

