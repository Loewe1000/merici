// Aufgaben und Eingaben der Sprach-Apps als kurzer Text (Häufige Fehler der Klasse; Weiche von packages/luecken/server/fehler*.ts).
import type { GapInput, Step } from "@schule/luecken/src/content/types.ts";
import type { AnyGap } from "@schule/luecken/src/content/check.ts";
import { eingabeText, kurztextVon, type FachText } from "@schule/luecken/server/kurztext.ts";

const fach: FachText = {
  // Wortfeld im Aufgabentext: der Text um das Feld, das Feld selbst als „___“
  inhalt: (node) => (node.t === "wortfeld" ? [node.feld.aufgabe.vor, "___", node.feld.aufgabe.nach].filter(Boolean).join(" ") : null),
  eingabe: (_gap, input) => (input.kind === "wort" ? input.text.trim() || null : null),
};

export const taskShort = (task: { steps: readonly Step[] }, max?: number): string => kurztextVon(task, fach, max);
export const inputText = (gap: AnyGap | undefined, input: GapInput | undefined): string | null => eingabeText(gap, input, fach);
