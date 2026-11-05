// Karten „Klasse gegen Klasse“ für die Startseite des Kindes (gebündelt über GET /api/home-cards, homeCards.ts): Balken je Klasse, eigene Klasse hervorgehoben.
// practice: Punkte je Kind (ohne Zahlen); mastery: Thema, Prozent sicher, Ziellinie bei goalPercent.
// Einbindung: <KidDuelCards /> in StudentHome, keine Props. Ohne Duelle erscheint nichts.
import { Swords, Trophy } from "lucide-react";
import type { DuelClass, StudentDuelView } from "../../shared/duel-types";
import { challengeUi } from "@app/src/ui/challenge.app";
import { useHomeCards } from "./homeCards";
import "./kid-challenge.css";

export function KidDuelCards() {
  const { duels: views } = useHomeCards();
  const shown = views.filter((view) => view.standing.duel.state === "running" || view.standing.duel.state === "ended");
  if (shown.length === 0) return null;
  return (
    <section className="kid-teams" aria-label="Klasse gegen Klasse">
      {shown.map((view) => <KidDuelCard key={view.standing.duel.id} view={view} />)}
    </section>
  );
}

function KidDuelCard({ view }: { view: StudentDuelView }) {
  const { standing, myClassId } = view;
  const { duel, values, winner } = standing;
  const mastery = duel.kind === "mastery" ? duel.settings.mastery : undefined;
  // Klassen, die zugestimmt haben (abgelehnte oder offene fehlen in den Balken); Farbe ruhig nach Reihenfolge
  const classes = duel.classes.map((entry, index) => ({ entry, tone: index % 4 })).filter(({ entry }) => entry.acceptedAt !== null);
  const top = Math.max(0, ...classes.map(({ entry }) => values[entry.classId] ?? 0));
  const goal = mastery?.goalPercent ?? null;
  const scale = mastery ? 100 : Math.max(1, top * 1.15);
  const winnerClass: DuelClass | undefined = winner ? duel.classes.find((entry) => entry.classId === winner.classId) : undefined;
  const iWon = !!winnerClass && winnerClass.classId === myClassId;
  const ended = duel.state === "ended";
  const practiceTopic = duel.kind === "practice" ? duel.settings.practice?.topicsLabel ?? duel.settings.practice?.topic?.label : undefined;
  const sentence = mastery ? `Übt die Übungen zu ${mastery.topicsLabel ?? mastery.topic.label}, bis ihr sie sicher könnt.` : challengeUi.duelPracticeNote + (practiceTopic ? ` Es zählen Aufgaben aus ${practiceTopic}.` : "");

  return (
    <article className={`kid-card${ended ? " ended" : ""}`}>
      <div className="kid-card-head">
        <span className="kid-badge kid-duel-badge" aria-hidden="true"><Swords size={30} /></span>
        <span className="kid-card-names">
          <span className="kid-card-kicker">{duel.title}</span>
          <span className="kid-card-team">Klasse gegen Klasse</span>
        </span>
      </div>
      <p className="kid-note">{sentence}</p>
      <p className="kid-duel-unit">{mastery ? "Prozent sicher" : "Punkte je Kind"}</p>
      <div className="kid-bars" role="list">
        {classes.map(({ entry, tone }) => {
          const value = values[entry.classId] ?? 0;
          const mine = entry.classId === myClassId;
          const won = winnerClass?.classId === entry.classId && (mastery !== undefined || ended);
          return (
            <div key={entry.classId} role="listitem" className={`kid-row kid-duel-t${tone}${mine ? " mine" : ""}`}
              aria-label={`${entry.name}${mine ? " (deine Klasse)" : ""}${mastery ? `: ${Math.round(value)} Prozent sicher` : ""}${won ? ", vorn" : ""}`}>
              <span className="kid-duel-name">{entry.name}</span>
              <span className="kid-track" aria-hidden="true">
                <span className="kid-fill" style={{ width: `${Math.min(100, (value / scale) * 100)}%` }} />
                {goal !== null && <span className="kid-goal" style={{ left: `${goal}%` }} />}
              </span>
              <span className="kid-row-end kid-duel-end" aria-hidden="true">
                {mastery ? <span className="kid-duel-pct">{Math.round(value)} %</span> : null}
                {won && <Trophy size={20} className="kid-cup" />}
              </span>
            </div>
          );
        })}
      </div>
      {goal !== null && <span className="kid-goal-note"><span className="kid-goal-mark" aria-hidden="true" /> Ziel: {goal} %</span>}
      {winnerClass && (mastery || ended) && (
        <p className="kid-end-line">
          <Trophy size={22} className="kid-cup" aria-hidden="true" />
          {iWon ? "Eure Klasse ist vorn. Glückwunsch!" : `${winnerClass.name} ist ${ended ? "vorn" : "zuerst am Ziel"}.`}
        </p>
      )}
      {ended && <p className="kid-note">Danke an alle fürs Mitmachen.</p>}
    </article>
  );
}
