// Stufe selbst wählen: große Knöpfe „leicht · mittel · schwer“ (nur die Stufen des Blocks) mit kurzer Beschreibung.
// Keine Sperren, jede Stufe ist wählbar. Jede Stufe hat ihre Farbe; sichere Stufen tragen die Marke „✓ sicher“, leicht allein „✓ auf leicht geschafft“.
// Die Zielstufe (ab ihr gilt „sicher“) trägt oben am Rand die Marke „ZIEL“, die Stufe darüber „EXTRA“ (nur bei mehreren Stufen).
// Jede App meldet mit levelChoiceKit an, für welche Übungen es ein Ziel gibt und ob eine Marke je Stufe dazugehört (Mathe, Physik: Hilfsmittel).
// Die Punkteleiste zum Ziel (GoalBar, ui/untilSure.tsx) steht darunter, wo es den Stand gibt.
import type { ComponentType } from "react";
import { RichText } from "@app/src/ui/content/richText";
import { clampLevel, getBlockDef, LEVEL_LABELS, locateBlock, type Level } from "@app/src/content";
import type { BlockProgress } from "@app/src/shared/api-types";
import { hasGoal, levelTag, stageMark } from "../shared/goal";
import { LevelMark, LevelTag } from "./GoalBar";
import "./levelchoice.css";

export const levelsOf = (blockId: string): Level[] => getBlockDef(blockId)?.levels ?? [1, 2, 3];

/** Gibt es bei dieser Übung mehr als eine Stufe (sonst keine Stufenwahl, kein „Stufe leicht“ in Texten)? */
export const hasLevels = (blockId: string | null | undefined): boolean => !blockId || levelsOf(blockId).length > 1;

/**
 * Vorauswahl: bei Zuweisungen die Startstufe der Lehrkraft, sonst die zuletzt geübte Stufe, sonst die leichteste.
 */
export function preselectLevel(blockId: string, progress: BlockProgress | null | undefined, assignmentLevel?: Level | null): Level {
  const levels = levelsOf(blockId);
  if (assignmentLevel) return clampLevel(assignmentLevel, levels);
  if (progress && progress.attempts > 0) return clampLevel(progress.level, levels);
  return levels[0] ?? 1;
}

/** Marke an einer Stufe (Mathe, Physik: Hilfsmittel der Stufe) */
export type LevelBadge = ComponentType<{ blockId: string; level: Level; className?: string }>;

export function levelChoiceKit({ goalLevelsOf, Badge }: { goalLevelsOf: (blockId: string) => Level[]; Badge?: LevelBadge }) {
  function LevelChoice({ blockId, value, onChange, mastered = 0, compact = false, label = "Wie schwer soll es sein?" }: {
    blockId: string;
    value: Level;
    onChange: (level: Level) => void;
    /** höchste sichere Stufe (0 = keine) */
    mastered?: Level | 0;
    /** ohne Beschreibungen (z. B. in einer Karte) */
    compact?: boolean;
    label?: string;
  }) {
    const levels = levelsOf(blockId);
    // eine einzige Stufe ohne Marke: nichts zu wählen und nichts zu zeigen
    if (levels.length <= 1 && !Badge) return null;
    const info = locateBlock(blockId)?.block;
    const withGoal = hasGoal(goalLevelsOf(blockId));
    return (
      <fieldset className={"level-choice" + (compact ? " compact" : "") + (withGoal ? " has-goal" : "")}>
        <legend className="level-choice-label">{label}</legend>
        <div className="level-options" role="radiogroup" aria-label={label}>
          {levels.map((level) => {
            const selected = value === level;
            const mark = stageMark(level, levels, mastered);
            const description = info?.levels[level];
            const tag = levelTag(level, levels, withGoal);
            return (
              <button
                key={level}
                type="button"
                role="radio"
                aria-checked={selected}
                className={"level-option l" + level + (selected ? " selected" : "")}
                onClick={() => onChange(level)}
              >
                {tag && <LevelTag kind={tag} />}
                <span className="level-option-head">
                  <span className="level-option-name">{LEVEL_LABELS[level]}</span>
                  {Badge && <Badge blockId={blockId} level={level} className="level-option-tool" />}
                  {mark && <LevelMark mark={mark} />}
                </span>
                {!compact && description && <span className="level-option-text"><RichText text={description} /></span>}
              </button>
            );
          })}
        </div>
      </fieldset>
    );
  }

  return { LevelChoice };
}
