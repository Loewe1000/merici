// Aufgaben und Eingaben der Musik als kurzer Text (Häufige Fehler der Klasse; Weiche von packages/luecken/server/fehler*.ts).
import type { GapInput, Step } from "@schule/luecken/src/content/types.ts";
import type { AnyGap } from "@schule/luecken/src/content/check.ts";
import { eingabeText, kurztextVon, type FachText } from "@schule/luecken/server/kurztext.ts";
import type { MusikEingabe, MusikLuecke } from "../../src/content/musik/luecken.ts";
import { antwortText, anzeigeText } from "../../src/content/musik/zusammenfassung.ts";

const fach: FachText = {
  inhalt: (node) => (node.t === "musikbild" ? anzeigeText(node.bild) : null),
  eingabe: (gap, input) => (input.kind === "musik" && "gap" in gap && gap.gap === "musik" ? antwortText((gap as MusikLuecke).aufgabe, (input as MusikEingabe).e) || null : null),
};

export const taskShort = (task: { steps: readonly Step[] }, max?: number): string => kurztextVon(task, fach, max);
export const inputText = (gap: AnyGap | undefined, input: GapInput | undefined): string | null => eingabeText(gap, input, fach);
