// Prüfansicht einer Einheit (Übung × Stufe), für Admins und Lehrkräfte mit dem Recht „Aufgaben prüfen“: geführt, eine Frage je
// Bildschirm (Aufgabe, Lösung, Tipps, dann einzelne falsche Eingaben mit ihrer Rückmeldung), jeweils „Passt“ oder „Passt nicht“.
// „Passt nicht“ fragt nach dem Grund und legt immer eine Meldung an. Beispielaufgaben mit festen Seeds („Andere Zahlen“),
// „Ausprobieren“ spielt genau diese Aufgabe im Player durch. Tasten: J/↵ passt, N passt nicht, ← zurück, P ausprobieren.
// Gemeinsam für alle Apps; wie Aufgabe, Lösung, Tipps und Rückmeldungen aussehen, liefert die App (src/ui/review.app.tsx).
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { AlertTriangle, ArrowLeft, Check, ChevronLeft, ExternalLink, Flag, History, Play, RefreshCw, SkipForward, X } from "lucide-react";
import { createRng, generateTask, getBlockDef, LEVEL_LABELS, type Level, type Task } from "@app/src/content";
import {
  REVIEW_ASPECTS, REVIEW_ASPECT_LABEL, REVIEW_STATE_LABEL, reviewSeed,
  type ReviewAspect, type ReviewMark, type ReviewUnit,
} from "../../shared/review";
import { gradeLabel } from "../../shared/grades";
import { api, errorMessage } from "@app/src/api";
import { ErrorBox, Loading } from "../common";
import { ErrorBoundary } from "../ErrorBoundary";
import { href, navigate } from "@app/src/ui/router";
import { TryoutDialog } from "@app/src/ui/Tryout";
import { reviewParts } from "@app/src/ui/review.app";
import { useUngespeichert } from "../ungespeichert";
import { reviewFilter, StateChip } from "./AdminReviews";
import { invalidateReviewBadges } from "./badges";
import "./review.css";
import { profil } from "../../shared/profil";

/** eine gezielte Rückmeldung zum Abfragen (Inhalt `data` gehört der App) */
export interface ReviewFeedbackEntry { key: string; label: string; data: unknown }

/** Darstellung der App (src/ui/review.app.tsx): Aufgabe, Lösung, Tipps und Rückmeldungen einer Beispielaufgabe */
export interface ReviewAppParts {
  /** Aufgabe, wie das Kind sie sieht (ohne Lösung), samt allem, was zur Darstellung gehört (z. B. Auswahllisten) */
  TaskView: ComponentType<{ task: Task }>;
  /** Lösung und Lösungsweg */
  SolutionView: ComponentType<{ task: Task }>;
  /** Tipps (mit der Aufgabe klein als Zusammenhang) */
  TipsView: ComponentType<{ task: Task }>;
  /** gezielte Rückmeldungen auf falsche Eingaben, je eine Frage (hidden: gleich gebaute, nicht einzeln abgefragt) */
  feedback(task: Task): { items: ReviewFeedbackEntry[]; hidden: number };
  /** dieselbe Rückmeldung in einem anderen Beispiel (null: gibt es dort nicht) */
  matchFeedback(task: Task, primary: Task, entry: ReviewFeedbackEntry): ReviewFeedbackEntry | null;
  FeedbackView: ComponentType<{ task: Task; entry: ReviewFeedbackEntry }>;
  /** Hinweis unter den Tipps, wenn es keine gezielten Rückmeldungen gibt */
  noFeedbackNote: string;
  /** Name eines Jahrgangs (Standard „Kl. 7“, „Kl. 12/13“), z. B. „EP“ oder „Q1“ */
  gradeName?(grade: number): string;
  /** Knopf für drei neue Beispiele (Standard „Andere Zahlen“) */
  otherSamplesLabel?: string;
}

/** Jahrgang mit Namen der App, sonst „Kl. …“ */
export const reviewGradeName = (grade: number): string => reviewParts.gradeName?.(grade) ?? `Kl. ${gradeLabel(grade)}`;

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

// ---------------------------------------------------------------------------
// Geführte Prüfung: eine Frage je Bildschirm („Passt“ / „Passt nicht“). Reihenfolge: Aufgabe, Lösung, Tipps, dann einzelne
// falsche Eingaben mit der Rückmeldung, die das Kind sieht. „Passt nicht“ fragt, was nicht passt, und legt daraus immer eine
// Meldung an. Gespeichert wird wie bisher je Bereich (Aufgabe, Lösung, Tipps & Rückmeldungen): ok, sobald alle Fragen des
// Bereichs passen; Problem mit allen Notizen des Bereichs, sobald eine nicht passt.

/** so viele Beispiele nebeneinander (Aufgabe, Tipps, Rückmeldungen) */
const SAMPLES = 3;

type WizardItem =
  | { kind: "task"; aspect: "task"; label: string }
  | { kind: "solution"; aspect: "solution"; label: string }
  | { kind: "tips"; aspect: "hints"; label: string }
  | { kind: "feedback"; aspect: "hints"; label: string; entry: ReviewFeedbackEntry };
type Verdict = "ok" | { note: string };

function wizardItems(task: Task): { items: WizardItem[]; hidden: number } {
  const items: WizardItem[] = [
    { kind: "task", aspect: "task", label: "Aufgabe" },
    { kind: "solution", aspect: "solution", label: "Lösung" },
    { kind: "tips", aspect: "hints", label: "Tipps" },
  ];
  const { items: feedback, hidden } = reviewParts.feedback(task);
  for (const entry of feedback) items.push({ kind: "feedback", aspect: "hints", label: entry.label, entry });
  return { items, hidden };
}

const GROUPS: { id: "task" | "solution" | "tips" | "feedback"; label: string }[] = [
  { id: "task", label: "Aufgabe" }, { id: "solution", label: "Lösung" }, { id: "tips", label: "Tipps" }, { id: "feedback", label: "Rückmeldungen" },
];

/** mehrere Beispiele nebeneinander (schmal: untereinander) */
function Samples({ first, tasks, render }: { first: number; tasks: readonly Task[]; render: (task: Task, index: number) => ReactNode }) {
  return (
    <div className={"rv-wz-samples n" + tasks.length}>
      {tasks.map((task, index) => (
        <div key={first + index} className="rv-wz-sample">
          {tasks.length > 1 && <p className="rv-wz-sample-no small-print">Beispiel {first + index + 1}</p>}
          {render(task, index)}
        </div>
      ))}
    </div>
  );
}

const QUESTION: Record<WizardItem["kind"], { q: string; sub: string }> = {
  task: { q: "Passt die Aufgabe?", sub: "Text, Zahlen, Bilder und Darstellung, so wie das Kind sie sieht." },
  solution: { q: "Stimmen Lösung und Lösungsweg?", sub: "Werden richtige Antworten angenommen? Am sichersten mit „Ausprobieren“." },
  tips: { q: "Passen die Tipps?", sub: "Sie helfen weiter, ohne die Antwort zu verraten. Der zweite Tipp geht einen Schritt weiter." },
  feedback: { q: "Passen die Rückmeldungen zu diesen Eingaben?", sub: "So erscheinen sie beim Kind nach dem Prüfen. Je Beispiel eine falsche Eingabe." },
};

/** Schnellwahl unter „Was passt nicht?“ (füllt das Textfeld, Ergänzen bleibt möglich) */
const REASONS: Record<WizardItem["kind"], string[]> = {
  task: ["Text unklar", "Zahlen unpassend", "Darstellung fehlerhaft", "Passt nicht zur Stufe"],
  solution: ["Lösung falsch", "Richtige Antwort wird nicht angenommen", "Lösungsweg unklar"],
  tips: ["Tipp verrät die Lösung", "Tipp hilft nicht weiter", "Zweiter Tipp fehlt", "Tipp passt nicht zu den Zahlen"],
  feedback: ["Rückmeldung falsch", "Rückmeldung passt nicht zur Eingabe", "Verrät die Lösung", "Schwer verständlich"],
};

export function ReviewScreen({ blockId, level, admin }: { blockId: string; level: Level; admin: boolean }) {
  const [unit, setUnit] = useState<ReviewUnit | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sample, setSample] = useState(0);
  const [trying, setTrying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<number, Verdict>>({});
  const [problemOpen, setProblemOpen] = useState(false);
  const [note, setNote] = useState("");
  useUngespeichert(problemOpen && note.trim() !== "");
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let alive = true;
    setUnit(null); setError(null); setSample(0); setNotice(null); setIndex(null); setAnswers({}); setProblemOpen(false);
    api.reviewUnit(blockId, level).then((result) => { if (alive) setUnit(result); }).catch((err) => { if (alive) setError(errorMessage(err)); });
    return () => { alive = false; };
  }, [blockId, level]);

  const result = useMemo(() => sampleTask(blockId, level, sample), [blockId, level, sample]);
  const task = result && "task" in result ? result.task : null;
  /** Beispiele für Aufgabe, Tipps und Rückmeldungen: das erste und die beiden folgenden (Zahlen und Formulierungen unterscheiden sich) */
  const tasks = useMemo(() => {
    if (!task) return [];
    const more = [1, 2].map((d) => sampleTask(blockId, level, sample + d)).flatMap((r) => (r && "task" in r ? [r.task] : []));
    return [task, ...more];
  }, [task, blockId, level, sample]);
  const { items, hidden } = useMemo(() => (task ? wizardItems(task) : { items: [] as WizardItem[], hidden: 0 }), [task]);
  const info = useCallback((aspect: ReviewAspect) => unit?.aspects.find((item) => item.aspect === aspect), [unit]);
  const fresh = useCallback((aspect: ReviewAspect) => { const i = info(aspect); return !!i && !i.stale; }, [info]);

  // Start: erste Frage eines Bereichs, der noch nicht (aktuell) geprüft ist; alles geprüft → Zusammenfassung
  useEffect(() => {
    if (!unit || !items.length || index !== null) return;
    const first = items.findIndex((item) => !fresh(item.aspect));
    setIndex(first < 0 ? items.length : first);
  }, [unit, items, index, fresh]);
  const at = index === null ? 0 : Math.min(index, items.length);
  const current = at < items.length ? items[at] : null;
  useEffect(() => { setProblemOpen(false); setNote(""); }, [at, sample]);
  // andere Zahlen = andere Aufgabe: Urteile gelten nicht mehr (gespeicherte Bereiche bleiben)
  useEffect(() => { setAnswers({}); }, [sample]);
  // Tablet: nicht selbst fokussieren, sonst verdeckt die Bildschirmtastatur „Melden und weiter“
  useEffect(() => { if (problemOpen && window.matchMedia("(hover: hover)").matches) area.current?.focus(); }, [problemOpen]);

  const apply = useCallback((next: ReviewUnit) => { setUnit(next); invalidateReviewBadges(); }, []);
  const save = useCallback(async (aspect: ReviewAspect, status: ReviewMark, text: string | null): Promise<boolean> => {
    setBusy(true); setError(null);
    try {
      apply(await api.setReview(blockId, level, aspect, { status, note: text, ticket: status === "problem", sample }));
      if (status === "problem") { setNotice("Meldung angelegt. Die Admins sehen sie unter Verwaltung → Meldungen."); window.dispatchEvent(new Event(REPORTS_CHANGED)); }
      return true;
    } catch (err) { setError(errorMessage(err)); return false; } finally { setBusy(false); }
  }, [blockId, level, sample, apply]);

  /** Urteil zur aktuellen Frage: speichern, wenn der Bereich entschieden ist, dann weiter */
  const decide = useCallback(async (verdict: Verdict) => {
    if (!current) return;
    const next = { ...answers, [at]: verdict };
    setAnswers(next);
    const mine = items.map((item, i) => ({ item, i })).filter(({ item }) => item.aspect === current.aspect);
    const problems = mine.filter(({ i }) => typeof next[i] === "object");
    let ok = true;
    if (problems.length) {
      const fresh = problems.map(({ item, i }) => `${item.label}: ${(next[i] as { note: string }).note || "passt nicht"}`).join(" | ");
      // frühere Notiz dieses Bereichs (andere Sitzung, andere Zahlen) nicht überschreiben
      const was = info(current.aspect);
      const old = was?.status === "problem" && was.note && !fresh.includes(was.note) && !was.note.includes(fresh) ? was.note : "";
      const text = (old && !fresh.split(" | ").every((part) => old.includes(part)) ? `${old} | ${fresh}` : old || fresh).slice(0, 1000);
      ok = await save(current.aspect, "problem", text);
    } else if (mine.every(({ i }) => next[i] === "ok")) {
      const was = info(current.aspect);
      if (!(was?.status === "ok" && !was.stale)) ok = await save(current.aspect, "ok", null);
    }
    if (ok) setIndex(at + 1);
  }, [current, answers, at, items, save, info]);

  const goNext = useCallback(async () => {
    setBusy(true);
    try {
      const filter = reviewFilter();
      const { next } = await api.reviewNext({ blockId, level }, { grade: filter.grade, chapter: filter.chapter });
      if (next) navigate(href.teacherReview(next.blockId, next.level));
      else setNotice("Keine offene Einheit mehr, alles geprüft.");
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }, [blockId, level]);

  // Tasten: J/↵ passt, N passt nicht, ← zurück, P ausprobieren (nicht beim Schreiben, nicht über dem Ausprobieren-Fenster)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (trying || !unit || busy || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.closest("input, textarea, select, [contenteditable='true'], math-field") || target.closest("[role='dialog']"))) return;
      const key = event.key.toLowerCase();
      if (key === "enter" && target?.closest("button, a")) return;
      if (current && !problemOpen && (key === "j" || key === "enter")) { event.preventDefault(); void decide("ok"); }
      else if (current && !problemOpen && key === "n") { event.preventDefault(); setProblemOpen(true); }
      else if (key === "arrowleft" && at > 0) { event.preventDefault(); setIndex(at - 1); }
      else if (key === "p" && task) { event.preventDefault(); setTrying(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [trying, unit, busy, current, problemOpen, at, task, decide]);

  if (error && !unit) return <div className="rv"><BackLink /><ErrorBox message={error} /></div>;
  if (!unit) return <Loading />;

  /** Stand einer Gruppe für die Fortschrittspunkte: eigene Urteile dieser Sitzung vor dem gespeicherten Stand */
  const groupState = (id: (typeof GROUPS)[number]["id"]): "open" | "ok" | "problem" => {
    const mine = items.map((item, i) => ({ item, i })).filter(({ item }) => item.kind === id);
    if (!mine.length) return "ok";
    if (mine.some(({ i }) => typeof answers[i] === "object")) return "problem";
    if (mine.every(({ i }) => answers[i] === "ok")) return "ok";
    const aspect = mine[0].item.aspect;
    const saved = info(aspect);
    if (saved && !saved.stale && !mine.some(({ i }) => answers[i] !== undefined)) {
      if (saved.status === "ok") return "ok";
      // Tipps und Rückmeldungen teilen einen Bereich: ein gespeichertes Problem lässt sich keiner der beiden Gruppen zuordnen
      return items.some((item) => item.aspect === aspect && item.kind !== id) ? "open" : "problem";
    }
    return "open";
  };
  const feedbackItems = items.filter((item) => item.kind === "feedback");
  const feedbackNo = current?.kind === "feedback" ? feedbackItems.indexOf(current) + 1 : 0;

  return (
    <div className="rv rv-screen">
      <BackLink />
      <header className="rv-head">
        <div className="rv-head-text">
          <h2 className="rv-title">{unit.title}</h2>
          <p className="muted small-print">{reviewGradeName(unit.grade)} · Kapitel {unit.chapter}{unit.chapterTitle ? ` ${unit.chapterTitle}` : ""}{unit.section ? ` · ${unit.section}` : ""} · <a href={href.block(unit.blockId)}>Übung <ExternalLink size={13} aria-hidden="true" /></a></p>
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

      {result && "error" in result && <p className="notice notice-error">Beispiel konnte nicht erzeugt werden: {result.error}</p>}
      {!result && <p className="calm-note">Für diese Übung gibt es keinen Generator.</p>}
      {task && (
        <div className="rv-wz">
          <nav className="rv-wz-prog" aria-label="Fortschritt">
            {GROUPS.map((group) => {
              const first = items.findIndex((item) => item.kind === group.id);
              if (first < 0) return null;
              const state = groupState(group.id);
              const on = current?.kind === group.id;
              return (
                <button key={group.id} type="button" className={`rv-wz-pill s-${state}${on ? " on" : ""}`} aria-current={on ? "step" : undefined} onClick={() => { setIndex(first); (document.activeElement as HTMLElement | null)?.blur(); }}>
                  {state === "ok" ? <Check size={15} aria-hidden="true" /> : state === "problem" ? <AlertTriangle size={14} aria-hidden="true" /> : null}
                  {group.label}{group.id === "feedback" ? ` ${on ? `${feedbackNo} von ` : ""}${feedbackItems.length}` : ""}
                </button>
              );
            })}
            <button type="button" className={"rv-wz-pill" + (!current ? " on" : "")} aria-current={!current ? "step" : undefined} onClick={() => setIndex(items.length)}>Fertig</button>
          </nav>
          {current ? (
            <section className="rv-wz-card" aria-labelledby="rv-wz-q" key={`${at}-${sample}`}>
              <div className="rv-wz-cardhead">
                <div className="rv-wz-cardtitle">
                  <h3 id="rv-wz-q" className="rv-wz-q">{QUESTION[current.kind].q}</h3>
                  <p className="rv-wz-sub muted">{QUESTION[current.kind].sub}</p>
                </div>
                <div className="rv-wz-tools">
                  <button type="button" className="button secondary small" onClick={() => setSample(sample + SAMPLES)} title="Drei neue Beispiele"><RefreshCw size={16} aria-hidden="true" /> {reviewParts.otherSamplesLabel ?? "Andere Zahlen"}</button>
                  <button type="button" className="button secondary small" onClick={() => setTrying(true)} title="Diese Aufgabe wie ein Kind lösen (P)"><Play size={16} aria-hidden="true" /> Ausprobieren</button>
                </div>
              </div>
              <div className="rv-wz-body">
              <ErrorBoundary where="pruefung" fallback={() => <p className="notice notice-error">Diese Aufgabe lässt sich nicht anzeigen.</p>}>
                {current.kind === "task" && (
                  <>
                    <Samples first={sample} tasks={tasks} render={(t) => <reviewParts.TaskView task={t} />} />
                  </>
                )}
                {current.kind === "solution" && (
                  <Samples first={sample} tasks={tasks} render={(t) => <reviewParts.SolutionView task={t} />} />
                )}
                {current.kind === "tips" && (
                  <>
                    <Samples first={sample} tasks={tasks} render={(t) => <reviewParts.TipsView task={t} />} />
                    {!feedbackItems.length && <p className="muted small-print">{reviewParts.noFeedbackNote}</p>}
                  </>
                )}
                {current.kind === "feedback" && (() => {
                  const found = tasks.map((t, i) => ({ t, i, fb: i === 0 ? current.entry : reviewParts.matchFeedback(t, task, current.entry) })).filter((x) => x.fb);
                  return (
                    <div className={"rv-wz-samples n" + found.length}>
                      {found.map(({ t, i, fb }) => (
                        <div key={sample + i} className="rv-wz-sample">
                          {found.length > 1 && <p className="rv-wz-sample-no small-print">Beispiel {sample + i + 1}</p>}
                          <reviewParts.FeedbackView task={t} entry={fb!} />
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </ErrorBoundary>
              </div>

              <div className={"rv-wz-bar" + (problemOpen ? " is-open" : "")}>
              {problemOpen ? (
                <div className="rv-wz-problem">
                  <label htmlFor="rv-wz-note" className="rv-wz-problem-label">Was passt nicht?</label>
                  <textarea
                    id="rv-wz-note"
                    ref={area}
                    value={note}
                    rows={3}
                    maxLength={600}
                    placeholder="Zum Beispiel: Der zweite Tipp verrät schon die Lösung."
                    onChange={(event) => setNote(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) { event.preventDefault(); void decide({ note: note.trim() }); }
                      if (event.key === "Escape") { event.preventDefault(); setProblemOpen(false); }
                    }}
                  />
                  <div className="rv-wz-chips" role="group" aria-label="Häufige Gründe">
                    {REASONS[current.kind].map((reason) => (
                      <button key={reason} type="button" className={"rv-wz-chip" + (note.includes(reason) ? " on" : "")} aria-pressed={note.includes(reason)}
                        onClick={() => setNote(note.includes(reason) ? note.replace(reason, "").replace(/^[.\s]+|[.\s]+$/g, "").replace(/\.\s*\./g, ".") : [note.trim().replace(/\.$/, ""), reason].filter(Boolean).join(". "))}>
                        {reason}
                      </button>
                    ))}
                  </div>
                  <p className="muted small-print">Daraus wird automatisch eine Meldung mit genau diesem Beispiel.</p>
                  <div className="rv-wz-actions">
                    <button type="button" className="button rv-wz-report" disabled={busy} onClick={() => void decide({ note: note.trim() })}><Flag size={18} aria-hidden="true" /> Melden und weiter</button>
                    <button type="button" className="button ghost" onClick={() => setProblemOpen(false)}>Abbrechen</button>
                  </div>
                </div>
              ) : (
                <div className="rv-wz-actions">
                  <button type="button" className="button primary rv-wz-ok" disabled={busy} onClick={() => void decide("ok")}><Check size={20} aria-hidden="true" /> Passt <kbd>J</kbd></button>
                  <button type="button" className="button rv-wz-no" disabled={busy} onClick={() => setProblemOpen(true)}><X size={20} aria-hidden="true" /> Passt nicht <kbd>N</kbd></button>
                  {at > 0 && <button type="button" className="button ghost rv-wz-back" onClick={() => setIndex(at - 1)}><ChevronLeft size={18} aria-hidden="true" /> Zurück</button>}
                </div>
              )}
              {answers[at] !== undefined && !problemOpen && <p className="muted small-print rv-wz-was">Schon beantwortet: {answers[at] === "ok" ? "passt" : "passt nicht"}. Du kannst es hier ändern.</p>}
              </div>
            </section>
          ) : (
            <section className="rv-wz-card rv-wz-done" aria-labelledby="rv-wz-done">
              <h3 id="rv-wz-done" className="rv-wz-q">{REVIEW_ASPECTS.every((aspect) => info(aspect)?.status === "ok" && !info(aspect)?.stale) ? "Alles geprüft, danke!" : "Zusammenfassung"}</h3>
              <ul className="rv-wz-sum">
                {REVIEW_ASPECTS.map((aspect) => {
                  const saved = info(aspect);
                  const state = !saved ? "open" : saved.stale ? "stale" : saved.status;
                  const first = items.findIndex((item) => item.aspect === aspect);
                  return (
                    <li key={aspect} className={"rv-wz-sum-row s-" + state}>
                      <span className="rv-wz-sum-icon" aria-hidden="true">{state === "ok" ? <Check size={16} /> : state === "problem" ? <AlertTriangle size={15} /> : null}</span>
                      <span className="rv-wz-sum-text">
                        <strong>{REVIEW_ASPECT_LABEL[aspect]}</strong>
                        <span className="muted small-print">{state === "ok" ? "passt" : state === "problem" ? "gemeldet" : state === "stale" ? "seit der Prüfung geändert" : "noch offen"}{saved?.reviewerName ? `, ${saved.reviewerName}` : ""}</span>
                        {state === "problem" && saved?.note && <span className="small-print rv-wz-sum-note">{saved.note}</span>}
                        {saved?.reportId && admin && <a href={href.teacherAdmin("meldungen")} className="rv-report-link small-print"><Flag size={14} aria-hidden="true" /> Meldung ansehen</a>}
                      </span>
                      {state !== "ok" && first >= 0 && <button type="button" className="button secondary small" onClick={() => setIndex(first)}>Prüfen</button>}
                    </li>
                  );
                })}
              </ul>
              {hidden > 0 && <p className="muted small-print">{hidden} weitere Rückmeldungen sind gleich gebaut wie die gezeigten (gleiches Stichwort) und wurden nicht einzeln abgefragt.</p>}
              <div className="rv-wz-actions">
                <button type="button" className="button primary" disabled={busy} onClick={() => void goNext()}>Nächste offene Übung <SkipForward size={18} aria-hidden="true" /></button>
                <button type="button" className="button ghost" onClick={() => { setAnswers({}); setIndex(0); }}>Noch einmal von vorn</button>
              </div>
              {unit.log.length > 0 && (
                <details className="rv-log small-print">
                  <summary>Verlauf</summary>
                  <ul>
                    {unit.log.map((entry, i) => (
                      <li key={i}>
                        <span className="muted">{dayTime(entry.at)}</span> · {REVIEW_ASPECT_LABEL[entry.aspect]}: <strong>{entry.status === "cleared" ? "zurückgesetzt" : entry.status === "ok" ? "ok" : "Problem"}</strong>
                        {entry.note && <>, {entry.note}</>}
                        {entry.reviewerName && <span className="muted"> ({entry.reviewerName})</span>}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </section>
          )}
          {error && <p className="notice notice-error small-print" role="alert">{error}</p>}
          {notice && <p className="rv-notice small-print" role="status">{notice}</p>}
          <p className="muted small-print rv-wz-keys">Tasten: J oder ↵ passt · N passt nicht · ← zurück · P ausprobieren</p>
        </div>
      )}
      {trying && task && <TryoutDialog task={task} onClose={() => setTrying(false)} />}
    </div>
  );
}


function BackLink() {
  return <a className="rv-back" href={href.teacherAdmin("pruefung")}><ArrowLeft size={16} aria-hidden="true" /> Prüfung</a>;
}

