// Probearbeit zusammenstellen (Bildschirme 3 und 3b): Was kommt dran (Plan der Lehrkraft oder selbst gewählte Unterkapitel),
// „Mehr einstellen“ zugeklappt, feste Leiste mit dem Hauptknopf.
import { useEffect, useMemo, useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import {
  OWN_TEST_COUNTS, OWN_TEST_DEFAULT_COUNT, ownTestTitle, type OwnTestCount, type OwnTestDifficulty, type OwnTestSpec,
} from "@schule/kern/src/shared/own-tests";
import { ErrorBox, Loading, aufgaben } from "@schule/kern/src/ui/common";
import { StudentPage } from "@schule/kern/src/ui/student/overview";
import type { ClassSheet, User } from "../../shared/api-types";
import { api, errorMessage } from "../../api";
import { href, navigate } from "../router";
import { createProbe, useProbeAllow } from "./ownTestStart";
import { planExercises } from "./ownTestPlan";
import { plain, TopicPicker, useTopicCatalog } from "./TopicPicker";
import "./probe.css";

const DIFFICULTIES: { value: OwnTestDifficulty; label: string }[] = [
  { value: "arbeit", label: "Wie in der Arbeit" }, { value: 1, label: "Leicht" }, { value: 2, label: "Mittel" }, { value: 3, label: "Schwer" },
];
const COUNT_LABEL: Record<OwnTestCount, string> = { 6: "Kurz · 6", 10: "Mittel · 10", 15: "Lang · 15" };

export function ProbeNew({ user, planId }: { user: User; planId?: string }) {
  const allow = useProbeAllow();
  const [sheets, setSheets] = useState<ClassSheet[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mode, setMode] = useState<"plan" | "sections">(planId ? "plan" : "sections");
  const [plan, setPlan] = useState<string | null>(planId ?? null);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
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

  const catalog = useTopicCatalog();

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

          {mode === "sections" && <TopicPicker user={user} catalog={catalog} picked={picked} onChange={setPicked} />}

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
