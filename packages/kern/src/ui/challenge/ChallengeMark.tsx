// Übungslisten (Kapitelübersicht, Trainingsplan): kleines animiertes Symbol (brennende Flamme in Teamfarbe = Team-Challenge,
// brennende Schwerter = Klasse gegen Klasse; Platz und Ausrichtung in challenge-mark.css), wenn die Übung gerade für eine laufende
// Challenge bzw. „Klasse gegen Klasse“ zählt (Thema passt, Zeitfenster offen, heute noch nicht voll, Tagesmaximum nicht erreicht).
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
import { loadBlockCounts, peekBlockCounts } from "./blockCounts";
import { berlinNow, useMinuteClock } from "./kidChallengeUtil";
import "./challenge-mark.css";

function countingFor(now: Date, list: readonly KidBlockCount[], blockId: string): KidBlockCount[] {
  const { day, hour } = berlinNow(now);
  return list.filter((e) => e.blocks[blockId] === "zaehlt" && !e.dayCapReached && day >= e.rule.startsOn && day <= e.rule.endsOn && hour >= e.rule.fromHour && hour < e.rule.toHour);
}

/** `enabled`: nur für angemeldete Kinder (Lehrkräfte und öffentliche Seiten fragen gar nicht erst) */
export function ChallengeMark({ blockId, enabled = true }: { blockId: string; enabled?: boolean }) {
  const now = useMinuteClock();
  const [list, setList] = useState<KidBlockCount[] | undefined>(() => (enabled ? peekBlockCounts(blockId) : undefined));
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    loadBlockCounts(blockId).then((next) => { if (alive) setList(next); }, () => undefined);
    return () => { alive = false; };
  }, [blockId, enabled]);
  if (!enabled || !list) return null;
  const on = countingFor(now, list, blockId);
  if (!on.length) return null;
  const label = `Zählt für ${on.map((e) => (e.kind === "challenge" ? e.title : `Klasse gegen Klasse (${e.team.name})`)).join(" und ")}`;
  const team = on.find((e) => e.kind === "challenge");
  const duel = on.find((e) => e.kind === "duel");
  return (
    <span className={"challenge-mark" + (team && duel ? " two" : "")} title={label} aria-label={label} role="img">
      {team && (
        <picture className="cm-icon cm-team">
          <source srcSet={flameOf(team.team.color).still} media="(prefers-reduced-motion: reduce)" />
          <img src={flameOf(team.team.color).moving} width={20} height={20} alt="" />
        </picture>
      )}
      {duel && (
        // brennende Schwerter (gpt-image-2.6, 12.11.2026): animiert, bei „Bewegung reduzieren“ das ruhige erste Bild
        <picture className="cm-icon cm-duel">
          <source srcSet={swordsStill} media="(prefers-reduced-motion: reduce)" />
          <img src={swordsAnimated} width={20} height={20} alt="" />
        </picture>
      )}
    </span>
  );
}
