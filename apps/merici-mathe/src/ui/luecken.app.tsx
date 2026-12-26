// Mathe-Besonderheiten des Lücken-Players (packages/luecken, registry.ts): Tastenfelder, Hilfsmittel-Marke, Rechenweg-Wahl, Termwert-Kette.
import { useMemo } from "react";
import { registerKit } from "@schule/kern/src/ui/kit/slots";
import { registerLuecken } from "@schule/luecken/src/registry";
import { knobelSpiel } from "@schule/luecken/src/ui/knobel/anmelden";
import { chainLetters } from "../content/eqchain";
import { evalKeys } from "../content/evalchain";
import type { Content, Task } from "../content";
import { ContentView } from "./content/ContentView";
import { FormulaBlock } from "@schule/luecken/src/ui/content/formulaText";
import { TermText } from "@schule/luecken/src/ui/content/gaps";
import { TermMath } from "@schule/luecken/src/ui/content/mathLive";
import { RichText } from "./content/richText";
import { FloatingPad } from "@schule/luecken/src/ui/FloatingPad";
import { NumberCardPad, NumberPad } from "@schule/luecken/src/ui/NumberPad";
import { PadLayoutButton } from "./PadSettings";
import { IntervalPad, TermPad } from "@schule/luecken/src/ui/TermPad";
import { ToolBadge } from "@schule/luecken/src/ui/ToolBadge";
import { MethodQuestion, MethodSwitch } from "./MethodChooser";
import { methodOpsOf, useMethodAsk, useMethodPrefs } from "@schule/luecken/src/ui/methodPrefs";

const ToolHeaderBadge = ({ task }: { task: Task }) => <ToolBadge blockId={task.blockId} level={task.level} full className="tool-icon" />;

// Darstellung für die Bausteine des Kerns (Fehlerkarte, Hinweis am Feld)
registerKit({
  Text: RichText,
  FormulaBlock,
  Content: ({ content }) => <ContentView content={content as readonly Content[]} />,
  Term: ({ text, exp, stack }) => <TermMath text={text} fallback={<TermText text={text} exp={exp} stack={stack} />} />,
});

registerLuecken({
  pads: { NumberPad, NumberCardPad, TermPad, IntervalPad, FloatingPad, PadLayoutButton },
  headerBadges: [ToolHeaderBadge],
  spiel: knobelSpiel,
  variants: {
    Question: MethodQuestion,
    Switch: MethodSwitch,
    // Stand der Rechenweg-Wahl (früher fest in useRoundState): gewählt, „noch nie gefragt“, Rechenarten der Aufgabe
    useMethods: (task) => {
      const prefs = useMethodPrefs();
      const ask = useMethodAsk();
      const ops = useMemo(() => methodOpsOf(task), [task]);
      return { prefs, ask, ops };
    },
  },
  nodes: {
    chain: { letters: chainLetters, isEval: (node) => !!node.eval, keys: (node) => evalKeys(node) },
  },
});
