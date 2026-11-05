// Karte „Mein Team“ für die Startseite des Kindes (gebündelt über GET /api/home-cards, homeCards.ts): Tierbild, Teamname, Balken aller Teams für heute mit
// Ziellinie, Tagessiege. Bei „forming“: „Die Challenge startet bald.“, bei Teamwahl (self) die Teams zum Antippen.
// Ein Tipp auf die Karte öffnet das Sheet (KidTeamSheet). Mehrere Challenges: je eine Karte. Ohne Challenge erscheint nichts.
// Einbindung: <KidTeamCards /> in die Startseite der Kinder (StudentHome), neben <ExamCards />. Keine Props nötig.
import { useState } from "react";
import { Trophy } from "lucide-react";
import type { StudentChallengeView } from "../../shared/challenge-types";
import { patchHomeCards, useHomeCards } from "./homeCards";
import { TeamIcon } from "./teamIcons";
import { KidTeamPick } from "./KidTeamPick";
import { KidTeamSheet } from "./KidTeamSheet";
import { barScale, colorClass, goalOf, leaders, replaceView, teamById, winsText } from "./kidChallengeUtil";
import "./kid-challenge.css";

export function KidTeamCards() {
  const { challenges: views } = useHomeCards();
  if (views.length === 0) return null;
  const update = (next: StudentChallengeView) => patchHomeCards((cards) => ({ ...cards, challenges: replaceView(cards.challenges, next) }));
  return (
    <section className="kid-teams" aria-label="Challenges">
      {views.map((view) => <KidTeamCard key={view.standing.challenge.id} view={view} onChange={update} />)}
    </section>
  );
}

export function KidTeamCard({ view, onChange }: { view: StudentChallengeView; onChange(next: StudentChallengeView): void }) {
  const [open, setOpen] = useState(false);
  const { standing } = view;
  const { challenge, today, wins } = standing;
  const mine = teamById(standing, view.myTeam);

  // Teamwahl: die Karte zeigt die Teams selbst
  if (challenge.state === "forming" && challenge.teamMode === "self") {
    return (
      <article className="kid-card">
        <h2 className="kid-card-title">{challenge.title}</h2>
        <p className="kid-note">{mine ? "Du kannst dein Team noch wechseln. Tippe ein anderes an." : "Wähle dein Team. Tippe eins an."}</p>
        <KidTeamPick view={view} onChange={onChange} />
        {mine && <button type="button" className="button secondary kid-more" onClick={() => setOpen(true)}>Mein Team ansehen</button>}
        {open && <KidTeamSheet view={view} onChange={onChange} onClose={() => setOpen(false)} />}
      </article>
    );
  }

  const goals = Object.fromEntries(challenge.teams.map((team) => [team.id, goalOf(standing, team.id)]));
  const scale = barScale(today, goals);
  const winners = challenge.state === "ended" ? leaders(standing) : [];
  const iWon = !!mine && winners.some((team) => team.id === mine.id);

  return (
    <article className={`kid-card${challenge.state === "ended" ? " ended" : ""}`}>
      <button type="button" className="kid-card-open" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span className="kid-card-head">
          {mine
            ? <span className={`kid-badge ${colorClass(mine)}`}><TeamIcon icon={mine.icon} size={34} /></span>
            : <span className="kid-badge" aria-hidden="true"><Trophy size={30} /></span>}
          <span className="kid-card-names">
            <span className="kid-card-kicker">{challenge.title}</span>
            <span className="kid-card-team">{mine ? mine.name : "Challenge"}</span>
          </span>
        </span>

        {challenge.state === "forming" && <span className="kid-soon">Die Challenge startet bald.</span>}

        {challenge.state === "running" && (
          <>
            <span className="kid-bars" role="list" aria-label="Stand heute">
              {challenge.teams.map((team) => {
                const share = Math.round(((today.points[team.id] ?? 0) / Math.max(1, goals[team.id]!)) * 100);
                const isMine = team.id === mine?.id;
                return (
                  <span key={team.id} role="listitem" className={`kid-row ${colorClass(team)}${isMine ? " mine" : ""}`}
                    aria-label={`${team.name}${isMine ? " (dein Team)" : ""}: ${Math.min(share, 100)} Prozent vom Tagesziel${today.winner === team.id ? ", Tagessieger" : ""}`}>
                    <span className="kid-row-icon" aria-hidden="true"><TeamIcon icon={team.icon} size={22} /></span>
                    <span className="kid-track" aria-hidden="true">
                      <span className="kid-fill" style={{ width: `${scale.width(team.id)}%` }} />
                      <span className="kid-goal" style={{ left: `${scale.goalAt}%` }} />
                    </span>
                    <span className="kid-row-end" aria-hidden="true">{today.winner === team.id && <Trophy size={20} className="kid-cup" />}</span>
                  </span>
                );
              })}
            </span>
            <span className="kid-foot">
              <span className="kid-wins">{mine ? winsText(wins[mine.id] ?? 0) : "Los geht's"}</span>
              <span className="kid-goal-note"><span className="kid-goal-mark" aria-hidden="true" /> Tagesziel</span>
            </span>
          </>
        )}

        {challenge.state === "ended" && (
          <span className="kid-end">
            {winners.length > 0 ? (
              <>
                <span className="kid-end-line"><Trophy size={22} className="kid-cup" /> {iWon ? "Dein Team hat gewonnen. Glückwunsch!" : `${winners.map((team) => team.name).join(" und ")} ${winners.length > 1 ? "haben" : "hat"} gewonnen.`}</span>
                <span className="kid-note">Danke an alle fürs Mitmachen.</span>
              </>
            ) : <span className="kid-end-line">Die Challenge ist vorbei. Danke an alle fürs Mitmachen.</span>}
          </span>
        )}
      </button>
      {open && <KidTeamSheet view={view} onChange={onChange} onClose={() => setOpen(false)} />}
    </article>
  );
}
