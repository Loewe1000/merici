import type { StateCommand } from "@codemirror/state";
import { insertNewlineAndIndent } from "@codemirror/commands";
import {
  ensureSyntaxTree,
  syntaxTree,
  syntaxTreeAvailable,
} from "@codemirror/language";

/** Enter also works immediately after pasting beyond the parsed viewport. */
export const insertLessonNewline: StateCommand = (target) => {
  const { state } = target;
  if (state.readOnly) return false;
  const upto = Math.min(
    state.doc.length,
    Math.max(...state.selection.ranges.map((range) => range.to)) + 1,
  );
  if (syntaxTree(state).length < upto || !syntaxTreeAvailable(state, upto)) {
    // Slow school devices may need more than one parser slice; stop after
    // half a second so a huge paste never freezes the editor.
    for (
      let slice = 0;
      slice < 10 && !ensureSyntaxTree(state, upto, 50);
      slice++
    );
    // Publish the parser's updated tree before the indentation command reads it.
    target.dispatch(state.update());
  }
  return insertNewlineAndIndent(target);
};
