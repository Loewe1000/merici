// Stufenwahl der Kinder: steht im Kern (kern ui/LevelChoice.tsx). Hier nur, was das Fach mitbringt: die Übungen mit Ziel und die Hilfsmittel-Marke je Stufe.
import { levelChoiceKit } from "@schule/kern/src/ui/LevelChoice";
import { ToolBadge } from "@schule/luecken/src/ui/ToolBadge";
import { goalLevelsOf } from "./untilSure";

export { hasLevels, levelsOf, preselectLevel } from "@schule/kern/src/ui/LevelChoice";
export const { LevelChoice } = levelChoiceKit({ goalLevelsOf, Badge: ToolBadge });
