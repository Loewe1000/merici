// Registriert alle Ansichten der Übungsarten (einmal importieren, z. B. in main.tsx) und die Anschlüsse des Rahmens im Kern.
import { createElement } from "react";
import { registerFrame } from "@schule/kern/src/ui/player/slots";
import { getBlockDef, LEVEL_LABELS } from "../../content";
import { TeacherText } from "../content/TeacherText";
import { RichText } from "../content/richText";
import { LevelSeg, RunStrip } from "@schule/kern/src/ui/kid";
import { ReportDialog, reportDraft, type ReportDraft } from "../ReportDialog";
import { stepsOf } from "@schule/luecken/src/logic/textfassung";
import type { LueckenReportContext } from "@schule/luecken/src/ui/reports/reportDraft";
import { gemeinsameForm } from "../../content/sprache/luecken";
import "./Sprache";

registerFrame({
  Text: ({ text }) => createElement(RichText, { text }),
  TeacherText: ({ text }) => createElement(TeacherText, { text }),
  LevelSeg: ({ levels, value, onChange }) => createElement(LevelSeg, { levels: [...levels], value, onChange }),
  RunStrip: ({ outcomes, size }) => createElement(RunStrip, { outcomes, size }),
  levelLabel: (level) => LEVEL_LABELS[level],
  blockLevels: (blockId) => getBlockDef(blockId)?.levels,
  stepCount: (task) => stepsOf(gemeinsameForm(task))?.length ?? 1,
  report: {
    Dialog: ReportDialog as React.ComponentType<{ draft: ReportDraft; onClose: () => void }>,
    draft: ({ task, result, hintShown, context, title, taskNumber, taskCount }) => reportDraft({
      task: gemeinsameForm(task), context: context as LueckenReportContext | null, log: result?.log,
      solved: result ? (result.outcome === "failed" ? "solution" : "done") : undefined,
      hintShown, title, taskNumber, taskCount,
    }),
  },
});

export { ExerciseBody, getExerciseView, registerExerciseView, type ExerciseMistake, type ExerciseMode, type ExerciseView, type ExerciseViewProps } from "./registry";
