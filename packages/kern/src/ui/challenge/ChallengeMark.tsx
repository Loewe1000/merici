// Übungslisten (Kapitelübersicht, Trainingsplan): kleines animiertes Symbol (brennende Flamme in Teamfarbe = Team-Challenge,
// brennende Schwerter = Klasse gegen Klasse; Platz und Ausrichtung in challenge-mark.css), wenn die Übung gerade für eine laufende
// Challenge bzw. „Klasse gegen Klasse“ zählt (Thema passt, Zeitfenster offen, heute noch nicht voll, Tagesmaximum nicht erreicht).
// Zeilen mit mehreren Übungen (Aufgabenserie, gemischter Eintrag): zählt nur ein Teil, steht „3 von 5 zählen“ daneben.
// Sonst nichts: die Liste bleibt ruhig. Gründe, warum es nicht zählt, zeigt erst der Player. Daten gebündelt über blockCounts.ts.
import { useEffect, useState } from "react";
import swordsAnimated from "./bilder/schwerter-feuer.webp";
import swordsStill from "./bilder/schwerter-feuer-still.png";

// animierte Flamme je Teamfarbe (Graustufen-Vorlage von gpt-image-2.6, danach in den sechs Teamfarben eingefärbt; Reihenfolge wie --team-0 … 5)
// Feste Importe statt import.meta.glob: so laden auch die Node-Tests (series-model) die Datei ohne Vite.
import flame0 from "./bilder/flamme-0.webp";
import flame0Still from "./bilder/flamme-0-still.png";
import flame1 from "./bilder/flamme-1.webp";
import flame1Still from "./bilder/flamme-1-still.png";
import flame2 from "./bilder/flamme-2.webp";
import flame2Still from "./bilder/flamme-2-still.png";
import flame3 from "./bilder/flamme-3.webp";
import flame3Still from "./bilder/flamme-3-still.png";
import flame4 from "./bilder/flamme-4.webp";
import flame4Still from "./bilder/flamme-4-still.png";
import flame5 from "./bilder/flamme-5.webp";
import flame5Still from "./bilder/flamme-5-still.png";
const flames = [flame0, flame1, flame2, flame3, flame4, flame5];
const flamesStill = [flame0Still, flame1Still, flame2Still, flame3Still, flame4Still, flame5Still];
const flameOf = (color: number) => { const i = ((Math.trunc(color) % 6) + 6) % 6; return { moving: flames[i], still: flamesStill[i] }; };
import type { KidBlockCount } from "../../shared/challenge-types";
import { markCounts, partText } from "./markCount";
import { loadBlockCounts, peekBlockCounts } from "./blockCounts";
import { berlinNow, useMinuteClock } from "./kidChallengeUtil";
import "./challenge-mark.css";

const peekAll = (ids: readonly string[]): KidBlockCount[][] | undefined => {
  const lists = ids.map(peekBlockCounts);
  return lists.every((list) => !!list) ? lists as KidBlockCount[][] : undefined;
};

/**
 * `blockId`: eine Übung, oder mehrere: bei einer Aufgabenserie je Aufgabe ihre Übung (mehrfach möglich), bei einem gemischten
 * Eintrag seine Übungen. `unit` = was dabei gezählt wird (steht im Hinweis und im Vorlesetext).
 * `enabled`: nur für angemeldete Kinder (Lehrkräfte und öffentliche Seiten fragen gar nicht erst)
 */
export function ChallengeMark({ blockId, unit = "Aufgaben", enabled = true }: { blockId: string | readonly string[]; unit?: "Aufgaben" | "Übungen"; enabled?: boolean }) {
  const now = useMinuteClock();
  const key = typeof blockId === "string" ? blockId : blockId.join(",");
  const ids = key ? key.split(",") : [];
  const [loaded, setLoaded] = useState<{ key: string; lists: KidBlockCount[][] } | undefined>(() => { const lists = enabled ? peekAll(ids) : undefined; return lists && { key, lists }; });
  useEffect(() => {
    if (!enabled || !key) return;
    let alive = true;
    Promise.all(key.split(",").map(loadBlockCounts)).then((lists) => { if (alive) setLoaded({ key, lists }); }, () => undefined);
    return () => { alive = false; };
  }, [key, enabled]);
  if (!enabled || loaded?.key !== key) return null;
  const on = markCounts(berlinNow(now), loaded.lists, ids);
  if (!on.length) return null;
  const label = on.map((m) => {
    const name = m.entry.kind === "challenge" ? m.entry.title : `Klasse gegen Klasse (${m.entry.team.name})`;
    return m.counting < m.total ? `${m.counting} von ${m.total} ${unit} ${m.counting === 1 ? "zählt" : "zählen"} für ${name}` : `Zählt für ${name}`;
  }).join(". ");
  const teamMark = on.find((m) => m.entry.kind === "challenge");
  const duelMark = on.find((m) => m.entry.kind === "duel");
  const team = teamMark?.entry;
  const duel = duelMark?.entry;
  const teamPart = teamMark ? partText(teamMark, unit) : null;
  const duelPart = duelMark ? partText(duelMark, unit) : null;
  // beide gleich: einmal sagen, hinter den Schwertern
  const sameHint = !!team && !!duel && teamPart === duelPart;
  return (
    <span className={"challenge-mark" + (team && duel ? " two" : "")} title={label} aria-label={label} role="img">
      {team && (
        <picture className="cm-icon cm-team">
          <source srcSet={flameOf(team.team.color).still} media="(prefers-reduced-motion: reduce)" />
          <img src={flameOf(team.team.color).moving} width={20} height={20} alt="" />
        </picture>
      )}
      {teamPart && !sameHint && <span className="cm-part">{teamPart}</span>}
      {duel && (
        // brennende Schwerter (gpt-image-2.6, 12.11.2026): animiert, bei „Bewegung reduzieren“ das ruhige erste Bild
        <picture className="cm-icon cm-duel">
          <source srcSet={swordsStill} media="(prefers-reduced-motion: reduce)" />
          <img src={swordsAnimated} width={20} height={20} alt="" />
        </picture>
      )}
      {duelPart && <span className="cm-part">{duelPart}</span>}
    </span>
  );
}
