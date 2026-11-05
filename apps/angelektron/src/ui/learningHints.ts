// Hinweise zum Lernverhalten am Rundenende: benennen, WAS das Kind gut gemacht hat (Vorgehen, nicht Person – Mueller &
// Dweck 1998; docs/EVIDENZ-UEBEN-DIGITAL.md 7.2). Keine Punkte, kein Zähler, keine Sammlung. Höchstens zwei Sätze.
import type { HistoryRun } from "../shared/api-types";
import type { Level } from "../content/types";

export type HintKind = "fixed" | "braver" | "refresh" | "stayed";
export interface LearningHint { kind: HintKind; text: string }

const DAY = 86_400_000;

export function learningHints(
  summary: { solved: number; total: number; outcomes: readonly string[]; levels: readonly Level[]; fixedSteps: number },
  previous: readonly HistoryRun[] | null | undefined,
  now = Date.now(),
): LearningHint[] {
  const out: LearningHint[] = [];
  if (!summary.total) return out;
  const fixed = summary.outcomes.filter((o) => o === "second").length;
  // 1. aus Fehlern gelernt: selbst verbessert (2. Versuch)
  if (fixed > 0) out.push({ kind: "fixed", text: fixed === 1 ? "Einen Fehler hast du selbst gefunden und verbessert. Genau so lernt man." : `${fixed} Fehler hast du selbst gefunden und verbessert. Genau so lernt man.` });
  // 2. schwerere Stufe gewagt: in der Runde hochgeschaltet oder höher als alle früheren Runden
  const first = summary.levels[0], last = summary.levels.at(-1);
  if (first && last && last > first) out.push({ kind: "braver", text: "Mitten in der Runde eine Stufe höher: mutig. An schweren Aufgaben lernt man am meisten." });
  else if (last && previous?.length && previous.every((run) => run.level < last)) out.push({ kind: "braver", text: "Du hast dich an eine schwerere Stufe gewagt. Dabei lernt man am meisten, auch wenn nicht alles klappt." });
  // 3. aufgefrischt: letzte Runde dieser Übung mindestens 14 Tage her
  const lastRun = previous?.[0];
  if (lastRun) {
    const days = Math.floor((now - new Date(lastRun.at).getTime()) / DAY);
    if (days >= 14) {
      const when = days >= 56 ? `${Math.round(days / 30)} Monaten` : `${Math.round(days / 7)} Wochen`;
      out.push({ kind: "refresh", text: `Nach ${when} wieder geübt. Das hilft, dass es im Kopf bleibt.` });
    }
  }
  // 4. drangeblieben: schwierige Runde bis zum Ende
  if (!out.length && summary.solved * 2 < summary.total) out.push({ kind: "stayed", text: "Schwierige Runde, und du bist bis zum Schluss drangeblieben. Beim nächsten Mal hilft dir, was du heute gesehen hast." });
  return out.slice(0, 2);
}
