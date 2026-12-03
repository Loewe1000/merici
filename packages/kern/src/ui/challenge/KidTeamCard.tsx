// Karte „Mein Team“ für die Startseite des Kindes (gebündelt über GET /api/home-cards, homeCards.ts): Tierbild, Teamname, Balken aller Teams für heute mit
// Ziellinie, Tagessiege. Bei „forming“: „Die Challenge startet bald.“, bei Teamwahl (self) die Teams zum Antippen.
// Ein Tipp auf die Karte öffnet das Sheet (KidTeamSheet). Mehrere Challenges: je eine kompakte Karte (Kopf mit Titel und Enddatum, nur der
// Balken des eigenen Teams; alle Teams und der Zählstand im Sheet). Ohne Challenge erscheint nichts.
// Einbindung: <KidTeamCards /> in die Startseite der Kinder (StudentHome), neben <ExamCards />. Keine Props nötig.
import "../skeleton.css";
import { useState } from "react";
import { CheckCircle2, Flame, Lock, Sparkles, Sprout, Star, Trophy } from "lucide-react";
import type { StudentChallengeView } from "../../shared/challenge-types";
import { patchHomeCards, useHomeCards, useHomeCardsSettled } from "./homeCards";
import { HomeCardPlaceholders } from "../KidHomeSkeleton";
import { TeamIcon } from "./teamIcons";
import { KidTeamPick } from "./KidTeamPick";
import { KidTeamSheet } from "./KidTeamSheet";
import { KidTogetherCard } from "./KidTogetherCard";
import { togetherOfStanding } from "./teamTogether";
import { KidCountHint } from "./KidCountHint";
import { CLOSE_FLOOR, endspurt, PracticingNow, timeLeft } from "./challengeLive";
import { KidEndspurt, KidRaceHint, KidSecret, KidTeamOfDay } from "./KidFestive";
import { amountText, raceHint } from "./kidRace";
import { barScale, classTotal, colorClass, countText, dayLabel, goalCountsOn, goalOf, leaders, replaceView, scoreOf, shownOfGoal, teamById, teamOfDayOf, teamTotal, unitText, useMinuteClock, winsText } from "./kidChallengeUtil";
import { secretAhead, secretNow } from "./secretPhase";
import "./kid-challenge.css";

/**
 * Karten „Mein Team“. cards = Ansichten von außen (Kindersicht der Lehrkraft): dann kein Abruf; readOnly schaltet
 * Teamwahl, Würfeln und das Öffnen der Team-Seite aus.
 */
export function KidTeamCards({ cards: given, readOnly = false }: { cards?: StudentChallengeView[]; readOnly?: boolean } = {}) {
  const fromStore = useHomeCards(given === undefined);
  const views = given ?? fromStore.challenges;
  const settled = useHomeCardsSettled(undefined, given === undefined);
  if (!settled) return <HomeCardPlaceholders kind="challenges" />;
  if (views.length === 0) return null;
  const update = (next: StudentChallengeView) => { if (!readOnly) patchHomeCards((cards) => ({ ...cards, challenges: replaceView(cards.challenges, next) })); };
  return (
    <section className="kid-teams sk-reveal" aria-label="Challenges">
      {views.map((view) => <KidTeamCard key={view.standing.challenge.id} view={view} onChange={update} compact={views.length > 1} readOnly={readOnly} />)}
    </section>
  );
}

export function KidTeamCard({ view, onChange, compact = false, readOnly = false }: { view: StudentChallengeView; onChange(next: StudentChallengeView): void; compact?: boolean; readOnly?: boolean }) {
  const [open, setOpen] = useState(false);
  const clock = useMinuteClock();
  const { standing } = view;
  const { challenge, today, wins } = standing;
  const mine = teamById(standing, view.myTeam);
  const winnersOnEnd = challenge.state === "ended" ? leaders(standing) : [];
  const iWonEnd = !!mine && winnersOnEnd.some((team) => team.id === mine.id);
  const withScore = goalCountsOn(standing);
  const tod = teamOfDayOf(standing, clock);

  // Teamwahl: die Karte zeigt die Teams selbst (vor dem Start für alle, danach nur für Kinder, die neu dazugekommen sind und noch kein Team haben)
  // In der Vorschau (readOnly) wird nicht gewählt; dann erscheint die Karte ohne eigenes Team.
  if (!readOnly && challenge.teamMode === "self" && (challenge.state === "forming" || (challenge.state === "running" && !mine))) {
    return (
      <article className="kid-card">
        <h2 className="kid-card-title">{challenge.title}</h2>
        <p className="kid-note">{mine ? "Du kannst dein Team noch wechseln. Tippe ein anderes an." : challenge.state === "running" ? "Die Challenge läuft schon. Wähle dein Team, dann zählen deine Punkte ab heute." : "Wähle dein Team. Tippe eins an."}</p>
        <KidTeamPick view={view} onChange={onChange} />
        {mine && <button type="button" className="button secondary kid-more" onClick={() => setOpen(true)}>Mein Team ansehen</button>}
        {open && <KidTeamSheet view={view} onChange={onChange} onClose={() => setOpen(false)} />}
      </article>
    );
  }

  // „Alle zusammen“: gemeinsamer Stand statt Balken je Team und Tagessieger
  const together = togetherOfStanding(standing);
  if (together && challenge.state !== "forming") return <KidTogetherCard view={view} together={together} onChange={onChange} compact={compact} />;

  const goals = Object.fromEntries(challenge.teams.map((team) => [team.id, goalOf(standing, team.id)]));
  const scale = barScale(today, goals);
  // Kopfzeile: Titel und (laufend) das Enddatum, damit sich mehrere Challenges unterscheiden lassen
  const kicker = challenge.state === "running" ? `${challenge.title} · bis ${dayLabel(challenge.endsOn)}` : challenge.title;
  // kompakt: nur der Balken des eigenen Teams
  const rule = { fromHour: challenge.settings.fromHour, toHour: challenge.settings.toHour, startsOn: challenge.startsOn, endsOn: challenge.endsOn };
  const left = timeLeft(clock, rule);
  // Geheime Phase: eingefrorener Stand (nur bis „since“), kein Vergleich, Tagessieger offen. Vorab: kleiner Hinweis auf die Regel.
  const secret = challenge.state === "running" ? secretNow(view.secret, today.date, clock) : null;
  const frozen = !!secret?.frozen;
  const ahead = !secret ? secretAhead(challenge, today.date) : null;
  // Lagezeile fürs eigene Team: Anteil am Tagesziel (die Zahlen stehen an den Balken)
  const myShare = mine ? (today.points[mine.id] ?? 0) / Math.max(1, goals[mine.id]!) : 0;
  // Außerhalb des Zählfensters kein „Heute geht noch was“ (die Pille sagt dort „Gerade zählt es nicht“), nach dem Ende gar keine Lagezeile
  const counting = left.phase === "counting";
  // Endspurt: letzter Tag, solange gezählt wird (auffällige Karte mit Restzeit in Minuten)
  const spurt = challenge.state === "running" ? endspurt(clock, rule) : null;
  const spurtOn = !!spurt?.active;
  // Knappes Rennen: eigener Tagesstand gegen den nächsten Konkurrenten (nur solange gezählt wird, vor dem Tagesziel und ohne Tagessieger)
  const unit = challenge.settings.unit;
  const race = challenge.state === "running" && counting && !frozen && mine && myShare < 1 && !today.winner
    ? raceHint(today.points[mine.id] ?? 0, challenge.teams.filter((team) => team.id !== mine.id).map((team) => ({ name: team.name, value: today.points[team.id] ?? 0 })),
      unit === "tasks" ? CLOSE_FLOOR.tasks : CLOSE_FLOOR.points, (gap) => amountText(gap, unit === "tasks" ? "Aufgabe" : "Punkt", unit === "tasks" ? "Aufgaben" : "Punkte"))
    : null;
  const status = frozen ? { text: "Dein Team zählt geheim mit", Icon: Lock, done: false }
    : left.phase === "over" ? null
    : myShare >= 1 ? { text: "Tagesziel geschafft", Icon: CheckCircle2, done: true }
    : myShare >= 0.75 ? { text: "Fast geschafft", Icon: Flame, done: false }
    : counting ? { text: "Heute geht noch was", Icon: Sprout, done: false } : null;
  const shownTeams = compact && mine ? challenge.teams.filter((team) => team.id === mine.id) : challenge.teams;

  const head = (
    <>
      <span className="kid-card-head">
          {mine
            ? <span className={`kid-badge ${colorClass(mine)}`}><TeamIcon icon={mine.icon} size={compact ? 28 : 34} /></span>
            : <span className="kid-badge" aria-hidden="true"><Trophy size={compact ? 24 : 30} /></span>}
          <span className="kid-card-names">
            <span className="kid-card-kicker">{kicker}</span>
            <span className="kid-card-team">{mine ? mine.name : "Challenge"}</span>
          </span>
        </span>

        {challenge.state === "forming" && <span className="kid-soon">Die Challenge startet bald.</span>}
        {ahead && challenge.state === "forming" && <KidSecret text={ahead} quiet compact={compact} />}
        {readOnly && challenge.teamMode === "self" && !mine && <span className="kid-soon">Jedes Kind wählt sein Team selbst.</span>}

        {challenge.state === "running" && (
          <>
            {spurtOn && <KidEndspurt left={spurt!.left} toHour={challenge.settings.toHour} compact={compact} />}
            {tod && <KidTeamOfDay compact={compact} text={tod.id === mine?.id ? "Dein Team ist Team des Tages" : `Team des Tages: ${tod.name}`} />}
            {mine && status && <span className="kid-status"><span className={`kid-status-line${status.done ? " done" : ""}`}><status.Icon size={compact ? 22 : 26} aria-hidden="true" /> {status.text}</span></span>}
            {secret && <KidSecret text={secret.line} compact={compact} />}
            <span className={`kid-bars${frozen ? " secret" : ""}${challenge.settings.teamOfDay ? " stars" : ""}`} role="list" aria-label={frozen ? `Stand von ${secret!.sinceText}` : "Stand heute"}>
              {shownTeams.map((team) => {
                const goal = Math.max(1, goals[team.id]!);
                const pts = shownOfGoal(today.points[team.id], goal);
                const isMine = team.id === mine?.id;
                return (
                  <span key={team.id} role="listitem" className={`kid-row ${colorClass(team)}${isMine ? " mine" : ""}`}
                    aria-label={`${team.name}${isMine ? " (dein Team)" : ""}: ${pts} von ${Math.ceil(goal)} ${unitText(challenge.settings.unit)}${today.winner === team.id ? ", Tagessieger" : ""}${tod?.id === team.id ? ", Team des Tages" : ""}`}>
                    <span className="kid-row-icon" aria-hidden="true"><TeamIcon icon={team.icon} size={22} /></span>
                    <span className="kid-track" aria-hidden="true">
                      <span className="kid-fill" style={{ width: `${scale.width(team.id)}%` }} />
                      <span className="kid-goal" style={{ left: `${scale.goalAt}%` }} />
                    </span>
                    {/* Zahl in eigener Spalte rechts: jede Zeile hat ihre, nichts überschneidet sich */}
                    <span className="kid-row-num" aria-hidden="true"><strong>{pts}</strong><small>/{Math.ceil(goal)}</small></span>
                    <span className="kid-row-end" aria-hidden="true">{today.winner === team.id && <Trophy size={20} className="kid-cup" />}{tod?.id === team.id && <Star size={18} fill="currentColor" className="kid-row-star" />}</span>
                  </span>
                );
              })}
            </span>
            {withScore && mine && <span className="kid-score">Wochenwertung: {scoreOf(standing, mine.id)}</span>}
            {!compact && (
              <span className="kid-foot">
                <span className="kid-wins">{mine ? winsText(wins[mine.id] ?? 0) : "Los geht's"}</span>
                <span className="kid-goal-note"><span className="kid-goal-mark" aria-hidden="true" /> Tagesziel</span>
                {(left.phase === "counting" || left.phase === "paused") && !spurtOn && <span className="kid-status-left">{left.big}</span>}
              </span>
            )}
            {ahead && <KidSecret text={ahead} quiet compact={compact} />}
            {race && <KidRaceHint hint={race} compact={compact} />}
            <PracticingNow count={view.practicingNow} who="aus deinem Team" className="kid-practicing" />
          </>
        )}

        {challenge.state === "ended" && (() => {
          const total = classTotal(standing);
          const mineTotal = mine ? teamTotal(standing, mine.id) : 0;
          if (total <= 0 && winnersOnEnd.length === 0) return <span className="kid-end"><span className="kid-end-line">Die Challenge ist vorbei. Danke an alle fürs Mitmachen.</span></span>;
          return (
            <span className="kid-end kid-result">
              {total > 0 && <span className="kid-result-main"><Sparkles size={24} aria-hidden="true" /> Eure Klasse hat {countText(total, unit)} geschafft.</span>}
              {winnersOnEnd.length > 0 && (
                <span className={`kid-end-line${iWonEnd ? " win" : ""}`}><Trophy size={22} className="kid-cup" aria-hidden="true" /> {iWonEnd
                  ? "Dein Team hat gewonnen. Glückwunsch!"
                  : `${winnersOnEnd.map((team) => team.name).join(" und ")} ${winnersOnEnd.length > 1 ? "haben" : "hat"} gewonnen. Glückwunsch!`}</span>
              )}
              {withScore && mine && <span className="kid-note">Wochenwertung deines Teams: {scoreOf(standing, mine.id)}.</span>}
              {mine && !iWonEnd && mineTotal > 0 && <span className="kid-end-line">Dein Team hat {countText(mineTotal, unit)} geschafft. Stark!</span>}
              {mine && iWonEnd && mineTotal > 0 && <span className="kid-note">Dein Team hat {countText(mineTotal, unit)} geschafft.</span>}
              <span className="kid-note">Danke an alle fürs Mitmachen.</span>
            </span>
          );
        })()}
    </>
  );
  return (
    <article className={`kid-card${challenge.state === "ended" ? " ended" : ""}${compact ? " compact" : ""}${iWonEnd ? " won" : ""}`}>
      <button type="button" className="kid-card-open" onClick={() => setOpen(true)} aria-haspopup="dialog">{head}</button>
      {/* außerhalb des Kartenknopfs: der Hinweis hat einen eigenen Info-Knopf (kein Knopf im Knopf) */}
      {challenge.state === "running" && <KidCountHint fold rule={rule} count={view.count} compact={compact} />}
      {open && <KidTeamSheet view={view} onChange={onChange} onClose={() => setOpen(false)} />}
    </article>
  );
}
