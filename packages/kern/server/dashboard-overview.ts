// Zahlen der Startseite „Meine Klassen“, die über den Lernstand hinausgehen: seit der letzten Unterrichtsstunde, Zuwachs gegenüber
// der Vorwoche. Reine Rechnung auf dem Klassen-Kontext (dieselben Regeln wie überall: kidBlockStatus).
import { addDays, kidBlockStatus, startIso, type Ctx } from "@app/server/lernstand.ts";
import { lastLessonDay } from "../src/shared/lessons.ts";

/** Anzahl (Kind × Übung) mit Stand „sicher“ nach der Regel für Runden vor `until` (ohne die heutige Meisterung) */
function sureCount(ctx: Ctx, until: string, besides?: string): number {
  let n = 0;
  for (const kid of ctx.students) {
    for (const blockId of ctx.data.get(kid.id)?.items.keys() ?? []) {
      if (!ctx.catalog.get(blockId)) continue;
      if (kidBlockStatus(ctx, kid.id, blockId, null, until) !== "sicher") continue;
      if (besides && kidBlockStatus(ctx, kid.id, blockId, null, besides) === "sicher") continue;
      n++;
    }
  }
  return n;
}

export function overviewExtras(ctx: Ctx, lessonDays: readonly number[]) {
  const lastLesson = lastLessonDay(lessonDays, ctx.today);
  const end = startIso(addDays(ctx.today, 1));
  const sinceLesson = lastLesson ? {
    practiced: ctx.students.filter((kid) => (ctx.data.get(kid.id)?.rounds ?? []).some((r) => r.day > lastLesson)).length,
    newSure: sureCount(ctx, end, startIso(addDays(lastLesson, 1))),
  } : null;
  const trendSure = Math.max(0, sureCount(ctx, end) - sureCount(ctx, startIso(addDays(ctx.today, -7))));
  return { lastLesson, sinceLesson, trendSure };
}
