// Lehrkraft: Detailseite einer Challenge (Route #/lehrkraft/challenges/<id>), gedacht für den Beamer.
// Große Balken je Team für heute mit Ziellinie, Tagessieger, Tagessiege, Teams mit Mitgliedern (nur Namen, nie Einzelbeiträge).
// Im Zustand forming: neu mischen, Kinder per Antippen verschieben, Namen würfeln, „Challenge starten“.
// Solange die Challenge läuft, wird alle 15 Sekunden neu geladen. Vertrag: src/shared/challenge-types.ts.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, CircleStop, Dices, Eye, EyeOff, Lock, MoreHorizontal, Pencil, PartyPopper, Play, Shuffle, Star, Trash2, Trophy } from "lucide-react";
import { ConfirmDialog, ErrorBox, formatClassName, Loading } from "../common";
import { MenuItem, PageHead, Pop } from "../layout";
import { classBackOf, classCrumbs } from "../classBack";
import { shortNames } from "../../shared/names";
import { api, errorMessage } from "@app/src/api";
import { challengeApi } from "./api-challenge";
import { EditChallengeDialog } from "./EditChallengeDialog";
import type { ClassInfo, StudentInfo } from "@app/src/shared/api-types";
import type { CountWindow } from "./kidChallengeUtil";
import type { ChallengeDay, ChallengeStanding, ChallengeTeam } from "../../shared/challenge-types";
import { href, navigate } from "@app/src/ui/router";
import { rangeText, STATE_TEXT } from "./TeacherChallenges";
import { TeamIcon, teamColor } from "./teamIcons";
import { dayGoalReached, goalCountsOn, goalsReachedOf, rankTeams, scorePoints, scoreOf, shown, teamOfDayOf, unitText, useMinuteClock } from "./kidChallengeUtil";
import { CLOSE_FLOOR, closeRaceText, EndspurtLine, endspurt, isCloseRace, LiveNumber, oneDecimal, PracticingNow, rankValues, TimeLeftChip, timeLeft, usePracticing, type Endspurt } from "./challengeLive";
import { Siegerehrung, type CeremonyEntry } from "./Siegerehrung";
import { secretNow } from "./secretPhase";
import { TogetherView } from "./TogetherView";
import { teamUnits, togetherOfStanding } from "./teamTogether";
import { goalDaysText, slackLabel, togetherCount } from "./togetherUtil";
import "./teacher-challenge.css";

const POLL_MS = 15000;
const dayName = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" });

export function TeacherChallenge({ challengeId, classes, back }: { challengeId: string; classes: ClassInfo[] | null; /** aus der Klasse geöffnet (Karte „Challenge läuft“): Brotkrume „Klassen › 5a“ */ back?: string }) {
  const [standing, setStanding] = useState<ChallengeStanding | null>(null);
  const [students, setStudents] = useState<StudentInfo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | "end" | "delete">(null);
  const [editing, setEditing] = useState(false);
  const [ceremony, setCeremony] = useState(false);
  /** geheime Phase: Lehrkraft sieht die echten Zahlen (nur lokal, die Kinder sehen weiter den eingefrorenen Stand) */
  const [peek, setPeek] = useState(false);
  /** geheime Phase: Auflösung läuft (Siegerehrung), danach POST reveal */
  const [revealing, setRevealing] = useState<{ date: string; last: boolean } | null>(null);
  const [revealAsk, setRevealAsk] = useState(false);
  const revealed = useRef(false);
  const now = useMinuteClock();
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
  const practicing = usePracticing(challengeId, running, challengeApi.practicing);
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

  // Aufdecken für die Kinder: erst nach der Ehrung bis zum Ende (oder ohne Zeremonie nach Bestätigung); nur einmal je Auflösung
  function doReveal() {
    if (revealed.current) return;
    revealed.current = true;
    setPeek(false);
    void run(() => challengeApi.reveal(challengeId));
  }

  async function run(action: () => Promise<ChallengeStanding | void>) {
    setBusy(true);
    setError(null);
    try { const next = await action(); if (next) setStanding(next); } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }

  const classBack = classBackOf(back);
  const crumbs = classBack ? classCrumbs(classBack, classes) : [{ label: "Challenges", href: href.teacherChallenges() }];
  if (!standing) {
    return (
      <main className="page teacher-page tch-page">
        <PageHead crumbs={crumbs} title="Challenge" />
        {error ? <ErrorBox message={error} onRetry={() => void reload()} /> : <Loading />}
      </main>
    );
  }

  const { challenge, today, days } = standing;
  const tod = teamOfDayOf(standing, now);
  const forming = challenge.state === "forming";
  const teams = challenge.teams;
  // Geheime Phase: standardmäßig verdeckt (wie die Kinder), Aufdecken nur lokal
  const secret = challenge.state === "running" ? secretNow(standing.secret, today.date, now) : null;
  const covered = !!secret && !peek;
  const lastDay = !!secret && secret.day === challenge.endsOn;
  const inTeam = new Set(teams.flatMap((team) => team.members));
  const unassigned = (students ?? []).filter((item) => !inTeam.has(item.id));
  // aus der Klasse geöffnet: die Klasse steht schon in der Brotkrume, dann der Titel der Challenge
  const title = classInfo && !classBack ? formatClassName(classInfo.name) : challenge.title;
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

  const ended = challenge.state === "ended";
  const rule: CountWindow = { fromHour: challenge.settings.fromHour, toHour: challenge.settings.toHour, startsOn: challenge.startsOn, endsOn: challenge.endsOn };
  // Endspurt: letzter Tag, solange gezählt wird; Siegerehrung: Wettbewerb vorbei oder letzter Tag nach dem Zeitfenster
  const sprint: Endspurt = running ? endspurt(now, rule) : { active: false, minutesLeft: 0, left: "" };
  const finished = ended || (running && timeLeft(now, rule).phase === "over");
  const together = togetherOfStanding(standing);
  const ceremonyButton = !forming && !together && finished && teams.length > 0
    ? <button type="button" className="button primary tch-big-button" onClick={() => setCeremony(true)}><PartyPopper size={22} aria-hidden="true" /> Siegerehrung starten</button>
    : null;
  // heutiger Tag steht in „Heute“, nicht noch einmal bei den bisherigen Tagen
  const pastDays = days.filter((day) => day.date !== today.date);
  const action = forming
    ? <button type="button" className="button primary tch-big-button" disabled={busy} onClick={() => void run(() => challengeApi.start(challengeId))}><Play size={22} aria-hidden="true" /> Challenge starten</button>
    : null;
  // „Bearbeiten …“ sichtbar neben dem Titel (nicht im ⋯-Menü); beendet: ein Satz statt des Knopfs
  const edit = ended
    ? <span className="tch-locked">Beendet. Nicht mehr änderbar.</span>
    : <button type="button" className="button secondary" disabled={busy} onClick={() => setEditing(true)}><Pencil size={18} aria-hidden="true" /> Bearbeiten …</button>;
  const menu = (
    <Pop label="Weitere Aktionen" className="row-more" button={<MoreHorizontal size={22} />}>
      {(close) => (
        <>
          {!ended && <MenuItem icon={<CircleStop size={18} />} label="Beenden …" onClick={() => { close(); setConfirm("end"); }} />}
          <MenuItem icon={<Trash2 size={18} />} label="Löschen …" danger onClick={() => { close(); setConfirm("delete"); }} />
        </>
      )}
    </Pop>
  );

  return (
    <main className={"page teacher-page tch-page tch-detail"}>
      <PageHead
        crumbs={crumbs}
        title={title}
        actions={<>{action}{ceremonyButton}{edit}{menu}</>}
        meta={<><span className={"tch-state " + challenge.state}>{STATE_TEXT[challenge.state]}</span><span>{rangeText(challenge.startsOn, challenge.endsOn)}</span><span>{together ? `Alle zusammen: ${goalDaysText(together)}, ${together.totalGoal} ${unitText(challenge.settings.unit)}` : challenge.settings.dailyGoal !== undefined ? `Tagesziel ${challenge.settings.dailyGoal} ${unitText(challenge.settings.unit)} je Team` : `Tagesziel ${challenge.settings.goalPerKid} ${unitText(challenge.settings.unit)} je Kind`}</span>{(challenge.settings.topicsLabel ?? challenge.settings.topic?.label) && <span>{challenge.settings.topicsLabel ?? challenge.settings.topic?.label}</span>}{challenge.settings.weightSteps && challenge.settings.unit !== "tasks" && <span>Mehr Schritte, mehr Punkte</span>}{challenge.settings.goalCounts && <span>Ziel zählt mit</span>}{challenge.settings.teamOfDay && <span>Team des Tages</span>}</>}
      />
      {error && <ErrorBox message={error} onRetry={() => void reload()} />}
      {secret && (
        <div className="tch-secret" role="status">
          <Lock size={22} aria-hidden="true" />
          <p className="tch-secret-text"><strong>Geheime Phase:</strong> {secret.frozen ? `Die Kinder sehen den Stand von ${secret.sinceText}. Auflösung ${secret.revealText}.` : `${secret.line}.`}</p>
          <span className="tch-secret-actions">
            <button type="button" className="button secondary" onClick={() => setPeek(!peek)} aria-pressed={peek}>
              {peek ? <><EyeOff size={18} aria-hidden="true" /> Wieder verdecken</> : <><Eye size={18} aria-hidden="true" /> Stand ansehen (nur für mich)</>}
            </button>
            <button type="button" className="link-button small" disabled={busy} onClick={() => { revealed.current = false; setRevealAsk(true); }}>Ohne Zeremonie auflösen</button>
            <button type="button" className="button primary" disabled={busy} onClick={() => { revealed.current = false; setRevealing({ date: secret.day, last: lastDay }); }}><Trophy size={18} aria-hidden="true" /> {lastDay ? "Endergebnis auflösen" : "Tagessieger auflösen"}</button>
          </span>
        </div>
      )}

      {forming ? (
        <section aria-labelledby="tch-forming" className="tch-forming">
          <h2 className="group-title" id="tch-forming">Teams bilden</h2>
          <p className="tch-lead">
            {challenge.teamMode === "self" ? "Die Schüler:innen wählen ihr Team auf ihrer Startseite. Du kannst auch selbst verschieben." : (challenge.teamMode === "balanced" ? "Teams sind ausgewogen gemischt. " : "Die Schüler:innen sind zufällig verteilt. ") + "Mische neu oder tippe zwei Schüler:innen an, um sie zu tauschen."}
            {" "}Punkte zählen erst nach dem Start.
          </p>
          <div className="tch-toolbar">
            <button type="button" className="button secondary" disabled={busy} onClick={() => void run(() => challengeApi.shuffle(challengeId))}><Shuffle size={20} aria-hidden="true" /> Neu mischen</button>
            {picked && <span className="tch-picked" role="status">{nameOf(picked)}: jetzt ein Team oder ein anderes Kind antippen <button type="button" className="link-button small" onClick={() => setPicked(null)}>Abbrechen</button></span>}
          </div>
        </section>
      ) : (
        <>
          {together ? <TogetherPanel standing={standing} together={together} ended={ended || finished} running={running} practicing={practicing} rule={rule} sprint={sprint} /> : <>
            {ended && <Standings standing={standing} ended />}
            <TodayBars teamOfDay={tod?.id} teams={teams} today={today} goals={standing.goals} unit={unitText(challenge.settings.unit)} ended={ended} running={running} practicing={practicing} rule={rule} sprint={sprint} goalPerKid={challenge.settings.goalPerKid} covered={covered && !!secret?.frozen} />
            {!ended && !covered && <Standings standing={standing} ended={false} />}
          </>}
        </>
      )}

      {!forming && !together && pastDays.length > 0 && <DaysStrip days={pastDays} teams={teams} withScore={goalCountsOn(standing)} hideDay={covered ? secret?.day : undefined} />}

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
                  {tod?.id === team.id && <span className="tcx-tod"><Star size={16} fill="currentColor" aria-hidden="true" /> Team des Tages</span>}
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

      {ceremony && <TeamCeremony standing={standing} onClose={() => setCeremony(false)} />}
      {revealing && (
        revealing.last
          ? <TeamCeremony standing={standing} onDone={doReveal} onClose={() => setRevealing(null)} />
          : <DayCeremony standing={standing} date={revealing.date} onDone={doReveal} onClose={() => setRevealing(null)} />
      )}
      {revealAsk && (
        <ConfirmDialog
          title="Ohne Zeremonie auflösen?"
          text="Die Kinder sehen sofort den vollständigen Stand und den Tagessieger."
          confirmLabel="Auflösen"
          onCancel={() => setRevealAsk(false)}
          onConfirm={() => { setRevealAsk(false); doReveal(); }}
        />
      )}
      {editing && <EditChallengeDialog standing={standing} onSaved={setStanding} onClose={() => setEditing(false)} />}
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
          onConfirm={() => { setConfirm(null); void run(async () => { await challengeApi.remove(challengeId); navigate(classBack?.href ?? href.teacherChallenges()); }); }}
        />
      )}
    </main>
  );
}

/** „Alle zusammen“: gemeinsamer Stand statt Balken je Team, Tagessiegen und Ranking; am Ende „geschafft“ mit Anerkennung für alle */
function TogetherPanel({ standing, together, ended, running, practicing, rule, sprint }: { standing: ChallengeStanding; together: NonNullable<ChallengeStanding["together"]>; ended: boolean; running: boolean; practicing: Record<string, number>; rule: CountWindow; sprint: Endspurt }) {
  const { challenge, today } = standing;
  const unit = unitText(challenge.settings.unit);
  const day = together.days.find((entry) => entry.date === today.date);
  const left = Math.max(0, Math.ceil(together.dailyGoal - (day?.total ?? 0)));
  const missing = challenge.teams.filter((team) => (together.fullDays[team.id] ?? 0) < together.minFullDays);
  let lead: React.ReactNode;
  if (ended) lead = null;
  else if (day?.reached) lead = <><Check size={22} aria-hidden="true" /> <span>Das Tagesziel für heute ist geschafft.</span></>;
  else lead = <span>Heute fehlen noch {togetherCount(left, unit)} bis zum Tagesziel von {together.dailyGoal}.</span>;
  return (
    <section aria-labelledby="tch-together" className="tch-today tch-together">
      <h2 className="group-title" id="tch-together">{ended ? "Ergebnis" : "Gemeinsames Ziel"}</h2>
      {!ended && <EndspurtLine sprint={sprint} toHour={rule.toHour} />}
      {ended && (
        <div className="tch-together-done" role="status">
          {together.reached ? (
            <>
              <p className="tch-together-lead"><Trophy size={26} aria-hidden="true" /> Geschafft! Alle Teams zusammen haben {togetherCount(together.total, unit)} gesammelt.</p>
              <p>Danke an alle Teams und alle Kinder. Gemeinsam habt ihr das Ziel von {together.totalGoal} {unit} erreicht.</p>
            </>
          ) : (
            <>
              <p className="tch-together-lead">Diesmal nicht ganz geschafft. Alle Teams zusammen haben {togetherCount(together.total, unit)} von {together.totalGoal} gesammelt.</p>
              <p>{together.total >= together.totalGoal && missing.length > 0
                ? `Das Gesamtziel ist erreicht, aber ${joinNames(missing.map((team) => team.name))} ${missing.length > 1 ? "waren" : "war"} nicht an mindestens ${together.minFullDays} Tagen voll dabei.`
                : "Danke an alle Teams. Es war viel Einsatz dabei."}</p>
            </>
          )}
        </div>
      )}
      {!ended && (
        <div className="tcx-head">
          <p className="tcx-lead" role={running ? "status" : undefined}>{lead}</p>
          {running && (
            <div className="tcx-side">
              <PracticingNow count={Object.values(practicing).reduce((sum, n) => sum + n, 0)} className="cl-practicing-big" />
              {!sprint.active && <TimeLeftChip rule={rule} />}
            </div>
          )}
        </div>
      )}
      <TogetherView units={teamUnits(challenge.teams, 30)} together={together} unitWord={unit} todayDate={today.date} ended={ended} />
      <p className="muted tch-hint">{slackLabel(together.slack)}: jedes Team bringt je Tag höchstens {together.slack === 0 ? "seinen Anteil" : "seinen Anteil plus ein Viertel"} ein. Geschafft ist es, wenn das Gesamtziel erreicht ist und jedes Team an mindestens {together.minFullDays} Tagen voll dabei war.</p>
    </section>
  );
}

const joinNames = (names: string[]) => (names.length <= 1 ? names.join("") : names.slice(0, -1).join(", ") + " und " + names[names.length - 1]);

/** Große Balken für heute mit Ziellinie; jedes Team hat sein eigenes Ziel (Ziel je Kind mal Teamgröße), die Balken zeigen den Anteil daran */
function TodayBars({ teamOfDay, teams, today, goals, unit, ended, running, practicing, rule, sprint, goalPerKid, covered }: { teamOfDay?: string; covered: boolean; sprint: Endspurt; goalPerKid: number; practicing: Record<string, number>; teams: ChallengeTeam[]; today: ChallengeDay; goals: Record<string, number>; unit: string; ended: boolean; running: boolean; rule: CountWindow }) {
  const points = (team: ChallengeTeam) => today.points[team.id] ?? 0;
  const goalFor = (team: ChallengeTeam) => Math.max(1, goals?.[team.id] ?? 1);
  const scale = Math.max(1.1, ...teams.map((team) => points(team) / goalFor(team)));
  const winner = teams.find((team) => team.id === today.winner);
  // wer am nächsten am Tagesziel ist (Anteil am eigenen Ziel), bei Gleichstand mehrere
  const ranked = rankValues(teams.map((team) => team.id), (id) => { const team = teams.find((entry) => entry.id === id)!; return Math.min(1, points(team) / goalFor(team)); });
  const front = ranked.filter((entry) => entry.rank === 1 && entry.value > 0).map((entry) => teams.find((team) => team.id === entry.id)!);
  // Anzeige und Abstand aus demselben Wert: solange das Ziel nicht erreicht ist, zeigt die Zahl höchstens Ziel minus 1
  const cap = (team: ChallengeTeam) => Math.max(0, Math.ceil(goalFor(team)) - 1);
  const display = (team: ChallengeTeam, n: number) => (n >= goalFor(team) ? shown(n) : Math.min(shown(n), cap(team)));
  const gap = (team: ChallengeTeam) => Math.max(1, Math.ceil(goalFor(team)) - display(team, points(team)));
  // knappes Rennen: die beiden Ersten nach Punkten je Kind (Anteil am Ziel mal Ziel je Kind), solange der Tag offen ist
  const byKid = rankValues(teams.map((team) => team.id), (id) => { const team = teams.find((entry) => entry.id === id)!; return (points(team) / goalFor(team)) * goalPerKid; });
  const closeRace = running && !winner && !ended && byKid.length >= 2 && isCloseRace(byKid[0].value, byKid[1].value, CLOSE_FLOOR.perKid);
  const closeGap = closeRace ? byKid[0].value - byKid[1].value : 0;
  const closeNames = closeRace ? byKid.slice(0, 2).map((entry) => teams.find((team) => team.id === entry.id)!.name) : [];
  let lead: React.ReactNode;
  if (winner) lead = <><Trophy size={22} aria-hidden="true" /> <span>Tagesziel zuerst erreicht: <strong>{winner.name}</strong></span></>;
  else if (ended) lead = "Kein Team hat das Tagesziel erreicht";
  else if (closeRace) lead = <span>{closeRaceText(closeNames[0], closeNames[1], closeGap, `${oneDecimal(closeGap)} ${unit} je Kind`)}</span>;
  else if (front.length === 1) lead = <span><strong>{front[0].name}</strong>: noch {gap(front[0])} {unit} bis zum Tagesziel</span>;
  else if (front.length > 1) lead = <span>Gleichauf: <strong>{joinNames(front.map((team) => team.name))}</strong></span>;
  else lead = "Wer sein Tagesziel zuerst erreicht, gewinnt den Tag.";
  if (covered) {
    // Geheime Phase: wie die Kinder, nur Teams und leere Balken mit Schloss; keine Zahlen, kein Tagessieger, keine Übenden
    return (
      <section aria-labelledby="tch-today" className="tch-today">
        <h2 className="group-title" id="tch-today">Heute</h2>
        <EndspurtLine sprint={sprint} toHour={rule.toHour} />
        <div className="tcx-head">
          <p className="tcx-lead" role="status"><Lock size={20} aria-hidden="true" /> <span>Der Stand ist verdeckt. Alle zählen weiter.</span></p>
          {running && !sprint.active && <div className="tcx-side"><TimeLeftChip rule={rule} /></div>}
        </div>
        <ul className="tch-bars tcx-covered">
          {teams.map((team) => (
            <li key={team.id} className="tcx-row" style={{ ["--tc" as string]: teamColor(team.color) }}>
              <span className="tch-bar-who"><TeamIcon icon={team.icon} size={32} color={team.color} /><span className="tch-bar-name">{team.name}</span></span>
              <span className="tcx-mid"><span className="tch-bar-track" role="img" aria-label={`${team.name}: Stand geheim`}><Lock className="tcx-lock" size={20} aria-hidden="true" /></span></span>
              <span className="tch-bar-points tcx-secret-word">Geheim</span>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  return (
    <section aria-labelledby="tch-today" className="tch-today">
      <h2 className="group-title" id="tch-today">{ended ? "Letzter Tag" : "Heute"}</h2>
      <EndspurtLine sprint={sprint} toHour={rule.toHour} />
      <div className="tcx-head">
        <p className="tcx-lead" role={running ? "status" : undefined}>{lead}</p>
        {running && (
          <div className="tcx-side">
            <PracticingNow count={Object.values(practicing).reduce((sum, n) => sum + n, 0)} className="cl-practicing-big" />
            {!sprint.active && <TimeLeftChip rule={rule} />}
          </div>
        )}
      </div>
      <ul className="tch-bars">
        {teams.map((team) => {
          const goal = goalFor(team);
          const pts = points(team);
          const reached = pts >= goal;
          const isWinner = today.winner === team.id;
          return (
            <li key={team.id} className={"tcx-row" + (isWinner ? " won" : "")} style={{ ["--tc" as string]: teamColor(team.color) }}>
              <span className="tch-bar-who">
                <TeamIcon icon={team.icon} size={32} color={team.color} />
                <span className="tch-bar-name">{team.name}</span>
                {isWinner && <><Trophy className="tcx-trophy" size={22} aria-hidden="true" /><span className="visually-hidden"> (Tagessieger)</span></>}
                {teamOfDay === team.id && <span className="tcx-tod"><Star size={16} fill="currentColor" aria-hidden="true" /> Team des Tages</span>}
              </span>
              <span className="tcx-mid">
                <span className="tch-bar-track" role="img" aria-label={`${team.name}: ${display(team, pts)} von ${goal} ${unit}`}>
                  <span className="tch-bar-fill" style={{ width: `${Math.min(100, (pts / goal / scale) * 100)}%` }} />
                  <span className="tch-bar-goal" style={{ left: `${(1 / scale) * 100}%` }} />
                </span>
                <span className="tcx-subline">
                  {reached
                    ? <span className="tcx-sub tcx-done"><Check size={16} aria-hidden="true" /> Ziel erreicht</span>
                    : <span className="tcx-sub">noch {gap(team)} bis zum Ziel</span>}
                  <PracticingNow count={practicing[team.id]} className="tcx-practicing" />
                </span>
              </span>
              <span className="tch-bar-points"><LiveNumber value={pts} format={(n) => String(display(team, n))} /><small> / {goal}</small></span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Gesamtstand nach Tagessiegen (nur Teams), mit „Ziel zählt mit“ nach Wochenwertung. Läuft: kompakte Zeile; beendet: Endstand groß mit Sieger */
function Standings({ standing, ended }: { standing: ChallengeStanding; ended: boolean }) {
  const teams = standing.challenge.teams;
  const withScore = goalCountsOn(standing);
  const ranked = withScore
    ? rankTeams(standing).map((entry) => ({ ...entry, value: scoreOf(standing, entry.id) }))
    : rankValues(teams.map((team) => team.id), (id) => standing.wins[id] ?? 0);
  const byId = (id: string) => teams.find((team) => team.id === id)!;
  const top = ranked.filter((entry) => entry.rank === 1);
  const best = top[0]?.value ?? 0;
  const sieg = (n: number) => `${n} ${n === 1 ? "Tagessieg" : "Tagessiege"}`;
  const much = (n: number) => (withScore ? scorePoints(n) : sieg(n));
  let text: string;
  if (best === 0) text = ended ? (withScore ? "Keine Wertungspunkte vergeben" : "Kein Tagessieg vergeben") : (withScore ? "Noch keine Wertungspunkte" : "Noch kein Tagessieg");
  else if (top.length === 1) text = ended ? `Sieger: ${byId(top[0].id).name} mit ${much(best)}` : `Führung: ${byId(top[0].id).name} mit ${much(best)}`;
  else text = `Gleichstand${ended ? " am Ende" : ""}: ${joinNames(top.map((entry) => byId(entry.id).name))} je ${best}${withScore ? " Wertungspunkte" : ""}`;
  const sole = top.length === 1 && best > 0 ? top[0].id : null;
  return (
    <section aria-labelledby="tch-total" className={"tcx-total" + (ended ? " ended" : "")}>
      <h2 className="group-title" id="tch-total">{ended ? "Endstand" : "Gesamt"}</h2>
      <p className="tcx-total-lead">{ended && best > 0 && <Trophy size={ended ? 30 : 20} aria-hidden="true" />}<span>{text}</span></p>
      {withScore && <p className="muted tcx-total-rule">Wochenwertung: Tagessieg 2, Tagesziel geschafft ohne Sieg 1. Bei Gleichstand zählen mehr Tagessiege, dann mehr {unitText(standing.challenge.settings.unit)}.</p>}
      {(ended || best > 0) && <ul className="tcx-rank">
        {ranked.map((entry) => {
          const team = byId(entry.id);
          const isTop = entry.rank === 1 && best > 0;
          return (
            <li key={entry.id} className={"tcx-rank-item" + (isTop ? " top" : "") + (sole === entry.id ? " sole" : "")} style={{ ["--tc" as string]: teamColor(team.color) }}>
              <TeamIcon icon={team.icon} size={26} color={team.color} />
              <span className="tcx-rank-name">{team.name}</span>
              {withScore
                ? <span className="tcx-rank-wins" title={`${sieg(standing.wins[entry.id] ?? 0)}, Ziel an ${goalsReachedOf(standing, entry.id)} Tagen geschafft`}>{entry.value}<small className="tcx-rank-unit"> Wertung</small><span className="visually-hidden"> Wertungspunkte, {sieg(standing.wins[entry.id] ?? 0)}</span></span>
                : <span className="tcx-rank-wins"><Trophy size={16} aria-hidden="true" /> {entry.value}<span className="visually-hidden"> Tagessiege</span></span>}
            </li>
          );
        })}
      </ul>}
    </section>
  );
}

/** Bisherige Tage mit Sieger */
function DaysStrip({ days, teams, withScore, hideDay }: { days: ChallengeDay[]; teams: ChallengeTeam[]; /** „Ziel zählt mit“: Stern für den Tagessieg, Haken für geschaffte Tagesziele */ withScore: boolean; /** geheime Phase: dieser Tag ist noch nicht aufgelöst */ hideDay?: string }) {
  return (
    <section aria-labelledby="tch-days">
      <h2 className="group-title" id="tch-days">Bisherige Tage</h2>
      <ul className="tch-days">
        {days.map((day) => {
          const team = day.date === hideDay ? undefined : teams.find((entry) => entry.id === day.winner);
          return (
            <li key={day.date} className="tch-day tcx-day" style={team ? { ["--tc" as string]: teamColor(team.color) } : undefined}>
              <span className="tch-day-name">{dayName(day.date)}</span>
              {team ? <span className="tch-day-win" style={{ ["--tc" as string]: teamColor(team.color) }}>{withScore && <Star className="tcx-trophy" size={16} aria-hidden="true" />}<TeamIcon icon={team.icon} size={22} color={team.color} /> {team.name}{withScore && <span className="visually-hidden"> (Tagessieg)</span>}</span> : <span className="muted">{day.date === hideDay ? "wird aufgelöst" : "kein Sieger"}</span>}
              {withScore && day.date !== hideDay && (
                <span className="tcx-day-goals">
                  {teams.filter((entry) => entry.id !== day.winner && dayGoalReached(day, entry.id)).map((entry) => (
                    <span key={entry.id} className="tcx-day-goal" title={`${entry.name}: Ziel geschafft`}><Check size={14} aria-hidden="true" /><TeamIcon icon={entry.icon} size={18} color={entry.color} /><span className="visually-hidden">{entry.name}: Ziel geschafft</span></span>
                  ))}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * Siegerehrung der Team-Challenge: Rang zuerst nach Tagessiegen, bei Gleichstand nach Punkten (bzw. Aufgaben); Balken und große Zahl zeigen das Gesammelte.
 * Mit „Ziel zählt mit“: Rang und große Zahl nach Wochenwertung, bei Gleichstand mehr Tagessiege, dann mehr Punkte.
 */
function TeamCeremony({ standing, onClose, onDone }: { standing: ChallengeStanding; onClose: () => void; onDone?: () => void }) {
  const { challenge, wins, total } = standing;
  const teams = challenge.teams;
  const unit = unitText(challenge.settings.unit);
  const withScore = goalCountsOn(standing);
  const winsOf = (id: string) => wins[id] ?? 0;
  const doneOf = (id: string) => shown(total?.[id]);
  const scoreNow = (id: string) => scoreOf(standing, id);
  const sorted = withScore
    ? rankTeams({ ...standing, total: Object.fromEntries(teams.map((team) => [team.id, doneOf(team.id)])) }).map((entry) => entry.id)
    : teams.map((team) => team.id).sort((a, b) => winsOf(b) - winsOf(a) || doneOf(b) - doneOf(a));
  let rank = 0;
  const ranked = sorted.map((id, index) => {
    const prev = sorted[index - 1];
    if (prev === undefined || (withScore && scoreNow(prev) !== scoreNow(id)) || winsOf(prev) !== winsOf(id) || doneOf(prev) !== doneOf(id)) rank = index + 1;
    return { id, rank };
  });
  const maxDone = Math.max(0, ...teams.map((team) => doneOf(team.id)));
  const maxScore = Math.max(0, ...teams.map((team) => scoreNow(team.id)));
  const sieg = (n: number) => `${n} ${n === 1 ? "Tagessieg" : "Tagessiege"}`;
  const entries: CeremonyEntry[] = ranked.map((entry) => {
    const team = teams.find((item) => item.id === entry.id)!;
    const w = winsOf(team.id);
    const reached = goalsReachedOf(standing, team.id);
    const base = { id: team.id, name: team.name, color: teamColor(team.color), icon: <TeamIcon icon={team.icon} size={40} color={team.color} />, rank: entry.rank };
    if (withScore) {
      return {
        ...base, value: scoreNow(team.id), format: (n) => scorePoints(n), fraction: maxScore > 0 ? scoreNow(team.id) / maxScore : 0,
        praise: reached > 0 ? `${w > 0 ? sieg(w) + ", " : ""}Ziel an ${reached} ${reached === 1 ? "Tag" : "Tagen"} geschafft` : doneOf(team.id) > 0 ? "Fleißig geübt" : "Mit dabei gewesen",
      };
    }
    return {
      ...base, value: doneOf(team.id), format: (n) => `${Math.round(n)} ${unit}`, fraction: maxDone > 0 ? doneOf(team.id) / maxDone : 0,
      praise: w > 0 ? sieg(w) : doneOf(team.id) > 0 ? "Fleißig geübt" : "Mit dabei gewesen",
    };
  });
  const bestWins = winsOf(ranked[0]?.id ?? "");
  const bestScore = scoreNow(ranked[0]?.id ?? "");
  const decided = withScore ? bestScore > 0 : bestWins > 0;
  const top = ranked.filter((entry) => entry.rank === 1 && (decided || doneOf(entry.id) > 0)).map((entry) => entry.id);
  const names = top.map((id) => teams.find((team) => team.id === id)!.name);
  const topDone = top.length > 0 ? doneOf(top[0]) : 0;
  let banner: string, sub: string;
  if (top.length === 0) { banner = "Alle haben mitgemacht"; sub = "Danke an alle Teams"; }
  else if (decided) {
    banner = top.length === 1 ? `Sieger: ${names[0]}` : `Geteilter Sieg: ${joinNames(names)}`;
    sub = withScore
      ? `${top.length > 1 ? "je " : "mit "}${scorePoints(bestScore)} (${sieg(bestWins)}) und ${topDone} ${unit}`
      : `${top.length > 1 ? "je " : "mit "}${sieg(bestWins)} und ${topDone} ${unit}`;
  } else {
    banner = top.length === 1 ? `Die meisten ${unit} für ${names[0]}` : `Gleich viele ${unit} für ${joinNames(names)}`;
    sub = "Kein Team hat ein Tagesziel geschafft, alle haben trotzdem viel geübt";
  }
  return <Siegerehrung title={challenge.title} entries={entries} winnerIds={top} banner={banner} bannerSub={sub} onClose={onClose} onDone={onDone} />;
}

/** Auflösung eines verdeckten Tages (nicht der letzte): Siegerehrung mit den Tageswerten, Anteil am Tagesziel */
function DayCeremony({ standing, date, onClose, onDone }: { standing: ChallengeStanding; date: string; onClose: () => void; onDone?: () => void }) {
  const { challenge, today, days } = standing;
  const teams = challenge.teams;
  const day = date === today.date ? today : days.find((entry) => entry.date === date) ?? today;
  const unit = unitText(challenge.settings.unit);
  const goalOf = (id: string) => Math.max(1, day.goals?.[id] ?? standing.goals?.[id] ?? 1);
  const ratio = (id: string) => (day.points[id] ?? 0) / goalOf(id);
  const sorted = teams.map((team) => team.id).sort((a, b) => Number(b === day.winner) - Number(a === day.winner) || ratio(b) - ratio(a));
  let rank = 0;
  const ranked = sorted.map((id, index) => {
    const prev = sorted[index - 1];
    if (prev === undefined || (id !== day.winner && prev !== day.winner ? ratio(prev) !== ratio(id) : true)) rank = index + 1;
    return { id, rank };
  });
  const top = Math.max(1, ...teams.map((team) => ratio(team.id)));
  const entries: CeremonyEntry[] = ranked.map((entry) => {
    const team = teams.find((item) => item.id === entry.id)!;
    const done = ratio(team.id);
    return {
      id: team.id, name: team.name, color: teamColor(team.color), icon: <TeamIcon icon={team.icon} size={40} color={team.color} />,
      rank: entry.rank, value: day.points[team.id] ?? 0, format: (n) => `${Math.round(n)} ${unit}`, fraction: done / top,
      praise: team.id === day.winner ? "Tagesziel zuerst erreicht" : done >= 1 ? "Tagesziel geschafft" : done > 0 ? "Fleißig geübt" : "Mit dabei gewesen",
    };
  });
  const winner = teams.find((team) => team.id === day.winner);
  return (
    <Siegerehrung title={`Tagessieger ${dayName(date)}`} entries={entries} winnerIds={winner ? [winner.id] : []}
      banner={winner ? `Tagessieger: ${winner.name}` : "Kein Team hat das Tagesziel erreicht"} bannerSub={winner ? "Tagesziel zuerst erreicht" : "Danke an alle Teams"} onClose={onClose} onDone={onDone} />
  );
}
