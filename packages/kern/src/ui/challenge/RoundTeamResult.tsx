// Rundenende für angemeldete Kinder: was die Runde fürs Team (Challenge) bzw. die Klasse („Klasse gegen Klasse“, Wer übt mehr) geholt hat,
// darunter der Balken von vorher auf nachher. Nur eigener Beitrag und Team-/Klassenwerte, nie andere Kinder.
// Einbindung: <RoundTeamResult blockIds={…} onKind={…} /> unter der Zusammenfassung, erst nachdem die Runde gespeichert ist.
// Ablauf: Stand zu Rundenbeginn (roundCount.ts) → blockCounts (kurz erneut, bis sich gainedToday geändert hat) → my-challenges / my-duels für den Teamstand.
// Ohne Startwert, ohne Beitrag oder ohne laufende Challenge/Duell erscheint nichts.
import { useEffect, useState, type CSSProperties } from "react";
import { Flag, Lock, Users } from "lucide-react";
import type { KidBlockCount, StudentChallengeView } from "../../shared/challenge-types";
import type { StudentDuelView } from "../../shared/duel-types";
import { challengeApi } from "./api-challenge";
import { duelApi } from "./api-duel";
import { roundStartGained } from "./roundCount";
import { TeamIcon, teamColor } from "./teamIcons";
import { goalOf, shown, unitText } from "./kidChallengeUtil";
import { oneDecimal } from "./challengeLive";
import { togetherOfStanding } from "./teamTogether";
import { togetherRoom, togetherRoomText } from "./togetherUtil";
import { secretNow } from "./secretPhase";
import "./round-team-result.css";

type Kind = "team" | "duel";

interface Entry {
  key: string;
  kind: Kind;
  /** Beitrag dieser Runde (ganze Zahl, mindestens 1) */
  gained: number;
  unit: KidBlockCount["unit"];
  name: string;
  icon?: string;
  color: number;
  /** Balken in Prozent der Skala (vorher, nachher) und Ziellinie (nur Team) */
  from: number;
  to: number;
  goalAt?: number;
  /** Zeile unter dem Balken */
  line: string;
  /** Satz zum Vorankommen (nur Team: Tagesziel erreicht) */
  done?: boolean;
  /** „Alle zusammen“: Balken = gemeinsames Tagesziel aller Teams, der Beitrag geht an das gemeinsame Ziel */
  together?: boolean;
  /** geheime Phase: kein Balken, nur der eigene Beitrag; Text = Auflösung („Der Stand ist geheim bis morgen um 8 Uhr.“) */
  secret?: string;
}

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
const TRIES = 4;
const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const thing = (n: number, unit: KidBlockCount["unit"]) => (unit === "tasks" ? (n === 1 ? "Aufgabe" : "Aufgaben") : n === 1 ? "Punkt" : "Punkte");

/** Einträge fürs Rundenende; leer, wenn nichts zu zeigen ist */
async function loadEntries(blockIds: readonly string[], cancelled: () => boolean): Promise<Entry[]> {
  if (blockIds.length === 0) return [];
  let gains: { count: KidBlockCount; gained: number }[] = [];
  for (let attempt = 0; attempt < TRIES; attempt++) {
    if (attempt > 0) await wait(900);
    if (cancelled()) return [];
    const list = await challengeApi.blockCounts(blockIds);
    const known = list.filter((count) => roundStartGained(count.id) !== undefined);
    if (known.length === 0) return [];
    gains = known.map((count) => ({ count, gained: Math.round(count.gainedToday - (roundStartGained(count.id) ?? count.gainedToday)) })).filter((entry) => entry.gained > 0);
    if (gains.length > 0) break;
  }
  if (gains.length === 0 || cancelled()) return [];
  const [teamViews, duelViews] = await Promise.all([
    gains.some(({ count }) => count.kind === "challenge") ? challengeApi.mine().catch(() => null) : Promise.resolve(null),
    gains.some(({ count }) => count.kind === "duel") ? duelApi.mine().catch(() => null) : Promise.resolve(null),
  ]);
  const entries: Entry[] = [];
  for (const { count, gained } of gains) {
    if (count.kind === "challenge") {
      const view: StudentChallengeView | undefined = teamViews?.find((item) => item.standing.challenge.id === count.id);
      const entry = view && challengeEntry(view, count, gained);
      if (entry) entries.push(entry);
    } else {
      const view: StudentDuelView | undefined = duelViews?.find((item) => item.standing.duel.id === count.id);
      const entry = view && duelEntry(view, count, gained);
      if (entry) entries.push(entry);
    }
  }
  return entries;
}

function challengeEntry(view: StudentChallengeView, count: KidBlockCount, gained: number): Entry | null {
  const { standing } = view;
  if (standing.challenge.state !== "running" || !view.myTeam) return null;
  const secret = secretNow(view.secret, standing.today.date, new Date());
  if (secret?.frozen) {
    return {
      key: `c-${count.id}`, kind: "team", gained, unit: count.unit, name: count.team.name, icon: count.team.icon, color: count.team.color,
      from: 0, to: 0, line: "", secret: `Der Stand ist geheim, Auflösung ${secret.revealText}.`,
    };
  }
  const together = togetherOfStanding(standing);
  if (together) {
    // Statt des Teambalkens: der gemeinsame Tagesstand aller Teams und was das eigene Team heute noch beitragen kann
    const day = together.days.find((entry) => entry.date === standing.today.date);
    const total = day?.total ?? 0;
    const sum = Math.max(1, together.dailyGoal);
    const scale = Math.max(1.25, total / sum);
    const unitWord = unitText(count.unit);
    return {
      key: `c-${count.id}`, kind: "team", gained, unit: count.unit, name: count.team.name, icon: count.team.icon, color: count.team.color, together: true,
      from: Math.min(100, (Math.max(0, total - gained) / sum / scale) * 100), to: Math.min(100, (total / sum / scale) * 100), goalAt: (1 / scale) * 100,
      line: `Alle zusammen heute: ${Math.round(total)} von ${together.dailyGoal}. ${togetherRoomText(togetherRoom(together, view.myTeam, standing.today.date), unitWord)}`, done: !!day?.reached,
    };
  }
  const goal = goalOf(standing, view.myTeam);
  const now = standing.today.points[view.myTeam] ?? 0;
  const before = Math.max(0, now - gained);
  // Skala wie auf der Karte: das Ziel liegt bei 80 Prozent, der Balken läuft etwas darüber hinaus
  const scale = Math.max(1.25, now / goal);
  const left = Math.max(0, Math.ceil(goal - shown(now)));
  const done = now >= goal;
  return {
    key: `c-${count.id}`, kind: "team", gained, unit: count.unit, name: count.team.name, icon: count.team.icon, color: count.team.color,
    from: Math.min(100, (before / goal / scale) * 100), to: Math.min(100, (now / goal / scale) * 100), goalAt: (1 / scale) * 100,
    line: done ? "Tagesziel geschafft!" : `Noch ${left} bis zum Tagesziel`, done,
  };
}

function duelEntry(view: StudentDuelView, count: KidBlockCount, gained: number): Entry | null {
  const { duel, values } = view.standing;
  if (duel.state !== "running") return null;
  const mine = duel.classes.find((item) => item.classId === view.myClassId);
  if (!mine) return null;
  const together = duel.kind === "together" ? view.standing.together : undefined;
  if (together) {
    // Alle zusammen mit mehreren Klassen: gemeinsamer Tagesstand aller Klassen und was die eigene Klasse heute noch beitragen kann
    const today = together.days[together.days.length - 1];
    const total = today?.total ?? 0;
    const sum = Math.max(1, together.dailyGoal);
    const scale = Math.max(1.25, total / sum);
    const unitWord = unitText(count.unit);
    return {
      key: `d-${count.id}`, kind: "duel", gained, unit: count.unit, name: mine.name, color: count.team.color, together: true,
      from: Math.min(100, (Math.max(0, total - gained) / sum / scale) * 100), to: Math.min(100, (total / sum / scale) * 100), goalAt: (1 / scale) * 100,
      line: `Alle zusammen heute: ${Math.round(total)} von ${together.dailyGoal}. ${today ? togetherRoomText(togetherRoom(together, mine.classId, today.date), unitWord, "Deine Klasse") : ""}`.trim(), done: !!today?.reached,
    };
  }
  if (duel.kind !== "practice") return null;
  const now = values[mine.classId] ?? 0;
  const before = Math.max(0, now - gained / Math.max(1, mine.kids));
  const top = Math.max(now, ...duel.classes.filter((item) => item.acceptedAt !== null).map((item) => values[item.classId] ?? 0));
  const scale = Math.max(1, top * 1.15);
  return {
    key: `d-${count.id}`, kind: "duel", gained, unit: count.unit, name: mine.name, color: count.team.color,
    from: Math.min(100, (before / scale) * 100), to: Math.min(100, (now / scale) * 100),
    line: `${mine.name}: ${oneDecimal(now)} ${unitText(count.unit)} je Kind`,
  };
}

export function RoundTeamResult({ blockIds, onKind }: {
  /** Übungen der Runde (Übung, gemischter Eintrag oder Übungsblatt) */
  blockIds: readonly string[];
  /** meldet, was angezeigt wird (für den Knopf „Noch eine Runde fürs Team/deine Klasse“); null = nichts */
  onKind?: (kind: Kind | null) => void;
}) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const idsKey = blockIds.join("|");
  useEffect(() => {
    let stop = false;
    loadEntries(blockIds, () => stop).then((list) => { if (!stop) setEntries(list); }).catch(() => { if (!stop) setEntries([]); });
    return () => { stop = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);
  const kind: Kind | null = entries.some((entry) => entry.kind === "team") ? "team" : entries.length > 0 ? "duel" : null;
  useEffect(() => { onKind?.(kind); }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps
  if (entries.length === 0) return null;
  return (
    <section className="round-team" aria-label="Beitrag fürs Team">
      {entries.map((entry) => <TeamLine key={entry.key} entry={entry} />)}
    </section>
  );
}

function TeamLine({ entry }: { entry: Entry }) {
  const [grown, setGrown] = useState(() => reducedMotion());
  useEffect(() => {
    if (grown) return;
    // erst nach dem ersten Zeichnen auf „nachher“ stellen, damit die Transition vom Vorher-Stand losläuft
    const timer = window.setTimeout(() => setGrown(true), 350);
    return () => window.clearTimeout(timer);
  }, [grown]);
  // Teamnamen stehen mit Artikel („die tapferen Zahlenhunde“)
  const target = entry.together ? "das gemeinsame Ziel" : entry.kind === "team" ? entry.name : "deine Klasse";
  const style = { "--tc": teamColor(entry.color), "--rt-from": `${entry.from}%`, "--rt-to": `${entry.to}%` } as CSSProperties;
  return (
    <div className={`round-team-card${entry.done ? " done" : ""}`} style={style}>
      <p className="round-team-gain" role="status">
        <span className="round-team-badge" aria-hidden="true">{entry.icon ? <TeamIcon icon={entry.icon} size={26} color={entry.color} /> : <Users size={26} />}</span>
        <span>Du hast <strong>{entry.gained} {thing(entry.gained, entry.unit)}</strong> für {target} geholt{entry.secret ? ". Das zählt geheim mit." : "."}</span>
      </p>
      {entry.secret ? <p className="round-team-line"><Lock size={18} aria-hidden="true" />{entry.secret}</p> : <>
      <div className="round-team-track" aria-hidden="true">
        <span className="round-team-fill" style={{ width: grown ? "var(--rt-to)" : "var(--rt-from)" }} />
        {entry.goalAt !== undefined && <span className="round-team-goal" style={{ left: `${entry.goalAt}%` }} />}
      </div>
      <p className="round-team-line">{entry.done && <Flag size={18} aria-hidden="true" />}{entry.line}</p>
      </>}
    </div>
  );
}
