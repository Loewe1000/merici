// Lehrkraft: Dialog „Klasse gegen Klasse“ (eigene Klasse, 1 bis 3 Gegner, Art, Thema bei „zuerst sicher“, Zeitraum).
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Dialog, ErrorBox, formatClassName, todayIso } from "../common";
import { Select } from "../Select";
import { errorMessage } from "@app/src/api";
import { duelApi } from "./api-duel";
import type { ClassInfo } from "@app/src/shared/api-types";
import { DEFAULT_CHALLENGE_SETTINGS, type ScoreTopic, type ScoreUnit } from "../../shared/challenge-types";
import { TopicPicker, allTopicsText, topicsSummary } from "./TopicPicker";
import type { DuelClassOption, DuelKind } from "../../shared/duel-types";
import { href, navigate } from "@app/src/ui/router";
import { challengeUi } from "@app/src/ui/challenge.app";
import { addDays, shortDate } from "./NewChallengeDialog";
import { FormLine, Pair, Sub, Preview } from "./FormLine";
import { DUEL_KIND_TEXT } from "./TeacherDuels";
import "./teacher-duel.css";

const TOPICS = challengeUi.duelTopics;

export function TeacherDuelDialog({ classes, onClose }: { classes: ClassInfo[]; onClose: () => void }) {
  const usable = useMemo(() => classes.filter((item) => item.canAssign && item.access !== "none"), [classes]);
  const [classId, setClassId] = useState(usable[0]?.id ?? "");
  const own = usable.find((item) => item.id === classId);
  const [options, setOptions] = useState<DuelClassOption[] | null>(null);
  const [filter, setFilter] = useState<"same" | "all">("same");
  const [chosen, setChosen] = useState<string[]>([]);
  const [kind, setKind] = useState<DuelKind>("practice");
  const [topics, setTopics] = useState<ScoreTopic[]>([]);
  const [unit, setUnit] = useState<ScoreUnit>("points");
  const [goal, setGoal] = useState("80");
  const [startsOn, setStartsOn] = useState(todayIso());
  const [endsOn, setEndsOn] = useState(addDays(todayIso(), 6));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    duelApi.classes().then((list) => { if (live) setOptions(list); }).catch((err) => { if (live) { setOptions([]); setError(errorMessage(err)); } });
    return () => { live = false; };
  }, []);
  useEffect(() => { setChosen([]); }, [classId]);

  // „Wer ist zuerst sicher“ braucht ein Thema, das zu allen Klassen passt: gleicher Jahrgang bei allen (Klassen ohne Jahrgang zählen nicht)
  const classGrades = [own?.grade ?? null, ...chosen.map((id) => options?.find((item) => item.classId === id)?.grade ?? null)].filter((grade): grade is number => grade !== null);
  const mixedGrades = !!TOPICS?.gradeOfBook && new Set(classGrades).size > 1;
  const commonGrade = !!TOPICS?.gradeOfBook && classGrades.length > 0 && !mixedGrades ? classGrades[0]! : null;
  useEffect(() => { if (mixedGrades && kind === "mastery") setKind("practice"); }, [mixedGrades, kind]);

  const grades = useMemo(() => {
    const visible = (options ?? []).filter((item) => item.classId !== classId && (filter === "all" || item.grade === (own?.grade ?? null)));
    const map = new Map<string, DuelClassOption[]>();
    for (const item of visible) {
      const key = item.grade === null ? "Ohne Jahrgang" : `Jahrgang ${item.grade}`;
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b, "de", { numeric: true }));
  }, [options, filter, classId, own?.grade]);

  const toggle = (id: string) => setChosen((list) => (list.includes(id) ? list.filter((entry) => entry !== id) : list.length >= 3 ? list : [...list, id]));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!classId) { setError("Bitte wähle eine Klasse."); return; }
    if (chosen.length < 1) { setError("Wähle mindestens eine Gegnerklasse."); return; }
    if (endsOn < startsOn) { setError("Das Ende liegt vor dem Anfang."); return; }
    if (kind === "mastery" && topics.length === 0) { setError("Bitte wähle ein Thema."); return; }
    const percent = Math.min(100, Math.max(1, Math.round(Number(goal)) || 80));
    setBusy(true);
    setError(null);
    try {
      const { fromHour, toHour, capPerBlock } = DEFAULT_CHALLENGE_SETTINGS;
      const created = await duelApi.create({
        kind, classId, opponentIds: chosen, startsOn, endsOn,
        settings: kind === "mastery" ? { mastery: { topics, goalPercent: percent } } : { practice: { fromHour, toHour, capPerBlock, unit, ...(topics.length ? { topics } : {}) } },
      });
      navigate(href.teacherDuel(created.duel.id));
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  const opponents = chosen.map((id) => options?.find((item) => item.classId === id)).filter((item): item is DuelClassOption => !!item);
  const waiting = opponents.filter((item) => !item.own);
  const days = endsOn >= startsOn ? Math.round((new Date(endsOn + "T12:00:00").getTime() - new Date(startsOn + "T12:00:00").getTime()) / 86400000) + 1 : 0;

  return (
    <Dialog title="Klasse gegen Klasse" onClose={onClose} className="tch-dialog">
      <form className="form tch-form" onSubmit={submit}>
        {usable.length === 0 ? <p>Du hast keine Klasse, mit der du einladen kannst.</p> : (
          <div className="tch-layout">
            <div className="tch-rows">
              <FormLine label="Deine Klasse">
                <div className="tch-single">
                  <Select wide aria-label="Deine Klasse" value={classId} onChange={setClassId} options={usable.map((item) => ({ value: item.id, label: formatClassName(item.name) }))} />
                </div>
              </FormLine>

              <FormLine label="Gegner">
                <span className="tch-count" role="group" aria-label="Filter">
                  <button type="button" className={"chip tch-chip" + (filter === "same" ? " on" : "")} aria-pressed={filter === "same"} onClick={() => setFilter("same")}>Gleicher Jahrgang</button>
                  <button type="button" className={"chip tch-chip" + (filter === "all" ? " on" : "")} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>Alle Jahrgänge</button>
                  <span className="muted tch-hint tch-count-note">{chosen.length} von 3 gewählt</span>
                </span>
                {!options && <span className="muted">Einen Moment …</span>}
                {options && grades.length === 0 && <span className="muted">Keine Klassen gefunden. Probiere „Alle Jahrgänge“.</span>}
                {grades.map(([label, items]) => (
                  <div key={label} className="td-group">
                    <strong className="td-group-title">{label}</strong>
                    <ul className="td-opponents">
                      {items.map((item) => {
                        const on = chosen.includes(item.classId);
                        return (
                          <li key={item.classId}>
                            <label className={"td-opponent" + (on ? " on" : "")}>
                              <input type="checkbox" checked={on} disabled={!on && chosen.length >= 3} onChange={() => toggle(item.classId)} />
                              <span className="td-opponent-name">{formatClassName(item.name)}</span>
                              <span className="muted td-opponent-teacher">{item.teacher}</span>
                              <span className={"td-tag" + (item.own ? " own" : "")}>{item.own ? "sofort dabei" : "muss zustimmen"}</span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </FormLine>

              <FormLine label="Wettbewerb">
                <Pair>
                  <Sub caption="Art">
                    <span className="tch-count" role="radiogroup" aria-label="Art">
                      {(TOPICS ? (["practice", "mastery"] as const) : (["practice"] as const)).map((value) => (
                        <label key={value} className="tch-opt"><input type="radio" name="td-kind" checked={kind === value} disabled={value === "mastery" && mixedGrades} onChange={() => setKind(value)} /><span>{DUEL_KIND_TEXT[value]}</span></label>
                      ))}
                    </span>
                    <span className="muted tch-hint">{kind === "practice" ? challengeUi.duelPracticeHint : "Prozent der Übungen, die neu sicher sind. Wer das Ziel zuerst erreicht, gewinnt."}</span>
                  </Sub>
                  {kind === "practice" ? (
                    <Sub caption="Was zählt">
                      <span className="tch-count" role="radiogroup" aria-label="Was zählt">
                        <label className="tch-opt"><input type="radio" name="td-unit" checked={unit === "points"} onChange={() => setUnit("points")} /><span>Punkte</span></label>
                        <label className="tch-opt"><input type="radio" name="td-unit" checked={unit === "tasks"} onChange={() => setUnit("tasks")} /><span>Aufgaben</span></label>
                      </span>
                      <span className="muted tch-hint">Richtig im zweiten Versuch zählt halb.</span>
                    </Sub>
                  ) : (
                    <Sub as="label" caption="Ziel (Prozent)"><input className="tch-num" type="number" inputMode="numeric" min={1} max={100} value={goal} onChange={(event) => setGoal(event.target.value)} /></Sub>
                  )}
                </Pair>
                {mixedGrades && <span className="tch-note">Die Klassen sind aus verschiedenen Jahrgängen. „Wer ist zuerst sicher“ geht nur, wenn alle denselben Jahrgang haben.</span>}
              </FormLine>

              <TopicPicker key={kind + String(commonGrade)} value={topics} onChange={setTopics} classGrade={own?.grade ?? null} onlyGrade={kind === "mastery" ? commonGrade : null} required={kind === "mastery"} />

              <FormLine label="Zeitraum">
                <Pair>
                  <Sub as="label" caption="Von"><input type="date" value={startsOn} onChange={(event) => setStartsOn(event.target.value)} required /></Sub>
                  <Sub as="label" caption="Bis"><input type="date" value={endsOn} min={startsOn} onChange={(event) => setEndsOn(event.target.value)} required /></Sub>
                </Pair>
              </FormLine>
            </div>
            <Preview label="So sehen es die Klassen">
              <strong className="tch-prev-title">{own ? formatClassName(own.name) : "Klasse"}</strong>
              <span className="tch-prev-big">{opponents.length > 0 ? `gegen ${opponents.map((item) => formatClassName(item.name)).join(", ")}` : "Noch kein Gegner gewählt"}</span>
              <ul className="tch-prev-list">
                <li>{DUEL_KIND_TEXT[kind]}</li>
                <li>Aufgaben: {topicsSummary(topics, kind === "mastery" ? "Nichts gewählt" : allTopicsText())}</li>
                <li>{days > 0 ? `${shortDate(startsOn)} bis ${shortDate(endsOn)}, ${days} ${days === 1 ? "Tag" : "Tage"}` : "Zeitraum prüfen"}</li>
                {waiting.length > 0 && <li>Zustimmen müssen: {waiting.map((item) => item.teacher).join(", ")}</li>}
              </ul>
            </Preview>
          </div>
        )}
        {error && <ErrorBox message={error} />}
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
          <button type="submit" className="button primary" disabled={busy || !classId || chosen.length === 0}>{busy ? "Wird angelegt …" : chosen.some((id) => !options?.find((item) => item.classId === id)?.own) ? "Einladen" : "Anlegen"}</button>
        </div>
      </form>
    </Dialog>
  );
}
