// Aufgabe und Eingabe als kurzer Text für „Häufige Fehler“ in Fächern ohne eigene Textfassung (Informatik, Musik).
// Die Bausteine des Fachs übersetzt das Fach selbst (FachText).
import type { Content, GapInput, Step } from "../src/content/types.ts";
import type { AnyGap } from "../src/content/check.ts";

export interface FachText {
  /** Anzeige eines Fach-Bausteins in Worten (null = nichts dazu sagen) */
  inhalt(node: Content): string | null;
  /** Eingabe in ein Fach-Feld in Worten. Frei Getipptes mit Wörtern: null, es könnte ein Name darin stehen */
  eingabe(gap: AnyGap, input: GapInput): string | null;
}

const kuerze = (text: string, max: number) => (text.length > max ? text.slice(0, max - 1) + "…" : text);

/** Aufträge und das Gegebene aller Schritte in einer Zeile, bei Auswahl mit den Möglichkeiten */
export function kurztextVon(task: { steps: readonly Step[] }, fach: FachText, max = 140): string {
  const teile = task.steps.flatMap((step) => [
    step.instruction,
    ...step.content.map((node) => (node.t === "choice" ? node.options.join(" / ") : node.t === "match" ? `${node.left.join(", ")} zu ${node.right.join(", ")}` : node.t === "sort" ? node.items.join(" / ") : fach.inhalt(node))),
  ]);
  return kuerze(teile.filter((text): text is string => !!text?.trim()).join(" ").replace(/\*\*/g, "").replace(/\s+/g, " ").trim(), max);
}

export function eingabeText(gap: AnyGap | undefined, input: GapInput | undefined, fach: FachText, max = 120): string | null {
  if (!gap || !input) return null;
  const text = input.kind === "choice" ? ("options" in gap ? input.indices.map((i) => gap.options[i]).filter(Boolean).join(" + ") : "")
    : input.kind === "sort" ? ("items" in gap ? input.order.map((i) => gap.items[i]).filter(Boolean).join(" · ") : "")
      : input.kind === "match" ? ("left" in gap ? input.pairs.map((p, i) => `${gap.left[i]} → ${p === null ? "?" : gap.right[p]}`).join("; ") : "")
        : fach.eingabe(gap, input) ?? "";
  return text ? kuerze(text.replace(/\*\*/g, ""), max) : null;
}
