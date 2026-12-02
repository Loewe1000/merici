// „Alle zusammen“ in der Ansicht des Kindes: Karte auf der Startseite (KidTogetherCard) und Bausteine für die Team-Seite (KidTogetherBody, KidTogetherResult).
// Nur Team-Werte, keine Einzelbeiträge, keine Rangfolge. Rechnung und Typen: shared/together.ts, challenge-types.ts.
import { Sparkles, Trophy } from "lucide-react";
import type { ChallengeStanding, TogetherStanding } from "../../shared/challenge-types";
import { TogetherView } from "./TogetherView";
import { teamUnits } from "./teamTogether";
import { togetherCount, togetherRoom, togetherRoomText } from "./togetherUtil";
import { unitText } from "./kidChallengeUtil";
import "./kid-challenge.css";

/** Gesamtstand (kompakt oder voll) und, für das eigene Team, wie viel heute noch geht */
export function KidTogetherBody({ standing, together, myTeam, compact = false, counting = true }: { standing: ChallengeStanding; together: TogetherStanding; myTeam: string | null; compact?: boolean; /** Zählfenster offen: dann „noch X beitragen“ */ counting?: boolean }) {
  const { challenge, today } = standing;
  const word = unitText(challenge.settings.unit);
  const room = myTeam ? togetherRoom(together, myTeam, today.date) : null;
  return (
    <>
      <TogetherView units={teamUnits(challenge.teams, 24)} together={together} unitWord={word} todayDate={today.date} ended={challenge.state === "ended"} highlightId={myTeam ?? undefined} compact={compact} />
      {room && challenge.state === "running" && counting && <p className="kid-together-room" role="status">{togetherRoomText(room, word)}</p>}
    </>
  );
}

/** Ergebnis am Ende: ruhige Anerkennung für alle, ob geschafft oder nicht */
export function KidTogetherResult({ standing, together, myTeam }: { standing: ChallengeStanding; together: TogetherStanding; myTeam: string | null }) {
  const word = unitText(standing.challenge.settings.unit);
  const mine = myTeam ? Math.round(standing.together?.days.reduce((sum, d) => sum + (d.contrib[myTeam] ?? 0), 0) ?? 0) : 0;
  return (
    <span className="kid-end kid-result">
      {together.reached ? (
        <>
          <span className="kid-result-main"><Trophy size={24} className="kid-cup" aria-hidden="true" /> Geschafft! Eure Klasse hat das gemeinsame Ziel erreicht.</span>
          <span className="kid-end-line">Alle Teams zusammen: {togetherCount(together.total, word)}.</span>
        </>
      ) : (
        <>
          <span className="kid-result-main"><Sparkles size={24} aria-hidden="true" /> Das Ziel war diesmal nicht ganz erreicht. Ihr habt zusammen {togetherCount(together.total, word)} von {together.totalGoal} geschafft.</span>
          <span className="kid-end-line">Das ist eine starke Leistung.</span>
        </>
      )}
      {mine > 0 && <span className="kid-note">Dein Team hat {togetherCount(mine, word)} dazu beigetragen.</span>}
      <span className="kid-note">Danke an alle fürs Mitmachen.</span>
    </span>
  );
}
