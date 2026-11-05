// Lehrkraft: Dialog „Neue Challenge“ (Klasse, Anzahl Teams, Zeitraum, Tagesziel, Zeitfenster, Teams zufällig oder selbst).
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ChevronRight } from "lucide-react";
import { Dialog, ErrorBox, formatClassName, todayIso } from "../common";
import { Select } from "../Select";
import { errorMessage } from "@app/src/api";
import { challengeApi } from "./api-challenge";
import type { ClassInfo } from "@app/src/shared/api-types";
import { DEFAULT_CHALLENGE_SETTINGS, DEFAULT_CLASS_CHALLENGE_PREFS, DEFAULT_GOAL_PER_KID, MIN_TEAM_SIZE, type ClassChallengePrefs, type ScoreTopic, type ScoreUnit, type TeamMode } from "../../shared/challenge-types";
import { TopicPicker, allTopicsText, topicsSummary } from "./TopicPicker";
import { FormLine, Pair, Sub, Preview } from "./FormLine";
import { href, navigate } from "@app/src/ui/router";
import "./teacher-challenge.css";

export const addDays = (iso: string, days: number) => {
  const date = new Date(iso + "T12:00:00");
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString("sv-SE");
};

/** „2026-11-05“ als „5.11.“ */
export const shortDate = (iso: string) => (iso.length === 10 ? `${Number(iso.slice(8, 10))}.${Number(iso.slice(5, 7))}.` : "");

/** Vorschlag: 3 bis 5 Kinder je Team, 2 bis 6 Teams; höchstens so viele, dass jedes Team mindestens 3 Kinder hat */
const maxTeams = (students: number) => Math.min(6, Math.floor(students / MIN_TEAM_SIZE));
const suggestTeams = (students: number) => Math.max(2, Math.min(maxTeams(students), Math.round(students / 4)));
const clampInt = (value: string, min: number, max: number, fallback: number) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) && value !== "" ? Math.min(max, Math.max(min, n)) : fallback;
};

export function NewChallengeDialog({ classes, onClose }: { classes: ClassInfo[]; onClose: () => void }) {
  const usable = useMemo(() => classes.filter((item) => item.canAssign && item.access !== "none"), [classes]);
  const [classId, setClassId] = useState(usable[0]?.id ?? "");
  const classInfo = usable.find((item) => item.id === classId);
  const [teamCount, setTeamCount] = useState(3);
  const [countTouched, setCountTouched] = useState(false);
  const [startsOn, setStartsOn] = useState(todayIso());
  const [endsOn, setEndsOn] = useState(addDays(todayIso(), 6));
  const [unit, setUnit] = useState<ScoreUnit>(DEFAULT_CHALLENGE_SETTINGS.unit);
  const [goal, setGoal] = useState(String(DEFAULT_GOAL_PER_KID.points));
  const [topics, setTopics] = useState<ScoreTopic[]>([]);
  const [fromHour, setFromHour] = useState(String(DEFAULT_CHALLENGE_SETTINGS.fromHour));
  const [toHour, setToHour] = useState(String(DEFAULT_CHALLENGE_SETTINGS.toHour));
  const [prefs, setPrefs] = useState<ClassChallengePrefs | null>(null);
  const [teamMode, setTeamMode] = useState<TeamMode>(DEFAULT_CLASS_CHALLENGE_PREFS.teamMode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Vorschlag für die Teamzahl aus der Klassengröße
  useEffect(() => { if (classInfo && !countTouched) setTeamCount(suggestTeams(classInfo.studentCount)); }, [classInfo, countTouched]);
  // Teams zufällig oder selbst: aus der Klasseneinstellung vorbelegen
  useEffect(() => {
    if (!classId) return;
    let live = true;
    setPrefs(null);
    challengeApi.prefs(classId).then((value) => { if (live) { setPrefs(value); setTeamMode(value.teamMode); } }).catch(() => { if (live) setPrefs(DEFAULT_CLASS_CHALLENGE_PREFS); });
    return () => { live = false; };
  }, [classId]);

  const off = prefs !== null && !prefs.enabled;
  const kids = classInfo?.studentCount ?? 0;
  const limit = maxTeams(kids);
  const goalNumber = clampInt(goal, 1, 1000, DEFAULT_GOAL_PER_KID[unit]);
  const chooseUnit = (next: ScoreUnit) => { setUnit(next); setGoal(String(DEFAULT_GOAL_PER_KID[next])); };

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!classId) { setError("Bitte wähle eine Klasse."); return; }
    if (endsOn < startsOn) { setError("Das Ende liegt vor dem Anfang."); return; }
    const from = clampInt(fromHour, 0, 23, 7);
    const to = clampInt(toHour, 1, 24, 20);
    if (to <= from) { setError("Das Zeitfenster endet vor seinem Anfang."); return; }
    if (kids > 0 && teamCount > limit) { setError(`Für ${teamCount} Teams brauchst du mindestens ${teamCount * MIN_TEAM_SIZE} Kinder, die Klasse hat ${kids}.`); return; }
    setBusy(true);
    setError(null);
    try {
      // Challenges sind standardmäßig aus: Anlegen schaltet sie für die Klasse ein
      if (off) await challengeApi.setPrefs(classId, { enabled: true, teamMode });
      const created = await challengeApi.create({
        classId, teamMode, teamCount, startsOn, endsOn,
        settings: { unit, goalPerKid: goalNumber, fromHour: from, toHour: to, ...(topics.length ? { topics } : {}) },
      });
      navigate(href.teacherChallenge(created.challenge.id));
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  const teamLo = kids > 0 ? Math.floor(kids / teamCount) : 0;
  const teamHi = kids > 0 ? Math.ceil(kids / teamCount) : 0;
  const range = (lo: number, hi: number) => (lo === hi ? String(lo) : `${lo} bis ${hi}`);
  const unitWord = unit === "points" ? "Punkte" : "Aufgaben";
  const days = endsOn >= startsOn ? Math.round((new Date(endsOn + "T12:00:00").getTime() - new Date(startsOn + "T12:00:00").getTime()) / 86400000) + 1 : 0;

  return (
    <Dialog title="Neue Challenge" onClose={onClose} className="tch-dialog">
      <form className="form tch-form" onSubmit={submit}>
        {usable.length === 0 ? <p>Du hast keine Klasse, in der du Challenges anlegen kannst.</p> : (
          <div className="tch-layout">
            <div className="tch-rows">
              {off && <p className="tch-note">Challenges sind für diese Klasse noch aus. Mit „Anlegen“ schaltest du sie ein.</p>}
              <FormLine label="Für wen">
                <Pair>
                  <Sub caption="Klasse">
                    <Select wide aria-label="Klasse" value={classId} onChange={(value) => { setClassId(value); setCountTouched(false); }} options={usable.map((item) => ({ value: item.id, label: formatClassName(item.name) }))} />
                  </Sub>
                  <Sub caption="Anzahl Teams">
                    <span className="tch-count" role="group" aria-label="Anzahl Teams">
                      {[2, 3, 4, 5, 6].map((n) => (
                        <button key={n} type="button" className={"chip tch-chip" + (teamCount === n ? " on" : "")} aria-pressed={teamCount === n} disabled={kids > 0 && n > limit} onClick={() => { setTeamCount(n); setCountTouched(true); }}>{n}</button>
                      ))}
                    </span>
                  </Sub>
                </Pair>
                {kids > 0 && limit >= 2 && <span className="muted tch-hint">{kids} Kinder, mindestens {MIN_TEAM_SIZE} je Team, höchstens {limit} Teams.</span>}
                {kids > 0 && limit < 2 && <span className="tch-note">Für Teams braucht die Klasse mindestens {2 * MIN_TEAM_SIZE} Kinder, sie hat {kids}.</span>}
              </FormLine>
              <FormLine label="Zeitraum">
                <Pair>
                  <Sub as="label" caption="Von"><input type="date" value={startsOn} onChange={(event) => setStartsOn(event.target.value)} required /></Sub>
                  <Sub as="label" caption="Bis"><input type="date" value={endsOn} min={startsOn} onChange={(event) => setEndsOn(event.target.value)} required /></Sub>
                </Pair>
                <details className="tch-fold">
                  <summary><ChevronRight className="fold-chevron" size={18} aria-hidden="true" /> Zeitfenster: {fromHour} bis {toHour} Uhr</summary>
                  <Pair>
                    <Sub as="label" caption="Ab (Uhr)"><input className="tch-num" type="number" inputMode="numeric" min={0} max={23} value={fromHour} onChange={(event) => setFromHour(event.target.value)} /></Sub>
                    <Sub as="label" caption="Bis (Uhr)"><input className="tch-num" type="number" inputMode="numeric" min={1} max={24} value={toHour} onChange={(event) => setToHour(event.target.value)} /></Sub>
                  </Pair>
                  <p className="muted tch-hint">Es zählen nur Aufgaben aus diesem Zeitfenster.</p>
                </details>
              </FormLine>
              <FormLine label="Zählung">
                <Pair>
                  <Sub caption="Was zählt">
                    <span className="tch-count" role="radiogroup" aria-label="Was zählt">
                      <label className="tch-opt"><input type="radio" name="tch-new-unit" checked={unit === "points"} onChange={() => chooseUnit("points")} /><span>Punkte</span></label>
                      <label className="tch-opt"><input type="radio" name="tch-new-unit" checked={unit === "tasks"} onChange={() => chooseUnit("tasks")} /><span>Aufgaben</span></label>
                    </span>
                    <span className="muted tch-hint">{unit === "points" ? "Punkte nach Stufe" : "Jede richtige zählt 1"}, 2. Versuch halb.</span>
                  </Sub>
                  <Sub as="label" caption={`Tagesziel je Kind (${unitWord})`}>
                    <input className="tch-num" type="number" inputMode="numeric" min={1} max={1000} value={goal} onChange={(event) => setGoal(event.target.value)} />
                    <span className="muted tch-hint">Höchstens {goalNumber * 2} je Kind und Tag.</span>
                  </Sub>
                </Pair>
              </FormLine>
              <TopicPicker value={topics} onChange={setTopics} classGrade={classInfo?.grade ?? null} />
              <FormLine label="Teambildung" group="radiogroup">
                <span className="tch-opts-grid">
                  <label className="tch-opt"><input type="radio" name="tch-new-mode" checked={teamMode === "balanced"} onChange={() => setTeamMode("balanced")} /><span>Zufällig, ausgewogen</span></label>
                  <label className="tch-opt"><input type="radio" name="tch-new-mode" checked={teamMode === "random"} onChange={() => setTeamMode("random")} /><span>Ganz zufällig</span></label>
                  <label className="tch-opt"><input type="radio" name="tch-new-mode" checked={teamMode === "self"} onChange={() => setTeamMode("self")} /><span>Kinder wählen selbst</span></label>
                </span>
                {teamMode === "balanced" && <span className="muted tch-hint">Gemischt, aber fleißige und weniger aktive Kinder gleichmäßig verteilt. Niemand sieht Werte oder Ränge.</span>}
              </FormLine>
            </div>
            <Preview label="So sieht es die Klasse">
              <strong className="tch-prev-title">{classInfo ? formatClassName(classInfo.name) : "Klasse"}</strong>
              <span className="tch-prev-big">{teamCount} Teams{kids > 0 ? ` à ${range(teamLo, teamHi)} Kinder` : ""}</span>
              {kids > 0 && <span className="tch-prev-line">Teamziel pro Tag: {range(goalNumber * teamLo, goalNumber * teamHi)} {unitWord}</span>}
              <ul className="tch-prev-list">
                <li>Aufgaben: {topicsSummary(topics, allTopicsText())}</li>
                <li>{days > 0 ? `${shortDate(startsOn)} bis ${shortDate(endsOn)}, ${days} ${days === 1 ? "Tag" : "Tage"}` : "Zeitraum prüfen"}</li>
                <li>Wer sein Tagesziel zuerst schafft, gewinnt den Tag</li>
              </ul>
            </Preview>
          </div>
        )}
        {error && <ErrorBox message={error} />}
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
          <button type="submit" className="button primary" disabled={busy || !classId}>{busy ? "Wird angelegt …" : "Anlegen"}</button>
        </div>
      </form>
    </Dialog>
  );
}
