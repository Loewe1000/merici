// „Meine Lücken“ (Startseite ab Klasse 11): zuerst die Übungen, die noch schwierig sind, dann die „auf dem Weg“ –
// höchstens `max`, die zuletzt geübten zuerst, nie eine Übung, die schon als Hausaufgabe offen ist. Rein und testbar.
import type { BlockProgress } from "@app/src/shared/api-types";

export interface MyGap { blockId: string; status: "difficult" | "onTheWay"; lastPracticed: string | null }

export function myGaps(progress: readonly BlockProgress[] | null | undefined, options: { ready: (blockId: string) => boolean; exclude?: ReadonlySet<string>; max?: number }): MyGap[] {
  const { ready, exclude, max = 3 } = options;
  const recent = (a: MyGap, b: MyGap) => (b.lastPracticed ?? "").localeCompare(a.lastPracticed ?? "");
  const items = (progress ?? [])
    .filter((item) => item.attempts > 0 && !item.sure && ready(item.blockId) && !exclude?.has(item.blockId))
    .map((item): MyGap => ({ blockId: item.blockId, status: item.gap ? "difficult" : "onTheWay", lastPracticed: item.lastPracticed ?? null }));
  return [...items.filter((item) => item.status === "difficult").sort(recent), ...items.filter((item) => item.status === "onTheWay").sort(recent)].slice(0, max);
}

/** Oberstufe = jüngste Klasse des Kindes ab Jahrgang 11 */
export const isUpperGrade = (grades: readonly number[] | null | undefined): boolean => !!grades?.length && Math.min(...grades) >= 11;
