// Anschlüsse des Rahmens im Kern (kern/ui/player) an die Lücken-Apps (Merici Mathe, Merici Physik): Texte, Stufenwahl, Marken, „Aufgabe melden“,
// und die Ansicht der Übungsart „luecken“. Wird mit dem Player geladen.
import { registerExerciseView } from "@schule/kern/src/ui/player/registry";
import { registerFrame } from "@schule/kern/src/ui/player/slots";
import { LEVEL_LABELS } from "./content/types";
import { getBlockDef } from "@app/src/content";
import { RichText } from "./ui/content/richText";
import { TeacherText } from "@app/src/ui/content/TeacherText";
import { LevelSeg, RunStrip } from "@schule/kern/src/ui/kid";
import { KidEaTag } from "@schule/kern/src/ui/niveau";
import { ReportDialog, reportDraft } from "@app/src/ui/ReportDialog";
import { useWorkshopHold, useWorkshopVersion } from "./ui/workshopStore";
import { fromCore, LUECKEN_KIND } from "./adapter";
import { LueckenExerciseView } from "./ui/LueckenExerciseView";
import type { Task } from "./content/types";

type ReportCtx = Omit<Parameters<typeof reportDraft>[0], "task" | "title" | "taskNumber" | "taskCount">;

const NO_CONTEXT: ReportCtx = { stepIdx: 0, inputs: [], mode: "edit", failed: false, remark: false, hintShown: false, whyShown: false, wayShown: false, steps: [] };

registerFrame({
  Text: ({ text }) => <RichText text={text} />,
  TeacherText: ({ text }) => <TeacherText text={text} />,
  LevelSeg: ({ levels, value, onChange }) => <LevelSeg levels={[...levels]} value={value} onChange={onChange} />,
  RunStrip: ({ outcomes, size }) => <RunStrip outcomes={outcomes} size={size} />,
  levelLabel: (level) => LEVEL_LABELS[level],
  blockLevels: (blockId) => getBlockDef(blockId)?.levels,
  stepCount: (task) => fromCore(task as never).steps.length,
  TitleSuffix: ({ task }) => <KidEaTag blockId={task.blockId} />,
  useWatchBlocks: () => { useWorkshopVersion(); useWorkshopHold(); },
  report: {
    Dialog: ReportDialog,
    draft: ({ task, title, taskNumber, taskCount, hintShown, context }) => reportDraft({
      ...NO_CONTEXT, hintShown, ...(context as ReportCtx | null ?? {}),
      task: fromCore(task as never) as Task, title, taskNumber, taskCount,
    }),
  },
});

registerExerciseView(LUECKEN_KIND, LueckenExerciseView);
