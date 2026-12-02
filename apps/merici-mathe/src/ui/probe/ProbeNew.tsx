// Probearbeit zusammenstellen (Bildschirme 3 und 3b): Was kommt dran (Plan der Lehrkraft oder selbst gewählte Unterkapitel),
// „Mehr einstellen“ zugeklappt, feste Leiste mit dem Hauptknopf.
import { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, ChevronRight, Minus } from "lucide-react";
import {
  OWN_TEST_COUNTS, OWN_TEST_DEFAULT_COUNT, ownTestTitle, type OwnTestCount, type OwnTestDifficulty, type OwnTestSpec,
} from "@schule/kern/src/shared/own-tests";
import { useFrei } from "@schule/kern/src/ui/freiRegel";
import { chapterFor, useVisibleNiveau } from "@schule/kern/src/ui/niveau";
import { ErrorBox, Loading, aufgaben } from "@schule/kern/src/ui/common";
import { StudentPage } from "@schule/kern/src/ui/student/overview";
import { gradeLabel } from "@schule/kern/src/shared/grades";
import { books, chapterForDrafts, type Chapter, type Section } from "../../content";
import type { ClassSheet, User } from "../../shared/api-types";
import { api, errorMessage } from "../../api";
import { readyBlocks } from "../Book";
import { RichText } from "../content/richText";
import { href, navigate } from "../router";
import { createProbe, useProbeAllow } from "./ownTestStart";
import { planExercises, sectionExercises } from "./ownTestPlan";
import "./probe.css";

const plain = (text: string) => text.replace(/\$/g, "").replace(/[*_]/g, "").replace(/\s+/g, " ").trim();
const SEARCH_FROM = 8;
const DIFFICULTIES: { value: OwnTestDifficulty; label: string }[] = [
  { value: "arbeit", label: "Wie in der Arbeit" }, { value: 1, label: "Leicht" }, { value: 2, label: "Mittel" }, { value: 3, label: "Schwer" },
];
const COUNT_LABEL: Record<OwnTestCount, string> = { 6: "Kurz · 6", 10: "Mittel · 10", 15: "Lang · 15" };

interface ChapterEntry { chapter: Chapter; sections: Section[]; bookGrade: number | undefined }

export function ProbeNew({ user, planId }: { user: User; planId?: string }) {
  const allow = useProbeAllow();
  const frei = useFrei("student");
  const niveau = useVisibleNiveau("student");
  const [sheets, setSheets] = useState<ClassSheet[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mode, setMode] = useState<"plan" | "sections">(planId ? "plan" : "sections");
  const [plan, setPlan] = useState<string | null>(planId ?? null);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const [query, setQuery] = useState("");
  const [count, setCount] = useState<OwnTestCount>(OWN_TEST_DEFAULT_COUNT);
  const [difficulty, setDifficulty] = useState<OwnTestDifficulty>("arbeit");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const loadSheets = () => { setLoadError(null); api.mySheets().then(setSheets).catch((error) => { setSheets([]); setLoadError(errorMessage(error)); }); };
  useEffect(loadSheets, []);

  // Pläne der Lehrkraft, aus denen sich eine Probearbeit ziehen lässt (ohne Plan ohne Übungen)
  const plans = useMemo(() => {
    const seen = new Set<string>();
    return (sheets ?? []).filter((item) => {
      if (seen.has(item.sheet.id)) return false;
      seen.add(item.sheet.id);
      return planExercises(item.sheet).length > 0;
    });
  }, [sheets]);
  // der Plan aus „Als Probearbeit“ gilt auch, wenn er (noch) nicht in der Liste steht
  useEffect(() => { if (sheets && plan && !plans.some((item) => item.sheet.id === plan)) setPlan(null); }, [sheets, plans, plan]);

  // Kapitel mit freigegebenen Unterkapiteln (Regel wie „Frei üben“), nur Bücher des Kindes
  const catalog = useMemo<ChapterEntry[]>(() => {
    const out: ChapterEntry[] = [];
    for (const book of books) {
      if (!frei.buch(book.grade)) continue;
      for (const raw of book.chapters) {
        const drafted = chapterForDrafts(raw, false);
        if (!drafted || !frei.kapitel(book.grade, drafted.number)) continue;
        const chapter = chapterFor(drafted, niveau);
        const sections = chapter.sections.filter((section) => !section.knobeln && sectionExercises([section.id], allow).length > 0 && readyBlocks(section, "student").length > 0);
        if (sections.length) out.push({ chapter, sections, bookGrade: book.grade });
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Regel und Niveau genügen
  }, [frei.regel, niveau, allow]);

  // eigener Jahrgang zuerst
  const ownGrade = Math.max(0, ...(user.grades ?? [0]));
  const grades = [...new Set(catalog.map((entry) => entry.bookGrade ?? 0))].sort((a, b) => a - b);
  const [grade, setGrade] = useState<number | null>(null);
  const activeGrade = grade ?? (grades.includes(ownGrade) ? ownGrade : grades.filter((value) => value <= ownGrade).pop() ?? grades[0] ?? 0);
  const inGrade = catalog.filter((entry) => (entry.bookGrade ?? 0) === activeGrade);
  const needle = query.trim().toLowerCase();
  const shown = needle ? catalog.filter((entry) => plain(entry.chapter.title).toLowerCase().includes(needle) || entry.sections.some((section) => section.title.toLowerCase().includes(needle))) : inGrade;
  const searching = inGrade.length >= SEARCH_FROM || catalog.length >= SEARCH_FROM;

  const toggleSection = (id: string) => setPicked((set) => { const next = new Set(set); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const toggleChapter = (entry: ChapterEntry) => setPicked((set) => {
    const next = new Set(set);
    const all = entry.sections.every((section) => next.has(section.id));
    for (const section of entry.sections) { if (all) next.delete(section.id); else next.add(section.id); }
    return next;
  });
  const toggleOpen = (id: string) => setOpen((set) => { const next = new Set(set); if (next.has(id)) next.delete(id); else next.add(id); return next; });

  // Zusammenfassung der Leiste
  const chosenPlan = plans.find((item) => item.sheet.id === plan);
  const chosenChapters = catalog.filter((entry) => entry.sections.some((section) => picked.has(section.id)));
  const ready = mode === "plan" ? !!chosenPlan : picked.size > 0;
  const names = mode === "plan" ? (chosenPlan ? [plain(chosenPlan.sheet.title)] : []) : chosenChapters.map((entry) => plain(entry.chapter.title));
  const title = ownTestTitle(names);
  const effectiveCount = count;
  const topics = mode === "plan" ? 0 : picked.size;

  const start = async () => {
    if (!ready || busy) return;
    setBusy(true); setProblem(null);
    const spec: OwnTestSpec = mode === "plan" && chosenPlan
      ? { source: { kind: "plan", sheetId: chosenPlan.sheet.id }, count, difficulty: "arbeit" }
      : { source: { kind: "sections", sectionIds: [...picked] }, count, difficulty };
    try {
      const test = await createProbe(title, spec, allow);
      navigate(href.probeRun(test.id));
    } catch (error) { setProblem(errorMessage(error)); setBusy(false); }
  };

  return (
    <StudentPage title="Neue Probearbeit" backHref={href.probe()} backLabel="Probearbeit">
      <div className="probe-page">
        <div className="probe-card">
          <h2>Was kommt dran?</h2>
          <div className="seg probe-seg" role="tablist" aria-label="Was kommt dran?">
            <button type="button" role="tab" aria-selected={mode === "plan"} className={mode === "plan" ? "on" : ""} onClick={() => setMode("plan")}>Von meiner Lehrkraft</button>
            <button type="button" role="tab" aria-selected={mode === "sections"} className={mode === "sections" ? "on" : ""} onClick={() => setMode("sections")}>Selbst wählen</button>
          </div>

          {mode === "plan" && (
            <div className="probe-list">
              {sheets === null && <Loading />}
              {loadError && <ErrorBox message={loadError} onRetry={loadSheets} />}
              {sheets && !loadError && plans.length === 0 && <p className="muted">Deine Lehrkraft hat gerade keinen Übungsplan freigegeben. Du kannst dir die Themen auch selbst wählen.</p>}
              {plans.map((item) => {
                const on = item.sheet.id === plan;
                return (
                  <button key={item.sheet.id} type="button" className={"probe-plan" + (on ? " on" : "")} role="radio" aria-checked={on} onClick={() => setPlan(item.sheet.id)}>
                    <span className={"probe-box round" + (on ? " on" : "")} aria-hidden="true">{on && <Check size={16} strokeWidth={3} />}</span>
                    <span className="probe-plan-name">{item.sheet.title}{item.sheet.subtitle && <small>{item.sheet.subtitle}</small>}</span>
                  </button>
                );
              })}
            </div>
          )}

          {mode === "sections" && (
            <div className="probe-list">
              {catalog.length === 0 && <p className="muted">Gerade ist noch nichts zum Auswählen freigegeben.</p>}
              {grades.length > 1 && !needle && (
                <div className="seg probe-seg" role="tablist" aria-label="Jahrgang">
                  {grades.map((value) => <button key={value} type="button" role="tab" aria-selected={value === activeGrade} className={value === activeGrade ? "on" : ""} onClick={() => setGrade(value)}>Klasse {gradeLabel(value)}</button>)}
                </div>
              )}
              {searching && (
                <label className="probe-search-wrap">
                  <span className="visually-hidden">Kapitel suchen</span>
                  <input className="probe-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Kapitel suchen" />
                </label>
              )}
              {needle && shown.length === 0 && <p className="muted">Dazu gibt es kein Kapitel.</p>}
              {shown.map((entry) => {
                const chosen = entry.sections.filter((section) => picked.has(section.id)).length;
                const state = chosen === 0 ? "" : chosen === entry.sections.length ? "on" : "part";
                const expanded = open.has(entry.chapter.id) || !!needle;
                return (
                  <div key={entry.chapter.id}>
                    <div className="probe-chap">
                      <button
                        type="button"
                        className={"probe-box probe-boxbtn " + state}
                        role="checkbox"
                        aria-checked={state === "on" ? true : state === "part" ? "mixed" : false}
                        aria-label={`Ganzes Kapitel ${plain(entry.chapter.title)} wählen`}
                        onClick={() => toggleChapter(entry)}
                      >{state === "on" ? <Check size={16} strokeWidth={3} /> : state === "part" ? <Minus size={16} strokeWidth={3} /> : null}</button>
                      <button type="button" className="probe-chap-main" aria-expanded={expanded} onClick={() => toggleOpen(entry.chapter.id)}>
                        <span className="probe-chap-text">
                          <span className="probe-chap-name"><RichText text={entry.chapter.title} /></span>
                          <span className="probe-chap-count">{chosen > 0 ? `${chosen} von ${entry.sections.length}` : `${entry.sections.length} ${entry.sections.length === 1 ? "Thema" : "Themen"}`}</span>
                        </span>
                        {expanded ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}
                      </button>
                    </div>
                    {expanded && (
                      <div className="probe-subs">
                        {entry.sections.map((section) => {
                          const on = picked.has(section.id);
                          return (
                            <button key={section.id} type="button" className="probe-sub" role="checkbox" aria-checked={on} onClick={() => toggleSection(section.id)}>
                              <span className={"probe-box" + (on ? " on" : "")} aria-hidden="true">{on && <Check size={16} strokeWidth={3} />}</span>
                              <span>{section.number ? `${section.number} ` : ""}<RichText text={section.title} /></span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <details className="probe-more">
            <summary><ChevronRight size={18} className="probe-more-chev" aria-hidden="true" /> Mehr einstellen · {aufgaben(effectiveCount)}{mode === "plan" || difficulty === "arbeit" ? mode === "plan" ? "" : ", wie in der Arbeit" : ", " + DIFFICULTIES.find((item) => item.value === difficulty)?.label.toLowerCase()}</summary>
            <div className="probe-more-body">
              <div>
                <p className="probe-label">Länge</p>
                <div className="seg probe-seg" role="radiogroup" aria-label="Länge">
                  {OWN_TEST_COUNTS.map((value) => <button key={value} type="button" role="radio" aria-checked={count === value} className={count === value ? "on" : ""} onClick={() => setCount(value)}>{COUNT_LABEL[value]}</button>)}
                </div>
              </div>
              {mode === "sections"
                ? (
                  <div>
                    <p className="probe-label">Schwierigkeit</p>
                    <div className="seg probe-seg" role="radiogroup" aria-label="Schwierigkeit">
                      {DIFFICULTIES.map((item) => <button key={String(item.value)} type="button" role="radio" aria-checked={difficulty === item.value} className={difficulty === item.value ? "on" : ""} onClick={() => setDifficulty(item.value)}>{item.label}</button>)}
                    </div>
                    <p className="muted" style={{ margin: "6px 0 0" }}>„Wie in der Arbeit“ beginnt leicht und wird schwerer.</p>
                  </div>
                )
                : <p className="muted">Die Schwierigkeit kommt aus dem Plan deiner Lehrkraft.</p>}
            </div>
          </details>
          {problem && <p className="probe-note" role="alert">{problem}</p>}
        </div>

        <div className="probe-foot">
          <div className="probe-foot-in">
            <span>{ready ? <><b>{aufgaben(effectiveCount)}</b>{mode === "plan" ? ` aus ${names[0]}` : ` aus ${ownTestTitle(names)}${topics > 1 ? ` · ${topics} Themen` : ""}`}</> : <span className="muted">Noch nichts gewählt</span>}</span>
            <span className="probe-foot-end">
              <a className="button secondary" href={href.probe()}>Abbrechen</a>
              {ready
                ? <button type="button" className="button primary" onClick={() => void start()} disabled={busy}>{busy ? "Einen Moment …" : "Los geht's"}</button>
                : <button type="button" className="button probe-off" aria-disabled="true" onClick={(event) => event.preventDefault()}>Wähle zuerst ein Thema</button>}
            </span>
          </div>
        </div>
      </div>
    </StudentPage>
  );
}
