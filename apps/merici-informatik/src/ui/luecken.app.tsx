// Besonderheiten der Informatik im gemeinsamen Lücken-Player (packages/luecken, registry.ts): Geräte, Tabellen, Rechenwege und Programme als Eingabe
import { registerKit } from "@schule/kern/src/ui/kit/slots";
import { registerLuecken } from "@schule/luecken/src/registry";
import type { Content } from "@schule/luecken/src/content/types";
import { RichText } from "@schule/luecken/src/ui/content/richText";
import { FormulaBlock } from "@schule/luecken/src/ui/content/formulaText";
import { FloatingPad } from "@schule/luecken/src/ui/FloatingPad";
import { NumberCardPad, NumberPad } from "@schule/luecken/src/ui/NumberPad";
import { IntervalPad, TermPad } from "@schule/luecken/src/ui/TermPad";
import { istOffen, pruefeFeld, wasFehlt, type Feldaufgabe } from "../content/kodier/luecken";
import type { Eingaben } from "../content/kodier/zusammenfassung";
import { ContentView } from "./content/ContentView";

registerKit({
  Text: RichText,
  FormulaBlock,
  Content: ({ content }) => <ContentView content={content as readonly Content[]} />,
});

const NAME: Record<Feldaufgabe["format"], string> = {
  E: "Deine Einstellung", T: "Deine Antwort", F: "Deine Stelle", R: "Deine Rechnung", B: "Deine Lücken", K: "Deine Tabelle", P: "Dein Programm",
};

const leer = (e: Eingaben): boolean => Object.values(e).every((wert) => wert === undefined || wert === "" || (typeof wert === "object" && Object.keys(wert).length === 0));

registerLuecken({
  // Tastenfelder gibt es in der Informatik nicht zu gestalten: kein Knopf „Tastenfeld ändern“
  pads: { NumberPad, NumberCardPad, TermPad, IntervalPad, FloatingPad, PadLayoutButton: () => null },
  // Geräte, Tabellen und Programme müssen groß genug zum Lesen und Antippen bleiben
  fitSkip: [".kd-comp", ".kd-aufgabe__buehne"],
  nodes: {
    hitPrefix: (gap) => ("gap" in gap && gap.gap === "kodier" ? NAME[gap.aufgabe.format] : undefined),
    inputEmpty: (input) => (input.kind === "kodier" ? leer(input.e) : undefined),
    incomplete: (gap, input) => {
      if (!("gap" in gap) || gap.gap !== "kodier" || input?.kind !== "kodier") return null;
      const fehlt = wasFehlt(gap.aufgabe, input.e);
      if (fehlt || gap.aufgabe.format !== "P") return fehlt;
      const p = pruefeFeld(gap.aufgabe, input.e);
      return istOffen(p) ? `${p.hinweis ?? "Dein Programm läuft noch nicht."} Das zählt nicht als Versuch.` : null;
    },
    emptyHint: (inputs, gaps) => {
      const gap = gaps?.[0];
      return inputs.every((input) => input?.kind === "kodier") ? (gap && "gap" in gap && gap.gap === "kodier" ? wasFehlt(gap.aufgabe, {}) : null) ?? "Trag zuerst deine Antwort ein." : null;
    },
  },
});
