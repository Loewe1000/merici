// Kleinteile der Meldung, die Dialog (Kern) und App-Weiche (reportDraft.app.ts) teilen; eigene Datei, damit kein Importkreis entsteht.
import type { NewReport, ReportSource } from "@app/src/shared/api-types";

export const COMMENT_MIN = 3;
export const COMMENT_MAX = 500;
export const MAX_TASK_CHARS = 60_000;

/** Stand beim Melden, ohne Kategorie und Kommentar */
export type ReportDraft = Omit<NewReport, "category" | "comment">;

export function sourceOf(hash: string): ReportSource {
  switch (hash.replace(/^#\/?/, "").split("/")[0]) {
    case "ueben": return "block";
    case "zuweisung": return "assignment";
    case "klasse-seite": return "class-sheet";
    case "tp": case "uebungsseite": return "public-sheet";
    case "blatt": return "public-worksheet";
    case "dev": return "preview";
    default: return "other";
  }
}
