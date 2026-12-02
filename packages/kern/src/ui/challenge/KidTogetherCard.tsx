// „Alle zusammen“: Karte „Mein Team“ auf der Startseite des Kindes (Gesamtstand kompakt, „Dein Team kann heute noch X beitragen“, Tipp öffnet die Team-Seite).
import { useState } from "react";
import { CheckCircle2, Sprout, Trophy } from "lucide-react";
import type { StudentChallengeView, TogetherStanding } from "../../shared/challenge-types";
import { TeamIcon } from "./teamIcons";
import { goalDaysText, togetherRoom } from "./togetherUtil";
import { KidTeamSheet } from "./KidTeamSheet";
import { KidCountHint } from "./KidCountHint";
import { KidEndspurt } from "./KidFestive";
import { KidTogetherBody, KidTogetherResult } from "./KidTogether";
import { endspurt, PracticingNow, timeLeft } from "./challengeLive";
import { colorClass, dayLabel, teamById, useMinuteClock } from "./kidChallengeUtil";
import "./kid-challenge.css";

export function KidTogetherCard({ view, together, onChange, compact = false }: { view: StudentChallengeView; together: TogetherStanding; onChange(next: StudentChallengeView): void; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const clock = useMinuteClock();
  const { standing } = view;
  const { challenge, today } = standing;
  const mine = teamById(standing, view.myTeam);
  const rule = { fromHour: challenge.settings.fromHour, toHour: challenge.settings.toHour, startsOn: challenge.startsOn, endsOn: challenge.endsOn };
  const left = timeLeft(clock, rule);
  const counting = left.phase === "counting";
  const spurt = challenge.state === "running" ? endspurt(clock, rule) : null;
  const room = mine ? togetherRoom(together, mine.id, today.date) : null;
  const status = !room || !counting ? null
    : room.toShare <= 0 ? { text: "Dein Team ist heute voll dabei", Icon: CheckCircle2, done: true }
    : { text: "Heute zählt jeder Beitrag", Icon: Sprout, done: false };
  const kicker = challenge.state === "running" ? `${challenge.title} · bis ${dayLabel(challenge.endsOn)} · ${goalDaysText(together)}` : challenge.title;
  const ended = challenge.state === "ended";
  return (
    <article className={`kid-card${ended ? " ended" : ""}${compact ? " compact" : ""}`}>
      <button type="button" className="kid-card-open" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span className="kid-card-head">
          {mine
            ? <span className={`kid-badge ${colorClass(mine)}`}><TeamIcon icon={mine.icon} size={compact ? 28 : 34} /></span>
            : <span className="kid-badge" aria-hidden="true"><Trophy size={compact ? 24 : 30} /></span>}
          <span className="kid-card-names">
            <span className="kid-card-kicker">{kicker}</span>
            <span className="kid-card-team">{mine ? mine.name : "Alle zusammen"}</span>
          </span>
        </span>
        {spurt?.active && <KidEndspurt left={spurt.left} toHour={challenge.settings.toHour} compact={compact} />}
        {status && <span className="kid-status"><span className={`kid-status-line${status.done ? " done" : ""}`}><status.Icon size={compact ? 22 : 26} aria-hidden="true" /> {status.text}</span></span>}
      </button>
      {ended ? <KidTogetherResult standing={standing} together={together} myTeam={view.myTeam} />
        : <KidTogetherBody standing={standing} together={together} myTeam={view.myTeam} compact counting={counting} />}
      {challenge.state === "running" && (
        <>
          <PracticingNow count={view.practicingNow} who="aus deinem Team" className="kid-practicing" />
          <KidCountHint rule={rule} count={view.count} compact={compact} />
        </>
      )}
      {open && <KidTeamSheet view={view} onChange={onChange} onClose={() => setOpen(false)} />}
    </article>
  );
}
