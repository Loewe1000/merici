// Aufgaben und Eingaben der Informatik als kurzer Text (Häufige Fehler der Klasse; Weiche von packages/luecken/server/fehler*.ts).
import type { GapInput, Step } from "@schule/luecken/src/content/types.ts";
import type { AnyGap } from "@schule/luecken/src/content/check.ts";
import { eingabeText, kurztextVon, type FachText } from "@schule/luecken/server/kurztext.ts";
import type { KodierEingabe, KodierLuecke } from "../../src/content/kodier/luecken.ts";
import { antwortText, anzeigeText } from "../../src/content/kodier/zusammenfassung.ts";

const fach: FachText = {
  inhalt(node) {
    if (node.t === "kodierbild") return anzeigeText(node.bild);
    if (node.t === "kodierbuehne") return node.bilder.map(anzeigeText).join(" ");
    return null;
  },
  eingabe(gap, input) {
    if (input.kind !== "kodier" || !("gap" in gap) || gap.gap !== "kodier") return null;
    const { aufgabe } = gap as KodierLuecke;
    const { e } = input as KodierEingabe;
    // Programme sind zu lang; getippte Wörter könnten Namen sein
    if (aufgabe.format === "P" || [e.text, ...Object.values(e.zellen ?? {}), ...(e.luecken ?? [])].some((text) => /\p{L}{3,}/u.test(String(text ?? "")))) return null;
    return antwortText(aufgabe, e) || null;
  },
};

export const taskShort = (task: { steps: readonly Step[] }, max?: number): string => kurztextVon(task, fach, max);
export const inputText = (gap: AnyGap | undefined, input: GapInput | undefined): string | null => eingabeText(gap, input, fach);
