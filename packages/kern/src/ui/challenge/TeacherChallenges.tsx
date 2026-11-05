// Lehrkraft: Liste der Challenges (Route #/lehrkraft/challenges). Laufende zuerst, je Challenge Klasse, Zeitraum, kleine Balken.
// Vertrag: packages/kern/src/shared/challenge-types.ts, Ablauf: packages/kern/docs/CHALLENGES.md.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Swords } from "lucide-react";
import { ErrorBox, formatClassName, Loading } from "../common";
import { Empty, PageHead } from "../layout";
import { errorMessage } from "@app/src/api";
import { challengeApi } from "./api-challenge";
import type { ClassInfo } from "@app/src/shared/api-types";
import type { ChallengeState, ChallengeStanding } from "../../shared/challenge-types";
import { href } from "@app/src/ui/router";
import { duelApi } from "./api-duel";
import type { DuelStanding } from "../../shared/duel-types";
import { NewChallengeDialog } from "./NewChallengeDialog";
import { DuelInvites, DuelRow, pendingInvites } from "./TeacherDuels";
import { TeacherDuelDialog } from "./TeacherDuelDialog";
import { TeamIcon, teamColor } from "./teamIcons";
import { goalOf, shown, unitText } from "./kidChallengeUtil";
import "./teacher-challenge.css";

export const STATE_TEXT: Record<ChallengeState, string> = { forming: "Teams werden gebildet", running: "läuft", ended: "beendet" };
const STATE_ORDER: Record<ChallengeState, number> = { running: 0, forming: 1, ended: 2 };

const dateFmt = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "numeric" });
export const rangeText = (from: string, to: string) => (from === to ? dateFmt(from) : `${dateFmt(from)} bis ${dateFmt(to)}`);

export function TeacherChallenges({ classes }: { classes: ClassInfo[] | null }) {
  const [items, setItems] = useState<ChallengeStanding[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [duels, setDuels] = useState<DuelStanding[] | null>(null);
  const [creating, setCreating] = useState<null | "team" | "duel">(null);

  const load = useCallback(async () => {
    try { setItems(await challengeApi.list()); setError(null); } catch (err) { setError(errorMessage(err)); }
    try { setDuels(await duelApi.list()); } catch (err) { setDuels((before) => before ?? []); setError((before) => before ?? errorMessage(err)); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const classById = useMemo(() => new Map((classes ?? []).map((item) => [item.id, item])), [classes]);
  const sorted = useMemo(
    () => [...(items ?? [])].sort((a, b) => STATE_ORDER[a.challenge.state] - STATE_ORDER[b.challenge.state] || b.challenge.startsOn.localeCompare(a.challenge.startsOn)),
    [items],
  );

  const sortedDuels = useMemo(() => {
    const order = { running: 0, invited: 1, ended: 2, declined: 3 } as const;
    return [...(duels ?? [])].filter((entry) => entry.duel.state !== "declined").sort((a, b) => order[a.duel.state] - order[b.duel.state] || b.duel.startsOn.localeCompare(a.duel.startsOn));
  }, [duels]);

  return (
    <main className="page teacher-page tch-page">
      <PageHead
        title="Challenges"
        meta="Teams üben gemeinsam. Sichtbar sind nur Team-Summen."
        actions={<><button type="button" className="button primary" onClick={() => setCreating("team")}><Plus size={20} aria-hidden="true" /> Neue Challenge</button><button type="button" className="button secondary" onClick={() => setCreating("duel")}><Swords size={20} aria-hidden="true" /> Klasse gegen Klasse</button></>}
      />
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!items && !error && <Loading />}
      <DuelInvites invites={pendingInvites(duels ?? [], classes ?? [])} onChanged={() => void load()} />
      {items && (
        <section aria-labelledby="tch-in-class" className="tch-section">
          <h2 className="group-title" id="tch-in-class">In der Klasse</h2>
          {sorted.length === 0 ? <Empty title="Noch keine Challenge" text="Lege eine Challenge an. Die Klasse teilt sich in Teams und sammelt gemeinsam richtige Aufgaben." /> : (
            <ul className="tch-list">
              {sorted.map((standing) => <ChallengeRow key={standing.challenge.id} standing={standing} className={classById.get(standing.challenge.classId)?.name} />)}
            </ul>
          )}
        </section>
      )}
      {duels && (
        <section aria-labelledby="tch-duels" className="tch-section">
          <h2 className="group-title" id="tch-duels">Klasse gegen Klasse</h2>
          {sortedDuels.length === 0 ? <Empty title="Noch kein Duell" text="Lade andere Klassen ein. Sichtbar sind nur Klassenwerte." /> : (
            <ul className="tch-list">{sortedDuels.map((standing) => <DuelRow key={standing.duel.id} standing={standing} />)}</ul>
          )}
        </section>
      )}
      {creating === "team" && <NewChallengeDialog classes={classes ?? []} onClose={() => setCreating(null)} />}
      {creating === "duel" && <TeacherDuelDialog classes={classes ?? []} onClose={() => setCreating(null)} />}
    </main>
  );
}

function ChallengeRow({ standing, className }: { standing: ChallengeStanding; className?: string }) {
  const { challenge, today } = standing;
  const ratio = (id: string) => (today.points[id] ?? 0) / goalOf(standing, id);
  const scale = Math.max(1.1, ...challenge.teams.map((team) => ratio(team.id)));
  const unit = unitText(challenge.settings.unit);
  return (
    <li>
      <a className={"tch-row " + challenge.state} href={href.teacherChallenge(challenge.id)}>
        <span className="tch-row-head">
          <strong className="tch-row-title">{className ? formatClassName(className) : challenge.title}</strong>
          <span className="tch-row-dates">{rangeText(challenge.startsOn, challenge.endsOn)}</span>
          <span className={"tch-state " + challenge.state}>{STATE_TEXT[challenge.state]}</span>
        </span>
        {challenge.state === "running" ? (
          <span className="tch-mini" aria-label="Heute, Anteil am Tagesziel">
            {challenge.teams.map((team) => (
              <span key={team.id} className="tch-mini-bar" title={`${team.name}: ${shown(today.points[team.id])} von ${goalOf(standing, team.id)} ${unit}`}>
                <TeamIcon icon={team.icon} size={18} color={team.color} />
                <span className="tch-track"><span className="tch-fill" style={{ width: `${Math.min(100, (ratio(team.id) / scale) * 100)}%`, background: teamColor(team.color) }} /><span className="tch-goal" style={{ left: `${(1 / scale) * 100}%` }} /></span>
              </span>
            ))}
          </span>
        ) : (
          <span className="tch-row-note muted">{challenge.teams.length} Teams{challenge.state === "ended" ? ` · Tagessiege: ${challenge.teams.map((team) => standing.wins[team.id] ?? 0).join(" : ")}` : ""}</span>
        )}
      </a>
    </li>
  );
}
