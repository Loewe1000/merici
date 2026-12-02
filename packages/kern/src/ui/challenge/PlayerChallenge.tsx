// Player: zeigt, dass die laufende Übung gerade für eine Challenge (Team) bzw. „Klasse gegen Klasse“ zählt.
// Zählt sie (Zustand „zaehlt“, Zeitfenster offen, Tagesmaximum nicht erreicht): Kopfzeile glüht wie Glut, das eigene Team-Tier
// (bei Duell die Klasse) sitzt in einem „Glutband“ direkt unter der Kopfzeile (im normalen Fluss, mit kleiner Flamme und Funken),
// nach jeder richtig gelösten Aufgabe fliegt „+2“ zum Badge; am letzten Tag („Endspurt“) glüht es stärker und rechts im Band steht die Restzeit.
// Zählt sie nicht (anderes Thema, heute voll, Maximum): graues, ruhiges Band ohne Glut. Außerhalb des Zeitfensters und bei Zwillingen: nichts.
// Kein Springen: die Daten kommen meist schon aus dem Zwischenspeicher (blockCounts.ts, vorab geladen auf dem Startbildschirm);
// kommen sie später, wächst das Band weich ein.
// Daten: GET /api/my-count; innerhalb einer Runde ändert sich nichts (gespeichert wird am Ende).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Clock, Flame, Lock, Moon } from "lucide-react";
import type { KidBlockCount } from "../../shared/challenge-types";
import { stepFactor } from "../../shared/step-weight";
import { loadBlockCounts, peekBlockCounts } from "./blockCounts";
import { endspurt } from "./challengeLive";
import { berlinNow, useMinuteClock } from "./kidChallengeUtil";
import { secretNow } from "./secretPhase";
import { rememberRoundStart } from "./roundCount";
import { TeamIcon, teamColor } from "./teamIcons";
import "./player-challenge.css";

export interface PlayerChallengeDone {
  /** je Aufgabe eindeutig (taskKey des Rahmens) */
  key: string;
  outcome: "first" | "second" | "failed";
  /** Stufe der Aufgabe (1 bis 3) */
  level: number;
  /** Zahl der Schritte der Aufgabe (fehlt = 1); für „Mehr Schritte, mehr Punkte“ */
  steps?: number;
}

/** Eintrag aus GET /api/my-count; `weightSteps` setzt der Server, wenn die Challenge „Mehr Schritte, mehr Punkte“ hat (Zählart Punkte) */
type CountEntry = KidBlockCount & { weightSteps?: boolean };

interface Active { entry: KidBlockCount; sprint: boolean; left: string }
interface Quiet { text: string; title: string }
interface Flight { id: number; text: string; x: number; y: number; dx: number; dy: number; still: boolean }

/** Zustand einer Challenge für die Übung: zählt (Glut), ruhig erklärt oder nichts (undefined) */
function stateOf(now: Date, entry: KidBlockCount, blockId: string): { on: Active } | { quiet: Quiet } | undefined {
  const { day, hour } = berlinNow(now);
  const rule = entry.rule;
  if (day < rule.startsOn || day > rule.endsOn || hour < rule.fromHour || hour >= rule.toHour) return undefined;
  const who = entry.kind === "challenge" ? "dein Team" : "deine Klasse";
  const title = entry.title;
  if (entry.dayCapReached) return { quiet: { text: "Heute hast du das Maximum", title } };
  const state = entry.blocks[blockId];
  if (state === "thema") return { quiet: { text: `Zählt nicht für ${who} (anderes Thema)`, title } };
  if (state === "voll") return { quiet: { text: "Zählt heute nicht mehr, nimm eine andere Übung", title } };
  if (state === "zaehlt") {
    const sprint = endspurt(now, rule);
    return { on: { entry, sprint: sprint.active, left: sprint.left } };
  }
  return undefined;
}

const plusText = (n: number) => `+${Number.isInteger(n) ? String(n) : n.toLocaleString("de-DE", { maximumFractionDigits: 2 })}`;
const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** geheime Phase: „zählt geheim mit, Auflösung morgen um 8 Uhr“ (nur solange der heutige Tag verdeckt ist) */
const secretText = (entry: KidBlockCount, now: Date): string | null => {
  const info = secretNow(entry.secret, berlinNow(now).day, now);
  return info?.frozen ? `zählt geheim mit, Auflösung ${info.revealText}` : null;
};

const SPARKS = [14, 47, 73, 92];

export function PlayerChallenge({ blockId, twin, done }: { blockId: string; twin: boolean; done: PlayerChallengeDone | null }) {
  const now = useMinuteClock();
  const anchor = useRef<HTMLSpanElement>(null);
  const roundKey = useRef(`runde-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);
  const [loaded, setLoaded] = useState<{ id: string; list: KidBlockCount[] } | null>(() => {
    const known = twin ? undefined : peekBlockCounts(blockId);
    return known ? { id: blockId, list: known } : null;
  });
  const knownAtMount = useRef(loaded !== null);

  useEffect(() => {
    if (twin) return;
    let alive = true;
    const known = peekBlockCounts(blockId);
    if (known) rememberRoundStart(roundKey.current, known);
    loadBlockCounts(blockId).then((list) => {
      rememberRoundStart(roundKey.current, list);
      if (alive) setLoaded({ id: blockId, list });
    }, () => { if (alive) setLoaded({ id: blockId, list: [] }); });
    return () => { alive = false; };
  }, [blockId, twin]);


  // Daten zur aktuellen Übung; solange die der neuen Übung fehlen (Serienwechsel), bleibt die Anzeige wie sie war
  const data = twin ? [] : peekBlockCounts(blockId) ?? (loaded?.id === blockId ? loaded.list : null);
  const last = useRef<{ actives: Active[]; quiets: Quiet[] }>({ actives: [], quiets: [] });
  const { actives, quiets } = useMemo(() => {
    if (!data) return last.current;
    const on: Active[] = [];
    const quiet: Quiet[] = [];
    for (const entry of data) {
      const found = stateOf(now, entry, blockId);
      if (!found) continue;
      if ("on" in found) on.push(found.on); else quiet.push(found.quiet);
    }
    return { actives: on, quiets: quiet };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, now, blockId]);
  last.current = { actives, quiets };

  const glow = actives.length ? (actives.some((a) => a.sprint) ? "endspurt" : "an") : null;
  // die Kopfzeile selbst bleibt ruhig (Wunsch Lehrkraft 12.11.: kein Glühen und Flackern, nur dezente Funken im Band)

  // Punkte fliegen
  const badges = useRef(new Map<string, HTMLElement>());
  const [flights, setFlights] = useState<Flight[]>([]);
  const [hits, setHits] = useState<Record<string, number>>({});
  const seen = useRef<string | null>(done?.key ?? null);
  const latest = useRef({ actives, done });
  latest.current = { actives, done };
  const doneKey = done?.key ?? null;
  useEffect(() => {
    if (!doneKey || seen.current === doneKey) return;
    seen.current = doneKey;
    const { actives: list, done: result } = latest.current;
    if (!result || result.outcome === "failed" || twin) return;
    const still = reducedMotion();
    list.forEach((active, index) => {
      const target = badges.current.get(active.entry.id)?.getBoundingClientRect();
      if (!target) return;
      const base = active.entry.unit === "tasks" ? 1 : result.level * ((active.entry as CountEntry).weightSteps ? stepFactor(result.steps) : 1);
      const gain = result.outcome === "first" ? base : base / 2;
      const id = Date.now() * 10 + index;
      const tx = target.left + target.width / 2;
      const ty = target.top + target.height / 2;
      const x0 = still ? tx : window.innerWidth / 2;
      const y0 = still ? target.bottom + 18 : window.innerHeight * 0.5;
      setFlights((list2) => [...list2, { id, text: plusText(gain), x: x0, y: y0, dx: tx - x0, dy: ty - y0, still }]);
      window.setTimeout(() => setFlights((list2) => list2.filter((f) => f.id !== id)), still ? 1700 : 1300);
      if (!still) window.setTimeout(() => setHits((h) => ({ ...h, [active.entry.id]: (h[active.entry.id] ?? 0) + 1 })), 950);
    });
  }, [doneKey, twin]);

  // Band: beim ersten Erscheinen nach dem Mount (Daten kamen später) weich einwachsen, sonst sofort da
  const visible = actives.length > 0 || quiets.length > 0;
  const [growing, setGrowing] = useState(false);
  const shownOnce = useRef(false);
  useLayoutEffect(() => {
    if (!visible || shownOnce.current) return;
    shownOnce.current = true;
    if (!knownAtMount.current) setGrowing(true);
  }, [visible]);

  const sprint = actives.find((a) => a.sprint);

  return (
    <>
      <span ref={anchor} className="pch-anchor" aria-hidden="true" />
      {visible && (
        <div className={"pch-wrap" + (growing ? " growing" : "")} onAnimationEnd={(event) => { if (event.target === event.currentTarget) setGrowing(false); }}>
          <div className="pch-band" data-glut={glow ?? undefined} role="status">
            {actives.length > 0 ? (
              <>
                <span className="pch-sparks" aria-hidden="true">{SPARKS.map((left, i) => <i key={left} style={{ left: `${left}%`, animationDelay: `${(i * 0.37) % 2.4}s` }} />)}</span>
                <span className="pch-badges">
                  {actives.map(({ entry }) => (
                    <span
                      key={entry.id}
                      ref={(el) => { if (el) badges.current.set(entry.id, el); else badges.current.delete(entry.id); }}
                      className="pch-badge"
                      style={{ ["--pch-team" as string]: teamColor(entry.team.color) }}
                      title={`${entry.title}: zählt für ${entry.kind === "challenge" ? "dein Team" : "deine Klasse"}${secretText(entry, now) ? ", " + secretText(entry, now) : ""}`}
                    >
                      <span className="pch-lead">Zählt für</span>
                      {entry.team.icon && <TeamIcon icon={entry.team.icon} size={20} color={entry.team.color} />}
                      <span className="pch-name">{entry.team.name}</span>
                      <Flame className="pch-flame" size={18} aria-hidden="true" />
                      {secretText(entry, now) && <><Lock className="pch-lock" size={14} aria-hidden="true" /><span className="pch-sr">{secretText(entry, now)}</span></>}
                      {hits[entry.id] ? <span key={hits[entry.id]} className="pch-hit" aria-hidden="true" /> : null}
                    </span>
                  ))}
                  {quiets.map((q, i) => <span key={i} className="pch-quiet" title={q.title}><Moon size={15} aria-hidden="true" /> {q.text}</span>)}
                </span>
                {sprint && <span className="pch-sprint" title={sprint.entry.title}><Clock size={15} aria-hidden="true" /> Letzter Tag · {sprint.left.replace(/^Noch/, "noch")}</span>}
              </>
            ) : (
              <span className="pch-badges">{quiets.map((q, i) => <span key={i} className="pch-quiet" title={q.title}><Moon size={15} aria-hidden="true" /> {q.text}</span>)}</span>
            )}
          </div>
        </div>
      )}
      {flights.length > 0 && createPortal(
        flights.map((f) => (
          <span
            key={f.id}
            className={"pch-fly" + (f.still ? " still" : "")}
            style={{ left: f.x, top: f.y, ["--dx" as string]: `${f.dx}px`, ["--dy" as string]: `${f.dy}px` }}
            aria-hidden="true"
          >
            {f.text}
          </span>
        )),
        document.body,
      )}
    </>
  );
}
