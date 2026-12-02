// Karte „Challenge läuft“ im Überblick der Klasse (UI-Plan P6): laufende Team-Challenges und Duelle „Klasse gegen Klasse“
// genau dieser Klasse, je eine kompakte Zeile (Art, Teams bzw. Gegner, Zeitraum, wer vorn liegt). Balken stehen erst auf
// der Detailseite. Antippen öffnet sie mit der Brotkrume „Klassen › 5a“. Läuft nichts, fehlt die Karte ganz.
import { useEffect, useState } from "react";
import { ChevronRight, Trophy } from "lucide-react";
import { href } from "@app/src/ui/router";
import type { ChallengeStanding } from "../../shared/challenge-types";
import type { DuelStanding } from "../../shared/duel-types";
import { challengeApi } from "./api-challenge";
import { duelApi } from "./api-duel";
import { rangeText } from "./TeacherChallenges";
import { DUEL_KIND_TEXT } from "./TeacherDuels";
import { Card } from "../lernstand/parts";

/** höchstens so viele Zeilen; alle stehen unter „Alle Challenges ›“ (nach der Klasse gefiltert) */
const MAX_ROWS = 4;

/** Team mit den meisten Tagessiegen (bei Gleichstand: mehr Punkte); null = noch niemand vorn */
export function teamLeader(standing: ChallengeStanding): string | null {
  const score = (id: string) => [standing.wins[id] ?? 0, standing.total[id] ?? 0] as const;
  const ranked = [...standing.challenge.teams].sort((a, b) => score(b.id)[0] - score(a.id)[0] || score(b.id)[1] - score(a.id)[1]);
  if (ranked.length < 2) return null;
  const [first, second] = [score(ranked[0].id), score(ranked[1].id)];
  if (first[0] === second[0] && first[1] === second[1]) return null;
  return ranked[0].name;
}

/** Klasse mit dem höchsten Wert; null = Gleichstand bzw. noch nichts */
export function duelLeader(standing: DuelStanding): string | null {
  const ranked = [...standing.duel.classes].sort((a, b) => (standing.values[b.classId] ?? 0) - (standing.values[a.classId] ?? 0));
  if (ranked.length < 2) return null;
  const top = standing.values[ranked[0].classId] ?? 0;
  if (top <= 0 || top === (standing.values[ranked[1].classId] ?? 0)) return null;
  return ranked[0].name;
}

function Row({ to, kind, who, dates, lead }: { to: string; kind: string; who: string; dates: string; lead: string | null }) {
  return (
    <li>
      <a className="co-ch-row" href={to}>
        <span className="co-ch-main"><strong>{kind}</strong><span className="muted">{who}</span></span>
        <span className="co-ch-dates">{dates}</span>
        <span className="co-ch-lead" title={lead ? `vorn: ${lead}` : undefined}>{lead ? <>vorn: <b>{lead}</b></> : <span className="muted">noch offen</span>}</span>
        <ChevronRight size={18} aria-hidden="true" className="co-ch-go" />
      </a>
    </li>
  );
}

export function ClassChallengeCard({ classId }: { classId: string }) {
  const [running, setRunning] = useState<{ teams: ChallengeStanding[]; duels: DuelStanding[] } | null>(null);
  useEffect(() => {
    let alive = true;
    setRunning(null);
    // beide Listen nur für diese Klasse; scheitert eine, fehlt eben dieser Teil (die Karte ist ein Extra)
    void Promise.all([
      challengeApi.list(classId).catch(() => [] as ChallengeStanding[]),
      duelApi.list(classId).catch(() => [] as DuelStanding[]),
    ]).then(([teams, duels]) => {
      if (!alive) return;
      setRunning({
        teams: teams.filter((item) => item.challenge.classId === classId && item.challenge.state === "running"),
        duels: duels.filter((item) => item.duel.state === "running" && item.duel.classes.some((entry) => entry.classId === classId)),
      });
    });
    return () => { alive = false; };
  }, [classId]);
  if (!running || running.teams.length + running.duels.length === 0) return null;
  const back = href.teacherClass(classId);
  const count = running.teams.length + running.duels.length;
  const teams = running.teams.slice(0, MAX_ROWS);
  const duels = running.duels.slice(0, Math.max(0, MAX_ROWS - teams.length));
  return (
    <Card
      className="co-challenge"
      title={<><Trophy size={18} aria-hidden="true" /> {count === 1 ? "Challenge läuft" : `${count} Challenges laufen`}</>}
      aside={<a className="ls-tile-link" href={href.teacherChallenges(back)}>Alle Challenges ›</a>}
    >
      <ul className="co-ch-list">
        {teams.map(({ challenge, ...rest }) => (
          <Row key={challenge.id} to={href.teacherChallenge(challenge.id, back)} kind={challenge.title || "Team-Challenge"} who={`${challenge.teams.length} Teams`}
            dates={rangeText(challenge.startsOn, challenge.endsOn)} lead={teamLeader({ challenge, ...rest })} />
        ))}
        {duels.map((standing) => (
          <Row key={standing.duel.id} to={href.teacherDuel(standing.duel.id, back)} kind={DUEL_KIND_TEXT[standing.duel.kind]}
            who={`gegen ${standing.duel.classes.filter((entry) => entry.classId !== classId).map((entry) => entry.name).join(", ")}`}
            dates={rangeText(standing.duel.startsOn, standing.duel.endsOn)} lead={duelLeader(standing)} />
        ))}
      </ul>
    </Card>
  );
}
