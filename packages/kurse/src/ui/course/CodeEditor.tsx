import { useEffect, useRef } from "react";
import "./code-editor.css";
import {
  Annotation,
  Compartment,
  EditorState,
  StateEffect,
  StateField,
} from "@codemirror/state";
import {
  Decoration,
  EditorView,
  drawSelection,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  tooltips,
} from "@codemirror/view";
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentLess,
  indentMore,
  isolateHistory,
} from "@codemirror/commands";
import {
  HighlightStyle,
  bracketMatching,
  indentOnInput,
  indentUnit,
  syntaxHighlighting,
} from "@codemirror/language";
import {
  acceptCompletion,
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  completionKeymap,
  nextSnippetField,
  prevSnippetField,
} from "@codemirror/autocomplete";
import { python } from "@codemirror/lang-python";
import { javascript } from "@codemirror/lang-javascript";
import {
  keywordCompletionSource,
  schemaCompletionSource,
  sql,
  SQLite,
} from "@codemirror/lang-sql";
import { tags } from "@lezer/highlight";
import { lessonCompletions } from "../../course/editorSupport";
import { useCommandLanguage } from "../../course/useCommandLanguage";
import { insertLessonNewline } from "../../course/editorCommands";
import { blockColors } from "../../course/theme";
import type { Language, TextLanguage } from "../../course/code";
import { createState, type Task } from "../../course/engine";

const externalChange = Annotation.define<boolean>();
type LineMarkers = { active: number | null; error: number | null };
const markLines = StateEffect.define<LineMarkers>();
const lineMarkers = StateField.define<LineMarkers>({
  create: () => ({ active: null, error: null }),
  update(value, transaction) {
    for (const effect of transaction.effects)
      if (effect.is(markLines)) value = effect.value;
    return value;
  },
});
function validLine(line: number | null, state: EditorState): line is number {
  return (
    line !== null &&
    Number.isInteger(line) &&
    line > 0 &&
    line <= state.doc.lines
  );
}
const colors = HighlightStyle.define([
  { tag: tags.keyword, color: blockColors.loop },
  { tag: tags.function(tags.variableName), color: blockColors.motion },
  { tag: tags.number, color: blockColors.action },
  { tag: tags.string, color: "#8f4b40" },
  { tag: tags.comment, color: "#68758c", fontStyle: "italic" },
  { tag: tags.operator, color: blockColors.condition },
  { tag: tags.bool, color: blockColors.condition },
  { tag: tags.variableName, color: "#34455f" },
]);

type Props = {
  task: Task;
  language: TextLanguage;
  value: string;
  disabled: boolean;
  activeLine: number | null;
  errorLine?: number | null;
  onChange: (value: string) => void;
};

export default function CodeEditor({
  task,
  language,
  value,
  disabled,
  activeLine,
  errorLine = null,
  onChange,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView | null>(null);
  const handler = useRef(onChange);
  const initial = useRef(value);
  initial.current = value;
  // Wechselt das Kind die Befehlssprache, schlägt der Editor andere Namen vor.
  const names = useCommandLanguage();
  const editable = useRef(new Compartment());
  handler.current = onChange;

  useEffect(() => {
    if (!host.current) return;
    // SQL completes the tables and columns of the task's database.
    const database = (
      language === "sql" ? createState(task).universe : undefined
    ) as { database?: { tables: { name: string; columns: string[] }[] } } | undefined;
    const schema = Object.fromEntries(
      (database?.database?.tables ?? []).map((table) => [table.name, table.columns]),
    );
    const view = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: initial.current,
        extensions: [
          language === "python"
            ? python()
            : language === "sql"
              ? sql({ dialect: SQLite, schema, upperCaseKeywords: true })
              : javascript(),
          // Abfragen stehen oft in einer langen Zeile: umbrechen statt abschneiden.
          ...(language === "sql" ? [EditorView.lineWrapping] : []),
          indentUnit.of("    "),
          EditorState.tabSize.of(4),
          lineNumbers(),
          history(),
          drawSelection(),
          highlightActiveLine(),
          highlightActiveLineGutter(),
          bracketMatching(),
          closeBrackets(),
          indentOnInput(),
          syntaxHighlighting(colors),
          autocompletion({
            override:
              language === "sql"
                ? [
                    schemaCompletionSource({ dialect: SQLite, schema }),
                    keywordCompletionSource(SQLite, true),
                  ]
                : [lessonCompletions(task, language as Language, names)],
            activateOnTypingDelay: 120,
            maxRenderedOptions: 8,
          }),
          tooltips({ parent: document.body }),
          keymap.of([
            {
              key: "Tab",
              run: (v) =>
                acceptCompletion(v) || nextSnippetField(v) || indentMore(v),
              shift: (v) => prevSnippetField(v) || indentLess(v),
            },
            ...completionKeymap,
            ...closeBracketsKeymap,
            {
              key: "Enter",
              run: insertLessonNewline,
              shift: insertLessonNewline,
            },
            ...defaultKeymap,
            ...historyKeymap,
          ]),
          editable.current.of([
            EditorState.readOnly.of(disabled),
            EditorView.editable.of(!disabled),
            EditorView.contentAttributes.of({
              "aria-invalid": errorLine ? "true" : "false",
              "aria-readonly": disabled ? "true" : "false",
            }),
          ]),
          EditorView.contentAttributes.of({
            "aria-label":
              language === "sql"
                ? "SQL-Abfrage"
                : `${language === "python" ? "Python" : "JavaScript"}-Programm`,
            "aria-multiline": "true",
            role: "textbox",
            spellcheck: "false",
            autocapitalize: "off",
          }),
          lineMarkers,
          EditorView.decorations.compute(["doc", lineMarkers], (state) => {
            const { active, error } = state.field(lineMarkers);
            const failed = validLine(error, state);
            const n = failed ? error : active;
            return validLine(n, state)
              ? Decoration.set([
                  Decoration.line({
                    class: failed ? "cm-error-line" : "cm-executing-line",
                    ...(failed
                      ? { attributes: { "data-error-line": String(n) } }
                      : {}),
                  }).range(state.doc.line(n).from),
                ])
              : Decoration.none;
          }),
          EditorView.updateListener.of((update) => {
            if (
              update.docChanged &&
              !update.transactions.some((t) => t.annotation(externalChange))
            )
              handler.current(update.state.doc.toString());
          }),
        ],
      }),
    });
    editor.current = view;
    return () => {
      view.destroy();
      editor.current = null;
    };
  }, [language, task.id, names]);

  useEffect(() => {
    const view = editor.current;
    if (view && view.state.doc.toString() !== value) {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: value },
        annotations: [externalChange.of(true), isolateHistory.of("full")],
      });
    }
  }, [value]);
  useEffect(() => {
    editor.current?.dispatch({
      effects: editable.current.reconfigure([
        EditorState.readOnly.of(disabled),
        EditorView.editable.of(!disabled),
        EditorView.contentAttributes.of({
          "aria-invalid": errorLine ? "true" : "false",
          "aria-readonly": disabled ? "true" : "false",
        }),
      ]),
    });
  }, [disabled, errorLine]);
  useEffect(() => {
    const view = editor.current;
    if (!view) return;
    const effects: StateEffect<unknown>[] = [
      markLines.of({ active: activeLine, error: errorLine }),
    ];
    const n = validLine(errorLine, view.state) ? errorLine : activeLine;
    if (validLine(n, view.state))
      effects.push(
        EditorView.scrollIntoView(view.state.doc.line(n).from, {
          y: "nearest",
        }),
      );
    view.dispatch({ effects });
  }, [activeLine, errorLine]);

  return <div className="text-editor code-editor" ref={host} />;
}
