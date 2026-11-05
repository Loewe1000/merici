// Lehrkraft: Detailseite einer Challenge (Route #/lehrkraft/challenges/<id>), gedacht für den Beamer.
// Große Balken je Team für heute mit Ziellinie, Tagessieger, Tagessiege, Teams mit Mitgliedern (nur Namen, nie Einzelbeiträge).
// Im Zustand forming: neu mischen, Kinder per Antippen verschieben, Namen würfeln, „Challenge starten“.
// Solange die Challenge läuft, wird alle 15 Sekunden neu geladen. Vertrag: src/shared/challenge-types.ts.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Dices, MoreHorizontal, Play, Shuffle, Square, Trash2, Trophy } from "lucide-react";
import { ConfirmDialog, ErrorBox, formatClassName, Loading } from "../common";
import { MenuItem, PageHead, Pop } from "../layout";
import { shortNames } from "../../shared/names";
import { api, errorMessage } from "@app/src/api";
import { challengeApi } from "./api-challenge";
import type { ClassInfo, StudentInfo } from "@app/src/shared/api-types";
import type { ChallengeDay, ChallengeStanding, ChallengeTeam } from "../../shared/challenge-types";
import { href, navigate } from "@app/src/ui/router";
import { rangeText, STATE_TEXT } from "./TeacherChallenges";
import { TeamIcon, teamColor } from "./teamIcons";
import { shown, unitText } from "./kidChallengeUtil";
import "./teacher-challenge.css";

const POLL_MS = 15000;
const dayName = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" });

export function TeacherChallenge({ challengeId, classes }: { challengeId: string; classes: ClassInfo[] | null }) {
  const [standing, setStanding] = useState<ChallengeStanding | null>(null);
  const [students, setStudents] = useState<StudentInfo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | "end" | "delete">(null);
  const classId = standing?.challenge.classId;

  const reload = useCallback(async () => {
    try { setStanding(await challengeApi.get(challengeId)); setError(null); } catch (err) { setError(errorMessage(err)); }
  }, [challengeId]);
  useEffect(() => { void reload(); }, [reload]);

  // Namen der Klasse (nur für die Mitgliederlisten); ohne Zugriff bleibt die Liste leer
  useEffect(() => {
    if (!classId) return;
    let live = true;
    api.classStudents(classId).then((list) => { if (live) setStudents(list); }).catch(() => { if (live) setStudents([]); });
    return () => { live = false; };
  }, [classId]);

  // alle 15 Sekunden neu laden, solange die Challenge läuft
  const running = standing?.challenge.state === "running";
  const reloadRef = useRef(reload);
  reloadRef.current = reload;
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => { if (!document.hidden) void reloadRef.current(); }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [running]);

  const names = useMemo(() => shortNames(students ?? []), [students]);
  const nameOf = (id: string) => names.get(id) ?? students?.find((item) => item.id === id)?.name ?? "Schüler:in";
  const classInfo = classes?.find((item) => item.id === classId);

  async function run(action: () => Promise<ChallengeStanding | void>) {
    setBusy(true);
    setError(null);
    try { const next = await action(); if (next) setStanding(next); } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }

  const crumbs = [{ label: "Challenges", href: href.teacherChallenges() }];
  if (!standing) {
    return (
      <main className="page teacher-page tch-page">
        <PageHead crumbs={crumbs} title="Challenge" />
        {error ? <ErrorBox message={error} onRetry={() => void reload()} /> : <Loading />}
      </main>
    );
  }

  const { challenge, today, days, wins } = standing;
  const forming = challenge.state === "forming";
  const teams = challenge.teams;
  const inTeam = new Set(teams.flatMap((team) => team.members));
  const unassigned = (students ?? []).filter((item) => !inTeam.has(item.id));
  const title = classInfo ? formatClassName(classInfo.name) : challenge.title;
  const grade = classInfo?.grade ?? 7;

  // Teams der Lehrkraft speichern (nur forming)
  const saveTeams = (next: ChallengeTeam[]) => run(() => challengeApi.setTeams(challengeId, { teams: next.map((team) => ({ id: team.id, name: team.name, icon: team.icon, members: team.members })) }));
  const withoutKid = (kid: string) => teams.map((team) => ({ ...team, members: team.members.filter((id) => id !== kid) }));
  const moveTo = (teamId: string) => {
    if (!picked) return;
    const kid = picked;
    setPicked(null);
    void saveTeams(withoutKid(kid).map((team) => (team.id === teamId ? { ...team, members: [...team.members, kid] } : team)));
  };
  const tapKid = (kid: string) => {
    if (!picked || picked === kid) { setPicked(picked === kid ? null : kid); return; }
    const a = picked;
    const teamA = teams.find((team) => team.members.includes(a));
    const teamB = teams.find((team) => team.members.includes(kid));
    if (!teamA || !teamB) { setPicked(kid); return; }
    // zwei Kinder in verschiedenen Teams: tauschen
    setPicked(null);
    if (teamA.id === teamB.id) return;
    void saveTeams(teams.map((team) => (team.id === teamA.id ? { ...team, members: team.members.map((id) => (id === a ? kid : id)) } : team.id === teamB.id ? { ...team, members: team.members.map((id) => (id === kid ? a : id)) } : team)));
  };
  const rollName = (team: ChallengeTeam) => run(async () => {
    const roll = await challengeApi.teamName(grade);
    return challengeApi.setTeams(challengeId, { teams: teams.map((entry) => ({ id: entry.id, name: entry.id === team.id ? roll.name : entry.name, icon: entry.id === team.id ? roll.icon : entry.icon, members: entry.members })) });
  });

  const action = forming
    ? <button type="button" className="button primary tch-big-button" disabled={busy} onClick={() => void run(() => challengeApi.start(challengeId))}><Play size={22} aria-hidden="true" /> Challenge starten</button>
    : null;
  const menu = (
    <Pop label="Mehr" className="row-more" button={<MoreHorizontal size={22} />}>
      {(close) => (
        <>
          {challenge.state !== "ended" && <MenuItem icon={<Square size={18} />} label="Beenden …" onClick={() => { close(); setConfirm("end"); }} />}
          <MenuItem icon={<Trash2 size={18} />} label="Löschen …" danger onClick={() => { close(); setConfirm("delete"); }} />
        </>
      )}
    </Pop>
  );

  return (
    <main className="page teacher-page tch-page tch-detail">
      <PageHead
        crumbs={crumbs}
        title={title}
        actions={<>{action}{menu}</>}
        meta={<><span className={"tch-state " + challenge.state}>{STATE_TEXT[challenge.state]}</span><span>{rangeText(challenge.startsOn, challenge.endsOn)}</span><span>{challenge.settings.dailyGoal !== undefined ? `Tagesziel ${challenge.settings.dailyGoal} ${unitText(challenge.settings.unit)} je Team` : `Tagesziel ${challenge.settings.goalPerKid} ${unitText(challenge.settings.unit)} je Kind`}</span>{(challenge.settings.topicsLabel ?? challenge.settings.topic?.label) && <span>{challenge.settings.topicsLabel ?? challenge.settings.topic?.label}</span>}</>}
      />
      {error && <ErrorBox message={error} onRetry={() => void reload()} />}

      {forming ? (
        <section aria-labelledby="tch-forming" className="tch-forming">
          <h2 className="group-title" id="tch-forming">Teams bilden</h2>
          <p className="tch-lead">
            {challenge.teamMode === "self" ? "Die Kinder wählen ihr Team auf ihrer Startseite. Du kannst auch selbst verschieben." : (challenge.teamMode === "balanced" ? "Teams sind ausgewogen gemischt. " : "Die Kinder sind zufällig verteilt. ") + "Mische neu oder tippe zwei Kinder an, um sie zu tauschen."}
            {" "}Punkte zählen erst nach dem Start.
          </p>
          <div className="tch-toolbar">
            <button type="button" className="button secondary" disabled={busy} onClick={() => void run(() => challengeApi.shuffle(challengeId))}><Shuffle size={20} aria-hidden="true" /> Neu mischen</button>
            {picked && <span className="tch-picked" role="status">{nameOf(picked)}: jetzt ein Team oder ein anderes Kind antippen <button type="button" className="link-button small" onClick={() => setPicked(null)}>Abbrechen</button></span>}
          </div>
        </section>
      ) : (
        <TodayBars teams={teams} today={today} goals={standing.goals} unit={unitText(challenge.settings.unit)} wins={wins} ended={challenge.state === "ended"} />
      )}

      {!forming && days.length > 0 && <DaysStrip days={days} teams={teams} />}

      <section aria-labelledby="tch-teams">
        <h2 className="group-title" id="tch-teams">Teams</h2>
        <ul className="tch-teams">
          {teams.map((team) => {
            const canDrop = forming && !!picked && !team.members.includes(picked);
            return (
              <li key={team.id} className={"tch-team" + (canDrop ? " drop" : "")} style={{ ["--tc" as string]: teamColor(team.color) }}>
                <div className="tch-team-head">
                  <TeamIcon icon={team.icon} size={34} color={team.color} />
                  <strong className="tch-team-name">{team.name}</strong>
                  {!forming && <span className="tch-wins"><Trophy size={18} aria-hidden="true" /> {wins[team.id] ?? 0}<span className="visually-hidden"> Tagessiege</span></span>}
                  {forming && <button type="button" className="button ghost small" disabled={busy} onClick={() => void rollName(team)}><Dices size={18} aria-hidden="true" /> Würfeln</button>}
                </div>
                <ul className="tch-members" aria-label={`Mitglieder von ${team.name}`}>
                  {team.members.length === 0 && <li className="muted">Noch niemand</li>}
                  {team.members.map((id) => (
                    <li key={id}>
                      {forming
                        ? <button type="button" className={"tch-kid" + (picked === id ? " picked" : "")} aria-pressed={picked === id} disabled={busy} onClick={() => tapKid(id)}>{nameOf(id)}</button>
                        : <span className="tch-kid static">{nameOf(id)}</span>}
                    </li>
                  ))}
                </ul>
                {canDrop && <button type="button" className="button secondary small tch-drop" disabled={busy} onClick={() => moveTo(team.id)}>Hierher verschieben</button>}
              </li>
            );
          })}
        </ul>
        {unassigned.length > 0 && students && (
          <div className="tch-unassigned">
            <strong>Noch ohne Team:</strong>
            <ul className="tch-members">
              {unassigned.map((item) => (
                <li key={item.id}>
                  {forming
                    ? <button type="button" className={"tch-kid" + (picked === item.id ? " picked" : "")} aria-pressed={picked === item.id} disabled={busy} onClick={() => tapKid(item.id)}>{nameOf(item.id)}</button>
                    : <span className="tch-kid static">{nameOf(item.id)}</span>}
                </li>
              ))}
            </ul>
            {forming && <p className="muted tch-hint">Beim Start kommen sie auf die kleinsten Teams.</p>}
          </div>
        )}
      </section>

      {confirm === "end" && (
        <ConfirmDialog
          title="Challenge beenden?"
          text="Danach zählen keine Punkte mehr. Die Klasse sieht das Ergebnis noch 7 Tage."
          confirmLabel="Beenden"
          danger
          onCancel={() => setConfirm(null)}
          onConfirm={() => { setConfirm(null); void run(() => challengeApi.end(challengeId)); }}
        />
      )}
      {confirm === "delete" && (
        <ConfirmDialog
          title="Challenge löschen?"
          text="Teams und Stand verschwinden für alle. Das lässt sich nicht rückgängig machen."
          confirmLabel="Löschen"
          danger
          onCancel={() => setConfirm(null)}
          onConfirm={() => { setConfirm(null); void run(async () => { await challengeApi.remove(challengeId); navigate(href.teacherChallenges()); }); }}
        />
      )}
    </main>
  );
}

/** Große Balken für heute mit Ziellinie; jedes Team hat sein eigenes Ziel (Ziel je Kind mal Teamgröße), die Balken zeigen den Anteil daran */
function TodayBars({ teams, today, goals, unit, wins, ended }: { teams: ChallengeTeam[]; today: ChallengeDay; goals: Record<string, number>; unit: string; wins: Record<string, number>; ended: boolean }) {
  const points = (team: ChallengeTeam) => today.points[team.id] ?? 0;
  const goalFor = (team: ChallengeTeam) => Math.max(1, goals?.[team.id] ?? 1);
  const scale = Math.max(1.1, ...teams.map((team) => points(team) / goalFor(team)));
  const winner = teams.find((team) => team.id === today.winner);
  return (
    <section aria-labelledby="tch-today" className="tch-today">
      <h2 className="group-title" id="tch-today">{ended ? "Letzter Stand" : "Heute"}</h2>
      <p className="tch-lead" role="status">
        {winner ? <><Trophy size={20} aria-hidden="true" /> <strong>{winner.name}</strong> hat das Tagesziel zuerst erreicht.</> : "Wer sein Tagesziel zuerst erreicht, gewinnt den Tag."}
      </p>
      <ul className="tch-bars">
        {teams.map((team) => (
          <li key={team.id} className={"tch-bar-row" + (today.winner === team.id ? " won" : "")} style={{ ["--tc" as string]: teamColor(team.color) }}>
            <span className="tch-bar-who"><TeamIcon icon={team.icon} size={32} color={team.color} /><span className="tch-bar-name">{team.name}</span></span>
            <span className="tch-bar-track" role="img" aria-label={`${team.name}: ${shown(points(team))} von ${goalFor(team)} ${unit}`}>
              <span className="tch-bar-fill" style={{ width: `${Math.min(100, (points(team) / goalFor(team) / scale) * 100)}%` }} />
              <span className="tch-bar-goal" style={{ left: `${(1 / scale) * 100}%` }} />
            </span>
            <span className="tch-bar-points">{shown(points(team))} / {goalFor(team)}</span>
            <span className="tch-bar-wins" title="Tagessiege"><Trophy size={18} aria-hidden="true" /> {wins[team.id] ?? 0}<span className="visually-hidden"> Tagessiege</span></span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Bisherige Tage mit Sieger */
function DaysStrip({ days, teams }: { days: ChallengeDay[]; teams: ChallengeTeam[] }) {
  return (
    <section aria-labelledby="tch-days">
      <h2 className="group-title" id="tch-days">Bisherige Tage</h2>
      <ul className="tch-days">
        {days.map((day) => {
          const team = teams.find((entry) => entry.id === day.winner);
          return (
            <li key={day.date} className="tch-day">
              <span className="tch-day-name">{dayName(day.date)}</span>
              {team ? <span className="tch-day-win" style={{ ["--tc" as string]: teamColor(team.color) }}><TeamIcon icon={team.icon} size={22} color={team.color} /> {team.name}</span> : <span className="muted">kein Sieger</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
