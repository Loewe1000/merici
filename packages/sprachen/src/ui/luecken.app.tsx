// Besonderheiten der Sprachen im gemeinsamen Lücken-Player (packages/luecken, registry.ts): das Wortfeld als Eingabe
import { registerKit } from "@schule/kern/src/ui/kit/slots";
import { registerLuecken } from "@schule/luecken/src/registry";
import type { Content } from "@schule/luecken/src/content/types";
import { RichText } from "@schule/luecken/src/ui/content/richText";
import { FormulaBlock } from "@schule/luecken/src/ui/content/formulaText";
import { FloatingPad } from "@schule/luecken/src/ui/FloatingPad";
import { NumberCardPad, NumberPad } from "@schule/luecken/src/ui/NumberPad";
import { IntervalPad, TermPad } from "@schule/luecken/src/ui/TermPad";
import { istOffen } from "../content/sprache/luecken";
import { pruefeW } from "../content/sprache/pruefen";
import { ContentView } from "./content/ContentView";

registerKit({
  Text: RichText,
  FormulaBlock,
  Content: ({ content }) => <ContentView content={content as readonly Content[]} />,
});

registerLuecken({
  // Tastenfelder gibt es in den Sprachen nicht zu gestalten: kein Knopf „Tastenfeld ändern“
  pads: { NumberPad, NumberCardPad, TermPad, IntervalPad, FloatingPad, PadLayoutButton: () => null },
  nodes: {
    hitPrefix: (gap) => ("gap" in gap && gap.gap === "wort" ? "Deine Antwort" : undefined),
    inputEmpty: (input) => (input.kind === "wort" ? !input.text.trim() : undefined),
    incomplete: (gap, input) => {
      if (!("gap" in gap) || gap.gap !== "wort" || input?.kind !== "wort") return null;
      const p = pruefeW(gap.aufgabe, input.text);
      return istOffen(p) ? (p.hinweis ?? "Trag zuerst deine Antwort ein.") : null;
    },
    emptyHint: (inputs) => (inputs.every((input) => input?.kind === "wort") ? "Trag zuerst deine Antwort ein." : null),
  },
});
