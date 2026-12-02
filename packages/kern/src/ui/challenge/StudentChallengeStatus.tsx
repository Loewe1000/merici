// Seite der Schüler:in (nur Lehrkraft): Zählt Üben für dieses Kind in den laufenden Challenges gerade, und wenn nicht, warum?
// Für die Frage im Unterricht „Warum zählt das bei mir nicht?“. Nur der Zustand, keine Mengen: Beiträge einzelner Kinder bleiben
// unsichtbar (docs/CHALLENGES.md). Ohne laufende Challenge erscheint nichts.
import { useEffect, useState } from "react";
import { Moon, Swords, Trophy, Zap } from "lucide-react";
import type { KidChallengeState } from "../../shared/challenge-types";
import { challengeApi } from "./api-challenge";
import { timeLeft } from "./challengeLive";
import { useMinuteClock } from "./kidChallengeUtil";
import "./challenge-live.css";

function stateOf(now: Date, state: KidChallengeState): { on: boolean; text: string } | null {
  const left = timeLeft(now, state.rule);
  if (left.phase === "over") return null;
  if (left.phase === "before") return { on: false, text: left.big };
  if (left.phase === "paused") return { on: false, text: `${left.small}.` };
  if (state.dayCapReached) return { on: false, text: left.daysLeft > 1 ? "Tagesmaximum erreicht. Morgen zählt es wieder." : "Tagesmaximum erreicht." };
  if (state.fullBlocks === 1) return { on: true, text: "Zählt gerade. Bei einer Übung zählt heute nichts mehr." };
  if (state.fullBlocks > 1) return { on: true, text: `Zählt gerade. Bei ${state.fullBlocks} Übungen zählt heute nichts mehr.` };
  return { on: true, text: "Zählt gerade." };
}

export function StudentChallengeStatus({ classId, studentId, hrefOf }: { classId: string; studentId: string; hrefOf: (state: KidChallengeState) => string }) {
  const now = useMinuteClock();
  const [states, setStates] = useState<KidChallengeState[]>([]);
  useEffect(() => {
    let live = true;
    setStates([]);
    challengeApi.kidStates(classId, studentId).then((next) => { if (live) setStates(next); }).catch(() => { /* Zusatz: ohne Antwort bleibt die Zeile weg */ });
    return () => { live = false; };
  }, [classId, studentId]);
  const rows = states.flatMap((state) => { const shown = stateOf(now, state); return shown ? [{ state, shown }] : []; });
  if (!rows.length) return null;
  return (
    <ul className="cl-kidstates" aria-label="Laufende Challenges">
      {rows.map(({ state, shown }) => {
        const Kind = state.kind === "duel" ? Swords : Trophy;
        const Mark = shown.on ? Zap : Moon;
        return (
          <li key={state.kind + state.id} className="cl-kidstate">
            <a className="cl-kidstate-title" href={hrefOf(state)}><Kind size={17} aria-hidden="true" />{state.title}</a>
            <span className={"cl-kidstate-text" + (shown.on ? " on" : "")}><Mark size={16} aria-hidden="true" />{shown.text}</span>
            {state.topicText && <small className="cl-kidstate-topic">{state.topicText}</small>}
          </li>
        );
      })}
    </ul>
  );
}
