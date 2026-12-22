// Besonderheiten der Musik im gemeinsamen Lücken-Player (packages/luecken, registry.ts): Noten, Tasten und Vorzeichen als Eingabe
import { registerKit } from "@schule/kern/src/ui/kit/slots";
import { registerLuecken } from "@schule/luecken/src/registry";
import type { Content } from "@schule/luecken/src/content/types";
import { RichText } from "@schule/luecken/src/ui/content/richText";
import { FormulaBlock } from "@schule/luecken/src/ui/content/formulaText";
import { FloatingPad } from "@schule/luecken/src/ui/FloatingPad";
import { NumberCardPad, NumberPad } from "@schule/luecken/src/ui/NumberPad";
import { IntervalPad, TermPad } from "@schule/luecken/src/ui/TermPad";
import { istOffen } from "../content/musik/luecken";
import { pruefeAufgabe } from "../content/musik/pruefen";
import { ContentView } from "./content/ContentView";

registerKit({
  Text: RichText,
  FormulaBlock,
  Content: ({ content }) => <ContentView content={content as readonly Content[]} />,
});

registerLuecken({
  // Tastenfelder gibt es in der Musik nicht zu gestalten: kein Knopf „Tastenfeld ändern“
  pads: { NumberPad, NumberCardPad, TermPad, IntervalPad, FloatingPad, PadLayoutButton: () => null },
  // Notenbilder und Klaviatur müssen groß genug zum Lesen und Antippen bleiben
  fitSkip: [".mu-knoten", ".mu-feld"],
  nodes: {
    hitPrefix: (gap) => ("gap" in gap && gap.gap === "musik" ? { N: "Deine Note", K: gap.aufgabe.format === "K" && gap.aufgabe.ziele ? "Deine Tasten" : "Deine Taste", H: "Deine Markierung", V: "Deine Vorzeichen" }[gap.aufgabe.format] : undefined),
    inputEmpty: (input) => (input.kind === "musik" ? !input.e.ton && input.e.taste === undefined && !input.e.tasten?.length && !input.e.luecken?.length && !input.e.zeichen : undefined),
    incomplete: (gap, input) => {
      if (!("gap" in gap) || gap.gap !== "musik" || input?.kind !== "musik") return null;
      const p = pruefeAufgabe(gap.aufgabe, input.e);
      return istOffen(p) ? (p.hinweis ?? "Das ist noch nicht vollständig.") : null;
    },
    emptyHint: (inputs) => (inputs.every((input) => input?.kind === "musik") ? "Trag zuerst deine Antwort ein." : null),
  },
});
