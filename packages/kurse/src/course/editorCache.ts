import type { Program } from "./engine";
import type { TextLanguage } from "./code";
import type { BlockWorkspace } from "./blockProgram";

/** Original inactive representations, scoped to one account/task/version. */
export interface EditorCache {
  texts: Partial<Record<TextLanguage, string>>;
  workspace?: BlockWorkspace;
  blockProgram?: Program;
}
export type EditorMode = "blocks" | TextLanguage;
export interface PendingEditors extends EditorCache {
  language: EditorMode;
  source: string;
  program: Program | null;
  unsynced?: boolean;
  pendingModes?: EditorMode[];
}
export function pendingEditors(value: PendingEditors): EditorMode[] {
  return Array.isArray(value.pendingModes)
    ? value.pendingModes.filter((mode) =>
        ["blocks", "python", "javascript", "sql", "automaton"].includes(mode),
      )
    : value.unsynced
      ? [value.language]
      : [];
}
export function editorSource(value: PendingEditors, mode: EditorMode) {
  return mode === value.language
    ? value.source
    : mode === "blocks"
      ? JSON.stringify(
          value.workspace ?? value.blockProgram ?? value.program ?? [],
        )
      : value.texts[mode];
}
/** A confirmed active text must not acknowledge another unsent representation. */
export function acknowledgeEditor(
  value: PendingEditors,
  mode: EditorMode,
  source: string,
) {
  if (editorSource(value, mode) !== source) return null;
  const pendingModes = pendingEditors(value).filter((item) => item !== mode);
  return { pendingModes, unsynced: pendingModes.length > 0 };
}
